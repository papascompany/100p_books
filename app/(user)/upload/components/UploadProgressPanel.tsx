import { AlertTriangle, CheckCircle2 } from "lucide-react";

import { MAX_PHOTOS_PER_PROJECT } from "@/lib/image/constants";
import { cn } from "@/lib/utils";

/** 업로드 중 화면 이탈 안내 — 진행 패널 상시 문구와 이탈 확인창이 같은 뜻을 말한다. */
export const UPLOAD_STAY_NOTICE =
  "다른 화면으로 이동해도 업로드는 계속돼요. 다만 끝날 때까지 이 탭을 닫거나 새로고침하지 마세요. 휴대폰에서 다른 앱으로 전환하면 멈출 수 있어요.";

export interface UploadProgressCounts {
  done: number;
  working: number;
  error: number;
}

interface Props {
  total: number;
  counts: UploadProgressCounts;
  /** 0..1 — 실패·취소를 뺀 항목 기준 전체 진행률. */
  overall: number;
  /** 큐가 돌고 있거나 처리 중인 항목이 있다. */
  uploading: boolean;
}

/**
 * 업로드 진행 패널 (2026-12-17 오너 요청) — 몇 장 중 몇 장을 올렸는지, 몇 %인지, 그리고 업로드 중에는
 * 탭을 닫거나 새로고침하면 중단된다는 안내를 상시 보여 준다(P13 이후 화면 이동은 업로드를 끊지 않는다).
 * sticky top-16: sticky 헤더(h-14, z-40) 아래에 겹치지 않게 (UP-7).
 */
export default function UploadProgressPanel({ total, counts, overall, uploading }: Props) {
  const pct = Math.max(0, Math.min(100, Math.round(overall * 100)));
  const finished = !uploading && counts.working === 0;

  return (
    <div
      className={cn(
        "sticky top-16 z-10 rounded-xl border bg-card/95 p-3 shadow-soft backdrop-blur-sm sm:p-4",
        uploading && "border-coral-300",
      )}
      role="region"
      aria-label="업로드 진행 상황"
    >
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-semibold sm:text-base">
          {uploading ? (
            <>
              사진 올리는 중 · <span className="tabular-nums">{counts.done}</span>
              <span className="text-muted-foreground">/{total}장</span>
            </>
          ) : finished && counts.error === 0 ? (
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-4 text-emerald-600" aria-hidden />
              사진 {counts.done}장을 모두 올렸어요
            </span>
          ) : (
            <>
              올린 사진 <span className="tabular-nums">{counts.done}</span>
              <span className="text-muted-foreground">/{total}장</span>
            </>
          )}
        </p>
        <p className="text-lg font-bold tabular-nums text-coral-700 dark:text-coral-300 sm:text-xl" aria-hidden>
          {pct}%
        </p>
      </div>

      <div
        className="mt-2 h-3 w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label="전체 업로드 진행률"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={`${total}장 중 ${counts.done}장 완료, ${pct}%`}
      >
        <div
          className={cn(
            "h-full rounded-full bg-linear-to-r/srgb from-coral-500 via-coral-400 to-coral-300 transition-[width] duration-300",
            uploading && "animate-pulse",
          )}
          style={{ width: `${pct}%` }}
        />
      </div>

      <p className="mt-2 text-xs text-muted-foreground tabular-nums sm:text-sm">
        완료 {counts.done} · 남은 사진 {counts.working} · 실패 {counts.error}
        <span className="ml-2">
          (최대 {MAX_PHOTOS_PER_PROJECT}장)
        </span>
      </p>

      {uploading ? (
        <p className="mt-2 flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>{UPLOAD_STAY_NOTICE}</span>
        </p>
      ) : null}
    </div>
  );
}

/** 탭 제목에 진행률을 붙인다 — 다른 탭에 있어도 진행 상황이 보이게. */
export function uploadDocumentTitle(baseTitle: string, pct: number, uploading: boolean): string {
  return uploading ? `(${pct}%) 사진 올리는 중 · ${baseTitle}` : baseTitle;
}
