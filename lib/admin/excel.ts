// 서버 전용 (관리자 라우트 외 사용 금지).
import "server-only";

import { strToU8, zipSync, type Zippable } from "fflate";

import type { OrderAddress, OrderStatus } from "@/lib/db/types";

/**
 * 송장 Excel 빌더 (CJ대한통운 표준에 가까운 컬럼).
 *
 * 컬럼:
 *   주문번호 / 수령인 / 연락처 / 우편번호 / 주소 / 수량 /
 *   품목(책사이즈+페이지수) / 메모 / 송장번호 / 배송사
 *
 * 헤더는 굵게 + 회색 배경 + 위아래 테두리, 첫 행 고정, 자동 너비
 * (헤더+본문 텍스트 길이 기준 수동 계산).
 *
 * .xlsx(OOXML SpreadsheetML) 를 직접 조립하고 `fflate` 로 zip 한다 — 2026-12-16
 * exceljs 를 제거했다(유지보수 중단 + 우리가 쓰지 않는 읽기·스트리밍 경로의
 * unzipper·glob 보안 경고, STATUS §0-43). 쓰기 기능만 필요하므로 시트 1개·
 * 스타일 2종·inline string 만 만든다.
 *
 * 호출 측은 `runtime = "nodejs"` 인 라우트에서 `Buffer` 를 그대로 응답으로 보낸다.
 */

export interface ShippingRow {
  /** 주문 식별자 (UUID 또는 short id). 컬럼명 "주문번호". */
  orderId: string;
  /** 받는 사람. */
  recipient: string;
  /** 연락처. */
  phone: string;
  /** 우편번호. */
  zip: string;
  /** 전체 주소 (addr1 + addr2). */
  address: string;
  /** 수량. */
  qty: number;
  /** 품목명 — `${bookSizeName} ${pageCount}p`. */
  itemName: string;
  /** 배송 메모 (선택). */
  memo?: string;
  /** 송장 번호 (선택, 미발송 건은 빈칸). */
  trackingNo?: string;
  /** 배송사 식별자 (예: 'cj', 'hanjin'). */
  trackingCarrier?: string;
}

interface Column {
  key: keyof ShippingRow;
  header: string;
  /** 폴백 문자 너비. 헤더/본문 길이 max 와 비교해 큰 값 채택. */
  baseWidth: number;
}

export const SHIPPING_COLUMNS: Column[] = [
  { key: "orderId", header: "주문번호", baseWidth: 14 },
  { key: "recipient", header: "수령인", baseWidth: 10 },
  { key: "phone", header: "연락처", baseWidth: 14 },
  { key: "zip", header: "우편번호", baseWidth: 10 },
  { key: "address", header: "주소", baseWidth: 40 },
  { key: "qty", header: "수량", baseWidth: 6 },
  { key: "itemName", header: "품목", baseWidth: 22 },
  { key: "memo", header: "메모", baseWidth: 20 },
  { key: "trackingNo", header: "송장번호", baseWidth: 14 },
  { key: "trackingCarrier", header: "배송사", baseWidth: 10 },
];

/**
 * 입력 헬퍼 — DB 의 orders + projects + book_sizes 조회 결과를 ShippingRow 로 매핑.
 */
export function toShippingRow(args: {
  orderId: string;
  qty: number;
  address: OrderAddress;
  bookSizeName: string;
  pageCount: number;
  trackingNo: string | null;
  trackingCarrier: string | null;
}): ShippingRow {
  const fullAddress = [args.address.addr1, args.address.addr2 ?? ""]
    .filter(Boolean)
    .join(" ")
    .trim();
  return {
    orderId: args.orderId,
    recipient: args.address.name,
    phone: args.address.phone,
    zip: args.address.zip,
    address: fullAddress,
    qty: args.qty,
    itemName: `${args.bookSizeName} ${args.pageCount}p`,
    memo: args.address.memo ?? "",
    trackingNo: args.trackingNo ?? "",
    trackingCarrier: args.trackingCarrier ?? "",
  };
}

/** 시트 이름 — 엑셀 하단 탭에 보인다. */
export const SHIPPING_SHEET_NAME = "송장";

/** 헤더 배경(연회색)·글자색·테두리색 — ARGB. 테스트가 styles.xml 에서 확인한다. */
export const HEADER_FILL_ARGB = "FFE5E7EB";
const HEADER_FONT_ARGB = "FF1F2937";
const HEADER_BORDER_ARGB = "FF9CA3AF";

/** styles.xml cellXfs 인덱스 — 0 기본, 1 헤더, 2 본문. */
const STYLE_HEADER = 1;
const STYLE_BODY = 2;

