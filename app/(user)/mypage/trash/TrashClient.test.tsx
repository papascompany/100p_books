import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

import TrashClient from "./TrashClient";
import type { TrashItem } from "./page";

/** 영구 삭제 확인 — window.confirm 대신 화면 안 다이얼로그 (12-19). */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ITEM: TrashItem = {
  id: "ph1",
  projectId: "p1",
  projectTitle: "여름 여행",
  filename: "a.jpg",
  thumbUrl: null,
  deletedAt: "2026-12-01T00:00:00Z",
  daysLeft: 12,
};

let root: Root;
let host: HTMLDivElement;
const fetchMock = vi.fn();

function buttonByText(text: string): HTMLButtonElement {
  const b = Array.from(document.querySelectorAll("button")).find((el) => el.textContent?.trim() === text);
  if (!b) throw new Error(`button not found: ${text}`);
  return b as HTMLButtonElement;
}

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(
    new Response(JSON.stringify({ ok: true, data: { purged: 1 } }), { status: 200 }),
  );
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("confirm", () => {
    throw new Error("window.confirm 을 쓰면 안 된다");
  });
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

async function selectAndPurge() {
  await act(async () => root.render(<TrashClient items={[ITEM]} purgeAfterDays={30} />));
  act(() => (host.querySelector('button[aria-pressed]') as HTMLButtonElement).click());
  await act(async () => buttonByText("영구 삭제").click());
}

describe("TrashClient 영구 삭제 확인", () => {
  it("확인 다이얼로그에서 취소하면 삭제 요청을 보내지 않는다", async () => {
    await selectAndPurge();
    expect(document.body.textContent).toContain("사진 1장을 영구 삭제할까요?");
    expect(document.body.textContent).toContain("되돌릴 수 없어요");
    await act(async () => buttonByText("취소").click());
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("확인하면 선택한 사진으로 영구 삭제를 요청한다", async () => {
    await selectAndPurge();
    const dialogButtons = Array.from(document.querySelectorAll('[role="dialog"] button'));
    const ok = dialogButtons.find((b) => b.textContent?.trim() === "영구 삭제") as HTMLButtonElement;
    await act(async () => ok.click());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/photos/purge");
    expect(JSON.parse(String(init.body))).toEqual({ photoIds: ["ph1"] });
  });
});
