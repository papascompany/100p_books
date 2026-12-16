/**
 * 환불·불량 신청 규칙과 주문 진행 타임라인 (UX P8, 2026-12-16).
 *
 * 정책 정본: app/(legal)/refund/page.tsx
 *   - 결제 완료(paid)·제작 전   → 사유와 관계없이 전액 환불 **신청** (kind='pre_production').
 *   - 제작 중(in_production)    → 신청 불가(단순 변심 환불 불가). 받은 뒤 불량이면 그때 신청.
 *   - 발송 이후(shipped·delivered) → 인쇄 불량·배송 사고 **신청** (kind='defect').
 *       · 배송 완료: delivered_at + 7일까지.
 *       · 배송 중(완료 처리 전): shipped_at + 14일까지 — 분실·파손 신고 포함, 배송 기간을 감안해 넉넉히.
 *   - 그 밖(결제 대기·취소·환불) → 신청 대상 아님.
 *
 * 신청은 **관리자 승인 방식**이다. 이 모듈은 신청을 받을지 판정만 한다 — 실제 환불은 관리자가
 * 주문 화면의 기존 환불 경로(POST /api/admin/orders/[id]/refund)로 처리한다.
 * 순수 함수만 둔다(라우트·화면·테스트가 같은 판정을 공유).
 */

import type {
  OrderStatus,
  RefundRequestCategory,
  RefundRequestKind,
  RefundRequestStatus,
} from "@/lib/db/types";

/** 배송 완료 후 불량·사고 신청 가능 기간(일). 환불 정책의 "수령 후 7일 이내". */
export const DEFECT_WINDOW_DAYS = 7;
/** 배송 완료 처리 전(배송 중) 신청 가능 기간(일) — 발송일 기준. */
export const IN_TRANSIT_WINDOW_DAYS = 14;
/** 신청 사유·관리자 답변 최대 길이 (DB check 와 같다). */
export const REFUND_REASON_MAX = 1000;

const DAY_MS = 24 * 60 * 60 * 1000;

export const PRE_PRODUCTION_CATEGORIES = [
  "change_of_mind",
  "order_mistake",
  "other",
] as const satisfies readonly RefundRequestCategory[];

export const DEFECT_CATEGORIES = [
  "print_defect",
  "design_mismatch",
  "damaged",
  "wrong_delivery",
  "lost",
  "other",
] as const satisfies readonly RefundRequestCategory[];

export const ALL_REFUND_CATEGORIES = [
  "change_of_mind",
  "order_mistake",
  "print_defect",
  "design_mismatch",
  "damaged",
  "wrong_delivery",
  "lost",
  "other",
] as const satisfies readonly RefundRequestCategory[];

export const REFUND_CATEGORY_LABEL: Record<RefundRequestCategory, string> = {
  change_of_mind: "단순 변심",
  order_mistake: "주문 내용을 잘못 골랐어요",
  print_defect: "인쇄 불량 (번짐·찢어짐·페이지 누락 등)",
  design_mismatch: "미리보기와 디자인이 달라요",
  damaged: "배송 중 파손",
  wrong_delivery: "다른 상품이 왔어요 (오배송)",
  lost: "상품을 받지 못했어요 (분실)",
  other: "기타",
};

export const REFUND_KIND_LABEL: Record<RefundRequestKind, string> = {
  pre_production: "환불 신청",
  defect: "불량·배송 사고 신청",
};

export const REFUND_REQUEST_STATUS_LABEL: Record<RefundRequestStatus, string> = {
  requested: "확인 중",
  approved: "처리 완료",
  rejected: "처리 불가",
};

export type RefundRequestEligibility =
  | {
      kind: "pre_production";
      categories: readonly RefundRequestCategory[];
    }
  | {
      kind: "defect";
      categories: readonly RefundRequestCategory[];
      /** 신청 마감 시각(ISO). */
      deadline: string;
    }
  | {
      kind: "none";
      reason: "not_applicable" | "in_production" | "window_closed";
      /** 화면 안내 문구 — null 이면 안내 없이 숨긴다. */
      message: string | null;
    };

export interface RefundEligibilityOrder {
  status: OrderStatus;
  shipped_at: string | null;
  delivered_at: string | null;
}

function addDays(iso: string, days: number): Date | null {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return null;
  return new Date(t + days * DAY_MS);
}

