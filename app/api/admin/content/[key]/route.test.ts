// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * PUT /api/admin/content/[key] — 콘텐츠 변경 감사 로그(UX P14).
 * 저장 성공 시 content.update 가 바뀐 항목 요약과 함께 남고, 값 본문은 감사 로그에 들어가지 않는다.
 */

const state = vi.hoisted(() => ({
  stored: new Map<string, unknown>(),
  failUpsert: false,
  audit: [] as Array<Record<string, unknown>>,
}));

vi.mock("@/lib/auth/session", () => ({
  requireAdmin: vi.fn(async () => ({ id: "admin-1", email: "admin@example.com" })),
}));
vi.mock("@/lib/admin/audit", () => ({
  logAdminAction: vi.fn(async (args: Record<string, unknown>) => {
    state.audit.push(args);
  }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));
vi.mock("@/lib/content/get", () => ({ getSiteContent: vi.fn(), SITE_CONTENT_TAG: "site-content" }));
vi.mock("@/lib/db/admin", () => ({
  createAdminSupabase: () => ({
    from: () => {
      let key = "";
      let row: { key: string; value: unknown } | null = null;
      const api = {
        select: () => api,
        eq: (_c: string, v: string) => {
          key = v;
          return api;
        },
        maybeSingle: async () => ({
          data: state.stored.has(key) ? { value: state.stored.get(key) } : null,
          error: null,
        }),
        upsert: (r: { key: string; value: unknown }) => {
          row = r;
          return api;
        },
        single: async () => {
          if (state.failUpsert || !row) return { data: null, error: { message: "boom" } };
          state.stored.set(row.key, row.value);
          return { data: { key: row.key, value: row.value, updated_at: "2026-12-17T00:00:00Z" }, error: null };
        },
      };
      return api;
    },
  }),
}));

import { NextRequest } from "next/server";

import { SITE_CONTENT_DEFAULTS } from "@/lib/content/defaults";

import { PUT } from "./route";

const KEY = Object.keys(SITE_CONTENT_DEFAULTS)[0]!;

async function put(value: unknown, key = KEY) {
  const res = await PUT(
    new NextRequest(`https://100pbooks.vercel.app/api/admin/content/${key}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ value }),
    }),
    { params: Promise.resolve({ key }) },
  );
  return res.status;
}

beforeEach(() => {
  state.stored = new Map();
  state.failUpsert = false;
  state.audit = [];
});

describe("PUT /api/admin/content/[key] 감사 로그", () => {
  it("저장하면 content.update 로 바뀐 키 요약만 남긴다", async () => {
    state.stored.set(KEY, { title: "옛 제목", sub: "그대로" });
    expect(await put({ title: "새 제목", sub: "그대로" })).toBe(200);
    expect(state.audit).toHaveLength(1);
    const a = state.audit[0]!;
    expect(a.action).toBe("content.update");
    expect(a.targetType).toBe("site_content");
    expect(a.details).toMatchObject({ key: KEY, created: false, changedKeys: ["title"] });
    expect(JSON.stringify(a.details)).not.toContain("새 제목");
  });

  it("첫 저장은 created: true", async () => {
    expect(await put({ title: "처음" })).toBe(200);
    expect(state.audit[0]!.details).toMatchObject({ created: true, addedKeys: ["title"] });
  });

  it("저장 실패·잘못된 키는 감사 로그를 남기지 않는다", async () => {
    state.failUpsert = true;
    expect(await put({ title: "x" })).toBe(500);
    expect(await put({ title: "x" }, "not-a-key")).toBe(400);
    expect(state.audit).toHaveLength(0);
  });
});
