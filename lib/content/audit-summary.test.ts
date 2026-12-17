import { describe, expect, it } from "vitest";

import { summarizeContentChange } from "./audit-summary";

describe("summarizeContentChange (UX P14 콘텐츠 감사 요약)", () => {
  it("객체 — 바뀐·추가·삭제 키만 정렬해 남긴다", () => {
    expect(
      summarizeContentChange({ title: "a", sub: "b", old: 1 }, { title: "A", sub: "b", added: true }),
    ).toEqual({ created: false, shape: "object", changedKeys: ["title"], addedKeys: ["added"], removedKeys: ["old"] });
  });

  it("중첩 값 변경도 최상위 키로 잡는다", () => {
    expect(summarizeContentChange({ hero: { t: 1 } }, { hero: { t: 2 } }).changedKeys).toEqual(["hero"]);
  });

  it("첫 저장은 created, 전부 추가로 본다", () => {
    const s = summarizeContentChange(null, { a: 1 });
    expect(s.created).toBe(true);
    expect(s.addedKeys).toEqual(["a"]);
  });

  it("배열 — 길이와 바뀐 위치", () => {
    expect(summarizeContentChange([1, 2, 3], [1, 9, 3, 4])).toEqual({
      created: false,
      shape: "array",
      lengthBefore: 3,
      lengthAfter: 4,
      changedIndexes: [1, 3],
    });
  });

  it("값 본문은 담지 않고, 50개를 넘으면 잘라 truncated", () => {
    const after = Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`k${String(i).padStart(2, "0")}`, "비밀문구"]));
    const s = summarizeContentChange({}, after);
    expect(s.addedKeys).toHaveLength(50);
    expect(s.truncated).toBe(true);
    expect(JSON.stringify(s)).not.toContain("비밀문구");
  });
});
