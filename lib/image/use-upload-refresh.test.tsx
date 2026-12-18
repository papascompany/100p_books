import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getUploadQueue, useUploadStore, type UploadItem } from "./upload-queue";

const nav = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: nav.refresh }) }));

import { useRefreshOnUpload, useUploadRefreshSignal } from "./use-upload-refresh";

/** P13 후속 — 화면 밖에서 끝난 업로드를 편집 화면에 반영하는 신호. */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function item(id: string, status: UploadItem["status"]): UploadItem {
  return { id, file: new File(["x"], `${id}.jpg`), status, progress: 0, orderIdx: 0, createdAt: 0 };
}
function setItems(items: UploadItem[], projectId = "p1") {
  act(() => useUploadStore.setState({ items, projectId }));
}

let root: Root;
let host: HTMLDivElement;
let seen: number[];

function Probe({ projectId }: { projectId: string }) {
  seen.push(useUploadRefreshSignal(projectId, 1000));
  return null;
}
function RefreshProbe() {
  useRefreshOnUpload("p1");
  return null;
}
const last = () => seen[seen.length - 1];

beforeEach(() => {
  vi.useFakeTimers();
  getUploadQueue()?.destroy();
  useUploadStore.getState().reset();
  nav.refresh.mockClear();
  seen = [];
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
});

describe("useUploadRefreshSignal", () => {
  it("업로드 중에 끝난 사진은 모아서 한 번 알린다", () => {
    setItems([item("a", "uploading"), item("b", "uploading"), item("c", "uploading")]);
    act(() => root.render(<Probe projectId="p1" />));
    expect(last()).toBe(0);

    setItems([item("a", "done"), item("b", "uploading"), item("c", "uploading")]);
    setItems([item("a", "done"), item("b", "done"), item("c", "uploading")]);
    expect(last()).toBe(0);
    act(() => vi.advanceTimersByTime(1000));
    expect(last()).toBe(1);
  });

  it("남은 업로드가 없으면 바로 알린다", () => {
    setItems([item("a", "uploading"), item("b", "uploading")]);
    act(() => root.render(<Probe projectId="p1" />));
    setItems([item("a", "done"), item("b", "uploading")]);
    setItems([item("a", "done"), item("b", "done")]);
    expect(last()).toBe(1);
    act(() => vi.advanceTimersByTime(5000));
    expect(last()).toBe(1); // 대기하던 타이머는 취소돼 중복 알림이 없다
  });

  it("다른 프로젝트·큐 리셋·실패는 알리지 않는다", () => {
    setItems([item("a", "uploading")], "p2");
    act(() => root.render(<Probe projectId="p1" />));
    setItems([item("a", "done")], "p2");
    setItems([item("a", "error")], "p1");
    act(() => useUploadStore.getState().reset());
    act(() => vi.advanceTimersByTime(5000));
    expect(last()).toBe(0);
  });

  it("마운트 전에 끝난 사진은 기준으로 삼는다(서버가 이미 그렸다)", () => {
    setItems([item("a", "done"), item("b", "uploading")]);
    act(() => root.render(<Probe projectId="p1" />));
    act(() => vi.advanceTimersByTime(5000));
    expect(last()).toBe(0);
  });
});

describe("useRefreshOnUpload", () => {
  it("사진 업로드가 끝나면 router.refresh 로 다시 그린다", () => {
    setItems([item("a", "uploading")]);
    act(() => root.render(<RefreshProbe />));
    expect(nav.refresh).not.toHaveBeenCalled();
    setItems([item("a", "done")]);
    expect(nav.refresh).toHaveBeenCalledTimes(1);
  });
});
