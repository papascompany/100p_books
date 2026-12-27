// @vitest-environment node
import { describe, expect, it } from "vitest";

import { addBusinessDays, ageLabel, jobAge } from "./aging";

const base = { createdAt: "2026-12-21T01:00:00Z", acceptedAt: null, printedAt: null };

describe("addBusinessDays", () => {
  it("한국 시간 주말을 건너뛴다", () => {
    // 금 10:00 KST + 1영업일 → 월 10:00 KST
    expect(addBusinessDays(new Date("2026-12-25T01:00:00Z"), 1).toISOString()).toBe("2026-12-28T01:00:00.000Z");
    // 월 + 2영업일 → 수
    expect(addBusinessDays(new Date("2026-12-21T01:00:00Z"), 2).toISOString()).toBe("2026-12-23T01:00:00.000Z");
    // 금 23:30 KST(UTC 로는 금 14:30) — 요일은 한국 시간 기준
    expect(addBusinessDays(new Date("2026-12-25T14:30:00Z"), 1).toISOString()).toBe("2026-12-28T14:30:00.000Z");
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
    expect(jobAge(job, new Date("2026-12-28T00:00:00Z"))).toMatchObject({ days: 3, overdue: false }); // 월 09:00
    expect(jobAge(job, new Date("2026-12-28T02:00:00Z"))?.overdue).toBe(true); // 월 11:00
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