/**
 * 수식/CSV 인젝션 방어: 문자열 값이 = + - @ \t \r 로 시작하면 ' 를 앞에 붙여
 * 스프레드시트(Excel/Sheets/LibreOffice 또는 CSV 재변환)에서 수식으로 해석되지 않게 한다.
 * 값은 고객이 입력한 OrderAddress(name/addr1/addr2/memo)에서 오므로 신뢰 불가.
 * (inline string 셀은 원래 수식으로 해석되지 않지만, 사용자가 CSV 로 다시 저장하는
 * 경우까지 막기 위해 유지한다.)
 */
const FORMULA_TRIGGER = /^[=+\-@\t\r]/;
function sanitizeCell(v: string | number | undefined): string | number {
  return typeof v === "string" && FORMULA_TRIGGER.test(v) ? `'${v}` : (v ?? "");
}

/**
 * 송장 엑셀 빌드. 결과 Buffer 는 .xlsx (zipped XML).
 * 동기 계산이지만 호출 측 호환을 위해 Promise 를 유지한다.
 */
export async function buildShippingExcel(
  rows: ShippingRow[],
): Promise<Buffer> {
  // 자동 너비 — 헤더/본문 글자수(전각 보정) 최댓값 기반.
  // width 는 문자 단위(대략 1자 = 1.0). 한글은 ~1.7 로 가중.
  const widths = SHIPPING_COLUMNS.map((col) => {
    let max = textWidth(col.header);
    for (const r of rows) {
      const v = r[col.key];
      if (v == null) continue;
      const w = textWidth(String(v));
      if (w > max) max = w;
    }
    return Math.min(60, Math.max(col.baseWidth, max + 2));
  });

  const headerCells = SHIPPING_COLUMNS.map((c, i) =>
    cellXml(i, 1, c.header, STYLE_HEADER),
  ).join("");
  const sheetRows = [
    `<row r="1" ht="22" customHeight="1">${headerCells}</row>`,
  ];
  rows.forEach((r, idx) => {
    const rowNum = idx + 2;
    const cells = SHIPPING_COLUMNS.map((c, i) =>
      cellXml(i, rowNum, sanitizeCell(r[c.key]), STYLE_BODY),
    ).join("");
    sheetRows.push(`<row r="${rowNum}">${cells}</row>`);
  });

  const cols = widths
    .map(
      (w, i) =>
        `<col min="${i + 1}" max="${i + 1}" width="${w.toFixed(2)}" customWidth="1"/>`,
    )
    .join("");

  const sheetXml =
    XML_DECL +
    `<worksheet xmlns="${NS_MAIN}" xmlns:r="${NS_REL}">` +
    `<sheetViews><sheetView workbookViewId="0">` +
    `<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>` +
    `<selection pane="bottomLeft" activeCell="A2" sqref="A2"/>` +
    `</sheetView></sheetViews>` +
    `<sheetFormatPr defaultRowHeight="15"/>` +
    `<cols>${cols}</cols>` +
    `<sheetData>${sheetRows.join("")}</sheetData>` +
    `</worksheet>`;

  const files: Zippable = {
    "[Content_Types].xml": strToU8(CONTENT_TYPES_XML),
    "_rels/.rels": strToU8(ROOT_RELS_XML),
    "docProps/core.xml": strToU8(coreXml(new Date())),
    "xl/workbook.xml": strToU8(WORKBOOK_XML),
    "xl/_rels/workbook.xml.rels": strToU8(WORKBOOK_RELS_XML),
    "xl/styles.xml": strToU8(STYLES_XML),
    "xl/worksheets/sheet1.xml": strToU8(sheetXml),
  };
  return Buffer.from(zipSync(files, { level: 6 }));
}

/* ───────────────────────── OOXML 조립 ───────────────────────── */

const XML_DECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS_MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const NS_REL =
  "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const NS_PKG_REL = "http://schemas.openxmlformats.org/package/2006/relationships";

