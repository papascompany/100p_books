// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * GET /api/cron/pii-retention — 개인정보 보관 기간 정리.
 *
 * 되돌릴 수 없는 변경이라 양방향을 고정한다:
 *   1) 기간이 지난 선물 이메일·메일 기록은 가린다
 *   2) 수령 기한 전 선물, 보내야 하는(pending·sending) 메일, 90일 안 된 메일, 이미 가린 행은 건드리지 않는다
 * 인증은 실제 cron-auth 를 쓰고, service_role 클라이언트만 필터를 실제로 평가하는 인메모리 테이블로 바꾼다.
 */

type Row = Record<string, unknown> & { id: string };

const state = vi.hoisted(() => ({
  tables: {} as Record<string, Array<Record<string, unknown> & { id: string }>>,
  updateCalls: 0,
  /** 이 테이블 조회를 실패시킨다(실패 로그 검증용). */
  failSelect: null as string | null,
}));

vi.mock("server-only", () => ({}));

type Pred = (r: Row) => boolean;

function cmp(v: unknown, op: string, x: string): boolean {
  if (op === "not" && x === "is.null") return v !== null && v !== undefined;
  if (v === null || v === undefined) return false;
  if (op === "lt") return String(v) < x;
  if (op === "eq") return String(v) === x;
  throw new Error(`op ${op}`);
}

function builder(table: string) {
  const preds: Pred[] = [];
  let patch: Record<string, unknown> | null = null;
  let limitN = Infinity;
  const q = {
    select: () => q,
    update: (p: Record<string, unknown>) => {
      patch = p;
      return q;
    },
    neq: (col: string, v: unknown) => (preds.push((r) => r[col] !== v), q),
    lt: (col: string, v: string) => (preds.push((r) => cmp(r[col], "lt", v)), q),
    in: (col: string, vs: unknown[]) => (preds.push((r) => vs.includes(r[col])), q),
    or: (expr: string) => {
      const parts = expr.split(",").map((p) => {
        const [col, op, ...rest] = p.split(".");
        return { col: col!, op: op!, val: rest.join(".") };
      });
      preds.push((r) => parts.some((p) => cmp(r[p.col], p.op, p.val)));
      return q;
    },
    order: () => q,
    limit: (n: number) => ((limitN = n), q),
    then: (
      resolve: (
        v: { data: Row[]; error: null } | { data: null; error: { message: string } },
      ) => void,
    ) => {
      if (!patch && state.failSelect === table) {
        resolve({ data: null, error: { message: "boom" } });
        return;
      }
      const rows = (state.tables[table] ?? []).filter((r) => preds.every((p) => p(r)));
      if (patch) {
        state.updateCalls += 1;
        for (const r of rows) Object.assign(r, patch);
        resolve({ data: rows.map((r) => ({ id: r.id })), error: null });
      } else {
        resolve({ data: rows.slice(0, limitN).map((r) => ({ id: r.id })), error: null });
      }
    },
  };
  return q;
}

vi.mock("@/lib/db/admin", () => ({
  createAdminSupabase: () => ({ from: (t: string) => builder(t) }),
}));

const { GET } = await import("./route");
const { REDACTED_EMAIL } = await import("@/lib/privacy/retention");

const DAY = 86_400_000;
const ago = (days: number) => new Date(Date.now() - days * DAY).toISOString();
const ahead = (days: number) => new Date(Date.now() + days * DAY).toISOString();

function req(query = "", auth = "Bearer test-cron-secret") {
  return new Request(`https://100p.test/api/cron/pii-retention${query}`, {
    headers: auth ? { authorization: auth } : {},
  });
}

function gift(id: string, over: Record<string, unknown>) {
  return { id, recipient_email: `${id}@example.com`, message: "생일 축하해", claimed_at: null, created_at: ago(1), ...over };
}
function job(id: string, over: Record<string, unknown>) {
  return {
    id,
    to_email: `${id}@example.com`,
    to_name: "홍길동",
    subject: "[100p Books] 결제가 완료됐어요",
    body_text: "홍길동님, ...",
    body_html: "<p>홍길동님</p>",
    context: { customerName: "홍길동" },
    template: "order.paid",
    status: "sent",
    created_at: ago(1),
    ...over,
  };
}
function audit(id: string, over: Record<string, unknown>) {
  return {
    id,
    actor_email: "admin@example.com",
    action: "order.transition",
    target_type: "order",
    ip_address: "203.0.113.7",
    user_agent: "Mozilla/5.0",
    created_at: ago(1),
    ...over,
  };
}
const row = (t: string, id: string) => state.tables[t]!.find((r) => r.id === id)!;

