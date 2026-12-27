import "server-only";

import { after } from "next/server";

import type { createAdminSupabase } from "@/lib/db/admin";
import type { PrintJob, PrintJobStatus } from "@/lib/db/types";
import { enqueueEmail } from "@/lib/email/queue";

import { buildPrintJobSpec, specSummary, parsePrintJobSpec } from "./spec";
import { blocksShipping } from "./state";

/**
 * 사내 인쇄 작업 지시 (0035) — 생성·취소와 제작팀 알림.
 *
 * - 생성: 관리자 "제작 시작"(paid → in_production) 클레임 승자가 호출. 기능 플래그
 *   `PRINT_JOBS_ENABLED=1` 일 때만 만든다(기본 off — 0035 운영 적용 전에 켜면 테이블이 없어 실패하므로).
 *   생성 실패는 주문 전이를 되돌리지 않는다 — 대기열 화면의 "작업 지시 없음" 목록에서 다시 만든다.
 * - 취소: 주문이 환불·취소로 넘어간 클레임 승자가 호출(관리자 전이·관리자 환불·결제 웹훅).
 *   플래그와 무관하게 활성 작업 지시가 있으면 취소하고 제작팀에 알린다.
 * - 알림: 활성 관리자 전원에게 email_jobs 대기열로(refund-request-alert 와 같은 방식). 배송지·연락처는 넣지 않는다.
 *   응답을 늦추지 않게 next/server `after()` 로 보낸다.
 */

type Admin = ReturnType<typeof createAdminSupabase>;

const LOG = "[print-jobs]";

export function printJobsEnabled(): boolean {
  return process.env.PRINT_JOBS_ENABLED === "1";
}

export type CreatePrintJobResult =
  | { ok: true; job: Pick<PrintJob, "id" | "status">; created: boolean }
  | { ok: false; code: "ORDER_NOT_FOUND" | "QUERY_FAILED" | "INSERT_FAILED"; message: string };

/**
 * 주문의 활성 작업 지시를 만든다. 이미 있으면 그것을 돌려준다(멱등 — 더블클릭·재시도 안전).
 * 주문당 활성 1건은 부분 유니크 인덱스가 보장한다(동시 INSERT 는 23505 → 기존 행 조회).
 */
export async function createPrintJobForOrder(
  admin: Admin,
  args: { orderId: string; actorId: string | null },
): Promise<CreatePrintJobResult> {
  const existing = await findActiveJob(admin, args.orderId);
  if (existing.error) return { ok: false, code: "QUERY_FAILED", message: existing.error };
  if (existing.job) return { ok: true, job: existing.job, created: false };

  const { data: order, error: orderErr } = await admin
    .from("orders")
    .select("id, project_id, qty, toss_order_id")
    .eq("id", args.orderId)
    .maybeSingle();
  if (orderErr) return { ok: false, code: "QUERY_FAILED", message: orderErr.message };
  if (!order) return { ok: false, code: "ORDER_NOT_FOUND", message: "주문을 찾을 수 없습니다." };

  const [{ data: project }, { count: pageCount }] = await Promise.all([
    admin.from("projects").select("book_size_id").eq("id", order.project_id).maybeSingle(),
    admin.from("pages").select("id", { count: "exact", head: true }).eq("project_id", order.project_id),
  ]);
  const { data: bookSize } = project?.book_size_id
    ? await admin
        .from("book_sizes")
        .select("name, width_mm, height_mm, cover_width_mm, cover_height_mm")
        .eq("id", project.book_size_id)
        .maybeSingle()
    : { data: null };

  const spec = buildPrintJobSpec({ bookSize: bookSize ?? null, pageCount: pageCount ?? 0, qty: order.qty });
  const { data: inserted, error: insErr } = await admin
    .from("print_jobs")
    .insert({
      order_id: order.id,
      spec: spec as unknown as Record<string, unknown>,
      created_by: args.actorId,
      updated_by: args.actorId,
    })
    .select("id, status")
    .maybeSingle();

  if (insErr) {
    // 동시 생성 경합 — 부분 유니크 위반이면 이긴 쪽 행을 돌려준다.
    if (insErr.code === "23505") {
      const again = await findActiveJob(admin, args.orderId);
      if (again.job) return { ok: true, job: again.job, created: false };
    }
    console.warn(`${LOG} 생성 실패 order=${args.orderId}: ${insErr.message}`);
    return { ok: false, code: "INSERT_FAILED", message: insErr.message };
  }
  if (!inserted) return { ok: false, code: "INSERT_FAILED", message: "작업 지시를 만들지 못했습니다." };

  schedulePrintJobAlert({
    event: "created",
    printJobId: inserted.id,
    orderId: order.id,
    orderNumber: order.toss_order_id ?? order.id,
    summary: specSummary(spec),
  });
  return { ok: true, job: inserted, created: true };
}

/**
 * 주문의 활성 작업 지시를 취소한다(환불·취소 클레임 승자만 호출). 취소한 건이 있으면 제작팀에 알린다.
 * 실패해도 throw 하지 않는다 — 결제 처리(환불)를 막지 않는다(docs/PRINT-ORDER-DECISIONS.md 확정 사항).
 */
