import "server-only";

import { fail, failFromError, ok } from "@/app/api/_lib/response";
import { createAdminSupabase } from "@/lib/db/admin";
import { enqueueEmail } from "@/lib/email/queue";
import { PRINT_OVERDUE_MAIL_ROWS } from "@/lib/email/templates";
import { isBusinessDayKst } from "@/lib/print/aging";
import { printJobsEnabled, productionTeamEmails } from "@/lib/print/jobs";
import { loadOverduePrintJobs } from "@/lib/print/queue";
import { specSummary } from "@/lib/print/spec";
import { PRINT_JOB_STATUS_LABEL } from "@/lib/print/state";
import { verifyCronRequest } from "@/lib/security/cron-auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const LOG_TAG = "[cron/print-overdue]";
const TEMPLATE = "admin.print_overdue" as const;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

const DATE_LABEL = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "long",
  day: "numeric",
  weekday: "short",
});

/** 한국 시간 오늘 0시(UTC ISO). */
function kstDayStartIso(now: Date): string {
  const k = new Date(now.getTime() + KST_OFFSET_MS);
  k.setUTCHours(0, 0, 0, 0);
  return new Date(k.getTime() - KST_OFFSET_MS).toISOString();
}

/**
 * GET /api/cron/print-overdue — 지연 작업 지시 아침 알림 (평일 08:30 KST, vercel.json).
 *
 * 단계 기준 영업일(lib/print/aging.ts)을 넘긴 활성 작업 지시가 있으면 제작팀(활성 관리자 전원)에게
 * 주문 번호·단계·경과일·사양 요약만 담은 메일 1통씩. 다음이면 보내지 않는다:
 *   - 오늘이 영업일이 아님(공휴일 — cron 은 월~금에 돈다)
 *   - `PRINT_JOBS_ENABLED` 꺼짐(0035 적용·플래그 전) · 지연 0건
 *   - 오늘(한국 시간) 이미 보냄 — cron 중복 호출 대비, email_jobs 로 판정
 * `?dryRun=1` 이면 대상만 센다. 매 실행 결과 한 줄을 로그에 남긴다.
 * 인증: lib/security/cron-auth.ts (배포 환경은 Bearer CRON_SECRET 만).
 */
export async function GET(req: Request) {
  try {
    const cronAuth = verifyCronRequest(req);
    if (!cronAuth.ok) return fail(cronAuth.code, cronAuth.message, cronAuth.status);

    const dryRun = new URL(req.url).searchParams.get("dryRun") === "1";
    const now = new Date();
    const skip = (reason: string, extra: Record<string, unknown> = {}) => {
      console.info(`${LOG_TAG} skip=${reason}`);
      return ok({ sent: 0, skipped: reason, ...extra });
    };

    if (!printJobsEnabled()) return skip("flag_off");
    if (!isBusinessDayKst(now)) return skip("not_business_day");

    const admin = createAdminSupabase();
    const overdue = await loadOverduePrintJobs(admin, now);
    if (!overdue.ok) {
      console.warn(`${LOG_TAG} 실패 QUERY_FAILED: ${overdue.message}`);
      return fail("QUERY_FAILED", overdue.message, 500);
    }
    if (overdue.jobs.length === 0) return skip("none");
    if (dryRun) return ok({ sent: 0, dryRun: true, overdue: overdue.jobs.length });

    const { data: already, error: dupErr } = await admin
      .from("email_jobs")
      .select("id")
      .eq("template", TEMPLATE)
      .gte("created_at", kstDayStartIso(now))
      .limit(1);
    if (dupErr) {
      console.warn(`${LOG_TAG} 실패 DEDUPE_QUERY_FAILED: ${dupErr.message}`);
      return fail("DEDUPE_QUERY_FAILED", dupErr.message, 500);
    }
    if ((already ?? []).length > 0) return skip("already_sent_today", { overdue: overdue.jobs.length });

    const emails = await productionTeamEmails(admin);
    if (emails === null) return fail("RECIPIENT_QUERY_FAILED", "관리자 조회에 실패했어요.", 500);
    if (emails.length === 0) return skip("no_recipients", { overdue: overdue.jobs.length });

    const context = {
      kind: "admin_print_overdue" as const,
      dateLabel: DATE_LABEL.format(now),
      total: overdue.jobs.length,
      items: overdue.jobs.slice(0, PRINT_OVERDUE_MAIL_ROWS).map(({ job, age }) => ({
        orderNumber: job.orderNumber,
        stage: PRINT_JOB_STATUS_LABEL[job.status],
        days: age.days,
        summary: specSummary(job.spec),
      })),
    };
    const results = await Promise.all(
      emails.map((email) => enqueueEmail({ template: TEMPLATE, to: { email }, context })),
    );
    const queued = results.filter((r) => r.ok).length;
    console.info(`${LOG_TAG} overdue=${overdue.jobs.length} recipients=${emails.length} queued=${queued}`);
    return ok({ sent: queued, overdue: overdue.jobs.length, recipients: emails.length });
  } catch (err) {
    console.warn(`${LOG_TAG} 실패 EXCEPTION`);
    return failFromError(err);
  }
}
