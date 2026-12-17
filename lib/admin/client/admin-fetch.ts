/**
 * 관리자 화면 공용 fetch (UX P11) — `{ ok, data } | { ok:false, error }` 응답 규약을 한 곳에서 푼다.
 *
 * 화면마다 `r.json().catch(() => null)` + `j?.error?.message ?? "알 수 없는 오류"` 를 반복하던 것을 대신한다.
 * 실패는 throw 하지 않고 결과로 돌려준다(호출부가 toast 로 보여 주기 쉽게).
 */

export type AdminResult<T> =
  | { ok: true; data: T; status: number }
  | { ok: false; message: string; code: string | null; details: unknown; status: number; aborted: boolean };

interface Envelope {
  ok?: unknown;
  data?: unknown;
  error?: { code?: unknown; message?: unknown; details?: unknown } | null;
}

export interface AdminFetchInit extends Omit<RequestInit, "body"> {
  /** 객체면 JSON 으로 보낸다(content-type 자동). */
  json?: unknown;
  body?: RequestInit["body"];
}

export async function adminFetch<T>(
  url: string,
  init: AdminFetchInit = {},
  fallbackMessage = "요청을 처리하지 못했습니다.",
): Promise<AdminResult<T>> {
  const { json, headers, ...rest } = init;
  const reqInit: RequestInit = { cache: "no-store", ...rest };
  if (json !== undefined) {
    reqInit.body = JSON.stringify(json);
    reqInit.headers = { "content-type": "application/json", ...(headers as Record<string, string> | undefined) };
  } else if (headers) {
    reqInit.headers = headers;
  }

  let res: Response;
  try {
    res = await fetch(url, reqInit);
  } catch (e) {
    const aborted = e instanceof DOMException && e.name === "AbortError";
    return { ok: false, message: "네트워크 오류로 요청하지 못했습니다.", code: null, details: null, status: 0, aborted };
  }

  const body = (await res.json().catch(() => null)) as Envelope | null;
  if (res.ok && body && body.ok === true) {
    return { ok: true, data: body.data as T, status: res.status };
  }
  const message = typeof body?.error?.message === "string" && body.error.message ? body.error.message : fallbackMessage;
  const code = typeof body?.error?.code === "string" ? body.error.code : null;
  return { ok: false, message, code, details: body?.error?.details ?? null, status: res.status, aborted: false };
}

/** 쿼리 문자열 — 빈 값(undefined·null·"")은 빼고, 키 순서는 넣은 순서 그대로. */
export function adminQuery(params: Record<string, string | number | boolean | null | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}
