// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

/** 사내 인쇄 작업 지시 생성·취소 + 제작팀 알림 (0035). */

type Row = Record<string, unknown>;

const state = vi.hoisted(() => ({
  jobs: [] as Array<Record<string, unknown>>,
  admins: [{ email: "Ops@Example.com" }, { email: "ops@example.com" }, { email: null }] as Array<{
    email: string | null;
  }>,
  insertError: null as null | { code: string; message: string },
  updateError: null as null | { message: string },
  enqueued: [] as Array<Record<string, unknown>>,
  afterCallbacks: [] as Array<() => Promise<void>>,
}));

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({
  after: (cb: () => Promise<void>) => {
    state.afterCallbacks.push(cb);
  },
}));
vi.mock("@/lib/email/queue", () => ({
  enqueueEmail: vi.fn(async (args: Record<string, unknown>) => {
    state.enqueued.push(args);
    return { ok: true, jobId: "e", sent: false };
  }),
}));

/** 테이블별 최소 쿼리 빌더 — eq/neq/is 필터를 모아 terminal 에서 평가한다. */
function makeAdmin() {
  return {
    from(table: string) {
      const filters: Array<(r: Row) => boolean> = [];
      let op: "select" | "insert" | "update" = "select";
      let payload: Row = {};
      const rows = (): Row[] => {
        if (table === "print_jobs") return state.jobs;
        if (table === "orders") return [{ id: "o1", project_id: "p1", qty: 1, toss_order_id: "100P-1" }];
        if (table === "projects") return [{ id: "p1", book_size_id: "b1" }];
        if (table === "book_sizes")
          return [{ id: "b1", name: "20×20cm", width_mm: 200, height_mm: 200, cover_width_mm: 410, cover_height_mm: 206 }];
        if (table === "profiles") return state.admins.map((a) => ({ ...a, role: "admin", deleted_at: null }));
        return [];
      };
      const run = () => {
        if (op === "insert") {
          if (state.insertError) return { data: null, error: state.insertError };
          const row = { id: `job-${state.jobs.length + 1}`, status: "queued", ...payload };
          state.jobs.push(row);
          return { data: [row], error: null };
        }
        const matched = rows().filter((r) => filters.every((f) => f(r)));
        if (op === "update") {
          if (state.updateError) return { data: null, error: state.updateError };
          for (const r of matched) Object.assign(r, payload);
        }
        return { data: matched, error: null };
      };
      const q = {
        select: (_c?: string, opts?: { count?: string; head?: boolean }) => {
          if (opts?.head) return { eq: async () => ({ count: 40, error: null }) };
          return q;
        },
        insert: (p: Row) => {
          op = "insert";
          payload = p;
          return q;
        },
        update: (p: Row) => {
          op = "update";
          payload = p;
          return q;
        },
        eq: (c: string, v: unknown) => {
          filters.push((r) => r[c] === v || (c === "id" && table !== "print_jobs"));
          return q;
        },
        neq: (c: string, v: unknown) => {
          filters.push((r) => r[c] !== v);
          return q;
        },
        is: (c: string, v: unknown) => {
          filters.push((r) => r[c] === v);
          return Object.assign(Promise.resolve(run()), q);
        },
        maybeSingle: async () => {
          const r = run();
          return { data: r.data?.[0] ?? null, error: r.error };
        },
        then: (res: (v: unknown) => unknown, rej: (e: unknown) => unknown) =>
          Promise.resolve(run()).then(res, rej),
      };
      return q;
    },
  };
}

vi.mock("@/lib/db/admin", () => ({ createAdminSupabase: () => makeAdmin() }));

const { createPrintJobForOrder, cancelPrintJobsForOrder, printJobsEnabled } = await import("./jobs");

async function flushAfter() {
  const cbs = state.afterCallbacks.splice(0);
  for (const cb of cbs) await cb();
}

beforeEach(() => {
  state.jobs = [];
  state.insertError = null;
  state.updateError = null;
  state.enqueued = [];
  state.afterCallbacks = [];
  vi.unstubAllEnvs();
});

describe("printJobsEnabled", () => {
  it("PRINT_JOBS_ENABLED=1 일 때만 켜진다(기본 off)", () => {
    expect(printJobsEnabled()).toBe(false);
    vi.stubEnv("PRINT_JOBS_ENABLED", "true");
    expect(printJobsEnabled()).toBe(false);
    vi.stubEnv("PRINT_JOBS_ENABLED", "1");
    expect(printJobsEnabled()).toBe(true);
  });
});

