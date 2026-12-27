import { headers } from "next/headers";
import Link from "next/link";

import { createAdminSupabase } from "@/lib/db/admin";
import { adminOrderUrl, qrPath } from "@/lib/print/qr";
import { BATCH_SHEET_LIMIT, loadActivePrintJobsByStatus } from "@/lib/print/queue";
import { PRINT_JOB_STATUS_LABEL } from "@/lib/print/state";

import { PrintSheetButton } from "../PrintJobButtons";
import { PrintJobSheet } from "../PrintJobSheet";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * 작업 지시서 묶음 인쇄 — 한 단계(기본 대기)의 작업 지시서를 A4 한 장씩 이어 붙여 한 번에 출력한다.
 * 인쇄만 할 뿐 상태는 바꾸지 않는다(접수는 대기열에서 건별로).
 */
export default async function PrintJobSheetsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[] }>;
}) {
  const sp = await searchParams;
  const status = sp.status === "accepted" ? "accepted" : "queued";
  const res = await loadActivePrintJobsByStatus(createAdminSupabase(), status);

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  const origin = host ? `${proto}://${host}` : null;
  const label = PRINT_JOB_STATUS_LABEL[status];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link href="/admin/print-jobs" className="text-sm text-muted-foreground hover:underline">
          ← 제작 대기열
        </Link>
        {res.ok && res.jobs.length > 0 ? <PrintSheetButton /> : null}
      </div>

      <header className="print:hidden">
        <h1 className="font-display text-2xl font-semibold tracking-tight">작업 지시서 묶음 인쇄 · {label}</h1>
        {res.ok ? (
          <p className="mt-1 text-sm text-muted-foreground">
            {res.jobs.length}장 · 오래된 순. 한 장에 주문 하나씩 나뉘어 출력돼요. 인쇄만 하고 상태는 바뀌지 않아요.
            {res.truncated ? ` 한 번에 ${BATCH_SHEET_LIMIT}장까지라 나머지는 이 묶음을 처리한 뒤 다시 여세요.` : ""}
          </p>
        ) : null}
      </header>

      {!res.ok ? (
        <p className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-900">
          작업 지시를 불러오지 못했어요. 마이그레이션 0035 가 운영 DB 에 적용됐는지 확인해 주세요. ({res.message})
        </p>
      ) : res.jobs.length === 0 ? (
        <p className="rounded-2xl border bg-card px-4 py-5 text-center text-sm text-muted-foreground">
          {label} 상태의 작업 지시가 없어요.
        </p>
      ) : (
        res.jobs.map((job, i) => {
          const url = adminOrderUrl(job.orderId, origin);
          return (
            <PrintJobSheet
              key={job.id}
              job={job}
              qr={url ? qrPath(url) : null}
              className={i < res.jobs.length - 1 ? "print:break-after-page" : ""}
            />
          );
        })
      )}
    </div>
  );
}
