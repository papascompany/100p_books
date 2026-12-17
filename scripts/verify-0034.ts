// 0034 운영 적용 확인 — `pnpm exec tsx scripts/verify-0034.ts`
// 읽기 전용: SELECT 만 한다(쓰기 없음). 키 값은 출력하지 않는다(.env.local 의 service_role·anon 사용).
// 기대(적용 후): [service] orders 신규 컬럼 ok · refund_requests ok · [anon] refund_requests 는 행 0 또는 권한 오류.
// 미적용이면 컬럼 조회가 42703, refund_requests 가 42P01/PGRST205.
import { createClient } from "@supabase/supabase-js";
import { readE2eEnv, createServiceClient } from "../e2e/fixtures/test-user";

function brief(r: { data: unknown; error: { code?: string; message?: string } | null }) {
  return r.error
    ? JSON.stringify({ error: { code: r.error.code, message: (r.error.message ?? "").slice(0, 120) } })
    : `ok (rows=${Array.isArray(r.data) ? r.data.length : 0})`;
}

async function main() {
  const env = readE2eEnv();
  if (!env) throw new Error("env 없음");
  const svc = createServiceClient(env);
  console.log("host:", new URL(env.supabaseUrl).host.split(".")[0]);

  const r1 = await svc.from("orders").select("in_production_at, cancelled_at, refunded_at").limit(1);
  console.log("[service] orders 신규 컬럼:", brief(r1));
  const r2 = await svc
    .from("refund_requests")
    .select("id, order_id, kind, category, status, resolved_at, created_at")
    .limit(1);
  console.log("[service] refund_requests:", brief(r2));

  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!anonKey) {
    console.log("[anon] anon 키 없음 — 건너뜀");
    return;
  }
  const anon = createClient(env.supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const a1 = await anon.from("refund_requests").select("id").limit(1);
  console.log("[anon] refund_requests (행 0 또는 권한 오류여야 함):", brief(a1));
}

main().catch((e) => {
  console.error("probe error:", e instanceof Error ? e.message : String(e));
  process.exit(1);
});
