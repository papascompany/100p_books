import Link from "next/link";

import { createAdminSupabase } from "@/lib/db/admin";
import type { PrintJobStatus } from "@/lib/db/types";
import { carrierLabel } from "@/lib/orders/carriers";
import { ageLabel, jobAge, PRINT_JOB_DUE_BUSINESS_DAYS } from "@/lib/print/aging";
import { printJobsEnabled } from "@/lib/print/jobs";
import { loadPrintQueue, type QueueJob } from "@/lib/print/queue";
import { specSummary, unknownMaterialCount } from "@/lib/print/spec";
import { PRINT_JOB_STATUS_LABEL } from "@/lib/print/state";

import { CreatePrintJobButton, PrintJobStepButtons, ShipOrderForm } from "./PrintJobButtons";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const DT = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

const fmt = (iso: string | null) => (iso ? DT.format(new Date(iso)) : "—");

const SECTIONS: Array<{ status: Exclude<PrintJobStatus, "cancelled">; title: string; hint: string }> = [
  { status: "queued", title: "대기", hint: "작업 지시서를 출력해 접수해 주세요." },
  { status: "accepted", title: "접수 · 인쇄 중", hint: "접수 뒤에는 PDF 재생성이 막혀요. 다시 만들려면 '대기로'를 누르세요." },
  { status: "printed", title: "인쇄 완료 · 출고 대기", hint: "택배사(CJ대한통운·로젠택배)와 송장번호를 넣고 발송하면 '최근 7일 출고'로 옮겨지고 고객에게 발송 안내가 나가요. 다른 택배사는 주문 화면에서 입력하세요." },
];

const TONE: Record<PrintJobStatus, string> = {
  queued: "bg-amber-100 text-amber-900",
  accepted: "bg-sky-100 text-sky-900",
  printed: "bg-emerald-100 text-emerald-900",
  cancelled: "bg-rose-100 text-rose-900",
};

