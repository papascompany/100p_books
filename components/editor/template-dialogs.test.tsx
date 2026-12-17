import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

import type { BookSize } from "@/lib/db/types";
import { buildDefaultCoverDoc } from "@/lib/layout/cover";
import { COVER_TEMPLATE_META } from "@/lib/layout/cover-templates";
import { COLLAGE_TEMPLATE_META } from "@/lib/layout/templates";

import CollageTemplateDialog from "./CollageTemplateDialog";
import CoverTemplateDialog from "./CoverTemplateDialog";

/**
 * 템플릿 선택 창 미리보기 (편집기 백로그 ②) — 카드가 알약(rounded-full) Button 이라 미리보기가 타원으로 잘리고,
 * 크기 없는 SVG 가 칸 좌상단에 작게 그려졌다. 카드 모양과 SVG 채움 클래스를 고정한다.
 */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const A5: BookSize = {
  id: "bs-a5",
  name: "A5",
  width_mm: 148,
  height_mm: 210,
  cover_width_mm: 302,
  cover_height_mm: 214,
  spine_formula_per_page: 0.09,
  active: true,
  display_order: 1,
  created_at: "2026-01-01T00:00:00Z",
};

let root: Root | null = null;
let host: HTMLDivElement | null = null;
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = null;
  host = null;
});

function mount(node: React.ReactNode) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(node));
}

/** 미리보기 SVG 를 담은 카드 버튼들. */
function cards(): HTMLButtonElement[] {
  return Array.from(document.querySelectorAll("[role=dialog] button")).filter(
    (b): b is HTMLButtonElement => b instanceof HTMLButtonElement && b.querySelector(":scope > span > svg") !== null,
  );
}

function expectCardShape(list: HTMLButtonElement[], count: number) {
  expect(list).toHaveLength(count);
  for (const b of list) {
    expect(b.className).not.toContain("rounded-full");
    expect(b.className).toContain("rounded-xl");
    const holder = b.querySelector(":scope > span > svg")?.parentElement;
    expect(holder?.className).toContain("[&>svg]:w-full");
    expect(holder?.className).toContain("[&>svg]:h-full");
  }
}

describe("템플릿 선택 창 카드", () => {
  it("표지 템플릿 — 네모 카드 + SVG 칸 채움", () => {
    mount(
      <CoverTemplateDialog
        open
        onOpenChange={() => {}}
        doc={buildDefaultCoverDoc({ bookSize: A5, pageCount: 40, title: "" })}
        bookSize={A5}
        pageCount={40}
        onApply={() => {}}
      />,
    );
    expectCardShape(cards(), COVER_TEMPLATE_META.length);
  });

  it("콜라주 템플릿 — 같은 결함, 같은 수정", () => {
    mount(
      <CollageTemplateDialog
        open
        onOpenChange={() => {}}
        doc={buildDefaultCoverDoc({ bookSize: A5, pageCount: 40, title: "" })}
        onApply={() => {}}
      />,
    );
    expectCardShape(cards(), COLLAGE_TEMPLATE_META.length);
  });
});