export async function cancelPrintJobsForOrder(
  admin: Admin,
  args: { orderId: string; reason: string; actorId?: string | null },
): Promise<{ cancelled: number }> {
  try {
    const { data, error } = await admin
      .from("print_jobs")
      .update({
        status: "cancelled",
        cancel_reason: args.reason.slice(0, 200),
        cancelled_at: new Date().toISOString(),
        updated_by: args.actorId ?? null,
      })
      .eq("order_id", args.orderId)
      .neq("status", "cancelled")
      .select("id, spec");
    if (error) {
      console.warn(`${LOG} 취소 실패 order=${args.orderId}: ${error.message}`);
      return { cancelled: 0 };
    }
    const rows = data ?? [];
    if (rows.length > 0) {
      const { data: order } = await admin
        .from("orders")
        .select("toss_order_id")
        .eq("id", args.orderId)
        .maybeSingle();
      for (const r of rows) {
        schedulePrintJobAlert({
          event: "cancelled",
          printJobId: r.id,
          orderId: args.orderId,
          orderNumber: order?.toss_order_id ?? args.orderId,
          summary: specSummary(parsePrintJobSpec(r.spec)),
          reason: args.reason,
        });
      }
    }
    return { cancelled: rows.length };
  } catch (err) {
    console.warn(`${LOG} 취소 예외 order=${args.orderId}:`, err instanceof Error ? err.message : String(err));
    return { cancelled: 0 };
  }
}

/**
 * 출고 전 확인 — 활성 작업 지시가 '대기'·'접수'면 출고를 막는다. 작업 지시가 없거나
 * (플래그 off·0035 적용 전 포함) 조회에 실패하면 막지 않는다 — 기존 출고 흐름을 깨지 않는다.
 */
export async function printJobShippingBlock(
  admin: Admin,
  orderId: string,
): Promise<{ blocked: false } | { blocked: true; jobId: string; status: PrintJobStatus }> {
  try {
    const { job, error } = await findActiveJob(admin, orderId);
    if (error) {
      console.warn(`${LOG} 출고 전 확인 실패 order=${orderId}: ${error}`);
      return { blocked: false };
    }
    if (job && blocksShipping(job.status)) {
      return { blocked: true, jobId: job.id, status: job.status };
    }
    return { blocked: false };
  } catch (err) {
    console.warn(`${LOG} 출고 전 확인 예외 order=${orderId}:`, err instanceof Error ? err.message : String(err));
    return { blocked: false };
  }
}

async function findActiveJob(
  admin: Admin,
  orderId: string,
): Promise<{ job: Pick<PrintJob, "id" | "status"> | null; error: string | null }> {
  const { data, error } = await admin
    .from("print_jobs")
    .select("id, status")
    .eq("order_id", orderId)
    .neq("status", "cancelled")
    .maybeSingle();
  return { job: data ?? null, error: error?.message ?? null };
}

export interface PrintJobAlertInput {
  event: "created" | "cancelled";
  printJobId: string;
  orderId: string;
  orderNumber: string;
  summary: string;
  reason?: string;
}

type AdminClient = ReturnType<typeof createAdminSupabase>;

/**
 * 제작팀 받는 사람 = 활성 관리자 전원(소문자·중복 제거). 조회 실패면 null.
 * 작업 지시 알림과 지연 알림(cron/print-overdue)이 같이 쓴다.
 */
export async function productionTeamEmails(admin: AdminClient): Promise<string[] | null> {
  const { data, error } = await admin
    .from("profiles")
    .select("email")
    .eq("role", "admin")
    .is("deleted_at", null);
  if (error) {
    console.error(`${LOG} 관리자 조회 실패`, { code: error.code });
    return null;
  }
  return Array.from(
    new Set(
      (data ?? [])
        .map((r) => (typeof r.email === "string" ? r.email.trim().toLowerCase() : ""))
        .filter((e) => e.length > 0),
    ),
  );
}

/** 제작팀(활성 관리자 전원)에게 알림 메일을 대기열에 넣는다. throw 하지 않는다. */
export async function notifyProductionTeam(input: PrintJobAlertInput): Promise<{ recipients: number; queued: number }> {
  try {
    const { createAdminSupabase } = await import("@/lib/db/admin");
    const emails = await productionTeamEmails(createAdminSupabase());
    if (emails === null) return { recipients: 0, queued: 0 };
    if (emails.length === 0) {
      console.warn(`${LOG} 알림 받을 관리자 이메일이 없어요`);
      return { recipients: 0, queued: 0 };
    }
    const results = await Promise.all(
      emails.map((email) =>
        enqueueEmail({
          template: "admin.print_job",
          to: { email },
          context: { kind: "admin_print_job", ...input },
          relatedType: "print_job",
          relatedId: input.printJobId,
        }),
      ),
    );
    return { recipients: emails.length, queued: results.filter((r) => r.ok).length };
  } catch (err) {
    console.error(`${LOG} 알림 실패`, err);
    return { recipients: 0, queued: 0 };
  }
}

/** 응답을 보낸 뒤 알림 — 요청 범위 밖(테스트 등)에서는 바로 보낸다. */
function schedulePrintJobAlert(input: PrintJobAlertInput): void {
  try {
    after(async () => {
      await notifyProductionTeam(input);
    });
  } catch {
    void notifyProductionTeam(input);
  }
}
