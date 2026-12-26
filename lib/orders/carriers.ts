/**
 * 배송사 식별자 ↔ 표시 라벨 — 관리자 송장 입력(OrderActions)과 사용자 주문 상세가 함께 쓴다.
 * `orders.tracking_carrier` 에는 value 가 저장된다(0008_orders_tracking.sql).
 */
export const CARRIER_OPTIONS = [
  { value: "cj", label: "CJ대한통운" },
  { value: "logen", label: "로젠택배" },
  { value: "hanjin", label: "한진택배" },
  { value: "lotte", label: "롯데택배" },
  { value: "post", label: "우체국택배" },
  { value: "etc", label: "기타" },
] as const;

export type CarrierValue = (typeof CARRIER_OPTIONS)[number]["value"];

/**
 * 자사 출고에 쓰는 택배사(2026-12-26 결정: CJ대한통운 + 로젠택배, docs/PRINT-ORDER-DECISIONS.md A3).
 * 제작 대기열의 빠른 출고 칸은 이 둘만 보여 준다. 주문 상세의 송장 입력은 예외 출고용으로 전체 목록을 둔다.
 */
export const IN_HOUSE_CARRIERS = ["cj", "logen"] as const satisfies readonly CarrierValue[];

export const IN_HOUSE_CARRIER_OPTIONS = CARRIER_OPTIONS.filter((c) =>
  (IN_HOUSE_CARRIERS as readonly string[]).includes(c.value),
);

/** 저장된 배송사 값 → 라벨. 모르는 값은 원문, 비어 있으면 빈 문자열. */
export function carrierLabel(value: string | null | undefined): string {
  if (!value) return "";
  return CARRIER_OPTIONS.find((c) => c.value === value)?.label ?? value;
}
