import type { PrintJobStatus } from "@/lib/db/types";

/**
 * 제작 대기열 지연 판정 — 단계에 들어온 뒤 기준 영업일을 넘기면 '지연'.
 *
 * 기준은 2026-12-27 제안 기본값이다(약관·안내에 제작 기간 문구가 없다). 바꾸려면 이 상수만 고친다.
 * 영업일 = 한국 시간 월~금 중 아래 공휴일이 아닌 날.
 */
export const PRINT_JOB_DUE_BUSINESS_DAYS: Record<Exclude<PrintJobStatus, "cancelled">, number> = {
  queued: 1, // 작업 지시 → 접수
  accepted: 2, // 접수 → 인쇄 완료
  printed: 1, // 인쇄 완료 → 발송
};

/**
 * 관공서 공휴일(대체공휴일 포함) — 2027 은 한국천문연구원 천문우주지식정보 2027 월력 표(우주항공청 월력요항 기준,
 * 2026-06-30 자료, 2026-12-27 확인). 노동절(5/1)·제헌절(7/17)이 들어 있다. 선거일·임시공휴일은 지정될 때 추가.
 * 해마다 6월 무렵 다음 해 월력요항이 나오면 추가하고 HOLIDAYS_COVERED_THROUGH 를 올린다
 * (aging.test.ts 가 덮인 해의 12월부터 실패해 알려 준다). 덮이지 않은 해는 주말만 뺀다.
 */
export const HOLIDAYS_COVERED_THROUGH = 2027;
const KR_HOLIDAYS: ReadonlySet<string> = new Set([
  "2026-12-25",
  // 2027
  "2027-01-01",
  "2027-02-06",
  "2027-02-07",
  "2027-02-08",
  "2027-02-09", // 대체(설날)
  "2027-03-01",
  "2027-05-01", // 노동절
  "2027-05-03", // 대체(노동절)
  "2027-05-05",
  "2027-05-13",
  "2027-06-06",
  "2027-07-17", // 제헌절
  "2027-07-19", // 대체(제헌절)
  "2027-08-15",
  "2027-08-16", // 대체(광복절)
  "2027-09-14",
  "2027-09-15",
  "2027-09-16",
  "2027-10-03",
  "2027-10-04", // 대체(개천절)
  "2027-10-09",
  "2027-10-11", // 대체(한글날)
  "2027-12-25",
  "2027-12-27", // 대체(기독탄신일)
]);

const DAY_MS = 24 * 60 * 60 * 1000;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** 한국 시간 기준 영업일인지(주말·공휴일 아님). */
export function isBusinessDayKst(t: Date): boolean {
  const k = new Date(t.getTime() + KST_OFFSET_MS);
  const dow = k.getUTCDay();
  if (dow === 0 || dow === 6) return false;
  return !KR_HOLIDAYS.has(k.toISOString().slice(0, 10));
}

/** since 에서 영업일 n 일 뒤의 같은 시각(한국 시간 주말·공휴일은 건너뛴다). */
export function addBusinessDays(since: Date, n: number): Date {
  let t = since.getTime();
  let left = n;
  while (left > 0) {
    t += DAY_MS;
    if (isBusinessDayKst(new Date(t))) left -= 1;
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
