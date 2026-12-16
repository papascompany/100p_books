import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import CancelOrderButton from "../CancelOrderButton";
import OrderPdfButtons from "./OrderPdfButtons";
import CopyTrackingButton from "@/components/orders/CopyTrackingButton";
import { GiftDialog } from "@/components/orders/GiftDialog";
import OrderAmountLines from "@/components/orders/OrderAmountLines";
import OrderStatusGuideBanner from "@/components/orders/OrderStatusGuideBanner";
import OrderTimeline from "@/components/orders/OrderTimeline";
import RefundRequestPanel, { type RefundRequestView } from "@/components/orders/RefundRequestPanel";
import ReviewDialog from "@/components/reviews/ReviewDialog";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { createServerSupabase } from "@/lib/db/server";
import type { OrderAddress, OrderStatus } from "@/lib/db/types";
import { amountInputFromOrder } from "@/lib/orders/amount-lines";
import { carrierLabel } from "@/lib/orders/carriers";
import { PENDING_ORDER_EXPIRY_HOURS } from "@/lib/orders/pending-expiry";
import { buildOrderTimeline, refundRequestEligibility } from "@/lib/orders/refund-request";
import {
  canDownloadPdfs,
  hasPaymentKey,
  isUserCancellable,
  ORDER_STATUS_BADGE,
  ORDER_STATUS_LABEL,
  shippingPendingMessage,
} from "@/lib/orders/state";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const DT = new Intl.DateTimeFormat("ko-KR", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

interface PageProps {
  params: Promise<{ orderId: string }>;
}

interface OrderDetailRow {
  id: string;
  project_id: string;
  qty: number;
  amount: number;
  discount_amount: number | null;
  points_used: number | null;
  address: OrderAddress;
  status: OrderStatus;
  toss_payment_key: string | null;
  toss_order_id: string | null;
  cover_pdf_key: string | null;
  interior_pdf_key: string | null;
  storige_cover_file_id: string | null;
  storige_interior_file_id: string | null;
  paid_at: string | null;
  created_at: string;
  tracking_no: string | null;
  tracking_carrier: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  in_production_at: string | null;
  cancelled_at: string | null;
  refunded_at: string | null;
  projects: {
    id: string;
    title: string | null;
    book_sizes: { name: string } | null;
  } | null;
}

export default async function OrderDetailPage(props: PageProps) {
  const params = await props.params;
  try {
    await requireUser();
  } catch {
    redirect(`/login?next=/mypage/orders/${params.orderId}`);
  }

  const supabase = await createServerSupabase();
  // reviews(id) inline join 으로 후기 작성 여부를 한 번의 RTT 로 조회.
  // 별도 select 1회 감소 → 평균 50~100ms 단축.
  const { data: row, error } = await supabase
    .from("orders")
    .select(
      "id, project_id, qty, amount, discount_amount, points_used, address, status, toss_payment_key, toss_order_id, cover_pdf_key, interior_pdf_key, storige_cover_file_id, storige_interior_file_id, paid_at, created_at, tracking_no, tracking_carrier, shipped_at, delivered_at, in_production_at, cancelled_at, refunded_at, projects(id, title, book_sizes(name)), reviews(id)",
    )
    .eq("id", params.orderId)
    .maybeSingle();
  if (error) {
    return (
      <div className="container py-10">
        <p className="text-sm text-destructive">
          주문을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.
        </p>
      </div>
    );
  }
  if (!row) notFound();
  const order = row as unknown as OrderDetailRow & {
    reviews?: { id: string }[] | null;
  };
  // RLS 가 user_id 기준 SELECT 를 보호하므로 추가 소유권 체크는 생략.

  // 환불·불량 신청 (UX P8) — RLS refund_requests_select_own. 실패해도 주문 화면은 그린다(영역만 숨김).
  const { data: requestRows, error: requestErr } = await supabase
    .from("refund_requests")
    .select("id, kind, category, reason, status, admin_note, created_at, resolved_at")
    .eq("order_id", order.id)
    .order("created_at", { ascending: false });
  if (requestErr) {
    console.warn("[mypage/orders] refund_requests 조회 실패", { orderId: order.id, code: requestErr.code });
  }
  const refundRequests = (requestRows ?? []) as RefundRequestView[];
  const refundEligibility = refundRequestEligibility({
    status: order.status,
    shipped_at: order.shipped_at,
    delivered_at: order.delivered_at,
  });
  const timeline = buildOrderTimeline(order);

  const isReviewable =
    order.status === "shipped" || order.status === "delivered";
  const hasReview = (order.reviews?.length ?? 0) > 0;
  // 결제 대기 주문 안내 (DEBT-6) — 결제 키가 없으면 취소 후보(서버가 토스 원장 확인 후 취소).
  // awaitingApproval(pending + 결제 키): 결제 confirm 이 캡처 전에 키를 바인딩한 뒤 승인 결과가 아직
  // 확정되지 않은 주문 — 캡처됐을 수 있어 사용자 취소를 막고 새로고침·고객센터를 안내한다.
  const canCancel = isUserCancellable(order.status, order.toss_payment_key);
  const awaitingApproval =
    order.status === "pending" && hasPaymentKey(order.toss_payment_key);

  // 배송 정보 — 송장이 있으면 송장, 없으면 상태별 안내(결제 전·취소·환불이면 영역 숨김).
  const trackingNo = order.tracking_no?.trim() || null;
  const shippingNotice = trackingNo ? null : shippingPendingMessage(order.status);
  const showShipping = trackingNo !== null || shippingNotice !== null;

  // PDF 다운로드 — 서버 프록시 경유 (Storige fileId 또는 레거시 키 존재 시).
  // 실제 인증/스트리밍은 /api/orders/:id/download/:kind 에서 수행.
  const canDownload = canDownloadPdfs(order.status);
  const hasCover = !!(order.storige_cover_file_id || order.cover_pdf_key);
  const hasInterior = !!(
    order.storige_interior_file_id || order.interior_pdf_key
  );
  const coverUrl =
    canDownload && hasCover
      ? `/api/orders/${order.id}/download/cover`
      : null;
  const interiorUrl =
    canDownload && hasInterior
      ? `/api/orders/${order.id}/download/interior`
      : null;

  return (
    <div className="container py-6 md:py-10">
      <nav className="mb-3 text-xs text-muted-foreground">
        <Link href="/mypage/orders" className="hover:text-foreground">
          ← 주문 내역
        </Link>
      </nav>
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">
            {order.projects?.title ?? "Untitled"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            주문번호 {order.id}
          </p>
        </div>
        <span
          className={
            "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium " +
            ORDER_STATUS_BADGE[order.status]
          }
        >
          {ORDER_STATUS_LABEL[order.status]}
        </span>
      </header>

      {canCancel ? (
        <p className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
          결제가 확인되지 않은 주문이에요. 결제 내역이 없는 대기 주문은{" "}
          {PENDING_ORDER_EXPIRY_HOURS}시간이 지나면 자동으로 취소되고, 지금 정리하려면 아래
          &lsquo;주문 취소&rsquo;를 눌러 주세요. 결제를 마쳤는데 이 상태로 보이면 고객센터로 문의해
          주세요.
        </p>
      ) : awaitingApproval ? (
        <p className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
          결제 승인을 확인하고 있어요. 잠시 후 새로고침해 주시고, 계속 이 상태라면 고객센터로
          문의해 주세요.
        </p>
      ) : (
        <OrderStatusGuideBanner status={order.status} />
      )}

      {timeline ? <OrderTimeline timeline={timeline} /> : null}

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {/* 주문 요약 */}
        <section className="rounded-2xl border bg-card p-4 sm:p-5">
          <h2 className="text-sm font-semibold">주문 요약</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <Row label="책 사이즈" value={order.projects?.book_sizes?.name ?? "—"} />
            <Row label="수량" value={`${order.qty}권`} />
            {/* 금액 줄 구성은 주문서·결제 완료와 같은 정본(UX P15) — 소계에서 차감하면 결제 금액과 맞는다. */}
            <OrderAmountLines input={amountInputFromOrder(order)} />
            <Row label="주문 일시" value={DT.format(new Date(order.created_at))} />
            {order.paid_at ? (
              <Row label="결제 일시" value={DT.format(new Date(order.paid_at))} />
            ) : null}
          </dl>
        </section>

        {/* 배송지 */}
        <section className="rounded-2xl border bg-card p-4 sm:p-5">
          <h2 className="text-sm font-semibold">배송지</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <Row label="받는 분" value={order.address.name} />
            <Row label="연락처" value={order.address.phone} />
            <Row
              label="주소"
              value={
                `(${order.address.zip}) ${order.address.addr1}` +
                (order.address.addr2 ? ` ${order.address.addr2}` : "")
              }
            />
            {order.address.memo ? (
              <Row label="배송 메모" value={order.address.memo} />
            ) : null}
          </dl>
        </section>
      </div>

      {showShipping ? (
        <section className="mt-6 rounded-2xl border bg-card p-4 sm:p-5">
          <h2 className="text-sm font-semibold">배송 정보</h2>
          {trackingNo ? (
            <dl className="mt-3 space-y-2 text-sm">
              <Row label="택배사" value={carrierLabel(order.tracking_carrier) || "—"} />
              <div className="flex items-center justify-between gap-3 text-sm">
                <dt className="text-muted-foreground">송장번호</dt>
                <dd className="flex items-center gap-1 text-right text-foreground">
                  <span className="font-mono tabular-nums">{trackingNo}</span>
                  <CopyTrackingButton trackingNo={trackingNo} />
                </dd>
              </div>
              {order.shipped_at ? (
                <Row label="발송일" value={DT.format(new Date(order.shipped_at))} />
              ) : null}
              {order.delivered_at ? (
                <Row label="배송 완료일" value={DT.format(new Date(order.delivered_at))} />
              ) : null}
            </dl>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">{shippingNotice}</p>
          )}
        </section>
      ) : null}

      {!requestErr ? (
        <RefundRequestPanel
          orderId={order.id}
          eligibility={refundEligibility}
          requests={refundRequests}
        />
      ) : null}

      {/* PDF 다운로드 */}
      <section className="mt-6 rounded-2xl border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-semibold">PDF 파일</h2>
        {!canDownloadPdfs(order.status) ? (
          <p className="mt-2 text-sm text-muted-foreground">
            결제 완료 후 PDF 파일을 다운로드할 수 있습니다.
          </p>
        ) : (
          <OrderPdfButtons
            initialCoverUrl={coverUrl}
            initialInteriorUrl={interiorUrl}
          />
        )}
      </section>

      <div className="mt-6 flex flex-wrap gap-2">
        {/* 결제 대기(결제 키 없음) — 주문서로 돌아가면 서버가 이 대기 주문을 재사용한다. */}
        {canCancel ? (
          <Button asChild variant="coral">
            <Link href={`/order/${order.project_id}`}>결제 계속하기</Link>
          </Button>
        ) : null}
        <Button asChild variant="outline">
          <Link href={`/editor/${order.project_id}`}>프로젝트 보기</Link>
        </Button>
        {canCancel ? (
          <CancelOrderButton
            orderId={order.id}
            orderTitle={order.projects?.title}
            size="default"
          />
        ) : null}
        {canDownloadPdfs(order.status) && (
          <GiftDialog orderId={order.id} />
        )}
        {isReviewable && !hasReview ? (
          <ReviewDialog orderId={order.id} />
        ) : isReviewable && hasReview ? (
          <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
            후기 작성 완료
          </span>
        ) : null}
      </div>
    </div>
  );
}

function Row(props: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <dt className="text-muted-foreground">{props.label}</dt>
      <dd className="text-right text-foreground">{props.value}</dd>
    </div>
  );
}
