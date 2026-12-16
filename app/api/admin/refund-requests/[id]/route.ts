import "server-only";

import { z } from "zod";

import { fail, ok } from "@/app/api/_lib/response";
import { withAdmin } from "@/lib/admin/auth";
import { logAdminAction } from "@/lib/admin/audit";
import { createAdminSupabase } from "@/lib/db/admin";
import { REFUND_REASON_MAX } from "@/lib/orders/refund-request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ParamsSchema = z.object({ id: z.string().uuid() });

const BodySchema = z
  .object({
    /**
     * approve: 환불 없이 처리 완료(재제작·부분 환불 협의 등). 전액 환불은 주문 화면의 환불 버튼으로 —
     *          주문이 refunded 가 되면 0034 트리거가 신청을 자동으로 승인 처리한다.
     * reject : 처리 불가 — 사유(note) 필수, 고객 주문 상세에 그대로 보인다.
     */
    action: z.enum(["approve", "reject"]),
    note: z.string().trim().max(REFUND_REASON_MAX).optional(),
  })
  .refine((b) => b.action !== "reject" || (b.note?.length ?? 0) > 0, {
    message: "처리 불가 사유를 입력하세요.",
    path: ["note"],
  });

/**
 * POST /api/admin/refund-requests/:id — 환불·불량 신청 처리 (UX P8).
 *
 *   body: { action: 'approve' | 'reject', note? }
 *
 * 처리 대기(requested) 신청만 조건부 UPDATE 로 닫는다 — 동시 처리·환불 트리거와 겹치면 409.
 * 돈은 움직이지 않는다(전액 환불은 기존 POST /api/admin/orders/:id/refund).
 */
export const POST = withAdmin<{ id: string }>(async (req, ctx, user) => {
  const p = ParamsSchema.safeParse(ctx.params);
  if (!p.success) return fail("INVALID_PARAMS", "신청 id 형식이 올바르지 않습니다.", 400);

  const raw = (await req.json().catch(() => ({}))) as unknown;
  const parsed = BodySchema.safeParse(raw);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "요청 본문이 올바르지 않습니다.";
    return fail("INVALID_BODY", msg, 400);
  }
  const { action, note } = parsed.data;

  const admin = createAdminSupabase();
  const { data: updated, error } = await admin
    .from("refund_requests")
    .update({
      status: action === "approve" ? "approved" : "rejected",
      admin_note: note && note.length > 0 ? note : null,
      resolved_by: user.id,
      resolved_at: new Date().toISOString(),
    })
    .eq("id", p.data.id)
    .eq("status", "requested")
    .select("id, order_id, status, kind, category")
    .maybeSingle();
  if (error) return fail("REFUND_REQUEST_UPDATE_FAILED", error.message, 500);

  if (!updated) {
    const { data: current } = await admin
      .from("refund_requests")
      .select("id, status")
      .eq("id", p.data.id)
      .maybeSingle();
    if (!current) return fail("NOT_FOUND", "신청을 찾을 수 없습니다.", 404);
    return fail("ALREADY_RESOLVED", "이미 처리된 신청입니다. 새로고침해 주세요.", 409, {
      status: current.status,
    });
  }

  await logAdminAction({
    actor: { id: user.id, email: user.email },
    action: action === "approve" ? "refund_request.approve" : "refund_request.reject",
    targetType: "order",
    targetId: updated.order_id as string,
    details: {
      refundRequestId: updated.id,
      kind: updated.kind,
      category: updated.category,
      hasNote: !!note,
    },
    request: req,
  });

  return ok({ item: { id: updated.id as string, status: updated.status as string } });
});
