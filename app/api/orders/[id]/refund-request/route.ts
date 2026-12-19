import "server-only";

import { z } from "zod";

import { fail, failFromError, ok } from "@/app/api/_lib/response";
import { requireActiveUser } from "@/lib/auth/session";
import { createAdminSupabase } from "@/lib/db/admin";
import { createServerSupabase } from "@/lib/db/server";
import type { OrderStatus, RefundRequestCategory } from "@/lib/db/types";
import {
  ALL_REFUND_CATEGORIES,
  decideRefundRequest,
  REFUND_REASON_MAX,
} from "@/lib/orders/refund-request";
import { scheduleRefundRequestAlert } from "@/lib/orders/refund-request-alert";
import { enforceRateLimit, rateLimitHeaders } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteCtx = { params: Promise<{ id: string }> };

const ParamsSchema = z.object({ id: z.string().uuid() });

const BodySchema = z.object({
  category: z.enum(ALL_REFUND_CATEGORIES),
  reason: z.string().trim().min(1).max(REFUND_REASON_MAX),
});

/**
 * POST /api/orders/[id]/refund-request — 고객 환불·불량 신청 (UX P8).
 *
 *   body: { category, reason }
 *   응답: { requestId, kind, status: 'requested' }
 *
 * 관리자 승인 방식 — 여기서는 신청만 기록하고 돈은 움직이지 않는다. 관리자가 주문 화면에서 확인한 뒤
 * 기존 환불 경로(POST /api/admin/orders/[id]/refund)로 처리하면 그 라우트가 처리 대기 신청을
 * 승인(approved)으로 닫는다. 재제작 등 다른 처리·거절은 POST /api/admin/refund-requests/[id].
 *
 * 규칙: lib/orders/refund-request.ts decideRefundRequest
 *   - paid → 환불 신청(변심·주문 실수·기타) · shipped/delivered → 불량·사고 신청(기간 내)
 *   - 그 밖(결제 대기·제작 중·취소·환불·기간 경과) → 409
 * 주문당 처리 대기 신청은 1건(DB 부분 유니크 인덱스) — 중복은 409 REFUND_REQUEST_EXISTS.
 * 쓰기는 service_role(refund_requests 는 사용자 세션 쓰기 권한 없음, 0034).
 * 접수되면 운영자(관리자 전원)에게 알림 메일을 대기열에 넣는다 — lib/orders/refund-request-alert.ts.
 */
export async function POST(req: Request, props: RouteCtx) {
  const params = await props.params;
  try {
    const user = await requireActiveUser();

    const rl = await enforceRateLimit("refund-request", req, user.id);
    if (!rl.success) {
      const res = fail("RATE_LIMITED", "신청이 너무 잦아요. 잠시 후 다시 시도해 주세요.", 429);
      for (const [k, v] of Object.entries(rateLimitHeaders(rl))) res.headers.set(k, v);
      return res;
    }

    const paramsParse = ParamsSchema.safeParse(params);
    if (!paramsParse.success) {
      return fail("INVALID_PARAMS", "주문 id 형식이 올바르지 않습니다.", 400);
    }
    const orderId = paramsParse.data.id;

    const raw = (await req.json().catch(() => null)) as unknown;
    const bodyParse = BodySchema.safeParse(raw);
    if (!bodyParse.success) {
      return fail(
        "INVALID_BODY",
        `신청 사유를 선택하고 내용을 ${REFUND_REASON_MAX}자 이내로 적어 주세요.`,
        400,
      );
    }
    const { category, reason } = bodyParse.data;

    // RLS: orders_select_own — 본인 주문만 보인다. 소유권은 한 번 더 명시 확인.
    const supabase = await createServerSupabase();
    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .select("id, user_id, status, shipped_at, delivered_at, toss_order_id")
      .eq("id", orderId)
      .maybeSingle();
    if (orderErr) return fail("ORDER_QUERY_FAILED", "주문을 불러오지 못했어요.", 500);
    if (!order) return fail("NOT_FOUND", "주문을 찾을 수 없습니다.", 404);
    if (order.user_id !== user.id) {
      return fail("FORBIDDEN", "해당 주문에 대한 권한이 없습니다.", 403);
    }

    const decision = decideRefundRequest(
      {
        status: order.status as OrderStatus,
        shipped_at: order.shipped_at,
        delivered_at: order.delivered_at,
      },
      category as RefundRequestCategory,
    );
    if (decision.kind === "reject") {
      return fail(decision.code, decision.message, decision.status);
    }

    const admin = createAdminSupabase();
    const { data: inserted, error: insErr } = await admin
      .from("refund_requests")
      .insert({
        order_id: orderId,
        user_id: user.id,
        kind: decision.requestKind,
        category,
        reason,
      })
      .select("id, kind, status")
      .single();
    if (insErr) {
      // 23505: 주문당 처리 대기 신청 1건(refund_requests_one_open_per_order)
      if (insErr.code === "23505") {
        return fail(
          "REFUND_REQUEST_EXISTS",
          "이미 접수된 신청이 있어요. 확인 후 연락드릴게요.",
          409,
        );
      }
      console.error("[orders/refund-request] 신청 저장 실패", { orderId, code: insErr.code });
      return fail("REFUND_REQUEST_FAILED", "신청을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
    }

    // 운영자 알림 메일 — 응답 뒤에 대기열로(실패해도 신청은 접수된 상태).
    scheduleRefundRequestAlert({
      requestId: inserted.id as string,
      orderId,
      tossOrderId: (order.toss_order_id as string | null) ?? null,
      kind: decision.requestKind,
      category: category as RefundRequestCategory,
    });

    return ok({
      requestId: inserted.id as string,
      kind: inserted.kind as string,
      status: inserted.status as string,
    });
  } catch (err) {
    return failFromError(err);
  }
}
