/**
 * 포토북 제목 — DB 기본값 "Untitled" 를 화면·인쇄에서 다루는 규칙 (편집기 백로그 ④).
 *
 * DB 값은 그대로 둔다(`/upload` 빈 draft 재사용이 `title = 'Untitled'` 로 찾는다).
 * 화면에서는 입력칸을 비우고 한글 안내를 보여 주며, 기본 표지에는 제목을 글자로 넣지 않는다
 * (안내 문구는 인쇄되지 않으므로 "Untitled" 가 표지에 인쇄되지 않는다).
 */
export const DEFAULT_PROJECT_TITLE = "Untitled";

/** 제목 입력칸 안내 문구. */
export const PROJECT_TITLE_PLACEHOLDER = "포토북 제목을 입력하세요";

/** 제목이 비었거나 DB 기본값인가. */
export function isDefaultProjectTitle(title: string | null | undefined): boolean {
  const t = title?.trim();
  return !t || t === DEFAULT_PROJECT_TITLE;
}

/** 입력칸·표지 글자에 넣을 값 — 기본 제목이면 빈 문자열. */
export function editableProjectTitle(title: string | null | undefined): string {
  return isDefaultProjectTitle(title) ? "" : (title ?? "").trim();
}

/** 목록·카드처럼 글자로 보여 줄 때 — 기본 제목이면 "제목 없는 포토북". */
export function displayProjectTitle(title: string | null | undefined): string {
  return isDefaultProjectTitle(title) ? "제목 없는 포토북" : (title ?? "").trim();
}
