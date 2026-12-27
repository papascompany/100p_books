// @vitest-environment node
import { describe, expect, it } from "vitest";

import { addBusinessDays, ageLabel, HOLIDAYS_COVERED_THROUGH, isBusinessDayKst, jobAge } from "./aging";

const base = { createdAt: "2026-12-21T01:00:00Z", acceptedAt: null, printedAt: null };

describe("addBusinessDays", () => {
  it("한국 시간 주말을 건너뛴다", () => {
    // 목 10:00 KST + 1영업일 → (금 12-25 성탄절) → 월 10:00 KST
    expect(addBusinessDays(new Date("2026-12-24T01:00:00Z"), 1).toISOString()).toBe("2026-12-28T01:00:00.000Z");
    // 월 + 2영업일 → 수
    expect(addBusinessDays(new Date("2026-12-21T01:00:00Z"), 2).toISOString()).toBe("2026-12-23T01:00:00.000Z");
    // 목 23:30 KST(UTC 로는 목 14:30) — 날짜는 한국 시간 기준
    expect(addBusinessDays(new Date("2026-12-03T14:30:00Z"), 1).toISOString()).toBe("2026-12-04T14:30:00.000Z");
  });

  it("공휴일·대체공휴일을 건너뛴다", () => {
    // 2027 설 연휴(2/6~8) + 대체 2/9 → 금 2/5 + 1영업일 = 수 2/10
    expect(addBusinessDays(new Date("2027-02-05T01:00:00Z"), 1).toISOString()).toBe("2027-02-10T01:00:00.000Z");
    // 추석 9/14~16 → 월 9/13 + 2영업일 = 월 9/20
    expect(addBusinessDays(new Date("2027-09-13T01:00:00Z"), 2).toISOString()).toBe("2027-09-20T01:00:00.000Z");
    expect(isBusinessDayKst(new Date("2027-05-03T01:00:00Z"))).toBe(false); // 대체(노동절)
    expect(isBusinessDayKst(new Date("2027-05-04T01:00:00Z"))).toBe(true);
  });

  it("공휴일 목록이 올해를 덮는다 — 덮인 해의 12월이면 다음 해 월력요항을 추가할 때", () => {
    const now = new Date(Date.now() + 9 * 3600_000); // 한국 시간
    const year = now.getUTCFullYear();
    const month = now.getUTCMonth() + 1;
    expect(year < HOLIDAYS_COVERED_THROUGH || (year === HOLIDAYS_COVERED_THROUGH && month < 12)).toBe(true);
  });
});

describe("jobAge", () => {
  it("대기는 지시 시각부터, 1영업일 넘으면 지연", () => {
    const job = { ...base, status: "queued" as const };
    expect(jobAge(job, new Date("2026-12-22T00:59:00Z"))).toEqual({ since: base.createdAt, days: 0, overdue: false });
    expect(jobAge(job, new Date("2026-12-22T01:01:00Z"))?.overdue).toBe(true);
  });

  it("접수는 접수 시각부터 2영업일", () => {
    const job = { ...base, status: "accepted" as const, acceptedAt: "2026-12-24T01:00:00Z" }; // 목
    // 금 12-25 는 성탄절 → 기한은 화 12-29 10:00
    expect(jobAge(job, new Date("2026-12-28T02:00:00Z"))).toMatchObject({ days: 4, overdue: false }); // 월 11:00
    expect(jobAge(job, new Date("2026-12-29T02:00:00Z"))?.overdue).toBe(true); // 화 11:00
  });

  it("인쇄 완료는 인쇄 시각부터 1영업일, 취소·시각 없음은 null", () => {
    const printed = { ...base, status: "printed" as const, printedAt: "2026-12-21T01:00:00Z" };
    expect(jobAge(printed, new Date("2026-12-23T01:00:00Z"))).toMatchObject({ days: 2, overdue: true });
    expect(jobAge({ ...base, status: "cancelled" }, new Date())).toBeNull();
    expect(jobAge({ ...base, status: "accepted" }, new Date())).toBeNull();
  });
});

describe("ageLabel", () => {
  it("0일은 오늘", () => {
    expect(ageLabel(0)).toBe("오늘");
    expect(ageLabel(3)).toBe("3일째");
  });
});
