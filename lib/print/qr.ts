import "server-only";

import qrcode from "qrcode-generator";

/**
 * 작업 지시서 QR — 주문 상세(관리자) 주소를 SVG path 로 만든다. 서버에서만 계산하고,
 * 화면에는 <svg><path d=…/></svg> 로 그린다(HTML 문자열 주입 없음).
 *
 * 오류 정정 M — 종이 구김·얼룩에 어느 정도 견디면서 모듈 수를 작게 유지한다.
 */
export interface QrPath {
  /** 여백(quiet zone)을 포함한 한 변의 모듈 수 — viewBox 크기. */
  size: number;
  /** 어두운 모듈을 1×1 사각형으로 이은 path 데이터. */
  d: string;
}

const QUIET_ZONE = 4;

export function qrPath(text: string): QrPath {
  const qr = qrcode(0, "M");
  qr.addData(text, "Byte");
  qr.make();
  const n = qr.getModuleCount();
  const parts: string[] = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (qr.isDark(r, c)) parts.push(`M${c + QUIET_ZONE} ${r + QUIET_ZONE}h1v1h-1z`);
    }
  }
  return { size: n + QUIET_ZONE * 2, d: parts.join("") };
}

/**
 * 관리자 주문 상세의 절대 주소. NEXT_PUBLIC_APP_URL 이 있으면 그것을, 없으면 요청 origin 을 쓴다.
 * 둘 다 없으면 null — QR 을 그리지 않는다(상대 경로 QR 은 휴대폰에서 열리지 않는다).
 */
export function adminOrderUrl(orderId: string, requestOrigin: string | null): string | null {
  const base = (process.env.NEXT_PUBLIC_APP_URL ?? "").trim().replace(/\/$/, "") || requestOrigin?.replace(/\/$/, "") || "";
  if (!/^https?:\/\//.test(base)) return null;
  return `${base}/admin/orders/${encodeURIComponent(orderId)}`;
}
