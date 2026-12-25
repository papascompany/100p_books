/**
 * 개인정보 보관 기간 정리 (2026-12-19 결정 — STATUS §0-52, /privacy 3절).
 *
 *   - 선물 받는 사람 이메일·메시지: 수령했거나 수령 기한이 지난 날부터 30일 뒤 가린다.
 *   - 발송한 메일 기록(받는 주소·이름·본문·템플릿 변수): 생성 후 90일 뒤 가린다.
 *     언제·어떤 종류의 메일을 보냈는지(template·subject·status·sent_at)와 발송 결과는 남긴다.
 *   - 관리자 감사 로그의 접속 정보(IP·브라우저): 생성 후 1년 뒤 지운다(2026-12-25 결정 — STATUS §0-55).
 *     누가·언제·무엇을 했는지(actor·action·target·details)는 남긴다.
 *
 * 행을 지우지 않고 값만 가린다 — 선물 기록은 계약·결제 기록(전자상거래법 5년)과 함께 남아야 하고,
 * 메일 기록은 발송 통계·감사용으로 남긴다. 가린 값(REDACTED_EMAIL)은 다시 처리하지 않는 표시도 겸한다.
 * 실행은 /api/cron/pii-retention (매일).
 */

export const GIFT_RECIPIENT_RETENTION_DAYS = 30;
export const EMAIL_JOB_RETENTION_DAYS = 90;
export const AUDIT_LOG_NETWORK_RETENTION_DAYS = 365;

/** 가린 이메일 자리 — `.invalid` 는 예약 TLD 라 어떤 경로로도 실제 발송되지 않는다(RFC 2606). */
export const REDACTED_EMAIL = "redacted@redacted.invalid";

/** 아직 보내야 하거나 보내는 중인 잡은 가리지 않는다. */
export const EMAIL_JOB_REDACTABLE_STATUSES = ["sent", "failed", "cancelled"] as const;

const DAY_MS = 86_400_000;

export function retentionCutoffIso(days: number, nowMs: number): string {
  return new Date(nowMs - days * DAY_MS).toISOString();
}

export function isRedactedEmail(email: string | null | undefined): boolean {
  return email === REDACTED_EMAIL;
}

export const REDACTED_GIFT_PATCH = {
  recipient_email: REDACTED_EMAIL,
  message: null,
} as const;

export const REDACTED_AUDIT_LOG_PATCH = {
  ip_address: null,
  user_agent: null,
} as const;

export const REDACTED_EMAIL_JOB_PATCH = {
  to_email: REDACTED_EMAIL,
  to_name: null,
  body_text: "",
  body_html: null,
  context: {},
} as const;
