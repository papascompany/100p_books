/**
 * build-og-image.ts
 * 공유 미리보기(OG/Twitter) 이미지 생성 — 1200×630 PNG.
 * 실행: pnpm gen-og  (= npx tsx scripts/build-og-image.ts)
 *
 * 산출물(커밋 대상, Next.js 파일 규약으로 og:image / twitter:image 자동 삽입):
 *   app/opengraph-image.png, app/twitter-image.png
 *
 * next/og(Satori)는 woff2 를 읽지 못해 저장소 폰트를 쓰려면 별도 TTF 가 필요하다.
 * 대신 PDF 렌더와 같은 @napi-rs/canvas 로 정적 PNG 를 만든다(런타임 비용 0).
 * 실사진은 쓰지 않는다 — 추상 폴라로이드 카드만.
 */

import { createCanvas, GlobalFonts, type SKRSContext2D } from "@napi-rs/canvas";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const W = 1200;
const H = 630;

// 브랜드 팔레트 (app/globals.css · tailwind 토큰 기준)
const INK = "#141414";
const PAPER = "#FFFFFF";
const CANVAS = "#FAFAFA";
const CORAL = "#FF6B5E";
const PEACH = "#FFD9D2";
const AMBER = "#FFB23E";
const MUTED = "#6B6B6B";

function registerFont(rel: string, family: string): void {
  const ok = GlobalFonts.register(fs.readFileSync(path.join(ROOT, rel)), family);
  if (!ok) throw new Error(`font register failed: ${rel}`);
}

registerFont("public/fonts/BebasNeue-Regular.woff2", "Bebas Neue");
registerFont("assets/fonts/PretendardVariable.woff2", "Pretendard");

function roundRect(
  ctx: SKRSContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** 폴라로이드 카드 한 장 — 중심 (cx, cy), 회전 deg, 사진 영역 색 photo */
function polaroid(
  ctx: SKRSContext2D,
  cx: number,
  cy: number,
  deg: number,
  photo: string,
  accent?: string,
): void {
  const cw = 250;
  const ch = 300;
  const pad = 16;
  const photoH = cw - pad * 2; // 정사각 사진 영역
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((deg * Math.PI) / 180);

  ctx.shadowColor = "rgba(20,20,20,0.16)";
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  roundRect(ctx, -cw / 2, -ch / 2, cw, ch, 6);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.shadowColor = "transparent";

  roundRect(ctx, -cw / 2 + pad, -ch / 2 + pad, cw - pad * 2, photoH, 2);
  ctx.fillStyle = photo;
  ctx.fill();

  if (accent) {
    // 사진 안의 추상 형태(해·언덕)
    ctx.save();
    roundRect(ctx, -cw / 2 + pad, -ch / 2 + pad, cw - pad * 2, photoH, 2);
    ctx.clip();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(cw / 2 - pad - 58, -ch / 2 + pad + 62, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath();
    ctx.ellipse(-30, -ch / 2 + pad + photoH + 40, 170, 90, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 캡션 자리(손글씨 줄 느낌)
  ctx.fillStyle = "#E6E6E6";
  roundRect(ctx, -cw / 2 + pad, ch / 2 - 36, 96, 8, 4);
  ctx.fill();
  ctx.restore();
}

function draw(): Buffer {
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = CANVAS;
  ctx.fillRect(0, 0, W, H);

  // 오른쪽 폴라로이드 스택
  polaroid(ctx, 985, 335, 9, PEACH);
  polaroid(ctx, 915, 320, -7, AMBER, PAPER);
  polaroid(ctx, 1015, 305, 2, CORAL, PEACH);

  // 왼쪽 텍스트 블록
  const x = 88;
  ctx.textBaseline = "alphabetic";

  ctx.fillStyle = CORAL;
  ctx.font = "700 26px Pretendard";
  ctx.fillText("POLAROID PHOTOBOOK", x, 150);

  ctx.fillStyle = INK;
  ctx.font = "150px 'Bebas Neue'";
  ctx.fillText("100P BOOKS", x - 4, 300);

  ctx.font = "800 54px Pretendard";
  ctx.fillText("100장의 순간, 한 권의 책.", x, 400);

  ctx.fillStyle = MUTED;
  ctx.font = "500 28px Pretendard";
  ctx.fillText("사진 최대 100장으로 만드는 나만의 포토북", x, 456);

  // 하단 코랄 바
  ctx.fillStyle = CORAL;
  ctx.fillRect(x, 520, 72, 8);

  return canvas.toBuffer("image/png");
}

const png = draw();
for (const name of ["opengraph-image.png", "twitter-image.png"]) {
  const out = path.join(ROOT, "app", name);
  fs.writeFileSync(out, png);
  console.log(`wrote ${path.relative(ROOT, out)} (${png.length} bytes)`);
}
