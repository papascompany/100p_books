import { describe, expect, it } from "vitest";
import { strFromU8, unzipSync } from "fflate";

import {
  HEADER_FILL_ARGB,
  SHIPPING_COLUMNS,
  SHIPPING_SHEET_NAME,
  buildShippingExcel,
  buildShippingExcelFilename,
  toShippingRow,
  type ShippingRow,
} from "./excel";

function makeRow(overrides: Partial<ShippingRow> = {}): ShippingRow {
  return {
    orderId: "ord-001",
    recipient: "홍길동",
    phone: "010-1234-5678",
    zip: "06236",
    address: "서울시 강남구 테헤란로 123 4층",
    qty: 1,
    itemName: "A5 100p",
    memo: "",
    trackingNo: "",
    trackingCarrier: "",
    ...overrides,
  };
}

interface Cell {
  ref: string;
  style: string;
  value: string | number | null;
}

function unescapeXml(s: string): string {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");
}

/** .xlsx 를 풀어 파트별 XML 과 시트의 행·셀을 돌려준다(테스트 전용 최소 파서). */
function readBack(buf: Buffer) {
  const parts = unzipSync(new Uint8Array(buf));
  const xml = (name: string): string => {
    const part = parts[name];
    if (!part) throw new Error(`${name} 이 없습니다.`);
    return strFromU8(part);
  };
  const sheet = xml("xl/worksheets/sheet1.xml");
  const rows: Cell[][] = [];
  for (const m of sheet.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    const cells: Cell[] = [];
    for (const c of (m[1] ?? "").matchAll(
      /<c r="([A-Z]+\d+)" s="(\d+)"(?: t="inlineStr")?(?:\/>|>([\s\S]*?)<\/c>)/g,
    )) {
      const inner = c[3] ?? "";
      const t = /<t[^>]*>([\s\S]*?)<\/t>/.exec(inner);
      const v = /<v>([\s\S]*?)<\/v>/.exec(inner);
      cells.push({
        ref: c[1] ?? "",
        style: c[2] ?? "",
        value: t ? unescapeXml(t[1] ?? "") : v ? Number(v[1]) : null,
      });
    }
    rows.push(cells);
  }
  const widths = [...sheet.matchAll(/<col min="(\d+)" max="\d+" width="([\d.]+)"/g)].map(
    (m) => Number(m[2]),
  );
  return { parts, xml, sheet, rows, widths };
}

function rowAt(rows: Cell[][], i: number): Cell[] {
  const row = rows[i];
  if (!row) throw new Error(`${i + 1}행이 없습니다.`);
  return row;
}

const colIndex = (key: keyof ShippingRow): number =>
  SHIPPING_COLUMNS.findIndex((c) => c.key === key);

