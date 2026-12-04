/**
 * 빈 사진 자리(placeholderSlot rect)는 인쇄하지 않는다 — 예전에는 점선 테두리가 찍혔다(STATUS §0-38 백로그 ①).
 */
import { describe, expect, it } from "vitest";

import { PAGEDOC_VERSION, type PageDoc, type RectObject } from "@/lib/layout/types";

import { renderPageToPng } from "./render-page";

function page(objects: RectObject[]): PageDoc {
  return {
    version: PAGEDOC_VERSION,
    bookSizeId: "b",
    pageNo: 1,
    layoutMode: "collage",
    widthMm: 60,
    heightMm: 40,
    bleedMm: 2,
    backgroundColor: "#ffffff",
    objects,
  } as PageDoc;
}

function rect(placeholderSlot: boolean): RectObject {
  return {
    type: "rect",
    objectId: "r",
    leftMm: 5,
    topMm: 5,
    widthMm: 40,
    heightMm: 25,
    fill: "#e6e2db",
    borderRadiusMm: 0.5,
    ...(placeholderSlot ? { placeholderSlot: true } : {}),
  };
}

const ctx = { dpi: 72, resolveImageUrl: async () => Buffer.alloc(0) };

describe("renderPage — 빈 사진 자리 비인쇄", () => {
  it("placeholderSlot rect 는 빈 페이지와 같은 픽셀", async () => {
    const blank = await renderPageToPng(page([]), ctx);
    const slot = await renderPageToPng(page([rect(true)]), ctx);
    expect(slot.equals(blank)).toBe(true);
  });

  it("일반 rect(배경 도형)는 그대로 그린다", async () => {
    const blank = await renderPageToPng(page([]), ctx);
    const shape = await renderPageToPng(page([rect(false)]), ctx);
    expect(shape.equals(blank)).toBe(false);
  });
});
