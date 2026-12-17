"use client";

import * as React from "react";

import { useConfirm } from "@/components/admin/ConfirmDialog";
import ResourceDeleteDialog from "@/components/admin/ResourceDeleteDialog";
import UploadDropzone from "@/components/admin/UploadDropzone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { adminFetch } from "@/lib/admin/client/admin-fetch";
import type { Resource, ResourceType } from "@/lib/db/types";

type Item = Resource;

const ACCEPT: Record<ResourceType, string> = {
  font: ".ttf,.otf,.woff2",
  clipart: ".svg,.png,image/svg+xml,image/png",
  background: ".jpg,.jpeg,.png,image/jpeg,image/png",
};

const MAX: Record<ResourceType, number> = {
  font: 5 * 1024 * 1024,
  clipart: 2 * 1024 * 1024,
  background: 10 * 1024 * 1024,
};

interface SignResponse {
  ok: boolean;
  data: { resourceId: string; storageKey: string; uploadUrl: string; token: string };
  error?: { message?: string };
}

function putWithProgress(
  url: string,
  file: File,
  onProgress: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url, true);
    xhr.setRequestHeader("content-type", file.type || "application/octet-stream");
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) onProgress(Math.round((ev.loaded / ev.total) * 100));
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new Error(`storage PUT ${xhr.status}`));
    xhr.onerror = () => reject(new Error("network"));
    xhr.onabort = () => reject(new Error("abort"));
    xhr.send(file);
  });
}

