import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  countWorking,
  decideUploadSession,
  getUploadQueue,
  UploadQueue,
  useUploadStore,
} from "./upload-queue";

/** P13 — 업로드 화면을 떠나도 업로드 계속. 세션 결정·store 의 프로젝트·결과 확인 표시. */

beforeEach(() => {
  getUploadQueue()?.destroy();
  useUploadStore.getState().reset();
});
afterEach(() => {
  getUploadQueue()?.destroy();
});

describe("decideUploadSession", () => {
  it("쉬는 큐·큐 없음은 fresh", () => {
    expect(decideUploadSession({ projectId: null, active: false }, "p1")).toBe("fresh");
    expect(decideUploadSession({ projectId: "p1", active: false }, "p1")).toBe("fresh");
    expect(decideUploadSession({ projectId: "p2", active: false }, "p1")).toBe("fresh");
  });

  it("같은 프로젝트를 올리는 중이면 reuse, 다른 프로젝트면 blocked", () => {
    expect(decideUploadSession({ projectId: "p1", active: true }, "p1")).toBe("reuse");
    expect(decideUploadSession({ projectId: "p2", active: true }, "p1")).toBe("blocked");
  });
});

describe("countWorking", () => {
  it("완료·실패·취소를 뺀 항목 수", () => {
    expect(
      countWorking([
        { status: "pending" },
        { status: "uploading" },
        { status: "converting" },
        { status: "done" },
        { status: "error" },
        { status: "cancelled" },
      ]),
    ).toBe(3);
  });
});

describe("업로드 세션 store", () => {
  it("큐를 만들면 store 에 프로젝트가 기록되고, reset 하면 지워진다", () => {
    const q = new UploadQueue({ projectId: "p1" });
    expect(getUploadQueue()).toBe(q);
    expect(q.project).toBe("p1");
    expect(useUploadStore.getState().projectId).toBe("p1");
    useUploadStore.getState().reset();
    expect(useUploadStore.getState().projectId).toBeNull();
  });

  it("사진 추가·재시도는 확인하지 않은 결과로 표시하고, markResultSeen 이 끈다", () => {
    const s = useUploadStore.getState();
    s.addFiles([new File(["x"], "a.gif", { type: "image/gif" })]); // 검증 실패 — 네트워크 없이 상태만
    expect(useUploadStore.getState().unseenResult).toBe(true);
    useUploadStore.getState().markResultSeen();
    expect(useUploadStore.getState().unseenResult).toBe(false);
    const id = useUploadStore.getState().items[0]!.id;
    useUploadStore.getState().retry(id);
    expect(useUploadStore.getState().unseenResult).toBe(true);
  });

  it("destroy 한 큐는 getUploadQueue 에서 빠진다", () => {
    const q = new UploadQueue({ projectId: "p1" });
    q.destroy();
    expect(getUploadQueue()).toBeNull();
  });
});
