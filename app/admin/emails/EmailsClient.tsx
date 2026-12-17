"use client";

import * as React from "react";

import DataTable, { type Column } from "@/components/admin/DataTable";
import { useConfirm } from "@/components/admin/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { adminFetch } from "@/lib/admin/client/admin-fetch";
import { useAdminList } from "@/lib/admin/client/use-admin-list";
import { kstDayEndIso, kstDayStartIso } from "@/lib/date/kst";
import { isStaleSending } from "@/lib/email/retry-policy";

const DT = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "2-digit",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

type EmailJobStatus =
  | "pending"
  | "sending"
  | "sent"
  | "failed"
  | "cancelled";

interface Row {
  id: string;
  template: string;
  to_email: string;
  to_name: string | null;
  subject: string;
  status: EmailJobStatus;
  attempt: number;
  max_attempts: number;
  last_error: string | null;
  related_type: string | null;
  related_id: string | null;
  scheduled_at: string;
  sent_at: string | null;
  created_at: string;
  updated_at: string;
}

const PAGE_SIZE = 50;

const STATUS_LABEL: Record<EmailJobStatus, string> = {
  pending: "대기",
  sending: "발송 중",
  sent: "발송 완료",
  failed: "실패",
  cancelled: "취소됨",
};

const STATUS_TONE: Record<EmailJobStatus, string> = {
  pending: "bg-muted text-muted-foreground",
  sending: "bg-amber-100 text-amber-800",
  sent: "bg-emerald-100 text-emerald-800",
  failed: "bg-rose-100 text-rose-800",
  cancelled: "bg-zinc-200 text-zinc-700",
};

export default function EmailsClient() {
  const { toast } = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const [status, setStatus] = React.useState<EmailJobStatus | "">("");
  // 입력값(qInput)과 적용값(q) 분리 — Enter·"검색" 버튼에서만 적용(키 입력마다 요청하지 않음).
  const [qInput, setQInput] = React.useState("");
  const [q, setQ] = React.useState("");
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const [page, setPage] = React.useState(1);

  const [busyId, setBusyId] = React.useState<string | null>(null);

  // 조회·abort·로딩·오류 처리는 공용 훅 (UX P11).
  const { items, total, loading, error, refresh: fetchData } = useAdminList<Row>(
    "/api/admin/emails",
    {
      status,
      q,
      // 날짜는 KST 달력 기준 — to 는 그 날 23:59:59.999(KST)까지 포함
      from: from ? kstDayStartIso(from) : null,
      to: to ? kstDayEndIso(to) : null,
      page,
      pageSize: PAGE_SIZE,
    },
    "이메일 잡 목록",
  );

  const retry = async (jobId: string, jobStatus: EmailJobStatus) => {
    // 취소된 잡은 의도적으로 멈춘 메일일 수 있다 — 재발송 전 한 번 확인.
    if (
      jobStatus === "cancelled" &&
      !(await confirm({
        title: "취소된 메일을 다시 보낼까요?",
        description: "의도적으로 멈춘 메일일 수 있어요. 확인하면 발송 대기열에 다시 등록돼요.",
        confirmLabel: "다시 등록",
      }))
    ) {
      return;
    }
    setBusyId(jobId);
    try {
      const r = await adminFetch(`/api/admin/emails/${jobId}/retry`, { method: "POST" });
      if (!r.ok) {
        toast({ variant: "destructive", title: "재시도 실패", description: r.message });
        return;
      }
      toast({
        variant: "success",
        title: "다시 큐에 등록했어요",
        description: "다음 워커 사이클에서 발송이 시도돼요.",
      });
      await fetchData();
    } finally {
      setBusyId(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const columns: Column<Row>[] = [
    {
      key: "created_at",
      header: "시각",
      cell: (r) => (
        <span className="whitespace-nowrap text-xs">
          {DT.format(new Date(r.created_at))}
        </span>
      ),
    },
    {
      key: "template",
      header: "템플릿",
      cell: (r) => (
        <span className="font-mono text-xs text-muted-foreground">
          {r.template}
        </span>
      ),
    },
    {
      key: "to_email",
      header: "수신자",
      cell: (r) => (
        <div className="min-w-0">
          <div className="truncate text-sm">{r.to_email}</div>
          {r.to_name ? (
            <div className="truncate text-xs text-muted-foreground">
              {r.to_name}
            </div>
          ) : null}
        </div>
      ),
    },
    {
      key: "subject",
      header: "제목",
      cell: (r) => (
        <span className="block max-w-[280px] truncate text-sm" title={r.subject}>
          {r.subject}
        </span>
      ),
    },
    {
      key: "status",
      header: "상태",
      cell: (r) => (
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${STATUS_TONE[r.status]}`}
        >
          {STATUS_LABEL[r.status]}
        </span>
      ),
    },
    {
      key: "attempt",
      header: "시도",
      cell: (r) => (
        <span className="text-xs text-muted-foreground">
          {r.attempt}/{r.max_attempts}
        </span>
      ),
    },
    {
      key: "last_error",
      header: "최근 에러",
      cell: (r) =>
        r.last_error ? (
          <span
            className="block max-w-[280px] truncate text-xs text-destructive"
            title={r.last_error}
          >
            {r.last_error}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    {
      key: "id",
      header: "",
      className: "text-right",
      cell: (r) =>
        // 오래된 'sending'(함수 강제 종료로 갇힌 잡)도 재시도 대상 — 라우트와 같은 판정.
        r.status === "failed" ||
        r.status === "cancelled" ||
        isStaleSending(r, Date.now()) ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => retry(r.id, r.status)}
            disabled={busyId === r.id}
            type="button"
          >
            재시도
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
  ];

  return (
    <div className="space-y-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const nextQ = qInput.trim();
          if (nextQ === q && page === 1) {
            void fetchData();
          } else {
            setQ(nextQ);
            setPage(1);
          }
        }}
        className="flex flex-wrap items-end gap-2 rounded-2xl border bg-card p-3 shadow-soft"
      >
        <label className="block">
          <span className="block text-[11px] font-medium text-muted-foreground">
            상태
          </span>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as EmailJobStatus | "");
              setPage(1);
            }}
            className="mt-1 h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="">전체</option>
            {(
              ["pending", "sending", "sent", "failed", "cancelled"] as const
            ).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="block text-[11px] font-medium text-muted-foreground">
            수신자 검색
          </span>
          <Input
            type="search"
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            placeholder="example@gmail.com"
            className="h-10 w-56"
          />
        </label>
        <label className="block">
          <span className="block text-[11px] font-medium text-muted-foreground">
            시작일
          </span>
          <Input
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
            className="h-10 w-40"
          />
        </label>
        <label className="block">
          <span className="block text-[11px] font-medium text-muted-foreground">
            종료일
          </span>
          <Input
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
            className="h-10 w-40"
          />
        </label>
        <Button type="submit" variant="default" disabled={loading}>
          {loading ? "조회…" : "검색"}
        </Button>
      </form>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <DataTable
        columns={columns}
        rows={items}
        rowKey={(r) => r.id}
        empty={
          loading
            ? "불러오는 중…"
            : error
              ? "목록을 불러오지 못했습니다."
              : "조건에 맞는 잡이 없습니다."
        }
      />

      <div className="flex items-center justify-between text-sm">
        <span className="text-xs text-muted-foreground">
          총 {total.toLocaleString("ko-KR")}건 · {page} / {totalPages}
        </span>
        <div className="flex gap-1">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1 || loading}
          >
            이전
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages || loading}
          >
            다음
          </Button>
        </div>
      </div>
      {confirmDialog}
    </div>
  );
}
