/**
 * 로그인이 필요한 사용자 페이지 — `proxy.ts` 가 세션 쿠키가 없을 때 렌더 전에 /login 으로 보낸다.
 *
 * 각 페이지도 `requireUser()` 실패 시 `redirect("/login?next=…")` 를 하지만, 이 페이지들은 모두
 * `loading.tsx` 가 있어 응답이 200 으로 스트리밍된 뒤에야 리다이렉트가 스트림 안에서 일어난다.
 * 그동안 로딩 골격만 보여 로그아웃 상태 `/projects` 가 빈 화면처럼 보였다(STATUS §0-38 백로그 ⑥).
 * 페이지 쪽 검사는 그대로 둔다(만료 세션 쿠키 등 proxy 가 못 거르는 경우의 최종 방어).
 */
const PROTECTED_PREFIXES = [
  "/projects",
  "/mypage",
  "/attendance",
  "/upload",
  "/editor",
  "/cover",
  "/order",
] as const;

export function isLoginRequiredPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}

/**
 * `/login?next=<원래 경로+쿼리>` — 각 페이지의 리다이렉트와 같은 형식(`next=/mypage/points`).
 * 쿼리 문자(`?`·`&`·`=`)는 인코딩하고 경로 구분자 `/` 는 그대로 둔다.
 */
export function loginRedirectTarget(pathname: string, search: string): string {
  const next = encodeURIComponent(`${pathname}${search}`).replace(/%2F/gi, "/");
  return `/login?next=${next}`;
}
