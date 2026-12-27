// @vitest-environment node
import { describe, expect, it } from "vitest";

import { MemoryDb } from "@/app/api/payments/_test/memory-supabase";
import type { createAdminSupabase } from "@/lib/db/admin";

import {
  BATCH_SHEET_LIMIT,
  countOpenPrintJobs,
  loadActivePrintJobsByStatus,
  loadPrintQueue,
  sortByShippedDesc,
} from "./queue";

type Admin = ReturnType<typeof createAdminSupabase>;
const asAdmin = (db: MemoryDb) => db.client() as unknown as Admin;

// 2026-12-28(월) 10:00 KST
const NOW = new Date("2026-12-28T01:00:00Z");
const ago = (h: number) => new Date(NOW.getTime() - h * 3600_000).toISOString();

function order(db: MemoryDb, no: string, status: string, extra: Record<string, unknown> = {}) {
  return db.seed("orders", { toss_order_id: no, status, ...extra });
}

function job(
  db: MemoryDb,
  orderId: unknown,
  status: string,
  extra: Record<string, unknown> = {},
) {
  return db.seed("print_jobs", {
    order_id: orderId,
    status,
    spec: {},
    cancel_reason: null,
    created_at: ago(2),
    accepted_at: null,
    printed_at: null,
    cancelled_at: null,
    ...extra,
  });
}

describe("sortByShippedDesc", () => {
  it("발송 시각 최신순, 시각 없는 행은 뒤로", () => {
    const rows = [
      { id: "a", shippedAt: "2026-12-20T01:00:00Z" },
      { id: "b", shippedAt: null },
      { id: "c", shippedAt: "2026-12-25T01:00:00Z" },
    ];
    expect(sortByShippedDesc(rows).map((r) => r.id)).toEqual(["c", "a", "b"]);
    expect(rows.map((r) => r.id)).toEqual(["a", "b", "c"]); // 원본 불변
  });
});

describe("countOpenPrintJobs", () => {
  it("제작 중 주문의 활성 작업 지시만 단계별로 세고, 발송·취소분은 뺀다", async () => {
    const db = new MemoryDb();
    job(db, order(db, "A", "in_production").id, "queued");
    job(db, order(db, "B", "in_production").id, "accepted", { accepted_at: ago(1) });
    job(db, order(db, "C", "in_production").id, "printed", { printed_at: ago(1) });
    job(db, order(db, "D", "shipped").id, "printed", { printed_at: ago(30) }); // 발송됨
    job(db, order(db, "E", "in_production").id, "cancelled", { cancelled_at: ago(1) });

    expect(await countOpenPrintJobs(asAdmin(db), NOW)).toEqual({
      queued: 1,
      accepted: 1,
      printedWaiting: 1,
      overdue: 0,
    });
  });

  it("기준 영업일을 넘긴 활성 작업 지시를 지연으로 센다", async () => {
    const db = new MemoryDb();
    // 토 09:00 KST 지시 → 월 09:00 기한(주말 건너뜀), 지금 월 10:00 → 지연
    job(db, order(db, "A", "in_production").id, "queued", { created_at: "2026-12-26T00:00:00Z" });
    job(db, order(db, "B", "in_production").id, "queued", { created_at: ago(3) });
    // 발송된 주문은 오래돼도 세지 않는다
    job(db, order(db, "C", "delivered").id, "printed", { printed_at: "2026-12-01T00:00:00Z" });

    const res = await countOpenPrintJobs(asAdmin(db), NOW);
    expect(res?.overdue).toBe(1);
    expect(res?.queued).toBe(2);
  });

  it("조회 실패(0035 미적용 등)면 null", async () => {
    const db = new MemoryDb();
    db.failOnce.set("select:print_jobs", { code: "42P01", message: "relation does not exist" });
    expect(await countOpenPrintJobs(asAdmin(db), NOW)).toBeNull();
  });
});

describe("loadPrintQueue", () => {
  it("활성·최근 출고·취소·작업 지시 없음을 나눈다", async () => {
    const db = new MemoryDb();
    const a = order(db, "A", "in_production");
    job(db, a.id, "queued", { created_at: ago(5) });
    const b = order(db, "B", "in_production");
    job(db, b.id, "printed", { created_at: ago(9), printed_at: ago(1) });
    order(db, "N", "in_production", { in_production_at: ago(4) }); // 작업 지시 없음
    const s1 = order(db, "S1", "shipped", { shipped_at: ago(48), tracking_no: "111", tracking_carrier: "cj" });
    job(db, s1.id, "printed");
    const s2 = order(db, "S2", "delivered", { shipped_at: ago(2), tracking_no: "222", tracking_carrier: "logen" });
    job(db, s2.id, "printed");
    const old = order(db, "OLD", "shipped", { shipped_at: ago(24 * 9) }); // 7일 밖
    job(db, old.id, "printed");
    job(db, order(db, "X", "refunded").id, "cancelled", { cancelled_at: ago(3), cancel_reason: "환불" });

    const q = await loadPrintQueue(asAdmin(db), NOW);
    if (!q.ok) throw new Error(q.message);
    expect(q.active.map((j) => j.orderNumber)).toEqual(["B", "A"]); // 오래된 지시 순
    expect(q.missing.map((m) => m.orderNumber)).toEqual(["N"]);
    expect(q.recentShipped.map((j) => [j.orderNumber, j.trackingCarrier, j.trackingNo])).toEqual([
      ["S2", "logen", "222"],
      ["S1", "cj", "111"],
    ]);
    expect(q.recentCancelled.map((j) => [j.orderNumber, j.cancelReason])).toEqual([["X", "환불"]]);
  });
});

describe("loadActivePrintJobsByStatus", () => {
  it("해당 단계 + 제작 중 주문만, 오래된 순", async () => {
    const db = new MemoryDb();
    job(db, order(db, "NEW", "in_production").id, "queued", { created_at: ago(1) });
    job(db, order(db, "OLD", "in_production").id, "queued", { created_at: ago(10) });
    job(db, order(db, "ACC", "in_production").id, "accepted");
    job(db, order(db, "SHIP", "shipped").id, "queued"); // 비정상 잔여 — 대기열 기준대로 제외

    const res = await loadActivePrintJobsByStatus(asAdmin(db), "queued");
    if (!res.ok) throw new Error(res.message);
    expect(res.jobs.map((j) => j.orderNumber)).toEqual(["OLD", "NEW"]);
    expect(res.truncated).toBe(false);
  });

  it(`${BATCH_SHEET_LIMIT}장을 넘으면 자르고 truncated`, async () => {
    const db = new MemoryDb();
    for (let i = 0; i < BATCH_SHEET_LIMIT + 2; i += 1) {
      job(db, order(db, `O${i}`, "in_production").id, "accepted", { created_at: ago(100 - i) });
    }
    const res = await loadActivePrintJobsByStatus(asAdmin(db), "accepted");
    if (!res.ok) throw new Error(res.message);
    expect(res.jobs).toHaveLength(BATCH_SHEET_LIMIT);
    expect(res.truncated).toBe(true);
  });
});
