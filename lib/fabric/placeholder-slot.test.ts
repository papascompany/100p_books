import { describe, expect, it } from "vitest";

import { isPlaceholderSlot, pickPlaceholderSlot, placeholderSlotGeometry } from "./placeholder-slot";
import { mmToPx, type TaggedFabricObject } from "./serialize";

function obj(p: Partial<TaggedFabricObject> & { cx?: number; cy?: number }): TaggedFabricObject {
  const { cx = 0, cy = 0, ...rest } = p;
  return { ...rest, getCenterPoint: () => ({ x: cx, y: cy }) } as unknown as TaggedFabricObject;
}

describe("pickPlaceholderSlot", () => {
  const photo = obj({ oType: "photo" });
  const shape = obj({ oType: "rect" });
  const slotA = obj({ oType: "rect", placeholderSlot: true });
  const slotB = obj({ oType: "rect", placeholderSlot: true });

  it("빈 자리가 없으면 null", () => {
    expect(pickPlaceholderSlot([photo, shape], null)).toBeNull();
  });

  it("선택된 빈 자리를 우선한다", () => {
    expect(pickPlaceholderSlot([slotA, slotB], slotB)).toBe(slotB);
  });

  it("선택이 빈 자리가 아니면 쌓인 순서상 첫 빈 자리", () => {
    expect(pickPlaceholderSlot([photo, slotA, slotB], photo)).toBe(slotA);
  });

  it("캔버스에 없는 선택 객체는 무시한다", () => {
    const stray = obj({ oType: "rect", placeholderSlot: true });
    expect(pickPlaceholderSlot([slotA], stray)).toBe(slotA);
  });

  it("일반 rect 는 빈 자리가 아니다", () => {
    expect(isPlaceholderSlot(shape)).toBe(false);
  });
});

describe("placeholderSlotGeometry", () => {
  it("핸들 배율을 포함한 박스를 mm 슬롯으로, 중심·각도·모서리를 그대로", () => {
    const dpi = 96;
    const r = obj({
      oType: "rect",
      placeholderSlot: true,
      width: mmToPx(40, dpi),
      height: mmToPx(30, dpi),
      scaleX: 1.5,
      scaleY: 1,
      angle: 5,
      borderRadiusMm: 0.5,
      cx: 120,
      cy: 80,
    });
    const g = placeholderSlotGeometry(r, dpi);
    expect(g.centerX).toBe(120);
    expect(g.centerY).toBe(80);
    expect(g.slotWidthMm).toBeCloseTo(60, 5);
    expect(g.slotHeightMm).toBeCloseTo(30, 5);
    expect(g.angle).toBe(5);
    expect(g.borderRadiusMm).toBe(0.5);
  });
});
