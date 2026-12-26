import "server-only";

import type { createAdminSupabase } from "@/lib/db/admin";
import type { PrintJobStatus } from "@/lib/db/types";

import { parsePrintJobSpec, type PrintJobSpec } from "./spec";

/**
 * 제작 대기열 화면용 조회 (0035) — 관리자 서버 컴포넌트에서만 쓴다.
 * 배송지·연락처는 읽지 않는다(대기열·작업 지시서는 제작 사양만 다룬다).
 */

type Admin = ReturnType<typeof createAdminSupabase>;

export interface QueueJob {
  id: string;
  orderId: string;
  orderNumber: string;
  orderStatus: string;
  status: PrintJobStatus;
  spec: PrintJobSpec;
  cancelReason: string | null;
  createdAt: string;
  acceptedAt: string | null;
  printedAt: string | null;
  cancelledAt: string | null;
}

export interface MissingJobOrder {
  orderId: string;
  orderNumber: string;
  inProductionAt: string | null;
}

/** 최근 출고 — 발송(송장 입력)으로 대기열에서 빠진 작업 지시. 송장 확인·재출력용. */
export interface ShippedJob extends QueueJob {
  shippedAt: string | null;
  trackingNo: string | null;
  trackingCarrier: string | null;
}

export type PrintQueue =
  | {
      ok: true;
      active: QueueJob[];
      recentCancelled: QueueJob[];
      recentShipped: ShippedJob[];
      missing: MissingJobOrder[];
    }
  | { ok: false; message: string };

const JOB_COLUMNS =
  "id, order_id, status, spec, cancel_reason, created_at, accepted_at, printed_at, cancelled_at, orders(toss_order_id, status)";

/** orders!inner — 주문 상태로 거르기 위해 내부 조인. */
const ACTIVE_JOB_COLUMNS = JOB_COLUMNS.replace("orders(", "orders!inner(");

/** 최근 출고 — 주문의 발송 정보까지(배송지·연락처는 읽지 않는다). */
const SHIPPED_JOB_COLUMNS =
  "id, order_id, status, spec, cancel_reason, created_at, accepted_at, printed_at, cancelled_at, orders!inner(toss_order_id, status, shipped_at, tracking_no, tracking_carrier)";

interface JobRow {
  id: string;
  order_id: string;
  status: PrintJobStatus;
  spec: unknown;
  cancel_reason: string | null;
  created_at: string;
  accepted_at: string | null;
  printed_at: string | null;
  cancelled_at: string | null;
  orders: { toss_order_id: string | null; status: string } | null;
}

interface ShippedJobRow extends JobRow {
  orders: {
    toss_order_id: string | null;
    status: string;
    shipped_at: string | null;
    tracking_no: string | null;
    tracking_carrier: string | null;
  } | null;
}

function toShippedJob(r: ShippedJobRow): ShippedJob {
  return {
    ...toQueueJob(r),
    shippedAt: r.orders?.shipped_at ?? null,
    trackingNo: r.orders?.tracking_no ?? null,
    trackingCarrier: r.orders?.tracking_carrier ?? null,
  };
}

/** 발송 시각 최신순(없으면 뒤로). PostgREST 의 내장 정렬은 중첩 행에만 걸려 여기서 정렬한다. */
export function sortByShippedDesc<T extends { shippedAt: string | null }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => (b.shippedAt ?? "").localeCompare(a.shippedAt ?? ""));
}

function toQueueJob(r: JobRow): QueueJob {
  return {
    id: r.id,
    orderId: r.order_id,
    orderNumber: r.orders?.toss_order_id ?? r.order_id,
    orderStatus: r.orders?.status ?? "",
    status: r.status,
    spec: parsePrintJobSpec(r.spec),
    cancelReason: r.cancel_reason,
    createdAt: r.created_at,
    acceptedAt: r.accepted_at,
    printedAt: r.printed_at,
    cancelledAt: r.cancelled_at,
  };
}

