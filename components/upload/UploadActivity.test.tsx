import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getUploadQueue, useUploadStore, type UploadItem } from "@/lib/image/upload-queue";

const nav = vi.hoisted(() => ({ pathname: "/projects" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }));

import UploadActivity, { summarizeUploads, UPLOAD_UNLOAD_MESSAGE } from "./UploadActivity";

/** 앱 전역 업로드 진행 표시 (UX P13). */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function item(id: string, status: UploadItem["status"]): UploadItem {
  return { id, file: new File(["x"], `${id}.jpg`), status, progress: 0, orderIdx: 0, createdAt: 0 };
}

let root: Root;
let host: HTMLDivElement;

beforeEach(() => {
  getUploadQueue()?.destroy();
  useUploadStore.getState().reset();
  nav.pathname = "/projects";
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

function setStore(items: UploadItem[], extra: Partial<ReturnType<typeof useUploadStore.getState>> = {}) {
  act(() => {
    useUploadStore.setState({ items, overall: 0.5, busy: false, projectId: "p1", unseenResult: true, ...extra });
  });
}

describe("summarizeUploads", () => {
  it("완료·실패·남은 항목과 %", () => {
    expect(
      summarizeUploads([item("a", "done"), item("b", "error"), item("c", "uploading")], 0.345, false),
    ).toEqual({ total: 3, done: 1, failed: 1, working: 1, pct: 35, active: true });
  });
});

describe("UploadActivity", () => {
  it("다른 화면에서 업로드 중이면 진행률과 업로드 화면 링크를 보여 준다", async () => {
    await act(async () => root.render(<UploadActivity />));
    setStore([item("a", "done"), item("b", "uploading")]);
    expect(host.textContent).toContain("사진 올리는 중 1/2");
    expect(host.textContent).toContain("50%");
    expect(host.querySelector("a")?.getAttribute("href")).toBe("/upload?projectId=p1");
  });

  it("업로드 화면에서는 보이지 않는다", async () => {
    nav.pathname = "/upload";
    await act(async () => root.render(<UploadActivity />));
    setStore([item("b", "uploading")]);
    expect(host.textContent).toBe("");
  });

  it("끝나면 결과를 알리고, 닫으면 사라진다", async () => {
    await act(async () => root.render(<UploadActivity />));
    setStore([item("a", "done"), item("b", "error")]);
    expect(host.textContent).toContain("사진 1장을 올렸고 1장은 실패했어요");
    expect(host.textContent).toContain("재시도하기");
    const close = host.querySelector('button[aria-label="업로드 알림 닫기"]') as HTMLButtonElement;
    act(() => close.click());
    expect(host.textContent).toBe("");
  });

  it("확인한 결과·쉬는 큐는 표시하지 않는다", async () => {
    await act(async () => root.render(<UploadActivity />));
    setStore([item("a", "done")], { unseenResult: false });
    expect(host.textContent).toBe("");
  });

  it("업로드 중에만 새로고침·탭 닫기를 경고한다", async () => {
    await act(async () => root.render(<UploadActivity />));
    setStore([item("b", "uploading")]);
    const e1 = new Event("beforeunload", { cancelable: true }) as BeforeUnloadEvent;
    window.dispatchEvent(e1);
    expect(e1.defaultPrevented).toBe(true);
    expect(UPLOAD_UNLOAD_MESSAGE).toContain("탭을 닫거나 새로고침");

    setStore([item("b", "done")]);
    const e2 = new Event("beforeunload", { cancelable: true }) as BeforeUnloadEvent;
    window.dispatchEvent(e2);
    expect(e2.defaultPrevented).toBe(false);
  });
});
