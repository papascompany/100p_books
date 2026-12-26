"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Eye, MoreHorizontal, Save, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import dynamic from "next/dynamic";

import Cover3DPreview from "@/components/editor/Cover3DPreview";
import CoverSpineGuide from "@/components/editor/CoverSpineGuide";
import CoverTemplateDialog from "@/components/editor/CoverTemplateDialog";
import type { FabricStageHandle } from "@/components/editor/FabricStage";
import PhotoPickerDialog from "@/components/editor/PhotoPickerDialog";
import ReadOnlyNotice from "@/components/editor/ReadOnlyNotice";
import ResourcePalette from "@/components/editor/ResourcePalette";

// ⚠️ FabricStage 를 dynamic() 으로 직접 감싸면 ref 가 전달되지 않아 stageRef 가 null 이
// 된다(저장·객체 추가가 전부 no-op). lazy 청크는 유지하면서 ref 를 살리는 래퍼를 쓴다 —
// 근거는 components/editor/FabricStageLazy.tsx 상단 주석.
import FabricStage from "@/components/editor/FabricStageLazy";
const SelectionPanel = dynamic(() => import("@/components/editor/SelectionPanel"), { ssr: false });
const PREVIEW_DPI = 72;
/** 모바일 면 세그먼트 확대 시 논리 px 대비 허용 최대 업스케일(핀치 maxZoom 4와 정합). */
const SEGMENT_MAX_FIT_SCALE = 4;
import Toolbar, { type ToolbarTool } from "@/components/editor/Toolbar";
import StepIndicator from "@/components/flow/StepIndicator";
import MobileBottomSheet from "@/components/layout/MobileBottomSheet";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/use-toast";
import { userMessageFromJson } from "@/lib/errors/user-message";
import type { BookSize } from "@/lib/db/types";
import {
  createSerialQueue,
  fetchJsonWithTimeout,
} from "@/lib/editor/async-gates";
import {
  decideLatestDoc,
  reloadEditorDoc,
  type SaveBlockReason,
} from "@/lib/editor/doc-sync";
import {
  createEditLockGate,
  decideNavigationAfterSave,
  interpretSaveResponse,
  LEAVE_WITHOUT_SAVING_CONFIRM,
  type SaveOutcome,
} from "@/lib/editor/edit-conflict";
import { isSelectionPanelVisible } from "@/lib/editor/panel-visibility";
import type { LoadDocResult } from "@/lib/fabric/load-guards";
import { useLeaveGuard } from "@/lib/hooks/use-leave-guard";
import { useRefreshOnUpload } from "@/lib/image/use-upload-refresh";
import type { TaggedFabricObject } from "@/lib/fabric/serialize";
import {
  buildDefaultCoverDoc,
  buildSpineText,
  calcCoverDimensions,
  isCoverFormatOutdated,
  SPINE_TEXT_MIN_MM,
} from "@/lib/layout/cover";
import { isPageDoc, PAGEDOC_VERSION, type PageDoc } from "@/lib/layout/types";
import { PROJECT_TITLE_PLACEHOLDER, editableProjectTitle } from "@/lib/projects/title";
import { cn } from "@/lib/utils";

import SpineTitleField from "./SpineTitleField";

export interface ProjectPhotoSummary {
  id: string;
  filename: string | null;
}

export interface CoverEditorProps {
  projectId: string;
  projectTitle: string;
  initialDoc: PageDoc;
  /** initialDoc 가 DB 에 저장된 게 아니라 buildDefaultCoverDoc 결과인 경우 true. */
  initialIsDefault: boolean;
  /** 저장된 cover_json 의 내용 버전(lib/editor/doc-version). PATCH baseVersion 기준. */
  initialVersion: string;
  initialPhotoUrls: Record<string, string>;
  bookSize: BookSize;
  pageCount: number;
  /** 사용자가 표지에 추가할 수 있는 프로젝트 사진 목록(앞쪽 N장). */
  projectPhotos: ProjectPhotoSummary[];
  /**
   * 결제 후 편집 잠금 안내(서버 페이지가 진입 시 판정). null 이면 편집 가능.
   * 값이 있으면 읽기 전용으로 열고 배너로 안내한다 — 저장 409 PROJECT_LOCKED 때 다시 토스트하지 않는다.
   */
  initialLockMessage: string | null;
}

const AUTOSAVE_DEBOUNCE_MS = 5000;

/** 미저장 상태에서 링크·새로고침으로 나갈 때의 확인 문구. */
const EDITOR_LEAVE_MESSAGE =
  "저장되지 않은 변경 사항이 있어요. 이 페이지를 나가면 최근 변경 사항이 사라져요.";

/** 저장 전 캔버스 로드·복원 대기 한도 — 이미지 로드가 멈춰도 저장·이동이 영원히 막히지 않게. */
const STAGE_IDLE_TIMEOUT_MS = 15_000;

/** 최신본 확인 GET 한도 — 저장 큐 안에서 돌기 때문에 멈추면 뒤따르는 저장·이동이 막힌다. */
const SYNC_FETCH_TIMEOUT_MS = 10_000;

const SAVE_BLOCKED_MESSAGE =
  "편집 화면의 일부 요소를 인식하지 못해 저장을 멈췄어요. 새로고침하면 마지막 저장본을 불러와요.";

const SAVE_BLOCK_MESSAGES: Record<SaveBlockReason, string> = {
  load_failed:
    "표지를 화면에 불러오지 못해 저장을 멈췄어요. 새로고침하면 마지막 저장본을 다시 불러와요.",
  server_doc_unreadable:
    "서버에 저장된 표지를 이 화면에서 읽을 수 없어 저장을 멈췄어요. 새로고침한 뒤 다시 편집해주세요.",
};

/** GET /api/cover 응답 중 최신본 동기화에 쓰는 필드. */
interface CoverLatestResponse {
  coverJson: unknown;
  isDefault: boolean;
  photoUrls: Record<string, string>;
  version: string;
}

/** 모바일 면 단위 편집 세그먼트. */
type CoverSegment = "back" | "spine" | "front" | "all";

const SEGMENTS: Array<{ id: CoverSegment; label: string }> = [
  { id: "back", label: "뒤표지" },
  { id: "spine", label: "책등" },
  { id: "front", label: "앞표지" },
  { id: "all", label: "전체" },
];

/**
 * 표지 에디터 클라이언트.
 *
 * 레이아웃:
 *   - 데스크탑: 좌측(템플릿 + 팔레트) / 중앙 캔버스 / 우측 SelectionPanel.
 *   - 모바일: 상단 헤더 / 면(앞·책등·뒤) 단위 확대 + 가로 스크롤 캔버스 / 하단 Toolbar.
 *
 * 저장:
 *   - 수동 + 5초 debounce 자동저장 토글.
 *   - PATCH /api/cover (baseVersion 동봉 — 서버가 더 새로우면 409, 최신본 재로드).
 *   - 저장은 한 줄로 직렬화하고, 캔버스 로드·복원이 끝난 뒤 직렬화한다.
 *   - 태그 없는 객체가 섞이면 저장을 중단한다(빈 표지 덮어쓰기 방지).
 *   - dirty 시 beforeunload guard + 클라이언트 네비게이션(주문/내지) 전 flush 저장.
 *   - 진입 직후 서버 최신본과 버전을 비교해, 라우터 캐시로 옛 문서가 올라왔으면 교체한다.
 *   - 409 PROJECT_LOCKED(결제 후 편집 잠금): 서버 안내를 한 번 보여주고 읽기 전용으로 전환한다
 *     (도구 숨김·자동저장 중단·dirty 해제로 이탈 경고 해제). 이후 저장은 서버 호출 없이 "locked".
 *   - 저장이 막히거나 실패한 채 이동하면 "저장하지 않고 이동" 확인으로 빠져나갈 수 있다.
 *
 * 책등 가이드는 CoverSpineGuide 가 캔버스 위 absolute 오버레이로 그린다.
 */
