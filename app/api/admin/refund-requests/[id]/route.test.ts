// @vitest-environment node
import type { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * POST /api/admin/refund-requests/:id — 관리자 신청 처리 (UX P8).
 * refund_requests 는 행 하나로 두고, 조건부 UPDATE 의 eq 필터를 실제로 평가한다
 * (status='requested' 조건이 빠지면 '이미 처리됨' 테스트가 실패하도록).
 */

const REQ_ID = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";

const state = vi.hoisted(() => ({
  row: null as null | Record<string, unknown>,
  audits: [] as Array<{ action: string; targetId?: string }>,
}));

vi.mock("@/lib/auth/session", () => ({
  requireAdmin: vi.fn(async () => ({ id: "admin-1", email: "admin@example.com" })),
}));

vi.mock("@/lib/admin/audit", () => ({
  logAdminAction: vi.fn(async (a: { action: string; targetId?: string }) => {
    state.audits.push({ action: a.action, targetId: a.targetId });
  }),
}));

vi.mock("@/lib/db/admin", () => ({
  createAdminSupabase: () => ({
    from: () => ({
      update: (values: Record<string, unknown>) => {
        const filters: Record<string, unknown> = {};
        const chain = {
          eq(k: string, v: unknown) {
            filters[k] = v;
            return chain;
          },
          select: () => ({
            maybeSingle: async () => {
              const r = state.row;
              const match = r && Object.entries(filters).every(([k, v]) => r[k] === v);
              if (!match) return { data: null, error: null };
              state.row = { ...r, ...values };
              return { data: { ...state.row }, error: null };
            },
          }),
        };
        return chain;
      },
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: state.row ? { ...state.row } : null, error: null }),
        }),
      }),
    }),
  }),
}));

const { POST } = await import("./route");

function call(body: unknown) {
  const req = new Request(`http://localhost/api/admin/refund-requests/${REQ_ID}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return POST(req as unknown as NextRequest, { params: Promise.resolve({ id: REQ_ID }) });
}

beforeEach(() => {
  state.row = {
    id: REQ_ID,
    order_id: "order-1",
    status: "requested",
    kind: "defect",
    category: "print_defect",
    admin_note: null,
  };
  state.audits = [];
});

describe("POST /api/admin/refund-requests/[id]", () => {
  it("처리 완료(approve) — 답변·처리자·시각 기록 + 감사 로그", async () => {
    const res = await call({ action: "approve", note: "재제작해 다시 보내 드렸어요." });
    expect(res.status).toBe(200);
    expect(state.row).toMatchObject({
      status: "approved",
      admin_note: "재제작해 다시 보내 드렸어요.",
      resolved_by: "admin-1",
    });
    expect(typeof state.row?.resolved_at).toBe("string");
    expect(state.audits).toEqual([{ action: "refund_request.approve", targetId: "order-1" }]);
  });

  it("처리 불가(reject)는 사유 필수 → 400, 상태 그대로", async () => {
    const res = await call({ action: "reject", note: "  " });
    expect(res.status).toBe(400);
    expect(state.row?.status).toBe("requested");
    expect(state.audits).toHaveLength(0);
  });

  it("처리 불가 + 사유 → rejected", async () => {
    const res = await call({ action: "reject", note: "제작이 이미 시작됐어요." });
    expect(res.status).toBe(200);
    expect(state.row).toMatchObject({ status: "rejected", admin_note: "제작이 이미 시작됐어요." });
  });

  it("이미 처리된 신청 → 409 ALREADY_RESOLVED", async () => {
    state.row = { ...state.row!, status: "approved" };
    const res = await call({ action: "approve" });
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe("ALREADY_RESOLVED");
    expect(state.audits).toHaveLength(0);
  });

  it("없는 신청 → 404", async () => {
    state.row = null;
    expect((await call({ action: "approve" })).status).toBe(404);
  });
});
