import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { buildOrderTimeline, refundRequestEligibility } from "@/lib/orders/refund-request";

import OrderTimeline from "./OrderTimeline";
import RefundRequestPanel, { type RefundRequestView } from "./RefundRequestPanel";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/components/ui/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));

/** 마크업에서 태그를 걷어낸 텍스트 — 문구 확인용. */
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("OrderTimeline", () => {
  it("배송 중 주문 — 4단계, 현재 단계 표시, 0034 이전 제작 시각은 —", () => {
    const t = buildOrderTimeline({
      status: "shipped",
      paid_at: "2026-12-01T01:00:00Z",
      in_production_at: null,
      shipped_at: "2026-12-03T01:00:00Z",
      delivered_at: null,
    });
    const html = renderToStaticMarkup(<OrderTimeline timeline={t!} />);
    const s = text(html);
    for (const label of ["결제 완료", "제작 시작", "발송", "배송 완료"]) expect(s).toContain(label);
    expect(html.match(/aria-current="step"/g)).toHaveLength(1);
    expect(s).toContain("발송 (현재 단계)");
    expect(s).toContain("배송 완료 (예정)");
    expect(s).toContain("—");
  });

  it("환불 주문 — 환불 완료가 마지막", () => {
    const t = buildOrderTimeline({
      status: "refunded",
      paid_at: "2026-12-01T01:00:00Z",
      shipped_at: null,
      delivered_at: null,
      refunded_at: "2026-12-02T01:00:00Z",
    });
    expect(text(renderToStaticMarkup(<OrderTimeline timeline={t!} />))).toMatch(/결제 완료.*환불 완료/);
  });
});

const NOW = new Date("2026-12-16T12:00:00Z");
const req = (over: Partial<RefundRequestView> = {}): RefundRequestView => ({
  id: "r1",
  kind: "pre_production",
  category: "change_of_mind",
  reason: "다시 만들래요",
  status: "requested",
  admin_note: null,
  created_at: "2026-12-16T03:00:00Z",
  resolved_at: null,
  ...over,
});

describe("RefundRequestPanel", () => {
  it("결제 완료·신청 없음 — '환불 신청' 버튼", () => {
    const html = renderToStaticMarkup(
      <RefundRequestPanel
        orderId="o1"
        eligibility={refundRequestEligibility({ status: "paid", shipped_at: null, delivered_at: null }, NOW)}
        requests={[]}
      />,
    );
    expect(text(html)).toContain("환불·교환 신청");
    expect(html).toMatch(/<button[^>]*>환불 신청<\/button>/);
  });

  it("처리 대기 신청이 있으면 버튼 없이 '확인 중' + 안내", () => {
    const html = renderToStaticMarkup(
      <RefundRequestPanel
        orderId="o1"
        eligibility={refundRequestEligibility({ status: "paid", shipped_at: null, delivered_at: null }, NOW)}
        requests={[req()]}
      />,
    );
    const s = text(html);
    expect(s).toContain("확인 중");
    expect(s).toContain("영업일 기준 3일");
    expect(html).not.toMatch(/<button[^>]*>환불 신청<\/button>/);
  });

  it("처리 불가 답변이 보이고, 기간 내면 다시 신청 가능", () => {
    const html = renderToStaticMarkup(
      <RefundRequestPanel
        orderId="o1"
        eligibility={refundRequestEligibility(
          { status: "delivered", shipped_at: "2026-12-12T00:00:00Z", delivered_at: "2026-12-14T00:00:00Z" },
          NOW,
        )}
        requests={[req({ kind: "defect", category: "print_defect", status: "rejected", admin_note: "사진 확인이 필요해요.", resolved_at: "2026-12-15T00:00:00Z" })]}
      />,
    );
    const s = text(html);
    expect(s).toContain("처리 불가");
    expect(s).toContain("사진 확인이 필요해요.");
    expect(html).toMatch(/<button[^>]*>불량·배송 사고 신청<\/button>/);
  });

  it("신청 대상이 아니고 신청 기록도 없으면 아무것도 그리지 않는다(제작 중)", () => {
    const html = renderToStaticMarkup(
      <RefundRequestPanel
        orderId="o1"
        eligibility={refundRequestEligibility({ status: "in_production", shipped_at: null, delivered_at: null }, NOW)}
        requests={[]}
      />,
    );
    expect(html).toBe("");
  });

  it("기간이 지나면 안내 문구만", () => {
    const html = renderToStaticMarkup(
      <RefundRequestPanel
        orderId="o1"
        eligibility={refundRequestEligibility(
          { status: "delivered", shipped_at: "2026-11-01T00:00:00Z", delivered_at: "2026-11-03T00:00:00Z" },
          NOW,
        )}
        requests={[]}
      />,
    );
    expect(text(html)).toContain("신청 기간");
    expect(html).not.toContain("<button");
  });
});
