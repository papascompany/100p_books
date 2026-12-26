"use client";

import { useRouter } from "next/navigation";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { adminFetch } from "@/lib/admin/client/admin-fetch";
import type { PrintJobStatus } from "@/lib/db/types";
import { IN_HOUSE_CARRIER_OPTIONS } from "@/lib/orders/carriers";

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

/**
 * 인쇄 완료 → 바로 출고. 주문 전이 API(in_production → shipped)를 그대로 쓴다 — 고객 발송 메일·감사 로그도 같다.
 * 택배사는 자사 출고 두 곳(CJ대한통운·로젠택배)만. 그 밖의 택배사는 주문 상세의 송장 입력에서.
 */
export function ShipOrderForm({ orderId, orderNumber }: { orderId: string; orderNumber: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = React.useState(false);
  const [carrier, setCarrier] = React.useState<string>(IN_HOUSE_CARRIER_OPTIONS[0]?.value ?? "cj");
  const [trackingNo, setTrackingNo] = React.useState("");
  const inputId = React.useId();

  const ship = async (e: React.FormEvent) => {
    e.preventDefault();
    const no = trackingNo.trim();
    if (!no) return;
    setBusy(true);
    try {
      const r = await adminFetch(`/api/admin/orders/${orderId}/transition`, {
        method: "POST",
        json: { to: "shipped", trackingNo: no, trackingCarrier: carrier },
      });
      if (!r.ok) {
        toast({ variant: "destructive", title: "발송 처리 실패", description: r.message });
        return;
      }
      toast({ variant: "success", title: "발송 처리했어요", description: `${orderNumber} · 고객에게 발송 안내 메일이 나가요.` });
      setTrackingNo("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={ship} className="flex flex-wrap items-center gap-2" aria-label={`${orderNumber} 발송 처리`}>
      <select
        value={carrier}
        onChange={(e) => setCarrier(e.target.value)}
        disabled={busy}
        aria-label="택배사"
        className="h-9 rounded-md border border-input bg-background px-2 text-sm"
      >
        {IN_HOUSE_CARRIER_OPTIONS.map((c) => (
          <option key={c.value} value={c.value}>
            {c.label}
          </option>
        ))}
      </select>
      <label htmlFor={inputId} className="sr-only">
        송장번호
      </label>
      <Input
        id={inputId}
        value={trackingNo}
        onChange={(e) => setTrackingNo(e.target.value)}
        placeholder="송장번호"
        inputMode="numeric"
        autoComplete="off"
        maxLength={60}
        disabled={busy}
        className="h-9 w-40"
      />
      <Button type="submit" size="sm" variant="coral" disabled={busy || !trackingNo.trim()}>
        발송
      </Button>
    </form>
  );
}

export function PrintSheetButton() {
  return (
    <Button size="sm" variant="coral" onClick={() => window.print()} className="print:hidden">
      인쇄하기
    </Button>
  );
}
