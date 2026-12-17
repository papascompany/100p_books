import { describe, expect, it } from "vitest";

import type { BookSize } from "@/lib/db/types";
import { buildDefaultCoverDoc } from "@/lib/layout/cover";
import { COVER_TEMPLATE_META } from "@/lib/layout/cover-templates";

import {
  DEFAULT_PROJECT_TITLE,
  displayProjectTitle,
  editableProjectTitle,
  isDefaultProjectTitle,
} from "./title";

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

describe("포토북 기본 제목 처리 (편집기 백로그 ④)", () => {
  it.each([null, undefined, "", "   ", "Untitled", " Untitled "])("기본 제목: %j", (t) => {
    expect(isDefaultProjectTitle(t)).toBe(true);
    expect(editableProjectTitle(t)).toBe("");
    expect(displayProjectTitle(t)).toBe("제목 없는 포토북");
  });

  it("사용자가 지은 제목은 그대로(앞뒤 공백만 정리)", () => {
    expect(isDefaultProjectTitle(" 우리 가족 여행 ")).toBe(false);
    expect(editableProjectTitle(" 우리 가족 여행 ")).toBe("우리 가족 여행");
    expect(displayProjectTitle("untitled")).toBe("untitled"); // 대소문자가 다르면 사용자가 쓴 것
  });

  it.each(COVER_TEMPLATE_META.map((m) => m.id))(
    "기본 제목으로 만든 기본 표지(%s)에는 'Untitled' 글자가 없다 — 인쇄 방지",
    (templateId) => {
      const doc = buildDefaultCoverDoc({
        bookSize: A5,
        pageCount: 100,
        title: editableProjectTitle(DEFAULT_PROJECT_TITLE),
        templateId,
      });
      const texts = doc.objects.flatMap((o) => (o.type === "text" ? [o.text] : []));
      expect(texts).not.toContain(DEFAULT_PROJECT_TITLE);
      expect(JSON.stringify(doc)).not.toContain(DEFAULT_PROJECT_TITLE);
    },
  );
});
