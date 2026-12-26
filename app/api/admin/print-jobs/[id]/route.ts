import "server-only";

import { z } from "zod";

import { fail, ok } from "@/app/api/_lib/response";
import { withAdmin } from "@/lib/admin/auth";
import { logAdminAction } from "@/lib/admin/audit";
import { createAdminSupabase } from "@/lib/db/admin";
import { canManuallyTransition, timestampPatch } from "@/lib/print/state";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BodySchema = z.object({
  to: z.enum(["queued", "accepted", "printed"]),
});

/**
 * POST /api/admin/print-jobs/:id — 제작팀이 작업 지시 단계를 바꾼다 (0035).
 *
 *   body: { to: "accepted" | "printed" | "queued" }
 *   - 허용 전이는 lib/print/state.ts (한 칸 진행 또는 한 칸 되돌리기). cancelled 는 주문 취소·환불로만.
 *   - 조건부 UPDATE(status=from) — 두 사람이 동시에 눌러도 한 번만 반영, 나머지는 409.
 *   - 주문이 제작 중(in_production)이 아니면 거부 — 이미 발송·취소된 주문의 작업 지시는 건드리지 않는다.
 */
export const POST = withAdmin<{ id: string }>(async (req, ctx, user) => {
  const parsed = BodySchema.safeParse((await req.json().catch(() => ({}))) as unknown);
  if (!parsed.success) {
    return fail("INVALID_BODY", "요청 본문이 올바르지 않습니다.", 400, parsed.error.flatten());
  }
  const { to } = parsed.data;
  const admin = createAdminSupabase();

  const { data: job, error: getErr } = await admin
    .from("print_jobs")
    .select("id, order_id, status")
    .eq("id", ctx.params.id)
    .maybeSingle();
  if (getErr) return fail("PRINT_JOB_QUERY_FAILED", getErr.message, 500);
  if (!job) return fail("NOT_FOUND", "작업 지시를 찾을 수 없습니다.", 404);

  if (!canManuallyTransition(job.status, to)) {
    return fail("INVALID_PRINT_JOB_TRANSITION", "이 단계로 바꿀 수 없습니다.", 409, {
      from: job.status,
      to,
    });
  }

  const { data: order } = await admin
    .from("orders")
    .select("status")
    .eq("id", job.order_id)
    .maybeSingle();
  if (order?.status !== "in_production") {
    return fail("ORDER_NOT_IN_PRODUCTION", "제작 중인 주문만 작업 단계를 바꿀 수 있습니다.", 409, {
      orderStatus: order?.status ?? null,
    });
  }

  const now = new Date().toISOString();
  const { data: updated, error: updErr } = await admin
    .from("print_jobs")
    .update({ status: to, updated_by: user.id, ...timestampPatch(job.status, to, now) })
    .eq("id", job.id)
    .eq("status", job.status)
    .select("id, status, accepted_at, printed_at")
    .maybeSingle();
  if (updErr) return fail("PRINT_JOB_UPDATE_FAILED", updErr.message, 500);
  if (!updated) return fail("PRINT_JOB_STATE_CHANGED", "작업 지시 상태가 이미 바뀌었습니다. 새로고침하세요.", 409);

  await logAdminAction({
    actor: { id: user.id, email: user.email },
    action: "print_job.transition",
    targetType: "order",
    targetId: job.order_id,
    details: { printJobId: job.id, from: job.status, to },
    request: req,
  });

  return ok({ item: updated });
});