export default function ResourcesClient({ type }: { type: ResourceType }) {
  const { toast } = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const [items, setItems] = React.useState<Item[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  // 업로드 폼 state
  const [name, setName] = React.useState("");
  const [file, setFile] = React.useState<File | null>(null);
  // 폰트 메타
  const [family, setFamily] = React.useState("");
  const [weight, setWeight] = React.useState("400");
  const [style, setStyle] = React.useState("normal");
  const [licenseName, setLicenseName] = React.useState("");
  const [licenseUrl, setLicenseUrl] = React.useState("");
  // 클립아트 메타
  const [category, setCategory] = React.useState("");
  // 배경 메타
  const [description, setDescription] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [progress, setProgress] = React.useState<number | null>(null);
  const [resetSig, setResetSig] = React.useState(0);

  // 사용중 삭제 다이얼로그 state
  const [pendingDelete, setPendingDelete] = React.useState<{
    item: Item;
    usage: { usedInPages: number; usedInCovers: number } | null;
  } | null>(null);
  const [deleteBusy, setDeleteBusy] = React.useState(false);

  // 조회 본체 — 선행 로딩 표시 없이 응답만 반영한다(effect·핸들러 공용). state 반영은
  // promise 콜백에서만 한다(react-hooks/set-state-in-effect 는 await 경계를 보지 않는다).
  const runFetch = React.useCallback(
    () =>
      (async () => {
        const r = await fetch(`/api/admin/resources?type=${type}`, {
          cache: "no-store",
        });
        const j = await r.json();
        if (!j?.ok) throw new Error(j?.error?.message ?? "조회 실패");
        return j.data.items as Item[];
      })()
        .then((items) => {
          setItems(items);
          setErr(null);
        })
        .catch((e: unknown) => {
          setErr(e instanceof Error ? e.message : String(e));
        })
        .finally(() => {
          setLoading(false);
        }),
    [type],
  );

  // 조회 조건이 바뀌면 렌더 중에 로딩 표시를 켠다 — effect 안 동기 setState
  // (react-hooks/set-state-in-effect) 대신 React 권장 '렌더 중 상태 조정' 패턴.
  // 첫 렌더에서도 여기서 켜진다(기존: 마운트 effect 가 켬).
  const queryKey = JSON.stringify([type]);
  const [requestedKey, setRequestedKey] = React.useState<string | null>(null);
  if (requestedKey !== queryKey) {
    setRequestedKey(queryKey);
    setLoading(true);
  }

  React.useEffect(() => {
    void runFetch();
  }, [runFetch]);

  // 이벤트 핸들러용 수동 재조회 — 로딩 표시 후 조회.
  const refresh = React.useCallback(() => {
    setLoading(true);
    return runFetch();
  }, [runFetch]);

  const resetForm = () => {
    setName("");
    setFile(null);
    setFamily("");
    setWeight("400");
    setStyle("normal");
    setLicenseName("");
    setLicenseUrl("");
    setCategory("");
    setDescription("");
    setResetSig((n) => n + 1);
  };

  const failToast = (message?: string) =>
    toast({
      variant: "destructive",
      title: "업로드 실패",
      description: message ?? "알 수 없는 오류",
    });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast({ variant: "destructive", title: "파일을 선택하세요." });
      return;
    }
    if (!name.trim()) {
      toast({ variant: "destructive", title: "이름을 입력하세요." });
      return;
    }
    let meta: Record<string, unknown> = {};
    if (type === "font") {
      if (!family.trim() || !licenseName.trim()) {
        toast({
          variant: "destructive",
          title: "필수 항목 누락",
          description: "폰트 family / 라이선스 이름은 필수입니다.",
        });
        return;
      }
      meta = {
        family: family.trim(),
        weight,
        style,
        licenseName: licenseName.trim(),
        ...(licenseUrl.trim() ? { licenseUrl: licenseUrl.trim() } : {}),
      };
    } else if (type === "clipart") {
      meta = category.trim() ? { category: category.trim() } : {};
    } else if (type === "background") {
      meta = description.trim() ? { description: description.trim() } : {};
    }

    setBusy(true);
    try {
      // 1) 서명 업로드 토큰 발급 (파일 본문은 Next 함수를 거치지 않는다 — Vercel 4.5MB 제한)
      const signRes = await fetch("/api/admin/resources/upload-url", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          type,
          filename: file.name,
          size: file.size,
          mime: file.type,
        }),
      });
      const signJson = (await signRes.json().catch(() => null)) as SignResponse | null;
      if (!signRes.ok || !signJson?.ok) {
        failToast(signJson?.error?.message);
        return;
      }
      const { resourceId, uploadUrl } = signJson.data;

      // 2) Storage 로 직접 PUT (진행률 표시)
      try {
        await putWithProgress(uploadUrl, file, setProgress);
      } catch {
        failToast("스토리지 업로드에 실패했습니다. 네트워크를 확인하고 다시 시도하세요.");
        return;
      }

      // 3) finalize — 서버가 객체·크기·형식을 재검증하고 DB 에 등록
      const r = await fetch("/api/admin/resources", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          type,
          resourceId,
          filename: file.name,
          name: name.trim(),
          meta,
        }),
      });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j?.ok) {
        failToast(j?.error?.message);
        return;
      }
      toast({ variant: "success", title: "업로드 완료" });
      resetForm();
      await refresh();
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  const toggleActive = async (item: Item) => {
    const r = await adminFetch(`/api/admin/resources/${item.id}`, {
      method: "PATCH",
      json: { active: !item.active },
    });
    if (!r.ok) {
      toast({ variant: "destructive", title: "변경 실패", description: r.message });
      return;
    }
    toast({
      variant: "success",
      title: item.active ? "비활성화 완료" : "활성화 완료",
    });
    refresh();
  };

  const remove = async (item: Item) => {
    const ok = await confirm({
      title: `'${item.name}'을(를) 삭제할까요?`,
      description: "편집기에서 더 이상 고를 수 없게 돼요. 이미 쓰고 있는 포토북이 있으면 다음 단계에서 알려 드려요.",
      confirmLabel: "삭제",
      destructive: true,
    });
    if (!ok) return;
    const r = await adminFetch(`/api/admin/resources/${item.id}`, { method: "DELETE" });
    if (!r.ok && r.status === 409 && r.code === "RESOURCE_IN_USE") {
      // 사용중 — 다이얼로그로 후속 결정
      const det = (r.details ?? {}) as {
        usedInPages?: number;
        usedInCovers?: number;
      };
      setPendingDelete({
        item,
        usage: {
          usedInPages: det.usedInPages ?? 0,
          usedInCovers: det.usedInCovers ?? 0,
        },
      });
      return;
    }
    if (!r.ok) {
      toast({ variant: "destructive", title: "삭제 실패", description: r.message });
      return;
    }
    toast({ variant: "success", title: "삭제 완료" });
    refresh();
  };

  const deactivatePending = async () => {
    if (!pendingDelete) return;
    setDeleteBusy(true);
    try {
      const r = await fetch(`/api/admin/resources/${pendingDelete.item.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ active: false }),
      });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j?.ok) {
        toast({
          variant: "destructive",
          title: "비활성화 실패",
          description: j?.error?.message ?? "알 수 없는 오류",
        });
        return;
      }
      toast({
        variant: "success",
        title: "비활성화 완료",
        description: "사용자 에디터에서 더 이상 노출되지 않습니다.",
      });
      setPendingDelete(null);
      await refresh();
    } finally {
      setDeleteBusy(false);
    }
  };

  const forceDeletePending = async () => {
    if (!pendingDelete) return;
    setDeleteBusy(true);
    try {
      const r = await fetch(
        `/api/admin/resources/${pendingDelete.item.id}?force=true`,
        { method: "DELETE" },
      );
      const j = await r.json().catch(() => null);
      if (!r.ok || !j?.ok) {
        toast({
          variant: "destructive",
          title: "강제 삭제 실패",
          description: j?.error?.message ?? "알 수 없는 오류",
        });
        return;
      }
      toast({
        variant: "warning",
        title: "강제 삭제 완료",
        description: "PDF 재생성 시 기본값으로 대체됩니다.",
      });
      setPendingDelete(null);
      await refresh();
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[400px,1fr]">
      {/* 업로드 폼 */}
      <form
        onSubmit={submit}
        className="rounded-2xl border bg-card p-5 shadow-soft"
      >
        <h2 className="text-base font-semibold">새로 업로드</h2>
        <div className="mt-3 space-y-3">
          <Field label="이름">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              required
            />
          </Field>

          <UploadDropzone
            accept={ACCEPT[type]}
            maxSizeBytes={MAX[type]}
            label="파일을 끌어다 놓거나 클릭"
            hint={`최대 ${(MAX[type] / 1024 / 1024).toFixed(0)}MB`}
            onFile={setFile}
            resetSignal={resetSig}
          />

          {type === "font" ? (
            <>
              <Field label="font-family (필수)">
                <Input
                  value={family}
                  onChange={(e) => setFamily(e.target.value)}
                  required
                />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="weight">
                  <Input
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                  />
                </Field>
                <Field label="style">
                  <Input
                    value={style}
                    onChange={(e) => setStyle(e.target.value)}
                  />
                </Field>
              </div>
              <Field label="라이선스 이름 (필수)">
                <Input
                  value={licenseName}
                  onChange={(e) => setLicenseName(e.target.value)}
                  required
                />
              </Field>
              <Field label="라이선스 URL">
                <Input
                  value={licenseUrl}
                  onChange={(e) => setLicenseUrl(e.target.value)}
                  type="url"
                />
              </Field>
            </>
          ) : null}

          {type === "clipart" ? (
            <Field label="카테고리">
              <Input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="예: 자연 / 도형 / 음식"
              />
            </Field>
          ) : null}

          {type === "background" ? (
            <Field label="설명 (한 줄)">
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={120}
              />
            </Field>
          ) : null}

          <Button
            type="submit"
            disabled={busy || !file}
            variant="gradient"
            className="w-full"
          >
            {busy ? (progress !== null ? `업로드 중… ${progress}%` : "업로드 중…") : "업로드"}
          </Button>
        </div>
      </form>

      {/* 리스트 */}
      <section>
        <header className="mb-2 flex items-baseline justify-between">
          <h2 className="text-base font-semibold">
            등록 리소스 {items.length > 0 ? `(${items.length})` : ""}
          </h2>
          <button
            type="button"
            onClick={refresh}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            새로고침
          </button>
        </header>

        {err ? (
          <p className="text-sm text-destructive">불러오기 실패: {err}</p>
        ) : null}

        {loading ? (
          <p className="text-sm text-muted-foreground">불러오는 중…</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground">등록된 리소스가 없습니다.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((it) => (
              <li
                key={it.id}
                className="rounded-2xl border bg-card p-4 shadow-soft"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="truncate font-medium">{it.name}</h3>
                  <span
                    className={
                      "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium " +
                      (it.active
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-zinc-200 text-zinc-700")
                    }
                  >
                    {it.active ? "활성" : "비활성"}
                  </span>
                </div>
                <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground">
                  {it.storage_key}
                </p>
                {it.meta ? (
                  <pre className="mt-2 max-h-20 overflow-hidden whitespace-pre-wrap break-all rounded bg-muted/40 p-2 text-[11px] text-muted-foreground">
                    {JSON.stringify(it.meta, null, 0)}
                  </pre>
                ) : null}
                <div className="mt-3 flex justify-end gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => toggleActive(it)}
                  >
                    {it.active ? "비활성" : "활성"}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() => remove(it)}
                  >
                    삭제
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ResourceDeleteDialog
        open={pendingDelete !== null}
        onOpenChange={(o) => {
          if (!o) setPendingDelete(null);
        }}
        resourceName={pendingDelete?.item.name ?? ""}
        usage={pendingDelete?.usage ?? null}
        busy={deleteBusy}
        onDeactivate={deactivatePending}
        onForceDelete={forceDeletePending}
      />
      {confirmDialog}
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-xs font-medium">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
