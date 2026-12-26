/**
 * 사내 인쇄 제작 사양 (0035) — 작업 지시 생성 시 스냅샷으로 저장된다.
 *
 * 사양이 정해지면 **이 파일의 `PRINT_SPEC_DEFAULTS` 만** 고친다(docs/PRINT-ORDER-DECISIONS.md A1).
 * 값이 null 인 항목은 작업 지시서에 "확인 필요"로 표시된다.
 * 2026-12-26 대표님 답: 내지 아르떼 160g. 나머지는 미정.
 */

export interface PrintMaterialSpec {
  interiorPaper: string | null;
  coverPaper: string | null;
  coverFinish: string | null;
  binding: string | null;
  printColor: string | null;
  colorSpace: string | null;
}

export const PRINT_SPEC_DEFAULTS: PrintMaterialSpec = {
  interiorPaper: "아르떼 160g",
  coverPaper: null,
  coverFinish: null,
  binding: null,
  printColor: null,
  colorSpace: null,
};

export const PRINT_MATERIAL_LABEL: Record<keyof PrintMaterialSpec, string> = {
  interiorPaper: "내지 용지",
  coverPaper: "표지 용지",
  coverFinish: "표지 후가공",
  binding: "제본",
  printColor: "인쇄 색상",
  colorSpace: "출력 색공간",
};

export const SPEC_UNKNOWN_LABEL = "확인 필요";

/** print_jobs.spec 에 저장되는 스냅샷. 배송지·연락처는 넣지 않는다(0035 가드). */
export interface PrintJobSpec {
  version: 1;
  bookSizeName: string;
  widthMm: number | null;
  heightMm: number | null;
  coverWidthMm: number | null;
  coverHeightMm: number | null;
  pageCount: number;
  qty: number;
  material: PrintMaterialSpec;
}

export interface BuildPrintJobSpecInput {
  bookSize: {
    name: string;
    width_mm: number;
    height_mm: number;
    cover_width_mm: number;
    cover_height_mm: number;
  } | null;
  pageCount: number;
  qty: number;
  material?: PrintMaterialSpec;
}

export function buildPrintJobSpec(input: BuildPrintJobSpecInput): PrintJobSpec {
  const b = input.bookSize;
  return {
    version: 1,
    bookSizeName: b?.name ?? "포토북",
    widthMm: b?.width_mm ?? null,
    heightMm: b?.height_mm ?? null,
    coverWidthMm: b?.cover_width_mm ?? null,
    coverHeightMm: b?.cover_height_mm ?? null,
    pageCount: Math.max(0, Math.trunc(input.pageCount)),
    qty: Math.max(1, Math.trunc(input.qty)),
    material: { ...(input.material ?? PRINT_SPEC_DEFAULTS) },
  };
}

/** 저장된 jsonb → 스냅샷. 모양이 다르면(옛 버전·손상) 안전한 기본값으로 채운다. */
export function parsePrintJobSpec(raw: unknown): PrintJobSpec {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);
  const m = (o.material && typeof o.material === "object" ? o.material : {}) as Record<string, unknown>;
  return {
    version: 1,
    bookSizeName: str(o.bookSizeName) ?? "포토북",
    widthMm: num(o.widthMm),
    heightMm: num(o.heightMm),
    coverWidthMm: num(o.coverWidthMm),
    coverHeightMm: num(o.coverHeightMm),
    pageCount: num(o.pageCount) ?? 0,
    qty: num(o.qty) ?? 1,
    material: {
      interiorPaper: str(m.interiorPaper),
      coverPaper: str(m.coverPaper),
      coverFinish: str(m.coverFinish),
      binding: str(m.binding),
      printColor: str(m.printColor),
      colorSpace: str(m.colorSpace),
    },
  };
}

/** 메일 제목·목록용 한 줄 요약 — 예: "20×20cm · 40쪽 · 1부". */
export function specSummary(spec: PrintJobSpec): string {
  return `${spec.bookSizeName} · ${spec.pageCount}쪽 · ${spec.qty}부`;
}

/** 미정 사양 항목 수 — 작업 지시서·대기열에 경고로 표시. */
export function unknownMaterialCount(spec: PrintJobSpec): number {
  return Object.values(spec.material).filter((v) => v === null).length;
}