describe("createPrintJobForOrder", () => {
  it("사양 스냅샷으로 만들고 제작팀(중복 제거한 관리자)에게 알린다", async () => {
    const admin = makeAdmin() as never;
    const r = await createPrintJobForOrder(admin, { orderId: "o1", actorId: "u1" });
    expect(r).toMatchObject({ ok: true, created: true });
    expect(state.jobs).toHaveLength(1);
    expect(state.jobs[0]).toMatchObject({ order_id: "o1", created_by: "u1" });
    expect((state.jobs[0]!.spec as Row).pageCount).toBe(40);
    expect(JSON.stringify(state.jobs[0])).not.toMatch(/address|phone/);

    expect(state.enqueued).toHaveLength(0); // 응답 뒤(after)에 보낸다
    await flushAfter();
    expect(state.enqueued).toHaveLength(1);
    expect(state.enqueued[0]).toMatchObject({
      template: "admin.print_job",
      to: { email: "ops@example.com" },
      relatedType: "print_job",
      context: { kind: "admin_print_job", event: "created", orderNumber: "100P-1", summary: "20×20cm · 40쪽 · 1부" },
    });
  });

  it("활성 작업 지시가 이미 있으면 새로 만들지 않고 알리지도 않는다(멱등)", async () => {
    state.jobs.push({ id: "job-x", order_id: "o1", status: "accepted" });
    const r = await createPrintJobForOrder(makeAdmin() as never, { orderId: "o1", actorId: "u1" });
    expect(r).toEqual({ ok: true, job: { id: "job-x", order_id: "o1", status: "accepted" }, created: false });
    expect(state.jobs).toHaveLength(1);
    await flushAfter();
    expect(state.enqueued).toHaveLength(0);
  });

  it("취소된 작업 지시만 있으면 새로 만든다", async () => {
    state.jobs.push({ id: "job-old", order_id: "o1", status: "cancelled" });
    const r = await createPrintJobForOrder(makeAdmin() as never, { orderId: "o1", actorId: null });
    expect(r).toMatchObject({ ok: true, created: true });
    expect(state.jobs).toHaveLength(2);
  });

  it("INSERT 실패는 ok=false 로 돌려준다(throw 없음)", async () => {
    state.insertError = { code: "42P01", message: "relation does not exist" };
    const r = await createPrintJobForOrder(makeAdmin() as never, { orderId: "o1", actorId: null });
    expect(r).toMatchObject({ ok: false, code: "INSERT_FAILED" });
  });
});

describe("cancelPrintJobsForOrder", () => {
  it("활성 작업 지시만 취소하고 건별로 제작팀에 알린다", async () => {
    state.jobs.push(
      { id: "job-1", order_id: "o1", status: "printed", spec: { bookSizeName: "20×20cm", pageCount: 40, qty: 1 } },
      { id: "job-0", order_id: "o1", status: "cancelled", spec: {} },
    );
    const r = await cancelPrintJobsForOrder(makeAdmin() as never, { orderId: "o1", reason: "주문 환불" });
    expect(r).toEqual({ cancelled: 1 });
    expect(state.jobs[0]).toMatchObject({ status: "cancelled", cancel_reason: "주문 환불" });
    await flushAfter();
    expect(state.enqueued).toHaveLength(1);
    expect(state.enqueued[0]).toMatchObject({
      context: { event: "cancelled", printJobId: "job-1", reason: "주문 환불" },
    });
  });

  it("활성 작업 지시가 없으면 아무것도 보내지 않는다", async () => {
    const r = await cancelPrintJobsForOrder(makeAdmin() as never, { orderId: "o1", reason: "주문 취소" });
    expect(r).toEqual({ cancelled: 0 });
    await flushAfter();
    expect(state.enqueued).toHaveLength(0);
  });

  it("UPDATE 실패해도 throw 하지 않는다 — 환불을 막지 않는다", async () => {
    state.jobs.push({ id: "job-1", order_id: "o1", status: "queued", spec: {} });
    state.updateError = { message: "boom" };
    await expect(
      cancelPrintJobsForOrder(makeAdmin() as never, { orderId: "o1", reason: "주문 환불" }),
    ).resolves.toEqual({ cancelled: 0 });
  });
});