/** 이 주문에 지금 새 신청을 받을 수 있는가 (처리 대기 신청 존재 여부는 호출 측이 따로 본다). */
export function refundRequestEligibility(
  order: RefundEligibilityOrder,
  now: Date = new Date(),
): RefundRequestEligibility {
  switch (order.status) {
    case "paid":
      return { kind: "pre_production", categories: PRE_PRODUCTION_CATEGORIES };
    case "in_production":
      return {
        kind: "none",
        reason: "in_production",
        message: `제작이 시작되어 단순 변심 환불은 어려워요. 받으신 뒤 인쇄 불량이 있으면 수령 후 ${DEFECT_WINDOW_DAYS}일 이내에 여기서 신청해 주세요.`,
      };
    case "shipped":
    case "delivered": {
      const deadline =
        order.status === "delivered" && order.delivered_at
          ? addDays(order.delivered_at, DEFECT_WINDOW_DAYS)
          : order.shipped_at
            ? addDays(order.shipped_at, IN_TRANSIT_WINDOW_DAYS)
            : null;
      // 발송·완료 시각을 모르면(데이터 이상) 받는 쪽으로 — 관리자가 판단한다.
      const end = deadline ?? new Date(now.getTime() + DEFECT_WINDOW_DAYS * DAY_MS);
      if (now.getTime() > end.getTime()) {
        return {
          kind: "none",
          reason: "window_closed",
          message: `불량·배송 사고 신청 기간(수령 후 ${DEFECT_WINDOW_DAYS}일)이 지났어요. 도움이 필요하시면 고객센터로 연락해 주세요.`,
        };
      }
      return { kind: "defect", categories: DEFECT_CATEGORIES, deadline: end.toISOString() };
    }
    default:
      return { kind: "none", reason: "not_applicable", message: null };
  }
}

export type RefundRequestDecision =
  | { kind: "accept"; requestKind: RefundRequestKind }
  | {
      kind: "reject";
      status: 409 | 400;
      code: "REFUND_REQUEST_NOT_ALLOWED" | "REFUND_WINDOW_CLOSED" | "INVALID_CATEGORY";
      message: string;
    };

/** POST /api/orders/[id]/refund-request 의 판정 (소유권 검증 이후). */
export function decideRefundRequest(
  order: RefundEligibilityOrder,
  category: RefundRequestCategory,
  now: Date = new Date(),
): RefundRequestDecision {
  const e = refundRequestEligibility(order, now);
  if (e.kind === "none") {
    return {
      kind: "reject",
      status: 409,
      code: e.reason === "window_closed" ? "REFUND_WINDOW_CLOSED" : "REFUND_REQUEST_NOT_ALLOWED",
      message:
        e.message ??
        (order.status === "refunded"
          ? "이미 환불된 주문이에요."
          : "이 주문은 환불 신청 대상이 아니에요."),
    };
  }
  if (!e.categories.includes(category)) {
    return {
      kind: "reject",
      status: 400,
      code: "INVALID_CATEGORY",
      message: "신청 사유를 다시 선택해 주세요.",
    };
  }
  return { kind: "accept", requestKind: e.kind };
}

/* ───────────────────────── 진행 타임라인 ───────────────────────── */

export type TimelineStepKey = "paid" | "in_production" | "shipped" | "delivered";

export interface TimelineStep {
  key: TimelineStepKey;
  label: string;
  /** 그 단계에 도달한 시각 — 0034 이전 주문의 제작 시각처럼 모르면 null. */
  at: string | null;
  /** done: 지난 단계 · current: 지금 단계 · upcoming: 아직. */
  state: "done" | "current" | "upcoming";
}

export interface OrderTimeline {
  steps: TimelineStep[];
  /** 취소·환불로 끝난 주문 — 마지막에 별도로 보여 준다. */
  ended: { kind: "cancelled" | "refunded"; label: string; at: string | null } | null;
}

export interface TimelineOrder {
  status: OrderStatus;
  paid_at: string | null;
  in_production_at?: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  cancelled_at?: string | null;
  refunded_at?: string | null;
}

const STEP_ORDER: readonly TimelineStepKey[] = ["paid", "in_production", "shipped", "delivered"];
const STEP_LABEL: Record<TimelineStepKey, string> = {
  paid: "결제 완료",
  in_production: "제작 시작",
  shipped: "발송",
  delivered: "배송 완료",
};

function stepAt(order: TimelineOrder, key: TimelineStepKey): string | null {
  switch (key) {
    case "paid":
      return order.paid_at;
    case "in_production":
      return order.in_production_at ?? null;
    case "shipped":
      return order.shipped_at;
    case "delivered":
      return order.delivered_at;
  }
}

/**
 * 주문 상세의 진행 타임라인. 결제 전 주문, 결제 없이 취소된 주문은 null(타임라인 없음).
 * 취소·환불 주문은 그 전에 기록된 단계만 보여 주고 끝에 취소·환불을 붙인다.
 */
export function buildOrderTimeline(order: TimelineOrder): OrderTimeline | null {
  if (order.status === "pending") return null;

  if (order.status === "cancelled" || order.status === "refunded") {
    if (!order.paid_at) return null;
    const steps: TimelineStep[] = STEP_ORDER.flatMap((key) => {
      const at = stepAt(order, key);
      return at ? [{ key, label: STEP_LABEL[key], at, state: "done" as const }] : [];
    });
    return {
      steps,
      ended:
        order.status === "refunded"
          ? { kind: "refunded", label: "환불 완료", at: order.refunded_at ?? null }
          : { kind: "cancelled", label: "주문 취소", at: order.cancelled_at ?? null },
    };
  }

  const current = STEP_ORDER.indexOf(order.status as TimelineStepKey);
  const steps: TimelineStep[] = STEP_ORDER.map((key, i) => ({
    key,
    label: STEP_LABEL[key],
    at: i <= current ? stepAt(order, key) : null,
    state: i < current ? "done" : i === current ? "current" : "upcoming",
  }));
  return { steps, ended: null };
}
