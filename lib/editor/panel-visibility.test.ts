import { afterEach, describe, expect, it, vi } from "vitest";

import { SELECTION_PANEL_MEDIA_QUERY, isSelectionPanelVisible } from "./panel-visibility";

describe("isSelectionPanelVisible (편집기 백로그 ③)", () => {
  const original = window.matchMedia;
  afterEach(() => {
    window.matchMedia = original;
  });

  it("lg(1024px) 이상이면 true — 텍스트 도구가 하단 시트를 열지 않는다", () => {
    const mm = vi.fn((q: string) => ({ matches: q === SELECTION_PANEL_MEDIA_QUERY }) as MediaQueryList);
    window.matchMedia = mm;
    expect(isSelectionPanelVisible()).toBe(true);
    expect(mm).toHaveBeenCalledWith("(min-width: 1024px)");
  });

  it("lg 미만이면 false — 패널이 숨으므로 시트를 연다", () => {
    window.matchMedia = vi.fn(() => ({ matches: false }) as MediaQueryList);
    expect(isSelectionPanelVisible()).toBe(false);
  });

  it("matchMedia 가 없으면 false(기존 동작)", () => {
    // @ts-expect-error — 테스트용으로 제거
    window.matchMedia = undefined;
    expect(isSelectionPanelVisible()).toBe(false);
  });

  it("PageEditor·CoverEditor 의 우측 패널 클래스와 같은 기준이다", async () => {
    const { readFileSync } = await import("node:fs");
    for (const f of [
      "app/(user)/editor/[projectId]/pages/[pageId]/PageEditor.tsx",
      "app/(user)/cover/[projectId]/CoverEditor.tsx",
    ]) {
      const src = readFileSync(f, "utf8");
      expect(src, f).toContain('className="hidden lg:block lg:w-72 lg:shrink-0"');
      expect(src, f).toContain("isSelectionPanelVisible()");
    }
  });
});
