import { describe, expect, it } from "vitest";

import { isLoginRequiredPath, loginRedirectTarget } from "./protected-paths";

describe("isLoginRequiredPath", () => {
  it.each([
    "/projects",
    "/mypage",
    "/mypage/points",
    "/mypage/orders/abc",
    "/attendance",
    "/upload",
    "/editor/p1",
    "/editor/p1/pages/x",
    "/cover/p1",
    "/order/p1",
  ])("%s 는 로그인 필요", (p) => {
    expect(isLoginRequiredPath(p)).toBe(true);
  });

  it.each(["/", "/login", "/gallery", "/terms", "/gift/tok", "/api/health", "/projectsx", "/orders", "/admin"])(
    "%s 는 proxy 로그인 리다이렉트 대상 아님",
    (p) => {
      expect(isLoginRequiredPath(p)).toBe(false);
    },
  );
});

describe("loginRedirectTarget", () => {
  it("경로는 슬래시를 그대로 둔다(페이지 리다이렉트·smoke e2e 와 같은 형식)", () => {
    expect(loginRedirectTarget("/mypage/points", "")).toBe("/login?next=/mypage/points");
  });

  it("쿼리는 next 값 안에 인코딩한다", () => {
    expect(loginRedirectTarget("/upload", "?projectId=a&x=1")).toBe(
      "/login?next=/upload%3FprojectId%3Da%26x%3D1",
    );
  });
});

describe("loginRedirectTarget — 관리자 경로(proxy 관리자 분기)", () => {
  it("필터 쿼리까지 next 에 담는다", () => {
    expect(loginRedirectTarget("/admin/print-jobs/sheets", "?status=accepted")).toBe(
      "/login?next=/admin/print-jobs/sheets%3Fstatus%3Daccepted",
    );
  });
});
