"use client";

import { CheckCircle2, Loader2, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { countWorking, getUploadQueue, useUploadStore } from "@/lib/image/upload-queue";
import { cn } from "@/lib/utils";

/** 새로고침·탭 닫기 경고 문구(브라우저가 기본 문구로 바꿔 보여 줄 수 있다). */
export const UPLOAD_UNLOAD_MESSAGE =
  "사진 업로드가 진행 중이에요. 이 탭을 닫거나 새로고침하면 남은 사진 업로드가 중단돼요.";

export interface UploadActivitySummary {
  total: number;
  done: number;
  failed: number;
  working: number;
  pct: number;
  active: boolean;
}

/** 진행 표시용 요약(순수) — 실패·취소는 failed, 끝나지 않은 항목은 working. */
export function summarizeUploads(
  items: ReadonlyArray<{ status: string }>,
  overall: number,
  busy: boolean,
): UploadActivitySummary {
  let done = 0;
  let failed = 0;
  for (const i of items) {
    if (i.status === "done") done++;
    else if (i.status === "error" || i.status === "cancelled") failed++;
  }
  const working = countWorking(items);
  return {
    total: items.length,
    done,
    failed,
    working,
    pct: Math.max(0, Math.min(100, Math.round(overall * 100))),
    active: busy || working > 0,
  };
}

/**
 * 앱 전역 업로드 진행 표시 (UX P13) — 업로드 화면을 떠나도 큐가 계속 돌므로, 다른 화면에서도
 * 진행 상황을 작게 보여 주고 끝나면 결과를 알린다. (사용자) 레이아웃에 한 번만 둔다.
 *
 * 함께 맡는 것(업로드 화면이 언마운트돼도 유지돼야 하는 일):
 *   - 업로드 중 새로고침·탭 닫기 경고(beforeunload)
 *   - 이탈 직전 complete 확정(pagehide → sendBeacon) — 없으면 PUT 만 끝난 사진이 storage 고아가 된다
 */
export default function UploadActivity() {
  const pathname = usePathname();
  const items = useUploadStore((s) => s.items);
  const overall = useUploadStore((s) => s.overall);
  const busy = useUploadStore((s) => s.busy);
  const projectId = useUploadStore((s) => s.projectId);
  const unseenResult = useUploadStore((s) => s.unseenResult);
  const markResultSeen = useUploadStore((s) => s.markResultSeen);

  const summary = summarizeUploads(items, overall, busy);
  const active = summary.active;

  useEffect(() => {
    if (!active) return;
    function onBeforeUnload(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = UPLOAD_UNLOAD_MESSAGE;
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [active]);

  useEffect(() => {
    // pagehide 는 bfcache·탭 종료·iOS Safari 에서 beforeunload 보다 확실히 발화한다.
    function onPageHide() {
      getUploadQueue()?.flushCompleteOnUnload();
    }
    window.addEventListener("pagehide", onPageHide);
    return () => window.removeEventListener("pagehide", onPageHide);
  }, []);

  const onUploadPage = pathname === "/upload";
  if (onUploadPage || !projectId || summary.total === 0 || !(active || unseenResult)) return null;

  const href = `/upload?projectId=${projectId}`;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "fixed left-1/2 z-50 w-[min(22rem,calc(100vw-2rem))] -translate-x-1/2",
        // 모바일은 하단 도구막대·결제바 위로, 데스크톱은 화면 아래 가까이.
        "bottom-[calc(env(safe-area-inset-bottom,0px)+5.5rem)] md:bottom-6",
        "rounded-2xl border bg-card/95 p-3 shadow-lg backdrop-blur-sm",
        active ? "border-coral-300" : summary.failed > 0 ? "border-amber-300" : "border-emerald-300",
      )}
    >
      <div className="flex items-center gap-2">
        {active ? (
          <Loader2 className="size-4 shrink-0 animate-spin text-coral-600" aria-hidden />
        ) : (
          <CheckCircle2
            className={cn("size-4 shrink-0", summary.failed > 0 ? "text-amber-600" : "text-emerald-600")}
            aria-hidden
          />
        )}
        <p className="min-w-0 flex-1 text-sm font-medium">
          {active ? (
            <>
              사진 올리는 중 <span className="tabular-nums">{summary.done}/{summary.total}</span>
              <span className="ml-1 tabular-nums text-muted-foreground">· {summary.pct}%</span>
            </>
          ) : summary.failed > 0 ? (
            <>
              사진 {summary.done}장을 올렸고 {summary.failed}장은 실패했어요
            </>
          ) : (
            <>사진 {summary.done}장을 모두 올렸어요</>
          )}
        </p>
        <Link
          href={href}
          className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-coral-700 hover:bg-coral-50 dark:text-coral-300 dark:hover:bg-coral-950/30"
        >
          {active ? "보기" : summary.failed > 0 ? "재시도하기" : "확인"}
        </Link>
        {!active ? (
          <button
            type="button"
            onClick={markResultSeen}
            className="shrink-0 rounded-md p-1 text-muted-foreground hover:text-foreground"
            aria-label="업로드 알림 닫기"
          >
            <X className="size-4" aria-hidden />
          </button>
        ) : null}
      </div>
      {active ? (
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
          <div
            className="h-full rounded-full bg-linear-to-r/srgb from-coral-500 to-coral-300 transition-[width] duration-300"
            style={{ width: `${summary.pct}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}
