import type { PrintJobStatus } from "@/lib/db/types";

/**
 * 사내 인쇄 작업 지시 상태 규칙 (0035) — 순수 함수만. DB·네트워크 접근 없음.
 *
 *   queued(대기) → accepted(접수) → printed(인쇄 완료)
 *   진행 중 어느 단계에서든 주문이 취소·환불되면 cancelled(종착).
 *
 * 제작팀이 실수로 누른 단계는 한 칸 되돌릴 수 있다(accepted → queued, printed → accepted).
 * 출고는 이 상태가 아니라 주문의 "발송"(in_production → shipped, 송장 입력) 전이가 맡는다.
 */

export const PRINT_JOB_STATUSES = ["queued", "accepted", "printed", "cancelled"] as const satisfies readonly PrintJobStatus[];

export const PRINT_JOB_STATUS_LABEL: Record<PrintJobStatus, string> = {
  queued: "대기",
  accepted: "접수",
  printed: "인쇄 완료",
  cancelled: "취소됨",
};

/** 제작팀이 화면에서 직접 바꿀 수 있는 전이. cancelled 는 주문 취소·환불로만 간다. */
const MANUAL_TRANSITIONS: Record<PrintJobStatus, readonly PrintJobStatus[]> = {
  queued: ["accepted"],
  accepted: ["printed", "queued"],
  printed: ["accepted"],
  cancelled: [],
};

export type ManualPrintJobTarget = Exclude<PrintJobStatus, "cancelled">;

export function canManuallyTransition(from: PrintJobStatus, to: PrintJobStatus): boolean {
  return MANUAL_TRANSITIONS[from].includes(to);
}

/** 활성(취소 아님) 작업 지시 — 주문당 1건(부분 유니크 인덱스와 같은 조건). */
export function isActivePrintJob(status: PrintJobStatus): boolean {
  return status !== "cancelled";
}

/**
 * PDF 재생성을 막아야 하는가 — 제작팀이 이미 접수·인쇄한 파일과 다른 파일이 생기면 안 된다.
 * 대기(queued) 단계는 아직 출력 전이라 재생성을 허용한다.
 */
export function blocksPdfRebuild(status: PrintJobStatus): boolean {
  return status === "accepted" || status === "printed";
}

/** 출고(발송) 전이를 막는 상태 — 작업 지시가 있으면 '인쇄 완료' 뒤에만 송장을 넣는다. */
export function blocksShipping(status: PrintJobStatus): boolean {
  return status === "queued" || status === "accepted";
}

/** 전이에 맞춰 함께 기록할 시각 컬럼. 되돌릴 때는 뒤 단계 시각을 비운다. */
export function timestampPatch(
  from: PrintJobStatus,
  to: ManualPrintJobTarget,
  nowIso: string,
): { accepted_at?: string | null; printed_at?: string | null } {
  if (from === "queued" && to === "accepted") return { accepted_at: nowIso };
  if (from === "accepted" && to === "printed") return { printed_at: nowIso };
  if (from === "accepted" && to === "queued") return { accepted_at: null };
  if (from === "printed" && to === "accepted") return { printed_at: null };
  return {};
}
