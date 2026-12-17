"use client";

import * as React from "react";

import DataTable, { type Column } from "@/components/admin/DataTable";
import { useConfirm } from "@/components/admin/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { adminFetch } from "@/lib/admin/client/admin-fetch";
import { useAdminList } from "@/lib/admin/client/use-admin-list";
import type { Profile, UserRole } from "@/lib/db/types";

const DT = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "2-digit",
  month: "2-digit",
  day: "2-digit",
});

const ROLE_LABEL: Record<UserRole, string> = { user: "일반", admin: "관리자" };

const PAGE_SIZE = 50;

export default function UsersClient({ selfId = null }: { selfId?: string | null }) {
  const { toast } = useToast();
  const [confirm, confirmDialog] = useConfirm();
  // 입력값(qInput)과 적용값(q) 분리 — Enter·"검색" 버튼에서만 적용.
  const [qInput, setQInput] = React.useState("");
  const [q, setQ] = React.useState("");
  const [role, setRole] = React.useState<UserRole | "">("");
  const [page, setPage] = React.useState(1);
  // 역할 변경 진행 중인 사용자 id — 응답 전 중복 클릭 방지.
  const [roleBusyId, setRoleBusyId] = React.useState<string | null>(null);

  // 조회·abort·로딩·오류 처리는 공용 훅 (UX P11).
  const { items, total, loading: busy, error, refresh } = useAdminList<Profile>(
    "/api/admin/users",
    { q, role, page, pageSize: PAGE_SIZE },
    "사용자 목록",
  );

  const setRoleFor = async (id: string, target: UserRole, currentEmail: string) => {
    if (roleBusyId) return;
    const ok = await confirm(
      target === "admin"
        ? {
            title: "관리자로 승격할까요?",
            description: `${currentEmail}\n관리자 콘솔 전체(주문·회원·환불)에 접근할 수 있게 돼요.`,
            confirmLabel: "승격",
            destructive: true,
          }
        : {
            title: "관리자 권한을 해제할까요?",
            description: currentEmail,
            confirmLabel: "해제",
          },
    );
    if (!ok) return;
    setRoleBusyId(id);
    try {
      const r = await adminFetch(`/api/admin/users/${id}`, { method: "PATCH", json: { role: target } });
      if (!r.ok) {
        toast({
          variant: "destructive",
          title: r.status === 0 ? "결과 확인 실패" : "변경 실패",
          description: r.status === 0 ? "새로고침 후 상태를 확인하세요." : r.message,
        });
        return;
      }
      toast({
        variant: "success",
        title: target === "admin" ? "관리자로 승격" : "관리자 권한 해제",
      });
      void refresh();
    } finally {
      setRoleBusyId(null);
    }
  };

  const columns: Column<Profile>[] = [
    {
      key: "email",
      header: "이메일",
      cell: (p) => <span className="font-mono text-xs">{p.email ?? "—"}</span>,
    },
    {
      key: "display_name",
      header: "이름",
      cell: (p) => p.display_name ?? "—",
    },
    {
      key: "role",
      header: "역할",
      cell: (p) => (
        <span
          className={
            "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium " +
            (p.role === "admin"
              ? "bg-rose-100 text-rose-800"
              : "bg-zinc-100 text-zinc-700")
          }
        >
          {ROLE_LABEL[p.role] ?? p.role}
        </span>
      ),
    },
    {
      key: "created_at",
      header: "가입일",
      cell: (p) => DT.format(new Date(p.created_at)),
      className: "whitespace-nowrap text-xs",
    },
    {
      key: "id",
      header: "",
      className: "text-right",
      cell: (p) => {
        const isSelf = selfId !== null && p.id === selfId;
        return (
          <div className="flex items-center justify-end gap-2">
            {isSelf ? (
              <span className="text-xs text-muted-foreground">본인 계정</span>
            ) : null}
            <Button
              size="sm"
              variant={p.role === "admin" ? "ghost" : "outline"}
              // 본인 관리자 해제는 서버도 차단한다 — UI 에서 미리 막아 혼동을 줄인다.
              disabled={roleBusyId !== null || (isSelf && p.role === "admin")}
              onClick={() =>
                setRoleFor(p.id, p.role === "admin" ? "user" : "admin", p.email ?? "")
              }
            >
              {roleBusyId === p.id
                ? "변경 중…"
                : p.role === "admin"
                  ? "관리자 해제"
                  : "관리자 승격"}
            </Button>
          </div>
        );
      },
    },
  ];

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const nextQ = qInput.trim();
          if (nextQ === q && page === 1) {
            void refresh();
          } else {
            setQ(nextQ);
            setPage(1);
          }
        }}
        className="flex flex-wrap items-end gap-2 rounded-2xl border bg-card p-3 shadow-soft"
      >
        <label className="block">
          <span className="block text-[11px] font-medium text-muted-foreground">
            역할
          </span>
          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value as UserRole | "");
              setPage(1);
            }}
            className="mt-1 h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="">전체</option>
            <option value="user">일반</option>
            <option value="admin">관리자</option>
          </select>
        </label>
        <label className="block flex-1 min-w-[200px]">
          <span className="block text-[11px] font-medium text-muted-foreground">
            이메일 검색
          </span>
          <Input
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            className="h-10"
          />
        </label>
        <Button type="submit" disabled={busy}>
          검색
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
        rowKey={(p) => p.id}
        empty={
          busy
            ? "불러오는 중…"
            : error
              ? "목록을 불러오지 못했습니다."
              : "조건에 맞는 사용자가 없습니다."
        }
      />

      <div className="flex items-center justify-between text-sm">
        <span className="text-xs text-muted-foreground">
          총 {total.toLocaleString("ko-KR")}명 · {page} / {totalPages}
        </span>
        <div className="flex gap-1">
          <Button
            size="sm"
            variant="outline"
            disabled={page <= 1 || busy}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            이전
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={page >= totalPages || busy}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            다음
          </Button>
        </div>
      </div>
      {confirmDialog}
    </div>
  );
}
