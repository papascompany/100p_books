// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MemoryDb } from "@/app/api/payments/_test/memory-supabase";

/**
 * GET /api/cron/print-overdue — 지연 작업 지시 아침 알림.
 * 실제 cron-auth·대기열 조회·지연 판정을 쓰고, DB 는 인메모리, 메일 큐는 호출만 기록한다.
 */

const state = vi.hoisted(() => ({
  db: null as unknown as MemoryDb,
  enqueued: [] as Array<{ template: string; to: { email: string }; context: Record<string, unknown> }>,
}));

vi.mock("@/lib/db/admin", () => ({ createAdminSupabase: () => state.db.client() }));
vi.mock("@/lib/email/queue", () => ({
  enqueueEmail: vi.fn(async (args: (typeof state.enqueued)[number]) => {
    state.enqueued.push(args);
    state.db.seed("email_jobs", { template: args.template, created_at: new Date().toISOString() });
    return { ok: true, jobId: "j", sent: false };
  }),
}));

import { GET } from "./route";

const SECRET = "test-cron-secret";
const call = (qs = "") =>
  GET(new Request(`http://localhost/api/cron/print-overdue${qs}`, { headers: { authorization: `Bearer ${SECRET}` } }));

// 2027-02-10(수) 08:30 KST — 설 연휴(2/6~9) 바로 다음 영업일
const NOW = new Date("2027-02-09T23:30:00Z");

function seedJob(no: string, status: string, times: Record<string, string>, orderStatus = "in_production") {
  const o = state.db.seed("orders", { toss_order_id: no, status: orderStatus });
  state.db.seed("print_jobs", {
    order_id: o.id,
    status,
    spec: {},
    cancel_reason: null,
    accepted_at: null,
    printed_at: null,
    cancelled_at: null,
    ...times,
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.stubEnv("CRON_SECRET", SECRET);
  vi.stubEnv("PRINT_JOBS_ENABLED", "1");
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  state.db = new MemoryDb();
  state.enqueued = [];
  state.db.seed("profiles", { email: "Boss@Example.com", role: "admin", deleted_at: null });
  state.db.seed("profiles", { email: "boss@example.com", role: "admin", deleted_at: null }); // 중복
  state.db.seed("profiles", { email: "gone@example.com", role: "admin", deleted_at: "2026-01-01T00:00:00Z" });
  state.db.seed("profiles", { email: "user@example.com", role: "user", deleted_at: null });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("GET /api/cron/print-overdue", () => {
  it("인증 없으면 401", async () => {
    const res = await GET(new Request("http://localhost/api/cron/print-overdue"));
    expect(res.status).toBe(401);
  });

  it("지연 건을 활성 관리자에게 한 통씩(중복 주소 하나로), 배송지·연락처 없이", async () => {
    // 금 2/5 접수 → 2영업일 = 수 2/10 10:00 → 아직 아님
    seedJob("ACC", "accepted", { created_at: "2027-02-04T01:00:00Z", accepted_at: "2027-02-05T01:00:00Z" });
    // 목 2/4 지시 → 1영업일 = 금 2/5 → 지연
    seedJob("Q-OLD", "queued", { created_at: "2027-02-04T01:00:00Z" });
    // 인쇄 완료 2/1 → 지연, 그러나 이미 발송된 주문은 제외
    seedJob("SHIP", "printed", { created_at: "2027-01-28T01:00:00Z", printed_at: "2027-02-01T01:00:00Z" }, "shipped");

    const res = await call();
    expect(res.status).toBe(200);
    expect(state.enqueued).toHaveLength(1);
    const mail = state.enqueued[0]!;
    expect(mail.template).toBe("admin.print_overdue");
    expect(mail.to.email).toBe("boss@example.com");
    expect(mail.context).toMatchObject({
      kind: "admin_print_overdue",
      total: 1,
      items: [{ orderNumber: "Q-OLD", stage: "대기", days: 5 }],
    });
    expect(JSON.stringify(mail.context)).not.toMatch(/address|phone|recipient/i);
  });

  it("같은 날 두 번 불려도 한 번만", async () => {
    seedJob("Q", "queued", { created_at: "2027-02-04T01:00:00Z" });
    await call();
    const second = await call();
    expect(state.enqueued).toHaveLength(1);
    expect((await second.json()).data).toMatchObject({ skipped: "already_sent_today" });
  });

  it("지연 0건·플래그 꺼짐·공휴일·dryRun 이면 보내지 않는다", async () => {
    expect((await (await call()).json()).data).toMatchObject({ skipped: "none" });

    seedJob("Q", "queued", { created_at: "2027-02-04T01:00:00Z" });
    expect((await (await call("?dryRun=1")).json()).data).toMatchObject({ dryRun: true, overdue: 1 });

    vi.stubEnv("PRINT_JOBS_ENABLED", "");
    expect((await (await call()).json()).data).toMatchObject({ skipped: "flag_off" });
    vi.stubEnv("PRINT_JOBS_ENABLED", "1");

    vi.setSystemTime(new Date("2027-02-08T23:30:00Z")); // 2/9(화) 대체공휴일 08:30
    expect((await (await call()).json()).data).toMatchObject({ skipped: "not_business_day" });

    expect(state.enqueued).toHaveLength(0);
  });

  it("작업 지시 테이블 조회 실패(0035 미적용)면 500, 메일 없음", async () => {
    state.db.failOnce.set("select:print_jobs", { code: "42P01", message: "relation does not exist" });
    const res = await call();
    expect(res.status).toBe(500);
    expect(state.enqueued).toHaveLength(0);
  });
});