describe("buildShippingExcel", () => {
  it("xlsx 필수 파트가 모두 있고 시트 이름이 '송장'", async () => {
    const { parts, xml } = readBack(await buildShippingExcel([makeRow()]));
    for (const name of [
      "[Content_Types].xml",
      "_rels/.rels",
      "xl/workbook.xml",
      "xl/_rels/workbook.xml.rels",
      "xl/styles.xml",
      "xl/worksheets/sheet1.xml",
    ]) {
      expect(parts[name], name).toBeDefined();
    }
    expect(xml("xl/workbook.xml")).toContain(`<sheet name="${SHIPPING_SHEET_NAME}"`);
  });

  it("헤더 컬럼 순서 + 회색 배경/볼드", async () => {
    const { rows, xml } = readBack(await buildShippingExcel([makeRow()]));
    const header = rowAt(rows, 0);
    expect(header.map((c) => c.value)).toEqual(SHIPPING_COLUMNS.map((c) => c.header));
    // 헤더 셀은 cellXfs 1 번(굵은 글꼴 1 · 회색 채우기 2)
    expect(new Set(header.map((c) => c.style))).toEqual(new Set(["1"]));
    const styles = xml("xl/styles.xml");
    const xfs = /<cellXfs[\s\S]*?<\/cellXfs>/.exec(styles)?.[0] ?? "";
    const headerXf = [...xfs.matchAll(/<xf [^>]*?(?:\/>|>[\s\S]*?<\/xf>)/g)].map((m) => m[0])[1];
    expect(headerXf).toContain('fontId="1"');
    expect(headerXf).toContain('fillId="2"');
    const fonts = [...styles.matchAll(/<font>[\s\S]*?<\/font>/g)].map((m) => m[0]);
    expect(fonts[1]).toContain("<b/>");
    const fills = [...styles.matchAll(/<fill>[\s\S]*?<\/fill>/g)].map((m) => m[0]);
    expect(fills[2]).toContain(`fgColor rgb="${HEADER_FILL_ARGB}"`);
  });

  it("첫 행 고정(frozen pane)", async () => {
    const { sheet } = readBack(await buildShippingExcel([makeRow()]));
    expect(sheet).toMatch(/<pane ySplit="1" topLeftCell="A2"[^>]*state="frozen"/);
  });

  it("행 수 = 입력 수 (헤더 제외)", async () => {
    const rows = [
      makeRow({ orderId: "a" }),
      makeRow({ orderId: "b" }),
      makeRow({ orderId: "c" }),
    ];
    const back = readBack(await buildShippingExcel(rows));
    expect(back.rows).toHaveLength(rows.length + 1);
    expect(back.rows.slice(1).map((r) => r[colIndex("orderId")]?.value)).toEqual([
      "a",
      "b",
      "c",
    ]);
  });

  it("송장번호/배송사가 포함된 행은 셀에 그대로 기록, 수량은 숫자 셀", async () => {
    const { rows } = readBack(
      await buildShippingExcel([
        makeRow({ qty: 3, trackingNo: "1234567890", trackingCarrier: "cj" }),
      ]),
    );
    const row = rowAt(rows, 1);
    expect(row[colIndex("trackingNo")]?.value).toBe("1234567890");
    expect(row[colIndex("trackingCarrier")]?.value).toBe("cj");
    expect(row[colIndex("qty")]?.value).toBe(3);
    // 빈 메모는 값 없는 셀(스타일만)
    expect(row[colIndex("memo")]?.value).toBeNull();
    // 셀 참조는 A2, B2 … 순서
    expect(row.map((c) => c.ref).slice(0, 3)).toEqual(["A2", "B2", "C2"]);
  });

  it("자동 너비 — 본문 텍스트가 길면 헤더 baseWidth 보다 넓어진다", async () => {
    const longAddr = "서울특별시 강남구 테헤란로 123-456 어떤이름이엄청긴빌딩 999층 9999호";
    const { widths } = readBack(await buildShippingExcel([makeRow({ address: longAddr })]));
    const baseAddr = SHIPPING_COLUMNS[colIndex("address")]?.baseWidth ?? 0;
    expect(widths).toHaveLength(SHIPPING_COLUMNS.length);
    expect(widths[colIndex("address")]).toBeGreaterThan(baseAddr);
    expect(Math.max(...widths)).toBeLessThanOrEqual(60);
  });

  it("수식 인젝션 방어 — = + - @ 로 시작하는 고객 입력 앞에 ' 를 붙인다", async () => {
    const { rows } = readBack(
      await buildShippingExcel([
        makeRow({ recipient: "=HYPERLINK(\"http://x\")", memo: "@SUM(1)", address: "-1+1" }),
      ]),
    );
    const row = rowAt(rows, 1);
    expect(row[colIndex("recipient")]?.value).toBe("'=HYPERLINK(\"http://x\")");
    expect(row[colIndex("memo")]?.value).toBe("'@SUM(1)");
    expect(row[colIndex("address")]?.value).toBe("'-1+1");
  });

  it("XML 특수문자는 이스케이프, 제어문자는 제거해 파일이 깨지지 않는다", async () => {
    const { rows, sheet } = readBack(
      await buildShippingExcel([
        makeRow({ memo: "문 앞 <놓아> 주세요 & \"감사\"\u0007\u0000", recipient: "김\uD800철수" }),
      ]),
    );
    const row = rowAt(rows, 1);
    expect(row[colIndex("memo")]?.value).toBe('문 앞 <놓아> 주세요 & "감사"');
    expect(row[colIndex("recipient")]?.value).toBe("김철수");
    expect(sheet).not.toMatch(/[\u0000-\u0008]/);
  });

  it("toShippingRow — addr1+addr2 가 공백 join, memo 폴백", () => {
    const r = toShippingRow({
      orderId: "ord-x",
      qty: 2,
      address: {
        name: "홍",
        phone: "010-0000-0000",
        zip: "12345",
        addr1: "기본주소",
        addr2: "상세주소",
      },
      bookSizeName: "20×20",
      pageCount: 80,
      trackingNo: null,
      trackingCarrier: null,
    });
    expect(r.address).toBe("기본주소 상세주소");
    expect(r.itemName).toBe("20×20 80p");
    expect(r.memo).toBe("");
    expect(r.trackingNo).toBe("");
  });
});

describe("buildShippingExcelFilename", () => {
  it("invoices_YYYYMMDD_HHmm.xlsx 형식", () => {
    const d = new Date(2026, 3, 25, 9, 5); // 2026-04-25 09:05 (월=3)
    expect(buildShippingExcelFilename(d)).toBe("invoices_20260425_0905.xlsx");
  });
});
