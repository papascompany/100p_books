-- =====================================================================
-- 0034_refund_requests_and_order_timeline.sql — UX P8 (2026-12-16)
--
-- 1) 주문 단계 시각: in_production_at · cancelled_at · refunded_at
--    배송 타임라인(결제 → 제작 → 발송 → 완료)에 제작 시작 시각을 보여 주기 위해 추가한다.
--    상태를 바꾸는 경로가 여러 곳(관리자 전이·관리자 환불·사용자 취소·대기 주문 만료 cron·
--    결제 웹훅)이라 앱 코드 대신 BEFORE UPDATE 트리거 한 곳에서 기록한다.
--    기존 주문은 값이 비어 있다(백필하지 않음 — 정확한 시각을 알 수 없다).
--
-- 2) refund_requests — 고객의 환불·불량 신청 (관리자 승인 방식).
--    • kind='pre_production' : 결제 완료(paid)·제작 전 환불 신청.
--    • kind='defect'         : 발송 이후 인쇄 불량·배송 사고 신청(수령 후 7일 이내 — 앱이 판정).
--    • 주문당 처리 대기(requested) 신청은 1건만(부분 유니크 인덱스).
--    • 쓰기는 앱이 service_role 로만 한다(0032 관례) — 사용자 세션에는 SELECT(본인 행)만.
--
-- 안전/멱등: add column if not exists · create or replace · drop ... if exists 로 재실행 안전.
-- =====================================================================

-- ---------------------------------------------------------------------
-- (1) 주문 단계 시각
-- ---------------------------------------------------------------------
alter table public.orders
  add column if not exists in_production_at timestamptz,
  add column if not exists cancelled_at timestamptz,
  add column if not exists refunded_at timestamptz;

comment on column public.orders.in_production_at is
  '제작 시작(paid → in_production) 시각 — 0034 트리거가 기록. 0034 이전 주문은 NULL.';
comment on column public.orders.cancelled_at is
  '취소(→ cancelled) 시각 — 0034 트리거가 기록. 0034 이전 주문은 NULL.';
comment on column public.orders.refunded_at is
  '환불(→ refunded) 시각 — 0034 트리거가 기록. 0034 이전 주문은 NULL.';

create or replace function public.orders_stamp_status_times()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    if new.status = 'in_production' and new.in_production_at is null then
      new.in_production_at := now();
    elsif new.status = 'cancelled' and new.cancelled_at is null then
      new.cancelled_at := now();
    elsif new.status = 'refunded' and new.refunded_at is null then
      new.refunded_at := now();
    end if;
  end if;
  return new;
end;
$$;

-- 트리거 함수는 직접 호출할 일이 없다.
revoke all on function public.orders_stamp_status_times() from public, anon, authenticated;

drop trigger if exists orders_stamp_status_times on public.orders;
create trigger orders_stamp_status_times
  before update of status on public.orders
  for each row execute function public.orders_stamp_status_times();

-- ---------------------------------------------------------------------
-- (2) refund_requests
-- ---------------------------------------------------------------------
create table if not exists public.refund_requests (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders(id) on delete cascade,
  user_id      uuid not null references public.profiles(id) on delete cascade,
  kind         text not null check (kind in ('pre_production', 'defect')),
  category     text not null check (category in (
                 'change_of_mind', 'order_mistake',
                 'print_defect', 'design_mismatch', 'damaged', 'wrong_delivery', 'lost',
                 'other'
               )),
  reason       text not null check (char_length(btrim(reason)) between 1 and 1000),
  status       text not null default 'requested'
               check (status in ('requested', 'approved', 'rejected')),
  -- 관리자 답변 — 고객 주문 상세에 그대로 보인다.
  admin_note   text check (admin_note is null or char_length(admin_note) <= 1000),
  resolved_by  uuid references public.profiles(id) on delete set null,
  resolved_at  timestamptz,
  created_at   timestamptz not null default now(),
  constraint refund_requests_resolution_consistent check (
    (status = 'requested' and resolved_at is null)
    or (status <> 'requested' and resolved_at is not null)
  )
);

comment on table public.refund_requests is
  '고객 환불·불량 신청(UX P8). 쓰기는 service_role 만. 관리자 승인 후 환불은 기존 관리자 환불 경로.';

-- 주문당 처리 대기 신청 1건 — 더블클릭·동시 요청은 23505 로 막힌다.
create unique index if not exists refund_requests_one_open_per_order
  on public.refund_requests (order_id) where status = 'requested';
create index if not exists idx_refund_requests_order_created
  on public.refund_requests (order_id, created_at desc);
create index if not exists idx_refund_requests_status_created
  on public.refund_requests (status, created_at desc);
create index if not exists idx_refund_requests_user
  on public.refund_requests (user_id);

alter table public.refund_requests enable row level security;

-- 0031/0032 관례: 선 revoke, 후 필요한 권한만. service_role 은 건드리지 않는다.
revoke all on public.refund_requests from anon, authenticated;
grant select on public.refund_requests to authenticated;

drop policy if exists "refund_requests_select_own" on public.refund_requests;
create policy "refund_requests_select_own" on public.refund_requests
  for select to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- (3) 주문이 환불되면 처리 대기 신청을 승인으로 닫는다.
--     환불 경로가 관리자 환불 라우트·토스 웹훅(콘솔 취소 반영) 등 여러 곳이라 트리거 한 곳에서.
--     resolved_by 는 알 수 없어 NULL(관리자 환불 라우트의 감사 로그에 처리자가 남는다).
-- ---------------------------------------------------------------------
create or replace function public.orders_close_refund_requests()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'refunded' and old.status is distinct from 'refunded' then
    update public.refund_requests
       set status = 'approved',
           resolved_at = now(),
           admin_note = coalesce(admin_note, '환불 처리됐어요.')
     where order_id = new.id
       and status = 'requested';
  end if;
  return null;
end;
$$;

revoke all on function public.orders_close_refund_requests() from public, anon, authenticated;

drop trigger if exists orders_close_refund_requests on public.orders;
create trigger orders_close_refund_requests
  after update of status on public.orders
  for each row execute function public.orders_close_refund_requests();
