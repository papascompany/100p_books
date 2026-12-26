import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

/**
 * 0035_print_jobs.sql 정적 가드 — 운영 적용 확인은 docs/sql/0035-postcheck.sql.
 *
 * 불변식:
 *  1) RLS 를 켜고, 정책은 admin SELECT(is_admin()) 하나뿐이다.
 *  2) anon·authenticated 의 쓰기성 권한을 모두 회수한다(0032 관례). service_role 은 건드리지 않는다.
 *  3) 주문당 활성 작업 지시 1건 — status <> 'cancelled' 부분 유니크 인덱스.
 *  4) status 는 queued·accepted·printed·cancelled 네 값만(lib/print/state.ts 와 일치).
 *  5) 트리거 함수는 search_path 고정 + public·anon·authenticated EXECUTE 회수.
 *  6) 배송지·연락처 컬럼을 두지 않는다(개인정보 사본 금지).
 */

const sql = readFileSync(
  path.join(process.cwd(), "supabase/migrations/0035_print_jobs.sql"),
  "utf8",
)
  .split("\n")
  .map((l) => l.replace(/--.*$/, ""))
  .join("\n")
  .replace(/\s+/g, " ")
  .toLowerCase();

describe("0035_print_jobs 정적 가드", () => {
  it("RLS on + admin SELECT 정책 하나", () => {
    expect(sql).toContain("alter table public.print_jobs enable row level security");
    const policies = sql.match(/create policy [^;]+;/g) ?? [];
    expect(policies).toHaveLength(1);
    expect(policies[0]).toContain("for select");
    expect(policies[0]).toContain("using (public.is_admin())");
  });

  it("anon·authenticated 쓰기 권한 회수, service_role 은 회수하지 않음", () => {
    expect(sql).toMatch(
      /revoke insert, update, delete, truncate, references, trigger on public\.print_jobs from anon, authenticated;/,
    );
    expect(sql).not.toMatch(/revoke[^;]*service_role/);
    expect(sql).not.toMatch(/grant (insert|update|delete|all)[^;]*print_jobs/);
  });

  it("주문당 활성 작업 지시 1건(부분 유니크)", () => {
    expect(sql).toMatch(
      /create unique index if not exists print_jobs_one_active_per_order on public\.print_jobs \(order_id\) where status <> 'cancelled';/,
    );
  });

  it("status 값은 lib/print/state.ts 와 같다", async () => {
    const { PRINT_JOB_STATUSES } = await import("@/lib/print/state");
    const m = /check \(status in \(([^)]+)\)\)/.exec(sql);
    expect(m).not.toBeNull();
    const values = m![1]!.split(",").map((v) => v.trim().replace(/'/g, ""));
    expect(values).toEqual([...PRINT_JOB_STATUSES]);
  });

  it("트리거 함수 search_path 고정 + EXECUTE 회수", () => {
    expect(sql).toContain("set search_path = ''");
    expect(sql).toContain(
      "revoke all on function public.print_jobs_touch_updated_at() from public, anon, authenticated;",
    );
  });

  it("배송지·연락처 컬럼이 없다", () => {
    const table = /create table if not exists public\.print_jobs \(([^;]+)\);/.exec(sql)?.[1] ?? "";
    expect(table).not.toBe("");
    for (const col of ["address", "phone", "zip", "recipient", "email"]) {
      expect(table).not.toContain(col);
    }
  });
});
