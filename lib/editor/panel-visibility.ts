/**
 * 편집기 우측 속성 패널(SelectionPanel)이 보이는 폭 — PageEditor·CoverEditor 의 `hidden lg:block` 과 같은 기준.
 * 이 폭 이상에서는 "텍스트" 도구가 하단 시트를 열지 않는다(같은 패널 이중 표시 방지 — 편집기 백로그 ③).
 */
export const SELECTION_PANEL_MEDIA_QUERY = "(min-width: 1024px)";

/** 클릭 시점에 판정 — SSR·테스트 환경(matchMedia 없음)에서는 false(시트를 여는 기존 동작). */
export function isSelectionPanelVisible(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia(SELECTION_PANEL_MEDIA_QUERY).matches;
}
