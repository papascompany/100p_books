"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import type { RefundRequest, RefundRequestCategory } from "@/lib/db/types";
import { userMessageFromJson } from "@/lib/errors/user-message";
import {
  REFUND_CATEGORY_LABEL,
  REFUND_KIND_LABEL,
  REFUND_REASON_MAX,
  REFUND_REQUEST_STATUS_LABEL,
  type RefundRequestEligibility,
} from "@/lib/orders/refund-request";

export type RefundRequestView = Pick<
  RefundRequest,
  "id" | "kind" | "category" | "reason" | "status" | "admin_note" | "created_at" | "resolved_at"
>;

const DT = new Intl.DateTimeFormat("ko-KR", {
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Seoul",
});

const STATUS_STYLE: Record<RefundRequestView["status"], string> = {
  requested: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  rejected: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200",
};

interface Props {
  orderId: string;
  eligibility: RefundRequestEligibility;
  /** 이 주문의 신청 — 최신순. */
  requests: RefundRequestView[];
}

/**
 * 주문 상세의 환불·불량 신청 영역 (UX P8, 관리자 승인 방식).
 *   - 처리 대기 신청이 있으면 그 상태만 보여 주고 새 신청 버튼은 숨긴다(주문당 1건 — DB 유니크와 같다).
 *   - 지난 신청(처리 완료·불가)은 관리자 답변과 함께 보여 준다.
 *   - 신청 가능 여부는 서버가 lib/orders/refund-request.ts 로 계산해 내려 준다(라우트도 같은 함수로 재판정).
 */
export default function RefundRequestPanel({ orderId, eligibility, requests }: Props) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [category, setCategory] = useState<RefundRequestCategory | null>(null);
  const [reason, setReason] = useState("");
  const reasonId = useId();
  const groupId = useId();

  const openRequest = requests.find((r) => r.status === "requested") ?? null;
  const canRequest = eligibility.kind !== "none" && !openRequest;
  const closedMessage =
    eligibility.kind === "none" && eligibility.reason === "window_closed" ? eligibility.message : null;

  if (requests.length === 0 && !canRequest && !closedMessage) return null;

  const kindLabel = eligibility.kind === "none" ? null : REFUND_KIND_LABEL[eligibility.kind];
  const trimmed = reason.trim();
  const canSubmit = !!category && trimmed.length > 0 && trimmed.length <= REFUND_REASON_MAX && !busy;

  async function submit() {
    if (!canSubmit || !category) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/orders/${orderId}/refund-request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, reason: trimmed }),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean } | null;
      if (!res.ok || !json?.ok) {
        throw new Error(userMessageFromJson(json, "신청을 접수하지 못했어요.", res.status));
      }
      toast({
        variant: "success",
        title: "신청을 접수했어요.",
        description: "확인 후 이 화면과 연락처로 결과를 알려 드릴게요.",
      });
      setOpen(false);
      setCategory(null);
      setReason("");
    } catch (e) {
      toast({
        variant: "destructive",
        title: "신청 실패",
        description: e instanceof Error ? e.message : "알 수 없는 오류",
      });
    } finally {
      setBusy(false);
      router.refresh();
    }
  }

  return (
    <section className="mt-6 rounded-2xl border bg-card p-4 sm:p-5" aria-labelledby="refund-request-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="refund-request-title" className="text-sm font-semibold">
          환불·교환 신청
        </h2>
        {canRequest && kindLabel ? (
          <Button type="button" variant="outline" onClick={() => setOpen(true)}>
            {kindLabel}
          </Button>
        ) : null}
      </div>

      {eligibility.kind === "defect" && canRequest ? (
        <p className="mt-2 text-sm text-muted-foreground">
          인쇄 불량·파손·오배송·분실이 있으면 {DT.format(new Date(eligibility.deadline))}까지 신청할 수 있어요.
        </p>
      ) : null}
      {closedMessage ? <p className="mt-2 text-sm text-muted-foreground">{closedMessage}</p> : null}

      {requests.length > 0 ? (
        <ul className="mt-3 space-y-3">
          {requests.map((r) => (
            <li key={r.id} className="rounded-xl border p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">
                  {REFUND_KIND_LABEL[r.kind]} · {REFUND_CATEGORY_LABEL[r.category]}
                </span>
                <span
                  className={
                    "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium " +
                    STATUS_STYLE[r.status]
                  }
                >
                  {REFUND_REQUEST_STATUS_LABEL[r.status]}
                </span>
              </div>
              <p className="mt-1 whitespace-pre-wrap wrap-break-word text-muted-foreground">{r.reason}</p>
              <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                신청 {DT.format(new Date(r.created_at))}
                {r.resolved_at ? ` · 처리 ${DT.format(new Date(r.resolved_at))}` : ""}
              </p>
              {r.status === "requested" ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  영업일 기준 3일 이내에 확인하고 결과를 알려 드려요.
                </p>
              ) : null}
              {r.admin_note ? (
                <p className="mt-2 whitespace-pre-wrap wrap-break-word rounded-lg bg-muted px-3 py-2 text-foreground">
                  <span className="font-medium">답변</span> {r.admin_note}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!busy) setOpen(next);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{kindLabel ?? "신청"}</DialogTitle>
            <DialogDescription>
              {eligibility.kind === "pre_production"
                ? "제작이 시작되기 전이라 전액 환불할 수 있어요. 접수 후 확인을 거쳐 결제 수단으로 환불해 드려요. 확인 전에 제작이 시작됐다면 연락드릴게요."
                : "어떤 문제가 있었는지 알려 주세요. 확인 후 환불 또는 재제작으로 도와 드려요. 사진이 필요하면 따로 안내드릴게요."}
            </DialogDescription>
          </DialogHeader>

          <fieldset className="mt-4" aria-describedby={groupId}>
            <legend id={groupId} className="text-sm font-medium">
              사유
            </legend>
            <div className="mt-2 grid gap-2">
              {(eligibility.kind === "none" ? [] : eligibility.categories).map((c) => (
                <label
                  key={c}
                  className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-sm has-checked:border-coral has-checked:bg-coral/5"
                >
                  <input
                    type="radio"
                    name="refund-category"
                    value={c}
                    checked={category === c}
                    onChange={() => setCategory(c)}
                    disabled={busy}
                    className="h-4 w-4 accent-coral"
                  />
                  {REFUND_CATEGORY_LABEL[c]}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-4">
            <label htmlFor={reasonId} className="text-sm font-medium">
              자세한 내용
            </label>
            <textarea
              id={reasonId}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={REFUND_REASON_MAX}
              rows={4}
              disabled={busy}
              placeholder={
                eligibility.kind === "defect"
                  ? "예: 12~13쪽 사진에 잉크가 번져 있어요."
                  : "예: 사진을 다시 골라 새로 주문하고 싶어요."
              }
              className="mt-2 w-full rounded-xl border border-input bg-card px-4 py-3 text-base placeholder:text-muted-foreground focus-visible:border-coral focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-coral/30 disabled:opacity-50 md:text-sm"
            />
            <p className="mt-1 text-right text-xs tabular-nums text-muted-foreground">
              {reason.length}/{REFUND_REASON_MAX}
            </p>
          </div>

          <DialogFooter className="mt-4">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={busy}>
              닫기
            </Button>
            <Button type="button" variant="coral" onClick={() => void submit()} disabled={!canSubmit}>
              {busy ? "접수 중..." : "신청하기"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
