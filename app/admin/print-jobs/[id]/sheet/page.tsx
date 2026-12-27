import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";

import { createAdminSupabase } from "@/lib/db/admin";
import { adminOrderUrl, qrPath } from "@/lib/print/qr";
import { loadPrintJob } from "@/lib/print/queue";

import { PrintSheetButton } from "../../PrintJobButtons";
import { PrintJobSheet } from "../../PrintJobSheet";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** 인쇄 작업 지시서 한 장. 여러 장은 `/admin/print-jobs/sheets`. */
export default async function PrintJobSheetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const job = await loadPrintJob(createAdminSupabase(), id);
  if (!job) notFound();

  // 현장에서 휴대폰으로 찍어 주문 상세(관리자)를 연다 — 로그인한 관리자만 열린다.
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  const orderUrl = adminOrderUrl(job.orderId, host ? `${proto}://${host}` : null);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link href="/admin/print-jobs" className="text-sm text-muted-foreground hover:underline">
          ← 제작 대기열
        </Link>
        <PrintSheetButton />
      </div>
      <PrintJobSheet job={job} qr={orderUrl ? qrPath(orderUrl) : null} />
    </div>
  );
}
