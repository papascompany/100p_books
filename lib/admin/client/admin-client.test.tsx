import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useConfirm } from "@/components/admin/ConfirmDialog";

import { adminFetch, adminQuery } from "./admin-fetch";
import { useAdminList, type AdminListState } from "./use-admin-list";

/** 관리자 공용 훅·fetch·확인 다이얼로그 (UX P11). */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("adminQuery", () => {
  it("빈 값은 빼고 순서를 유지한다", () => {
    expect(adminQuery({ q: "", status: "paid", from: null, page: 2, x: undefined })).toBe("?status=paid&page=2");
    expect(adminQuery({ q: "" })).toBe("");
  });
});

describe("adminFetch", () => {
  it("성공 봉투를 풀고, json 옵션은 본문·content-type 을 채운다", async () => {
    fetchMock.mockResolvedValue(json({ ok: true, data: { id: 1 } }));
    const r = await adminFetch<{ id: number }>("/api/x", { method: "PATCH", json: { a: 1 } });
    expect(r).toEqual({ ok: true, data: { id: 1 }, status: 200 });
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.body).toBe('{"a":1}');
    expect(init.headers).toMatchObject({ "content-type": "application/json" });
    expect(init.cache).toBe("no-store");
  });

  it("실패 봉투는 서버 메시지·코드·details, 없으면 fallback", async () => {
    fetchMock.mockResolvedValueOnce(json({ ok: false, error: { code: "IN_USE", message: "사용 중", details: { n: 2 } } }, 409));
    expect(await adminFetch("/api/x")).toEqual({
      ok: false, message: "사용 중", code: "IN_USE", details: { n: 2 }, status: 409, aborted: false,
    });
    fetchMock.mockResolvedValueOnce(new Response("<html>502</html>", { status: 502 }));
    const r = await adminFetch("/api/x", {}, "실패했어요");
    expect(r.ok).toBe(false);
    if (!r.ok) expect([r.message, r.status]).toEqual(["실패했어요", 502]);
  });

  it("네트워크 오류는 throw 하지 않고 status 0", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    const r = await adminFetch("/api/x");
    expect(r.ok).toBe(false);
    if (!r.ok) expect([r.status, r.aborted]).toEqual([0, false]);
  });
});

describe("useAdminList", () => {
  type Row = { id: string };
  let root: Root;
  let latest: AdminListState<Row, { items: Row[]; total: number; extra?: number }> | null = null;

  function Probe({ page }: { page: number }) {
    latest = useAdminList<Row, { items: Row[]; total: number; extra?: number }>("/api/admin/things", { page, q: "" }, "목록");
    return null;
  }

  async function mount(page: number) {
    const el = document.createElement("div");
    document.body.appendChild(el);
    root = createRoot(el);
    await act(async () => root.render(<Probe page={page} />));
  }

  afterEach(() => act(() => root.unmount()));

  it("조건으로 URL 을 만들고 items·total·extra 를 반영한다", async () => {
    fetchMock.mockResolvedValue(json({ ok: true, data: { items: [{ id: "a" }], total: 1, extra: 7 } }));
    await mount(1);
    expect(fetchMock.mock.calls[0]![0]).toBe("/api/admin/things?page=1");
    expect(latest!.items).toEqual([{ id: "a" }]);
    expect(latest!.total).toBe(1);
    expect(latest!.data?.extra).toBe(7);
    expect(latest!.loading).toBe(false);
    expect(latest!.error).toBeNull();
  });

  it("조건이 바뀌면 이전 요청을 abort 하고, 늦게 온 이전 응답은 무시한다", async () => {
    let resolveFirst: (r: Response) => void = () => undefined;
    fetchMock
      .mockImplementationOnce(() => new Promise<Response>((res) => (resolveFirst = res)))
      .mockResolvedValueOnce(json({ ok: true, data: { items: [{ id: "page2" }], total: 1 } }));
    await mount(1);
    expect(latest!.loading).toBe(true);
    await act(async () => root.render(<Probe page={2} />));
    const firstSignal = (fetchMock.mock.calls[0]![1] as RequestInit).signal!;
    expect(firstSignal.aborted).toBe(true);
    await act(async () => resolveFirst(json({ ok: true, data: { items: [{ id: "page1" }], total: 1 } })));
    expect(latest!.items).toEqual([{ id: "page2" }]);
  });

  it("실패하면 목록을 비우고 서버 메시지, 네트워크 오류는 안내 문구", async () => {
    fetchMock.mockResolvedValueOnce(json({ ok: false, error: { message: "권한 없음" } }, 403));
    await mount(1);
    expect(latest!.items).toEqual([]);
    expect(latest!.error).toBe("권한 없음");

    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await act(async () => {
      await latest!.refresh();
    });
    expect(latest!.error).toBe("네트워크 오류로 목록을(를) 불러오지 못했습니다.");
  });
});

describe("useConfirm", () => {
  it("확인·취소를 Promise<boolean> 으로 돌려준다", async () => {
    let ask: ((o: { title: string; confirmLabel?: string }) => Promise<boolean>) | null = null;
    function Host() {
      const [confirm, dialog] = useConfirm();
      ask = confirm;
      return dialog;
    }
    const el = document.createElement("div");
    document.body.appendChild(el);
    const root = createRoot(el);
    await act(async () => root.render(<Host />));

    let answer: Promise<boolean> = Promise.resolve(false);
    await act(async () => {
      answer = ask!({ title: "삭제할까요?", confirmLabel: "삭제" });
    });
    expect(document.body.textContent).toContain("삭제할까요?");
    const ok = Array.from(document.querySelectorAll("button")).find((b) => b.textContent === "삭제")!;
    await act(async () => ok.click());
    await expect(answer).resolves.toBe(true);

    await act(async () => {
      answer = ask!({ title: "또 물어요" });
    });
    const cancel = Array.from(document.querySelectorAll("button")).find((b) => b.textContent === "취소")!;
    await act(async () => cancel.click());
    await expect(answer).resolves.toBe(false);
    act(() => root.unmount());
  });
});
