import "server-only";

import { z } from "zod";

import { fail, ok } from "@/app/api/_lib/response";
import { withAdmin } from "@/lib/admin/auth";
import { logAdminAction } from "@/lib/admin/audit";
import { createAdminSupabase } from "@/lib/db/admin";
import type { OrderStatus } from "@/lib/db/types";
import { runProjectPdfBuild } from "@/lib/pdf/build-job";
import { blocksPdfRebuild } from "@/lib/print/state";
import { storigeOrderPatch } from "@/lib/storige/order-fields";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

// 재빌드 허용 상태 — 종착 상태(cancelled/refunded)나 배송완료(delivered) 주문의
// 인쇄 산출물 키를 덮어쓰면 회계/이력 정합성이 깨지므로 제작 단계로 한정한다.
const REBUILD_ALLOWED: ReadonlySet<OrderStatus> = new Set<OrderStatus>([
  "paid",
  "in_production",
]);

const BodySchema = z
  .object({
    target: z.enum(["interior", "cover", "all"]).default("all"),
  })
  .default({ target: "all" });

/**
 * POST /api/admin/orders/:id/rebuild-pdf
 *
 *   - 주문에 연결된 프로젝트의 표지/내지 PDF 를 재생성 → Storige 업로드.
 *   - 재빌드는 새 fileId 를 낳으므로 orders.storige_*_file_id 를 항상 갱신.
 */
export const POST = withAdmin<{ id: string }>(async (req, ctx, user) => {
  const raw = (await req.json().catch(() => ({}))) as unknown;
  const parsed = BodySchema.safeParse(raw ?? {});
  if (!parsed.success) {
    return fail(
      "INVALID_BODY",
      "요청 본문이 올바르지 않습니다.",
      400,
      parsed.error.flatten(),
    );
  }
  const { target } = parsed.data;

  const admin = createAdminSupabase();

  const { data: order, error: getErr } = await admin
    .from("orders")
    .select(
      "id, status, user_id, project_id, cover_pdf_key, interior_pdf_key, projects(title)",
    )
    .eq("id", ctx.params.id)
    .maybeSingle();
  if (getErr) return fail("ORDER_QUERY_FAILED", getErr.message, 500);
  if (!order) return fail("NOT_FOUND", "주문을 찾을 수 없습니다.", 404);

  if (!REBUILD_ALLOWED.has(order.status as OrderStatus)) {
    return fail(
      "ORDER_NOT_REBUILDABLE",
      "이 주문 상태에서는 PDF 를 재생성할 수 없습니다.",
      409,
      { status: order.status },
    );
  }

  // 사내 인쇄 작업 지시 (0035) — 제작팀이 접수·인쇄한 뒤에는 파일이 바뀌면 안 된다.
  // 테이블이 아직 없는 환경(0035 미적용)이면 조회 오류 → 차단하지 않는다(기존 동작 유지).
  const { data: activeJob } = await admin
    .from("print_jobs")
    .select("id, status")
    .eq("order_id", order.id)
    .neq("status", "cancelled")
    .maybeSingle();
  if (activeJob && blocksPdfRebuild(activeJob.status)) {
    return fail(
      "PRINT_JOB_IN_PROGRESS",
      "제작팀이 이미 접수한 주문이라 PDF 를 다시 만들 수 없습니다. 제작 대기열에서 작업 지시를 '대기'로 되돌린 뒤 다시 시도하세요.",
      409,
      { printJobId: activeJob.id, printJobStatus: activeJob.status },
    );
  }

  const orderId = order.id;
  const userId = order.user_id;
  // Storige 는 저장 경로를 받지 않음 — uploadPath 는 파일명 컨텍스트로만 쓰인다.
  const standardPath = (k: "cover.pdf" | "interior.pdf") =>
    `${userId}/${orderId}/${k}`;

  const result = await runProjectPdfBuild({
    projectId: order.project_id,
    userId: order.user_id,
    target,
    uploadPath: standardPath,
  });

  // 재빌드는 새 fileId 를 낳으므로 storige 컬럼을 항상 갱신.
  const patch = storigeOrderPatch(result, new Date().toISOString());
  if (Object.keys(patch).length > 0) {
    const { error: upErr } = await admin
      .from("orders")
      .update(patch)
      .eq("id", orderId);
    if (upErr) {
      return fail("ORDER_UPDATE_FAILED", upErr.message, 500);
    }
  }

  await logAdminAction({
    actor: { id: user.id, email: user.email },
    action: "order.pdf_rebuild",
    targetType: "order",
    targetId: ctx.params.id,
    details: {
      target,
      coverKey: result.coverKey ?? null,
      interiorKey: result.interiorKey ?? null,
      durationMs: result.durationMs,
    },
    request: req,
  });

  return ok({
    rebuilt: true,
    coverKey: result.coverKey,
    interiorKey: result.interiorKey,
    durationMs: result.durationMs,
  });
});