beforeEach(() => {
  vi.stubEnv("CRON_SECRET", "test-cron-secret");
  state.updateCalls = 0;
  state.failSelect = null;
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  state.tables = {
    gifts: [
      gift("g-expired-old", { expires_at: ago(31) }), // 기한 지나고 30일 경과 → 가림
      gift("g-claimed-old", { expires_at: ahead(5), claimed_at: ago(40) }), // 수령 30일 경과 → 가림
      gift("g-expired-recent", { expires_at: ago(10) }), // 기한은 지났지만 30일 안 됨
      gift("g-claimed-recent", { expires_at: ahead(5), claimed_at: ago(3) }),
      gift("g-pending", { expires_at: ahead(20) }), // 아직 수령 가능 — 링크를 깨면 안 된다
      gift("g-done", { expires_at: ago(60), recipient_email: REDACTED_EMAIL, message: null }),
    ],
    audit_logs: [
      audit("a-old", { created_at: ago(366) }), // 1년 경과 → IP·UA 지움
      audit("a-old-ua-only", { created_at: ago(400), ip_address: null }),
      audit("a-recent", { created_at: ago(364) }), // 1년 안 됨
      audit("a-done", { created_at: ago(500), ip_address: null, user_agent: null }),
    ],
    email_jobs: [
      job("j-sent-old", { created_at: ago(91) }),
      job("j-failed-old", { status: "failed", created_at: ago(120) }),
      job("j-cancelled-old", { status: "cancelled", created_at: ago(200) }),
      job("j-pending-old", { status: "pending", created_at: ago(120) }), // 보내야 하는 잡
      job("j-sending-old", { status: "sending", created_at: ago(120) }),
      job("j-sent-recent", { created_at: ago(89) }),
    ],
  };
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const infoLines = () => vi.mocked(console.info).mock.calls.map((c) => String(c[0]));

describe("GET /api/cron/pii-retention", () => {
  it("Bearer CRON_SECRET 가 없으면 401 이고 아무것도 바꾸지 않는다", async () => {
    const res = await GET(req("", ""));
    expect(res.status).toBe(401);
    expect(state.updateCalls).toBe(0);
  });

  it("기간이 지난 선물 이메일·메시지만 가린다", async () => {
    const res = await GET(req());
    expect(res.status).toBe(200);
    for (const id of ["g-expired-old", "g-claimed-old"]) {
      expect(row("gifts", id)).toMatchObject({ recipient_email: REDACTED_EMAIL, message: null });
    }
    for (const id of ["g-expired-recent", "g-claimed-recent", "g-pending"]) {
      expect(row("gifts", id)).toMatchObject({ recipient_email: `${id}@example.com`, message: "생일 축하해" });
    }
  });

  it("90일 지난 sent·failed·cancelled 메일만 주소·이름·본문·변수를 가리고, 종류·제목·상태는 남긴다", async () => {
    const body = (await (await GET(req())).json()) as { data: Record<string, number | boolean> };
    for (const id of ["j-sent-old", "j-failed-old", "j-cancelled-old"]) {
      expect(row("email_jobs", id)).toMatchObject({
        to_email: REDACTED_EMAIL,
        to_name: null,
        body_text: "",
        body_html: null,
        context: {},
        template: "order.paid",
        subject: "[100p Books] 결제가 완료됐어요",
      });
    }
    for (const id of ["j-pending-old", "j-sending-old", "j-sent-recent"]) {
      expect(row("email_jobs", id)).toMatchObject({ to_email: `${id}@example.com`, to_name: "홍길동" });
    }
    expect(body.data).toMatchObject({
      giftsMatched: 2,
      giftsRedacted: 2,
      emailJobsMatched: 3,
      emailJobsRedacted: 3,
      auditLogsMatched: 2,
      auditLogsRedacted: 2,
      more: false,
    });
  });

  it("1년 지난 감사 로그의 IP·브라우저 정보만 지우고, 누가·무엇을 했는지는 남긴다", async () => {
    await GET(req());
    for (const id of ["a-old", "a-old-ua-only"]) {
      expect(row("audit_logs", id)).toMatchObject({
        ip_address: null,
        user_agent: null,
        actor_email: "admin@example.com",
        action: "order.transition",
      });
    }
    expect(row("audit_logs", "a-recent")).toMatchObject({ ip_address: "203.0.113.7", user_agent: "Mozilla/5.0" });
  });

  it("dryRun 은 건수만 세고 바꾸지 않는다", async () => {
    const body = (await (await GET(req("?dryRun=1"))).json()) as { data: Record<string, number | boolean> };
    expect(body.data).toMatchObject({ dryRun: true, giftsMatched: 2, giftsRedacted: 0, emailJobsMatched: 3, emailJobsRedacted: 0 });
    expect(state.updateCalls).toBe(0);
    expect(row("gifts", "g-expired-old").recipient_email).toBe("g-expired-old@example.com");
  });

  it("매 실행 건수만 담은 한 줄을 로그에 남긴다 — 이메일·이름은 넣지 않는다", async () => {
    await GET(req());
    expect(infoLines()).toEqual([
      "[cron/pii-retention] gifts=2/2 email_jobs=3/3 audit_logs=2/2 more=false",
    ]);
    await GET(req("?dryRun=1"));
    expect(infoLines()[1]).toBe("[cron/pii-retention] dryRun gifts=0/0 email_jobs=0/0 audit_logs=0/0 more=false");
    expect(infoLines().join(" ")).not.toMatch(/@|홍길동|203\.0\.113/);
  });

  it("조회 실패는 500 이고 warn 로그를 남기며 아무것도 바꾸지 않는다", async () => {
    state.failSelect = "email_jobs";
    const res = await GET(req());
    expect(res.status).toBe(500);
    expect(state.updateCalls).toBe(0);
    expect(vi.mocked(console.warn).mock.calls.map((c) => String(c[0]))).toEqual([
      "[cron/pii-retention] 실패 EMAIL_JOB_QUERY_FAILED: boom",
    ]);
    expect(infoLines()).toEqual([]);
  });

  it("두 번 돌려도 이미 가린 행은 다시 대상이 되지 않는다", async () => {
    await GET(req());
    const body = (await (await GET(req())).json()) as { data: Record<string, number> };
    expect(body.data).toMatchObject({ giftsMatched: 0, emailJobsMatched: 0, auditLogsMatched: 0 });
  });
});
