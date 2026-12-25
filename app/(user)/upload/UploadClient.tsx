"use client";

import { ArrowRight, CheckSquare, Square, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

import Dropzone from "./components/Dropzone";
import FileGridItem from "./components/FileGridItem";
import UploadProgressPanel, { UPLOAD_STAY_NOTICE, uploadDocumentTitle } from "./components/UploadProgressPanel";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import type { BookSize } from "@/lib/db/types";
import { editorEntryHref } from "@/lib/editor/autogen";
import { MAX_PHOTOS_PER_PROJECT } from "@/lib/image/constants";
import {
  countWorking,
  decideUploadSession,
  getUploadQueue,
  UploadQueue,
  useUploadStore,
  type ServerPhotoSeed,
} from "@/lib/image/upload-queue";
import { cn } from "@/lib/utils";
import { userMessageFromJson } from "@/lib/errors/user-message";

interface UploadClientProps {
  projectId: string;
  initialTitle: string;
  initialBookSizeId: string;
  bookSizes: BookSize[];
  /** 이 프로젝트에 이미 업로드된 active 사진 (재진입/새로고침 복원용, UP-2). */
  serverPhotos: ServerPhotoSeed[];
  /**
   * 결제 후 편집 잠금 안내(서버 페이지 판정). 값이 있으면 배너로 알리고 사진 추가·삭제·책 사이즈 변경을 막는다.
   * 서버도 409 PROJECT_LOCKED 로 막으므로 이것은 안내다.
   */
  lockMessage: string | null;
}

export default function UploadClient({
  projectId,
  initialBookSizeId,
  bookSizes,
  serverPhotos,
  lockMessage,
}: UploadClientProps) {
  const items = useUploadStore((s) => s.items);
  const overall = useUploadStore((s) => s.overall);
  const started = useUploadStore((s) => s.started);
  const busy = useUploadStore((s) => s.busy);
  const selectedIds = useUploadStore((s) => s.selectedIds);
  const addFiles = useUploadStore((s) => s.addFiles);
  const removeItem = useUploadStore((s) => s.remove);
  const removeMany = useUploadStore((s) => s.removeMany);
  const retryItem = useUploadStore((s) => s.retry);
  const cancelAll = useUploadStore((s) => s.cancelAll);
  const resetStore = useUploadStore((s) => s.reset);
  const seedServerPhotos = useUploadStore((s) => s.seedServerPhotos);
  const toggleSelected = useUploadStore((s) => s.toggleSelected);
  const selectAll = useUploadStore((s) => s.selectAll);
  const clearSelection = useUploadStore((s) => s.clearSelection);
  const sessionProjectId = useUploadStore((s) => s.projectId);
  const markResultSeen = useUploadStore((s) => s.markResultSeen);

  const { toast } = useToast();
  const [selectionMode, setSelectionMode] = useState(false);
  const [bookSizeId, setBookSizeId] = useState(initialBookSizeId);
  const [bookSizeSaving, setBookSizeSaving] = useState(false);
  const [bookSizeError, setBookSizeError] = useState<string | null>(null);
  const [topLevelError, setTopLevelError] = useState<string | null>(null);

  // 업로드 세션 (P13) — 큐는 화면을 떠나도 계속 돈다(언마운트에서 destroy 하지 않는다).
  //   reuse   : 같은 프로젝트를 올리는 중 → 진행 상태 그대로 이어서 보여 준다(서버 사진만 합류).
  //   blocked : 다른 프로젝트를 올리는 중 → 그 업로드를 끊지 않고 안내만. 끝나면 fresh 로 넘어간다.
  //   fresh   : store 리셋(UP-3) → 새 큐 → 서버에 이미 올라간 사진을 done 항목으로 복원(UP-2).
  const blocked =
    decideUploadSession(
      { projectId: sessionProjectId, active: busy || countWorking(items) > 0 },
      projectId,
    ) === "blocked";

  useEffect(() => {
    if (blocked) return;
    const state = useUploadStore.getState();
    const decision = decideUploadSession(
      { projectId: state.projectId, active: state.busy || countWorking(state.items) > 0 },
      projectId,
    );
    if (decision === "fresh") {
      getUploadQueue()?.destroy();
      resetStore();
      new UploadQueue({ projectId });
    }
    if (serverPhotos.length > 0) {
      seedServerPhotos(serverPhotos);
    }
    // serverPhotos 는 서버 렌더 시점 스냅샷 — projectId(·차단 해제) 단위로만 재실행.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, blocked]);

  const counts = useMemo(() => {
    let done = 0,
      error = 0,
      invalid = 0,
      working = 0;
    for (const i of items) {
      if (i.status === "done") done++;
      else if (i.status === "error" || i.status === "cancelled") {
        error++;
        // 형식·용량 검증 실패 — 재시도 대상이 아니다(제거만 가능).
        if (i.status === "error" && i.errorKind === "invalid") invalid++;
      } else working++;
    }
    return { done, error, invalid, retryable: error - invalid, working };
  }, [items]);

  const locked = lockMessage !== null;
  const remainingSlots = MAX_PHOTOS_PER_PROJECT - items.length;
  const allDone = items.length > 0 && counts.done === items.length;

  // 업로드 진행 중 이탈 (UP-6 → P13) — 화면 안 이동은 이제 막지 않는다(큐가 계속 돈다).
  // 새로고침·탭 닫기 경고(beforeunload)와 이탈 직전 complete 확정(pagehide)은 앱 전역 UploadActivity 가 맡는다.
  const uploading = busy || counts.working > 0;

  // 이 화면에서 끝난 걸 봤으면 다른 화면의 "완료" 알림은 띄우지 않는다.
  useEffect(() => {
    if (!uploading && !blocked) markResultSeen();
  }, [uploading, blocked, markResultSeen]);

  // 탭 제목에 진행률 — 다른 탭에 있어도 진행 상황이 보이게(2026-12-17 오너 요청).
  const overallPct = Math.round(overall * 100);
  const baseTitleRef = useRef<string | null>(null);
  useEffect(() => {
    if (baseTitleRef.current === null) baseTitleRef.current = document.title;
    const base = baseTitleRef.current;
    document.title = uploadDocumentTitle(base, overallPct, uploading);
  }, [overallPct, uploading]);
  useEffect(
    () => () => {
      if (baseTitleRef.current !== null) document.title = baseTitleRef.current;
    },
    [],
  );

  // 다른 앱·탭에 다녀오는 동안 업로드가 멈춰 실패한 사진이 생겼으면 돌아왔을 때 알려 준다.
  // 모바일 브라우저는 백그라운드에서 네트워크를 끊거나 스크립트를 멈출 수 있다.
  const hiddenWhileUploadingRef = useRef(false);
  const uploadingRef = useRef(uploading);
  const retryableRef = useRef(counts.retryable);
  useEffect(() => {
    uploadingRef.current = uploading;
    retryableRef.current = counts.retryable;
  }, [uploading, counts.retryable]);
  useEffect(() => {
    function onVisibility() {
      if (document.visibilityState === "hidden") {
        hiddenWhileUploadingRef.current = uploadingRef.current;
        return;
      }
      if (!hiddenWhileUploadingRef.current) return;
      hiddenWhileUploadingRef.current = false;
      // 실패 반영(onerror)이 visible 직후에 올 수 있어 잠깐 기다렸다가 본다.
      window.setTimeout(() => {
        if (retryableRef.current > 0) {
          toast({
            title: "다른 화면에 있는 동안 일부 업로드가 멈췄어요.",
            description: "'실패한 항목만 재시도'를 눌러 이어서 올려 주세요. 끝날 때까지 이 탭을 열어 두세요.",
            variant: "warning",
          });
        } else if (uploadingRef.current) {
          toast({ description: UPLOAD_STAY_NOTICE, variant: "warning" });
        }
      }, 1500);
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [toast]);

  // 스크린리더용 요약 — 진행률·그리드 변화마다 읽지 않고, 한 묶음이 끝났을 때만 알린다.
  const liveSummary =
    started && items.length > 0 && counts.working === 0 && !busy
      ? counts.error > 0
        ? `업로드가 끝났어요. 완료 ${counts.done}장, 실패 ${counts.error}장이에요.`
        : `사진 ${counts.done}장을 모두 올렸어요.`
      : "";

  function handleAddFiles(files: File[]) {
    if (locked) return;
    setTopLevelError(null);
    if (files.length > remainingSlots) {
      setTopLevelError(
        `최대 ${MAX_PHOTOS_PER_PROJECT}장까지 가능해요. ${files.length - remainingSlots}장이 제외됐어요.`,
      );
      files = files.slice(0, remainingSlots);
    }
    if (files.length === 0) return;
    addFiles(files);
  }

  function handleRetryAllFailed() {
    items
      .filter(
        (i) =>
          (i.status === "error" && i.errorKind !== "invalid") ||
          i.status === "cancelled",
      )
      .forEach((i) => retryItem(i.id));
  }

  /**
   * 개별 X 제거 — 서버에 반영된(done) 사진은 클라 큐에서만 지우면
   * 에디터 DB 조회에 다시 나타나므로 휴지통 이동을 함께 수행한다 (UP-4).
   */
  async function handleRemoveItem(id: string) {
    const target = items.find((i) => i.id === id);
    if (!target) return;
    if (locked && target.status === "done") {
      toast({ description: lockMessage, variant: "warning" });
      return;
    }
    if (target.status === "done" && target.photoId) {
      try {
        const res = await fetch("/api/photos/trash", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ photoIds: [target.photoId] }),
        });
        const json = (await res.json()) as {
          ok: boolean;
          error?: { message?: string };
        };
        if (!res.ok || !json.ok) {
          throw new Error(userMessageFromJson(json, "휴지통으로 옮기지 못했어요. 잠시 후 다시 시도해 주세요."));
        }
        toast({
          title: "휴지통으로 옮겼어요.",
          description: "사진은 휴지통에서 복원할 수 있어요.",
          variant: "success",
        });
      } catch (e) {
        toast({
          title: "삭제 실패",
          description: e instanceof Error ? e.message : "알 수 없는 오류",
          variant: "destructive",
        });
        return;
      }
    }
    removeItem(id);
  }

  async function handleDeleteSelected() {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    if (locked) {
      toast({ description: lockMessage, variant: "warning" });
      return;
    }

    // 업로드 완료(=서버에 photoId 가 있는) 항목은 soft delete API 호출.
    const completedWithIds = items.filter(
      (i) => ids.includes(i.id) && i.status === "done" && i.photoId,
    );
    const photoIds = completedWithIds
      .map((i) => i.photoId!)
      .filter(Boolean);

    if (photoIds.length > 0) {
      try {
        const res = await fetch("/api/photos/trash", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ photoIds }),
        });
        const json = (await res.json()) as {
          ok: boolean;
          error?: { message?: string };
        };
        if (!res.ok || !json.ok) {
          throw new Error(userMessageFromJson(json, "휴지통으로 옮기지 못했어요. 잠시 후 다시 시도해 주세요."));
        }
      } catch (e) {
        toast({
          title: "삭제 실패",
          description: e instanceof Error ? e.message : "알 수 없는 오류",
          variant: "destructive",
        });
        return;
      }
    }

    // 큐에서 제거
    removeMany(ids);
    setSelectionMode(false);
    toast({
      title: "삭제됨",
      description: `${ids.length}장이 제거됐어요.`,
      variant: "success",
    });
  }

  async function handleBookSizeChange(nextId: string) {
    if (locked || nextId === bookSizeId) return;
    setBookSizeId(nextId);
    setBookSizeSaving(true);
    setBookSizeError(null);
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ bookSizeId: nextId }),
      });
      const json = (await res.json()) as { ok: boolean; error?: { message?: string } };
      if (!res.ok || !json.ok) {
        throw new Error(userMessageFromJson(json, "변경하지 못했어요. 잠시 후 다시 시도해 주세요."));
      }
    } catch (e) {
      setBookSizeError(e instanceof Error ? e.message : "변경 실패");
      setBookSizeId(initialBookSizeId);
    } finally {
      setBookSizeSaving(false);
    }
  }

  // 다른 포토북 사진을 올리는 중 (P13) — 그 업로드를 끊지 않도록 이 화면은 안내만 한다.
  if (blocked && sessionProjectId) {
    const pct = Math.round(overall * 100);
    return (
      <div
        role="status"
        className="space-y-3 rounded-xl border border-amber-300/60 bg-amber-50 p-5 text-sm text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200"
      >
        <p className="font-semibold">다른 포토북의 사진을 올리는 중이에요 ({pct}%).</p>
        <p>
          그 업로드가 끝나면 이 포토북에 사진을 추가할 수 있어요. 이 화면을 열어 두면 끝나는 대로
          자동으로 바뀌어요.
        </p>
        <Button asChild variant="outline" size="sm">
          <Link href={`/upload?projectId=${sessionProjectId}`}>올리고 있는 포토북 보기</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {locked ? (
        <div
          role="status"
          className="rounded-lg border border-amber-300/60 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <p className="font-medium">사진을 바꿀 수 없는 포토북이에요</p>
          <p className="mt-1">{lockMessage}</p>
        </div>
      ) : null}
      {/* 책 사이즈 선택 */}
      <section aria-labelledby="book-size-heading">
        <h2 id="book-size-heading" className="mb-3 text-sm font-medium text-muted-foreground">
          책 사이즈
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {bookSizes.map((b) => {
            const selected = b.id === bookSizeId;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => handleBookSizeChange(b.id)}
                aria-pressed={selected}
                disabled={bookSizeSaving || locked}
                className={cn(
                  "rounded-xl border p-4 text-left transition-colors",
                  "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  selected
                    ? "border-coral-400 bg-coral-50/60 ring-1 ring-coral-300"
                    : "border-input bg-background hover:border-coral-200 hover:bg-coral-50/30",
                )}
              >
                <p className="font-display text-lg font-semibold tracking-tight">{b.name}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {b.width_mm} × {b.height_mm} mm
                </p>
              </button>
            );
          })}
        </div>
        {bookSizeError ? (
          <p className="mt-2 text-sm text-destructive" role="alert">
            {bookSizeError}
          </p>
        ) : null}
      </section>

      {/* 진행 패널 — 몇 장 중 몇 장·%·업로드 중 이탈 안내 (UP-7, 2026-12-17) */}
      {started && items.length > 0 ? (
        <UploadProgressPanel
          total={items.length}
          counts={counts}
          overall={overall}
          uploading={uploading}
        />
      ) : null}

      {/* Dropzone */}
      <Dropzone
        onFiles={handleAddFiles}
        disabled={locked || remainingSlots <= 0}
        hint={
          locked
            ? "결제가 완료된 포토북에는 사진을 추가할 수 없어요."
            : remainingSlots <= 0
              ? `최대 ${MAX_PHOTOS_PER_PROJECT}장까지 추가했어요. 일부를 제거하면 더 추가할 수 있어요.`
              : `더 추가 가능: ${remainingSlots}장`
        }
      />

      {topLevelError ? (
        <p className="text-sm text-destructive" role="alert">
          {topLevelError}
        </p>
      ) : null}

      {/* 액션 바 */}
      {items.length > 0 ? (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant={selectionMode ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  if (selectionMode) {
                    setSelectionMode(false);
                    clearSelection();
                  } else {
                    setSelectionMode(true);
                  }
                }}
              >
                {selectionMode ? (
                  <>
                    <CheckSquare className="size-4" aria-hidden /> 선택 모드 끄기
                  </>
                ) : (
                  <>
                    <Square className="size-4" aria-hidden /> 선택 모드
                  </>
                )}
              </Button>

              {selectionMode ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => selectAll()}
                    disabled={items.length === 0}
                  >
                    전체 선택 ({items.length})
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => void handleDeleteSelected()}
                    disabled={selectedIds.size === 0}
                  >
                    <Trash2 className="size-4" aria-hidden /> 선택 삭제 ({selectedIds.size})
                  </Button>
                </>
              ) : (
                <>
                  {/* 라벨을 실제 동작(진행 중 abort + 미완료 항목 제거, done 유지)에 맞춤 (UP-8) */}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => cancelAll()}
                    disabled={!busy && counts.working === 0}
                  >
                    <X className="size-4" aria-hidden /> 업로드 취소
                  </Button>
                  {counts.retryable > 0 ? (
                    <Button type="button" variant="outline" size="sm" onClick={handleRetryAllFailed}>
                      실패한 항목만 재시도 ({counts.retryable})
                    </Button>
                  ) : null}
                </>
              )}
            </div>

            <Button
              asChild={allDone}
              type="button"
              variant="coral"
              size="lg"
              disabled={!allDone}
              aria-disabled={!allDone}
            >
              {allDone ? (
                // ?autogen=1 — 내지 목록이 0페이지면 기본값으로 바로 페이지를 만든다(P6).
                <Link href={editorEntryHref(projectId, { autogen: true })}>
                  다음: 페이지 만들기 <ArrowRight className="size-4" aria-hidden />
                </Link>
              ) : (
                <span>
                  다음: 페이지 만들기 <ArrowRight className="size-4" aria-hidden />
                </span>
              )}
            </Button>
          </div>

          {/* 실패 항목이 '다음' 을 막는 이유 안내 (UP-9) */}
          {counts.error > 0 && counts.working === 0 && !allDone ? (
            <p className="text-xs text-muted-foreground" role="status">
              {counts.retryable > 0
                ? "실패한 사진을 재시도하거나 삭제하면 다음 단계로 진행할 수 있어요."
                : "올릴 수 없는 사진을 제거하면 다음 단계로 진행할 수 있어요."}
            </p>
          ) : null}
        </div>
      ) : null}

      {/* 완료·실패 요약만 알리는 live region — 항상 DOM 에 두어야 내용 변경이 읽힌다. */}
      <p className="sr-only" role="status" aria-live="polite">
        {liveSummary}
      </p>

      {/* 그리드 */}
      {items.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {items.map((item) => (
            <FileGridItem
              key={item.id}
              item={item}
              onRemove={(id) => void handleRemoveItem(id)}
              onRetry={retryItem}
              selectionMode={selectionMode}
              selected={selectedIds.has(item.id)}
              onToggleSelect={toggleSelected}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
