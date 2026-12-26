import "server-only";

import { fail, ok } from "@/app/api/_lib/response";
import { withAdmin } from "@/lib/admin/auth";
import { logAdminAction } from "@/lib/admin/audit";
import { createAdminSupabase } from "@/lib/db/admin";
import { createPrintJobForOrder } from "@/lib/print/jobs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/admin/orders/:id/print-job — 제작 중 주문에 작업 지시를 직접 만든다 (0035).
 *
 * 자동 생성(제작 시작 전이)이 꺼져 있었거나 실패한 주문, 또는 작업 지시가 취소된 뒤 다시 제작하는
 * 주문용. 활성 작업 지시가 이미 있으면 그것을 돌려준다(멱등). 기능 플래그와 무관 — 관리자의 명시적 동작.
 */
export const POST = withAdmin<{ id: string }>(async (req, ctx, user) => {
  const admin = createAdminSupabase();
  const { data: order, error } = await admin
    .from("orders")
    .select("id, status")
    .eq("id", ctx.params.id)
    .maybeSingle();
  if (error) return fail("ORDER_QUERY_FAILED", error.message, 500);
  if (!order) return fail("NOT_FOUND", "주문을 찾을 수 없습니다.", 404);
  if (order.status !== "in_production") {
    return fail("ORDER_NOT_IN_PRODUCTION", "제작 중인 주문에만 작업 지시를 만들 수 있습니다.", 409, {
      orderStatus: order.status,
    });
  }

  const r = await createPrintJobForOrder(admin, { orderId: order.id, actorId: user.id });
  if (!r.ok) return fail(r.code, r.message, r.code === "ORDER_NOT_FOUND" ? 404 : 500);

  if (r.created) {
    await logAdminAction({
      actor: { id: user.id, email: user.email },
      action: "print_job.create",
      targetType: "order",
      targetId: order.id,
      details: { printJobId: r.job.id, manual: true },
      request: req,
    });
  }
  return ok({ item: r.job, created: r.created });
});
