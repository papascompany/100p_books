import "server-only";

import { fail, failFromError, ok } from "@/app/api/_lib/response";
import { createAdminSupabase } from "@/lib/db/admin";
import {
  EMAIL_JOB_REDACTABLE_STATUSES,
  EMAIL_JOB_RETENTION_DAYS,
  GIFT_RECIPIENT_RETENTION_DAYS,
  REDACTED_EMAIL,
  REDACTED_EMAIL_JOB_PATCH,
  REDACTED_GIFT_PATCH,
  retentionCutoffIso,
} from "@/lib/privacy/retention";
import { verifyCronRequest } from "@/lib/security/cron-auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

/** 한 번에 가리는 최대 행 수(테이블별) — 밀린 분량은 다음 날 이어서 처리한다. */
const BATCH = 500;

/**
 * GET /api/cron/pii-retention — 개인정보 보관 기간 정리 (매일, lib/privacy/retention.ts).
 *
 *   1) gifts: 수령(claimed_at) 또는 수령 기한(expires_at) 이 30일 지난 선물의 받는 사람 이메일·메시지를 가린다.
 *      기한 전(pending) 선물은 expires_at 이 미래라 대상이 아니다 — 수령 링크를 깨지 않는다.
 *   2) email_jobs: 생성 90일이 지난 sent·failed·cancelled 잡의 받는 주소·이름·본문·변수를 가린다.
 *      pending·sending 은 건드리지 않는다. 가린 잡은 관리자 재시도도 막힌다(retry-policy).
 *
 * 행은 지우지 않고 값만 바꾼다(되돌릴 수 없음). `?dryRun=1` 이면 대상 건수만 센다.
 * 인증: lib/security/cron-auth.ts (배포 환경은 Bearer CRON_SECRET 만).
 */
export async function GET(req: Request) {
  try {
    const cronAuth = verifyCronRequest(req);
    if (!cronAuth.ok) return fail(cronAuth.code, cronAuth.message, cronAuth.status);

    const dryRun = new URL(req.url).searchParams.get("dryRun") === "1";
    const start = Date.now();
    const giftCutoff = retentionCutoffIso(GIFT_RECIPIENT_RETENTION_DAYS, start);
    const emailCutoff = retentionCutoffIso(EMAIL_JOB_RETENTION_DAYS, start);
    const admin = createAdminSupabase();

    // ── 1) 선물 받는 사람 이메일 ──
    const { data: giftRows, error: giftErr } = await admin
      .from("gifts")
      .select("id")
      .neq("recipient_email", REDACTED_EMAIL)
      .or(`expires_at.lt.${giftCutoff},claimed_at.lt.${giftCutoff}`)
      .order("created_at", { ascending: true })
      .limit(BATCH);
    if (giftErr) return fail("GIFT_QUERY_FAILED", giftErr.message, 500);
    const giftIds = (giftRows ?? []).map((r) => r.id as string);

    // ── 2) 메일 기록 ──
    const { data: jobRows, error: jobErr } = await admin
      .from("email_jobs")
      .select("id")
      .in("status", [...EMAIL_JOB_REDACTABLE_STATUSES])
      .lt("created_at", emailCutoff)
      .neq("to_email", REDACTED_EMAIL)
      .order("created_at", { ascending: true })
      .limit(BATCH);
    if (jobErr) return fail("EMAIL_JOB_QUERY_FAILED", jobErr.message, 500);
    const jobIds = (jobRows ?? []).map((r) => r.id as string);

    let giftsRedacted = 0;
    let emailJobsRedacted = 0;
    if (!dryRun) {
      if (giftIds.length > 0) {
        const { data, error } = await admin
          .from("gifts")
          .update(REDACTED_GIFT_PATCH)
          .in("id", giftIds)
          .neq("recipient_email", REDACTED_EMAIL)
          .select("id");
        if (error) return fail("GIFT_REDACT_FAILED", error.message, 500);
        giftsRedacted = data?.length ?? 0;
      }
      if (jobIds.length > 0) {
        // 조회 뒤 상태가 바뀐(예: 관리자가 재시도로 pending 으로 돌린) 잡은 조건으로 다시 걸러 건드리지 않는다.
        const { data, error } = await admin
          .from("email_jobs")
          .update(REDACTED_EMAIL_JOB_PATCH)
          .in("id", jobIds)
          .in("status", [...EMAIL_JOB_REDACTABLE_STATUSES])
          .select("id");
        if (error) return fail("EMAIL_JOB_REDACT_FAILED", error.message, 500);
        emailJobsRedacted = data?.length ?? 0;
      }
    }

    return ok({
      dryRun,
      giftRetentionDays: GIFT_RECIPIENT_RETENTION_DAYS,
      emailRetentionDays: EMAIL_JOB_RETENTION_DAYS,
      giftsMatched: giftIds.length,
      giftsRedacted,
      emailJobsMatched: jobIds.length,
      emailJobsRedacted,
      // 배치 상한에 닿았으면 남은 분량이 있다 — 다음 실행에서 이어서 처리.
      more: giftIds.length === BATCH || jobIds.length === BATCH,
      durationMs: Date.now() - start,
    });
  } catch (err) {
    return failFromError(err);
  }
}
