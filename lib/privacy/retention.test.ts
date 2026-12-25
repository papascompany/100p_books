import { describe, expect, it } from "vitest";

import { decideAdminEmailRetry } from "@/lib/email/retry-policy";

import {
  AUDIT_LOG_NETWORK_RETENTION_DAYS,
  EMAIL_JOB_RETENTION_DAYS,
  GIFT_RECIPIENT_RETENTION_DAYS,
  isRedactedEmail,
  REDACTED_EMAIL,
  retentionCutoffIso,
} from "./retention";

describe("개인정보 보관 기간 (12-19·12-25 결정)", () => {
  it("선물 이메일 30일 · 메일 기록 90일", () => {
    expect(GIFT_RECIPIENT_RETENTION_DAYS).toBe(30);
    expect(EMAIL_JOB_RETENTION_DAYS).toBe(90);
    expect(AUDIT_LOG_NETWORK_RETENTION_DAYS).toBe(365);
  });

  it("cutoff 는 now - N일", () => {
    const now = Date.parse("2026-12-19T00:00:00Z");
    expect(retentionCutoffIso(30, now)).toBe("2026-11-19T00:00:00.000Z");
  });

  it("가린 주소는 예약 TLD(.invalid)라 실제로 발송될 수 없다", () => {
    expect(REDACTED_EMAIL.endsWith(".invalid")).toBe(true);
    expect(isRedactedEmail(REDACTED_EMAIL)).toBe(true);
    expect(isRedactedEmail("a@example.com")).toBe(false);
    expect(isRedactedEmail(null)).toBe(false);
  });

  it("가린 메일 잡은 관리자 재시도를 거절한다", () => {
    const now = Date.now();
    const updated_at = new Date(now - 60_000).toISOString();
    expect(
      decideAdminEmailRetry({ status: "failed", updated_at, to_email: REDACTED_EMAIL }, now),
    ).toMatchObject({ ok: false, code: "EMAIL_REDACTED" });
    expect(
      decideAdminEmailRetry({ status: "failed", updated_at, to_email: "a@example.com" }, now),
    ).toEqual({ ok: true, staleSending: false });
  });
});
