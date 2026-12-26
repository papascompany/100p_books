import { describe, expect, it } from "vitest";

import {
  blocksPdfRebuild,
  blocksShipping,
  canManuallyTransition,
  isActivePrintJob,
  PRINT_JOB_STATUSES,
  PRINT_JOB_STATUS_LABEL,
  timestampPatch,
} from "./state";
import {
  buildPrintJobSpec,
  parsePrintJobSpec,
  PRINT_SPEC_DEFAULTS,
  specSummary,
  unknownMaterialCount,
} from "./spec";

describe("print job 상태 규칙", () => {
  it("모든 상태에 라벨이 있다", () => {
    for (const s of PRINT_JOB_STATUSES) expect(PRINT_JOB_STATUS_LABEL[s]).toBeTruthy();
  });

  it("앞으로 한 칸 + 한 칸 되돌리기만 허용, cancelled 는 수동 전이 없음", () => {
    expect(canManuallyTransition("queued", "accepted")).toBe(true);
    expect(canManuallyTransition("accepted", "printed")).toBe(true);
    expect(canManuallyTransition("accepted", "queued")).toBe(true);
    expect(canManuallyTransition("printed", "accepted")).toBe(true);
    expect(canManuallyTransition("queued", "printed")).toBe(false);
    expect(canManuallyTransition("printed", "queued")).toBe(false);
    expect(canManuallyTransition("queued", "cancelled")).toBe(false);
    for (const s of PRINT_JOB_STATUSES) expect(canManuallyTransition("cancelled", s)).toBe(false);
  });

  it("활성·재생성 차단 판정", () => {
    expect(isActivePrintJob("cancelled")).toBe(false);
    expect(isActivePrintJob("queued")).toBe(true);
    expect(blocksPdfRebuild("queued")).toBe(false);
    expect(blocksPdfRebuild("accepted")).toBe(true);
    expect(blocksPdfRebuild("printed")).toBe(true);
    expect(blocksPdfRebuild("cancelled")).toBe(false);
  });

  it("시각 패치 — 진행 시 기록, 되돌리면 뒤 단계 시각을 비움", () => {
    const now = "2026-12-26T00:00:00.000Z";
    expect(timestampPatch("queued", "accepted", now)).toEqual({ accepted_at: now });
    expect(timestampPatch("accepted", "printed", now)).toEqual({ printed_at: now });
    expect(timestampPatch("accepted", "queued", now)).toEqual({ accepted_at: null });
    expect(timestampPatch("printed", "accepted", now)).toEqual({ printed_at: null });
  });
});

describe("제작 사양 스냅샷", () => {
  const size = { name: "20×20cm", width_mm: 200, height_mm: 200, cover_width_mm: 410, cover_height_mm: 206 };

  it("판형·쪽수·수량 + 기본 용지(내지 아르떼 160g)", () => {
    const spec = buildPrintJobSpec({ bookSize: size, pageCount: 40, qty: 2 });
    expect(spec).toMatchObject({ version: 1, bookSizeName: "20×20cm", widthMm: 200, pageCount: 40, qty: 2 });
    expect(spec.material.interiorPaper).toBe("아르떼 160g");
    expect(specSummary(spec)).toBe("20×20cm · 40쪽 · 2부");
    expect(unknownMaterialCount(spec)).toBe(
      Object.values(PRINT_SPEC_DEFAULTS).filter((v) => v === null).length,
    );
  });

  it("스냅샷은 기본값 객체와 분리된 사본이다", () => {
    const spec = buildPrintJobSpec({ bookSize: size, pageCount: 40, qty: 1 });
    spec.material.coverPaper = "x";
    expect(PRINT_SPEC_DEFAULTS.coverPaper).toBeNull();
  });

  it("사이즈 없음·이상한 수량도 안전한 값", () => {
    const spec = buildPrintJobSpec({ bookSize: null, pageCount: -3, qty: 0 });
    expect(spec).toMatchObject({ bookSizeName: "포토북", widthMm: null, pageCount: 0, qty: 1 });
  });

  it("저장본 round-trip + 손상된 jsonb 는 기본값으로", () => {
    const spec = buildPrintJobSpec({ bookSize: size, pageCount: 24, qty: 1 });
    expect(parsePrintJobSpec(JSON.parse(JSON.stringify(spec)))).toEqual(spec);
    const broken = parsePrintJobSpec({ pageCount: "40", material: 3 });
    expect(broken.pageCount).toBe(0);
    expect(broken.material.interiorPaper).toBeNull();
    expect(parsePrintJobSpec(null).bookSizeName).toBe("포토북");
  });

  it("스냅샷에 배송지·연락처 키가 없다", () => {
    const keys = JSON.stringify(buildPrintJobSpec({ bookSize: size, pageCount: 1, qty: 1 }));
    for (const k of ["address", "phone", "zip", "email", "name\""]) expect(keys).not.toContain(k);
  });
});

describe("blocksShipping", () => {
  it("대기·접수는 출고를 막고, 인쇄 완료·취소는 막지 않는다", () => {
    expect(blocksShipping("queued")).toBe(true);
    expect(blocksShipping("accepted")).toBe(true);
    expect(blocksShipping("printed")).toBe(false);
    expect(blocksShipping("cancelled")).toBe(false);
  });
});
