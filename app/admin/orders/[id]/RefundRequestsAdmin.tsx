"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import type { RefundRequest } from "@/lib/db/types";
import {
  REFUND_CATEGORY_LABEL,
  REFUND_KIND_LABEL,
  REFUND_REASON_MAX,
  REFUND_REQUEST_STATUS_LABEL,
} from "@/lib/orders/refund-request";

export type AdminRefundRequestView = Pick<
  RefundRequest,
  "id" | "kind" | "category" | "reason" | "status" | "admin_note" | "created_at" | "resolved_at"
>;

const DT = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

/**
 * 관리자 주문 상세 — 고객 환불·불량 신청 처리 (UX P8).
 *   - 전액 환불: 아래 '액션'의 기존 환불 버튼 — 주문이 환불되면 DB 트리거가 신청을 '처리 완료'로 닫는다.
 *   - 처리 완료(환불 없이 재제작 등) / 처리 불가(사유 필수): POST /api/admin/refund-requests/:id.
 *   답변은 고객 주문 상세에 그대로 보인다.
 */
export default function RefundRequestsAdmin({ requests }: { requests: AdminRefundRequestView[] }) {
  return (
    <ul className="space-y-3">
      {requests.map((r) => (
        <RequestItem key={r.id} r={r} />
      ))}
    </ul>
  );
}

function RequestItem({ r }: { r: AdminRefundRequestView }) {
  const router = useRouter();
  const { toast } = useToast();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<null | "approve" | "reject">(null);
  const noteId = useId();

  async function resolve(action: "approve" | "reject") {
    if (busy) return;
    if (action === "reject" && note.trim().length === 0) {
      toast({ variant: "destructive", title: "처리 불가 사유를 입력하세요." });
      return;
    }
    setBusy(action);
    try {
      const res = await fetch(`/api/admin/refund-requests/${r.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, note: note.trim() || undefined }),
      });
      const json = (await res.json().catch(() => null)) as
        | { ok?: boolean; error?: { message?: string } }
        | null;
      if (!res.ok || !json?.ok) throw new Error(json?.error?.message ?? `HTTP ${res.status}`);
      toast({ variant: "success", title: action === "approve" ? "처리 완료로 닫았습니다." : "처리 불가로 닫았습니다." });
    } catch (e) {
      toast({ variant: "destructive", title: "처리 실패", description: e instanceof Error ? e.message : "알 수 없는 오류" });
    } finally {
      setBusy(null);
      router.refresh();
    }
  }

  return (
    <li className={"rounded-xl border p-3 " + (r.status === "requested" ? "border-amber-400 bg-amber-50/60 dark:bg-amber-950/30" : "")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-medium">
          {REFUND_KIND_LABEL[r.kind]} · {REFUND_CATEGORY_LABEL[r.category]}
        </span>
        <span className="text-xs font-medium">{REFUND_REQUEST_STATUS_LABEL[r.status]}</span>
      </div>
      <p className="mt-1 whitespace-pre-wrap wrap-break-word">{r.reason}</p>
      <p className="mt-1 text-xs tabular-nums text-muted-foreground">
        신청 {DT.format(new Date(r.created_at))}
        {r.resolved_at ? ` · 처리 ${DT.format(new Date(r.resolved_at))}` : ""}
      </p>
      {r.admin_note ? (
        <p className="mt-2 whitespace-pre-wrap wrap-break-word rounded-lg bg-muted px-3 py-2">
          <span className="font-medium">답변</span> {r.admin_note}
        </p>
      ) : null}

      {r.status === "requested" ? (
        <div className="mt-3 space-y-2">
          <p className="text-xs text-muted-foreground">
            {r.kind === "pre_production"
              ? "제작 전 환불 신청 — 아래 '액션'의 환불 버튼으로 전액 환불하면 이 신청은 자동으로 '처리 완료'가 됩니다. 이미 제작을 시작했다면 사유를 적어 '처리 불가'로 닫으세요."
              : "불량·사고 신청 — 전액 환불은 '액션'의 환불 버튼(제작 이후라 정책 예외 확인 필요). 재제작 등 다른 방법으로 해결했으면 내용을 적고 '처리 완료'로 닫으세요."}
          </p>
          <label htmlFor={noteId} className="sr-only">
            고객에게 보일 답변
          </label>
          <textarea
            id={noteId}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={REFUND_REASON_MAX}
            rows={2}
            disabled={busy !== null}
            placeholder="고객에게 보일 답변 (처리 불가는 필수)"
            className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          />
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" disabled={busy !== null} onClick={() => void resolve("approve")}>
              {busy === "approve" ? "처리 중…" : "처리 완료 (환불 없이)"}
            </Button>
            <Button type="button" size="sm" variant="destructive" disabled={busy !== null} onClick={() => void resolve("reject")}>
              {busy === "reject" ? "처리 중…" : "처리 불가"}
            </Button>
          </div>
        </div>
      ) : null}
    </li>
  );
}
