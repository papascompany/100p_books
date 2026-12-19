"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * 공용 확인 다이얼로그 (UX P11 관리자 → 12-19 사용자 화면까지) — `window.confirm` 대체.
 *
 *   const [confirm, confirmDialog] = useConfirm();
 *   if (!(await confirm({ title: "삭제할까요?", confirmLabel: "삭제", destructive: true }))) return;
 *   ...
 *   return <>{...}{confirmDialog}</>;
 *
 * 브라우저 기본 confirm 과 달리 화면 디자인·다크 모드·포커스 트랩을 따르고, 무엇이 바뀌는지 본문으로 설명할 수 있다.
 */

export interface ConfirmOptions {
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

interface Pending extends ConfirmOptions {
  resolve: (ok: boolean) => void;
}

export function useConfirm(): [(opts: ConfirmOptions) => Promise<boolean>, React.ReactElement] {
  const [pending, setPending] = React.useState<Pending | null>(null);

  const confirm = React.useCallback(
    (opts: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        setPending((prev) => {
          prev?.resolve(false); // 겹쳐 열면 이전 것은 취소로 끝낸다.
          return { ...opts, resolve };
        });
      }),
    [],
  );

  const close = React.useCallback((ok: boolean) => {
    setPending((prev) => {
      prev?.resolve(ok);
      return null;
    });
  }, []);

  const element = (
    <Dialog open={pending !== null} onOpenChange={(open) => (!open ? close(false) : undefined)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{pending?.title ?? ""}</DialogTitle>
          {pending?.description ? (
            <DialogDescription className="whitespace-pre-line">{pending.description}</DialogDescription>
          ) : null}
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => close(false)}>
            {pending?.cancelLabel ?? "취소"}
          </Button>
          <Button
            variant={pending?.destructive ? "destructive" : "default"}
            onClick={() => close(true)}
            autoFocus
          >
            {pending?.confirmLabel ?? "확인"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  return [confirm, element];
}
