-- =====================================================================
-- 0035_print_jobs.sql — 사내 인쇄 작업 지시 대기열 (2026-12-26)
--
-- 배경: 개발·운영·인쇄를 papascompany 가 직접 한다(대표님 12-25). 외부 인쇄소 발주(Storige 경유·
--       메일) 대신, 관리자 "제작 시작"(paid → in_production) 때 작업 지시를 만들고 제작팀이
--       대기열에서 접수 → 인쇄 완료로 진행한다. 출고는 기존 "발송"(송장 입력) 전이가 맡는다.
--       결정 기록: docs/PRINT-ORDER-DECISIONS.md
--
-- print_jobs
--   • 주문당 활성(취소 아닌) 작업 지시는 1건 — 부분 유니크 인덱스(0028·0033·0034 관례).
--   • status: queued(대기) → accepted(접수) → printed(인쇄 완료). 환불·취소 시 cancelled.
--   • spec: 만든 시점의 제작 사양 스냅샷(판형·쪽수·수량·용지 등). 배송지·연락처는 담지 않는다 —
--     작업 지시서는 주문 행을 그때그때 읽는다(개인정보 사본을 늘리지 않음).
--   • 쓰기는 앱이 service_role 로만 한다(0032 관례) — admin 은 SELECT 만(0011 패턴).
--
-- 안전/멱등: create ... if not exists · drop ... if exists 로 재실행 안전. 추가 전용(기존 테이블 불변).
-- =====================================================================

create table if not exists public.print_jobs (
  id             uuid primary key default gen_random_uuid(),
  order_id       uuid not null references public.orders(id) on delete restrict,
  status         text not null default 'queued'
                   check (status in ('queued', 'accepted', 'printed', 'cancelled')),
  spec           jsonb not null default '{}'::jsonb,
  cancel_reason  text,
  accepted_at    timestamptz,
  printed_at     timestamptz,
  cancelled_at   timestamptz,
  created_by     uuid references public.profiles(id) on delete set null,
  updated_by     uuid references public.profiles(id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

comment on table public.print_jobs is
  '사내 인쇄 작업 지시 — 제작 시작 때 생성, 제작팀이 접수·인쇄 완료 처리. 0035.';
comment on column public.print_jobs.spec is
  '생성 시점 제작 사양 스냅샷(판형·쪽수·수량·용지·제본 등). 배송지·연락처는 넣지 않는다.';

-- 주문당 활성 작업 지시 1건
create unique index if not exists print_jobs_one_active_per_order
  on public.print_jobs (order_id)
  where status <> 'cancelled';

create index if not exists print_jobs_status_created
  on public.print_jobs (status, created_at);

-- updated_at 자동 갱신
create or replace function public.print_jobs_touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.print_jobs_touch_updated_at() from public, anon, authenticated;

drop trigger if exists print_jobs_touch_updated_at on public.print_jobs;
create trigger print_jobs_touch_updated_at
  before update on public.print_jobs
  for each row execute function public.print_jobs_touch_updated_at();

-- RLS — admin SELECT 만. 쓰기 정책 없음(service_role 은 RLS 를 우회).
alter table public.print_jobs enable row level security;

drop policy if exists "admin select print jobs" on public.print_jobs;
create policy "admin select print jobs"
  on public.print_jobs
  for select
  to authenticated
  using (public.is_admin());

revoke insert, update, delete, truncate, references, trigger
  on public.print_jobs from anon, authenticated;
