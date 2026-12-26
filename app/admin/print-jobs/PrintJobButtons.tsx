"use client";

import { useRouter } from "next/navigation";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { adminFetch } from "@/lib/admin/client/admin-fetch";
import type { PrintJobStatus } from "@/lib/db/types";

/** 작업 지시 단계 버튼 — 한 칸 진행이 주 버튼, 되돌리기는 작은 버튼. */
const NEXT: Partial<Record<PrintJobStatus, { to: "accepted" | "printed"; label: string }>> = {
  queued: { to: "accepted", label: "접수" },
  accepted: { to: "printed", label: "인쇄 완료" },
};
const BACK: Partial<Record<PrintJobStatus, { to: "queued" | "accepted"; label: string }>> = {
  accepted: { to: "queued", label: "대기로" },
  printed: { to: "accepted", label: "접수로" },
};

export function PrintJobStepButtons({ id, status }: { id: string; status: PrintJobStatus }) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = React.useState(false);

  const move = async (to: "queued" | "accepted" | "printed", label: string) => {
    setBusy(true);
    try {
      const r = await adminFetch(`/api/admin/print-jobs/${id}`, { method: "POST", json: { to } });
      if (!r.ok) {
        toast({ variant: "destructive", title: `${label} 실패`, description: r.message });
        return;
      }
      toast({ variant: "success", title: `${label} 처리했어요` });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const next = NEXT[status];
  const back = BACK[status];
  return (
    <div className="flex flex-wrap items-center gap-2">
      {next ? (
        <Button size="sm" variant="coral" disabled={busy} onClick={() => move(next.to, next.label)}>
          {next.label}
        </Button>
      ) : null}
      {back ? (
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => move(back.to, back.label)}>
          {back.label}
        </Button>
      ) : null}
    </div>
  );
}

export function CreatePrintJobButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = React.useState(false);

  const create = async () => {
    setBusy(true);
    try {
      const r = await adminFetch(`/api/admin/orders/${orderId}/print-job`, { method: "POST" });
      if (!r.ok) {
        toast({ variant: "destructive", title: "작업 지시 생성 실패", description: r.message });
        return;
      }
      toast({ variant: "success", title: "작업 지시를 만들었어요" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button size="sm" variant="outline" disabled={busy} onClick={create}>
      작업 지시 만들기
    </Button>
  );
}

export function PrintSheetButton() {
  return (
    <Button size="sm" variant="coral" onClick={() => window.print()} className="print:hidden">
      인쇄하기
    </Button>
  );
}
