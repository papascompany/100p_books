import { randomUUID } from "node:crypto";

import { expect, test, type APIRequestContext, type APIResponse } from "@playwright/test";
import type { SupabaseClient } from "@supabase/supabase-js";

import {
  cleanupProjects,
  createServiceClient,
  provisionTestUser,
  readE2eEnv,
  type ProvisionedUser,
} from "./fixtures/test-user";

/**
 * 사내 인쇄 작업 지시 흐름 (0035, STATUS §0-56~§0-62) — 관리자 API 로
 *   제작 시작 → 작업 지시 '대기' 자동 생성 → 발송 409 → 접수 → 발송 409 → 인쇄 완료 → 발송 성공
 *   → 발송된 주문의 작업 지시는 되돌릴 수 없음(409) 까지 확인한다.
 *
 * 범위와 경계 (운영 DB 를 그대로 쓰는 구성이라 지키지 않으면 운영 데이터가 오염된다):
 *   - 전용 계정 `e2e+print-admin@100pbooks.test` 에 **테스트 동안만** 관리자 권한을 주고,
 *     afterAll 에서 반드시 'user' 로 되돌린다(실패해도 afterAll 은 돈다).
 *   - 주문은 결제를 거치지 않고 service_role 로 'paid' 상태 가짜 주문을 넣는다(실결제 없음).
 *   - **관리자 화면에는 들어가지 않는다** — 대기열·주문 화면에는 실제 고객 주문이 보이므로,
 *     실패 시 남는 스크린샷·영상에 고객 정보가 찍히지 않게 API 로만 호출한다.
 *   - 만든 메일 대기열 행(제작팀 알림·고객 알림)과 작업 지시·주문·프로젝트는 afterAll 에서 지운다.
 *     관리자 감사 로그는 보안 기록이라 지우지 않는다.
 *   - 작업 지시 자동 생성은 서버의 `PRINT_JOBS_ENABLED=1` 이 필요하다. 꺼져 있으면 건너뛴다.
 *
 * 실행: `pnpm e2e:auth` (SUPABASE_SERVICE_ROLE_KEY 필요, 없으면 skip)
 */

const env = readE2eEnv();
const ADMIN_EMAIL = process.env.E2E_PRINT_ADMIN_EMAIL ?? "e2e+print-admin@100pbooks.test";

// 골든 플로우 계정의 storageState 를 쓰지 않는다 — 이 spec 은 전용 계정으로 직접 로그인한다.
test.use({ storageState: { cookies: [], origins: [] } });

interface Created {
  user: ProvisionedUser | null;
  orderId: string | null;
}

const created: Created = { user: null, orderId: null };

async function setRole(admin: SupabaseClient, userId: string, role: "user" | "admin"): Promise<void> {
  const { data, error } = await admin.from("profiles").update({ role }).eq("id", userId).select("id, role");
  if (error) throw new Error(`profiles.role 변경 실패(${role}): ${error.message}`);
  if (!data || data.length !== 1 || data[0]?.role !== role) {
    throw new Error(`profiles.role 변경 확인 실패(${role}) — 프로필 행이 없거나 반영되지 않았습니다.`);
  }
}

async function post(request: APIRequestContext, url: string, body: unknown): Promise<APIResponse> {
  return request.post(url, { data: body, headers: { "content-type": "application/json" } });
}

async function errorCode(res: APIResponse): Promise<string | null> {
  const json = (await res.json().catch(() => null)) as { error?: { code?: string } } | null;
  return json?.error?.code ?? null;
}