function JobRow({ job, actions = true, now }: { job: QueueJob; actions?: boolean; now?: Date }) {
  const unknown = unknownMaterialCount(job.spec);
  const age = now ? jobAge(job, now) : null;
  return (
    <li className="flex flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:justify-between">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/admin/orders/${job.orderId}`}
            className="font-mono text-sm font-semibold hover:underline"
          >
            {job.orderNumber}
          </Link>
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${TONE[job.status]}`}>
            {PRINT_JOB_STATUS_LABEL[job.status]}
          </span>
          {age ? (
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                age.overdue ? "bg-rose-100 text-rose-900" : "bg-muted text-muted-foreground"
              }`}
            >
              {ageLabel(age.days)}
              {age.overdue ? " · 지연" : ""}
            </span>
          ) : null}
          {unknown > 0 && job.status !== "cancelled" ? (
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              사양 확인 필요 {unknown}
            </span>
          ) : null}
        </div>
        <p className="text-sm">{specSummary(job.spec)}</p>
        <p className="text-xs text-muted-foreground">
          지시 {fmt(job.createdAt)}
          {job.acceptedAt ? ` · 접수 ${fmt(job.acceptedAt)}` : ""}
          {job.printedAt ? ` · 인쇄 완료 ${fmt(job.printedAt)}` : ""}
          {job.cancelledAt ? ` · 취소 ${fmt(job.cancelledAt)}${job.cancelReason ? ` (${job.cancelReason})` : ""}` : ""}
        </p>
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Link
            href={`/admin/print-jobs/${job.id}/sheet`}
            className="text-sm text-coral-700 underline-offset-4 hover:underline dark:text-coral-600"
          >
            작업 지시서
          </Link>
          <PrintJobStepButtons id={job.id} status={job.status} />
          {job.status === "printed" ? (
            <ShipOrderForm orderId={job.orderId} orderNumber={job.orderNumber} />
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

export default async function AdminPrintJobsPage() {
  const queue = await loadPrintQueue(createAdminSupabase());
  const autoOn = printJobsEnabled();
  const now = new Date();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">제작 대기열</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          제작 시작한 주문의 인쇄 작업 지시. 대기 → 접수 → 인쇄 완료 순서로 처리하고, 인쇄 완료 줄에서 송장을 넣어
          발송하면 &lsquo;최근 7일 출고&rsquo;로 옮겨져요.
        </p>
        {!autoOn ? (
          <p className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            자동 생성이 꺼져 있어요(PRINT_JOBS_ENABLED). 제작 시작해도 작업 지시가 자동으로 생기지 않으니, 아래
            &lsquo;작업 지시 없음&rsquo;에서 직접 만들어 주세요.
          </p>
        ) : null}
      </header>

      {!queue.ok ? (
        <p className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-900">
          대기열을 불러오지 못했어요. 마이그레이션 0035 가 운영 DB 에 적용됐는지 확인해 주세요. ({queue.message})
        </p>
      ) : (
        <>
          {SECTIONS.map((sec) => {
            const jobs = queue.active.filter((j) => j.status === sec.status);
            return (
              <section key={sec.status} aria-labelledby={`sec-${sec.status}`}>
                <div className="mb-2 flex items-baseline justify-between gap-2">
                  <h2 id={`sec-${sec.status}`} className="text-base font-semibold">
                    {sec.title} <span className="text-muted-foreground">{jobs.length}</span>
                  </h2>
                  <p className="text-xs text-muted-foreground">{sec.hint}</p>
                </div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>{PRINT_JOB_DUE_BUSINESS_DAYS[sec.status]}영업일을 넘기면 &lsquo;지연&rsquo;으로 표시돼요.</span>
                  {sec.status !== "printed" && jobs.length > 0 ? (
                    <Link
                      href={`/admin/print-jobs/sheets?status=${sec.status}`}
                      className="text-sm text-coral-700 underline-offset-4 hover:underline dark:text-coral-600"
                    >
                      {sec.title} 작업 지시서 한 번에 인쇄 ({jobs.length}장)
                    </Link>
                  ) : null}
                </div>
                <ul className="divide-y rounded-2xl border bg-card shadow-soft">
                  {jobs.length === 0 ? (
                    <li className="px-4 py-5 text-center text-sm text-muted-foreground">없어요.</li>
                  ) : (
                    jobs.map((j) => <JobRow key={j.id} job={j} now={now} />)
                  )}
                </ul>
              </section>
            );
          })}

          <section aria-labelledby="sec-missing">
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <h2 id="sec-missing" className="text-base font-semibold">
                작업 지시 없음 <span className="text-muted-foreground">{queue.missing.length}</span>
              </h2>
              <p className="text-xs text-muted-foreground">제작 중인데 작업 지시가 없는 주문</p>
            </div>
            <ul className="divide-y rounded-2xl border bg-card shadow-soft">
              {queue.missing.length === 0 ? (
                <li className="px-4 py-5 text-center text-sm text-muted-foreground">없어요.</li>
              ) : (
                queue.missing.map((o) => (
                  <li key={o.orderId} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <Link
                        href={`/admin/orders/${o.orderId}`}
                        className="font-mono text-sm font-semibold hover:underline"
                      >
                        {o.orderNumber}
                      </Link>
                      <p className="text-xs text-muted-foreground">제작 시작 {fmt(o.inProductionAt)}</p>
                    </div>
                    <CreatePrintJobButton orderId={o.orderId} />
                  </li>
                ))
              )}
            </ul>
          </section>

          {queue.recentShipped.length > 0 ? (
            <section aria-labelledby="sec-shipped">
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <h2 id="sec-shipped" className="text-base font-semibold">
                  최근 7일 출고 <span className="text-muted-foreground">{queue.recentShipped.length}</span>
                </h2>
                <p className="text-xs text-muted-foreground">송장을 고칠 때는 주문 화면에서</p>
              </div>
              <ul className="divide-y rounded-2xl border bg-card shadow-soft">
                {queue.recentShipped.map((j) => (
                  <li key={j.id} className="flex flex-col gap-1 px-4 py-3 md:flex-row md:items-center md:justify-between">
                    <div className="min-w-0 space-y-1">
                      <Link
                        href={`/admin/orders/${j.orderId}`}
                        className="font-mono text-sm font-semibold hover:underline"
                      >
                        {j.orderNumber}
                      </Link>
                      <p className="text-sm">{specSummary(j.spec)}</p>
                    </div>
                    <p className="text-sm text-muted-foreground md:text-right">
                      {carrierLabel(j.trackingCarrier) || "택배"} · <span className="font-mono">{j.trackingNo ?? "—"}</span>
                      <br className="hidden md:block" />
                      <span className="text-xs"> 발송 {fmt(j.shippedAt)}</span>
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {queue.recentCancelled.length > 0 ? (
            <section aria-labelledby="sec-cancelled">
              <h2 id="sec-cancelled" className="mb-2 text-base font-semibold">
                최근 7일 취소 <span className="text-muted-foreground">{queue.recentCancelled.length}</span>
              </h2>
              <ul className="divide-y rounded-2xl border bg-card shadow-soft">
                {queue.recentCancelled.map((j) => (
                  <JobRow key={j.id} job={j} actions={false} />
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