/** 0-based 열 번호 → A, B, …, Z, AA … */
function columnLetter(index: number): string {
  let n = index + 1;
  let s = "";
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

/**
 * XML 1.0 에서 허용되지 않는 문자(제어문자·짝 없는 서로게이트·U+FFFE/FFFF)를 지우고
 * 특수문자를 이스케이프한다. 고객 입력이 그대로 들어오므로 파일이 깨지지 않게 한다.
 */
const XML_INVALID =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]|[\uD800-\uDFFF]/gu;
function xmlText(s: string): string {
  return s
    .replace(XML_INVALID, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** 셀 하나. 빈 문자열은 스타일만 가진 빈 셀, 숫자는 값 셀, 나머지는 inline string. */
function cellXml(
  colIndex: number,
  rowNum: number,
  value: string | number,
  style: number,
): string {
  const ref = `${columnLetter(colIndex)}${rowNum}`;
  if (typeof value === "number" && Number.isFinite(value)) {
    return `<c r="${ref}" s="${style}"><v>${value}</v></c>`;
  }
  const text = String(value);
  if (text === "") return `<c r="${ref}" s="${style}"/>`;
  return `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${xmlText(text)}</t></is></c>`;
}

const CONTENT_TYPES_XML =
  XML_DECL +
  `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
  `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
  `<Default Extension="xml" ContentType="application/xml"/>` +
  `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
  `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
  `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
  `<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>` +
  `</Types>`;

const ROOT_RELS_XML =
  XML_DECL +
  `<Relationships xmlns="${NS_PKG_REL}">` +
  `<Relationship Id="rId1" Type="${NS_REL}/officeDocument" Target="xl/workbook.xml"/>` +
  `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>` +
  `</Relationships>`;

const WORKBOOK_XML =
  XML_DECL +
  `<workbook xmlns="${NS_MAIN}" xmlns:r="${NS_REL}">` +
  `<bookViews><workbookView/></bookViews>` +
  `<sheets><sheet name="${xmlText(SHIPPING_SHEET_NAME)}" sheetId="1" r:id="rId1"/></sheets>` +
  `</workbook>`;

const WORKBOOK_RELS_XML =
  XML_DECL +
  `<Relationships xmlns="${NS_PKG_REL}">` +
  `<Relationship Id="rId1" Type="${NS_REL}/worksheet" Target="worksheets/sheet1.xml"/>` +
  `<Relationship Id="rId2" Type="${NS_REL}/styles" Target="styles.xml"/>` +
  `</Relationships>`;

/**
 * 스타일: fonts(기본, 굵게+짙은 회색) · fills(none, gray125 — 규격상 필수 2종, 헤더 연회색) ·
 * borders(없음, 위아래 얇은 회색) · cellXfs(0 기본, 1 헤더 가운데, 2 본문 왼쪽).
 */
const STYLES_XML =
  XML_DECL +
  `<styleSheet xmlns="${NS_MAIN}">` +
  `<fonts count="2">` +
  `<font><sz val="11"/><name val="Calibri"/><family val="2"/></font>` +
  `<font><b/><sz val="11"/><color rgb="${HEADER_FONT_ARGB}"/><name val="Calibri"/><family val="2"/></font>` +
  `</fonts>` +
  `<fills count="3">` +
  `<fill><patternFill patternType="none"/></fill>` +
  `<fill><patternFill patternType="gray125"/></fill>` +
  `<fill><patternFill patternType="solid"><fgColor rgb="${HEADER_FILL_ARGB}"/><bgColor indexed="64"/></patternFill></fill>` +
  `</fills>` +
  `<borders count="2">` +
  `<border><left/><right/><top/><bottom/><diagonal/></border>` +
  `<border><left/><right/><top style="thin"><color rgb="${HEADER_BORDER_ARGB}"/></top><bottom style="thin"><color rgb="${HEADER_BORDER_ARGB}"/></bottom><diagonal/></border>` +
  `</borders>` +
  `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
  `<cellXfs count="3">` +
  `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>` +
  `<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>` +
  `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>` +
  `</cellXfs>` +
  `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>` +
  `</styleSheet>`;

function coreXml(now: Date): string {
  const iso = now.toISOString().replace(/\.\d{3}Z$/, "Z");
  return (
    XML_DECL +
    `<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">` +
    `<dc:creator>100p_books admin</dc:creator>` +
    `<dcterms:created xsi:type="dcterms:W3CDTF">${iso}</dcterms:created>` +
    `<dcterms:modified xsi:type="dcterms:W3CDTF">${iso}</dcterms:modified>` +
    `</cp:coreProperties>`
  );
}

/**
 * 한글/영문 혼합 텍스트의 표시 너비 추정.
 *   ASCII = 1.0, 그 외(한글/이모지) = 1.7
 */
function textWidth(s: string): number {
  let w = 0;
  for (const ch of s) {
    w += ch.charCodeAt(0) < 128 ? 1.0 : 1.7;
  }
  return w;
}

/**
 * 파일명 — invoices_YYYYMMDD_HHmm.xlsx.
 */
export function buildShippingExcelFilename(now: Date = new Date()): string {
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const hh = String(now.getHours()).padStart(2, "0");
  const mi = String(now.getMinutes()).padStart(2, "0");
  return `invoices_${yyyy}${mm}${dd}_${hh}${mi}.xlsx`;
}

/** 진행중/배송중인 주문 상태만 송장 후보. (주문 export 기본 필터에서 사용) */
export const SHIPPABLE_STATUSES: OrderStatus[] = [
  "paid",
  "in_production",
  "shipped",
];
