// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * GET /api/cron/storige-retention — 소유 사이트 미기록 파일(403 FILE_SITE_UNASSIGNED) 처리.
 *
 * 고정하는 것:
 *   1) FILE_SITE_UNASSIGNED 는 감사 로그에 fileId 를 남긴 뒤 DB 참조를 비운다(배치 앞자리를 막지 않게)
 *   2) 그 외 실패(5xx 등)는 참조를 그대로 둬 다음 run 에서 재시도한다
 *   3) 감사 로그 기록이 실패하면 참조를 비우지 않는다(fileId 를 잃지 않게)
 */

type DeleteResult = { ok: boolean; status: number; supported: boolean; siteUnassigned?: true };

const state = vi.hoisted(() => ({
  orders: [] as Array<{ id: string; storige_cover_file_id: string | null; storige_interior_file_id: string | null }>,
  deleteResults: {} as Record<string, DeleteResult>,
  updates: [] as Array<{ id: string; patch: Record<string, unknown> }>,
  audits: [] as Array<Record<string, unknown>>,
  auditFails: false,
}));

vi.mock("server-only", () => ({}));

vi.mock("@/lib/storige/client", () => ({
  STORIGE_ENABLED: true,
  deleteFile: async (id: string) => state.deleteResults[id] ?? { ok: true, status: 200, supported: true },
}));

vi.mock("@/lib/db/admin", () => ({
  createAdminSupabase: () => ({
    from: (table: string) => {
      if (table === "audit_logs") {
        return {
          insert: async (row: Record<string, unknown>) => {
            if (state.auditFails) return { error: { message: "boom" } };
            state.audits.push(row);
            return { error: null };
          },
        };
      }
      // orders: select 체인 → 배치, update(patch).eq("id", id) → 기록
      const q = {
        select: () => q,
        eq: () => q,
        lt: () => q,
        or: () => q,
        order: () => q,
        limit: async () => ({ data: state.orders, error: null }),
        update: (patch: Record<string, unknown>) => ({
          eq: async (_col: string, id: string) => {
            state.updates.push({ id, patch });
            return { error: null };
          },
        }),
      };
      return q;
    },
  }),
}));

const { GET } = await import("./route");

const req = () =>
  new Request("https://100p.test/api/cron/storige-retention", {
    headers: { authorization: "Bearer test-cron-secret" },
  });

const UNASSIGNED: DeleteResult = { ok: false, status: 403, supported: true, siteUnassigned: true };
const TRANSIENT: DeleteResult = { ok: false, status: 503, supported: true };

beforeEach(() => {
  vi.stubEnv("CRON_SECRET", "test-cron-secret");
  vi.spyOn(console, "warn").mockImplementation(() => {});
  state.orders = [
    { id: "o-unassigned", storige_cover_file_id: "f-cover-old", storige_interior_file_id: "f-int-ok" },
    { id: "o-transient", storige_cover_file_id: "f-cover-503", storige_interior_file_id: null },
  ];
  state.deleteResults = { "f-cover-old": UNASSIGNED, "f-cover-503": TRANSIENT };
  state.updates = [];
  state.audits = [];
  state.auditFails = false;
});

describe("storige-retention — FILE_SITE_UNASSIGNED", () => {
  it("감사 로그에 fileId 를 남기고 참조를 비운다 · 일시 오류는 참조 유지", async () => {
    const res = await GET(req());
    const body = (await res.json()) as { data: Record<string, unknown> };
    expect(res.status).toBe(200);
    expect(body.data).toMatchObject({ scanned: 2, deletedFiles: 1, failedFiles: 2, unassignedFiles: 1, cleared: 1 });

    expect(state.audits).toEqual([
      expect.objectContaining({
        actor_id: null,
        action: "storige.delete_unassigned",
        target_type: "order",
        target_id: "o-unassigned",
        details: { kind: "cover", fileId: "f-cover-old", storigeCode: "FILE_SITE_UNASSIGNED" },
      }),
    ]);
    expect(state.updates).toEqual([
      {
        id: "o-unassigned",
        patch: { storige_cover_file_id: null, storige_interior_file_id: null, storige_validation: null },
      },
    ]);
  });

  it("감사 로그 기록이 실패하면 참조를 비우지 않는다", async () => {
    state.auditFails = true;
    await GET(req());
    expect(state.audits).toEqual([]);
    expect(state.updates).toEqual([{ id: "o-unassigned", patch: { storige_interior_file_id: null } }]);
  });
});
