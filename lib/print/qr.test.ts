// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

import { adminOrderUrl, qrPath } from "./qr";

afterEach(() => vi.unstubAllEnvs());

describe("qrPath", () => {
  it("여백 포함 정사각 viewBox 와 사각형 path 를 만든다", () => {
    const qr = qrPath("https://100pbooks.vercel.app/admin/orders/0b9f1c2e-0000-4000-8000-000000000000");
    expect(qr.size).toBeGreaterThanOrEqual(21 + 8);
    expect((qr.size - 8 - 17) % 4).toBe(0); // 버전 v 의 모듈 수 = 17 + 4v
    expect(qr.d).toMatch(/^M\d+ \d+h1v1h-1z/);
  });

  it("같은 입력이면 같은 결과", () => {
    expect(qrPath("abc").d).toBe(qrPath("abc").d);
  });
});

describe("adminOrderUrl", () => {
  it("NEXT_PUBLIC_APP_URL 우선, 끝 슬래시 제거", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://100pbooks.vercel.app/");
    expect(adminOrderUrl("o1", "http://localhost:3000")).toBe("https://100pbooks.vercel.app/admin/orders/o1");
  });

  it("환경변수가 없으면 요청 origin, 둘 다 없거나 http(s)가 아니면 null", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    expect(adminOrderUrl("o1", "http://localhost:3000")).toBe("http://localhost:3000/admin/orders/o1");
    expect(adminOrderUrl("o1", null)).toBeNull();
    expect(adminOrderUrl("o1", "javascript:alert(1)")).toBeNull();
  });
});