/** 활성 작업 지시(오래된 순) + 최근 7일 출고·취소 + 작업 지시 없는 제작 중 주문. */
export async function loadPrintQueue(admin: Admin, now: Date = new Date()): Promise<PrintQueue> {
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const [activeRes, cancelledRes, inProdRes, shippedRes] = await Promise.all([
    // 활성 = 취소 아님 + 주문이 아직 제작 중. 발송(송장 입력)되면 대기열에서 빠진다.
    admin
      .from("print_jobs")
      .select(ACTIVE_JOB_COLUMNS)
      .neq("status", "cancelled")
      .eq("orders.status", "in_production")
      .order("created_at", { ascending: true })
      .limit(200),
    admin
      .from("print_jobs")
      .select(JOB_COLUMNS)
      .eq("status", "cancelled")
      .gte("cancelled_at", weekAgo)
      .order("cancelled_at", { ascending: false })
      .limit(50),
    admin
      .from("orders")
      .select("id, toss_order_id, in_production_at")
      .eq("status", "in_production")
      .order("in_production_at", { ascending: true })
      .limit(200),
    admin
      .from("print_jobs")
      .select(SHIPPED_JOB_COLUMNS)
      .neq("status", "cancelled")
      .in("orders.status", ["shipped", "delivered"])
      .gte("orders.shipped_at", weekAgo)
      .limit(100),
  ]);
  if (activeRes.error) return { ok: false, message: activeRes.error.message };
  if (cancelledRes.error) return { ok: false, message: cancelledRes.error.message };
  if (inProdRes.error) return { ok: false, message: inProdRes.error.message };
  if (shippedRes.error) return { ok: false, message: shippedRes.error.message };

  const active = ((activeRes.data ?? []) as unknown as JobRow[]).map(toQueueJob);
  const withJob = new Set(active.map((j) => j.orderId));
  const missing: MissingJobOrder[] = (inProdRes.data ?? [])
    .filter((o) => !withJob.has(o.id))
    .map((o) => ({ orderId: o.id, orderNumber: o.toss_order_id ?? o.id, inProductionAt: o.in_production_at ?? null }));

  return {
    ok: true,
    active,
    recentCancelled: ((cancelledRes.data ?? []) as unknown as JobRow[]).map(toQueueJob),
    recentShipped: sortByShippedDesc(((shippedRes.data ?? []) as unknown as ShippedJobRow[]).map(toShippedJob)),
    missing,
  };
}

/** 작업 지시서 1건. */
export async function loadPrintJob(admin: Admin, id: string): Promise<QueueJob | null> {
  const { data, error } = await admin.from("print_jobs").select(JOB_COLUMNS).eq("id", id).maybeSingle();
  if (error || !data) return null;
  return toQueueJob(data as unknown as JobRow);
}

/**
 * 대시보드 카운트 — 대기·접수·출고 대기(인쇄 완료 + 주문이 아직 제작 중). 테이블이 없으면(0035 미적용) null.
 * 인쇄 완료는 발송 뒤에도 상태가 그대로라 주문 상태로 걸러야 '아직 안 보낸 것'만 센다.
 */
export async function countOpenPrintJobs(
  admin: Admin,
): Promise<{ queued: number; accepted: number; printedWaiting: number } | null> {
  const count = (status: PrintJobStatus) =>
    admin.from("print_jobs").select("id", { count: "exact", head: true }).eq("status", status);
  const [q, a, p] = await Promise.all([
    count("queued"),
    count("accepted"),
    admin
      .from("print_jobs")
      .select("id, orders!inner(status)", { count: "exact", head: true })
      .eq("status", "printed")
      .eq("orders.status", "in_production"),
  ]);
  if (q.error || a.error || p.error) return null;
  return { queued: q.count ?? 0, accepted: a.count ?? 0, printedWaiting: p.count ?? 0 };
}
