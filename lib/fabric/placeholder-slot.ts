import { pxToMm, type TaggedFabricObject } from "./serialize";

/**
 * 빈 사진 자리(`placeholderSlot` rect)에 새 사진을 넣기 위한 판정·치수 계산.
 *
 * 표지 템플릿·콜라주는 사진이 없을 때 그 자리에 `placeholderSlot: true` rect 를 둔다.
 * "사진 추가"가 이 자리를 무시하고 캔버스 중앙에 사진을 띄우면, 펼친 표지에서는
 * 뒤표지·책등·앞표지에 걸친 사진이 생기고 빈 자리는 그대로 남는다(STATUS §0-38 백로그 ①).
 */

/** 사진을 넣을 빈 자리. 선택된 빈 자리를 우선하고, 없으면 쌓인 순서상 첫 빈 자리. */
export function pickPlaceholderSlot(
  objects: readonly TaggedFabricObject[],
  active: TaggedFabricObject | null | undefined,
): TaggedFabricObject | null {
  if (active && isPlaceholderSlot(active) && objects.includes(active)) {
    return active;
  }
  return objects.find(isPlaceholderSlot) ?? null;
}

export function isPlaceholderSlot(o: TaggedFabricObject): boolean {
  return o.oType === "rect" && o.placeholderSlot === true;
}

export interface PlaceholderSlotGeometry {
  /** 캔버스 좌표계의 중심(px). 사진은 center origin 으로 이 점에 놓는다. */
  centerX: number;
  centerY: number;
  slotWidthMm: number;
  slotHeightMm: number;
  angle: number;
  borderRadiusMm?: number;
}

/** 빈 자리 rect 의 화면 박스(핸들로 키운 배율 포함)를 사진 슬롯 치수로 바꾼다. */
export function placeholderSlotGeometry(
  rect: TaggedFabricObject,
  dpi: number,
): PlaceholderSlotGeometry {
  const center = rect.getCenterPoint();
  return {
    centerX: center.x,
    centerY: center.y,
    slotWidthMm: pxToMm((rect.width ?? 0) * Math.abs(rect.scaleX ?? 1), dpi),
    slotHeightMm: pxToMm((rect.height ?? 0) * Math.abs(rect.scaleY ?? 1), dpi),
    angle: rect.angle ?? 0,
    borderRadiusMm: rect.borderRadiusMm,
  };
}
