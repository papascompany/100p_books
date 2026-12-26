import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";

import { createAdminSupabase } from "@/lib/db/admin";
import { adminOrderUrl, qrPath } from "@/lib/print/qr";
import { loadPrintJob } from "@/lib/print/queue";
import { PRINT_MATERIAL_LABEL, SPEC_UNKNOWN_LABEL, type PrintMaterialSpec } from "@/lib/print/spec";
import { PRINT_JOB_STATUS_LABEL } from "@/lib/print/state";

import { PrintSheetButton } from "../../PrintJobButtons";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const DT = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

const STEPS = ["접수", "인쇄", "제본", "검수", "포장 · 출고"] as const;

const mm = (w: number | null, h: number | null) => (w && h ? `${w} × ${h} mm` : SPEC_UNKNOWN_LABEL);

/**
 * 인쇄 작업 지시서 (A4 한 장) — 제작팀이 출력해 작업물과 함께 돌린다 (0035).
 * 배송지·연락처는 싣지 않는다(종이는 보관·분실 범위가 넓다). 출고 정보는 송장 Excel·주문 화면에서 본다.
 */
export default async function PrintJobSheetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const job = await loadPrintJob(createAdminSupabase(), id);
  if (!job) notFound();

  const { spec } = job;
  const cancelled = job.status === "cancelled";
  const materials = Object.keys(PRINT_MATERIAL_LABEL) as Array<keyof PrintMaterialSpec>;

  // 현장에서 휴대폰으로 찍어 주문 상세(관리자)를 연다 — 로그인한 관리자만 열린다.
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  const orderUrl = adminOrderUrl(job.orderId, host ? `${proto}://${host}` : null);
  const qr = orderUrl ? qrPath(orderUrl) : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link href="/admin/print-jobs" className="text-sm text-muted-foreground hover:underline">
          ← 제작 대기열
        </Link>
        <PrintSheetButton />
      </div>

      <article
        className="relative mx-auto w-full max-w-[210mm] space-y-6 rounded-2xl border bg-card p-6 text-ink shadow-soft md:p-10 print:max-w-none print:rounded-none print:border-0 print:bg-white print:p-0 print:text-black print:shadow-none"
        aria-label="인쇄 작업 지시서"
      >
        {cancelled ? (
          <p
            role="alert"
            className="rounded-xl border-2 border-rose-600 px-4 py-3 text-center text-lg font-bold text-rose-700 print:text-black"
          >
            작업 취소됨 — 인쇄하지 마세요{job.cancelReason ? ` (${job.cancelReason})` : ""}
          </p>
        ) : null}

        <header className="flex items-start justify-between gap-4 border-b pb-4 print:border-black">
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground print:text-black">
              100p Books · 인쇄 작업 지시서
            </p>
            <p className="mt-2 font-mono text-3xl font-bold tracking-tight md:text-4xl">{job.orderNumber}</p>
            <p className="mt-1 text-sm text-muted-foreground print:text-black">
              작업 지시 {DT.format(new Date(job.createdAt))} · 상태 {PRINT_JOB_STATUS_LABEL[job.status]}
            </p>
          </div>
          <div className="flex shrink-0 items-start gap-3 text-right text-xs text-muted-foreground print:text-black">
            <div>
              <p>지시 번호</p>
              <p className="font-mono">{job.id.slice(0, 8)}</p>
            </div>
            {qr ? (
              <figure className="flex flex-col items-center gap-1">
                <svg
                  viewBox={`0 0 ${qr.size} ${qr.size}`}
                  className="h-24 w-24 bg-white"
                  shapeRendering="crispEdges"
                  role="img"
                  aria-label="주문 상세 바로가기 QR"
                >
                  <path d={qr.d} fill="#000" />
                </svg>
                <figcaption className="text-[10px]">주문 상세</figcaption>
              </figure>
            ) : null}
          </div>
        </header>

        <section aria-labelledby="sheet-spec">
          <h2 id="sheet-spec" className="mb-2 text-sm font-semibold">
            제작 사양
          </h2>
          <table className="w-full border-collapse text-sm">
            <tbody>
              {[
                ["판형", spec.bookSizeName],
                ["내지 크기", mm(spec.widthMm, spec.heightMm)],
                ["표지 크기(펼침)", mm(spec.coverWidthMm, spec.coverHeightMm)],
                ["쪽수", `${spec.pageCount}쪽`],
                ["수량", `${spec.qty}부`],
                ...materials.map((k) => [PRINT_MATERIAL_LABEL[k], spec.material[k] ?? SPEC_UNKNOWN_LABEL]),
              ].map(([k, v]) => (
                <tr key={k} className="border-b print:border-black">
                  <th scope="row" className="w-40 py-2 pr-4 text-left font-medium text-muted-foreground print:text-black">
                    {k}
                  </th>
                  <td className={`py-2 ${v === SPEC_UNKNOWN_LABEL ? "font-semibold text-rose-700 print:text-black" : ""}`}>
                    {v === SPEC_UNKNOWN_LABEL ? `☐ ${v}` : v}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-muted-foreground print:text-black">
            인쇄 파일(표지·내지 PDF)은 관리자 주문 화면에서 내려받아요. 사양은 작업 지시를 만든 시점 기준이에요.
          </p>
        </section>

        <section aria-labelledby="sheet-steps">
          <h2 id="sheet-steps" className="mb-2 text-sm font-semibold">
            공정 확인
          </h2>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b-2 print:border-black">
                <th scope="col" className="py-2 text-left font-medium">공정</th>
                <th scope="col" className="py-2 text-left font-medium">확인</th>
                <th scope="col" className="py-2 text-left font-medium">담당</th>
                <th scope="col" className="py-2 text-left font-medium">일시</th>
              </tr>
            </thead>
            <tbody>
              {STEPS.map((s) => (
                <tr key={s} className="h-12 border-b print:border-black">
                  <td className="py-2 pr-4">{s}</td>
                  <td className="py-2 pr-4 text-lg">☐</td>
                  <td className="py-2 pr-4" />
                  <td className="py-2" />
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section aria-labelledby="sheet-memo">
          <h2 id="sheet-memo" className="mb-2 text-sm font-semibold">
            메모
          </h2>
          <div className="h-28 rounded-lg border print:border-black" />
        </section>
      </article>
    </div>
  );
}