export default function CoverEditor({
  projectId,
  projectTitle,
  initialDoc,
  initialIsDefault,
  initialVersion,
  initialPhotoUrls,
  bookSize,
  pageCount,
  projectPhotos,
  initialLockMessage,
}: CoverEditorProps) {
  const router = useRouter();
  // 다른 화면에서 이어지는 업로드가 끝나면 표지용 사진 목록(projectPhotos)을 갱신한다 (P13 후속).
  useRefreshOnUpload(projectId);
  const stageRef = useRef<FabricStageHandle>(null);
  const [selection, setSelection] = useState<TaggedFabricObject | null>(null);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [autosave, setAutosave] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  /** 첫 캔버스 로드 + 최신본 확인 완료 시각 — 자동저장 재무장 트리거. */
  const [stageLoadedAt, setStageLoadedAt] = useState<number | null>(null);
  /** 결제 후 편집 잠금 — 한 번 잠기면 새로고침 전까지 읽기 전용(lib/editor/edit-conflict.ts). */
  const lockGateRef = useRef(createEditLockGate(initialLockMessage));
  const [lockMessage, setLockMessage] = useState<string | null>(initialLockMessage);
  const readOnly = lockMessage !== null;
  // 초기 doc 가 default(미저장) 면 dirty=true 로 시작 (자동저장이 작동하도록). 잠긴 포토북은 저장하지 않는다.
  // 로드 자체는 dirty 를 만들지 않으므로(FabricStage), 이것이 로드 시 저장이 필요한 유일한 경로다.
  const [dirty, setDirty] = useState(initialIsDefault && initialLockMessage === null);
  /** 서버 cover_json 기준 버전 — 저장 성공·최신본 재로드 때 갱신. */
  const baseVersionRef = useRef(initialVersion);
  /** 사용자 편집 순번 — 저장 중 편집이 있으면 dirty 를 유지한다. */
  const editSeqRef = useRef(0);
  const markDirty = useCallback(() => {
    // 읽기 전용이면 저장할 수 없는 변경이다 — dirty(자동저장·이탈 경고)를 만들지 않는다.
    if (lockGateRef.current.locked) return;
    editSeqRef.current += 1;
    setDirty(true);
  }, []);
  /** 책등 제목 입력칸 값 — 캔버스의 세로쓰기 텍스트와 맞춘다(null = 책등 텍스트 없음). */
  const [spineTitle, setSpineTitle] = useState<string | null>(null);
  const syncSpineTitle = useCallback(() => {
    setSpineTitle(stageRef.current?.getVerticalText() ?? null);
  }, []);
  /** 캔버스 편집·undo/redo — 저장 대상 표시 + 책등 제목 입력칸 동기화. */
  const handleStageModified = useCallback(() => {
    markDirty();
    syncSpineTitle();
  }, [markDirty, syncSpineTitle]);
  /** 책등 제목 입력 — 바로 책등에 세로로 반영(비우면 안내 문구, 인쇄 안 함). */
  const changeSpineTitle = useCallback((text: string) => {
    setSpineTitle(text);
    stageRef.current?.setVerticalText(text);
  }, []);
  /** 저장·최신본 확인 직렬화 — 동시에 나간 저장이 서로를 409 로 만들지 않게. */
  const saveQueueRef = useRef(createSerialQueue());
  const [error, setError] = useState<string | null>(null);
  const [toolSheet, setToolSheet] = useState<ToolbarTool | null>(null);
  const [photoSheetOpen, setPhotoSheetOpen] = useState(false);
  const [templateDialogOpen, setTemplateDialogOpen] = useState(false);
  const [photoPickerOpen, setPhotoPickerOpen] = useState(false);
  const [currentDoc, setCurrentDocState] = useState<PageDoc>(initialDoc);
  const [photoUrls, setPhotoUrlsState] =
    useState<Record<string, string>>(initialPhotoUrls);
  // 비동기 저장·재로드는 ref 를 읽는다. ref 는 **아래 커밋 함수에서만** 갱신한다.
  // 렌더에서 미러링(`ref.current = state`)하면 최신본 재로드 직후 렌더 전에 큐에서 실행된 저장이
  // 옛 크기·배경 메타 + 새 기준 버전으로 서버 최신 표지를 덮는다(lib/editor/doc-sync.ts).
  const currentDocRef = useRef<PageDoc>(initialDoc);
  const commitCurrentDoc = useCallback((next: PageDoc) => {
    currentDocRef.current = next;
    setCurrentDocState(next);
  }, []);
  const photoUrlsRef = useRef<Record<string, string>>(initialPhotoUrls);
  const commitPhotoUrls = useCallback((next: Record<string, string>) => {
    photoUrlsRef.current = next;
    setPhotoUrlsState(next);
  }, []);
  /** 저장을 서버 호출 없이 멈춘 사유(doc-sync SaveBlockReason). */
  const saveBlockRef = useRef<SaveBlockReason | null>(null);

  /**
   * 409 PROJECT_LOCKED → 읽기 전용 전환. 안내 토스트는 처음 잠길 때 한 번만(진입 배너로 이미 알렸으면 생략).
   * dirty 를 내려 자동저장 타이머와 beforeunload 경고를 끈다 — 저장할 수 없는 변경을 붙잡지 않는다.
   */
  const enterReadOnly = useCallback((message: string | null) => {
    const firstLock = lockGateRef.current.lock(message);
    const shown = lockGateRef.current.message;
    setLockMessage(shown);
    setDirty(false);
    setError(null);
    if (firstLock && shown) {
      toast({
        title: "수정할 수 없는 포토북이에요",
        description: shown,
        variant: "warning",
      });
    }
  }, []);
  // 서버 재렌더(router.refresh)가 새로 잠금을 알려주면 반영한다.
  useEffect(() => {
    if (initialLockMessage !== null) enterReadOnly(initialLockMessage);
  }, [enterReadOnly, initialLockMessage]);

  const [showGuide, setShowGuide] = useState(true);
  // 기본 제목 "Untitled" 는 입력칸을 비우고 한글 안내를 보여 준다(편집기 백로그 ④).
  const [title, setTitle] = useState(() => editableProjectTitle(projectTitle));
  const [titleSaving, setTitleSaving] = useState(false);
  const lastSavedTitleRef = useRef(editableProjectTitle(projectTitle));
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewPng, setPreviewPng] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  // dirty 저장 실패 상태로 미리보기 진행 중 — 모달 내부 배너로 알림.
  const [previewStale, setPreviewStale] = useState(false);
  // 첫 저장(책 완성) 축하 1회 — 이미 저장된 표지로 들어온 세션은 발화하지 않음.
  const celebratedRef = useRef(!initialIsDefault);

  // 모바일 뷰포트 감지 (md 미만) — 면 단위 편집/사진 시트 분기.
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // 모바일 면 단위 편집 상태 — 기본 앞표지 중심 뷰.
  const [coverSegment, setCoverSegment] = useState<CoverSegment>("front");
  const scrollBoxRef = useRef<HTMLDivElement>(null);
  const [stageBoxWidth, setStageBoxWidth] = useState<number | null>(null);
  /** 모바일 하단 sticky 도구막대 — 면 확대 시 캔버스가 이 아래로 가려지지 않게 높이를 잰다. */
  const mobileToolbarRef = useRef<HTMLDivElement | null>(null);

  // 표지 차원 (책등 두께 표시용)
  const dims = calcCoverDimensions({ bookSize, pageCount });
  const spineTooNarrow = dims.spineMm < SPINE_TEXT_MIN_MM;
  // 구버전(2배 폭) 규격으로 저장된 cover_json 감지 — 자동 변환 없이 배너로 안내.
  const legacyWidthMismatch = isCoverFormatOutdated({
    bookSize,
    pageCount,
    coverWidthMm: currentDoc.widthMm,
  });

  // 이탈 경고 — 하드 내비게이션(새로고침/탭 닫기) + 헤더 등 `<a>` 링크 소프트 내비게이션.
  // 에디터 자체 이동(flushAndNavigate)은 버튼 + router.push 라 이 가드를 거치지 않고 저장 후 이동한다.
  useLeaveGuard(dirty, EDITOR_LEAVE_MESSAGE);

  /** 라이브 캔버스를 현재 meta 기준 PageDoc 으로 직렬화. */
  const serializeLive = useCallback((): PageDoc | null => {
    const handle = stageRef.current;
    if (!handle) return null;
    const docMeta = currentDocRef.current;
    return handle.serialize({
      version: PAGEDOC_VERSION,
      bookSizeId: bookSize.id,
      pageNo: 0,
      layoutMode: "cover",
      widthMm: docMeta.widthMm,
      heightMm: docMeta.heightMm,
      bleedMm: 2,
      backgroundColor: docMeta.backgroundColor,
      backgroundImage: docMeta.backgroundImage,
    });
  }, [bookSize.id]);

  /**
   * 캔버스에 문서를 올린다. 실패해도 던지지 않고 false — 저장을 멈추고 새로고침을 안내한다
   * (캔버스가 문서를 반영하지 못한 채 저장하면 화면과 다른 내용·빈 표지가 서버를 덮는다).
   *
   * 저장 차단의 1차 방어는 FabricStage 가 로드 실패를 동기로 래치하는 것이다(serializeForSave
   * "load_failed") — 여기 catch 는 대기 중이던 저장보다 늦게 돌 수 있다. 차단 해제는 문서가 실제로
   * 반영된 "applied" 때만: 더 새 로드에 밀린 "superseded" 가 그 새 로드의 실패를 지우면 안 된다.
   */
  const loadIntoStage = useCallback(
    async (doc: PageDoc, urls: Record<string, string>): Promise<boolean> => {
      const handle = stageRef.current;
      if (!handle) return false;
      let result: LoadDocResult;
      try {
        result = await handle.loadDoc(doc, urls);
      } catch (err) {
        console.warn("[CoverEditor] 표지 캔버스 로드 실패", err);
        if (saveBlockRef.current === null) saveBlockRef.current = "load_failed";
        setError(SAVE_BLOCK_MESSAGES.load_failed);
        toast({
          title: "표지를 불러오지 못했어요",
          description: SAVE_BLOCK_MESSAGES.load_failed,
          variant: "destructive",
        });
        return false;
      }
      if (result === "skipped") return false;
      if (result === "applied" && saveBlockRef.current === "load_failed") {
        saveBlockRef.current = null;
        setError(null);
      }
      syncSpineTitle();
      return true;
    },
    [syncSpineTitle],
  );

  /**
   * 서버 최신 표지와 기준 버전을 맞춘다. 저장 큐 안에서만 호출할 것.
   *  - "stale": 진입 직후 확인. 라우터 캐시(staleTimes.dynamic)·뒤로가기로 저장 이전 문서가
   *    올라왔으면 최신본으로 교체한다(QA-2: 옛 문서가 자동저장으로 최신본을 덮던 문제).
   *  - "conflict": 저장이 409 로 거절됨 — 로컬 변경을 버리고 최신본을 올린다.
   * 버전이 같으면 아무것도 하지 않는다.
   */
  const syncWithServer = useCallback(
    async (reason: "stale" | "conflict"): Promise<void> => {
      const handle = stageRef.current;
      if (!handle) return;
      let data: CoverLatestResponse | undefined;
      try {
        const res = await fetchJsonWithTimeout(
          `/api/cover?projectId=${encodeURIComponent(projectId)}`,
          { cache: "no-store" },
          SYNC_FETCH_TIMEOUT_MS,
        );
        const json = res.body as {
          ok?: boolean;
          data?: CoverLatestResponse;
        } | null;
        data = res.ok && json?.ok ? json.data : undefined;
      } catch {
        data = undefined;
      }
      const decision = decideLatestDoc(
        data ? { version: data.version, doc: data.coverJson } : undefined,
        baseVersionRef.current,
        isPageDoc,
      );
      if (decision.kind === "unavailable") {
        // 진입 확인 실패는 조용히 넘긴다 — 저장 시 서버가 409 로 다시 막아준다.
        if (reason === "conflict") {
          setError("최신 표지를 불러오지 못했어요. 새로고침해주세요.");
        }
        return;
      }
      if (decision.kind === "up_to_date") return;
      if (decision.kind === "unreadable") {
        // 기준을 바꾸지 않으면 저장마다 409 가 반복된다 — 새로고침 전까지 저장을 멈춘다.
        saveBlockRef.current = "server_doc_unreadable";
        setError(SAVE_BLOCK_MESSAGES.server_doc_unreadable);
        toast({
          title: "저장을 멈췄어요",
          description: SAVE_BLOCK_MESSAGES.server_doc_unreadable,
          variant: "destructive",
        });
        return;
      }

      const editedBeforeSync = editSeqRef.current > 0;
      const latestPhotoUrls = data?.photoUrls ?? {};
      // 메타 커밋(동기) → 캔버스 로드 → 기준 버전 커밋. 큐에서 기다리던 저장이 렌더 전에 돌아도
      // 새 메타·새 기준을 함께 읽는다. 로드 실패 시 기준은 옛 값 그대로(저장은 409 로 막힌다).
      const result = await reloadEditorDoc({
        doc: decision.doc,
        version: decision.version,
        commitMeta: (doc) => {
          commitPhotoUrls({ ...photoUrlsRef.current, ...latestPhotoUrls });
          commitCurrentDoc(doc);
        },
        loadCanvas: (doc) => loadIntoStage(doc, photoUrlsRef.current),
        commitVersion: (version) => {
          baseVersionRef.current = version;
        },
        readEditSeq: () => editSeqRef.current,
      });
      if (!result.loaded) return;
      editSeqRef.current += 1;
      const isDefault = data?.isDefault === true;
      // 서버에도 표지가 없으면(기본값) 진입 때와 같이 자동저장 대상이다.
      // 로드를 기다리는 동안 추가한 객체는 캔버스에 보존됐다 — dirty 를 내리지 않는다.
      // 읽기 전용이면 어느 쪽도 저장 대상이 아니다.
      setDirty(!lockGateRef.current.locked && (isDefault || result.editedDuringLoad));
      if (!isDefault) celebratedRef.current = true;
      if (saveBlockRef.current === null) setError(null);
      // 자동저장 재무장 — dirty 가 true 로 유지되면 effect 가 다시 돌지 않는다.
      setStageLoadedAt(Date.now());
      // 로드 중 추가한 객체는 보존·저장되므로 "변경이 저장되지 않았다" 안내 조건에 넣지 않는다.
      if (reason === "conflict" || editedBeforeSync) {
        toast({
          title: "최신 표지를 불러왔어요",
          description:
            "다른 곳에서 먼저 저장된 내용이 있어 방금 변경은 저장되지 않았어요.",
          variant: "warning",
        });
      }
    },
    [commitCurrentDoc, commitPhotoUrls, loadIntoStage, projectId],
  );

  const save = useCallback(
    (): Promise<SaveOutcome> =>
      saveQueueRef.current.run(async (): Promise<SaveOutcome> => {
        const handle = stageRef.current;
        if (!handle) return "skipped";
        // 결제 후 편집 잠금 — 서버 호출 없이 끝낸다(안내는 잠길 때 한 번 했다).
        if (lockGateRef.current.locked) return "locked";
        // 템플릿 적용·undo 복원이 진행 중이면 끝난 캔버스를 저장한다.
        if (!(await handle.whenIdle(STAGE_IDLE_TIMEOUT_MS))) {
          setError("표지를 불러오는 중이라 저장하지 못했어요. 잠시 후 다시 시도해주세요.");
          return "failed";
        }
        const blockReason = saveBlockRef.current;
        if (blockReason !== null) {
          setError(SAVE_BLOCK_MESSAGES[blockReason]);
          toast({
            title: "저장을 멈췄어요",
            description: SAVE_BLOCK_MESSAGES[blockReason],
            variant: "destructive",
          });
          return "blocked";
        }
        const seq = editSeqRef.current;
        // 메타는 렌더가 아니라 커밋 시점에 갱신된 ref 에서 읽는다(최신본 재로드 직후 저장 대비).
        const docMeta = currentDocRef.current;
        const result = handle.serializeForSave({
          version: PAGEDOC_VERSION,
          bookSizeId: bookSize.id,
          pageNo: 0,
          layoutMode: "cover",
          widthMm: docMeta.widthMm,
          heightMm: docMeta.heightMm,
          bleedMm: 2,
          backgroundColor: docMeta.backgroundColor,
          backgroundImage: docMeta.backgroundImage,
        });
        if (!result.ok) {
          if (result.reason === "not_ready") return "skipped";
          // load_failed: 마지막 로드가 실패한 캔버스(FabricStage 래치) — 새로고침 전까지 멈춘다.
          // untagged_objects: 서버에 보내면 화면에 보이는 요소가 저장본에서 사라진다 — 덮어쓰기 금지.
          if (result.reason === "load_failed" && saveBlockRef.current === null) {
            saveBlockRef.current = "load_failed";
          }
          const blockedMessage =
            result.reason === "load_failed"
              ? SAVE_BLOCK_MESSAGES.load_failed
              : SAVE_BLOCKED_MESSAGE;
          setError(blockedMessage);
          toast({
            title: "저장을 멈췄어요",
            description: blockedMessage,
            variant: "destructive",
          });
          return "blocked";
        }
        const doc = result.doc;
        setSaving(true);
        setError(null);
        try {
          const res = await fetch(`/api/cover`, {
            method: "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              projectId,
              fabricJson: doc,
              baseVersion: baseVersionRef.current,
            }),
          });
          const json: unknown = await res.json().catch(() => null);
          const outcome = interpretSaveResponse(res.status, json);
          if (outcome.kind === "locked") {
            // 결제가 끝난 포토북 — 서버 안내를 한 번 보여주고 읽기 전용으로 전환(재시도·실패 토스트 없음).
            enterReadOnly(outcome.message);
            return "locked";
          }
          if (outcome.kind === "conflict") {
            // 조용히 덮어쓰지 않는다 — 최신본을 불러오고 알린다.
            await syncWithServer("conflict");
            return "conflict";
          }
          if (outcome.kind === "failed") {
            throw new Error(outcome.message ?? "표지 저장에 실패했어요.");
          }
          if (outcome.version) baseVersionRef.current = outcome.version;
          setSavedAt(Date.now());
          // 저장 요청 중 새 편집이 없을 때만 해제 — 있으면 dirty 유지해 다음 자동저장이 돈다.
          if (editSeqRef.current === seq) {
            setDirty(false);
            commitCurrentDoc(doc);
          }
          // 첫 저장 = 책 완성 순간 — 다음 행동(주문)을 1회 안내.
          if (!celebratedRef.current) {
            celebratedRef.current = true;
            toast({
              title: "책이 완성됐어요!",
              description: "표지까지 저장됐어요. 이제 주문할 수 있어요.",
              variant: "success",
            });
          }
          return "saved";
        } catch (e) {
          setError(e instanceof Error ? e.message : "표지 저장에 실패했어요.");
          return "failed";
        } finally {
          setSaving(false);
        }
      }),
    [bookSize.id, commitCurrentDoc, enterReadOnly, projectId, syncWithServer],
  );

  // 첫 캔버스 준비 시 doc 로드 — FabricStage 준비 완료 시 (lazy load 지원)
  const handleStageReady = useCallback(() => {
    void (async () => {
      // 로드하는 문서와 기준 버전·메타·사진 URL·미저장 여부를 **같은 props** 에서 맞춘다(PageEditor 와 같은 규약).
      // lazy 캔버스가 준비되기 전에 push→refresh 재렌더가 도착하면 props 는 새 값인데 ref·state(첫 렌더 값)는
      // 옛 값이라, 옛 문서를 옛 기준으로 올려 불필요한 재로드·"저장되지 않았어요" 안내가 나고, 최신본 확인이
      // 실패하면 옛 기준으로 저장해 거짓 409 가 났다.
      // onReady 는 캔버스 생성 시 1회뿐이고 그 전에는 저장이 돌지 않으므로(핸들 없음) 덮어써도 안전하다.
      baseVersionRef.current = initialVersion;
      commitPhotoUrls({ ...photoUrlsRef.current, ...initialPhotoUrls });
      commitCurrentDoc(initialDoc);
      if (!initialIsDefault) celebratedRef.current = true;
      setDirty(initialIsDefault && !lockGateRef.current.locked);
      try {
        // 실패하면 loadIntoStage 가 저장을 멈추고 안내한다(던지지 않는다).
        await loadIntoStage(initialDoc, photoUrlsRef.current);
        // 진입 직후 서버 최신본 확인 — 저장 큐에 넣어 자동저장과 섞이지 않게 한다.
        await saveQueueRef.current.run(() => syncWithServer("stale"));
      } catch (err) {
        console.warn("[CoverEditor] 진입 직후 표지 확인 실패", err);
      } finally {
        // 어떤 경우에도 재무장한다 — 빠지면 미저장 기본 표지의 자동저장이 다시 돌지 않는다.
        setStageLoadedAt(Date.now());
      }
    })();
  }, [
    commitCurrentDoc,
    commitPhotoUrls,
    initialDoc,
    initialIsDefault,
    initialPhotoUrls,
    initialVersion,
    loadIntoStage,
    syncWithServer,
  ]);

  // 자동 저장 debounce.
  // savedAt 의존 포함: 저장 중 편집(dirty 유지)된 경우 저장 완료 후 타이머를 재무장한다.
  // stageLoadedAt 의존 포함: 미저장 기본 표지(dirty 로 시작)의 첫 자동저장이 lazy 캔버스 준비 전에
  // 돌아 skipped 되면 다시 돌지 않았다 — 첫 로드가 끝나면 재무장한다.
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!dirty || !autosave || readOnly) return;
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => {
      void save();
    }, AUTOSAVE_DEBOUNCE_MS);
    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
  }, [dirty, autosave, readOnly, save, savedAt, stageLoadedAt]);

  // 수동 저장 — 대기 중인 자동저장 타이머를 먼저 끈다. 끄지 않으면 수동 저장이 끝난 직후
  // 타이머가 같은 내용을 한 번 더 PATCH 했다(무해하지만 중복 요청, 런북 백로그 "표지 PATCH 2회").
  // 저장 중 새 편집이 있으면 dirty 가 유지돼 savedAt 갱신으로 effect 가 타이머를 다시 건다.
  const saveNow = useCallback(() => {
    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }
    return save();
  }, [save]);

  // 클라이언트 네비게이션 전 dirty flush — 저장하지 못하면 확인을 받는다 (편집 무음 유실 방지).
  const flushAndNavigate = useCallback(
    async (href: string) => {
      if (dirty && !lockGateRef.current.locked) {
        const outcome = await saveNow();
        const decision = decideNavigationAfterSave(outcome);
        // stay: 최신본 재로드·읽기 전용 전환 안내가 방금 떴다 — 확인한 뒤 다시 누르면 이동한다.
        if (decision === "stay") return;
        // confirm_discard: 차단(blocked)은 새로고침 전까지 풀리지 않는다 — 확인 없이 멈추면 화면에 갇힌다.
        if (
          decision === "confirm_discard" &&
          !window.confirm(LEAVE_WITHOUT_SAVING_CONFIRM)
        ) {
          return;
        }
      }
      // 저장 뒤 목적지가 최신 서버 렌더를 보여주게 하는 순서: push → refresh.
      // (근거: Next 14.2.35 shared/lib/router/action-queue.js dispatchAction. Next 16 은
      //  prefetch/캐시 체계를 개편했으므로 순서 의미는 E2E 로 재확인한다 — 순서 자체는 유지)
      //  - 예전 순서(refresh → push)는 대기 중인 REFRESH 가 뒤이은 NAVIGATE 에 의해
      //    discarded 되어 결과가 버려졌다 → staleTimes.dynamic=30 캐시가 그대로 재생(QA-2·QA-3).
      //  - push 를 먼저 하면 REFRESH 는 NAVIGATE 뒤에 큐잉되어 이동 완료 후 실행된다.
      //    refresh-reducer 가 **목적지** 트리를 다시 받아오고 prefetchCache 를 비우므로,
      //    캐시된 옛 화면이 잠깐 보이더라도 곧 최신 서버 렌더로 교체된다.
      //  - 에디터 목적지는 props 를 첫 로드에만 쓰므로 진입 시 syncWithServer 가 함께 막는다.
      router.push(href);
      router.refresh();
    },
    [dirty, router, saveNow],
  );

  const onToolPick = useCallback((tool: ToolbarTool) => {
    if (tool === "image") {
      setPhotoSheetOpen(true);
      return;
    }
    // lg 이상은 우측 속성 패널이 항상 보인다 — 하단 시트를 열지 않고 텍스트만 추가해 패널에서 편집한다
    // (같은 패널 이중 표시·시트가 캔버스를 가림 — 편집기 백로그 ③). 책등·뒷표지 글은 좌측 패널에 있다.
    if (tool === "text" && isSelectionPanelVisible()) {
      const handle = stageRef.current;
      const sel = handle?.getSelection();
      if (handle && (!sel || sel.oType !== "text")) {
        handle.addText();
        markDirty();
      }
      return;
    }
    setToolSheet(tool);
  }, [markDirty]);

  // 사진 추가 — 실패 시 signed URL 재발급 1회 재시도 후 토스트.
  const addProjectPhoto = useCallback(
    async (photoId: string) => {
      const url = photoUrlsRef.current[photoId];
      if (!url) return;
      try {
        await stageRef.current?.addPhoto(photoId, url);
      } catch {
        // signed URL 만료(1시간) 가능성 — 재발급 후 1회 재시도.
        try {
          const res = await fetch(
            `/api/cover?projectId=${encodeURIComponent(projectId)}`,
          );
          const json = (await res.json()) as {
            ok: boolean;
            data?: { photoUrls: Record<string, string> };
          };
          const fresh =
            res.ok && json.ok && json.data
              ? json.data.photoUrls[photoId]
              : undefined;
          if (!fresh) throw new Error("photo url refresh failed");
          commitPhotoUrls({
            ...photoUrlsRef.current,
            ...json.data?.photoUrls,
          });
          await stageRef.current?.addPhoto(photoId, fresh);
        } catch {
          toast({
            description:
              "사진을 불러오지 못했어요. 잠시 후 다시 시도해주세요.",
            variant: "destructive",
          });
          return;
        }
      }
      markDirty();
      setPhotoSheetOpen(false);
    },
    [commitPhotoUrls, markDirty, projectId],
  );

  // 뒷표지에 글 추가 — 뒷표지 영역 중앙에 텍스트 박스 자동 배치
  const addBackCoverText = useCallback(() => {
    // FabricStage.addText 는 캔버스 중앙에 추가. 후처리로 좌측(뒷표지) 중앙 이동.
    stageRef.current?.addText({
      text: "뒷표지에 한 줄",
      fontSizePt: 12,
    });
    // 마지막 추가 객체의 left 를 뒷표지 중앙 mm 으로 옮김
    const handle = stageRef.current;
    if (!handle) return;
    const sel = handle.getSelection();
    if (!sel) return;
    // mm → px (PREVIEW_DPI) 직접 계산
    const dpi = PREVIEW_DPI;
    const bleedMm = 2;
    const cxMm = bleedMm + dims.bookWidthMm / 2; // 뒤표지 중앙 (bleed 포함 캔버스 좌표)
    const cyMm = bleedMm + dims.totalHeightMm / 2;
    const cxPx = (cxMm * dpi) / 25.4;
    const cyPx = (cyMm * dpi) / 25.4;
    sel.set({ left: cxPx, top: cyPx });
    sel.canvas?.fire("object:modified", { target: sel });
    sel.canvas?.requestRenderAll();
    markDirty();
  }, [dims, markDirty]);

  // 제목 인라인 저장
  async function persistTitle(next: string) {
    const clean = next.trim();
    if (clean.length === 0 || clean === lastSavedTitleRef.current) {
      setTitle(lastSavedTitleRef.current);
      return;
    }
    setTitleSaving(true);
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: clean }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        error?: { message: string };
      };
      if (!res.ok || !json.ok) {
        throw new Error(userMessageFromJson(json, "제목을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.", res.status));
      }
      lastSavedTitleRef.current = clean;
      setTitle(clean);
    } catch {
      setTitle(lastSavedTitleRef.current);
    } finally {
      setTitleSaving(false);
    }
  }

  // 템플릿 다이얼로그 열기 — 미저장 편집도 추출에 반영되도록 라이브 캔버스로 doc 갱신.
  const openTemplateDialog = useCallback(() => {
    const live = serializeLive();
    if (live) commitCurrentDoc(live);
    setTemplateDialogOpen(true);
  }, [commitCurrentDoc, serializeLive]);

  const onApplyTemplate = useCallback(
    (next: PageDoc) => {
      commitCurrentDoc(next);
      void loadIntoStage(next, photoUrlsRef.current);
      // 로드는 dirty 를 만들지 않는다 — 템플릿 적용은 저장 대상이므로 명시적으로 표시.
      markDirty();
    },
    [commitCurrentDoc, loadIntoStage, markDirty],
  );

  // 구버전 규격 문서 재생성 — 라이브 캔버스에서 사진/제목 추출 후 새 규격으로 재빌드.
  const regenerateCover = useCallback(() => {
    const source = serializeLive() ?? currentDocRef.current;
    const firstPhoto = source.objects.find((o) => o.type === "photo");
    const firstPhotoId =
      firstPhoto && firstPhoto.type === "photo"
        ? firstPhoto.photoId
        : source.backgroundImage?.photoId;
    let extractedTitle = "";
    let maxPt = -Infinity;
    for (const obj of source.objects) {
      if (obj.type === "text" && obj.text && obj.fontSizePt > maxPt) {
        maxPt = obj.fontSizePt;
        extractedTitle = obj.text;
      }
    }
    const next = buildDefaultCoverDoc({
      bookSize,
      pageCount,
      title: extractedTitle || title,
      photoId: firstPhotoId,
    });
    commitCurrentDoc(next);
    // 규격(폭)이 바뀌면 FabricStage 가 캔버스를 새로 만들고 이 문서를 다시 올린다.
    void loadIntoStage(next, photoUrlsRef.current);
    // 로드는 dirty 를 만들지 않는다 — 재생성 결과는 저장 대상이므로 명시적으로 표시.
    markDirty();
    toast({
      description: "새 규격으로 표지를 다시 만들었어요. 확인 후 저장해주세요.",
      variant: "success",
    });
  }, [
    bookSize,
    commitCurrentDoc,
    loadIntoStage,
    markDirty,
    pageCount,
    serializeLive,
    title,
  ]);

  // 폰트 픽 — 텍스트 선택 시 fontFamily 변경, 없으면 새 텍스트 추가 (데스크탑/모바일 공용).
  const applyFontPick = useCallback((family: string) => {
    const sel = stageRef.current?.getSelection();
    if (sel && sel.oType === "text") {
      const tb = sel as unknown as {
        set: (a: { fontFamily: string }) => void;
        canvas?: { fire: (n: string, o: object) => void };
      };
      tb.set({ fontFamily: family });
      tb.canvas?.fire("object:modified", { target: sel });
      markDirty();
    } else {
      stageRef.current?.addText({ fontFamily: family });
      markDirty();
    }
  }, [markDirty]);

  // 배경 픽 — 캔버스 적용 + PageDoc.backgroundImage 메타 갱신 (저장/PDF 반영).
  const applyBackgroundPick = useCallback((url: string) => {
    stageRef.current?.setBackground({ type: "resource", url });
    commitCurrentDoc({
      ...currentDocRef.current,
      backgroundImage: { url, cropMode: "cover", opacity: 1 },
    });
    markDirty();
  }, [commitCurrentDoc, markDirty]);

  // 책등 텍스트 자동 추가 — 세로쓰기, 제목은 안내 문구(고객이 입력해야 인쇄)
  const addSpineText = useCallback(async () => {
    if (spineTooNarrow) {
      toast({
        title: "책등이 좁아요",
        description: `책등이 ${SPINE_TEXT_MIN_MM}mm 미만이라 텍스트가 잘릴 수 있어요. 페이지 수를 늘려보세요.`,
        variant: "warning",
      });
      return;
    }
    const obj = buildSpineText({
      text: title,
      spineMm: dims.spineMm,
      bookHeightMm: dims.bookHeightMm,
      bookLeftMm: dims.bookWidthMm,
      bookTopMm: 0,
    });
    if (!obj) return;
    await stageRef.current?.pasteLayoutObject(obj, {});
    markDirty();
    syncSpineTitle();
    toast({ description: "책등 텍스트를 추가했어요.", variant: "success" });
  }, [dims, markDirty, spineTooNarrow, syncSpineTitle, title]);

  // 3D 미리보기 열기 — 자동저장 후 서버 PNG 미리보기 요청
  const openPreview = useCallback(async () => {
    setPreviewOpen(true);
    setPreviewError(null);
    setPreviewLoading(true);
    setPreviewPng(null);
    setPreviewStale(false);

    // dirty 면 먼저 저장 (서버 미리보기는 저장된 cover_json 기반)
    if (dirty && !lockGateRef.current.locked) {
      const outcome = await saveNow();
      // 저장 실패 시 마지막 저장본으로 진행 — 모달 내부 배너로 알림.
      // conflict 는 최신 저장본을 불러왔으므로 화면과 미리보기가 일치한다.
      // locked 는 저장본이 곧 인쇄본이고 읽기 전용 안내가 떴다 — "다시 저장해주세요" 배너는 틀린 안내다.
      if (decideNavigationAfterSave(outcome) === "confirm_discard") {
        setPreviewStale(true);
      }
    }

    try {
      const res = await fetch(`/api/cover/preview`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ projectId }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: { pngDataUrl: string };
        error?: { message: string };
      };
      if (!res.ok || !json.ok || !json.data) {
        throw new Error(userMessageFromJson(json, "미리보기를 만들지 못했어요. 잠시 후 다시 시도해 주세요.", res.status));
      }
      setPreviewPng(json.data.pngDataUrl);
    } catch (e) {
      setPreviewError(e instanceof Error ? e.message : "미리보기 생성 실패");
    } finally {
      setPreviewLoading(false);
    }
  }, [dirty, projectId, saveNow]);

  // 모바일 면 단위 확대 — 선택 면이 화면 폭을 채우도록 캔버스 컨테이너 폭을 넓히고
  // 가로 스크롤로 해당 면 중앙에 정렬한다. (FabricStage 는 부모 폭에 fit)
  useEffect(() => {
    const box = scrollBoxRef.current;
    if (!box) return;
    if (!isMobile || coverSegment === "all") {
      // 렌더 중 파생(null)으로 바꾸면 전체→면 전환 시 이전 면의 폭이 한 프레임 남아
      // FabricStage 리사이즈(150ms debounce)·스크롤 정렬 타이밍이 달라진다. 편집 화면
      // 레이아웃 동작 불변을 우선해 effect 안 초기화를 유지한다(후속 검토 대상).
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 위 사유(레이아웃 타이밍 보존)
      setStageBoxWidth(null);
      return;
    }
    const totalMm = currentDoc.widthMm + 4; // bleed 2mm 양쪽 포함 캔버스 폭
    const visibleMm =
      coverSegment === "spine"
        ? Math.max(dims.spineMm + 24, 36)
        : dims.bookWidthMm + 8;
    const containerW = box.clientWidth;
    if (!containerW || visibleMm <= 0 || totalMm <= 0) return;
    // FabricStage maxFitScale(=SEGMENT_MAX_FIT_SCALE)까지 업스케일 허용 —
    // 책등처럼 좁은 면도 화면 폭을 채워 편집 가능(벡터 렌더라 선명도 유지).
    const maxWidthPx =
      ((totalMm * PREVIEW_DPI) / 25.4) * SEGMENT_MAX_FIT_SCALE;
    // 높이 상한 — 선택 면이 화면 폭을 채우면 앞·뒤표지처럼 세로가 긴 면은 캔버스 높이가
    // 뷰포트를 넘어 하단 sticky 도구막대에 가려졌다(390×844 실측). 페이지 맨 위 기준으로
    // "캔버스 위 영역 + 도구막대"를 뺀 높이 안에 들어오도록 폭을 줄인다(면 양옆이 조금 보인다).
    const totalHMm = currentDoc.heightMm + 4; // bleed 포함 캔버스 높이
    const boxTopInDoc = box.getBoundingClientRect().top + window.scrollY;
    const toolbarH = mobileToolbarRef.current?.offsetHeight ?? 0;
    const availH = Math.max(240, window.innerHeight - boxTopInDoc - toolbarH - 8);
    // 책등은 좁은 글자를 편집하려고 화면 폭까지 확대하는 용도라(세로 스크롤 감수) 상한을 걸지 않는다.
    const heightCapW =
      coverSegment === "spine" ? Number.POSITIVE_INFINITY : availH * (totalMm / totalHMm);
    const width = Math.min(containerW * (totalMm / visibleMm), maxWidthPx, heightCapW);
    setStageBoxWidth(width);

    const centerTrimMm =
      coverSegment === "back"
        ? dims.bookWidthMm / 2
        : coverSegment === "spine"
          ? dims.bookWidthMm + dims.spineMm / 2
          : dims.bookWidthMm + dims.spineMm + dims.bookWidthMm / 2;
    const frac = (2 + centerTrimMm) / totalMm;
    // FabricStage 리사이즈 debounce(150ms) 이후 스크롤 — 확대 완료 시점에 정렬.
    const t = setTimeout(() => {
      box.scrollTo({
        left: Math.max(0, frac * width - box.clientWidth / 2),
        behavior: "smooth",
      });
    }, 200);
    return () => clearTimeout(t);
  }, [isMobile, coverSegment, currentDoc.widthMm, currentDoc.heightMm, dims.bookWidthMm, dims.spineMm]);

  return (
    <div className="flex min-h-dvh flex-col">
      {/* 상단 헤더 — 모바일(md 미만)은 2줄로 고정: ① 뒤로 + 단계 ② 제목 + [더보기·저장·다음].
          예전엔 버튼 4개가 줄바꿈되며 3줄 이상으로 늘어 캔버스 높이를 잡아먹었다. */}
      <header className="sticky top-0 z-30 flex flex-wrap items-center gap-2 border-b bg-background/95 px-3 py-2 backdrop-blur-sm md:px-6">
        <Button
          variant="ghost"
          size="sm"
          className="px-3 md:px-6"
          onClick={() => void flushAndNavigate(`/editor/${projectId}`)}
        >
          ← 내지 편집
        </Button>
        <StepIndicator step={3} />
        {/* 모바일 줄바꿈 — 제목·버튼을 다음 줄로 */}
        <div aria-hidden className="basis-full md:hidden" />

        <label htmlFor="cover-title" className="sr-only">
          포토북 제목
        </label>
        <input
          id="cover-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={(e) => void persistTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              (e.currentTarget as HTMLInputElement).blur();
            }
          }}
          placeholder={PROJECT_TITLE_PLACEHOLDER}
          maxLength={80}
          disabled={titleSaving || readOnly}
          aria-label="포토북 제목"
          className="ml-1 min-w-0 max-w-48 flex-1 truncate bg-transparent text-sm font-semibold outline-hidden placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-ring sm:max-w-md md:text-base"
        />

        {/* flex-wrap + min-w-0 — 375px 에서 버튼 4개(443px)가 한 줄로 고정돼 레이아웃 뷰포트가
            455px 로 넓어지고 페이지 전체가 가로 스크롤됐다. 줄바꿈을 허용해 폭 안에 둔다. */}
        <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2">
          {/* 모바일 — 보조 동작(템플릿·3D 미리보기)은 더보기 메뉴로 접어 저장·다음과 한 줄에 둔다. */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="px-2.5 md:hidden"
                aria-label="표지 도구 더보기"
              >
                <MoreHorizontal className="size-4" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            {/* 메뉴가 닫힌 다음 틱에 모달을 연다 — Radix 드롭다운·다이얼로그 포커스 경합 방지(ProjectsClient 와 동일). */}
            <DropdownMenuContent align="end">
              {readOnly ? null : (
                <DropdownMenuItem
                  onSelect={() => window.setTimeout(openTemplateDialog, 0)}
                >
                  기본 템플릿 적용
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                onSelect={() => window.setTimeout(() => void openPreview(), 0)}
              >
                <Eye className="size-4" aria-hidden />
                3D 미리보기
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {readOnly ? null : (
            <Button
              variant="outline"
              size="sm"
              className="hidden md:inline-flex"
              onClick={openTemplateDialog}
            >
              기본 템플릿 적용
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            className="hidden md:inline-flex"
            onClick={() => void openPreview()}
            aria-label="3D 미리보기 열기"
          >
            <Eye className="size-4" aria-hidden />
            <span className="ml-1">3D 미리보기</span>
          </Button>

          {readOnly ? null : (
            <label className="hidden items-center gap-2 text-xs text-muted-foreground md:flex">
              <input
                type="checkbox"
                checked={autosave}
                onChange={(e) => setAutosave(e.target.checked)}
              />
              자동 저장
            </label>
          )}
          <Button
            onClick={() => void saveNow()}
            disabled={saving || readOnly}
            size="sm"
            variant="gradient"
            className="px-3 md:px-6"
          >
            <Save className="size-4" aria-hidden />
            {readOnly
              ? "읽기 전용"
              : saving
                ? "저장 중…"
                : dirty
                  ? "저장"
                  : "저장됨"}
          </Button>
          <Button
            variant="coral"
            size="sm"
            className="px-3 md:px-6"
            disabled={saving}
            onClick={() => void flushAndNavigate(`/order/${projectId}`)}
            aria-label="다음: 주문"
          >
            다음: 주문
          </Button>
        </div>
        <div className="basis-full text-xs text-muted-foreground">
          <span>책등 {dims.spineMm.toFixed(2)}mm · 페이지 {pageCount}p</span>
          {/* 인쇄 규격 상세는 데스크톱만 — 모바일은 한 줄을 넘겨 캔버스 높이를 줄였다. 구분점도 함께 숨긴다. */}
          <span className="hidden md:inline">
            {" · "}총 폭 {dims.totalWidthMm.toFixed(1)}mm × 높이 {dims.totalHeightMm.toFixed(1)}mm
          </span>
          {savedAt ? (
            <span className="ml-2">
              · 마지막 저장 {new Date(savedAt).toLocaleTimeString("ko-KR")}
            </span>
          ) : null}
          {error ? (
            <span className="ml-2 text-destructive" role="alert">
              {error}
            </span>
          ) : null}
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-3 p-3 md:flex-row md:gap-4 md:p-6">
        {/* 좌측 — 도구 + 팔레트 (데스크탑). 읽기 전용이면 편집 도구를 두지 않는다. */}
        {readOnly ? null : (
        <aside
          aria-label="도구 / 리소스"
          className={cn("hidden md:flex md:w-56 lg:w-72 md:shrink-0 md:flex-col md:gap-3")}
        >
          <Toolbar
            onPick={onToolPick}
            onUndo={() => stageRef.current?.undo()}
            onRedo={() => stageRef.current?.redo()}
            onDelete={() => stageRef.current?.remove()}
            canUndo={canUndo}
            canRedo={canRedo}
            hasSelection={Boolean(selection)}
            mobile={false}
          />
          <div className="space-y-2 rounded-lg border bg-white/40 p-2">
            <SpineTitleField
              value={spineTitle}
              placeholder={title || "제목"}
              disabled={readOnly}
              onChange={changeSpineTitle}
            />
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={addBackCoverText}
            >
              뒷표지에 글 추가
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => void addSpineText()}
              disabled={spineTooNarrow}
              title={
                spineTooNarrow
                  ? `책등이 ${SPINE_TEXT_MIN_MM}mm 미만이라 텍스트가 잘릴 수 있어요.`
                  : "책등에 세로 제목 텍스트를 추가합니다."
              }
            >
              책등 텍스트 추가
              {spineTooNarrow ? (
                <span className="ml-1 text-[10px] text-muted-foreground">
                  (너무 좁아요)
                </span>
              ) : null}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => setPhotoSheetOpen(true)}
              disabled={projectPhotos.length === 0}
            >
              표지에 사진 추가
            </Button>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={showGuide}
                onChange={(e) => setShowGuide(e.target.checked)}
              />
              영역 가이드 표시
            </label>
          </div>
          <div className="min-h-0 flex-1 rounded-lg border bg-white/40 p-2">
            <ResourcePalette
              initialTab={
                toolSheet === "background"
                  ? "background"
                  : toolSheet === "clipart"
                    ? "clipart"
                    : "font"
              }
              onPickFont={applyFontPick}
              onPickClipart={(url, resourceId) => {
                void stageRef.current?.addClipart(url, resourceId);
                markDirty();
              }}
              onPickBackground={applyBackgroundPick}
            />
          </div>
        </aside>
        )}

        {/* 중앙 — Stage + 가이드 오버레이 */}
        {/* min-w-0 — flex 자식의 기본 min-width:auto 가 캔버스 폭을 강제해 md(768~1100px)에서
            3단 레이아웃이 가로로 넘치고 우측 속성 패널이 화면 밖으로 밀렸다. 0 으로 두면
            FabricStage 가 wrapper.clientWidth 에 맞춰 축소된다. */}
        {/* 레이아웃 <main> 안이라 랜드마크 중복을 피해 section 으로 둔다. */}
        <section aria-label="편집 캔버스" className="flex min-h-0 min-w-0 flex-1 flex-col items-center justify-start gap-3">
          <ReadOnlyNotice message={lockMessage} />
          {legacyWidthMismatch && !readOnly ? (
            <div
              role="alert"
              className="w-full rounded-lg border border-amber-300/60 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <p className="font-medium">표지 규격이 갱신되었어요</p>
              <p className="mt-1">
                이 표지는 이전 규격(
                {currentDoc.widthMm.toFixed(1)}mm)으로 만들어져 현재 인쇄 규격(
                {dims.totalWidthMm.toFixed(1)}mm)과 달라요. 새 규격으로 다시
                만들면 첫 사진과 제목은 이어져요.
              </p>
              <Button
                size="sm"
                variant="outline"
                className="mt-2"
                onClick={regenerateCover}
              >
                새 규격으로 다시 만들기
              </Button>
            </div>
          ) : null}

          {/* 모바일 — 면 단위 편집 세그먼트 */}
          <div
            role="group"
            aria-label="표지 편집 영역 선택"
            className="flex w-full items-center gap-1 md:hidden"
          >
            {SEGMENTS.map((s) => (
              <Button
                key={s.id}
                type="button"
                size="sm"
                variant={coverSegment === s.id ? "default" : "outline"}
                className="min-h-11 flex-1"
                aria-pressed={coverSegment === s.id}
                onClick={() => setCoverSegment(s.id)}
              >
                {s.label}
              </Button>
            ))}
          </div>

          {/* 모바일에선 선택한 면(앞·책등·뒤)을 화면 폭에 맞춰 확대하고 가로 스크롤로 이동. */}
          <div ref={scrollBoxRef} className="relative w-full overflow-x-auto">
            <div
              className={cn(
                "relative inline-block min-w-full",
                // 데스크톱(면 단위 확대 아님): inline-block 이 스프레드 원폭(868px)으로 늘어나
                // FabricStage 가 축소되지 않고 박스 안 가로 스크롤로 남았다(1524px 미만 전부).
                // max-w-full 로 박스 폭에 fit. 모바일 면 확대는 inline width 가 박스를 넘어야 한다.
                stageBoxWidth === null && "max-w-full",
              )}
              style={stageBoxWidth !== null ? { width: stageBoxWidth } : undefined}
            >
              <FabricStage
                ref={stageRef}
                widthMm={currentDoc.widthMm}
                heightMm={currentDoc.heightMm}
                bleedMm={2}
                dpi={PREVIEW_DPI}
                maxFitScale={
                  isMobile && coverSegment !== "all" ? SEGMENT_MAX_FIT_SCALE : 1
                }
                onSelectionChange={setSelection}
                onModified={handleStageModified}
                onHistoryChange={(u, r) => {
                  setCanUndo(u);
                  setCanRedo(r);
                }}
                onReady={handleStageReady}
                readOnly={readOnly}
              />
              {showGuide ? (
                <CoverSpineGuide
                  dims={dims}
                  pageCount={pageCount}
                  visible={showGuide}
                />
              ) : null}
            </div>
          </div>
        </section>

        {/* 우측 (lg 이상) — SelectionPanel */}
        {readOnly ? null : (
          <aside
            aria-label="속성"
            // lg 미만(768~1023px)에서는 숨긴다 — 캔버스 폭 확보. 그 구간의 속성 편집은 좌측 Toolbar
            // "텍스트/레이어" → MobileBottomSheet(SelectionPanel) 공통 경로가 맡는다(2026-10-05).
            className="hidden lg:block lg:w-72 lg:shrink-0"
          >
            <SelectionPanel
              selection={selection}
              dpi={PREVIEW_DPI}
              onChange={markDirty}
              onReplacePhoto={() => setPhotoPickerOpen(true)}
            />
          </aside>
        )}
      </div>

      {/* 하단 (모바일) — Toolbar (safe-area 패딩 포함) */}
      {readOnly ? null : (
        <div
          ref={mobileToolbarRef}
          className="sticky bottom-0 z-20 border-t bg-background/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-sm md:hidden"
        >
          <Toolbar
            mobile
            onPick={onToolPick}
            onUndo={() => stageRef.current?.undo()}
            onRedo={() => stageRef.current?.redo()}
            onDelete={() => stageRef.current?.remove()}
            canUndo={canUndo}
            canRedo={canRedo}
            hasSelection={Boolean(selection)}
          />
        </div>
      )}

      {/* 모바일 툴 바텀시트 */}
      <MobileBottomSheet
        open={toolSheet !== null}
        onOpenChange={(o) => !o && setToolSheet(null)}
        title={
          toolSheet === "text"
            ? "텍스트"
            : toolSheet === "clipart"
              ? "클립아트"
              : toolSheet === "background"
                ? "배경"
                : "레이어"
        }
      >
        {toolSheet === "text" ? (
          selection ? (
            <SelectionPanel
              selection={selection}
              dpi={PREVIEW_DPI}
              onChange={markDirty}
              onReplacePhoto={() => setPhotoPickerOpen(true)}
            />
          ) : (
            <div className="space-y-2">
              <Button
                variant="outline"
                className="min-h-11 w-full"
                onClick={() => {
                  stageRef.current?.addText();
                  markDirty();
                  setToolSheet(null);
                }}
              >
                텍스트 추가
              </Button>
              <SpineTitleField
                value={spineTitle}
                placeholder={title || "제목"}
                disabled={readOnly}
                onChange={changeSpineTitle}
              />
              <Button
                variant="outline"
                className="min-h-11 w-full"
                onClick={() => {
                  addBackCoverText();
                  setToolSheet(null);
                }}
              >
                뒷표지에 글 추가
              </Button>
              <Button
                variant="outline"
                className="min-h-11 w-full"
                onClick={() => {
                  void addSpineText();
                  setToolSheet(null);
                }}
                disabled={spineTooNarrow}
              >
                책등 텍스트 추가
                {spineTooNarrow ? (
                  <span className="ml-1 text-[10px] text-muted-foreground">
                    (너무 좁아요)
                  </span>
                ) : null}
              </Button>
              <label className="flex min-h-11 items-center gap-2 text-sm text-muted-foreground">
                <input
                  type="checkbox"
                  checked={showGuide}
                  onChange={(e) => setShowGuide(e.target.checked)}
                  className="size-4 rounded border-input"
                />
                영역 가이드 표시
              </label>
            </div>
          )
        ) : toolSheet === "clipart" || toolSheet === "background" ? (
          <ResourcePalette
            initialTab={toolSheet}
            onPickFont={(family) => {
              applyFontPick(family);
              setToolSheet(null);
            }}
            onPickClipart={(url, resourceId) => {
              void stageRef.current?.addClipart(url, resourceId);
              markDirty();
              setToolSheet(null);
            }}
            onPickBackground={(url) => {
              applyBackgroundPick(url);
              setToolSheet(null);
            }}
          />
        ) : toolSheet === "layer" ? (
          <div className="space-y-2">
            <Button
              variant="outline"
              className="w-full"
              onClick={() => stageRef.current?.bringForward()}
              disabled={!selection}
            >
              앞으로 보내기
            </Button>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => stageRef.current?.sendBackward()}
              disabled={!selection}
            >
              뒤로 보내기
            </Button>
          </div>
        ) : null}
      </MobileBottomSheet>

      {/* 사진 추가 — 모바일: 바텀시트 / 데스크탑: 중앙 다이얼로그 */}
      {isMobile ? (
        <MobileBottomSheet
          open={photoSheetOpen}
          onOpenChange={setPhotoSheetOpen}
          title="표지에 사진 추가"
          description={
            projectPhotos.length === 0
              ? "포토북에 사진이 없어요."
              : "포토북 사진 중에서 선택하세요."
          }
        >
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {projectPhotos.map((p) => {
              // 재렌더로 새로 들어온 사진은 아직 state 에 URL 이 없다 — 서버가 함께 내려준 URL 로 보여 준다.
              const url = photoUrls[p.id] ?? initialPhotoUrls[p.id];
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    className="block aspect-square w-full overflow-hidden rounded-md border border-border bg-card"
                    onClick={() => void addProjectPhoto(p.id)}
                    aria-label={p.filename ?? p.id}
                  >
                    {url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={url}
                        alt={p.filename ?? ""}
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    ) : (
                      <span className="block size-full bg-muted/40" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </MobileBottomSheet>
      ) : (
        <PhotoPickerDialog
          open={photoSheetOpen}
          onOpenChange={setPhotoSheetOpen}
          currentProjectId={projectId}
          title="표지에 사진 추가"
          description="표지에 올릴 사진을 선택하세요."
          onPick={async (photoId, url) => {
            await stageRef.current?.addPhoto(photoId, url);
            commitPhotoUrls({ ...photoUrlsRef.current, [photoId]: url });
            markDirty();
          }}
          onNavigateToUpload={() =>
            flushAndNavigate(`/upload?projectId=${projectId}`)
          }
        />
      )}

      {/* 표지 템플릿 변경 다이얼로그 */}
      <CoverTemplateDialog
        open={templateDialogOpen}
        onOpenChange={setTemplateDialogOpen}
        doc={currentDoc}
        bookSize={bookSize}
        pageCount={pageCount}
        onApply={onApplyTemplate}
      />

      {/* 사진 선택 / 교체 */}
      <PhotoPickerDialog
        open={photoPickerOpen}
        onOpenChange={setPhotoPickerOpen}
        currentProjectId={projectId}
        title="사진 교체"
        description="현재 선택된 사진을 다른 사진으로 교체합니다."
        onPick={async (photoId, url) => {
          const handle = stageRef.current;
          if (!handle) return;
          await handle.replacePhoto(photoId, url);
          markDirty();
          toast({ description: "사진 교체 완료", variant: "success" });
        }}
        onNavigateToUpload={() =>
          flushAndNavigate(`/upload?projectId=${projectId}`)
        }
      />

      {/* 3D 미리보기 다이얼로그 — Radix (포커스 트랩/ESC/스크롤 락/포커스 복귀) */}
      <DialogPrimitive.Root open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
          <DialogPrimitive.Content
            className={cn(
              "fixed left-1/2 top-1/2 z-50 w-[min(94vw,720px)] -translate-x-1/2 -translate-y-1/2",
              "max-h-[90dvh] overflow-y-auto",
              "rounded-xl border border-border bg-background p-5 shadow-soft-lg",
            )}
          >
            <div className="flex items-start justify-between gap-3 pb-3">
              <div>
                <DialogPrimitive.Title className="text-base font-semibold">
                  표지 3D 미리보기
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="mt-1 text-sm text-muted-foreground">
                  실제 인쇄/제본 후의 입체 형태를 근사로 보여줘요.
                </DialogPrimitive.Description>
              </div>
              <DialogPrimitive.Close
                aria-label="닫기"
                className="relative -mt-1 inline-flex size-9 items-center justify-center rounded-md text-muted-foreground after:absolute after:-inset-1 after:content-[''] hover:bg-accent"
              >
                <X className="size-5" />
              </DialogPrimitive.Close>
            </div>

            {previewStale ? (
              <div
                role="alert"
                className="mb-3 rounded-md border border-amber-300/60 bg-amber-50 p-2.5 text-sm text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200"
              >
                저장에 실패해 마지막 저장본으로 미리보기를 보여드려요. 닫고 다시
                저장해주세요.
              </div>
            ) : null}

            <div className="flex min-h-[360px] items-center justify-center overflow-hidden rounded-lg bg-linear-to-br/srgb from-coral-50/40 via-amber-50/30 to-sky-50/40 dark:from-coral-950/20 dark:via-amber-950/20 dark:to-sky-950/20">
              {previewLoading ? (
                <div className="text-sm text-muted-foreground" role="status">
                  미리보기를 그리는 중…
                </div>
              ) : previewError ? (
                <div className="text-sm text-destructive" role="alert">
                  {previewError}
                </div>
              ) : (
                <Cover3DPreview
                  coverPng={previewPng ?? undefined}
                  bookWidthMm={dims.bookWidthMm}
                  bookHeightMm={dims.bookHeightMm}
                  spineMm={dims.spineMm}
                  pageCount={pageCount}
                />
              )}
            </div>

            <div className="mt-3 flex items-center justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => void openPreview()}
                disabled={previewLoading}
              >
                다시 그리기
              </Button>
              <DialogPrimitive.Close asChild>
                <Button size="sm" variant="gradient">
                  닫기
                </Button>
              </DialogPrimitive.Close>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}
