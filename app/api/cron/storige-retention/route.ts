import "server-only";

import { fail, failFromError, ok } from "@/app/api/_lib/response";
import { createAdminSupabase } from "@/lib/db/admin";
import type { Order } from "@/lib/db/types";
import { STORIGE_RETENTION_DAYS_DEFAULT } from "@/lib/pdf/constants";
import { verifyCronRequest } from "@/lib/security/cron-auth";
import { deleteFile, STORIGE_ENABLED } from "@/lib/storige/client";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * GET /api/cron/storige-retention
 *
 * PDF 보존정책 — 배송 완료(delivered) + N일 경과 주문의 Storige PDF 를 삭제하고
 * orders.storige_*_file_id 를 NULL 처리한다.
 *
 * 근거: PDF 의 단일 진실원본은 PageDoc(DB). PDF 는 재생성 가능한 파생물이므로
 *       장기 보관 대상이 아니다. 활성 주문분만 Storige 에 남긴다.
 *       (재인쇄/CS 는 PageDoc 에서 온디맨드 재생성 → rebuild-pdf.)
 *
 * 인증: `Authorization: Bearer <CRON_SECRET>` 만 인정 (lib/security/cron-auth.ts).
 * Storige 미설정 시 fail-open (skipped) — 삭제하지 않는다.
 *
 * 안전장치:
 *   - delivered_at 기준 (updated_at 아님) — 이후 상태 변경이 시계를 리셋하지 않게.
 *   - Storige delete 가 일시 오류(5xx/네트워크)면 DB 를 비우지 않고 다음 run 에서 재시도.
 *   - delete 성공/이미없음(404) 일 때만 DB 컬럼 NULL 처리.
 *   - 삭제 API 미지원(405·501) 은 failedFiles 로 집계하고 DB 참조를 그대로 둔다
 *     (참조를 지우면 R2 파일이 영구 고아가 되므로 — 운영자 협의 대상).
 *   - 403 FILE_SITE_UNASSIGNED(소유 사이트 기록 없는 옛 파일, 2026-12-25 Storige 변경)는 재시도해도
 *     같은 결과라 failedFiles·unassignedFiles 로 집계하고, fileId 를 감사 로그(`storige.delete_unassigned`)에
 *     남긴 뒤 DB 참조를 비운다 — 남겨 두면 같은 행이 delivered_at 순 배치 앞자리를 계속 차지해
 *     뒤 주문의 정리가 막힌다. 감사 로그의 fileId 목록을 Storige 에 보내 처리한다.
 */
export async function GET(req: Request) {
  try {
    // 파괴적(삭제) 엔드포인트 — 배포 환경에서는 Bearer CRON_SECRET 만 인정한다.
    // 인증 규칙은 lib/security/cron-auth.ts 한 곳에서 관리한다 (SEC-14).
    const cronAuth = verifyCronRequest(req);
    if (!cronAuth.ok) {
      return fail(cronAuth.code, cronAuth.message, cronAuth.status);
    }

    if (!STORIGE_ENABLED) {
      return ok({ skipped: true, reason: "STORIGE not configured" });
    }

    const start = Date.now();
    const days = parsePositiveInt(
      process.env.STORIGE_RETENTION_DAYS,
      STORIGE_RETENTION_DAYS_DEFAULT,
    );
    const batch = parsePositiveInt(process.env.STORIGE_RETENTION_BATCH, 80);
    const cutoffIso = new Date(Date.now() - days * 86_400_000).toISOString();

    const admin = createAdminSupabase();
    const { data: rows, error } = await admin
      .from("orders")
      .select("id, storige_cover_file_id, storige_interior_file_id")
      .eq("status", "delivered")
      .lt("delivered_at", cutoffIso)
      .or(
        "storige_cover_file_id.not.is.null,storige_interior_file_id.not.is.null",
      )
      .order("delivered_at", { ascending: true })
      .limit(batch);
    if (error) return fail("QUERY_FAILED", error.message, 500);

    const orders = rows ?? [];
    let scanned = 0;
    let cleared = 0;
    let deletedFiles = 0;
    let failedFiles = 0;
    let unassignedFiles = 0;

    // 소유 사이트 미기록 파일: 감사 로그에 남긴 뒤에만 참조를 비운다(기록 실패 시 참조 유지 → 다음 run 재시도).
    const recordUnassigned = async (orderId: string, kind: "cover" | "interior", fileId: string) => {
      const { error: logErr } = await (
        admin as unknown as {
          from: (t: "audit_logs") => {
            insert: (v: Record<string, unknown>) => Promise<{ error: { message: string } | null }>;
          };
        }
      )
        .from("audit_logs")
        .insert({
          actor_id: null,
          actor_email: "system:cron/storige-retention",
          action: "storige.delete_unassigned",
          target_type: "order",
          target_id: orderId,
          details: { kind, fileId, storigeCode: "FILE_SITE_UNASSIGNED" },
        });
      if (logErr) {
        console.warn(`[cron/storige-retention] 감사 로그 기록 실패 ${orderId} ${kind}: ${logErr.message}`);
        return false;
      }
      console.warn(`[cron/storige-retention] FILE_SITE_UNASSIGNED order=${orderId} ${kind} fileId=${fileId}`);
      return true;
    };

    for (const o of orders) {
      scanned += 1;
      const patch: Partial<Order> = {};
      let clearedCover = false;
      let clearedInterior = false;

      if (o.storige_cover_file_id) {
        const r = await deleteFile(o.storige_cover_file_id);
        // 실제 삭제(2xx) 또는 이미 없음(404) 일 때만 DB 참조를 비운다.
        // 미지원(405/501, supported=false)·일시오류는 DB 를 그대로 둬서
        // 유일한 참조(fileId)를 잃고 R2 파일이 영구 고아가 되는 것을 막는다.
        if (r.ok) {
          patch.storige_cover_file_id = null;
          clearedCover = true;
          deletedFiles += 1;
        } else {
          failedFiles += 1;
          if (r.siteUnassigned) {
            unassignedFiles += 1;
            if (await recordUnassigned(o.id, "cover", o.storige_cover_file_id)) {
              patch.storige_cover_file_id = null;
              clearedCover = true;
            }
          }
        }
      } else {
        clearedCover = true; // 이미 없음
      }

      if (o.storige_interior_file_id) {
        const r = await deleteFile(o.storige_interior_file_id);
        if (r.ok) {
          patch.storige_interior_file_id = null;
          clearedInterior = true;
          deletedFiles += 1;
        } else {
          failedFiles += 1;
          if (r.siteUnassigned) {
            unassignedFiles += 1;
            if (await recordUnassigned(o.id, "interior", o.storige_interior_file_id)) {
              patch.storige_interior_file_id = null;
              clearedInterior = true;
            }
          }
        }
      } else {
        clearedInterior = true;
      }

      // 양쪽 모두 정리되면 검증 캐시도 비운다.
      if (clearedCover && clearedInterior) patch.storige_validation = null;

      if (Object.keys(patch).length > 0) {
        await admin.from("orders").update(patch).eq("id", o.id);
        cleared += 1;
      }
    }

    return ok({
      skipped: false,
      retentionDays: days,
      scanned,
      cleared,
      deletedFiles,
      failedFiles,
      unassignedFiles,
      durationMs: Date.now() - start,
    });
  } catch (err) {
    return failFromError(err);
  }
}

function parsePositiveInt(v: string | undefined, fallback: number): number {
  const n = v ? Number.parseInt(v, 10) : NaN;
  return Number.isFinite(n) && n > 0 ? n : fallback;
}
