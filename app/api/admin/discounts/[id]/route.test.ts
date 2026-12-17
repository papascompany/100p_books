// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

/** GET /api/admin/discounts/[id] — 할인 코드 사용 내역(UX P14). 이메일은 profiles 2단계 조회로 붙인다. */

const state = vi.hoisted(() => ({
  tables: {} as Record<string, Array<Record<string, unknown>>>,
  calls: [] as string[],
}));

vi.mock("@/lib/auth/session", () => ({
  requireAdmin: vi.fn(async () => ({ id: "admin-1", email: "admin@example.com" })),
}));
vi.mock("@/lib/admin/audit", () => ({ logAdminAction: vi.fn(async () => undefined) }));
vi.mock("@/lib/db/admin", () => ({
  createAdminSupabase: () => ({
    from: (table: string) => {
      state.calls.push(table);
      const filters: Array<(r: Record<string, unknown>) => boolean> = [];
      let limit = Infinity;
      let desc = false;
      const run = () => {
        let rows = (state.tables[table] ?? []).filter((r) => filters.every((f) => f(r)));
        if (desc) rows = [...rows].sort((a, b) => String(b.used_at).localeCompare(String(a.used_at)));
        return rows.slice(0, limit);
      };
      const api = {
        select: () => api,
        eq: (c: string, v: unknown) => {
          filters.push((r) => r[c] === v);
          return api;
        },
        in: (c: string, vs: unknown[]) => {
          filters.push((r) => vs.includes(r[c]));
          return api;
        },
        order: (_c: string, o: { ascending: boolean }) => {
          desc = !o.ascending;
          return api;
        },
        limit: (n: number) => {
          limit = n;
          return api;
        },
        maybeSingle: async () => ({ data: run()[0] ?? null, error: null }),
        then: (f: (v: { data: unknown; error: null }) => unknown) => Promise.resolve({ data: run(), error: null }).then(f),
      };
      return api;
    },
  }),
}));

import { NextRequest } from "next/server";

import { GET } from "./route";

async function get(id: string) {
  const res = await GET(new NextRequest(`https://100pbooks.vercel.app/api/admin/discounts/${id}`), {
    params: Promise.resolve({ id }),
  });
  return { status: res.status, body: (await res.json()) as { ok: boolean; data?: Record<string, unknown> } };
}

beforeEach(() => {
  state.calls = [];
  state.tables = {
    discount_codes: [{ id: "c1", code: "WELCOME", used_count: 2 }],
    discount_uses: [
      { id: "u1", code_id: "c1", user_id: "p1", order_id: "o1", used_at: "2026-12-01T00:00:00Z" },
      { id: "u2", code_id: "c1", user_id: "p2", order_id: null, used_at: "2026-12-05T00:00:00Z" },
      { id: "u3", code_id: "other", user_id: "p1", order_id: null, used_at: "2026-12-06T00:00:00Z" },
    ],
    profiles: [{ id: "p1", email: "a@example.com" }],
  };
});

describe("GET /api/admin/discounts/[id]", () => {
  it("이 코드의 사용 내역만 최신순으로, 이메일을 붙여 돌려준다", async () => {
    const { status, body } = await get("c1");
    expect(status).toBe(200);
    expect(body.data?.uses).toEqual([
      { id: "u2", code_id: "c1", user_id: "p2", order_id: null, used_at: "2026-12-05T00:00:00Z", email: null },
      { id: "u1", code_id: "c1", user_id: "p1", order_id: "o1", used_at: "2026-12-01T00:00:00Z", email: "a@example.com" },
    ]);
    expect(body.data?.limited).toBe(false);
  });

  it("사용 내역이 없으면 profiles 를 조회하지 않는다", async () => {
    state.tables.discount_uses = [];
    const { body } = await get("c1");
    expect(body.data?.uses).toEqual([]);
    expect(state.calls).not.toContain("profiles");
  });

  it("없는 코드는 404", async () => {
    expect((await get("nope")).status).toBe(404);
  });
});
