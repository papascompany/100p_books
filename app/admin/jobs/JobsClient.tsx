"use client";

import Link from "next/link";
import * as React from "react";

import DataTable, { type Column } from "@/components/admin/DataTable";
import { useConfirm } from "@/components/admin/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { adminFetch } from "@/lib/admin/client/admin-fetch";
import { useAdminList } from "@/lib/admin/client/use-admin-list";
import { kstDayEndIso, kstDayStartIso } from "@/lib/date/kst";

const DT = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "2-digit",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

type JobStatus = "pending" | "running" | "success" | "failed";

interface Row {
  id: string;
  order_id: string | null;
  project_id: string;
  target: "cover" | "interior" | "all";
  status: JobStatus;
  attempt: number;
  max_attempts: number;
  last_error: string | null;
  created_at: string;
  finished_at: string | null;
  projects: { title: string | null } | null;
  profiles: { email: string | null } | null;
}

const PAGE_SIZE = 50;

const STATUS_LABEL: Record<JobStatus, string> = {
  pending: "대기",
  running: "실행 중",
  success: "성공",
  failed: "실패",
};

const STATUS_TONE: Record<JobStatus, string> = {
  pending: "bg-muted text-muted-foreground",
  running: "bg-amber-100 text-amber-800",
  success: "bg-emerald-100 text-emerald-800",
  failed: "bg-rose-100 text-rose-800",
};

export default function JobsClient() {
  const { toast } = useToast();
  const [confirm, confirmDialog] = useConfirm();
  const [status, setStatus] = React.useState<JobStatus | "">("");
  const [from, setFrom] = React.useState("");
  const [to, setTo] = React.useState("");
  const [page, setPage] = React.useState(1);

  const [busyId, setBusyId] = React.useState<string | null>(null);

  // 조회·abort·로딩·오류 처리는 공용 훅 (UX P11).
  const { items, total, loading, error, refresh: fetchData } = useAdminList<Row>(
    "/api/admin/jobs",
    {
      status,
      // 날짜는 KST 달력 기준 — to 는 그 날 23:59:59.999(KST)까지 포함
      from: from ? kstDayStartIso(from) : null,
      to: to ? kstDayEndIso(to) : null,
      page,
      pageSize: PAGE_SIZE,
    },
    "PDF 잡 목록",
  );

  const retry = async (jobId: string) => {
    if (!(await confirm({ title: "이 빌드 잡을 재시도할까요?", confirmLabel: "재시도" }))) return;
    setBusyId(jobId);
    try {
      const r = await adminFetch("/api/admin/jobs", { method: "POST", json: { jobId } });
      if (!r.ok) {
        toast({ variant: "destructive", title: "재시도 실패", description: r.message });
        return;
      }
      toast({ variant: "success", title: "재시도 완료" });
      await fetchData();
    } finally {
      setBusyId(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const columns: Column<Row>[] = [
    {
      key: "created_at",
      header: "생성",
      cell: (r) => DT.format(new Date(r.created_at)),
      className: "whitespace-nowrap text-xs",
    },
    {
      key: "order_id",
      header: "주문",
      cell: (r) =>
        r.order_id ? (
          <Link
            href={`/admin/orders/${r.order_id}`}
            className="font-mono text-xs text-rose-600 hover:underline"
          >
            {r.order_id.slice(0, 8)}…
          </Link>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    {
      key: "projects",
      header: "프로젝트",
      cell: (r) => (
        <div className="min-w-0">
          <div className="truncate text-sm">
            {r.projects?.title ?? "Untitled"}
          </div>
          <div className="text-xs text-muted-foreground">
            {r.profiles?.email ?? "—"}
          </div>
        </div>
      ),
    },
    {
      key: "target",
      header: "타겟",
      cell: (r) => <span className="text-xs uppercase">{r.target}</span>,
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
            className="block max-w-[260px] truncate text-xs text-destructive"
            title={r.last_error}
          >
            {r.last_error}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    {
      key: "finished_at",
      header: "완료",
      cell: (r) =>
        r.finished_at ? (
          <span className="whitespace-nowrap text-xs text-muted-foreground">
            {DT.format(new Date(r.finished_at))}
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
        r.status === "failed" && r.attempt < r.max_attempts ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => retry(r.id)}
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
          if (page === 1) {
            void fetchData();
          } else {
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
              setStatus(e.target.value as JobStatus | "");
              setPage(1);
            }}
            className="mt-1 h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="">전체</option>
            {(["pending", "running", "success", "failed"] as const).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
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
