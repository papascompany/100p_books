"use client";

import * as React from "react";

import { adminFetch, adminQuery } from "./admin-fetch";

/**
 * 관리자 목록 화면 공용 훅 (UX P11).
 *
 * 6개 목록 화면이 복붙하던 조회 패턴을 한 곳에 모은다:
 *   - 조건(params)이 바뀌면 이전 요청을 abort 하고 다시 조회 — 늦게 온 이전 응답이 최신 결과를 덮지 않는다.
 *   - 로딩 표시는 '렌더 중 상태 조정'으로 켠다(react-hooks/set-state-in-effect 회피 — effect 안 동기 setState 없음).
 *   - state 반영은 promise 콜백에서만.
 *   - 실패하면 목록을 비우고 서버 메시지(없으면 fallback)를 error 로.
 *   - refresh() — 핸들러(상태 변경 후 재조회)용. 로딩 표시를 켜고 같은 조건으로 다시 부른다.
 *
 * 응답 data 는 `{ items, total, ...extra }` 모양이어야 한다(extra 는 data 로 그대로 노출).
 */

export interface AdminListData<T> {
  items: T[];
  total: number;
}

export interface AdminListState<T, D extends AdminListData<T>> {
  items: T[];
  total: number;
  /** 마지막 성공 응답 전체(extra 필드 포함). 실패·첫 로딩 전엔 null. */
  data: D | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useAdminList<T, D extends AdminListData<T> = AdminListData<T>>(
  path: string,
  params: Record<string, string | number | boolean | null | undefined>,
  errorLabel: string,
): AdminListState<T, D> {
  const url = `${path}${adminQuery(params)}`;
  const [data, setData] = React.useState<D | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const run = React.useCallback(
    (signal?: AbortSignal) =>
      adminFetch<D>(url, { signal }, `${errorLabel} 조회 실패`).then((r) => {
        if (signal?.aborted) return;
        if (r.ok) {
          setError(null);
          setData(r.data);
        } else {
          setData(null);
          setError(r.status === 0 ? `네트워크 오류로 ${errorLabel}을(를) 불러오지 못했습니다.` : r.message);
        }
        setLoading(false);
      }),
    [url, errorLabel],
  );

  // 조건이 바뀌면 렌더 중에 로딩 표시를 켠다(첫 렌더 포함).
  const [requestedUrl, setRequestedUrl] = React.useState<string | null>(null);
  if (requestedUrl !== url) {
    setRequestedUrl(url);
    setLoading(true);
  }

  React.useEffect(() => {
    const ac = new AbortController();
    void run(ac.signal);
    return () => ac.abort();
  }, [run]);

  const refresh = React.useCallback(() => {
    setLoading(true);
    return run();
  }, [run]);

  return {
    items: data?.items ?? [],
    total: data?.total ?? 0,
    data,
    loading,
    error,
    refresh,
  };
}
