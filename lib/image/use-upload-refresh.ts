"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { countWorking, useUploadStore } from "./upload-queue";

/**
 * 업로드가 끝난 사진을 편집 화면에 반영하기 위한 신호 (P13 후속).
 *
 * 업로드 큐는 앱 전역이라(P13) 사진을 올리는 중에 편집기로 옮겨 올 수 있다. 편집기 화면은 서버에서
 * 진입 시점의 사진으로 그려지므로, 그 뒤에 끝난 사진은 새로고침 전까지 보이지 않았다.
 *
 * - 이 프로젝트의 사진이 새로 `done`(서버 complete 확인 완료 — DB 에 있다) 되면 신호를 올린다.
 * - 한 장마다 서버 재렌더를 돌리지 않도록 `throttleMs` 동안 모아서 한 번 올리고,
 *   큐가 비면(남은 업로드 0) 바로 올린다.
 * - 다른 프로젝트의 업로드·큐 교체(리셋)는 무시하고 기준만 다시 잡는다.
 */
export const UPLOAD_REFRESH_THROTTLE_MS = 3000;

export function useUploadRefreshSignal(
  projectId: string,
  throttleMs: number = UPLOAD_REFRESH_THROTTLE_MS,
): number {
  const [signal, setSignal] = useState(0);

  useEffect(() => {
    const doneOf = (s: ReturnType<typeof useUploadStore.getState>): number =>
      s.projectId === projectId ? s.items.filter((i) => i.status === "done").length : 0;

    let lastDone = doneOf(useUploadStore.getState());
    let timer: ReturnType<typeof setTimeout> | null = null;
    const fire = () => {
      if (timer) clearTimeout(timer);
      timer = null;
      setSignal((n) => n + 1);
    };

    const unsubscribe = useUploadStore.subscribe((s) => {
      const done = doneOf(s);
      if (done < lastDone) {
        // 큐 리셋·다른 프로젝트로 전환·항목 제거 — 기준만 다시 잡는다.
        lastDone = done;
        return;
      }
      if (done === lastDone) return;
      lastDone = done;
      if (countWorking(s.items) === 0) fire();
      else if (!timer) timer = setTimeout(fire, throttleMs);
    });

    return () => {
      unsubscribe();
      if (timer) clearTimeout(timer);
    };
  }, [projectId, throttleMs]);

  return signal;
}

/** 업로드가 끝난 사진이 생기면 서버 컴포넌트를 다시 그린다(router.refresh). */
export function useRefreshOnUpload(projectId: string): void {
  const router = useRouter();
  const signal = useUploadRefreshSignal(projectId);
  useEffect(() => {
    if (signal > 0) router.refresh();
  }, [signal, router]);
}
