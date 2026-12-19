import "server-only";

import { after } from "next/server";

import { createAdminSupabase } from "@/lib/db/admin";
import type { RefundRequestCategory, RefundRequestKind } from "@/lib/db/types";
import { enqueueEmail } from "@/lib/email/queue";

import { REFUND_CATEGORY_LABEL, REFUND_KIND_LABEL } from "./refund-request";

/**
 * 고객 환불·불량 신청 → 운영자 알림 메일 (P8 후속).
 *
 * - 받는 사람: 활성 관리자 전원(profiles.role='admin', 탈퇴 제외, 이메일 있는 계정).
 * - 내용: 주문 번호·신청 종류·사유 분류·관리자 주문 화면 링크만. 고객 이름·연락처·신청 본문은 넣지 않는다.
 * - 발송: email_jobs 대기열(enqueueEmail) — RESEND_API_KEY 가 없으면 pending 으로 쌓였다가 키 등록 후
 *   5분 주기 cron 이 보낸다. 실패해도 신청 자체에는 영향이 없다(throw 하지 않음).
 */

export interface RefundRequestAlertInput {
  requestId: string;
  orderId: string;
  tossOrderId: string | null;
  kind: RefundRequestKind;
  category: RefundRequestCategory;
}

export interface RefundRequestAlertResult {
  recipients: number;
  queued: number;
}

export async function notifyAdminsOfRefundRequest(
  input: RefundRequestAlertInput,
): Promise<RefundRequestAlertResult> {
  try {
    const admin = createAdminSupabase();
    const { data, error } = await admin
      .from("profiles")
      .select("email")
      .eq("role", "admin")
      .is("deleted_at", null);
    if (error) {
      console.error("[refund-request-alert] 관리자 조회 실패", { code: error.code });
      return { recipients: 0, queued: 0 };
    }

    const emails = Array.from(
      new Set(
        (data ?? [])
          .map((r) => (typeof r.email === "string" ? r.email.trim().toLowerCase() : ""))
          .filter((e) => e.length > 0),
      ),
    );
    if (emails.length === 0) {
      console.warn("[refund-request-alert] 알림 받을 관리자 이메일이 없어요");
      return { recipients: 0, queued: 0 };
    }

    const results = await Promise.all(
      emails.map((email) =>
        enqueueEmail({
          template: "admin.refund_requested",
          to: { email },
          context: {
            kind: "admin_refund_request",
            orderId: input.orderId,
            orderNumber: input.tossOrderId ?? input.orderId,
            requestKindLabel: REFUND_KIND_LABEL[input.kind],
            categoryLabel: REFUND_CATEGORY_LABEL[input.category],
          },
          relatedType: "refund_request",
          relatedId: input.requestId,
        }),
      ),
    );
    return { recipients: emails.length, queued: results.filter((r) => r.ok).length };
  } catch (err) {
    console.error("[refund-request-alert] 알림 실패", err);
    return { recipients: 0, queued: 0 };
  }
}

/** 응답을 보낸 뒤에 알림을 보낸다 — 메일 즉시 발송(최대 10초)이 고객 응답을 늦추지 않게. */
export function scheduleRefundRequestAlert(input: RefundRequestAlertInput): void {
  after(async () => {
    await notifyAdminsOfRefundRequest(input);
  });
}
