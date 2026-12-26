-- 0035_print_jobs 적용 후 확인 (읽기 전용). Supabase SQL Editor 에서 실행한다.
-- 기대값은 각 쿼리 위 주석.

-- 1) 테이블·RLS — 기대: 1행, rls_enabled = true
select c.relname, c.relrowsecurity as rls_enabled
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public' and c.relname = 'print_jobs';

-- 2) 정책 — 기대: "admin select print jobs" (SELECT) 1행만
select policyname, cmd, roles
  from pg_policies
 where schemaname = 'public' and tablename = 'print_jobs';

-- 3) anon·authenticated 쓰기 권한 — 기대: 0행 (SELECT 만 남아야 함)
select grantee, privilege_type
  from information_schema.role_table_grants
 where table_schema = 'public' and table_name = 'print_jobs'
   and grantee in ('anon', 'authenticated')
   and privilege_type <> 'SELECT';

-- 4) 인덱스 — 기대: print_jobs_one_active_per_order(부분 유니크) · print_jobs_status_created
select indexname, indexdef
  from pg_indexes
 where schemaname = 'public' and tablename = 'print_jobs';

-- 5) 트리거 — 기대: print_jobs_touch_updated_at 1행
select tgname from pg_trigger
 where tgrelid = 'public.print_jobs'::regclass and not tgisinternal;
