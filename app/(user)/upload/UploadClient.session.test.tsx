import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getUploadQueue, useUploadStore, type UploadItem } from "@/lib/image/upload-queue";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/upload",
}));

import UploadClient from "./UploadClient";

/** P13 — 업로드 화면이 닫혀도 큐가 살아 있고, 다시 열면 이어서 보여 준다. */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function item(id: string, status: UploadItem["status"]): UploadItem {
  return { id, file: new File(["x"], `${id}.jpg`), status, progress: 0.4, orderIdx: 0, createdAt: 0 };
}

let root: Root;
let host: HTMLDivElement;

function render(projectId: string) {
  return act(async () =>
    root.render(
      <UploadClient
        projectId={projectId}
        initialTitle=""
        initialBookSizeId="bs"
        bookSizes={[]}
        serverPhotos={[]}
        lockMessage={null}
      />,
    ),
  );
}

beforeEach(() => {
  getUploadQueue()?.destroy();
  useUploadStore.getState().reset();
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  getUploadQueue()?.destroy();
});

describe("UploadClient 업로드 세션 (P13)", () => {
  it("화면이 언마운트돼도 큐를 없애지 않는다", async () => {
    await render("p1");
    const q = getUploadQueue();
    expect(q?.project).toBe("p1");
    act(() => root.unmount());
    expect(getUploadQueue()).toBe(q);
    root = createRoot(host);
  });

  it("같은 프로젝트를 올리는 중에 다시 열면 진행 중 항목을 그대로 이어서 보여 준다", async () => {
    await render("p1");
    const q = getUploadQueue();
    act(() => {
      useUploadStore.setState({ items: [item("a", "done"), item("b", "uploading")], started: true });
    });
    act(() => root.unmount());
    root = createRoot(host);
    await render("p1");
    expect(getUploadQueue()).toBe(q);
    expect(useUploadStore.getState().items.map((i) => i.id)).toEqual(["a", "b"]);
    expect(host.textContent).toContain("사진 올리는 중 · 1/2장");
  });

  it("다른 프로젝트를 올리는 중이면 끊지 않고 안내만 한다", async () => {
    await render("p1");
    act(() => {
      useUploadStore.setState({ items: [item("b", "uploading")], started: true });
    });
    act(() => root.unmount());
    root = createRoot(host);
    await render("p2");
    expect(getUploadQueue()?.project).toBe("p1");
    expect(useUploadStore.getState().items).toHaveLength(1);
    expect(host.textContent).toContain("다른 포토북의 사진을 올리는 중이에요");
    expect(host.querySelector("a")?.getAttribute("href")).toBe("/upload?projectId=p1");

    // 그 업로드가 끝나면 이 프로젝트로 전환된다.
    await act(async () => {
      useUploadStore.setState({ items: [item("b", "done")], busy: false });
    });
    expect(getUploadQueue()?.project).toBe("p2");
    expect(useUploadStore.getState().items).toHaveLength(0);
  });

  it("쉬고 있는 큐로 다시 들어오면 새로 시작한다(다른 화면에서 지운 사진이 남지 않게)", async () => {
    await render("p1");
    const q = getUploadQueue();
    act(() => {
      useUploadStore.setState({ items: [item("a", "done")], started: true });
    });
    act(() => root.unmount());
    root = createRoot(host);
    await render("p1");
    expect(getUploadQueue()).not.toBe(q);
    expect(useUploadStore.getState().items).toHaveLength(0);
  });
});
