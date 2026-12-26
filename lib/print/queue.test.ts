// @vitest-environment node
import { describe, expect, it } from "vitest";

import { sortByShippedDesc } from "./queue";

describe("sortByShippedDesc", () => {
  it("발송 시각 최신순, 시각 없는 행은 뒤로", () => {
    const rows = [
      { id: "a", shippedAt: "2026-12-20T01:00:00Z" },
      { id: "b", shippedAt: null },
      { id: "c", shippedAt: "2026-12-25T01:00:00Z" },
    ];
    expect(sortByShippedDesc(rows).map((r) => r.id)).toEqual(["c", "a", "b"]);
    expect(rows.map((r) => r.id)).toEqual(["a", "b", "c"]); // 원본 불변
  });
});
