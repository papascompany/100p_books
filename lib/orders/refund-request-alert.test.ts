// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

/** 고객 환불·불량 신청 → 운영자 알림 메일 (P8 후속). */

const state = vi.hoisted(() => ({
  admins: [] as Array<{ email: string | null }>,
  queryError: null as null | { code: string },
  filters: [] as Array<[string, string, unknown]>,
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
    return { ok: true, jobId: "job", sent: false };
  }),
}));
vi.mock("@/lib/db/admin", () => ({
  createAdminSupabase: () => ({
    from: (table: string) => {
      if (table !== "profiles") throw new Error(`unexpected table ${table}`);
      const q = {
        select: () => q,
        eq: (col: string, v: unknown) => {
          state.filters.push(["eq", col, v]);
          return q;
        },
        is: async (col: string, v: unknown) => {
          state.filters.push(["is", col, v]);
          return { data: state.queryError ? null : state.admins, error: state.queryError };
        },
      };
      return q;
    },
  }),
}));

const { notifyAdminsOfRefundRequest, scheduleRefundRequestAlert } = await import(
  "./refund-request-alert"
);

const INPUT = {
  requestId: "req-1",
  orderId: "order-1",
  tossOrderId: "100P-1",
  kind: "defect" as const,
  category: "print_defect" as const,
};

beforeEach(() => {
  state.admins = [];
  state.queryError = null;
  state.filters = [];
  state.enqueued = [];
  state.afterCallbacks = [];
});

describe("notifyAdminsOfRefundRequest", () => {
  it("활성 관리자 전원에게(중복·빈 이메일 제외) 개인정보 없는 알림을 대기열에 넣는다", async () => {
    state.admins = [{ email: "Ops@Example.com" }, { email: "ops@example.com" }, { email: null }, { email: "b@example.com" }];
    const res = await notifyAdminsOfRefundRequest(INPUT);
    expect(res).toEqual({ recipients: 2, queued: 2 });
    expect(state.filters).toEqual([
      ["eq", "role", "admin"],
      ["is", "deleted_at", null],
    ]);
    expect(state.enqueued.map((e) => (e.to as { email: string }).email)).toEqual([
      "ops@example.com",
      "b@example.com",
    ]);
    expect(state.enqueued[0]).toMatchObject({
      template: "admin.refund_requested",
      relatedType: "refund_request",
      relatedId: "req-1",
      context: {
        kind: "admin_refund_request",
        orderId: "order-1",
        orderNumber: "100P-1",
        requestKindLabel: "불량·배송 사고 신청",
        categoryLabel: "인쇄 불량 (번짐·찢어짐·페이지 누락 등)",
      },
    });
  });

  it("주문 번호가 없으면 주문 id 로 표시한다", async () => {
    state.admins = [{ email: "a@example.com" }];
    await notifyAdminsOfRefundRequest({ ...INPUT, tossOrderId: null });
    expect((state.enqueued[0]!.context as { orderNumber: string }).orderNumber).toBe("order-1");
  });

  it("관리자가 없거나 조회가 실패해도 던지지 않는다", async () => {
    expect(await notifyAdminsOfRefundRequest(INPUT)).toEqual({ recipients: 0, queued: 0 });
    state.queryError = { code: "XX000" };
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await notifyAdminsOfRefundRequest(INPUT)).toEqual({ recipients: 0, queued: 0 });
    err.mockRestore();
    expect(state.enqueued).toHaveLength(0);
  });
});

describe("scheduleRefundRequestAlert", () => {
  it("응답 뒤(after)에 알림을 보낸다", async () => {
    state.admins = [{ email: "a@example.com" }];
    scheduleRefundRequestAlert(INPUT);
    expect(state.enqueued).toHaveLength(0);
    expect(state.afterCallbacks).toHaveLength(1);
    await state.afterCallbacks[0]!();
    expect(state.enqueued).toHaveLength(1);
  });
});
