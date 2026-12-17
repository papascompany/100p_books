"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";

import { useConfirm } from "@/components/admin/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { adminFetch } from "@/lib/admin/client/admin-fetch";

export default function BookSizeRowActions({
  id,
  active,
}: {
  id: string;
  active: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = React.useState(false);
  const [confirm, confirmDialog] = useConfirm();

  const toggle = async () => {
    setBusy(true);
    try {
      const r = await adminFetch(`/api/admin/book-sizes/${id}`, { method: "PATCH", json: { active: !active } });
      if (!r.ok) {
        toast({ variant: "destructive", title: "변경 실패", description: r.message });
      } else {
        toast({
          variant: "success",
          title: active ? "비활성화 완료" : "활성화 완료",
        });
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    const ok = await confirm({
      title: "책 사이즈를 삭제할까요?",
      description: "되돌릴 수 없어요. 사용 중인 사이즈는 삭제되지 않으니 그때는 비활성으로 바꿔 주세요.",
      confirmLabel: "삭제",
      destructive: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      const r = await adminFetch(`/api/admin/book-sizes/${id}`, { method: "DELETE" });
      if (!r.ok) {
        toast({ variant: "destructive", title: "삭제 실패", description: r.message });
      } else {
        toast({ variant: "success", title: "삭제 완료" });
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex justify-end gap-1">
      <Button
        size="sm"
        variant="ghost"
        onClick={toggle}
        disabled={busy}
        type="button"
      >
        {active ? "비활성" : "활성"}
      </Button>
      <Button asChild size="sm" variant="outline">
        <Link href={`/admin/book-sizes/${id}`}>편집</Link>
      </Button>
      <Button
        size="sm"
        variant="ghost"
        className="text-destructive hover:text-destructive"
        onClick={remove}
        disabled={busy}
        type="button"
      >
        삭제
      </Button>
      {confirmDialog}
    </div>
  );
}
