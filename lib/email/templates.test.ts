import { describe, expect, it } from "vitest";

import {
  renderEmailTemplate,
  TEMPLATE_BY_ORDER_STATUS,
  type OrderContext,
  type UserContext,
} from "./templates";

const orderCtx: OrderContext = {
  kind: "order",
  orderId: "00000000-0000-0000-0000-000000000001",
  tossOrderId: "ord_local_test_abc",
  customerName: "윤한솔",
  bookSizeName: "A5 정사각",
  pageCount: 100,
  qty: 2,
  amount: 38000,
  trackingNo: "1234567890",
  trackingCarrier: "CJ대한통운",
  shippedAt: "2026-05-01T03:00:00.000Z",
};

const userCtx: UserContext = {
  kind: "user",
  email: "user@example.com",
  displayName: "Sora",
};

describe("renderEmailTemplate — order.*", () => {
  for (const t of [
    "order.paid",
    "order.in_production",
    "order.shipped",
    "order.delivered",
    "order.cancelled",
    "order.refunded",
  ] as const) {
    it(`${t} — subject/text 비어있지 않고 컨텍스트 변수 포함`, () => {
      const out = renderEmailTemplate(t, orderCtx);
      expect(out.subject.length).toBeGreaterThan(0);
      expect(out.text.length).toBeGreaterThan(0);
      expect(out.subject).toContain("100p Books");
      // 본문에 고객명 또는 책 정보가 포함되어야 함
      expect(out.text).toMatch(/(윤한솔|A5|100p|38,000원)/);
      // HTML 도 만들어졌는지
      expect(out.html).toBeTruthy();
      expect(out.html?.startsWith("<!doctype html>")).toBe(true);
    });
  }

  it("order.shipped — 송장번호와 추적 URL 포함", () => {
    const out = renderEmailTemplate("order.shipped", orderCtx);
    expect(out.text).toContain("1234567890");
    expect(out.text).toContain("CJ대한통운");
    // CJ대한통운은 trace.cjlogistics.com 으로 매핑
    expect(out.text).toMatch(/trace\.cjlogistics\.com/);
  });
});

describe("renderEmailTemplate — user.*", () => {
  it("user.welcome — displayName 포함", () => {
    const out = renderEmailTemplate("user.welcome", userCtx);
    expect(out.subject).toContain("100p Books");
    expect(out.text).toContain("Sora");
  });

  it("user.account_deleted — displayName 포함", () => {
    const out = renderEmailTemplate("user.account_deleted", userCtx);
    expect(out.subject).toContain("탈퇴");
    expect(out.text).toContain("Sora");
  });
});

describe("kind mismatch 가드", () => {
  it("order 템플릿에 user 컨텍스트 → throw", () => {
    expect(() =>
      renderEmailTemplate("order.paid", userCtx),
    ).toThrowError(/OrderContext/);
  });

  it("user 템플릿에 order 컨텍스트 → throw", () => {
    expect(() =>
      renderEmailTemplate("user.welcome", orderCtx),
    ).toThrowError(/UserContext/);
  });
});

describe("TEMPLATE_BY_ORDER_STATUS 매핑", () => {
  it("pending 은 null (메일 안 보냄)", () => {
    expect(TEMPLATE_BY_ORDER_STATUS.pending).toBeNull();
  });
  it("paid → order.paid", () => {
    expect(TEMPLATE_BY_ORDER_STATUS.paid).toBe("order.paid");
  });
  it("shipped → order.shipped", () => {
    expect(TEMPLATE_BY_ORDER_STATUS.shipped).toBe("order.shipped");
  });
  it("refunded → order.refunded", () => {
    expect(TEMPLATE_BY_ORDER_STATUS.refunded).toBe("order.refunded");
  });
});

describe("renderEmailTemplate — gift.received 링크 경로", () => {
  // 수령 페이지는 app/gift/[token] — 예전에 `/gifts/` 로 만들어 링크가 404 였다(2026-11-10 수정).
  it("받기 링크는 /gift/<token> 이고 /gifts/ 가 아니다", () => {
    const out = renderEmailTemplate("gift.received", {
      kind: "gift",
      giftToken: "11111111-1111-4111-8111-111111111111",
      senderName: "보낸이",
      recipientName: "받는이",
      bookSizeName: "A5",
      pageCount: 24,
    });
    expect(out.text).toContain("/gift/11111111-1111-4111-8111-111111111111");
    expect(out.text).not.toContain("/gifts/");
    expect(out.html).not.toContain("/gifts/");
  });
});

describe("renderEmailTemplate — admin.refund_requested (P8 후속)", () => {
  const ctx = {
    kind: "admin_refund_request" as const,
    orderId: "00000000-0000-0000-0000-0000000000aa",
    orderNumber: "100P-<1>",
    requestKindLabel: "환불 신청",
    categoryLabel: "단순 변심",
  };

  it("주문 번호·종류·사유 분류와 관리자 주문 링크를 담는다", () => {
    const r = renderEmailTemplate("admin.refund_requested", ctx);
    expect(r.subject).toContain("환불 신청 접수");
    expect(r.subject).toContain("100P-<1>");
    expect(r.text).toContain("· 사유 분류: 단순 변심");
    expect(r.text).toContain(`/admin/orders/${ctx.orderId}`);
    expect(r.html).toContain(`/admin/orders/${ctx.orderId}`);
    expect(r.html).toContain("100P-&lt;1&gt;"); // HTML 이스케이프
    expect(r.html).not.toContain("100P-<1>");
  });

  it("다른 컨텍스트로 부르면 던진다", () => {
    expect(() => renderEmailTemplate("admin.refund_requested", orderCtx)).toThrow();
  });
});

describe("admin.print_overdue", () => {
  it("건수·줄·나머지 수를 싣고 배송지는 없다", () => {
    const out = renderEmailTemplate("admin.print_overdue", {
      kind: "admin_print_overdue",
      dateLabel: "2월 10일 (수)",
      total: 3,
      items: [
        { orderNumber: "100P-1", stage: "대기", days: 5, summary: "20×20cm · 40쪽 · 1부" },
        { orderNumber: "100P-<2>", stage: "접수", days: 3, summary: "21×21cm · 60쪽 · 2부" },
      ],
    });
    expect(out.subject).toBe("[100p 제작] 지연 작업 지시 3건 — 2월 10일 (수)");
    expect(out.text).toContain("· 100P-1 · 대기 5일째 · 20×20cm · 40쪽 · 1부");
    expect(out.text).toContain("· 외 1건");
    expect(out.html).toContain("100P-&lt;2&gt;");
    expect(out.html).toContain("외 1건");
  });
});
