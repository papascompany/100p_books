import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import UploadProgressPanel, { UPLOAD_STAY_NOTICE, uploadDocumentTitle } from "./UploadProgressPanel";

const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ");

describe("UploadProgressPanel (2026-12-17 업로드 진행 표시)", () => {
  it("업로드 중 — 몇 장 중 몇 장·%·이탈 안내를 보여 준다", () => {
    const html = renderToStaticMarkup(
      <UploadProgressPanel total={40} counts={{ done: 12, working: 28, error: 0 }} overall={0.345} uploading />,
    );
    const s = text(html);
    expect(s).toContain("사진 올리는 중 · 12/40장");
    expect(s).toContain("35%");
    expect(s).toContain("남은 사진 28");
    expect(s).toContain(UPLOAD_STAY_NOTICE);
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="35"');
    expect(html).toContain('aria-valuetext="40장 중 12장 완료, 35%"');
  });

  it("모두 끝나면 완료 문구, 이탈 안내는 숨긴다", () => {
    const s = text(
      renderToStaticMarkup(
        <UploadProgressPanel total={40} counts={{ done: 40, working: 0, error: 0 }} overall={1} uploading={false} />,
      ),
    );
    expect(s).toContain("사진 40장을 모두 올렸어요");
    expect(s).not.toContain(UPLOAD_STAY_NOTICE);
  });

  it("실패가 남으면 완료 문구 대신 올린 장 수", () => {
    const s = text(
      renderToStaticMarkup(
        <UploadProgressPanel total={10} counts={{ done: 8, working: 0, error: 2 }} overall={1} uploading={false} />,
      ),
    );
    expect(s).toContain("올린 사진 8/10장");
    expect(s).toContain("실패 2");
  });

  it("탭 제목 — 업로드 중에만 진행률을 붙인다", () => {
    expect(uploadDocumentTitle("100p Books", 35, true)).toBe("(35%) 사진 올리는 중 · 100p Books");
    expect(uploadDocumentTitle("100p Books", 100, false)).toBe("100p Books");
  });
});
