import { describe, expect, it } from "vitest";

import type { OrderStatus } from "@/lib/db/types";

import {
  buildOrderTimeline,
  decideRefundRequest,
  DEFECT_CATEGORIES,
  PRE_PRODUCTION_CATEGORIES,
  refundRequestEligibility,
} from "./refund-request";

const NOW = new Date("2026-12-16T12:00:00Z");
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 86_400_000).toISOString();

function order(status: OrderStatus, extra: Partial<{ shipped_at: string | null; delivered_at: string | null }> = {}) {
  return { status, shipped_at: null, delivered_at: null, ...extra };
}

describe("refundRequestEligibility", () => {
  it("결제 완료(제작 전)는 환불 신청 — 변심·주문 실수·기타", () => {
    const e = refundRequestEligibility(order("paid"), NOW);
    expect(e.kind).toBe("pre_production");
    if (e.kind === "pre_production") expect(e.categories).toEqual(PRE_PRODUCTION_CATEGORIES);
  });

  it("제작 중은 신청 불가 + 수령 후 불량 안내", () => {
    const e = refundRequestEligibility(order("in_production"), NOW);
    expect(e).toMatchObject({ kind: "none", reason: "in_production" });
    if (e.kind === "none") expect(e.message).toContain("7일");
  });

  it("배송 완료 후 7일 이내는 불량 신청, 마감은 delivered_at + 7일", () => {
    const delivered = daysAgo(6);
    const e = refundRequestEligibility(order("delivered", { shipped_at: daysAgo(9), delivered_at: delivered }), NOW);
    expect(e.kind).toBe("defect");
    if (e.kind === "defect") {
      expect(e.categories).toEqual(DEFECT_CATEGORIES);
      expect(e.deadline).toBe(new Date(new Date(delivered).getTime() + 7 * 86_400_000).toISOString());
    }
  });

  it("배송 완료 후 7일이 지나면 마감", () => {
    const e = refundRequestEligibility(order("delivered", { shipped_at: daysAgo(12), delivered_at: daysAgo(8) }), NOW);
    expect(e).toMatchObject({ kind: "none", reason: "window_closed" });
  });

  it("배송 중(완료 처리 전)은 발송일 + 14일까지 — 분실 신고 포함", () => {
    expect(refundRequestEligibility(order("shipped", { shipped_at: daysAgo(13) }), NOW).kind).toBe("defect");
    expect(refundRequestEligibility(order("shipped", { shipped_at: daysAgo(15) }), NOW)).toMatchObject({
      kind: "none",
      reason: "window_closed",
    });
  });

  it("발송 시각이 없는 이상 데이터는 받는 쪽으로(관리자 판단)", () => {
    expect(refundRequestEligibility(order("shipped"), NOW).kind).toBe("defect");
  });

  it.each(["pending", "cancelled", "refunded"] as const)("%s 는 대상 아님(안내 없음)", (s) => {
    expect(refundRequestEligibility(order(s), NOW)).toEqual({
      kind: "none",
      reason: "not_applicable",
      message: null,
    });
  });
});

describe("decideRefundRequest", () => {
  it("제작 전 + 변심 → 접수(pre_production)", () => {
    expect(decideRefundRequest(order("paid"), "change_of_mind", NOW)).toEqual({
      kind: "accept",
      requestKind: "pre_production",
    });
  });

  it("제작 전에 불량 사유는 400", () => {
    expect(decideRefundRequest(order("paid"), "print_defect", NOW)).toMatchObject({
      kind: "reject",
      status: 400,
      code: "INVALID_CATEGORY",
    });
  });

  it("배송 후 변심 사유는 400, 불량 사유는 접수(defect)", () => {
    const o = order("delivered", { shipped_at: daysAgo(3), delivered_at: daysAgo(1) });
    expect(decideRefundRequest(o, "change_of_mind", NOW)).toMatchObject({ code: "INVALID_CATEGORY" });
    expect(decideRefundRequest(o, "print_defect", NOW)).toEqual({ kind: "accept", requestKind: "defect" });
  });

  it("제작 중은 409 REFUND_REQUEST_NOT_ALLOWED, 기간 경과는 409 REFUND_WINDOW_CLOSED", () => {
    expect(decideRefundRequest(order("in_production"), "change_of_mind", NOW)).toMatchObject({
      status: 409,
      code: "REFUND_REQUEST_NOT_ALLOWED",
    });
    expect(
      decideRefundRequest(order("delivered", { delivered_at: daysAgo(30) }), "print_defect", NOW),
    ).toMatchObject({ status: 409, code: "REFUND_WINDOW_CLOSED" });
  });

  it("환불된 주문은 '이미 환불' 문구", () => {
    expect(decideRefundRequest(order("refunded"), "other", NOW)).toMatchObject({
      code: "REFUND_REQUEST_NOT_ALLOWED",
      message: "이미 환불된 주문이에요.",
    });
  });
});

describe("buildOrderTimeline", () => {
  const base = {
    paid_at: "2026-12-01T01:00:00Z",
    in_production_at: null as string | null,
    shipped_at: null as string | null,
    delivered_at: null as string | null,
  };

  it("결제 대기는 타임라인 없음", () => {
    expect(buildOrderTimeline({ ...base, status: "pending", paid_at: null })).toBeNull();
  });

  it("결제 완료 — 첫 단계 current, 나머지 upcoming(시각 없음)", () => {
    const t = buildOrderTimeline({ ...base, status: "paid" });
    expect(t?.ended).toBeNull();
    expect(t?.steps.map((s) => [s.key, s.state, s.at])).toEqual([
      ["paid", "current", base.paid_at],
      ["in_production", "upcoming", null],
      ["shipped", "upcoming", null],
      ["delivered", "upcoming", null],
    ]);
  });

  it("배송 중 — 앞 단계 done, 0034 이전 주문은 제작 시각 null 이어도 done", () => {
    const t = buildOrderTimeline({ ...base, status: "shipped", shipped_at: "2026-12-03T01:00:00Z" });
    expect(t?.steps.map((s) => [s.key, s.state])).toEqual([
      ["paid", "done"],
      ["in_production", "done"],
      ["shipped", "current"],
      ["delivered", "upcoming"],
    ]);
    expect(t?.steps[1]?.at).toBeNull();
  });

  it("환불 — 기록된 단계만 + 환불 완료", () => {
    const t = buildOrderTimeline({
      ...base,
      status: "refunded",
      in_production_at: "2026-12-02T01:00:00Z",
      refunded_at: "2026-12-04T01:00:00Z",
    });
    expect(t?.steps.map((s) => s.key)).toEqual(["paid", "in_production"]);
    expect(t?.ended).toEqual({ kind: "refunded", label: "환불 완료", at: "2026-12-04T01:00:00Z" });
  });

  it("결제 없이 취소된 주문은 타임라인 없음, 결제 후 취소는 표시", () => {
    expect(buildOrderTimeline({ ...base, status: "cancelled", paid_at: null })).toBeNull();
    expect(buildOrderTimeline({ ...base, status: "cancelled" })?.ended?.kind).toBe("cancelled");
  });
});
