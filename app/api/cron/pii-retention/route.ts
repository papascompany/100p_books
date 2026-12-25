import "server-only";

import { fail, failFromError, ok } from "@/app/api/_lib/response";
import { createAdminSupabase } from "@/lib/db/admin";
import {
  AUDIT_LOG_NETWORK_RETENTION_DAYS,
  EMAIL_JOB_REDACTABLE_STATUSES,
  EMAIL_JOB_RETENTION_DAYS,
  GIFT_RECIPIENT_RETENTION_DAYS,
  REDACTED_AUDIT_LOG_PATCH,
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

const LOG_TAG = "[cron/pii-retention]";

/** 실패도 런타임 로그에 남긴다 — 응답 본문은 로그에 없어 실패한 실행을 사후에 알 수 없다. */
type IdRows = Promise<{ data: { id: string }[] | null; error: { message: string } | null }>;
interface AuditLogSelect {
  lt: (col: "created_at", v: string) => AuditLogSelect;
  or: (filter: string) => AuditLogSelect;
  order: (col: "created_at", o: { ascending: boolean }) => AuditLogSelect;
  limit: (n: number) => IdRows;
}
interface AuditLogTable {
  select: (cols: "id") => AuditLogSelect;
  update: (patch: typeof REDACTED_AUDIT_LOG_PATCH) => {
    in: (col: "id", ids: string[]) => { select: (cols: "id") => IdRows };
  };
}

function failLogged(code: string, message: string) {
  console.warn(`${LOG_TAG} 실패 ${code}: ${message}`);
  return fail(code, message, 500);
}

/**
 * GET /api/cron/pii-retention — 개인정보 보관 기간 정리 (매일, lib/privacy/retention.ts).
 *
 *   1) gifts: 수령(claimed_at) 또는 수령 기한(expires_at) 이 30일 지난 선물의 받는 사람 이메일·메시지를 가린다.
 *      기한 전(pending) 선물은 expires_at 이 미래라 대상이 아니다 — 수령 링크를 깨지 않는다.
 *   2) email_jobs: 생성 90일이 지난 sent·failed·cancelled 잡의 받는 주소·이름·본문·변수를 가린다.
 *      pending·sending 은 건드리지 않는다. 가린 잡은 관리자 재시도도 막힌다(retry-policy).
 *   3) audit_logs: 생성 1년이 지난 관리자 감사 로그의 ip_address·user_agent 를 지운다(작업 기록은 남김).
 *
 * 행은 지우지 않고 값만 바꾼다(되돌릴 수 없음). `?dryRun=1` 이면 대상 건수만 센다.
 * 매 실행 `[cron/pii-retention] gifts=가림/대상 email_jobs=가림/대상 audit_logs=가림/대상 more=…` 한 줄을 남긴다(실패는 warn).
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
    const auditCutoff = retentionCutoffIso(AUDIT_LOG_NETWORK_RETENTION_DAYS, start);
    const admin = createAdminSupabase();

    // ── 1) 선물 받는 사람 이메일 ──
    const { data: giftRows, error: giftErr } = await admin
      .from("gifts")
      .select("id")
      .neq("recipient_email", REDACTED_EMAIL)
      .or(`expires_at.lt.${giftCutoff},claimed_at.lt.${giftCutoff}`)
      .order("created_at", { ascending: true })
      .limit(BATCH);
    if (giftErr) return failLogged("GIFT_QUERY_FAILED", giftErr.message);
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
    if (jobErr) return failLogged("EMAIL_JOB_QUERY_FAILED", jobErr.message);
    const jobIds = (jobRows ?? []).map((r) => r.id as string);

    // ── 3) 관리자 감사 로그 접속 정보 ──
    // audit_logs 는 lib/db/types.ts 에 없어 기존 관례(lib/admin/audit.ts)처럼 최소 형태로만 다룬다.
    const auditTable = () => (admin as unknown as { from: (t: "audit_logs") => AuditLogTable }).from("audit_logs");
    const { data: auditRows, error: auditErr } = await auditTable()
      .select("id")
      .lt("created_at", auditCutoff)
      .or("ip_address.not.is.null,user_agent.not.is.null")
      .order("created_at", { ascending: true })
      .limit(BATCH);
    if (auditErr) return failLogged("AUDIT_LOG_QUERY_FAILED", auditErr.message);
    const auditIds = (auditRows ?? []).map((r) => r.id);

    let giftsRedacted = 0;
    let emailJobsRedacted = 0;
    let auditLogsRedacted = 0;
    if (!dryRun) {
      if (giftIds.length > 0) {
        const { data, error } = await admin
          .from("gifts")
          .update(REDACTED_GIFT_PATCH)
          .in("id", giftIds)
          .neq("recipient_email", REDACTED_EMAIL)
          .select("id");
        if (error) return failLogged("GIFT_REDACT_FAILED", error.message);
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
        if (error) return failLogged("EMAIL_JOB_REDACT_FAILED", error.message);
        emailJobsRedacted = data?.length ?? 0;
      }
      if (auditIds.length > 0) {
        const { data, error } = await auditTable()
          .update(REDACTED_AUDIT_LOG_PATCH)
          .in("id", auditIds)
          .select("id");
        if (error) return failLogged("AUDIT_LOG_REDACT_FAILED", error.message);
        auditLogsRedacted = data?.length ?? 0;
      }
    }

    const more = giftIds.length === BATCH || jobIds.length === BATCH || auditIds.length === BATCH;
    // 되돌릴 수 없는 변경이라 매 실행 건수를 런타임 로그에 남긴다(개인정보 없이 건수만) —
    // cron 응답 본문은 로그에 없어, 이 한 줄이 "언제 몇 건을 가렸나"의 유일한 사후 근거다(런북 §13).
    console.info(
      `${LOG_TAG} ${dryRun ? "dryRun " : ""}gifts=${giftsRedacted}/${giftIds.length}` +
        ` email_jobs=${emailJobsRedacted}/${jobIds.length}` +
        ` audit_logs=${auditLogsRedacted}/${auditIds.length} more=${more}`,
    );

    return ok({
      dryRun,
      giftRetentionDays: GIFT_RECIPIENT_RETENTION_DAYS,
      emailRetentionDays: EMAIL_JOB_RETENTION_DAYS,
      giftsMatched: giftIds.length,
      giftsRedacted,
      emailJobsMatched: jobIds.length,
      emailJobsRedacted,
      auditLogRetentionDays: AUDIT_LOG_NETWORK_RETENTION_DAYS,
      auditLogsMatched: auditIds.length,
      auditLogsRedacted,
      // 배치 상한에 닿았으면 남은 분량이 있다 — 다음 실행에서 이어서 처리.
      more,
      durationMs: Date.now() - start,
    });
  } catch (err) {
    return failFromError(err);
  }
}
