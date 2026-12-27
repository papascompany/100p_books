import type { PrintJobStatus } from "@/lib/db/types";

/**
 * 제작 대기열 지연 판정 — 단계에 들어온 뒤 기준 영업일을 넘기면 '지연'.
 *
 * 기준은 2026-12-27 제안 기본값이다(약관·안내에 제작 기간 문구가 없다). 바꾸려면 이 상수만 고친다.
 * 영업일 = 한국 시간 월~금. 공휴일은 세지 않는다(연휴 직후 하루쯤 일찍 '지연'이 뜰 수 있다).
 */
export const PRINT_JOB_DUE_BUSINESS_DAYS: Record<Exclude<PrintJobStatus, "cancelled">, number> = {
  queued: 1, // 작업 지시 → 접수
  accepted: 2, // 접수 → 인쇄 완료
  printed: 1, // 인쇄 완료 → 발송
};

const DAY_MS = 24 * 60 * 60 * 1000;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** since 에서 영업일 n 일 뒤의 같은 시각(한국 시간 주말은 건너뛴다). */
export function addBusinessDays(since: Date, n: number): Date {
  let t = since.getTime();
  let left = n;
  while (left > 0) {
    t += DAY_MS;
    const dow = new Date(t + KST_OFFSET_MS).getUTCDay(); // 한국 시간 요일
    if (dow !== 0 && dow !== 6) left -= 1;
  }
  return new Date(t);
}

export interface JobTimes {
  status: PrintJobStatus;
  createdAt: string;
  acceptedAt: string | null;
  printedAt: string | null;
}

export interface JobAge {
  /** 현재 단계에 들어온 시각. */
  since: string;
  /** 경과 일수(달력 기준, 내림). 0 = 오늘. */
  days: number;
  overdue: boolean;
}

/** 현재 단계 경과·지연. 취소이거나 시각이 없으면 null. */
export function jobAge(job: JobTimes, now: Date = new Date()): JobAge | null {
  if (job.status === "cancelled") return null;
  const since =
    job.status === "queued" ? job.createdAt : job.status === "accepted" ? job.acceptedAt : job.printedAt;
  if (!since) return null;
  const start = new Date(since);
  if (!Number.isFinite(start.getTime())) return null;
  const days = Math.max(0, Math.floor((now.getTime() - start.getTime()) / DAY_MS));
  const overdue = now.getTime() > addBusinessDays(start, PRINT_JOB_DUE_BUSINESS_DAYS[job.status]).getTime();
  return { since, days, overdue };
}

/** 배지 문구 — "오늘" / "3일째". */
export function ageLabel(days: number): string {
  return days === 0 ? "오늘" : `${days}일째`;
}