test.describe("사내 인쇄 작업 지시 흐름 — 제작 시작→접수→인쇄 완료→발송", () => {
  test.skip(!env, "SUPABASE_SERVICE_ROLE_KEY 미설정 — 인증 E2E 를 건너뜁니다.");
  test.setTimeout(120_000);

  test.afterAll(async () => {
    if (!env || !created.user) return;
    const admin = createServiceClient(env);
    const userId = created.user.userId;

    // 1) 권한 회수가 최우선 — 아래 정리가 실패해도 관리자 권한이 남지 않게 먼저 한다.
    await setRole(admin, userId, "user");

    // 2) 이 계정의 주문·작업 지시·메일 대기열 행.
    const { data: orders } = await admin.from("orders").select("id").eq("user_id", userId);
    const orderIds = (orders ?? []).map((o) => o.id as string);
    let jobIds: string[] = [];
    let emails = 0;
    if (orderIds.length > 0) {
      const { data: jobs } = await admin.from("print_jobs").select("id").in("order_id", orderIds);
      jobIds = (jobs ?? []).map((j) => j.id as string);
      const relatedIds = [...orderIds, ...jobIds];
      // 제작팀 알림은 응답 뒤(next/server after())에 쌓인다 — 잠깐 기다렸다가 지운다.
      await new Promise((r) => setTimeout(r, 5_000));
      const { data: removed } = await admin
        .from("email_jobs")
        .delete()
        .in("related_id", relatedIds)
        .select("id");
      emails = removed?.length ?? 0;
      // 작업 지시 FK 는 ON DELETE RESTRICT — 주문보다 먼저 지운다.
      if (jobIds.length > 0) {
        const { error } = await admin.from("print_jobs").delete().in("id", jobIds);
        if (error) throw new Error(`작업 지시 삭제 실패: ${error.message}`);
      }
    }

    // 3) 주문 → 프로젝트(기존 정리 유틸).
    const result = await cleanupProjects(admin, userId);
    console.log(
      `[e2e cleanup print-flow] 권한 user 복원 · 작업 지시 ${jobIds.length}건 · 메일 대기열 ${emails}건 · ` +
        `프로젝트 ${result.projects}건 삭제`,
    );
  });

  test("작업 지시가 인쇄 완료가 되기 전에는 발송이 막힌다", async ({ page }) => {
    if (!env) return;
    const admin = createServiceClient(env);

    // ── 0. 전용 계정 준비 — 시작은 반드시 일반 사용자 권한.
    const user = await provisionTestUser(admin, ADMIN_EMAIL);
    created.user = user;
    await setRole(admin, user.userId, "user");

    // ── 1. 결제 완료 상태의 가짜 주문(실결제 없음). 사양 스냅샷을 위해 활성 판형 하나를 쓴다.
    const { data: size, error: sizeErr } = await admin
      .from("book_sizes")
      .select("id")
      .eq("active", true)
      .limit(1)
      .maybeSingle();
    if (sizeErr || !size) throw new Error(`판형 조회 실패: ${sizeErr?.message ?? "활성 판형 없음"}`);

    const { data: project, error: projErr } = await admin
      .from("projects")
      .insert({ user_id: user.userId, book_size_id: size.id, title: "E2E 인쇄 흐름", status: "ordered" })
      .select("id")
      .single();
    if (projErr || !project) throw new Error(`프로젝트 생성 실패: ${projErr?.message ?? "unknown"}`);

    const tossOrderId = `E2E-PRINT-${randomUUID().slice(0, 8)}`;
    const { data: order, error: orderErr } = await admin
      .from("orders")
      .insert({
        project_id: project.id,
        user_id: user.userId,
        qty: 1,
        amount: 100,
        address: { name: "E2E 인쇄 테스트", phone: "010-0000-0000", zip: "06236", addr1: "테스트 주소" },
        status: "paid",
        paid_at: new Date().toISOString(),
        toss_order_id: tossOrderId,
      })
      .select("id")
      .single();
    if (orderErr || !order) throw new Error(`주문 생성 실패: ${orderErr?.message ?? "unknown"}`);
    created.orderId = order.id;
    const orderId = order.id as string;

    // ── 2. 로그인(UI). 관리자 화면으로는 이동하지 않는다.
    await page.goto("/login");
    await page.getByLabel("이메일").fill(user.email);
    await page.getByLabel("비밀번호").fill(user.password);
    await page.getByRole("button", { name: "로그인", exact: true }).click();
    await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 30_000 });
    const request = page.request;
    const transition = `/api/admin/orders/${orderId}/transition`;

    // ── 3. 권한 경계 — 일반 사용자는 403.
    const forbidden = await post(request, transition, { to: "in_production" });
    expect(forbidden.status()).toBe(403);

    // ── 4. 테스트 동안만 관리자.
    await setRole(admin, user.userId, "admin");

    // ── 5. 제작 시작 → 작업 지시 '대기' 자동 생성.
    const start = await post(request, transition, { to: "in_production" });
    expect(start.status(), await start.text()).toBe(200);
    const startJson = (await start.json()) as {
      data: { printJob?: { id: string; created: boolean } | { error: string } };
    };
    const printJob = startJson.data.printJob;
    test.skip(!printJob, "서버 PRINT_JOBS_ENABLED 가 꺼져 있어 작업 지시가 만들어지지 않았습니다.");
    if (!printJob || !("id" in printJob)) {
      throw new Error(`작업 지시 생성 실패: ${JSON.stringify(printJob)}`);
    }
    expect(printJob.created).toBe(true);
    const jobId = printJob.id;

    const { data: jobRow } = await admin
      .from("print_jobs")
      .select("status, spec")
      .eq("id", jobId)
      .single();
    expect(jobRow?.status).toBe("queued");
    expect(jobRow?.spec).toBeTruthy();

    // 같은 전이 재요청은 상태 머신이 막는다(작업 지시가 두 번 생기지 않음).
    const again = await post(request, transition, { to: "in_production" });
    expect(again.status()).toBeGreaterThanOrEqual(400);
    const { count: activeCount } = await admin
      .from("print_jobs")
      .select("id", { count: "exact", head: true })
      .eq("order_id", orderId)
      .neq("status", "cancelled");
    expect(activeCount).toBe(1);

    const ship = { to: "shipped", trackingNo: "E2E-0000000000", trackingCarrier: "CJ대한통운" };

    // ── 6. '대기'에서 발송 → 409.
    const blockedQueued = await post(request, transition, ship);
    expect(blockedQueued.status()).toBe(409);
    expect(await errorCode(blockedQueued)).toBe("PRINT_JOB_NOT_PRINTED");

    // 한 칸 건너뛰기(대기 → 인쇄 완료)는 거부.
    const jump = await post(request, `/api/admin/print-jobs/${jobId}`, { to: "printed" });
    expect(jump.status()).toBe(409);
    expect(await errorCode(jump)).toBe("INVALID_PRINT_JOB_TRANSITION");

    // ── 7. 접수 → 여전히 발송 409.
    const accept = await post(request, `/api/admin/print-jobs/${jobId}`, { to: "accepted" });
    expect(accept.status(), await accept.text()).toBe(200);
    const blockedAccepted = await post(request, transition, ship);
    expect(blockedAccepted.status()).toBe(409);
    expect(await errorCode(blockedAccepted)).toBe("PRINT_JOB_NOT_PRINTED");

    // ── 8. 인쇄 완료 → 발송 성공.
    const printed = await post(request, `/api/admin/print-jobs/${jobId}`, { to: "printed" });
    expect(printed.status(), await printed.text()).toBe(200);
    const { data: printedRow } = await admin
      .from("print_jobs")
      .select("status, accepted_at, printed_at")
      .eq("id", jobId)
      .single();
    expect(printedRow?.status).toBe("printed");
    expect(printedRow?.accepted_at).toBeTruthy();
    expect(printedRow?.printed_at).toBeTruthy();

    const shipped = await post(request, transition, ship);
    expect(shipped.status(), await shipped.text()).toBe(200);
    const { data: orderRow } = await admin
      .from("orders")
      .select("status, tracking_no, shipped_at")
      .eq("id", orderId)
      .single();
    expect(orderRow?.status).toBe("shipped");
    expect(orderRow?.tracking_no).toBe(ship.trackingNo);
    expect(orderRow?.shipped_at).toBeTruthy();

    // ── 9. 발송된 주문의 작업 지시는 되돌릴 수 없다(인쇄 완료→접수는 전이로는 허용되지만 주문이 제작 중이 아니다).
    const revert = await post(request, `/api/admin/print-jobs/${jobId}`, { to: "accepted" });
    expect(revert.status()).toBe(409);
    expect(await errorCode(revert)).toBe("ORDER_NOT_IN_PRODUCTION");
  });
});
