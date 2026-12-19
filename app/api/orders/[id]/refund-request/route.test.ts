// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * POST /api/orders/[id]/refund-request — 고객 환불·불량 신청 (UX P8).
 * 판정(decideRefundRequest)은 실제 구현을 쓰고, 주문 조회·INSERT 만 인메모리로 흉내 낸다.
 */

const ORDER_ID = "0c1d2e3f-4a5b-4c6d-8e7f-9a0b1c2d3e4f";

const state = vi.hoisted(() => ({
  order: null as null | {
    id: string;
    user_id: string;
    status: string;
    shipped_at: string | null;
    delivered_at: string | null;
  },
  inserts: [] as Array<Record<string, unknown>>,
  insertError: null as null | { code: string; message: string },
  rateLimited: false,
  alerts: [] as Array<Record<string, unknown>>,
}));

// 운영자 알림은 응답 뒤(after)에 도는 별도 모듈 — 여기서는 예약 인자만 확인한다.
vi.mock("@/lib/orders/refund-request-alert", () => ({
  scheduleRefundRequestAlert: (input: Record<string, unknown>) => {
    state.alerts.push(input);
  },
}));

vi.mock("@/lib/auth/session", () => ({
  requireActiveUser: vi.fn(async () => ({ id: "user-1", email: "me@example.com" })),
}));

vi.mock("@/lib/security/rate-limit", () => ({
  enforceRateLimit: vi.fn(async () => ({
    success: !state.rateLimited,
    remaining: 0,
    reset: Date.now(),
    limit: 10,
    disabled: false,
  })),
  rateLimitHeaders: () => ({ "X-RateLimit-Limit": "10" }),
}));

vi.mock("@/lib/db/server", () => ({
  createServerSupabase: async () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: state.order ? { ...state.order } : null, error: null }),
        }),
      }),
    }),
  }),
}));

vi.mock("@/lib/db/admin", () => ({
  createAdminSupabase: () => ({
    from: (table: string) => {
      if (table !== "refund_requests") throw new Error(`unexpected table ${table}`);
      return {
        insert: (values: Record<string, unknown>) => ({
          select: () => ({
            single: async () => {
              if (state.insertError) return { data: null, error: state.insertError };
              state.inserts.push(values);
              return { data: { id: "req-1", kind: values.kind, status: "requested" }, error: null };
            },
          }),
        }),
      };
    },
  }),
}));

const { POST } = await import("./route");

function call(body: unknown) {
  return POST(
    new Request(`http://localhost/api/orders/${ORDER_ID}/refund-request`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id: ORDER_ID }) },
  );
}

const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

beforeEach(() => {
  state.order = { id: ORDER_ID, user_id: "user-1", status: "paid", shipped_at: null, delivered_at: null };
  state.inserts = [];
  state.insertError = null;
  state.rateLimited = false;
  state.alerts = [];
});

describe("POST /api/orders/[id]/refund-request", () => {
  it("결제 완료 주문의 변심 신청 → pre_production 으로 저장(사유 trim)", async () => {
    const res = await call({ category: "change_of_mind", reason: "  다시 만들래요  " });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, data: { requestId: "req-1", kind: "pre_production" } });
    expect(state.inserts).toEqual([
      { order_id: ORDER_ID, user_id: "user-1", kind: "pre_production", category: "change_of_mind", reason: "다시 만들래요" },
    ]);
  });

  it("접수되면 운영자 알림을 예약한다(신청 본문은 넘기지 않음)", async () => {
    state.order = { ...state.order!, toss_order_id: "100P-20261219-0001" } as typeof state.order;
    await call({ category: "change_of_mind", reason: "개인 사정이 있어요" });
    expect(state.alerts).toEqual([
      {
        requestId: "req-1",
        orderId: ORDER_ID,
        tossOrderId: "100P-20261219-0001",
        kind: "pre_production",
        category: "change_of_mind",
      },
    ]);
  });

  it("거절·중복이면 알림을 예약하지 않는다", async () => {
    state.order = { ...state.order!, status: "in_production" };
    await call({ category: "change_of_mind", reason: "x" });
    state.order = { ...state.order!, status: "paid" };
    state.insertError = { code: "23505", message: "duplicate key" };
    await call({ category: "change_of_mind", reason: "x" });
    expect(state.alerts).toHaveLength(0);
  });

  it("배송 완료 3일 차 불량 신청 → defect", async () => {
    state.order = { ...state.order!, status: "delivered", shipped_at: daysAgo(5), delivered_at: daysAgo(3) };
    const res = await call({ category: "print_defect", reason: "잉크 번짐" });
    expect(res.status).toBe(200);
    expect(state.inserts[0]).toMatchObject({ kind: "defect", category: "print_defect" });
  });

  it("제작 중 → 409, 저장 안 함", async () => {
    state.order = { ...state.order!, status: "in_production" };
    const res = await call({ category: "change_of_mind", reason: "취소" });
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe("REFUND_REQUEST_NOT_ALLOWED");
    expect(state.inserts).toHaveLength(0);
  });

  it("남의 주문 → 403", async () => {
    state.order = { ...state.order!, user_id: "someone-else" };
    expect((await call({ category: "change_of_mind", reason: "x" })).status).toBe(403);
    expect(state.inserts).toHaveLength(0);
  });

  it("주문 없음 → 404", async () => {
    state.order = null;
    expect((await call({ category: "change_of_mind", reason: "x" })).status).toBe(404);
  });

  it.each([
    [{ category: "change_of_mind", reason: "   " }],
    [{ category: "nope", reason: "x" }],
    [{ category: "change_of_mind", reason: "가".repeat(1001) }],
  ])("본문 검증 실패 → 400 (%j)", async (body) => {
    expect((await call(body)).status).toBe(400);
    expect(state.inserts).toHaveLength(0);
  });

  it("제작 전 주문에 불량 사유 → 400 INVALID_CATEGORY", async () => {
    const res = await call({ category: "print_defect", reason: "x" });
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("INVALID_CATEGORY");
  });

  it("처리 대기 신청 중복(23505) → 409 REFUND_REQUEST_EXISTS", async () => {
    state.insertError = { code: "23505", message: "duplicate key" };
    const res = await call({ category: "change_of_mind", reason: "x" });
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe("REFUND_REQUEST_EXISTS");
  });

  it("레이트 리밋 → 429 + 헤더", async () => {
    state.rateLimited = true;
    const res = await call({ category: "change_of_mind", reason: "x" });
    expect(res.status).toBe(429);
    expect(res.headers.get("X-RateLimit-Limit")).toBe("10");
  });
});
