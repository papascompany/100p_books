# 100p Books — 개발 현황 및 다음 단계

> **🚀 서비스 개시 가능 상태.** 남은 운영 액션(키 발급·콘솔 클릭·SQL)은 전부
> [docs/LAUNCH-RUNBOOK.md](docs/LAUNCH-RUNBOOK.md) 한 곳에 있다.
> 실시간 상태는 관리자 대시보드(`/admin`)의 "서비스 런치 체크" 카드.
>
> ✅ **마이그레이션 `0001~0035` 전부 운영 적용**(0035 = 2026-12-27 §0-62, `PRINT_JOBS_ENABLED=1` · 0034 = 2026-12-17 §0-44 · 0032·0033 = 2026-09-28 §0-14) — `0033`(결제 크레딧 선점)으로 SEC-7
> 이중 사용 창, `0032`(클라이언트 직접 쓰기 봉쇄)로 `profiles.role` 권한 상승 표면이 닫혔다.
> postcheck 요약(`docs/sql/0032-postcheck-summary.sql`) 운영 실행 **27행 전부 `pass=true`**(2026-09-28).
>
> 최종 업데이트: 2027-01-01 — PR #92 보안 수정 ws·js-yaml·minimatch(§0-66) · PR #91 radix·e2e:auth CI 가동·새 보안 알림(§0-65) · 2026-12-29 — Dependabot #89 병합(§0-64) · 2026-12-28 — PR #90 인쇄 흐름 e2e:auth(§0-63) · 2026-12-27 — **마이그레이션 0035 운영 적용 + `PRINT_JOBS_ENABLED=1` 재배포(§0-62)** · PR #88 지연 작업 지시 아침 메일·공휴일 반영·관리자 로그인 후 쿼리 보존(§0-61) · PR #87 작업 지시서 묶음 인쇄·경과·지연 표시(§0-60) · 2026-12-26 — PR #86 대시보드 출고 대기 수(§0-59) · PR #85 작업 지시서 QR·최근 7일 출고 칸(§0-58) · PR #84 제작 대기열에서 바로 발송 + 인쇄 전 발송 차단(§0-57) · PR #83 사내 인쇄 작업 지시 대기열(0035 print_jobs, **운영 DB 미적용·플래그 off**, §0-56) · 2026-12-25 — PR #78~#81 감사 로그 1년·@vercel/functions 4·e2e:auth CI·Storige 403(§0-55) · PR #77 개인정보 보관 정리 cron 실행 로그(§0-54) · PR #76 Dependabot #120 parse5(high) 해소(fabric>jsdom 제거, §0-53) · 2026-12-19 — PR #74 개인정보 보관 기간 정리 cron(선물 수신자 이메일 30일·메일 기록 90일, §0-52) · PR #73 환불·불량 신청 관리자 알림 메일(§0-51) · PR #72 사용자 화면 확인창 공용 다이얼로그·resend 6.50·원격 브랜치 정리(§0-50) · PR #71 편집기 사진 자동 갱신(P13 후속, §0-49) · PR #70 의존성 patch 묶음(next 16.5.3)·P11 마무리(§0-48) · PR #69 UX P13 화면을 옮겨도 업로드 계속(§0-47) · PR #68 업로드 진행 패널·이탈 안내 + UX P11·P14(§0-46) · PR #67 편집기 개선 ②~④(§0-45) · PR #66 UX P8 환불·불량 신청(관리자 승인) + 주문 진행 타임라인 병합, **마이그레이션 0034 운영 적용**(§0-44). 열린 보안 알림 0건(§0-43). 12/10 오픈 여부·GO/NO-GO 결과는 기록 없음 — 계획·남은 항목은 런북 "서비스 오픈 계획 — 2026-12-10"
> 배포 URL: https://100pbooks.vercel.app
> 레포지토리: https://github.com/papascompany/100p_books
> 운영 빌드: `bde1fed`(2027-01-01, PR #92 — §0-66) · `fe23015`(2027-01-01, PR #91 — §0-65) · `9e1974d`(2026-12-29, Dependabot #89 — §0-64) · `e64757a`(2026-12-28, PR #90 — §0-63, 테스트만) · `1b280eb`(2026-12-27, PR #88 — §0-61) · `a13022b`(2026-12-27, PR #87 — §0-60) · `f20c22f`(2026-12-26, PR #86 — §0-59) · `045f2fe`(2026-12-26, PR #85 — §0-58) · `7bf0d15`(2026-12-26, PR #84 — §0-57) · `cda56a7`(2026-12-26, PR #83 — §0-56) · `09a121d`(2026-12-19, PR #73 환불·불량 신청 접수 시 관리자 알림 메일 — P8 후속, §0-51) · `20e6c3d`(2026-12-19, PR #72 휴지통·사진 보관함 확인창 → 공용 다이얼로그 + resend 6.50, §0-50) · `cd13002`(2026-12-19, PR #71 화면 밖에서 끝난 업로드 사진을 편집기에 바로 반영 — P13 후속, §0-49) · `a53e258`(2026-12-18, PR #70 의존성 patch 묶음 next 16.5.3 + P11 마무리 — 주문 상세 확인창·출석 화면 공용 훅, §0-48) · `110145b`(2026-12-18, PR #69 UX P13 — 화면을 옮겨도 사진 업로드 계속 + 전역 진행 표시, §0-47) · `73d4ee6`(2026-12-17, PR #68 업로드 진행 패널·이탈 안내 + 관리자 공용화 P11·감사 로그·할인 사용 내역 P14, §0-46) · `d72298f`(2026-12-17, PR #67 편집기 개선 ②~④ — 템플릿 미리보기·텍스트 속성 이중 표시·"Untitled", §0-45) · `ef74dbe`(2026-12-17, PR #66 UX P8 환불 신청·진행 타임라인 + 마이그레이션 0034, §0-44) · `86a6aa9`(2026-12-16, PR #65 송장 Excel exceljs → fflate 직접 조립 — Dependabot #116·#119 해소, §0-43) · `aed83f5`(2026-12-15, PR #64 ws·cross-spawn overrides — Dependabot #112~#115 해소, §0-42) · `8bf5071`(2026-12-15, Dependabot #63 18종 — next 16.5.1 · supabase-js 2.120 · resend 6.43, §0-42) · `97fb3f5`(2026-12-05, PR #61 OG 공유 이미지 D16, §0-41) · `6f39410`(12-04, Dependabot #59 10종) · `6676692`(12-04, PR #60 오픈 준비 D12~D14 — 빈 사진 자리·인쇄 전 확인·비로그인 리다이렉트·법적 문서 시행일) · `4a16c26`(2026-11-24, Dependabot PR #58 — next 16.4.6 · supabase-js 2.119.2 · resend 6.39 등 14종, §0-40) · `753487b`·`3a4338f`(2026-11-23, **Node 26 LTS 전환** PR #56·#57, §0-40) · PR #39(2026-11-03, Dependabot #38 — next 16.4.3 등 8종 · postcss-selector-parser 6.1.5, §0-28) · PR #36(2026-10-27, Dependabot #33·#35 통합 — canvas 1.0.13 PDF baseline 갱신 · vite 8, §0-27) · `af92b5a`(2026-10-24, Dependabot #28·#29 통합 PR #30 — next 16.4.2 · react 19.3.1 · canvas 1.0.11 · vite 7.3.7 · axe 4.14 a11y 수정, §0-26) · `0804742`(2026-10-13, Storige 검증 결과 중첩 파싱·STORAGE_NOT_S3 — §0-24) · `44edc75`(2026-10-12, tailwindcss-animate devDeps 이동 → prod audit 0) · `5aed177`(2026-10-12) — **Dependabot 5건 통합: next 16.4.0 · zod 4 · zustand 5 · vitest 5 · jsdom 30(§0-23)** · 그 아래 코드 기준 `2360f3c`(2026-10-05) — PDF 사진 슬롯 축소 디코드(§0-20) · 결제 키 pending 수렴 도구(§0-19) · SW 캐시 오염 수정 v4 · UI 결함 5건 + 에디터 레이아웃 후속 4건(§0-18) · Storige DELETE 404 구분(§0-17) · fabric 7.4.0(§0-16) · supabase-js 2.117/ssr 0.12 · canvas 1.0.9 · react-hooks 경고 0(§0-15) ·
> `proxy.ts` · 보안 overrides(**prod audit 0**) · Next 16.3.6. 그 이전 `2d403ae` = Next 16 전환(§0-12)+리뷰 후속(§0-13).
> 그 직전 `34a5897` 까지 2026-09-17~21 보안·결제·편집 무결성 작업 전량 반영(§0-11).
> **미병합 브랜치 없음.**
> 운영 URL `pnpm e2e:auth` **6 passed (골든 플로우 + 편집 무결성 QA-1/4/2 + 인쇄 흐름, 2026-12-28 §0-63)** — 그 전 5 passed 는 2026-12-07 main `2c25303` 운영 배포본(D17, §0-41), 이전
> `bacadc1`·`34a5897`·`4346c0b`·0032 적용 후(09-28) 배포본, **그리고 10-05 변경분이 들어간 운영 배포본(2026-10-12, §0-22)** 에서 실측.
> 단 e2e:auth 는 결제 직전에서 멈추므로 결제 수렴 도구·PDF 축소 디코드 경로는 이 테스트 범위 밖 — 유닛·CI·PDF 회귀(darwin+linux)로 검증.
> 다음 세션 인계: [docs/NEXT-SESSION-PROMPT.md](docs/NEXT-SESSION-PROMPT.md) (붙여넣기 블록 그대로 사용)
> **정본 로컬 경로**: `/Users/yohan/Developer/claude/100p_books` (Documents 사본은 node_modules 제거됨)
> **성능 수치 정본**: §0-5 (2026-08-07, prod 5회 측정). §0-4 는 그 직전 상태, §M8·테스트 현황의
> "Performance 97 · LCP 1.5s" 는 2026-05-13 옛 측정치이니 baseline 으로 쓰지 말 것.

---

## 🆕 최근 작업 (2026-09-17 ~ 12-28)

### 0-66. 보안 수정 ws·js-yaml·minimatch (2027-01-01) — PR #92 squash 병합 `bde1fed` (PR CI 5체크 통과, main CI `53110864060` success, e2e:auth `53110864058` success, 운영 배포 `dpl_4piUG2GQdcqvJZML4ZpjNEX5zRbk` Ready — `/`·`/api/health`·`/login` 200, 1시간 runtime error 0) · 마이그레이션 없음

- pnpm overrides 정확 버전 고정(7일 규칙): `ws` 8.23.4(12-18) · `js-yaml@4` 4.3.3(12-06) · `minimatch@11` 11.0.23(12-25 00:35Z) · `@isaacs/nonrecursive-glob-match@1` 1.1.11. 하위 `brace-expansion@5` 5.1.6(12-17).
- lockfile: `ws` 는 `@vercel/functions` 의 optional peer 라 override 만으로는 옛 스냅샷(8.23.2)이 남는다. 스냅샷을 지워 재해석하면 `@vercel/functions` 가 4.0.10(12-30 공개)으로 올라가 7일 규칙 위반 → `@vercel/functions@4.0.8(ws@8.23.4)` 로 직접 고치고 `pnpm install --frozen-lockfile` 통과 확인. `pnpm update`·`--fix-lockfile` 은 무관한 specifier 를 바꿔서 쓰지 않았다.
- 로컬 검증: `pnpm audit --prod` 0 · typecheck 0 · lint 0/0 · vitest 1,927 / 1 skip · PDF 회귀 5/5 · build · e2e 12 · a11y 25 · gitleaks clean.
- **Dependabot 알림**: #122·#123·#124·#125·#126·#127 fixed. **남은 1건 #121 `minimatch` medium(dev, GHSA-p9q2)** → 11.0.25 필요, 7일 규칙상 **01-02 06:29 KST 이후** override 를 11.0.25 로 올린다.
- §0-65 기록 커밋(`cf25883`)은 이 PR 에 함께 squash 되어 main 에 들어갔다.

### 0-65. radix 4종 patch + e2e:auth CI 가동 (2027-01-01) — PR #91 squash 병합 `fe23015` (PR CI 5체크 통과, main CI `53098965504` success, 운영 배포 `dpl_9TBqbW952L2gJ4K1vZWe1m3qAgh7` Ready — `/`·`/api/health`·`/login` 200) · 마이그레이션 없음

- react-dialog 1.3.8 · react-dropdown-menu 2.3.3 · react-slot 1.5.6 · react-toast 1.3.8(하위 radix 내부·`@floating-ui` 12-18 patch). **7일 규칙 예외(대표님 지시 01-01)** — radix 공개 12-27.
- 로컬 검증: typecheck 0 · lint 0/0 · vitest 1,927 / 1 skip · PDF 회귀 5/5 · build · e2e 12 · a11y 25.
- **e2e:auth CI 가동**: 대표님이 environment `e2e-production` 시크릿 4개 등록(01-01, `.env.local` 에서 직접 — Toss 는 `test_` 키) → 수동 실행 `53096356745` **6 passed (3.5m)**, #91 병합 push 실행 `53098965455` **6 passed (3.6m)**. 정리 로그: 임시 관리자 권한 user 복원·작업 지시 1·메일 대기열 4·프로젝트 1 삭제. 이제 main push 마다 운영 Supabase 에 임시 데이터를 만들고 지운다.
- **Resend(Aside 로 읽기만, 01-01)**: 도메인 0 · API 키 0 — 발신 도메인 결정 필요(대표님). 키 발급·Vercel 입력은 대표님.
- **보류(대표님 01-01)**: 라이브 결제 키·그림자 대조 · 결제 리허설. 인쇄(O2)는 대표님이 별도 확인.
- **새 보안 알림(01-01 생성, 미조치)**: Dependabot #125·#126 `ws` high(8.23.2, `@vercel/functions` peer — 런타임) → 8.23.4(12-18 공개) · #123 `js-yaml` high(dev) → 4.3.3 · #121 `minimatch` medium(dev) → 11.0.25(12-25 공개, 7일은 01-02 06:29 KST) · `@isaacs/nonrecursive-glob-match` moderate(dev). Dependabot 보안 업데이트 잡 `53098999370` 등 3건은 `update_files` 실패 — pnpm override 로 직접 고쳐야 한다. `pnpm audit --prod` high 2(ws).

### 0-64. Dependabot #89 patch·minor 6종 (2026-12-29) — squash 병합 `9e1974d` (main 갱신 뒤 PR CI 5체크 통과, main CI `52431680994` success, 운영 배포 `dpl_21pGU7r8NAKJivRep6tvP7yLHBHw` Ready — `/`·`/api/health`·`/login` 200, 배포 뒤 30분 warning·error 0) · 마이그레이션 없음

- supabase-js 2.121.0 · `@vercel/functions` 4.0.8 · lucide-react 1.96.0 · resend 6.51.2 · zustand 5.1.1 · vite 8.4.6(dev).
- **7일 규칙 예외(대표님 지시 12-29 "지금 병합")** — 원래 가능 시각은 12-31 14:15 KST(vite 8.4.6 공개 12-24 05:15Z). 공개 5~8일차에 병합. `pnpm audit --prod` 0 · Dependabot 알림 0(12-28).
- Dependabot `rebase` 요청에 10분간 응답이 없어 `gh pr update-branch` 로 main 을 합친 뒤 CI 를 다시 돌렸다.
- 그림자 대조(§14-5): 12-29 운영 DB 확인 결과 **실주문 0건·작업 지시 0건**(E2E 주문 제외, 건수만 조회) — 대상이 없어 미착수. 첫 실주문 뒤 진행.

### 0-63. 인쇄 흐름 e2e:auth 추가 (2026-12-28) — PR #90 squash 병합 `e64757a` (PR CI 5체크 통과, main CI `52317764850` success, 운영 배포 `dpl_BdxKD9xNrHz8JyjyuhTQB5Ts2Ev1` Ready — `/`·`/api/health`·`/login` 200) · 마이그레이션 없음 · 앱 코드 변경 없음

- `e2e/print-flow.spec.ts`: 제작 시작 → 작업 지시 '대기' 자동 생성 → 대기·접수 발송 409 `PRINT_JOB_NOT_PRINTED` → 대기→인쇄 완료 건너뛰기 409 → 인쇄 완료 뒤 발송 200 → 발송 뒤 되돌리기 409 `ORDER_NOT_IN_PRODUCTION`, 일반 사용자 403.
- 운영 데이터 안전: 전용 계정 `e2e+print-admin@100pbooks.test` 에 테스트 동안만 관리자 권한(afterAll 첫 단계에서 `user` 회수) · 가짜 `paid` 주문(실결제 없음) · 관리자 화면 미진입(API 만) · 작업 지시·주문·프로젝트·메일 대기열 정리 · 감사 로그는 남김(대표님 결정 12-28). 플래그 off 면 skip.
- `e2e-auth.yml` CI 서버 env 에 `PRINT_JOBS_ENABLED: "1"` — 시크릿 4개 등록 전까지 잡은 건너뜀(main 실행 `52317764846` success, 8단계 skip).
- 검증: 운영 URL 대상 `pnpm e2e:auth` **6 passed (1.8m)** · 정리 후 운영 DB 확인(테스트 계정 role `user`, 주문·프로젝트 0, 최근 30분 작업 지시·작업 지시 메일 0) · typecheck 0 · lint 0/0 · gitleaks clean.

### 0-62. 마이그레이션 0035 운영 적용 + `PRINT_JOBS_ENABLED=1` (2026-12-27) — 코드 변경 없음

- **0035 적용**: 대표님이 Supabase SQL Editor(프로젝트 `vprifnztvlduhpuwgdau`, 100p_books)에서 `supabase/migrations/0035_print_jobs.sql` 실행 → "Success. No rows returned".
  Aside 브라우저의 Supabase 로그인(printcard&MD2books 조직)에는 100p 프로젝트 권한이 없고, Claude in Chrome 확장 미연결·Chrome "Apple Events 자바스크립트 허용" 꺼짐이라 SQL 은 클립보드로 전달해 대표님이 붙여 넣고 실행했다.
- **postcheck**: `docs/sql/0035-postcheck.sql` 5개 항목을 한 쿼리로 묶어 실행 — 5행 전부 기대값 일치(RLS on · 정책 `admin select print jobs`/SELECT 1개 · anon/authenticated 쓰기 권한 0 · 인덱스 `print_jobs_one_active_per_order`·`print_jobs_status_created` · 트리거 `print_jobs_touch_updated_at`).
- **플래그**: Vercel Production 환경변수 `PRINT_JOBS_ENABLED=1` 추가(CLI) → 운영 배포 `dpl_FD9JgvV5QXeetmamJh9uvbxrKPRN`(`fae5bad`) 재배포 → `dpl_3KnBBHozY7rXx5EkBRrJuekxHZ2g` Ready, `100pbooks.vercel.app` 연결.
  `/`·`/api/health`·`/login` 200 · `/admin/print-jobs` 무인증 307 · `/api/cron/print-overdue` 무인증 401.
- 이제 관리자 "제작 시작" 시 작업 지시가 자동 생성되고, 대기·접수 상태 주문은 발송이 막힌다(런북 §14-4). 평일 08:30 지연 메일 cron 도 `flag_off` 로 건너뛰지 않는다.
- 미확인(대표님): 로그인 상태 대기열·묶음 인쇄·지연 표시 화면, 첫 실주문 작업 지시 생성, 아침 메일 실제 수신(Resend 키 O3 전에는 큐에만 쌓임), 처음 5건 그림자 대조.

### 0-61. 지연 작업 지시 아침 메일 + 공휴일 반영 + 관리자 로그인 후 쿼리 보존 (2026-12-27) — PR #88 squash 병합 `1b280eb` (PR CI 5체크 통과, main CI `52070627036` success, 운영 배포 `dpl_BMn3XNEj8jfJY51VDgEZMAJqkKc6` Ready — `/`·`/api/health`·`/privacy`·`/login` 200, `/api/cron/print-overdue`·`/api/admin/orders` 무인증 401, `/admin/orders?status=paid` → `/login?next=/admin/orders%3Fstatus%3Dpaid`) · 마이그레이션 없음

- **버그 수정**: `proxy.ts` 관리자 분기가 `loginRedirectTarget()` 사용 — 로그인 뒤 원래 쿼리(`?status=` 등)로 돌아온다(§0-60 관찰 항목 해소, 운영 확인).
- **공휴일**: `lib/print/aging.ts` 영업일에서 관공서 공휴일·대체공휴일 제외 — 2027(한국천문연구원 2027 월력 표, 우주항공청 월력요항 기준, 노동절·제헌절 포함 24일) + 2026-12-25. 선거일·임시공휴일은 지정 시 추가. `HOLIDAYS_COVERED_THROUGH`(2027) 해 12월부터 `aging.test.ts` 가 실패해 갱신을 알린다(런북 §14-7).
- **지연 아침 메일**: `/api/cron/print-overdue`(`30 23 * * 0-4` = 평일 08:30 KST) — 지연 작업 지시를 활성 관리자마다 1통(템플릿 `admin.print_overdue`, 주문 번호·단계·경과일·사양, 최대 30줄). 공휴일·플래그 off·지연 0건·같은 날 재호출은 건너뜀, `?dryRun=1`, 로그 `[cron/print-overdue] overdue=N recipients=M queued=K` / `skip=사유`. 받는 사람 조회 `productionTeamEmails()` 공용화.
- 검증(로컬): typecheck 0 · lint 0 · vitest 139 files 1,927 / 1 skip · build · e2e 12 · a11y 25 · gitleaks clean.
- 미확인: 실제 메일 발송(0035·`PRINT_JOBS_ENABLED=1` 뒤 — 그 전에는 `skip=flag_off`).

### 0-60. 작업 지시서 묶음 인쇄 + 경과·지연 표시 + 대기열 쿼리 테스트 (2026-12-27) — PR #87 squash 병합 `a13022b` (PR CI 5체크 통과, main CI `52067549477` success, 운영 배포 `dpl_37kkQfYC47NGc4WZExsp4XUBPD2j` Ready — `/`·`/api/health`·`/privacy`·`/login` 200, `/admin`·`/admin/print-jobs`·`/admin/print-jobs/sheets` 무인증 307) · 마이그레이션 없음

- `/admin/print-jobs/sheets?status=queued|accepted` — 한 단계의 작업 지시서를 A4 한 장씩 이어 한 번에 출력(오래된 순 50장, 상태 불변). 대기열 '대기'·'접수' 칸에 링크. 지시서 본문은 공용 `app/admin/print-jobs/PrintJobSheet.tsx`.
- 대기열 줄마다 "오늘 / N일째" 배지, 단계 기준 영업일 초과 시 '지연'(기본 대기 1 · 접수 2 · 인쇄 완료 1영업일, 한국 시간 월~금, 공휴일 미반영 — `lib/print/aging.ts`). 대시보드 '제작 중' 카드에 지연 수(있을 때만). `countOpenPrintJobs` 는 대기열과 같은 기준(취소 아님 + 주문 제작 중) 한 번 조회.
- 테스트용 인메모리 Supabase(`app/api/payments/_test/memory-supabase.ts`)가 임베드·`!inner`·점 표기 필터·`gte/lte/gt` 지원 → §0-59 의 카운트 쿼리 테스트 공백 해소(대시보드 카운트·대기열·묶음 조회·지연 계산).
- 검증(로컬): typecheck 0 · lint 0 · vitest 138 files 1,918 / 1 skip · build · e2e 12 · a11y 25 · gitleaks clean.
- 미확인: 로그인 화면 육안 확인 · 실제 프린터에서 묶음 페이지 나눔 · 지연 기준값(제안값 — 대표님 확정 시 상수만 수정).
- 관찰(기존 동작, **§0-61 에서 수정**): 무인증으로 `?status=accepted` 를 열면 로그인 리다이렉트의 `next` 에 쿼리가 빠져 로그인 후 '대기' 묶음으로 열린다(대기열 링크는 로그인 상태라 영향 없음).

### 0-59. 대시보드 '제작 중' 카드에 출고 대기 수 (2026-12-26) — PR #86 squash 병합 `f20c22f` (PR CI 5체크 통과, main CI `51955095545` success, 운영 배포 `dpl_5yJTjHwWhBcTfiNCinUhtsPMi8qY` Ready — `/`·`/api/health`·`/privacy`·`/login` 200, `/admin` 무인증 307) · 마이그레이션 없음

- `countOpenPrintJobs` 에 `printedWaiting`(작업 지시 printed + 주문 in_production). 카드 안내 "작업 지시 대기 N · 접수 M · 출고 대기 K", 0035 미적용이면 기존 문구.
- 검증(로컬): typecheck 0 · lint 0 · vitest 137 files 1,907 / 1 skip · build · e2e 12 · a11y 25.
- 미확인: 카운트 쿼리 전용 유닛 테스트 없음(인메모리 Supabase 가 `!inner` 필터 미지원) · 대시보드 육안 확인(0035·플래그 on 뒤).

### 0-58. 작업 지시서 QR + 대기열 최근 7일 출고 칸 (2026-12-26) — PR #85 squash 병합 `045f2fe` (PR CI 5체크 통과, main CI `51953372209` success, 운영 배포 `dpl_EhvkPPSjBbNsD1BJSCtnJn6ELroL` Ready — `/`·`/api/health`·`/privacy`·`/login` 200, `/admin/print-jobs`·`/admin/print-jobs/:id/sheet` 무인증 307) · 마이그레이션 없음

- 작업 지시서 머리글에 주문 상세(관리자) QR — 새 의존성 `qrcode-generator` 2.0.4(2025-08-07, 의존성 0, MIT, 고정). `lib/print/qr.ts` 가 서버에서 SVG path 계산(HTML 주입 없음). 주소 `NEXT_PUBLIC_APP_URL` → 요청 origin, 아니면 생략.
- 제작 대기열 '최근 7일 출고' — 발송분의 택배사·송장번호·발송 시각(배송지·연락처 미조회).
- 인계 문서 `docs/NEXT-SESSION-PROMPT.md` 12-26 최신 상태 절, `PRINT-ORDER-DECISIONS.md` QR 반영.
- 검증(로컬): typecheck 0 · lint 0 · vitest 137 files 1,907 / 1 skip · build · e2e 12 · a11y 25 · prod audit 0 · gitleaks clean.
- 미확인: 로그인 화면 육안 확인 · 휴대폰 QR 실제 스캔(첫 출력 때).

### 0-57. 제작 대기열에서 바로 발송 + 인쇄 전 발송 차단 (2026-12-26) — PR #84 squash 병합 `7bf0d15` (PR CI 5체크 통과, main CI `51951020679` success, 운영 배포 `dpl_E8iJ24Xew6MYor95ZKaDQ5hsqNhA` Ready — `/`·`/api/health`·`/privacy`·`/login` 200, `/admin/print-jobs` 무인증 307, `POST /api/admin/orders/:id/transition` 무인증 401) · 마이그레이션 없음

- `/admin/print-jobs` '인쇄 완료' 줄에 택배사(CJ대한통운·로젠택배) + 송장번호 "발송" 칸 — 기존 주문 전이 API 를 그대로 써 고객 발송 메일·감사 로그 동일. 다른 택배사는 주문 화면 송장 입력.
- 발송 전이: 활성 작업 지시가 대기·접수면 409 `PRINT_JOB_NOT_PRINTED`. 작업 지시 없음·조회 실패(플래그 off·0035 적용 전)면 기존처럼 진행 → 현재 운영 흐름 불변.
- `lib/orders/carriers.ts` 로젠택배를 CJ 다음으로 + `IN_HOUSE_CARRIERS`. `eslint.config.mjs` 에 `.claude/**` 제외 → 로컬 `pnpm lint` 0(이전 18,040건은 worktree 사본).
- 검증(로컬): typecheck 0 · lint 0 · vitest 135 files 1,902 / 1 skip · build · e2e 12 · a11y 25 · gitleaks clean.
- 미확인·보류: 대기열 발송 칸 육안 확인(로그인 필요) · 송장 Excel 의 택배사별 업로드 양식(CJ·로젠 실제 양식 수령 후).

### 0-56. 사내 인쇄 작업 지시 대기열 (2026-12-26) — PR #83 squash 병합 `cda56a7` (PR CI 5체크 통과, main CI `51936523026` success, 운영 배포 `dpl_7txrksehRgakBtXma9GPpoDpupyA` Ready — `/`·`/api/health`·`/privacy`·`/login` 200, `/admin/print-jobs` 무인증 307→로그인, `POST /api/admin/print-jobs/:id` 무인증 401, `/privacy` 에 "CJ대한통운, 로젠택배" 반영 확인)

- 배경: 개발·운영·인쇄를 자사가 직접(대표님 12-25) → 외부 발주(Storige 경유·메일) 대신 내부 작업 지시 대기열. 결정 기록 `docs/PRINT-ORDER-DECISIONS.md`(12-26 답: 내지 아르떼 160g · 알림 권장안 + 종이 작업 지시서 · CJ대한통운 + 로젠택배 · B 권장안).
- 마이그레이션 `0035_print_jobs.sql`(추가 전용) — 주문당 활성 1건(부분 유니크), queued→accepted→printed / cancelled, 사양 스냅샷 jsonb, admin SELECT 만 + anon/authenticated 쓰기 회수. 확인 `docs/sql/0035-postcheck.sql`, 정적 가드 `lib/security/migration-0035-guard.test.ts`.
- 연동: 제작 시작(paid→in_production) 클레임 승자가 생성(**`PRINT_JOBS_ENABLED=1` 일 때만, 기본 off**) · 관리자 전이·관리자 환불·토스 웹훅 환불/취소 시 자동 취소 + 제작팀 "작업 중지" 메일(환불은 막지 않음) · 접수·인쇄 완료면 PDF 재생성 409.
- 화면: `/admin/print-jobs`, `/admin/print-jobs/:id/sheet`(A4, 인쇄 시 관리자 틀 숨김), 주문 상세 "인쇄 작업 지시" 칸, 대시보드 "제작 중" 카드 대기·접수 수. 메일 `admin.print_job`(활성 관리자 전원, 배송지·연락처 없음).
- `/privacy` 수탁자: "인쇄·배송 협력업체(계약 시 고지)" → "CJ대한통운, 로젠택배", 인쇄용 파일 제외.
- 검증(로컬): typecheck 0 · lint 0(`.claude/worktrees` 제외 — #82 worktree 가 `eslint .` 범위에 들어가는 기존 문제) · vitest 135 files 1,899 / 1 skip · build 0 · e2e 12 · a11y 25.
- **남은 일(오너)**: ① 운영 DB 에 0035 적용 + postcheck ② 그 뒤 Vercel `PRINT_JOBS_ENABLED=1` + 재배포(순서 필수, 런북 §14) ③ 관리자 대기열·작업 지시서 화면 육안 확인(미확인) ④ 처음 5건 그림자 운영 대조 기록 ⑤ 표지 용지·후가공·제본·인쇄 색상·색공간 확정 → `lib/print/spec.ts`.
- 보류: 작업 지시서 QR(새 라이브러리 필요), 이용약관 99행 "결제·인쇄·배송 위탁사" 표현(법무 검토), 택배사 법인 상호.
- 12-26 03:30 pii-retention 첫 audit_logs 포함 실행: `gifts=0/0 email_jobs=0/0 audit_logs=0/0 more=false`.

### 0-55. 3순위·오픈 후 과제 묶음 (2026-12-25) — PR #78~#81 squash 병합(각 PR CI 5체크 통과, main CI `51731538450` success, 운영 배포 `dpl_FRNW8FGg2agbuncp4vpsuNCvi1sg` Ready — `/`·`/api/health`·`/privacy`·`/login` 200, cron 2종 무인증 401) · 마이그레이션 없음 · #82 는 열린 채 보류
- **#78 `4989f2b` 감사 로그 접속 정보 1년**(대표님 결정): pii-retention cron 3번째 대상 — `audit_logs` 생성 365일 경과 행의 `ip_address`·`user_agent` → null(작업 기록 유지). 로그 줄에 `audit_logs=가림/대상`. 직원 정보라 `/privacy` 불변, 런북 §13 표에 추가.
- **#79 `ca008af` `@vercel/functions` 4.0.5**: 메이저 변경은 Node 22 최소뿐. Dependabot #75 대체(자동 종료 대기 — 안 닫히면 수동 close).
  - `@napi-rs/canvas` 1.2.1 재평가: PDF text 케이스 잉크 **−13.4%**(1.1 은 −9.03%) → §0-34 대로 1.0.13 고정 유지, 실물 교정 후 재평가.
- **#80 `84d003d` e2e:auth CI**(대표님 결정: staging 없이 운영 DB): `.github/workflows/e2e-auth.yml` — main push(앱 경로)·수동만, concurrency 1, environment `e2e-production` 시크릿, 산출물 업로드 없음. **시크릿 미등록 → 현재는 "건너뜀"으로 성공**(첫 실행 `51731538347` 확인). 대표님이 시크릿 4개(Supabase URL·anon·service role·Toss 테스트 client key) 등록 후 수동 실행으로 첫 검증.
- **#81 `011077a` Storige 403 `FILE_SITE_UNASSIGNED`**: Storige 가 12-25 13:21 KST 배포(소유 사이트 미기록 옛 파일 DELETE 거절). `deleteFile` 이 구분하고, storige-retention 은 fileId 를 `audit_logs`(`storige.delete_unassigned`)에 남긴 뒤 참조를 비움(배치 앞자리 막힘 방지, 기록 실패 시 참조 유지). 운영 100p 소유 파일 0건이라 현재 영향 없음.
- **#82 Tailwind 4.3.5 + tailwind-merge 3**(브랜치 `chore/tailwind-4`, 열림): 공개 44장 중 40장 픽셀 동일. **로그인 화면(편집기·주문서·마이페이지·관리자) 육안 확인 후 병합** — 대표님 확인 대기. 지원 브라우저 Safari 16.4+/Chrome 111+/Firefox 128+.
- **보류**: TypeScript 7·ESLint 10 — typescript-eslint·eslint-config-next(TS <6.1, 번들 플러그인 ESLint ≤9) 미지원. Sentry 계속 보류(대표님).
- **인쇄 자동 발주**: Storige 회신 — 발주 API 없음·일정 없음 → ①(Storige 경유) 전제 금지. ③(메일 반자동) 골격을 플래그 off 로 만들지는 대표님 결정(인쇄소·사양·배송 주체·수신 주소) 후. ③ 설계 시 인쇄소 수신 확인 전 Storige DELETE 금지(Storige 요청).
- 로컬 Vercel CLI 68 → 69.5.1(7일 규칙).

### 0-54. 개인정보 보관 정리 cron 실행 로그 (2026-12-25) — PR #77 `c8fca80` squash 병합(PR CI 5체크 통과, main CI `51720399555` success, 운영 배포 `dpl_E67ovbM6PY3EHm1zjmt9HcZy16FQ` Ready — `/`·`/api/health` 200, `/api/cron/pii-retention` 무인증 401) · 마이그레이션 없음
- **배경**: §0-52 의 12-25 확인 — 라우트에 `console` 출력이 없어 12-19~25 실행 기록이 로그에 0건, 실행 여부·가린 건수를 사후 확인할 수 없었다.
- **변경**: 매 실행 info `[cron/pii-retention] gifts=가림/대상 email_jobs=가림/대상 more=…`(건수만, dryRun 이면 앞에 `dryRun`) · 조회·변경 실패 4경로는 warn `[cron/pii-retention] 실패 <코드>: <메시지>` 후 500. 동작 불변.
- **검증**: vitest 131 파일 1,867 / 1 skip(+2 — 로그 형식·개인정보 미포함, 조회 실패 시 500·warn·변경 없음) · typecheck · lint · build · pdf 5 · e2e 12 · a11y 25 · gitleaks clean.
- **확인할 것**: 다음 실행(12-26 03:30 KST = 12-25 18:30 UTC)부터 Vercel 런타임 로그에서 `cron/pii-retention` 검색 시 한 줄이 보여야 한다. 12-19~25 실행분은 로그 없음(dryRun 으로만 확인).
- **함께 하려던 patch·minor 5종은 연기**(사용자 결정): vite 8.4.6·zustand 5.1.1·supabase-js 2.121.0·lucide 1.96·resend 6.51.2 가 모두 12-21~24 릴리스 → 2027-01-01 이후 `pnpm outdated` 로 다시 고른다.

### 0-53. Dependabot #120 parse5 DoS 해소 — fabric>jsdom 제거 (2026-12-25) — PR #76 `d1d4af6` squash 병합(PR CI 5체크 통과, main CI `51717889151` success, 운영 배포 `dpl_9yRTv1yb8aRBYnhhwaFPJQdgW89i` Ready — `/`·`/api/health`·`/privacy`·`/login` 200) · 마이그레이션 없음
- **알림**: #120 `parse5` <8.1.1 DoS(GHSA-wp8c-jm64-5g84, high, 12-23 신규) — 경로 `fabric 7.4.0 → jsdom 26.1.0(선택 의존성, fabric/node 전용) → parse5 7.3.0`. 앱은 브라우저용 `fabric`(`exports["."]` = `dist/index.min.*`)만 쓰고 서버 빌드에 jsdom require 없음 → 운영 도달 경로 없음.
- **변경**: `pnpm.overrides` 에 `"fabric>jsdom": "-"`(기존 `fabric>canvas` 와 같은 방식, lockfile 24개 패키지 감소) · dev 전용 moderate `postcss-selector-parser`(tailwindcss 3 → postcss-nested) override `^6.1.5` → `^6.1.6`. 테스트용 jsdom 31 은 parse5 8.1.1 이라 무관.
- **결과**: #120 **fixed**(2026-12-25 03:34Z) → 열린 Dependabot 알림 0 · `pnpm audit` prod·dev 0.
- **검증**: typecheck 0 · lint 0/0 · vitest 131 파일 1,865 / 1 skip · build · pdf 5(baseline 불변) · e2e 12 · a11y 25 · gitleaks clean.
- **같은 PR 문서 정정**: 12-25 NEXT-SESSION-PROMPT 의 "Dependabot 0"·"열린 PR 0" 은 틀렸다 — #120(12-23)과 **Dependabot PR #75(12-21, `@vercel/functions` 3.13.0 → 4.0.4 메이저)** 가 열려 있었다. #75 는 오픈 뒤로 미룬 메이저라 미처리(병합·닫기는 사용자 결정).
- **세션 메모**: 12-25 작업 중 샌드박스 안 Bash 가 `echo` 까지 전부 실패 — 샌드박스 해제로 정상화, 그 사이 파일 변경 없음 확인.

### 0-52. 개인정보 보관 기간 정리 cron (2026-12-19) — PR #74 `1d69f1c` squash 병합(PR CI 5체크 통과, main CI `50455247404` success, 운영 배포 `dpl_4EZ8nvWJaer8cpkqd38a2WUnF3kj` Ready — `/`·`/api/health`·`/privacy` 200, `/api/cron/pii-retention` 무인증 401) · 마이그레이션 없음
- **결정(대표님, 12-19)**: 선물 받는 사람 이메일·메시지는 수령 또는 수령 기한(expires_at) 후 **30일**, 메일 기록(받는 주소·이름·본문·템플릿 변수)은 생성 후 **90일**에 가린다. 방침 문구도 반영.
- **변경**: `lib/privacy/retention.ts`(기간 상수·가림 패치·`REDACTED_EMAIL = redacted@redacted.invalid`) · `/api/cron/pii-retention`(매일 18:30 UTC = 03:30 KST, 테이블별 배치 500, `?dryRun=1`) · 관리자 메일 재시도는 가린 잡을 `EMAIL_REDACTED`(409)로 거절 · `/privacy` 3절 두 문장 추가(최종 수정일 12-19, 시행일 12-10 유지).
- **안전장치**: 행은 지우지 않고 값만 가림(선물 기록은 계약·결제 5년 보존). 수령 가능한 선물·`pending`·`sending` 메일은 대상 아님, 메일 UPDATE 는 상태 조건 재확인. 가린 주소가 "처리됨" 표시 겸용이라 재실행 멱등.
- **검증**: vitest 131 files · 1,865 / 1 skip(신규 9 — 필터를 실제 평가하는 인메모리 테이블로 가림·비가림 양방향 고정) · build · pdf 5 · e2e 12 · a11y 25 · gitleaks clean.
- **남은 것(대표님)**: `/privacy` 문구 법무 검토(`/refund` 와 함께, 시행일·사전 공지 여부 포함) · 원하면 첫 실행(12-20 03:30 KST) 전에 `?dryRun=1` 로 대상 건수 확인. 첫 실행부터 운영 값이 되돌릴 수 없게 바뀐다.
- **12-25 확인 — 실행 결과가 로그에 남지 않는다**: 라우트에 `console` 출력이 없어 Vercel 런타임 로그(12-19~25)에 `pii-retention` 기록 0건(같은 기간 로그가 남는 cron 은 `process-emails`·`orphan-photos` 뿐). 실행 여부·가린 건수는 dryRun 으로만 확인 가능(런북 §13). **후속**: 매 실행 건수 한 줄 로그 추가(개인정보 없이).

### 0-51. 환불·불량 신청 접수 시 관리자 알림 메일 (P8 후속, 2026-12-19) — PR #73 `09a121d` squash 병합(PR CI 5체크 통과, main CI `50452232962` 3잡 success, 운영 배포 `dpl_E3YtsVmYWpQie6T4SAz9Xv1hoE4B` Ready — `/`·`/api/health` 200, `/mypage/orders` 비로그인 307) · 마이그레이션 없음
- **변경**: 템플릿 `admin.refund_requested`(주문 번호·신청 종류·사유 분류·관리자 주문 링크만 — 고객 이름·연락처·신청 본문 제외) · `lib/orders/refund-request-alert.ts`(활성 관리자 전원 `profiles.role='admin'`·탈퇴 제외·이메일 중복 제거 → `enqueueEmail`, `after()` 로 응답 뒤 실행, throw 없음) · `POST /api/orders/[id]/refund-request` 접수 성공 시에만 예약(`toss_order_id` 조회 추가).
- **안전장치 확장**: `lib/email/worker.test.ts` — `enqueueEmail` 을 쓰는 lib 모듈이 생기면 그 모듈을 import 하는 라우트까지 따라가 `maxDuration` < `IMMEDIATE_SEND_GRACE_MS` 검사.
- **검증**: typecheck 0 · lint 0/0 · vitest 129 files 1,856 / 1 skip(신규 8) · build · test:pdf 5(baseline 불변) · e2e 12 · a11y 25 · gitleaks no leaks.
- **미확인**: 실제 발송 — O3(Resend 키) 이후. 그 전 신청 알림은 email_jobs pending 으로 남았다가 키 등록 후 cron 이 발송. 관리자 계정 이메일이 실제 확인하는 메일함인지 — 오너.

### 0-50. 사용자 화면 확인창 공용 다이얼로그화 + resend 6.50 + 원격 브랜치 정리 (2026-12-19) — PR #72 `20e6c3d` squash 병합(PR CI 5체크 통과, main CI `50448901968` 3잡 success, 운영 배포 `dpl_J3QousLLEm5eHQ2rJ1r1g8KLQXf8` Ready — `/`·`/api/health` 200, `/mypage/trash`·`/mypage/photos` 비로그인 307) · 마이그레이션 없음
- **ConfirmDialog 공용화**: `components/admin/ConfirmDialog.tsx` → `components/ui/ConfirmDialog.tsx`(동작 불변, 관리자 7곳 import 경로만).
- **사용자 화면 `window.confirm` 교체**: 휴지통 영구 삭제(원본·썸네일 삭제·되돌릴 수 없음 안내, purge 라우트의 storage 삭제 확인) · 사진 보관함 휴지통 이동(빈 자리 표시·복원 가능 안내). 남은 `window.confirm` 은 편집기 "저장하지 않고 나가기" 2곳(브라우저 이탈 흐름에 묶여 유지).
- **resend** 6.48.0 → 6.50.0. `pnpm audit --prod` 0건.
- **원격 브랜치 정리**: PR #66~#71 의 병합 완료 브랜치 6개 삭제(각 원격 tip 이 PR head 와 일치 확인 후), #72 는 병합 시 삭제 → 원격은 `main` 만.
- **검증**: typecheck 0 · lint 0/0 · vitest 128 files 1,848 / 1 skip(신규 2 — TrashClient 취소/확인·window.confirm 미사용) · build · test:pdf 5(baseline 불변) · e2e 12 · a11y 25 · gitleaks no leaks.
- **미확인**: 로그인 상태 실제 확인(마이페이지 사진 보관함·휴지통 확인창) — 오너.

### 0-49. 화면 밖에서 끝난 업로드 사진을 편집기에 바로 반영 (P13 후속, 2026-12-19) — PR #71 `cd13002` squash 병합(PR CI 5체크 통과, main CI `50446827984` 3잡 success, 운영 배포 `dpl_GM2frLd3Cc2JeQXPGySGXwaR4dqV` Ready — `/`·`/api/health` 200, `/upload`·`/projects` 비로그인 307) · 마이그레이션 없음
- **문제**: P13 으로 업로드가 화면 밖에서도 계속되지만, 편집 화면은 진입 시점 서버 데이터라 그 뒤에 끝난 사진이 새로고침 전까지 안 보였다.
- **변경**: `lib/image/use-upload-refresh.ts` — `useUploadRefreshSignal`(이 프로젝트 사진이 새로 `done`=서버 complete 확인 → 3초 단위로 모아 신호, 남은 업로드 0 이면 즉시, 다른 프로젝트·실패·큐 리셋은 무시) · `useRefreshOnUpload`(→ `router.refresh()`). 적용: 편집기 개요(사진 수·페이지 만들기), 표지 편집기(projectPhotos 시트 — 새 사진은 서버가 내려준 URL 로 썸네일), `PhotoPickerDialog`(열린 동안 재조회). 내지 편집기는 사진 선택 창 경유라 별도 변경 없음.
- **검증**: typecheck 0 · lint 0/0 · vitest 127 files 1,846 / 1 skip(신규 5) · build · test:pdf 5(baseline 불변) · e2e 12 · a11y 25 · gitleaks no leaks.
- **미확인**: 로그인 상태 실제 확인(업로드 중 편집기·표지 편집기로 이동 → 사진 수·목록 증가) — 오너.

### 0-48. 의존성 patch·minor 묶음 + UX P11 마무리 (2026-12-18) — PR #70 `a53e258` squash 병합(PR CI 5체크 통과, main CI `50258292312` 3잡 success, 운영 배포 `dpl_HydXhbbwLMbX8ezcripc4WJwjDYS` Ready — `/`·`/refund`·`/api/health` 200, `/upload`·`/admin` 비로그인 307) · 마이그레이션 없음
- **의존성(같은 메이저 안)**: next·eslint-config-next 16.5.1 → **16.5.3** · supabase-js 2.120.0 → 2.120.1 · radix dialog·toast 1.3.6 · dropdown-menu 2.3.1 · slot 1.5.4 · lucide-react 1.94 · resend 6.48 · fflate 0.8.4 · dev: playwright 1.66.1 · jsdom 31.3 · vite 8.4.4 · postcss 8.5.35 · tsx 4.23.16 · @types/react 19.3.4(override 포함). `pnpm audit --prod` 0건.
  - **제외**: 메이저(TypeScript 7·ESLint 10·Tailwind 4·tailwind-merge 3·@vercel/functions 4) — 별도 작업. `@napi-rs/canvas` 1.2 — PDF 인쇄 결과 변경 가능, O2 실물 인쇄 후 결정.
  - 함정: Playwright 1.66.1 은 Chromium headless shell **1260** 필요 — 로컬은 `pnpm exec playwright install chromium` 선행(CI 는 매 실행 설치).
- **P11 마무리**: `OrderActions`(관리자 주문 상세) `window.confirm` 6곳 → `useConfirm` 다이얼로그(주문 취소·환불 상태만 기록·검증 미통과 강제 발주·PDF 재생성·결제 상태 수렴·PDF 재시도, 요청 로직 불변). `AttendanceClient` → `useAdminList`·`adminFetch`(조건 변경 시 abort). 관리자 화면 `window.confirm` 0건.
- **검증**: typecheck 0 · lint 0/0 · vitest 126 files 1,841 / 1 skip · build(16.5.3) · test:pdf 5(baseline 불변) · e2e 12 · a11y 25 · gitleaks no leaks.
- **미확인**: 관리자 주문 상세 확인 다이얼로그·출석 화면 실제 클릭(고객 정보 화면이라 열지 않음) — 오너.

### 0-47. 화면을 옮겨도 사진 업로드 계속 + 전역 진행 표시 (UX P13, 2026-12-18) — PR #69 `110145b` squash 병합(PR CI 5체크 통과, main CI `50255586288` 3잡 success, 운영 배포 `dpl_4Ukt3oQseeoEyDvVHvJTbw5NuPzL` Ready — `/`·`/api/health` 200, `/upload`·`/projects` 비로그인 307) · 마이그레이션 없음
- **원인**: `UploadQueue` 가 업로드 화면 컴포넌트 수명에 묶여 언마운트 시 `destroy()`(진행 중 abort). store(zustand)는 이미 전역이었다.
- **변경**: 언마운트에서 destroy 하지 않음 → 큐·store 가 앱 전역에 남아 계속 업로드. `decideUploadSession` — 같은 프로젝트 진행 중 `reuse`(이어서 표시) · 다른 프로젝트 진행 중 `blocked`(끊지 않고 안내, 끝나면 자동 전환) · 쉬는 큐 `fresh`(리셋 후 서버 사진 복원). `components/upload/UploadActivity.tsx`((사용자) 레이아웃 1회) — 업로드 화면 밖 하단 진행 카드·완료/실패 알림, 업로드 중 beforeunload 경고, pagehide complete 확정(sendBeacon). 화면 안 이동 확인창 제거, 안내 문구 갱신.
- **검증**: typecheck 0 · lint 0/0 · vitest 126 files 1,841 / 1 skip(신규 16) · build · test:pdf 5(baseline 불변) · e2e 12 · a11y 25 · gitleaks no leaks.
- **미확인·한계**: 로그인 상태 실제 확인(업로드 중 화면 이동 → 하단 카드·완료, 모바일 포함) — 오너. 편집기 화면은 진입 시점 사진 목록(이후 끝난 사진은 사진 선택 창에서 보임). 모바일 다른 앱 전환 시 브라우저가 업로드를 멈출 수 있음(돌아오면 재시도 안내).

### 0-46. 업로드 진행 패널·이탈 안내 + UX P11·P14 (2026-12-17) — PR #68 `73d4ee6` squash 병합(PR CI 5체크 통과, main CI `49962018579` 3잡 success, 운영 배포 `dpl_9zTJQb854xd4qVyYEJ4YZGQmRCQT` Ready — `/`·`/api/health` 200, `/upload`·`/admin` 비로그인 307) · 마이그레이션 없음
- **업로드(오너 요청)**: 진행률은 있었지만 1.5px 막대·작은 숫자라 눈에 안 띄었고, "떠나면 중단" 안내는 링크 클릭 확인창에만 있었다 → `UploadProgressPanel`(장수·큰 %·두꺼운 막대·완료/남은/실패), 업로드 중 상시 안내 박스, 탭 제목 진행률, 다른 앱·탭에서 돌아왔을 때 멈춘 업로드 재시도 toast, 이탈 확인 문구 정리. 근본 해결(화면 이동 중에도 업로드 계속)은 P13 으로 남김.
- **P14**: 콘텐츠 저장 → `content.update` 감사 로그(바뀐 키 요약만, 값 본문 없음 — `lib/content/audit-summary.ts`). `GET /api/admin/discounts/[id]` 사용 내역(최근 200건, 이메일은 profiles 2단계 조회 — `discount_uses.user_id` 는 auth.users FK) → "내역" 모달이 빈 목록 대신 실제 내역.
- **P11**: `lib/admin/client/use-admin-list.ts`(조회·abort·로딩·오류 — 6개 목록 화면 회원·메일·할인·감사·주문·PDF 잡) · `admin-fetch.ts`(응답 봉투·네트워크 오류, 리소스 화면 비 JSON 응답 예외 해소) · `components/admin/ConfirmDialog.tsx` `useConfirm`(window.confirm 대체 — 회원 권한·메일 재발송·PDF 잡 재시도·책 사이즈·리소스 삭제). 순감 약 260줄. **제외**: 주문 상세 `OrderActions`(다단 확인)·출석 화면(응답 모양 다름).
- **검증**: typecheck 0 · lint 0/0 · vitest 123 files 1,825 / 1 skip(신규 23) · build · test:pdf 5(baseline 불변) · e2e 12 · a11y 25 · gitleaks no leaks.
- **미확인**: 로그인 화면 실제 클릭(업로드 진행 패널·탭 전환 후 안내, 관리자 할인 내역·확인 다이얼로그·콘텐츠 감사 로그) — 오너 확인.

### 0-45. 편집기 개선 ②~④ — 템플릿 미리보기·텍스트 속성 이중 표시·영문 "Untitled" (2026-12-17) — PR #67 `d72298f` squash 병합(PR CI 5체크 통과, main CI `49951321501` 3잡 success, 운영 배포 `dpl_9RkKLfwgMfDvickZB4f9LKNYE9LC` Ready — `/`·`/api/health` 200, `/projects`·`/upload` 비로그인 307) · 마이그레이션 없음
- **② 템플릿 선택 창 미리보기 깨짐**: 카드가 `rounded-full` Button(알약)이라 미리보기가 타원으로 잘리고, 크기 없는 SVG 가 칸 좌상단에 작게 그려졌다 → 네모 카드 + `[&>svg]:h-full w-full`. 같은 구조인 **콜라주 템플릿 창도 함께** 수정.
- **③ 데스크톱 텍스트 속성 이중 표시**: lg(1024px) 이상은 우측 SelectionPanel 이 항상 보이는데 "텍스트" 도구가 같은 패널을 하단 시트로 또 열어 캔버스를 가렸다 → lg 이상은 텍스트만 추가(`lib/editor/panel-visibility.ts`, PageEditor·CoverEditor). lg 미만은 기존대로 시트.
- **④ 영문 "Untitled"**: DB 기본 제목을 편집기·표지 제목 입력칸에서 비우고 "포토북 제목을 입력하세요"(`lib/projects/title.ts`), 책등 안내 "제목", 입력 maxLength 80(서버와 동일). **인쇄 영향**: 제목 없이 만든 기본 표지가 "Untitled" 를 실제 글자로 넣어 인쇄될 수 있었다 → 기본 표지는 빈 텍스트 + "표지 제목" 안내(인쇄 안 됨, cover page·`build-job` 기본 표지). DB 값은 그대로(`/upload` 빈 draft 재사용 조건).
- **검증**: typecheck 0 · lint 0/0 · vitest 118 files 1,802 / 1 skip(신규 20 — 제목 규칙·기본 표지 5종 "Untitled" 없음·패널 기준·템플릿 카드 모양) · test:pdf 5(baseline 불변) · build · e2e 12 · a11y 25.
- **미확인**: 로그인한 편집기에서 실제 클릭(템플릿 창·텍스트 도구·제목칸) — 오너 확인. **범위 밖**: 이미 "Untitled" 글자로 저장된 표지는 그대로 인쇄(PDF 정규화로 고칠 수 있으나 인쇄 결과 변경이라 별도 결정).

### 0-44. UX P8 — 환불·불량 신청(관리자 승인) + 주문 진행 타임라인 (2026-12-16~17) — PR #66 `ef74dbe` squash 병합(PR CI 5체크 통과, main CI `49942402819` 3잡 success, 운영 배포 `dpl_6BCkcMVUkVVLrnNML839QrzoECxE` Ready — `/`·`/terms`·`/refund`(12-16 개정 반영)·`/login`·`/api/health` 200, `/mypage/orders` 비로그인 307, `/api/admin/orders`·신청 POST 비로그인 401) · **마이그레이션 0034 운영 적용(2026-12-17, 오너 SQL Editor)**
- **오너 결정(12-16)**: 제작 전 환불은 "고객 신청 → 관리자 승인" · 제작 후 불량·배송 사고는 "사유 글만"(사진 없음) · 타임라인에 "제작 시작 시각" 추가(DB 마이그레이션).
- **DB `0034_refund_requests_and_order_timeline.sql`**: `orders.in_production_at`·`cancelled_at`·`refunded_at` + `orders_stamp_status_times`(BEFORE UPDATE OF status — 해당 상태로 바뀌고 컬럼이 비어 있을 때만 기록). `refund_requests`(kind pre_production|defect · category 8종 · reason 1~1000자 · status requested|approved|rejected · admin_note · resolved_by/at) — RLS 본인 SELECT 만, anon·authenticated 쓰기 권한 없음(쓰기는 service_role 라우트), **주문당 대기 신청 1건**(부분 유니크). `orders_close_refund_requests`(SECURITY DEFINER, AFTER UPDATE OF status) — 주문이 `refunded` 가 되면 대기 신청을 '처리 완료'로 닫는다. 두 트리거 함수 EXECUTE 는 public·anon·authenticated 에서 회수.
- **규칙 정본 `lib/orders/refund-request.ts`**: `paid` → 제작 전 환불 신청(변심·주문 실수·기타) · `in_production` → 신청 불가(안내) · `shipped`/`delivered` → 불량·사고 신청(배송 완료 +7일, 배송 완료 기록 없으면 발송 +14일) · 그 외 대상 아님. 라우트와 화면이 같은 함수로 판정. `buildOrderTimeline` — 결제 완료 → 제작 시작 → 발송 → 배송 완료, 취소·환불은 기록된 단계 + 종료 표시.
- **API**: `POST /api/orders/[id]/refund-request`(본인 주문 · 레이트 리밋 `refund-request` 10/h · 중복 대기 23505 → 409 `REFUND_REQUEST_EXISTS`) · `POST /api/admin/refund-requests/[id]`(approve/reject, reject 는 답변 필수 · `status='requested'` 조건부 UPDATE → 이미 처리 409 · 감사 로그 `refund_request.approve|reject`). **이 기능은 돈을 움직이지 않는다** — 전액 환불은 기존 관리자 환불 버튼, 그러면 트리거가 신청을 닫는다.
- **화면**: 고객 주문 상세에 `OrderTimeline`·`RefundRequestPanel`(신청 다이얼로그 · 처리 상태 · 관리자 답변 · 기한 안내) · 관리자 주문 상세 `RefundRequestsAdmin`(대기 배너·처리 버튼) · 관리자 주문 목록 대기 건수 배너·"신청 주문만 보기"·행 배지(`GET /api/admin/orders?refundRequested=1`, 응답 `openRefundRequests`). 상태 안내(`orderStatusGuide`) paid·제작 시작 문구를 신청 흐름으로 교체.
- **법적 문서**: `/refund` 2026-12-16 개정 — 결제 후 환불·교환을 마이페이지 주문 상세에서 신청(전화 병행). **오너 법무 검토 필요**(시행일 문구 포함).
- **검증**: typecheck 0 · lint 0/0 · vitest 115 files 1,784 passed / 1 skip(신규 42 — 규칙 19 · 고객 라우트 11 · 관리자 라우트 5 · SSR 렌더 7) · build OK · a11y 25. 0034 는 로컬 Postgres 15 에서 2회 적용(재실행 안전) + 중복·빈 사유 차단 · RLS 타인 0행·쓰기 차단 · 상태 시각 기록 · 환불 시 신청 자동 종료 확인. 운영 적용 후 `scripts/verify-0034.ts`(읽기 전용): 신규 컬럼·테이블 조회 ok, anon `42501`.
- **미확인**: 운영 트리거 생성 여부는 REST 로 볼 수 없다(SQL Editor `select tgname from pg_trigger where tgrelid='public.orders'::regclass`) · 실화면 클릭 확인(운영 로그인 필요 — 오너) · 0034 이전 주문은 제작 시작 시각이 없어 타임라인에 "—".
- **후속**: 신청 접수 시 관리자 메일 알림(Resend 미설정 — O3 이후).
- **함정**: 운영 DB(`vprifnztvlduhpuwgdau`)는 MCP 권한 없음(`-32600`) — 이번에도 오너가 SQL Editor 로 적용, 적용 전후를 `verify-0034.ts` 로 확인. 로컬 `initdb`/`pg_ctl` 은 셸 로캘이 ko_KR 이면 "postmaster became multithreaded" 로 기동 실패 → `LC_ALL=C`.

### 0-43. 송장 Excel 의 exceljs 제거 — fflate 로 xlsx 직접 조립 (2026-12-16) — PR #65 `86a6aa9` squash 병합(PR CI 5체크 통과, main CI `49755325496` 3잡 success, 운영 배포 `dpl_E6MU7XeGCDGTWNbHpwFiQVdXYnQt` Ready — `/`·`/terms`·`/login`·`/api/health` 200, `/api/admin/orders/export` 비로그인 401) · 마이그레이션 없음
- **배경**: 남은 Dependabot 알림 #119 unzipper(high)·#116 glob(moderate)은 둘 다 exceljs 4.4.0 경유. exceljs 는 2024-12 이후 새 버전이 없고(4.4.1-prerelease 도 unzipper ^0.11 이라 패치 0.12.5 미달), glob 은 archiver 5 → glob 7 이라 패치(14.0.6)를 override 로 강제할 수 없음 → "exceljs 갱신 대기"는 해소 수단이 아님. 사용처는 관리자 송장 다운로드(`lib/admin/excel.ts`) 한 곳, 쓰기 전용.
- **대안 비교 후 선택**: write-excel-file 4.x(12-10~14 사이 7개 릴리스, archiver-node→readdir-glob 경유 의존성) · SheetJS npm 0.18.5(정체·취약점) · xlsx-js-style(2022 정체) · exceljs 포크(같은 unzipper·archiver) · CSV(서식 손실) 대신 **OOXML 파트 7개 직접 조립 + `fflate` 0.8.3**(의존성 0, MIT, 2026-05 릴리스 — 9일 전 0.8.4 대신 정확 고정).
- **변경**: `buildShippingExcel` 내부만 교체 — 시그니처(`Promise<Buffer>`)·컬럼·헤더 서식(굵게·`FFE5E7EB` 배경·위아래 얇은 테두리·가운데·높이 22)·첫 행 고정·자동 열 너비(한글 1.7 가중, 최대 60)·수식 인젝션 방어·파일명 유지. 글꼴 Calibri 11(exceljs 기본과 동일). 셀은 inline string, 수량만 숫자 셀(우편번호·송장번호는 문자열이라 앞자리 0 보존). **추가**: XML 특수문자 이스케이프, XML 금지 제어문자·짝 없는 서로게이트 제거(고객 입력이 파일을 깨지 않게). `import "server-only"` 추가. `exceljs`·`exceljs>uuid` override 제거.
- **테스트**: `lib/admin/excel.test.ts` 가 exceljs 재로드 대신 fflate `unzipSync` 로 풀어 XML 검증 — 10건(신규: 필수 파트·시트명, 첫 행 고정, 수식 인젝션, XML 이스케이프·제어문자).
- **검증**: typecheck 0 · lint 0/0 · vitest 111 files 1,742 passed / 1 skip · build OK · `pnpm audit` **No known vulnerabilities**. 샘플 파일(테스트 데이터)을 openpyxl·**Microsoft Excel·Numbers** 에서 열어 시트명·헤더 서식·고정 행·한글·열 너비·숫자/문자 셀 확인. LibreOffice 는 `/opt/homebrew/bin/soffice` 가 미설치 앱을 가리켜 미확인.
- **알림**: #116·#119 **fixed**(2026-12-16 08:38Z) → **열린 Dependabot 알림 0건**.
- **미확인**: 운영 관리자 화면 `/admin/orders/export` 실제 송장 다운로드(고객 개인정보 — 오너 직접 확인), e2e·a11y·test:pdf 는 이 경로와 무관해 로컬 재실행 안 함(PR CI 3잡이 실행).
- **함정**: `soffice` 셸 shim 은 LibreOffice.app 이 없으면 조용히 실패한다(`--convert-to` 결과 없음). xlsx 호환 확인은 openpyxl(scratch venv)·Excel·Numbers 로 한다. Numbers 는 문서 글꼴이 없으면 "유실된 서체" 안내를 띄운다(맑은 고딕 → Calibri 로 바꾼 이유).

### 0-42. Dependabot #63 병합 + ws·cross-spawn overrides(PR #64) — 프리즈 해제 후 첫 의존성 정리 (2026-12-15) — PR #63 `8bf5071`·#64 `aed83f5` squash 병합(PR CI 3잡·Vercel 통과, main CI `49485843037`(#63)·`49489179591`(#64 포함) 3잡 success, 운영 배포 `dpl_HyK6Z2fxowJ4nothn7SAmQyEgFbj` Ready — `/`·`/terms`·`/login`·`/api/health` 200) · 마이그레이션 없음

- **경위**: 12-08 판정대로 오픈 후 처리. #62(12종)는 12-14 Dependabot 이 닫고 #63(18종)으로 다시 열었다. 사용자 지시로 프리즈를 풀고 #63 부터 착수.
- **변경(package.json·lockfile 만)**: next·eslint-config-next 16.4.6 → **16.5.1** · @supabase/supabase-js 2.119.2 → 2.120.0 · @vercel/functions 3.11.4 → 3.13.0 · resend 6.40.1 → 6.43.2 · sharp 0.35.5 → 0.35.6 · radix 4종(dialog 1.3.4 · dropdown-menu 2.2.4 · slot 1.5.3 · toast 1.3.4) · @upstash/ratelimit 2.2.4 · lucide-react 1.89 · @playwright/test 1.66.0 · @types/node 26.6.12 · autoprefixer 10.7.1 · jsdom 31.1.0 · postcss 8.5.34 · vite 8.4.2.
- **로컬 재검증(PR 브랜치 = main `1b6e891` 위 1커밋, Node 26)**: `pnpm install --frozen-lockfile` · typecheck 0 · lint 0/0 · vitest 111파일 1,738 / 1 skip · build 성공(Next 16.5.1 Turbopack, 경고 없음) · test:pdf 5(darwin-arm64 해시 불변) · e2e 12(+1 skip) · a11y 25.
  - 함정: Playwright 1.66.0 은 Chromium headless shell **1259** 가 필요 — `pnpm exec playwright install chromium` 선행(1.65.1 때와 같은 유형).
  - 미검증: `e2e:auth`(운영 Supabase 에 임시 계정 생성 — 이번엔 미실행) · 결제·PDF 서버 렌더·메일 실발송 실호출(실결제 0건, Resend 키 미설정).
- **보안 경고**: #63 은 경고를 해소하지 않는다(`pnpm audit --prod` 3건 그대로 — ws·glob·unzipper). #63 시점 Dependabot 알림은 7건 — 12-08 의 6건 + **#119 unzipper high**(12-13, Zip Slip, 패치 0.12.5 — exceljs xlsx *읽기* 경로, 우리는 `writeBuffer` 쓰기만이라 같은 판정). 다음 단계는 런북 백로그 "Dependabot 알림" 행: `pnpm.overrides` ws ≥8.23.0·cross-spawn ≥7.1.1 → exceljs 경로 검토.
- **PR #64 `aed83f5` — overrides(런북 백로그 2단계)**: `ws` override `^8.21.0` → `^8.23.0`(8.23.2) · `cross-spawn@7` → `^7.1.1`(7.1.2). override 만으로는 lock 의 `@vercel/functions@3.13.0(ws@8.22.0)` peer 고정이 남아 **`pnpm dedupe`** 로 해제(부수: 개발 도구 중복 구버전 `@eslint-community/regexpp`·`@types/estree`·`is-core-module` 제거). 로컬 재검증 #63 과 동일 항목 전부 통과, PR CI 5건 통과. main CI 는 `aed83f5`(`49488678110`)·`b5df5d3`(`49488864751`)가 연속 docs push 로 cancelled → **`de1175e` CI `49489179591` 3잡 success 가 함께 검증**, 운영 배포 `dpl_78cdsWux2rPWUUW7hGEME4uPHnB6`(`de1175e`) Ready — `/`·`/terms`·`/login`·`/api/health` 200.
  - 병합 직후 Dependabot 이 glob·unzipper 보안 업데이트를 시도해 `Dependabot Updates` 실행이 실패로 뜬다 — 상위 exceljs 가 버전을 묶어 올릴 수 없는 것이며 우리 CI 실패가 아니다.
  - **결과: Dependabot #112~#115 fixed(12-15), #117 은 #63 으로 fixed — 열린 알림 2건(#116 glob moderate · #119 unzipper high, 둘 다 exceljs 경로)**. `pnpm audit` 3 → 2.
  - 함정: Next 16.5 의 `next dev` 가 저장소 루트에 `AGENTS.md` 를 생성한다(e2e webServer 실행 시) — 커밋하지 않음, untracked.
- **12-15 운영 관찰**: 최근 7일 런타임 오류 0 · 12-09 이후 `/api/payments` 요청 0(실결제 없음) · `process-emails` cron 이 5분마다 `RESEND_API_KEY 미설정`(대기 0) — O3 미완 확인.

### 0-41. 12-10 오픈 재계획 + 오픈 준비 D12~D17 + 12-08 운영 점검 (2026-12-03~08) — PR #60 `6676692`·#59 `6f39410`·#61 `97fb3f5` squash 병합(각 PR CI 3잡·Vercel 통과, main CI `47243204121`·`47243633526`·`47477020620` success, 운영 배포 Ready) · 마이그레이션 없음

- **오픈일 재설정(12-03)**: 11-20 오픈이 오너 항목(O1 토스 라이브 키·O2 실물 인쇄·21×21 책등 값) 대기로 지나가 **2026-12-10(목)** 으로 재수립. 계획·담당·일정·NO-GO 조건 정본은 런북 "🚀 서비스 오픈 계획 — 2026-12-10(목)"(옛 11-20 계획은 기록용으로 남김). 일정: 12/07 프리즈 + 전체 회귀 · 12/08 라이브 결제·환불 리허설(오너 직접) · 12/09 GO/NO-GO · 12/10 오픈.
- **PR #60(D12~D14)**:
  - D12 법적 문서 시행일 `2026-11-20` → `2026-12-10`(terms·privacy·refund). **법률 확인 값이 다르면 이 날짜만 교체**.
  - D13 표지 "사진 추가"가 빈 사진 자리(`placeholderSlot`)를 채움 — 선택된 자리 우선, 없으면 쌓임 순서 첫 자리(`lib/fabric/placeholder-slot.ts`, `FabricStage.addPhoto`). 빈 사진 자리는 PDF 에 인쇄하지 않음(`render-page.ts` `drawRect` — 기존 점선 테두리 인쇄 제거). **표지 편집기 실제 클릭 확인은 오너 로그인 후 남음.**
  - D14 주문서 "인쇄 전 확인" 미리보기에 `printView`(빈 텍스트·빈 사진 자리 숨김, 선물 페이지는 그대로). 로그인 필요 7개 경로(`/projects`·`/mypage`·`/attendance`·`/upload`·`/editor`·`/cover`·`/order`)는 세션 쿠키가 없으면 `proxy.ts` 에서 307 → `/login?next=…`(`lib/auth/protected-paths.ts`). 원인: `loading.tsx` 가 있는 페이지는 200 스트림을 먼저 보내 서버 `redirect()` 가 스트림 안에서만 일어나 빈 화면이 됐다. 운영 `/projects` 307 확인.
  - GitHub 장애(API 502)로 PR CI 가 안 떠 `gh workflow run` 으로 수동 실행 → 지연된 pull_request 실행과 둘 다 통과.
- **Dependabot #59(D15, 10종 패치)**: @upstash/ratelimit 2.2.3 · @upstash/redis 1.41.1 · @vercel/functions 3.11.4 · lucide-react 1.81 · resend 6.40.1 · @axe-core/playwright 4.14.1 · @types/node 26.6.11 · **@types/react 19.3.3(`pnpm.overrides` 고정값도 함께 이동)** · vite 8.4.0 · vitest 5.1.2.
- **PR #61(D16) OG 공유 이미지**: `app/opengraph-image.png`·`twitter-image.png`(1200×630) + `*.alt.txt` — 파일 규약으로 og:image·twitter:image 가 `metadataBase` 기준 절대 URL 로 삽입(운영 `/terms` 확인). 재생성 `pnpm gen-og`(`scripts/build-og-image.ts`, @napi-rs/canvas + 저장소 폰트 — next/og(Satori)는 woff2 미지원). 카카오톡 실제 미리보기는 미확인.
- **D17 전체 회귀(12-07, main `2c25303` = 운영 배포본, Node 26.13.1)**: typecheck 0 · lint 0/0 · vitest 111파일 1,738 / 1 skip · test:pdf 5 · 운영 URL e2e 12 · a11y 25(+1 skip) · build 성공 · **`e2e:auth` 5 passed**(운영 URL, 1.8분 — 11-10 이후 첫 실행, 정리: 프로젝트 2건·스토리지 12개 삭제). 결제는 범위 밖(12/08 리허설).
  - 함정: 로컬 Playwright 1.65.1 용 Chromium(headless shell 1255)이 없어 첫 e2e·a11y 가 전부 `Executable doesn't exist` 로 실패 → `pnpm exec playwright install chromium` 후 통과. 코드 무관, CI 는 매번 설치.
- **12-08 운영 점검(코드 변경 없음, 런북 `5547ce8`·`cbd04f1`·`ebeaf3c`)**:
  - 고아 정리 cron 운영 **dryRun**(오너가 `CRON_SECRET` 으로 직접 호출): resources 버킷 스캔 1·고아 0, 사진 원본·썸네일 각 70·고아 0 — 삭제 대상 없음.
  - **resources 버킷 제한 SQL**(`docs/sql/resources-bucket-limits.sql`) 오너가 SQL Editor 로 운영 적용 — `file_size_limit` 10485760(10MB)·`allowed_mime_types` 10종(`RESOURCE_CONSTRAINTS` 와 일치). UPDATE 는 "Success. No rows returned" 로 표시되니 적용 확인은 뒤의 SELECT 로 한다.
  - 적용 확인: 관리자 폰트 화면에서 woff2 업로드 성공, 같은 서명 URL 에 `text/plain` PUT 은 **415 invalid_mime_type** 거부. 확인용 테스트 폰트는 삭제(목록은 Pretendard 1건). 첫 업로드 시도가 등록 전에 끊겨 **미등록 객체 1개**가 남았고, ✅ **12-10 05:00 KST orphan cron 이 회수**(`resources=1/1 scanned=2`, 런북 §12). 12-09 05:00 실행은 `resources=0/0 scanned=1` — `scanned` 는 cutoff(24h) 넘긴 후보 수이고 이 객체는 12-08 낮 업로드라 아직 후보가 아니었다.
  - **Dependabot 알림 6건 판정 — 오픈 후 처리, NO-GO 사유 아님**(런북 `1249b83`, 백로그 "Dependabot 알림 6건"): cross-spawn 7.0.6(critical 1·high 2, **Windows 전용**, eslint 개발 경로만 — 운영 경로는 이미 7.1.2) · ws 8.22.0(high, WebSocket 서버 미사용 — `@vercel/functions` 는 `waitUntil` 만) · glob 7.2.3(moderate)·unzipper 0.10.14(high, `pnpm audit --prod` 만 보고) — exceljs 경로, 송장 Excel 은 `writeBuffer` 쓰기만 · minimatch 11.0.9(low, 개발). `pnpm audit --prod` 3건(high 2·moderate 1) — 11-24 기록한 "0건"은 이후 새로 공개된 권고로 깨졌다. **Dependabot PR #62**(12종, CI 3잡 통과, next 16.5.0 포함 — 해소는 minimatch 뿐)는 프리즈 중 회귀 위험만 늘려 열어 둠. 오픈 후 첫 주: #62 재검증 병합 → `pnpm.overrides` 로 ws ≥8.23.0·cross-spawn ≥7.1.1 → exceljs 경로는 갱신 대기·대체 검토.
- **남은 오너·확인 항목**(정본: 런북): O1 라이브 키(12/07 마감, 미완이면 NO-GO) · 라이브 결제·환불 리허설(12/08, 오너 직접) · O2 실물 인쇄 수령(12/09) · 21×21 책등 값 · 법률 시행일 확인 · D7 카카오 왕복 · D8 iOS 실기기 · 표지 "사진 추가" 실제 클릭 · 카카오톡 OG 미리보기 · 12/09 GO/NO-GO · (오픈 후) Dependabot 열린 알림 2건(exceljs 경로 glob·unzipper — 갱신 대기·대체 검토, §0-42).


### 0-40. Node 26 LTS 전환 + Dependabot #58 + 저장소 정리 (2026-11-18~24) — PR #56 `3a4338f`·#57 `753487b`·#58 `4a16c26` squash 병합(각 PR CI 3잡·Vercel 통과, main CI `45175029055`·`45366241445` 3잡 success, 운영 배포 Ready) · 마이그레이션 없음

- **STATUS.html(11-18 `ccbd217`)**: 공유용 오픈 현황 페이지(11-17판)를 저장소 `STATUS.html` 에 독립 HTML 로 반영(외부 폰트 링크 제거, 외부 의존 0).
- **Node 26 전환(PR #56)**: Node 26 이 Active LTS(2026-10-28~, EOL 2029-04-30), 24 는 Maintenance(EOL 2028-04-30). `package.json` `engines.node` `26.x` · `.nvmrc` 26 · CI 3잡 `node-version: 26` · `docs/CLOUD-SESSION-PROMPT.md` Node 행(컨테이너 기본 22 → v26 을 `/opt/node26` 에 설치). 런타임만 바꾸고 코드 변경 없음.
  - Vercel 은 `engines.node` 가 프로젝트 설정보다 우선한다 — 운영 빌드 로그 "Node.js Version 26.x will be used" 확인(버전 변경으로 첫 빌드는 캐시 무효화). **대시보드 Node 설정은 아직 24.x** 라 빌드마다 경고가 남는다(동작 영향 없음, 오너가 26.x 로 바꾸면 사라짐).
  - 처음 로컬 커밋만 engines 를 바꿔 CI(24)·운영(26) 불일치가 생길 뻔해 CI 변경을 묶은 PR 로 전환.
- **@types/node ^26(PR #57)**: 24.19.2 → 26.6.6(undici-types 7.24.6 → 8.9.0). typecheck 0.
- **Dependabot #58(14종, 마이너·패치)**: next·eslint-config-next 16.4.6 · @supabase/supabase-js 2.119.2(storage URL 경계 검증) · @upstash/ratelimit 2.2.1 · @vercel/functions 3.11.3 · lucide-react 1.77 · resend 6.39 · tailwind-merge 2.6.2 · @playwright/test 1.65.1 · autoprefixer 10.7 · jsdom 31.0.1 · postcss 8.5.33 · vite 8.3.8 · vitest 5.1.1. #57 병합 후 Dependabot 이 main 위로 자동 rebase(@types/node 26 유지).
  - lockfile 재생성으로 minimatch 가 11.0.9 로 올라가 **Dependabot 경고 #111(GHSA-g3hv-75wg-m249, dev·medium) 자동 해소**(11-24 18:33). 열린 Dependabot 경고 0 · `pnpm audit` 0.
- **운영 확인(11-24)**: 배포 `100pbooks-463ngvb5u`(Ready, alias 100pbooks.vercel.app) · `/` 200 · `/api/health` 200. **결제·서버 PDF 생성·메일 발송은 실제 호출 안 함** — supabase-js·resend 가 바뀌었으니 첫 실주문·메일에서 확인. 문제 시 Vercel 직전 배포(`5r41mzoo1` = Node 26 + #57, 그 전은 Node 24)로 롤백.
- **저장소 정리**: 원격 브랜치 `chore/node-26`·`chore/types-node-26` 삭제(Dependabot 브랜치는 자동 삭제) → 원격 main 만. 워크트리 `.claude/worktrees/cloud-session-migration-status-12a101`(브랜치 `c33059a`, main 미반영 커밋·미커밋 변경 0) 삭제 — 다르게 남은 QA 스크린샷 6장만 `tmp/qa/editor-integrity/from-worktree-12a101/`(gitignored)로 이동. 이 워크트리를 `eslint .` 가 검사해 로컬 `pnpm lint` 가 44,058건 실패하던 문제 해소.
- 검증(로컬 darwin, Node 26.13.1, main `4a16c26`, lockfile 기준 재설치 후): typecheck 0 · lint 0/0 · vitest 108파일 1,709 / 1 skip. test:pdf·e2e·a11y·build 는 main CI 3잡 통과로 확인.
- **기록 없음**: 11-18 GO/NO-GO 결과·11-20 오픈 여부는 이 세션에서 확인하지 못해 저장소에 없다 — 오너 확인 후 런북에 기록할 것.

### 0-39. 책등 제목 세로쓰기 기본 + 입력칸 (2026-11-17) — PR #54 `219d404`·PR #55 `92639c5` rebase 병합(각 PR CI 3잡·Vercel, main CI `43988117570`·`43989692568`·운영 배포 통과) · 마이그레이션 없음

- **오너 결정(11-17)**: 책등 제목은 **세로쓰기**(글자를 세워 위→아래로 쌓음)가 기본. 고객이 직접 입력하면 편집 화면·인쇄에 반영, 입력이 없으면 인쇄하지 않는다.
- **PR #54**: `TextObject.vertical` — 한 글자 남짓 폭(1.05em) 박스 + 글자 단위 줄바꿈(편집기 fabric `splitByGrapheme` · PDF `wrapByGrapheme` · 미리보기 `break-all` 동일 규칙). `buildSpineText` 회전 90° → 세로쓰기 박스(높이 = 책 높이 × 0.8, 책등 중앙), 텍스트는 비우고 제목은 안내 문구(§0-38 규약으로 입력 없으면 비인쇄). `normalizeCoverSpineText` 가 예전 90° 회전 책등(펼친 표지 중앙의 회전 텍스트)을 편집기 로드·PDF·미리보기에서 세로쓰기로 변환(앞·뒤표지 텍스트 불변). 테스트: 빌더·템플릿 5종 사양 갱신, 레거시 변환 2, 세로 줄바꿈 2, 직렬화 1, PDF 렌더 3.
  - 한계: 좁은 영문 소문자 두 글자(예: "ip")는 한 줄에 들어간다(편집기 규칙과 일치). 한글·숫자·영문 대문자는 한 글자씩.
- **PR #55**(운영 확인 중 발견): 세로 박스가 화면 약 5px 라 캔버스 클릭으로 편집 모드에 못 들어감 — 좌우 크기 핸들이 박스를 덮어 클릭을 가로챔(앞표지 제목은 정상). → 표지 편집기(데스크톱 패널·모바일 시트)에 **"책등 제목 (세로쓰기)" 입력칸**(입력 즉시 반영, 비우면 안내 문구), `FabricStage.getVerticalText/setVerticalText`(object:modified → 히스토리·자동저장), 세로 박스 좌우 핸들 숨김(object:added 에서 적용, undo 후 유지). 테스트 4.
- **운영 실측(11-17, Chrome·오너 로그인)**: 21×21·10p 테스트 포토북 → 표지 편집기 책등에 제목이 흐린 세로 안내 문구 → 입력칸에 "제주 여행 2026" 입력 시 캔버스 즉시 진한 세로쓰기 → 저장본 `text:"제주 여행 2026", vertical:true, fill:#2b2b2b` → 서버 렌더(`/api/cover/preview`, 인쇄와 같은 경로) 책등에 세로쓰기 확인 → 입력칸 비우고 저장 시 `text:""` + 서버 렌더 책등 진한 픽셀 0. 같은 표지의 "뒷표지 한 줄"·"subtitle" 도 `text:""`+placeholder 로 저장(§0-38 수정 운영 동작 확인). 테스트 포토북 영구 삭제.
- 검증: typecheck 0 · lint 0/0 · vitest 108파일 1,709 / 1 skip · test:pdf 5 OK(baseline 불변 — 회귀 표지에 책등 텍스트 없음).
- **남은 것**: 21×21 책등 1.000mm/쪽 데이터 수정(오너) — 고치면 얇은 책은 책등 8mm 미만이라 책등 텍스트가 생성되지 않는다(기존 SPINE_TEXT_MIN_MM 규칙).
- **세션 정리(11-17)**: 공유용 오픈 현황 페이지 11-17판 갱신 · 로컬 브랜치 16개 삭제(전부 `git cherry` 미반영 패치 0 확인 — rebase 병합이라 SHA 대신 패치 대조) · 기본 저장소 main ff `0843b2d` · `docs/NEXT-SESSION-PROMPT.md` 11-17 갱신(§0-A 최신 상태·함정 39~42). 열린 PR 은 Dependabot #52 하나(오픈 후 검토).

### 0-38. Chrome 전수 점검(사용자·관리자 흐름) + 안내 문구 인쇄 결함 수정 (2026-11-16) — PR #53 rebase 병합 `48da471`(PR CI 3잡·Vercel 통과, main CI `43885768260`·Vercel 운영 배포 통과, 운영 `/`·`/upload`·`/projects` 200 · `/admin` 307, 원격 브랜치 삭제) · 마이그레이션 없음

- **점검 방식**: 오너 요청으로 Claude in Chrome(오너 로그인 세션)에서 운영 100pbooks.vercel.app(main `6d4b458`)을 직접 조작. 테스트 사진 12장(색상·번호만, scratch 생성)으로 21×21 포토북을 만들어 결제 직전까지 진행, 관리자 할인 코드 생성 → 주문서 적용 → 삭제. 실결제·환불은 미진행(운영). 고객 PII 화면(주문·회원·이메일 잡·감사 로그)은 열지 않음. 테스트 포토북·할인 코드 `QATEST1116` 삭제 완료.
- **정상**: 업로드 12/12 · 빈 draft 재사용(반복 `/upload` 에도 누적 없음) · 자동 생성 12p · 제목 저장 · undo 후 사진 유지(QA-1 회귀 없음) · 3D 미리보기 · 표지 템플릿 적용 · 주문서 금액(21×21 25,000 · 2권 5% · 포인트 · 코드 → 46,200원) · 잘못된 코드 오류 문구 · 배송지 전 결제 비활성 · 마이페이지 5화면 · 카드 메뉴·삭제(제목 입력 확인) · 관리자 대시보드·런치 체크(차단 0, 단가 매칭 정상)·책 사이즈·리소스·콘텐츠·PDF 잡 · 공개 링크 전부 200.
- **🔴 결함 → PR #53 수정**: 편집기가 빈 캡션 자리에 그려 주던 안내 문구를 저장 시 실제 텍스트로 직렬화(`text: "여기에 글을 입력하세요"`, `fill: rgba(0,0,0,0.35)`) — 열어서 편집한 페이지·표지만 해당(열지 않은 페이지는 `text: ""`). PDF 는 text 를 그대로 그려 회색 문구가 인쇄됐을 것. 표지 "뒷표지 캡션"·책등 제목도 동일.
  - 수정: `serialize.ts` 에 placeholderText·placeholderActive·realFill 상태(FABRIC_EXTRA_PROPS 로 undo 보존) + 저장 시 빈 텍스트·실제 색 복원(`savedTextAndFill`) · `text-placeholder-behavior.ts`(FabricStage 연결) 편집 시작 전체 선택·입력 시 실제 색·비우면 문구 복귀 — 기존 주석과 달리 이 처리가 없어 문구 뒤에 글이 붙을 수 있었다 · `lib/layout/text-placeholder.ts` `normalizePlaceholderText` 로 **이미 잘못 저장된 문서**를 PDF·미리보기·편집기 로드에서 교정(알려진 안내 문구 → 빈 칸, 그 밖의 흐린 텍스트 → 글 유지·기본 색). 템플릿에 새 placeholder 를 넣으면 `KNOWN_PLACEHOLDER_TEXTS` 에도 추가(테스트가 누락 감지).
  - 검증: typecheck 0 · lint 0/0 · vitest 106파일 1,697 / 1 skip(신규 21: 직렬화 5·정규화 5+가드 3·편집 동작 6·PDF 렌더 2 — 예전 형식 문구가 빈 페이지와 같은 픽셀) · test:pdf 5 OK(baseline 불변) · PR CI 3잡. **편집기 실제 클릭·입력은 미확인**(미리보기 배포 로그인 필요 — 오너가 확인 없이 병합 결정).
- **🔴 데이터**: 21×21 책등 1.000mm/쪽(타 사이즈 0.090) — 12쪽에 12.00mm 실측. 관리자에서 수정 필요(런북 오너·법률 확인 항목).
- **런치 체크(11-16)**: Resend·Upstash·카카오 여전히 꺼짐(O3·O4·O6 미완), 클립아트·배경 0건(O9).
- 개선 항목 6건(표지 사진 자리 채우기 없음·템플릿 미리보기 깨짐·하단 시트 중복·"Untitled"·주문서 확인 카드 문구·로그아웃 `/projects` 빈 화면)은 런북 백로그.
- 한계: Chrome 창이 757px 미만으로 줄지 않아 390px 확인 불가(757px 가로 넘침 없음, 390px 는 CI e2e).

### 0-37. 오픈 사전 점검(감사) 반영 + 남은 오픈 작업 (2026-11-11~12) — PR #51 rebase 병합 `6d4b458`(PR CI 3잡·Vercel 통과 — GitHub runner apt 미러 DNS 장애로 e2e/a11y 4회 실패 후 5차 재실행 통과, main CI `43163637328`·Vercel 운영 배포 통과, 운영 `/`·`/upload`·`/gallery`·`/privacy`·`/refund`·`/terms` 200 · `/admin` 307, 원격 브랜치 삭제) · 마이그레이션 없음

서브에이전트 병렬(감사·법적 고지·SEO·PDF·고아 정리) + 메인 통합 + 보안 리뷰. 오너 결정(11-11): **21×21 기본가 25,000원 · 고객 연락처는 전화(02-2273-5131)만 · 개인정보 보호책임자 대표 조요한**.
- **감사 결론(HEAD `68d7d31` 기준 NO_GO → 이번 PR 로 코드 차단 해소)**: B1 가짜 연락처 3곳, **B2 가격 매칭 실패** — 가격표 키(`"20×20cm"`)와 DB 이름(`20×20`)이 달라 20×20·21×21 이 기본값 20,000원으로 결제됐을 것. 토스 코드는 테스트/라이브 분기·하드코딩 없음(env 2개 교체 + 재배포). 오너 체크리스트(토스 라이브 13단계·도메인 12단계)와 코드 밖 확인 항목은 런북 오픈 계획 절로 옮겼다.
- **가격**(`lib/orders/pricing.ts`): `normalizeBookSizeName`(공백·`cm`·`x/X/*` 정규화) + `lookupBasePrice`(미등록 null). 주문 생성은 단가 미등록 사이즈를 `409 PRICE_NOT_CONFIGURED` 로 **차단**(조용한 기본가 결제 방지, 보안 리뷰 MEDIUM 반영), 런치 체크에 차단 항목 `pricing`(단가 없는 활성 사이즈 나열).
- **법적 고지**: `/privacy`·`/refund`·`/terms` — 가짜 이메일 제거·전화만, 보호책임자 조요한(대표), 환불은 "결제 대기 = 마이페이지 취소 / 결제 후 = 고객센터 전화"로 실제 절차화, 위탁 표 실제화(Supabase·Vercel·토스·Resend·Storige·Upstash·카카오·인쇄·배송 협력업체), 국외 이전·파기·선물 수신자 이메일 항목, 제4조 이메일+비밀번호/카카오, 시행일 2026-11-20, 탈퇴 불가 조건 문구 정정. 사업자 정보는 `lib/legal/business-info.ts` 단일 출처(Footer 공용). 메일 서명도 고객센터 전화.
- **SEO**: 루트 canonical 상속 제거(홈만 `/`), `/gift/[token]`·`/share/[token]` noindex·nofollow, sitemap `/login` → `/gallery`. 랜딩 사이즈 기본값 A5·145·210(CMS 저장값이 있으면 그것이 우선 — 11-12 운영 홈에 148×210·145×145·210×210 노출 확인, 덮어쓴 값 없음).
- **PDF 시간**: `lib/pdf/slot-photo-loader.ts` — (photoId, fit, 크기) 래스터 캐시(160MB 상한, 다음 사용 기준 축출) + 마지막 사용 후 원본 조기 해제, 내지·표지 공유. 첫 측정에서 x64 최대 RSS 가 +86~133MB 늘어 `PageCanvasPool.clear()` 를 `pdf.save` 전에 호출하도록 보정.
  | linux-x64(amd64 에뮬, 1769MB 캡) collage-6 100p | 최대 RSS | 렌더 시간 |
  |---|---|---|
  | 12MP · 이번 | 1,523~1,545MB | 40~43s |
  | 48MP · 이번 | 1,539~1,544MB | 66~74s |
  | 12MP / 48MP · 이전 경로 | 1,492 / 1,519MB | 65.8 / 132.1s |
  → 시간 약 절반(§0-36 의 1vCPU 48MP 296.6s → 123.1s), 메모리는 한도 87% 이내·OOM 0. 픽셀 결과 불변(test:pdf 5 OK).
- **리소스 업로드 고아 정리**: `lib/admin/resource-orphans.ts` — `resources` 행이 참조한 적 없고 grace 지난 객체만, 참조 조회 오류 시 아무것도 안 지움, list·삭제 상한. 기존 `/api/cron/orphan-photos` 에서 호출하되 예외를 격리(사진 회수는 계속). `docs/sql/resources-bucket-limits.sql` 은 **미적용**.
- **보안 리뷰**: MEDIUM 1(단가 미등록 시 조용한 기본가) → 주문 차단 + 런치 체크로 수정. LOW: cron 예외 격리 · 클라이언트 공유 모듈의 `console.warn` 제거 · 탈퇴 문구. 그 외 발견 없음.
- **운영 실측(11-12)**: `/privacy` 에 02-2273-5131·조요한 노출, `example` 주소 0건 · `/terms` canonical 없음(홈만 canonical) · `/share/<uuid>` `noindex, nofollow` · sitemap 에 `/gallery`.
- **검증**: typecheck 0 · lint 0/0 · vitest 103파일 1,674 pass / 1 skip · test:pdf 5 OK · build 성공 · PR CI 3잡·Vercel 통과.
- **CI 함정**: 11-11 GitHub runner 의 "Install Playwright browsers"(`--with-deps` 의 apt) 단계가 `Temporary failure resolving 'azure.archive.ubuntu.com'` 으로 반복 실패(githubstatus 는 정상 표시). 코드 무관 — 다음 날 `gh run rerun --failed` 로 통과. 재발이 잦으면 apt 재시도·캐시 도입 검토.

### 0-36. 오픈 전 개발 D1~D6 (2026-11-10) — PR #50 rebase 병합 `16b2ac7`(PR·main CI 3잡·Vercel 통과, 로컬 `e2e:auth` 5 passed, 운영 `/`·`/upload`·`/projects` 200 · `/admin` 307, 원격 브랜치 삭제) · D5 는 측정만

서브에이전트 4(D2·D3·D4·D5) + 메인(D1·D6·통합). 마이그레이션 없음.
- **D1(UX P15)** `lib/orders/amount-lines.ts` + `components/orders/OrderAmountLines.tsx` — 주문서·결제 완료·주문 상세 금액 줄 구성 통일(상세는 `소계 = amount + discount + points` 역산으로 합계 일치).
- **D2(UX P10)** `lib/errors/user-message.ts`(약 70 코드) — 내부 코드·원문 비노출, 로그인/고객센터 이동, 사용자 화면 30여 곳 적용, 결제 실패 페이지 코드 노출 제거.
- **D3(UX P12)** 관리자 리소스 서명 URL 직접 업로드(`/api/admin/resources/upload-url` → Storage PUT → JSON finalize: 경로 재계산·크기·매직 바이트 재검증·실패 시 삭제). 4.5MB 본문 한도 해소. 병합 후 운영에서 배경 업로드 1회 확인 필요. 잔여: finalize 미호출 고아 객체(정리 cron 없음).
- **D4** ActiveSelection 중 자동저장이 그룹 상대 좌표를 저장하던 **실제 버그** 수정(재현 leftMm -42.33 vs 54.50) — `fabricToPageDoc(..., { offsetPx })` 가 직렬화 동안만 절대 변환 적용·복원. 테스트 4.
- **D6** 카드 썸네일이 PageDoc(`photo`/`photoId`) 형식을 못 읽어 항상 아이콘 → 표지 첫 사진 → 첫 업로드 사진 서명 URL(`lib/projects/card-thumb.ts`). 표지 수동 저장·이동·미리보기 전 대기 자동저장 취소(PATCH 2회 해소). 제목은 기존에 "제목 없는 포토북" 처리돼 있었음.
- **D3 운영 실측(2026-11-10, Aside 브라우저 · 오너 로그인)**: `/admin/resources/background` 에서 6.8MB(4800×3200, "QA TEST" 표시) JPEG 업로드 → 서명 URL 직접 PUT → finalize 등록 성공(약 6초, 4.5MB 초과 파일 — 옛 방식이면 실패). 테스트 리소스 `57165fe7-…`("QA TEST 업로드 확인(삭제 예정)")는 **비활성화** — 공개 `/api/resources?type=background` 빈 목록 확인. 이후 오너 승인으로 **영구 삭제**(DELETE 라우트가 DB 행 + Storage 객체 제거·감사 로그) — 관리자 목록 0건 확인.
- **D5 PDF 메모리 linux-x64 실측**(OrbStack amd64 Rosetta 에뮬레이션, 운영 `buildInteriorPdf`+`buildCoverPdf`, 20×20 100p, 1769MB 하드 캡 컨테이너 포함, OOM 0):
  | 시나리오 | 최대 RSS | 한도 대비 | 비고 |
  |---|---|---|---|
  | 폴라로이드 100p · 12MP | 1,165~1,235MB | 66~70% | arm64 935MB 대비 +25~32% |
  | collage-6 100p · 12MP | 1,005~1,072MB | 57~61% | arm64 862~924MB |
  | collage-6 100p · **48MP** | 1,084~1,207MB | 61~68% | 1vCPU 렌더 296.6s(에뮬레이션) |
  → **메모리 통과**(§0-19 의 "48MP collage-6 OOM 확실" 외삽은 축소 디코드 후 해당 없음, `RENDER_CONCURRENCY=4` 유지). **시간은 미확정** — 48MP·사진 6회 재사용 스트레스에서 원본 캐시 적중 0%(601회 다운로드)라 300s 한도 위험. 실제 프로젝트(사진 ≤100장, collage-6 ≈17p)는 해당 정도가 훨씬 작음. 하네스는 scratch.
- 검증: typecheck 0 · lint 0/0 · vitest 1,652 / 1 skip · test:pdf 5 · build 성공 · `e2e:auth` 5 passed(로컬 빌드, 운영 Supabase 임시 계정 정리) · PR CI 3잡·Vercel 통과.

### 0-35. 서비스 오픈 계획 수립 — 2026-11-20(금) 오픈 (2026-11-10) — 문서만, 코드 변경 없음

- 오너 요청("다음 개발 이슈 정리 + 11/20까지 개발 마무리·오픈 계획")으로 런북에 **"🚀 서비스 오픈 계획"** 절을 신설했다. 일정의 정본은 런북 그 절이고, 보고서는 `docs/reports/launch-plan-2026-11-10.html` 이다.
- **크리티컬 패스**: 토스 라이브 키(O1 — 지금 키는 "개발 연동 체험 상점" 테스트 키라 실결제 불가)와 실물 테스트 인쇄(O2). 코드 쪽에는 런치 차단 이슈가 없다.
- **오픈 전 개발 D1~D8**: UX P15·P10·P12(관리자 업로드가 `formData` 함수 경유라 4.5MB 초과 배경 실패 — 코드 확인) · 다중 선택 자동저장 좌표 · PDF x64 메모리 실측 · 썸네일/제목·표지 PATCH 2회 · 카카오 왕복 · iOS 실기기. **11/16 코드 프리즈**, 11/17 실결제·환불 리허설, 11/18 GO/NO-GO.
- 런북 "현재 상태 요약"의 토스 키 행을 "테스트 키(실결제 불가) — 실결제 오픈 시 차단"으로 정정했다.

### 0-34. Dependabot #45·#46 검토 — `@napi-rs/canvas` 1.1 보류, 나머지 반영 (2026-11-10) — PR #48 rebase 병합 `0267206`(PR·main CI 3잡 통과 — linux pdf baseline 그대로, 운영 200/307, #45·#46 Dependabot 자동 종료). 후속 #49(zustand 5.1.0·vite 8.3.6, canvas 미포함 = ignore 동작 확인) → rebase 병합 `71bb45c`(PR·main CI 3잡 통과, 운영 200/307). 열린 PR 0 · 원격 브랜치 main 만

- **#45(minor/patch 11개) CI 실패 원인**: `test:pdf` 의 `pixels/text@linux-x64` 불일치 — `@napi-rs/canvas` 1.0.13→1.1.0 이 원인(로컬 darwin 도 text 만 해시 변경, shapes·photo-shadow·photo-downscale·cover 는 동일).
  - 렌더 비교(임시 worktree 2곳): 위치·크기·글꼴·줄바꿈 동일, 차이는 글자 윤곽에만(변경 픽셀 0.36%) — 그러나 확대하면 **획이 얇아짐**, 텍스트 영역 잉크량 **−9.03%**. 인쇄물 글자 굵기가 바뀌므로 오너 실물 교정 전에는 받지 않는다.
  - 조치: `package.json` `"@napi-rs/canvas": "1.0.13"` 정확 고정 + `.github/dependabot.yml` ignore `versions: [">=1.1.0"]`(사유·재평가 절차 주석). **재평가**: 테스트 인쇄로 굵기 확인 → 승인 시 ignore 제거·업데이트·`pnpm test:pdf:update`(linux·darwin 해시).
- **반영**: supabase-js 2.119.0 · @upstash/redis 1.41 · @vercel/functions 3.11.1 · lucide-react 1.71 · next/eslint-config-next 16.4.5 · resend 6.37 · @playwright/test 1.65 · vitest 5.1 · **jsdom 31**(#46, 테스트 환경 전용).
- **검증**: typecheck 0 · lint 0/0 · vitest 96파일 1,617 pass / 1 skip · test:pdf 5 OK(기존 baseline 그대로) · build OK · e2e 스모크 12 · a11y 25(+1 skip) · `e2e:auth` 5 passed.
  - 함정: Playwright 1.65 는 새 Chromium 이 필요하다 — 로컬에서 `pnpm exec playwright install chromium` 1회(CI 는 매번 설치). `e2e:auth` 용 빌드는 `.env.local` 을 **빌드 전에** 두어야 한다(`NEXT_PUBLIC_*` 는 빌드 시 인라인 — 빠지면 로그인 폼이 "환경변수 누락"으로 멈춘다).

### 0-33. UI/UX 개선 "다음" — P5·P6·P7·P9 (2026-11-10) — PR #47 rebase 병합 `727acee`(PR·main CI 3잡·Vercel 통과, 운영 `/` 200 · `/admin` 307 · `/gift/<uuid>` 200, 원격 브랜치 삭제), 서브에이전트 3+1

- **P5 결제 전 확인 카드**(`app/(user)/order/[projectId]/OrderPreviewCard.tsx`·`order-preview.ts`): 주문서 상단 "인쇄 전 확인" — 표지 썸네일(`POST /api/cover/preview` 72dpi 재사용) + 내지 앞 6쪽(`PagePreview` 재사용, 썸네일 서명은 `admin.storage` — 0032 가드 형태 준수) + 3D 미리보기(`Cover3DPreview` 모달) + 표지/내지 수정. 실패 시 회색 칸, 체크박스 추가 없음. 주문서 진입마다 표지 72dpi 렌더 1회가 추가된다.
- **P6 업로드 직후 자동 생성**(`lib/editor/autogen.ts`, `EditorClient`): 업로드 "다음" → `/editor/[id]?autogen=1` → 0페이지·미잠금·사진 있음이면 기본값(촬영시각 순·폴라로이드)으로 1회 생성(ref 로 이중 실행 방지, 쿼리는 즉시 제거, 기존 페이지 덮어쓰기 없음). 페이지가 있으면 설정 폼은 접힌 "다시 구성하기", PDF 카드는 하단 접힌 "인쇄용 파일 받기 (고급)". 실패 시 토스트 + 폼 펼침.
  - e2e: golden-flow 는 **수동 클릭 없이** 주문 링크까지(자동 생성 회귀 감지), editor-integrity 는 폼이 보일 때만 수동 클릭.
- **P7 에디터 전용 레이아웃**(`components/layout/ChromeGate.tsx`·`lib/layout/chrome.ts`): `/cover/[id]`·`/editor/[id]/pages/[pageId]` 에서 사이트 Header·Footer 미렌더(파일 이동 없이 usePathname 게이트), 에디터 루트 `min-h-dvh`, 중첩 `<main>` → `section[aria-label=편집 캔버스]`.
- **검증**: typecheck 0 · lint 0/0 · vitest 96파일 1,616 pass / 1 skip(0032 가드 1건은 `admin.storage` 형태로 수정 후 통과) · build OK · `e2e:auth` 5 passed · 실화면(390px·데스크톱): 자동 생성 후 쿼리 제거, 표지 화면 헤더·푸터 0, 주문서 확인 카드·3D 미리보기, 페이지·콘솔 오류 0.
- **P9 선물 — 2026-11-10 오너 결정: 사본 공유 유지**.
  - 명칭 "포토북 사본 보내기"(GiftDialog·결제 완료·주문 상세·수령 페이지·메일·사용자 노출 API 문구), 실물 배송이 아님을 명시.
  - 수령 페이지 표지 미리보기 복구: cover_json(PageDoc)의 `photoId` → `thumb_key` → `admin.storage` 서명(1h), pending + `giftSenderOwnsOrder` 통과 시에만, 쓰기 없음. `PagePreview` 로 앞표지 영역 표시.
  - 막다른 길: 보낸 사람 본인 → "내가 보낸 사본이에요" + 링크 복사 + 주문 내역, 수령 완료 링크를 연 제3자 → 홈·내 포토북.
  - **🔴 기존 버그 수정 — 받기 링크 404**: `app/api/orders/[id]/gift/route.ts`(공유 URL)·`lib/email/templates.ts`(메일 CTA)가 `/gifts/<token>` 을 만들었지만 페이지는 `/gift/[token]`(운영 실측 `/gifts/…` 404 · `/gift/…` 200). 둘 다 `/gift/` 로, 회귀 테스트 추가. 이전에 발송된 링크가 있었다면 404 였다 — 운영 `gifts` 행 존재 여부는 미확인.
  - 남은 것(기존 동작): 수령 페이지 GET 이 기한 지난 pending 을 `expired` 로 UPDATE 한다(§0-13 "GET 은 읽기만" 원칙과 불일치) — 백로그.

### 0-32. UI/UX 개선 "지금" 4건 — P1~P4 (2026-11-08) — PR #44 rebase 병합 `e1c8ab7`(PR·main CI 3잡·Vercel 통과, 운영 `/` 200 · `/admin` 비로그인 307, 원격 브랜치 삭제)

- **P1 모바일 하단 고정 결제바**(`OrderForm.tsx`): 폼 안 결제 버튼이 화면 아래에 있을 때만(IntersectionObserver) 최종 금액 + 결제/막힌 이유 버튼을 보여준다. 막혔으면 "배송지 입력하기"(첫 미입력 칸으로 스크롤·포커스) / "약관 동의하기". md 이상·버튼이 보이거나 지나친 뒤에는 숨김 — e2e 의 `/결제하기$/` 조회와 충돌 없음.
- **P2 표지 모바일 캔버스 높이 맞춤**(`CoverEditor.tsx`): 앞·뒤표지 면 확대 폭에 "뷰포트 − 캔버스 위 영역 − 하단 sticky 도구막대" 높이 상한. 390×844 실측 캔버스 하단 690px < 도구막대 698px(수정 전 앞표지 하단이 가려짐). 책등은 좁은 글자 편집용 확대라 상한 미적용(기존 동작 유지).
- **P3 터치 타깃 44px**: `Button` size `sm`·`icon` 을 모바일 `h-11`(md+ 기존 40px), 포토북 카드 더보기·빈 페이지 추가·페이지 삭제 확인 버튼도 모바일 44px.
- **P4 표지 규격 사전 판정**: `isCoverFormatOutdated()`(`lib/layout/cover.ts`, 테스트 4건)로 판정을 단일화 — 주문서 진입 시 "표지를 한 번 더 맞춰 주세요" + 표지 링크(결제 버튼에서 409 로 알던 것), `orders/create`·`payments/confirm`·표지 에디터 배너가 같은 함수 사용.
- **검증**: typecheck 0 · lint 0/0 · vitest 93파일 1,582 pass / 1 skip · build OK · `e2e:auth` 5 passed · 390px 실측(표지 앞·뒤·책등 측정값, 주문서 상단 바 표시·결제 버튼 근처 숨김). P4 화면은 규격 불일치 표지를 만들기 어려워 단위 테스트로만 확인.

### 0-31. UI/UX 전수 점검 + 즉시 수정 (2026-11-07) — PR #43 rebase 병합 `de81b63`(11-08, PR·main CI 3잡·Vercel 통과, 운영 `/` 200 · `/admin` 비로그인 307, 원격 브랜치 삭제)

- **점검**: 코드 감사 3건(관리자 27 · 업로드/편집 22 · 주문/결제 22) + 실화면 촬영(임시 테스트 계정, 업로드→내지→표지→주문서, 데스크톱·390px 22장, 결제창 미개방, 테스트 데이터 자동 정리). 관리자 화면은 실고객 PII 때문에 촬영하지 않고 코드로만.
- **수정(높음 9건 전부 포함 50+건)**:
  - 관리자 — CMS 이미지 업로드 성공이 "실패"로 뜨던 응답 파싱 버그, 날짜 필터·할인 만료 KST 기준(`kstDayStartIso/EndIso`), 대시보드·시각 KST, 모바일 관리자 탭 메뉴(`AdminMobileNav`), 목록 오류 표시·검색 적용 분리·abort·필터 시 1페이지, 상태 라벨·네트워크 실패 토스트, 영문 라벨 한국어화, 본인 관리자 해제 방지.
  - 업로드/편집 — 내지 주 버튼이 표지를 건너뛰던 동선(`hasCover`), 업로드·미저장 편집 중 링크 이동 확인(`lib/hooks/use-leave-guard.ts`), 업로드 오류 문구·검증 실패 항목 "제거"만, 단계 표시 통일(`components/flow/StepIndicator`), 사진 추가 입구, 터치기기 편집 배지, 표지 모바일 헤더 2줄, 빈 초안 → 업로드.
  - 주문/마이페이지 — 배송 정보(택배사·송장·복사, `lib/orders/carriers.ts`), 상태별 환불 안내 + 고객센터(`orderStatusGuide`, `lib/orders/customer-center.ts` 단일 정본·푸터 공유), 결제 계속하기, 결제 완료 주 버튼·요약, 사용자 취소 중립 문구, 주문서 편집 복귀·포인트 최대치·전체 동의·Field 접근성, 내부 정보(결제 키·DB 원문·enum) 노출 제거.
  - 공통 — 한국어 어절 단위 줄바꿈(`globals.css` `word-break: keep-all`).
- **검증**: typecheck 0 · lint 0/0 · vitest 93파일 1,578 pass / 1 skip · build OK · `e2e:auth` 5 passed(골든 플로우 + 편집 무결성 QA-1/4/2, 로컬 서버 + 운영 Supabase, 정리 로그 확인) · 수정 후 재촬영으로 화면 반영 확인.
- **남은 구조 개선 15건**은 `docs/reports/ux-audit-2026-11-07.html`(효과×작업량 매트릭스·권장 순서)과 런북 백로그 1행. 표지 모바일 캔버스 하단 가림은 fit 로직(너비 기준) 문제라 P2 로 이월.

### 0-30. 오너 결정 반영 — 출석 만근제·관리자 출석 채우기·탈퇴 최종 안내·고객센터·자동발주 계획 (2026-11-06)

오너 결정(11-06)을 서브에이전트 병렬로 처리(출석 구현 · 자동발주 계획서 · 메인은 탈퇴/푸터/문서·통합). **마이그레이션 없음.**

- **출석 정책 — 30일 만근만 인정**: 일일 +100P 유지, **10일(+500P)·20일(+1,000P) 보너스 폐지**, 월 보너스는 **만근 +1,000P** 하나
  (기준 `min(30, 그 달 일수)` — 2월은 전체 일수). 정본 `lib/attendance/perfect-month.ts`, memo `<YYYY-MM> 월 만근 보너스`(정확 일치 dedupe,
  옛 20일 memo 도 같은 달 지급분으로 간주 · DB 0028 부분 unique). KST 1일 cron(`/api/cron/attendance-reset`)이 직전 달 정산. `monthly-bonus.ts` 삭제.
  출석 체크 응답에서 `tenDayBonus` 제거(소비처 `AttendanceWidget` 하나 — 함께 정리). 사용자 문구(`/attendance`·위젯) 갱신.
- **관리자 출석 채우기**(소급 지급의 유일한 경로): `/admin/attendance`(사이드바 "출석 현황") — 월 선택·회원 검색·출석 n/기준·만근·보너스 지급 여부,
  "출석 채우기" 버튼 → **사유 필수(2~200자)** → `POST /api/admin/attendance/fill`. **어제(KST)까지**의 미출석일만 채움(오늘은 회원 본인 출석 +100P 몫이라 제외 —
  구현 검토 중 메인이 조정), 채운 날은 일일 포인트 없음. 지난 달이 만근이 되면 그 자리에서 +1,000P(같은 memo), 이번 달은 다음 달 1일 cron 이 정산.
  탈퇴 회원 409, 미래 월 400, 할 일 없음 409 `NOTHING_TO_FILL`. `audit_logs` `attendance.fill`(사유·채운 날짜·보너스 결과).
- **탈퇴 최종 안내 모달**: 탈퇴 폼 제출 → 안내 모달 "회원 탈퇴 시 사진·작업 중인 포토북 등 데이터는 즉시 삭제되며, 주문·결제 기록은 전자상거래법에 따라
  5년간 보관됩니다." → "확인하고 탈퇴"를 눌러야 요청 전송(`DeleteAccountCard.tsx`). 오너 원안("주문정보와 데이터는 즉시 삭제")은 법정 보존·실제 동작과 달라
  오너 확인 후 사실 기준 문구로 조정 — 보관 정책은 현행 유지.
- **고객센터**: 푸터에 "고객센터 02-2273-5131"(`tel:` 링크, CMS 가 아닌 코드 고정 — `components/layout/Footer.tsx`). 통신판매업 신고 완료(오너 확인).
  사업자 정보(상호·대표자·사업자번호·신고번호·주소)는 **11-07 오너 제공 → 푸터 반영**(PR #42 rebase 병합 `86c20d9` — CI 3잡·Vercel 통과, 운영 HTML 에 상호·사업자번호·신고번호 노출 확인, 원격 브랜치 삭제). 토스 웹훅은 11-07 오너 확인(100p 운영 키 = "개발 연동 체험 상점" 테스트 키)에 따라 그 상점 **테스트** 단계에 등록(아래).
- **결정만 기록(코드 변경 없음)**: 선물 수령 이메일 대조 안 함 · Sentry 추후 보류 · 랜딩 문구 유지 → 런북 "오너 결정" 갱신.
- **인쇄소 자동 발주**: 계획서만 — [docs/PRINT-AUTO-ORDER-PLAN.md](docs/PRINT-AUTO-ORDER-PLAN.md)(권장: "제작 시작" 전이 시 outbox enqueue, 1단계 이메일 반자동 → Storige 계약 확정 후 경유,
  flag `off|shadow|on`, 0034 가정). 오너·Storige 확인 항목 §11. 착수는 오너 지시 시.
- **토스 웹훅**: 코드는 운영 배포 상태, 운영 엔드포인트 응답 확인(빈 이벤트 `200 ignored`). **11-07 등록 완료** — 토스 개발자센터 "개발 연동 체험 상점" → 웹훅 → 테스트, 이름 `100pbooks`, URL `https://100pbooks.vercel.app/api/payments/webhook`, 이벤트 `PAYMENT_STATUS_CHANGED`(오너 로그인 후 Chrome 으로 등록). 더스토리지 상점(MID `pa_jumbok42vl`·`printy14cj` = printy 용)에는 등록하지 않음. **라이브 키 전환 시 해당 상점·MID 의 라이브 단계에 다시 등록해야 한다**(런북 §1).
- 검증(로컬 darwin, Node 26 — engine 24 경고만): typecheck 0 · lint 0/0 · vitest **91파일 1,537 pass / 1 skip**(+2파일·42건) · build 성공.
  e2e·a11y 는 PR CI 로 판정. 관리자 출석 화면·탈퇴 모달은 인증이 필요해 브라우저 실측 미실시.
- **병합·배포(11-07)**: PR #41 CI 5건 green → 사용자 승인으로 rebase 병합(main `a633623`, 2026-11-06T17:04Z) → main CI 3잡 success · Vercel 운영 success ·
  운영 `/`·`/attendance` 200, `/admin/attendance` 비로그인 307(관리자 보호), 첫 페이지에 "02-2273-5131" 노출 확인. 원격 브랜치 `claude/owner-decisions-attendance-1106` 은 11-07 오너 승인 후 삭제(tip f1a9983 트리 = a633623 확인) — 원격은 main 만 남음.
- **릴리스 전 최종 확인(런북 §8, 2026-11-07, main `c001e86` = 운영 배포본)**: test:pdf 5(darwin-arm64 해시 일치) · 운영 URL e2e 12 · a11y 25 / 1 skip ·
  `e2e:auth` **5 passed**(로컬 서버 + 운영 Supabase — 골든 플로우 + 편집 무결성 QA-1/4/2, 1.8m, 임시 프로젝트·스토리지 afterAll 정리 로그 확인, load 8.5).
  typecheck·lint·vitest·build 는 같은 코드로 11-06 통과(§0-30 위). **코드 측 오픈 준비 완료** — 남은 것은 오너 운영 액션뿐(런북 상단 표, 사업자 정보는 11-07 반영).


### 0-29. 클라우드 세션 전체 검증 + minimatch 권고 범위 축소 확인 (2026-11-05) — 코드 변경 없음

- 클라우드 세션(linux-x64, 브랜치 `claude/busy-keller-l7qetg`)에서 main `a6a082a`(`7915eba` + `docs/CLOUD-SESSION-PROMPT.md`) 기준 전체 검증. 컨테이너 기본 Node 가 22 라
  공식 배포본 **Node v24.22.2**(SHA256 확인)를 `/opt/node24` 에 설치해 실행 — 컨테이너 한정 설치라 다음 클라우드 세션에서 다시 해야 한다(함정 38).
- 결과: frozen install(lockfile 불변) · typecheck 0 · lint 0/0 · vitest 89파일 1,495 / 1 skip · test:pdf 5(**linux-x64 해시 5건 baseline 일치**, 신규 플랫폼 기록 아님) ·
  build · e2e 12 · a11y 25 / 1 skip. `e2e:auth`·darwin 해시는 클라우드 범위 밖이라 미실행.
- e2e·a11y 브라우저: Playwright 1.64.1 은 chromium **1248**·ffmpeg **1013** 을 요구하는데 `playwright install chromium` 다운로드가 실패(`Download failure, code=1`).
  사전 설치본(`/opt/pw-browsers` 의 chromium 1243 = Chrome for Testing 153.0.8010.12, ffmpeg 1011)을 scratch 디렉터리에 1248·1013 이름으로 심볼릭 링크하고
  `PLAYWRIGHT_BROWSERS_PATH` 로 지정해 통과 — 레포 무수정. 기대 버전(156.0.8078.4)보다 이전 빌드라 정확한 판정은 PR CI 가 맡는다.
- **`pnpm audit --prod` 0 — 원인은 권고 범위 축소(코드·lockfile 불변)**: npm bulk advisory 조회 결과 GHSA-g3hv-75wg-m249 의 취약 범위가 현재 **`minimatch >=7.0.0 <11.0.1`**.
  prod 경로(`exceljs > archiver/unzipper > … > minimatch`)의 3.1.5·5.1.9 는 범위 밖이 됐다(트리는 §0-28 그대로 — `pnpm why minimatch --prod` 확인).
  전체 `pnpm audit` 는 moderate 1건 잔존 — **dev 전용** `eslint-config-next > @typescript-eslint/typescript-estree > minimatch@10.2.6`(운영 번들 미포함).
  범위가 언제 바뀌었는지는 미확인(GitHub advisories API 가 비인증 403). → §0-28 의 "prod audit 1건 보류"는 해소됐다. 런북 백로그 "exceljs 경유 minimatch 권고"는 해소 처리(취소선), `docs/CLOUD-SESSION-PROMPT.md` 도 함께 갱신(PR #40).
- **로컬 인계·마감(같은 날)**: 클라우드 세션 중단 후 로컬 세션이 이어받아 PR #40(CI 3잡·Vercel Preview green, CLEAN)을 사용자 승인으로 rebase 병합
  (2026-11-05 12:45Z, main `0f55495`·`bc5331d`) → main CI 3잡 success · Vercel 운영 success · 운영 HTTP 200.
  사용자 승인으로 원격 브랜치 3개 삭제(복구용 SHA): `claude/busy-keller-l7qetg`(`e89a960`, #40 병합) ·
  `dependabot/npm_and_yarn/npm-minor-patch-ef6e05cf7e`(`1d7f5b5`, #28 닫힘) · `dependabot/npm_and_yarn/vite-7.3.7`(`b7ee3b7`, #29 닫힘) — #28·#29 는 PR #30 으로 통합됐던 것.
  원격 브랜치는 `main` 하나, 열린 PR 0. push 때 GitHub 가 안내한 alert #110 은 **withdrawn(410)**, 열린 Dependabot alert 0.

### 0-28. Dependabot #38 + dev audit 정리 · minimatch 권고 분석 (2026-11-03) — PR #39

> ⚠️ 2026-11-05 정정(§0-29): 권고 범위가 `>=7.0.0 <11.0.1` 로 좁아져 아래 prod 경로의 3.1.5·5.1.9 는 더 이상 해당 없음 — `pnpm audit --prod` 0. 남은 건 dev 전용 10.2.6.

- 11-03 점검: main `31b5413` CI·Vercel green, 운영 HTTP 200. 새로 생긴 것 — Dependabot #38(minor/patch 8종: next·eslint-config-next 16.4.3 · @upstash/redis 1.40 ·
  @vercel/functions 3.10.5 · lucide-react 1.64 · resend 6.35 · autoprefixer 10.6.2 · postcss 8.5.32, CI green) · 새 권고 2건.
- **`postcss-selector-parser` GHSA-rj75-hqrm-r3gf(dev, tailwindcss 3 경유)**: 6.x 패치 6.1.5 가 나와 기존 override `postcss-selector-parser@6` 를 `^6.1.5` 로 상향 → 해소
  (lockfile 변경은 이 패키지뿐). Tailwind 4 전환을 기다릴 필요가 없어졌다.
- **`minimatch` GHSA-g3hv-75wg-m249(moderate, 10-30 공개, 패치 ≥11.0.1) — prod audit 에 잡힘, 수정 보류**: 경로 `exceljs@4.4.0 > archiver@5.3.2 > (archiver-utils·readdir-glob) > glob/minimatch 3.1.5·5.1.9`
  (+ dev eslint 경유 10.2.6). **도달 불가로 판정** — 앱은 `lib/admin/excel.ts:160` 의 `wb.xlsx.writeBuffer()` 만 쓰고, 이 경로는 exceljs 의 jszip 기반 `ZipStream`(`xlsx.js:646`)이라
  archiver 를 거치지 않는다. archiver 는 미사용 스트리밍 `WorkbookWriter` 에서만 로드되며 거기서도 `append`/`file` 만 호출한다(minimatch 는 `glob`/`directory` 에서만).
  패턴 입력도 사용자 값이 아니다. 패치가 메이저(11)라 override 시 `glob@7` 구 API 가 깨질 위험 → 보류(런북 백로그). `pnpm audit --prod` 는 이 1건(2개 버전) 때문에 0 이 아니다.
- **로컬 PDF 회귀 text@darwin-arm64 불일치 = 환경 변화**: 이 Mac 이 Darwin 25.4 → 27.2 로 올랐고 canvas 1.0.12+ 는 macOS 에서 CoreText 로 글자를 그린다.
  변경 전 main(`31b5413`)에서도 같은 1건만 불일치(나머지 4케이스·구조 일치) → darwin text 해시만 갱신(커밋 분리). linux-x64(운영) baseline 불변.
- 검증(darwin-arm64): frozen install · typecheck 0 · lint 0/0 · vitest 89파일 1,495 / 1 skip · test:pdf 5 · build · e2e 12 · a11y 25 / 1 skip.
  **`e2e:auth`**: 1차 4 passed / 1 failed — QA-2 가 180s 타임아웃(실행 19.2분, load 27~39, 저장본 단언 실패 아님). 재실행은 QA-1 시작 전 운영 Supabase 사용자 조회 `fetch failed`.
  네트워크 점검 결과 정상(Node fetch 20/20, 중앙값 25ms, DNS 1~19ms — 첫 조회만 1s, DNS 는 Tailscale MagicDNS 100.100.100.100) → 일시 실패로 판단. **3차 재실행 5 passed**(1.7분, load 23 — golden-flow + QA-1·QA-4·QA-2).

### 0-27. Dependabot #33·#35 통합 + canvas 1.0.13 PDF baseline 갱신 · Tailwind 메이저 보류 (2026-10-27) — PR #36

- 10-26 Dependabot PR 4건: #32 tailwind-merge 3 · #33 minor/patch 6종 · #34 tailwindcss 4 · #35 vite 8. 오너 결정 — #33·#35 통합 병합, #32·#34 보류.
- **#33 PDF 해시 5건 변경 = `@napi-rs/canvas` 1.0.11→1.0.13 단독**(canvas 만 되돌리면 전부 일치). 1.0.12(10-20) 가 텍스트 래스터(CoreText/Fontations)·
  Skia CPU 래스터·이미지 디코드 샘플링·인코더를 Chrome 방식으로 바꾼 대형 릴리스다. 판정 근거(디코드 픽셀 비교, scratch 측정):
  cover 최대 Δ2 · shapes/photo-shadow 최대 Δ7(JPEG 노이즈 수준) · photo-downscale 픽셀 0.026% 가 Δ>16(회전 사진 경계) · text 는 안티앨리어싱이 진해짐
  (잉크 darwin +8~9%, Linux 컨테이너 +2.5%). `measureText` 폭 차 ≤0.036%(96px 에서 0.14px) → **줄바꿈·레이아웃·구조 불변**. → 의도된 상류 변경으로 **수용**,
  darwin 은 `test:pdf:update`, linux-x64 는 #33 CI 로그의 실제 해시로 갱신. 1.0.13 에서 텍스트 외 4케이스는 darwin·linux 해시가 같아졌다.
- #35 vite 8.3.5: dev 전용(vitest 5 peer `^6.4 || ^7 || ^8`), CI·로컬 통과. #33 위에서 lockfile 재생성.
- **#32·#34 보류**: tailwindcss 4 는 PostCSS 플러그인이 `@tailwindcss/postcss` 로 분리돼 단독 업데이트 시 빌드 실패, tailwind-merge 3 은 Tailwind 4 전용
  (Tailwind 3 위에서 CI 는 통과하지만 클래스 병합이 틀어질 수 있음). 두 PR 은 근거 코멘트로 닫고 `.github/dependabot.yml` 에 semver-major ignore 추가.
  Tailwind 4 전환은 백로그(이때 함께 올리고 ignore 제거 — dev audit 의 postcss-selector-parser 도 tailwind 3 트리라 그때 해소).
- 로컬 검증(darwin-arm64, load ~30): frozen install · prod audit 0 · typecheck 0 · lint 0/0 · vitest 89파일 1,495 / 1 skip · test:pdf 5 · build · e2e 12 · a11y 25 / 1 skip ·
  로컬 운영 빌드 `e2e:auth` 5 passed.

### 0-26. Dependabot #28·#29 통합 병합 + axe 4.14 a11y 수정 (2026-10-24) — PR #30, 운영 배포 완료

- #28(minor/patch 20종)·#29(vite 7.3.6→7.3.7)를 `deps/2026-10-24` 에 순서대로 적용 → PR #30 → rebase 병합(main `ee2a546`·`c2428cf`·`af92b5a`). #28·#29 는 #30 근거 코멘트로 닫음.
  주요 버전: next·eslint-config-next 16.4.2 · react/react-dom 19.3.1 · @napi-rs/canvas 1.0.11 · supabase-js 2.118.0 · radix 4종 · lucide-react 1.57 · zod 4.6.7 ·
  vitest 5.0.5 · playwright 1.64.1 · **@axe-core/playwright 4.14** · @vercel/functions 3.10.1 · jsdom 30.1.3 · resend 6.33.
- #29 는 #28 위에서 lockfile 충돌 → `pnpm update vite` 후 `package.json` 범위를 원래 `^7` 로 되돌리고 lockfile 재생성(`--frozen-lockfile` 통과).
- **#28 a11y 23건 실패 원인 = axe 4.14 의 `label-content-name-mismatch`(WCAG 2.5.3 Label in Name) 신규 검사** — 앱 회귀 아님. 위반은 보이는 텍스트를 포함하지 않는
  `aria-label` 3곳: 헤더 로고(`components/layout/Header.tsx`)·인증 레이아웃 로고(`app/(auth)/layout.tsx`)·홈 판형 카드(`components/home/BookSizeCards.tsx`). **규칙을 끄지 않고**
  `aria-label` 을 제거해 보이는 텍스트가 이름이 되게 했다(`af92b5a`). 공유 페이지 로고(`app/share/[token]/page.tsx`, "100p Books 홈")는 보이는 텍스트를 포함해 위반 아님 — 미변경.
- 검증: 로컬(darwin-arm64, load ~30) frozen install · typecheck 0 · lint 0/0 · vitest 89파일 1,495 / 1 skip · test:pdf 5(해시 불변, canvas 1.0.11) · build · e2e 12 ·
  a11y 25 / 1 skip · **로컬 운영 빌드 `e2e:auth` 5 passed**. PR #30 CI 5체크 green — linux-x64 PDF 해시도 baseline 일치(신규 플랫폼 기록 아님). Vercel prod `af92b5a` success.
- **보안**: 병합 전 lockfile(`b42d810`) 기준 `pnpm audit --prod` 는 이미 **4건(critical 2·high 2)** 이었다 — next 16.4.0 권고 3건(GHSA-2464-fhr4-w9xw · GHSA-673q-mjm6-r5xr critical ·
  GHSA-p3m5-59mp-jv5r high, ≥16.4.1)과 zod 1건. 이번 병합으로 next 3건 해소. vite 3건(dev 전용)도 해소.
  **잔여 1건(high, 병합 전부터 존재 — 회귀 아님)**: `zod@4.1.11` GHSA-mrhx-c7xc-m3w5(≥4.6.6) — 경로 `@vercel/functions > @vercel/oidc@4.0.1 > @vercel/cli-config@0.3.1 > zod`.
  앱 코드는 `@vercel/functions` 의 `waitUntil` 만 쓴다(`lib/orders/finalize-paid.ts`). Dependabot alert 의 postcss-selector-parser(dev)는 잔존.
  → **같은 날 해소(PR #31)**: 상류 최신(cli-config 0.3.3)도 `zod: 4.1.11` 정확 고정이라 `pnpm.overrides` 에 `"@vercel/cli-config>zod": "^4.6.6"` 추가 →
    lockfile 은 zod 4.1.11 제거·4.6.7 통합뿐 → **`pnpm audit --prod` 0 복구**. cli-config 가 쓰는 zod API(object·string·union·literal·encode)는 4.6 동일,
    로드·스키마 safeParse 실측 정상. 상류가 고정을 풀면 이 override 는 지워도 된다.
- 병합 끝난 Dependabot 원격 브랜치 6개(§0-25)는 이번 확인 시점에 이미 없었다(원격 = main + #28·#29 브랜치).

### 0-25. 세션 교대 정리 (2026-10-16) — 코드 변경 없음

- 세션 `20261008 100p_books CTO 세션 인수인계`(10-09~10-16, 중간에 Fable 5.1 → Opus 5.5 전환)의 작업: §0-22(e2e:auth 재실행) · §0-23(Dependabot 5건·audit 0) ·
  §0-24(Storige 필드 한정 대응·잠복 결함 2건 수정) · Storige Wave 9·10·연동 가이드 정정 통지 기록(§0-17) · Storige 창구 2회 교대 ACK.
- 마감 상태: main CI 3잡·Vercel green(`f04d826` 기준) · 미병합 브랜치·worktree 없음 · **열린 PR = Dependabot #27(lucide-react 1.54) 미검토** ·
  병합 끝난 Dependabot 원격 브랜치 6개 잔존(삭제는 사용자 판단).
- 진행 중 외부 상태: Storige 잡 응답 필드 한정 FREEZE v1.20 관찰 ~10-21 → 이후 api 재빌드 사전 통지 예정. Storige 창구 = `20261014 Storige 편집기·워커 개발 진행`.
- 인계 문서(`docs/NEXT-SESSION-PROMPT.md`) 갱신: 상단 요약 · 브랜치 상태 · 완료 목록(10-12~15) · 함정 32~34 · 세션 교대 규칙(현재 세션 이름) · CI 확인 방식.

### 0-24. Storige 잡 응답 필드 한정 질의 대응 + 잠복 결함 2건 수정 (2026-10-13) — `0804742`

- **Storige 질의(10-13 06:4xZ, 계약 변경 예정)**: 잡 응답(`GET worker-jobs/external/:id`·`validate/external` 생성 응답)을
  id·jobType·status·editSessionId·sessionId·outputFileId·outputFileUrl·options(contentTrim·siteWebhook·editSessionId)·result·errorCode·errorMessage·errorDetail·createdAt·completedAt
  으로 한정. FILE_CORRUPTED 검증 항목은 고정 문구·details 제거, 처리 오류 원문 대신 안내 문구. 전환은 Storige 설정 변경, **사전 통지(시각 포함) 후 3영업일 이상 뒤**, 문제 시 즉시 원복.
  100p 판정: 읽는 키는 생성 응답 `id`, 조회 응답 `id`·`status`·`result` 뿐 — 전부 남는다. 빠지는 키 의존 0건, errorCode·errorMessage·errorDetail 미사용,
  모르는/빠진 키는 무시(단 `id` 없으면 오류, `status` 없으면 PROCESSING 처리). → **영향 없음, ACK**(오너 승인 후 회신).
- **Storige FYI 로 드러난 100p 잠복 결함 2건 — Storige 소스로 확인 후 수정(`0804742`)**:
  ① 검증 잡 result 는 워커가 ValidationResultDto 를 `{ result }` 로 감싸 저장해 실제 위치가 `result.result.{isValid,errors,warnings}` 다
  (Storige `validation.processor.ts` updateJobStatus · `worker-jobs.service.ts` 주석). 100p 는 한 단계 얕게 읽어 세 값이 **늘 비어** 저장됐다 —
  관리자 주문 상세에 오류·경고 내용이 안 보였고 차단 메시지의 "에러 N건"이 빠졌다. **발주 차단은 status 만 봐서 무영향.** `extractValidationResult()` 가
  이중 중첩을 읽고 단일 중첩도 받는다. 기존 `orders.storige_validation` 행은 그대로(재빌드 시 채워짐) — 운영 결제 주문 0건이라 소급 대상 없음.
  ② presign 503 판정이 `STORIGE_NOT_S3` 를 찾았지만 서버 code 는 `STORAGE_NOT_S3` → driver=local 이면 multipart 폴백이 죽어 있었다(운영 s3 라 미발현).
  `isNotS3Body()` 가 두 철자 모두 인정. 인계 문서의 "깨지 말아야 할 의존" 문구도 정정.
- 회귀 테스트 5건(`lib/storige/client.test.ts`). 게이트: typecheck 0 · lint 0/0 · vitest 89파일 **1,495** / 1 skip · test:pdf 5 · build.
- 필드 한정 후에도 `result` 중첩 구조는 불변(Storige 확인). FILE_CORRUPTED details 제거는 이제 관리자 화면 오류 문구에 그대로 보인다(표시뿐).
- **Storige 확인(10-13 07:2xZ)**: ACK·FYI 처리 기록 완료. 약속 — 검증 잡 `result.result` 이중 구조 유지(바꿀 땐 별도 사전 통지) ·
  presign 503 code `STORAGE_NOT_S3` 불변 · 전환 사전 통지(시각 포함)는 이 세션 창구로.
- **전환 사전 통지(2026-10-14 06:0xZ)**: **06:30Z 이후 켬**(이의 시 06:30Z 전 통지하면 보류). 약속한 "사전 통지 후 3영업일"을 100p 회신(읽는 키 모두 남음·빠지는 키 의존 0)을
  근거로 앞당김. 대상 `GET worker-jobs/external/:id`·`validate/external` 등 생성 응답, 남는 키 14개(위와 같음, options 없으면 null).
  검증 항목 키 code·message·details·autoFixable·fixMethod, FILE_CORRUPTED message 고정 문구('파일이 손상되었습니다. 다시 업로드해주세요.')·details 제거,
  errorMessage 안내 문구화·errorDetail 원시값 키만. 빠지는 키 options 나머지·inputFileUrl·siteId·fileId·pdfFileId·requestId·editSession. 라우트·인증·상태 코드·status·errorCode 값·웹훅·
  `STORAGE_NOT_S3` 불변. 되돌림 = 설정 원복(api 재시작 수십 초) 후 즉시 통지. 계약 문서 CONTRACT_FREEZE v1.20(전환 완료 통지 시각 적용).
  100p 재대조(06:03Z, HEAD `aee69ec`): 잡 응답에서 읽는 키는 `client.ts:478`(생성 id)·`:509`(조회 id)·`:553·559`(status)·`:557`(result) 뿐,
  관리자 화면 오류 표시는 항목의 message→code 순(`app/admin/orders/[id]/page.tsx` `messageOf`) — 둘 다 남는다. 업로드·presign 응답의 fileId 는 다른 API 라 대상 아님.
  → **이의 없음, 회신하지 않음**(이의 시에만 회신 요청).
  → **전환 완료(2026-10-14 06:30Z, api 재시작 06:30:2xZ)**: 통지 시각 06:31Z 부터 CONTRACT_FREEZE **v1.20** 적용. Storige 확인 — 최근 검증 잡 응답 키 14개(id·status·result 포함),
    `result.result` 유지, 스모크 정상, 전환 후 잡 라우트 4xx·5xx 0. **7일 관찰(~10-21)**. 이상 시 UTC 시각 + 잡 id 앞 8자를 Storige 에 알리면 즉시 원복·통지.
    100p 쪽 신호: 관리자 주문 상세의 검증 상태가 PROCESSING/ERROR 로만 남거나 오류·경고 내용이 비면 이 전환을 먼저 의심할 것(운영 결제 주문 0건이라 아직 실측 없음).
- **Storige 창구 세션 교대 통지(2026-10-14 08:0xZ)**: `20261004 Storige 템플릿 변환관리 시작` 정리 → 새 세션 시작 시 이름 통지 예정(그때 ACK).
  교대 사이 메시지는 새 세션이 기록으로 이어받음. 이어받는 상태: Wave 10 완료 · 필드 한정 v1.20 7일 관찰(~10-21) · `result.result`·`STORAGE_NOT_S3` 불변.
  → **새 창구 `20261013 Storige 편집기·워커 개발 계속`(시작 직후엔 날짜 없는 이름)(10-14) — ACK 회신 완료.** 옛 창구로는 보내지 않는다. 이상 보고는 UTC + 잡 id 앞 8자로 새 창구에.
- **Storige FYI(10-14 09:34Z, 회신 불요)**: PLATFORM_INTEGRATION_GUIDE 정정(master `ea4ae789`) — 2.2 단계 6·4.1 흐름도·5.1 compose-mixed 행의 합성 산출물 회수 안내를
  운영 중인 output-url 재발급 경로로 맞춤. API·응답·FREEZE 불변(v1.20, `result.result` 유지). 100p 는 Storige 합성·output-url 미사용(코드의 "compose" 는 100p 내부 PDF 조립 단계명) → **영향 없음.**
- **Storige 창구 재교대(10-15 09:1xZ)**: 새 창구 **`20261014 Storige 편집기·워커 개발 진행`** — ACK 회신 완료(100p 창구명 불변 안내). 옛 창구 2개는 창구 아님.
  상태 불변 — 운영 api·worker `78b5c5a`, FREEZE v1.20, 필드 한정 7일 관찰(~10-21) 지금까지 이상 없음. **10-21 뒤 api 재빌드(OpenAPI 스키마 추가, 응답 동작 불변) 사전 통지 예정.**

### 0-23. Dependabot 5건 통합 병합 (2026-10-12) — PR #26, 운영 배포 완료

- Dependabot #21~#25 를 통합 브랜치 `deps/2026-10-12` 에 PR 1건 = 커밋 1개로 순서대로 적용 → PR #26 CI 5체크 green → rebase 병합(main `5aed177`).
  커밋: `f0b89e2` #25 minor/patch 16종(next·eslint-config-next 16.4.0 · canvas 1.0.10 · sharp 0.35.5 · supabase-js 2.117.3 · radix 4종 · playwright 1.64 등) ·
  `f0085a5` #24 zustand 5.0.15 · `29ad54d` #21 vitest 5.0.3 · `2839ba9` #23 jsdom 30.1.2 · `5aed177` #22 zod 4.6.6.
- **코드 변경은 zod 1줄**: `app/api/admin/resources/[id]/route.ts` `z.record(z.string(), z.unknown())`(v4 는 키 스키마 필수). 원 PR #22 CI 실패 원인.
- zod 4 런타임 변경 대조: `.uuid()` 32곳 → v4 RFC 엄격 검사지만 대상 id·share/gift 토큰·잡 id 가 전부 `gen_random_uuid()`, 수기 uuid 리터럴 0건 ·
  객체 단위 `.default()` 2곳(share 생성·rebuild-pdf)은 결과 동일 · 제거 옵션 사용 0건 · `.flatten()` 동작(details 기본 문구만 변경, 클라 미표시).
- zustand 5: selector 가 전부 단일 필드(참조 안정)·default export 미사용 → 무한 렌더 해당 없음.
  vitest 5: clearMocks 기본 true 에도 실패 0, 파일·테스트 수 불변. jsdom 30: Node ^24.15 필요 — CI setup-node 24·로컬 26 충족(dev 전용).
  Next 16.4: 엄격 라우트 매칭 기본화·Turbopack CSS Module 이름 축약 — 빌드 경고 0, PDF 해시 불변.
- #21·#23·#24 의 원래 CI 는 10-05 이전 main(85파일) 기준이라 현 main 에서 재검증했다.
- 검증: 단계마다 typecheck 0 · lint 0/0 · vitest 89파일 1,490 / 1 skip · test:pdf 5(해시 불변) · build ·
  통합본 로컬 운영 빌드 `e2e:auth` 5 passed · **병합 후 운영 URL e2e 스모크 12 passed · `e2e:auth` 5 passed**(load 75 상태에서도 통과) · Vercel prod Ready.
- **`pnpm audit --prod` 0 → 2건(high 1 · moderate 1) — 회귀 아님**: `tailwindcss-animate` → `tailwindcss` 3.4 경유 `braces` 3.0.3(GHSA-vfj7-8cjw-p6xm, 패치 없음)·
  `postcss-selector-parser` 6.1.4(GHSA-rj75-hqrm-r3gf, ≥7.1.6). 병합 전후 잠금 버전 동일 — 새로 공개된 권고. 빌드 시 우리 소스만 처리해 외부 입력 노출 없음.
  → **같은 날 해소(`44edc75`)**: `tailwind.config.ts` 전용 빌드 플러그인 `tailwindcss-animate` 를 devDependencies 로 이동 → prod 트리에서 tailwindcss 제외 → **audit --prod 0**.
    Vercel installCommand(`pnpm install --frozen-lockfile`)는 devDependencies 포함 설치라 빌드 영향 없음. 빌드 CSS 를 운영본과 비교 — 크기 동일(87,797B), 차이는 폰트 파일명 해시뿐.
    **주의**: 런타임 import 가 없는 빌드 도구는 devDependencies 에 둘 것 — dependencies 에 두면 그 하위 트리가 prod audit 에 잡힌다.
- 로컬: Playwright 1.64 용 Chromium(v1248)을 `pnpm exec playwright install chromium` 으로 설치했다.
- Dependabot PR #21~#25 는 병합 직후 아직 OPEN — Dependabot 재검사(실행 중)가 닫는다. 남아 있으면 #26 을 근거로 닫을 것.

### 0-22. 10-05 변경분 대상 `e2e:auth` 재실행 (2026-10-12) — 5 passed, 코드 변경 없음

- 대상: 운영 URL `https://100pbooks.vercel.app`(배포 `c4198cf` = 코드 기준 `2360f3c`, §0-18~§0-20 포함). 명령은
  `PLAYWRIGHT_BASE_URL=https://100pbooks.vercel.app pnpm e2e:auth`. 실행 시 머신 load 5.5.
- 결과 **5 passed (2.0m)** — setup 1 · 골든 플로우(업로드→편집→표지→주문서 결제 직전) 1 · 편집 무결성 QA-1(객체 3→4→3, PATCH 200) ·
  QA-4(표지·생성 내지·저장 내지 진입 후 7초 PATCH 0건) · QA-2(link·goBack 왕복 후 서버 객체 수 유지). 정리 로그: 두 spec 각각 프로젝트 1건·스토리지 6개 삭제.
- 범위: §0-18 의 에디터 레이아웃·FabricStage 최초 fit·SW v4 를 실제 편집 흐름으로 확인한 것이다. 결제를 하지 않으므로
  §0-19 결제 수렴 도구·§0-20 PDF 축소 디코드는 이 테스트로 검증되지 않는다(각각 유닛·PDF 회귀로 검증, 수렴 도구 실사용은 첫 해당 주문 때).
- 같은 날 CI: `c4198cf` push 실행 success(`e4719bd` 실행은 후속 push 로 cancelled), Vercel success. Dependabot PR 5건(#21~#25)이 새로 열려 있다 — 미처리.

### 0-21. 세션 교대 정리 (2026-10-09) — 코드 변경 없음

- 10-06~10-09 는 **문서 작업만** 했다: Storige 배포 통지 기록(Wave 6 · Wave 8 1단계 · JOB_LINK_STRICT 사전 안내·적용 완료 — §0-17),
  인계 문서에 Storige 통지 처리 순서 명시(`620477f`). 운영 코드 기준은 그대로 `2360f3c`(§0-20), 이후 커밋은 전부 docs.
- **Storige 통지 주시 항목**: `JOB_FILE_SITE_STRICT`(현재 false) — 켜기 안내가 오면 90MB 이하·P4 이전 파일의 사이트 귀속을 확인(§0-17).
- **네트워크 이상(2026-10-09 관찰)**: 이 Mac 에서 `https://github.com` 만 TLS 인증서 이름 불일치(`SSL: no alternative certificate subject name`),
  `api.github.com` 은 정상 → `git fetch/push`(HTTPS) 실패, `gh` 조회는 가능. Wi-Fi·VPN·프록시·보안 소프트웨어의 HTTPS 가로채기 의심.
  push 는 SSH(`git@github.com:papascompany/100p_books.git`)로 우회 시도한다(결과는 인계 문서 상단).
  → **같은 날 해소**: 새 세션 첫 `git fetch` 1회 TLS 오류 뒤 수 분 만에 정상(Sectigo 인증서·SAN github.com) → `e4719bd` HTTPS push 완료. SSH 는 키 미등록으로 불가.
- 세션 `20260930 100p_books 서브에이전트 진행` 을 닫고 새 세션으로 교대 — Storige·북모아 세션에 교대 통지.

### 0-20. PDF 렌더 메모리 — 사진을 슬롯 크기로 줄여 디코드 (2026-10-05) — collage-6 RSS 약 -45%

§0-19 측정에서 collage-6 100p 가 RSS 1,648~1,749MB(함수 한도 1769MB 의 93~99%)였던 문제의 1순위 레버를 적용했다.
- `lib/pdf/photo-downscale.ts`(신규) — `drawPhoto` 가 원본을 전체 해상도로 `loadImage` 하던 것을, 헤더로 크기만 읽고
  **슬롯에 실제로 그려지는 픽셀 크기까지 하드닝 sharp 로 줄여**(cover = 슬롯 크기·가운데 잘라내기, contain = 비율 유지, lanczos3,
  JPEG 는 libvips 축소 디코드) RGBA 를 캔버스에 올린다(재인코딩 없음). 그리는 수식은 그대로라 위치·크기 동일.
  **기존 경로 유지**: 업스케일(원본이 슬롯보다 작음) · EXIF orientation≠1 옛 원본 · sharp 실패(원본 loadImage 로 폴백, 그것도 실패면 placeholder).
- A/B(같은 머신·같은 시점, 운영 코드 경로, 4032×3024 사진, 20×20 판형, `ff5f42b` 임시 worktree 대비):

  | 시나리오 | 최대 RSS 기존 → 새 | 벽시계 기존 → 새 | 내지 PDF |
  |---|---|---|---|
  | collage-6 100p (슬롯 600) | 1,518 / 1,676 → **924 / 862 MB** | 31.4 / 27.8 → 20.8 / 21.1s | 129.5 → 92.6MB |
  | 폴라로이드 100p | 955 → 935 MB | 11.0 → 13.5s | 101.7 → 88.6MB |

  collage-6 은 한도의 49~52% 로 내려왔다. 폴라로이드는 축소비가 약 2배라 메모리 이득이 없고 CPU 가 페이지당 약 45ms 늘었다(100p 약 5초).
- 화질: 실제 사진에 가까운 이미지에서 기존 경로 대비 평균 차이 0.18~1.0/255(가장자리 1px 반올림 0.1% 제외). 픽셀 단위 백색 잡음
  이미지에서만 축소 필터 차이로 평균 8~15 차이 — 고주파 잡음의 평균 방식 차이라 인쇄 품질 저하로 보지 않는다.
- PDF 회귀: 기존 4 케이스 해시 **불변**(DUMMY_PNG 는 슬롯보다 작아 업스케일 경로). 축소 경로를 고정하는 `photo-downscale` 케이스
  (3000×2000 4분할 사진 · cover+contain·회전)를 추가 — 내지 구조 3→4p. linux-x64 해시는 CI 첫 실행(`4d77873`) 로그에서 옮겨 적었다 — 기존 linux 4 케이스도 OK.
- 미적용 레버(측정상 필요 없어짐, 런북 백로그 유지): `RENDER_CONCURRENCY` 픽셀 기준 제한 · `PHOTO_CACHE_MAX_BYTES` 적중률.
- 검증: typecheck 0 · lint 0/0 · vitest 89파일 1,490 / 1 skip · test:pdf 5 케이스 · build 성공. 측정 하네스는 scratch.

### 0-19. 결제 키가 남은 pending 주문 복구 도구 + PDF 100페이지 부하 측정 (2026-10-05)

**① 관리자 결제 수렴 도구** — `lib/orders/reconcile-pending.ts` + `GET/POST /api/admin/orders/[id]/reconcile-payment` +
주문 상세 "결제 상태 확인·수렴" 버튼(pending + 결제 키가 묶인 주문만). confirm 이 캡처 후 확정에 실패하면 주문이 키가 묶인
pending 으로 남고, 토스 웹훅 URL 이 미등록인 동안에는 수렴 수단이 없었다(런북 백로그 · STATUS §0-11 D).
- 판정은 웹훅과 같은 겹: 묶인 결제 키로 토스 재조회 → paymentKey·orderId·totalAmount 대조 → 조건부 쓰기.
  DONE → pending→paid 클레임(status·키·금액·toss_order_id 일치) + `finalizePaidOrder`(trigger `admin_reconcile`, paid_at=토스 `approvedAt`) ·
  ABORTED/EXPIRED → 선점 해제 + 키 해제 · CANCELED → 선점 해제(키 유지) + pending→cancelled ·
  READY/IN_PROGRESS → 대기 · PARTIAL_CANCELED·미지·불일치 → 수동 · 조회 실패 → 아무것도 안 함.
- **결제 키 조회 404 는 "결제 키 바인딩 30분 경과 + 토스 주문번호 조회도 결제 없음" 일 때만 해제**(적대 리뷰 HIGH 반영) —
  confirm 이 승인 응답을 기다리는 동안에도 조회는 404 라, 바로 키를 풀면 뒤늦은 DONE 이 키 없는 pending 에 남고
  주문서 재사용이 toss_order_id 를 덮어 이중 과금으로 이어질 수 있었다.
- GET 미리보기 → POST `{expect}` 는 실행 직전 토스를 다시 조회해 계획이 같을 때만 실행(아니면 409 `PLAN_CHANGED`).
  성공·실패·거부·예외 전부 감사 로그(`order.payment_reconciled` / `_failed` / `_rejected`). vercel.json 300s/1769MB(finalize 가 PDF 빌드).
- 테스트: lib 22 + 라우트 8(전체 vitest 88파일 1,483 / 1 skip · typecheck 0 · lint 0/0 · build 성공). 웹훅 라우트는 건드리지 않았다(판정 표 차이는 CANCELED 하나 — 웹훅은 pending 유지).
- 적대 리뷰 LOW 중 미반영: cancel 계획의 포인트 원장 memo 가 "결제 미완료 — 선점 해제"(abort 모드)로 남는다(금액 효과는 같음, 표시 문제).
  후속 후보: confirm 의 cancelled 분기에 `pending && key=null` 재클레임(웹훅 `:378` 방식) — 리뷰 권고 (c), 이번 범위 밖.

**② PDF 100페이지 부하 측정**(로컬 M1 Pro · Node 24 · 4032×3024 JPEG 100장 · 20×20 최대 판형 · 운영 코드 경로, Supabase fetch 만 스텁).
측정 머신 부하가 커서(load 50~105) 벽시계는 흔들렸고 판단은 CPU 시간·저부하 RSS 기준.
| 시나리오 | CPU s | 최대 RSS MB | 내지 PDF MB | 판정(300s / 1769MB) |
|---|---|---|---|---|
| 폴라로이드 100p + 표지 | 약 25 | 651~701 | 101.7 | **통과**(Vercel 환산 약 50~65s, 메모리 약 40%) |
| collage-4 (사진 100장) | 20~25 | 약 1,000 | 18~33 | 통과(약 59%) |
| **collage-6 스트레스**(슬롯 600) | 84 | **1,648~1,749** | 129.5 | **위험**(메모리 93~99%) |
- 비용의 대부분은 원본 전체 해상도 디코드 + 캔버스 `toBuffer`(래스터화·JPEG). pdf-lib 임베드·저장은 무시 가능.
- 최대 메모리는 페이지 수가 아니라 "동시 렌더 4페이지(`RENDER_CONCURRENCY`) × 페이지당 사진 수 × 원본 디코드 크기" 로 정해진다.
  업로드는 썸네일만 줄이고 원본(최대 20MB·200MP)을 그대로 두므로 48MP 원본이면 collage-6 은 OOM 이 확실하다는 외삽(미측정).
- 내지 PDF 101.7MB → Storige 90MB 임계를 넘어 presigned 경로. 후속 권고는 런북 백로그(PDF 메모리) 참조. 측정 하네스는 scratch 에만 두었다.

### 0-18. 운영 브라우저 점검 + UI 결함 5건 수정 (2026-10-05) — `b8783ea`

관리자 계정으로 운영 사이트를 내장 브라우저로 점검(랜딩 → 마이페이지 → 내지/표지 편집 → 주문서 결제 직전 → 관리자 콘솔, 375px·811px·다크).
결제는 실행하지 않았다. 서비스 경로·게이트(표지 미준비 → 주문 차단)·관리자 화면은 전부 정상. 수정한 결함:
- **`/mypage/photos` React #418 hydration** — `formatDateShort` 가 로컬 getter 로 날짜를 만들어 서버(UTC)/브라우저(KST) 출력이 달랐다
  → `lib/date/kst.ts` `formatDateShortKst`(Asia/Seoul 고정, 테스트 4). SSR 텍스트의 날짜는 앞으로 이 헬퍼를 쓸 것.
- **에디터 768~1100px 가로 overflow** — 내지·표지 `<main>` 에 `min-w-0` 이 없어 3단(288+캔버스+288)이 811px 에서 1063/1500px 로 넘치고 우측 속성 패널이 잘렸다.
- **표지 에디터 375px 뷰포트 확장(455px)** — 헤더 버튼 묶음(443px) 줄바꿈 불가 → `flex-wrap`.
- **coral 800/900/950 미정의** — `dark:bg-coral-950/20` 등 10곳(주문서 결제 요약·공유 페이지·ShareDialog 등)이 클래스를 못 만들어 다크에서 라이트 배경+밝은 글자였다 → 팔레트 추가.
- `/admin/emails` 안내 문구 stale(cancelled 마킹·Phase 12) → 현재 동작(pending 보존·5분 cron·백오프)으로.
- 코드 외 발견은 런북 백로그에 등재(랜딩 CMS 수치·카드 썸네일·표지 PATCH 2회). `/attendance`·`/mypage/points` 로딩 지연은 단독 탭 재측정에서 미재현(2초 내 렌더).
- 점검 중 오너 프로젝트 `42ba9dd6` 에 기본 표지를 저장했다(데이터 추가뿐). 검증: typecheck 0 · lint 0/0 · vitest 86파일 1,453 · build 성공.
  배포 후 재측정(811px·375px·다크) 전부 확인 — 아래 후속 3건까지 포함.
- **후속(같은 날, 오너 지시)**: `b6b3d7c` md 구간 측면 패널 `w-56`(lg 부터 `w-72`) → 811px 캔버스 155→283px ·
  `e707538` 표지 스프레드 박스 `max-w-full`(데스크톱 1524px 미만에서 inline-block 이 원폭 868px 로 늘어나 내부 가로 스크롤) ·
  `7609291` **FabricStage 최초 fit 을 `observe` 직후 직접 호출** — 데스크톱 첫 로드에서 wrapper 크기가 변하지 않으면
  ResizeObserver 콜백이 오지 않아 캔버스가 자연 폭으로 남던 잠복 결함(이전엔 inline-block 이 원폭이라 scale 1 로 가려져 있었다).
  배포본 실측: 1440px 784/784 · 1024px 368/368 · 811px 내지 283/283 · 375px 앞표지 세그먼트 확대(676/351, scrollLeft 325) 유지. CI 3건 모두 green.
- **`99f3702` 우측 속성 패널을 `lg:` 부터만 표시**(오너 지시) — 768~1023px 에서는 숨기고 좌측 Toolbar "텍스트/레이어" → `MobileBottomSheet`(SelectionPanel)
  공통 경로로 편집. 실측: 953px 패널 숨김·캔버스 열 665px·"레이어" 시트 열림, 1024px 패널 복귀(right=1000)·overflow 0. CI green.
- **에디터 진입 ~12초 공백 — 원인 확정·수정(`ea1610e`)**. 프로파일: 내비게이션 1.6초 완료 후 11.1초까지 네트워크 0건, long task 0건
  → hydration 이 멈춰 있었다. 청크를 `fetch()` 로 재요청하니 21개 전부 **403 `text/html` "Vercel Security Checkpoint"**
  (`x-vercel-mitigated: challenge`, 방화벽 설정 없음 → Vercel 자동 완화가 이 자동화 브라우저 세션을 챌린지). 챌린지 통과 전까지
  청크 요청이 HTML 로 떨어져 Next 가 재시도하다 ~10초 뒤 hydration 됐다. **일반 사용자 재현 조건 아님**(자동화·캐시 삭제·빠른 연속 내비게이션).
  **드러난 진짜 결함**: `public/sw.js` `_next/static` cache-first 핸들러가 `res.ok` 확인 없이 응답을 캐시해 403 HTML 이 불변 청크 URL 로
  캐시됐다(21건 확인·정리). 그 상태면 이후 모든 로드에서 스크립트 대신 HTML 이 실행돼 앱이 깨지고 SW 버전 bump 전까지 영구.
  → 2xx + 비-HTML 만 캐시 + `CACHE_NAME` v3→**v4**(오염 가능 캐시 폐기).
- **Vercel 방화벽 상태 CLI 확인(읽기 전용, 설정 변경 없음)** — `vercel firewall overview`: Firewall 미설정 · Attack Mode Off ·
  System Mitigations Active · System Bypass 0 · 커스텀 규칙 0. `vercel api /v1/security/firewall/events`(3일) **0건**,
  `/attack-status`(3일) **0건**, 운영 403 로그(6시간) 0건. → 이번 챌린지(청크 21개 403)는 **System Mitigations 의 단발성 챌린지라
  프로젝트 이벤트 기록에 남지 않는다**. 이 Mac 의 curl(일반 UA)은 `/`·`/login`·`/gallery`·청크 모두 200, `x-vercel-mitigated` 없음 →
  일반 요청은 챌린지 대상 아님. 내장 브라우저도 이후 자동 해제(청크 200 `application/javascript`), SW `100p-v4` 25개 항목 전부 정상(오염 0)
  → `ea1610e` 실브라우저 동작 확인. 결론: **조치할 Vercel 설정 없음**.

### 0-17. Storige 삭제 404 구분 + 인계 문서 정리 + Storige 세션 교신 (2026-09-30)

- **`e32edc1` fix(storige)** — `deleteFile`(`DELETE /files/{id}/external`)이 404 를 본문과 무관하게 "이미 없음"(성공)으로
  보던 것을, **JSON 본문 `code === "FILE_NOT_FOUND"` 일 때만 성공**으로 바꿨다. 그 외 404(라우트 부재·경로 변경·프록시 HTML)는
  `ok=false, supported=false` → retention cron 이 `orders.storige_*_file_id` 참조를 **유지**하고 다음 날 재시도한다.
  이전에는 라우트가 사라지면 참조를 비워 Storige 객체가 추적 불가 고아가 될 수 있었다. 판정 근거는 Storige
  `files.service.ts` 의 `findById`·`assertSiteAccess` 가 던지는 `NotFoundException({code:'FILE_NOT_FOUND'})`(Nest 기본 필터로 본문 그대로).
  `lib/storige/client.test.ts` 신규 6건. typecheck 0 · lint 0/0 · vitest 85파일 1,449 / 1 skip · CI 3잡·Vercel success.
- **Storige 측 약속(2026-09-30 ACK)**: ① 파일 없음 404 의 `code:"FILE_NOT_FOUND"` 유지, 변경 시 사전 통지, 다른 거부 사유에 재사용 금지 ·
  ② `/files/:id/external` DELETE 제거·이동 계획 없음, 변경 시 사전 통지 · ③ 다른 테넌트 파일도 같은 404(존재 비노출 설계) —
  **100p 키가 다른 site 에 매핑되면 남은 파일도 "이미 없음" 처리**되는 잔여 위험은 응답만으로 구분 불가(키·site 매핑은 Storige 발급 기록으로 관리).
  비 UUID id 는 404 가 아니라 400(100p 는 재시도로 처리, 실제 id 는 전부 Storige 발급이라 해당 없음).
- **Storige 워커 TrimBox 판형 검사(운영 적용 2026-09-30 07:54Z)** — 내지(content) 중 `/TrimBox` 가 명시되고 MediaBox 판정이 SIZE_MISMATCH 인 PDF 만 TrimBox 로 재판정(실패→통과 가능).
  추가 필드(additive): 경고 `TRIMBOX_SIZE_BASIS`(비차단) · `result.metadata.trimBox` · SIZE_MISMATCH `details.trimBox`.
  100p PDF 는 MediaBox(판형+블리드)만 있어 **기존 MediaBox 판정 그대로**임을 Storige 가 확인했고, 같은 형태 픽스처를 회귀 테스트에 넣었다.
  100p 는 `status`·`result.isValid/errors/warnings` 만 저장하고(`metadata` 미저장), 발주 게이트는 `status` 만 보며, 경고는 관리자 주문 상세 개수 표시뿐 →
  **배포 후 재확인 완료, 영향 없음**(ACK 회신). `TRIMBOX_SIZE_BASIS` 경고가 100p 주문에 보이면 PDF 형식이 바뀌었다는 신호다.
  ⚠️ **정정(2026-10-13, §0-24)**: 이때 100p 는 검증 result 를 한 단계 얕게 읽어 isValid·errors·warnings 가 **늘 비어** 저장됐다 — 위 "경고 개수 표시"는 실제로 동작하지 않았다. `0804742` 이후 저장분부터 유효.
- **Storige P4 — 대용량 업로드 사이트 귀속(✅ 운영 적용 2026-10-03 api 04:58Z / worker 04:55:41Z, Storige master `9e2a817`)** — 90MB 초과 presigned `complete` 때 호출 키의 사이트를
  파일에 기록하고, 이후 download·validate·DELETE 는 같은 사이트 키만 허용(다른 사이트 키는 404). 보관 영구·업로드 흐름·응답 형식 불변.
  100p 는 검증만 **워커 키**(`STORIGE_WORKER_API_KEY`)를 쓰고 나머지는 편집기 키라 404 우려를 제기했으나, Storige 확인 결과
  **두 키 모두 같은 100p 사이트 행**(워커 키는 role=editor + siteId=100p, 사이트 바이패스는 Storige 내부 키만)이라 그대로 통과한다.
  운영에 100p 사이트 기록 파일 0건 → 신규 대용량 업로드부터 적용. 함께 워커 중단 잡의 장기 PROCESSING 을 FAILED 로 정리하지만,
  100p 는 빌드 중 최대 2회(maxMs 4s) 폴링 후 재조회가 없어 저장값 영향 없음. Wave 2 사전 통지에 ACK(`b0f5d3a` 기준) 후 배포됐다.
  04:58Z 이후 완료되는 90MB 초과 파일부터 귀속(이전 파일 불변). 검증 반복 중단 잡은 `FAILED` + `errorCode: JOB_STALLED`(100p 는 errorCode 미사용, FAILED 면 기존 게이트가 막음).
  Storige 스모크(04:59Z) health 200·오류 로그 0. 정본: Storige `CONTRACT_FREEZE` v1.9 §1-C-1, `docs/partner-notices/PARTNER_NOTICE_WAVE2_2026-10-03.md`.
  ⚠️ 100p 키를 회전·재발급할 때 두 키가 같은 사이트로 묶여 있는지 Storige 와 확인할 것 — 어긋나면 대용량 PDF 검증이 404 → `ERROR`
  (게이트는 FIXABLE/FAILED 만 막으므로 무검증 발주가 된다).
- Storige 주문 연결 편집 세션 관리자 작업 원칙(09-30) ACK — 100p 는 편집 세션(`edit-sessions`·`/embed`) 미사용이라 대상 0건.
- **Storige 이후 배포 통지(2026-10-05 UTC, 모두 회신 불요·100p 영향 없음)** — Storige 세션 통지 기준, 100p 코드 대조:
  · **Wave 4**(05:39~05:47Z, worker·api, CONTRACT_FREEZE v1.11): 합성 작업 입력 오류 즉시 실패·FAILED errorCode, 편집기 세션 생성 처리.
    100p 가 쓰는 upload·validate(external)·download·DELETE 와 `FILE_NOT_FOUND` 404 본문 불변.
  · **Wave 5**(07:01~07:02Z, 편집기 `/embed` 만, v1.12): 호스트가 보낸 쪽수 범위가 제본 최소·최대 쪽수를 대신. 서버·DB·파일 API 불변 — 100p 는 `/embed` 미사용.
  · **Wave 6**(11:59~12:02Z, 편집기·관리자·api): 양장 표지 편집기 출력 모드(템플릿 데이터 조건부) + 편집 완료 표지 검증 연결.
    worker·파일 API·validate(external) 경로·응답 불변 — "편집 완료 표지 검증" 은 Storige 편집 세션용이고 100p 는 자체 렌더 PDF 를 업로드해 검증받는다. Storige 스모크 정상.
  · **Wave 8 1단계**(2026-10-06 UTC, worker 08:09:11Z · api 08:12:05Z + nginx 재시작, DB 변경 없음, CONTRACT_FREEZE v1.14 서술 정정만):
    Storige 내부 CI 복구 · api·worker 의존성 보안 패치(sharp 0.35·mysql2·multer 등, 메이저 승격 없음). 검증 판정 로직·라우트·인증·응답·분류 불변.
    이어질 2a 는 Storige 편집기 결합 세트(표지+내지 펼침면) 세션의 내지 검증 기대 크기 수정 — 편집 세션 미사용인 100p 경로는 무관.
  · **JOB_LINK_STRICT 플래그 사전 안내**(2026-10-08 14:2xZ UTC 예정, DB 변경 없음, CONTRACT_FREEZE v1.8 에 적힌 동작): 인증 없는 호출자가
    작업 생성 요청에 `editSessionId` 를 실으면 404 `SESSION_NOT_FOUND` 로 거절(사이트 키 호출은 이전부터 같은 규칙). 편집기 AI 탭 숨김 동반.
    100p 영향 없음 — 코드 대조: 저장소에 `editSessionId` 사용처 0건, `validate/external` 본문은 `ValidateOpts`(fileId·fileType·orderOptions)뿐이고
    워커 키(사이트 키)로 호출(`lib/storige/client.ts:459-467`). Storige 실측도 관측 기간(10-01 09:51Z~10-08) 해당 요청 0건.
    적용 시점 = api 재생성 완료 시각(완료 통지 예정) · 롤백 = env 원복 + api 재생성(수 분).
    → **적용 완료 통지(2026-10-08 14:38Z)**: 14:37:16Z api 재생성(nginx 14:37:25Z), 사전 안내와 차이 없음. `[FLAGS] JOB_LINK_STRICT=true` ·
    `JOB_FILE_SITE_STRICT=false`(관측 유지). api 이미지·코드 불변. Storige 스모크 health 200 · 무인증 401 · 오류 0. 롤백 시 시각·범위 통지 예정.
    **주시 항목**: `JOB_FILE_SITE_STRICT` 가 나중에 켜지면 작업이 참조하는 파일의 사이트 귀속을 엄격히 볼 수 있다 — 100p 는 P4(10-03) 이후
    대용량 파일만 complete 때 사이트가 기록됐다고 통지받았다. 켜기 사전 안내가 오면 90MB 이하 multipart·P4 이전 파일의 귀속 여부를 Storige 에 확인할 것. → 10-12 중간 회신으로 확인됨(아래 Wave 9 다음 항목).
  · **Wave 9 서버 정비 사전 고지**(2026-10-12 15:2xZ~약 16:00Z UTC, DB 변경 없음, ACK 불요): api·worker 재시작(각 수십 초, 그 사이 요청 실패 가능).
    파일 upload/external·presigned-upload-public→complete·검증·download external API 의 응답·상태 코드·웹훅 불변. 바뀌는 것은 v1 도서 확정 실패 응답의
    `errorDetail` 형식(FREEZE v1.17) — **100p 는 미사용**(코드 대조: Storige 호출은 `lib/storige/client.ts` 의 `/files/*`·`/worker-jobs/*` 뿐, v1·도서 확정 경로 0건 —
    Storige 도 HEAD `cff268a` 에서 grep 0건 확인). 재시작 구간의 일시 실패는 PDF 빌드 잡 재시도(max_attempts)·retention cron 다음 날 재시도가 흡수하고,
    운영 결제 주문 0건이라 해당 시간대 빌드 대상도 없다. `JOB_FILE_SITE_STRICT` 는 계속 false — 켜기 전 사전 안내·ACK 예정(완료 통지 때 경로별 사이트 귀속 규칙 요약 제공 예정).
    **100p 영향 없음.**
    → **완료 통지(2026-10-12 15:43Z)**: worker 재생성 15:37:33Z · api 15:39:57Z + nginx 15:40:06Z, 사전 고지와 차이 없음. FREEZE v1.17 적용 시점 = 통지 시각.
    Storige 스모크 health 200 · 무인증 401 · 잘못된 JSON 400 · api·worker 오류 0 · nginx 5xx 0 · 큐 0. 롤백 = 이미지 태그 원복(수 분), 롤백 시 통지 예정.
  · **`JOB_FILE_SITE_STRICT` 중간 회신(2026-10-12, 100p 10-09 질의에 대한 답)**: 계속 off, 켜는 날짜 미정. 켜기 전 사전 안내 + 100p ACK, 안내 뒤 **최소 3영업일** 후 켬,
    안내에 Storige 운영 집계(90MB 이하·초과 × P4 전후 건수) 포함. 사이트 귀속 규칙 — 90MB 이하 multipart(`/files/upload/external`, 편집기 키): 2026-06 중순 이후 파일은
    100p 사이트, 그 전은 사이트 미지정 · 90MB 초과 presigned: P4(10-03 04:58Z) 이후 complete 파일은 100p 사이트, 그 전은 미지정 · `validate/external` 은 호출 키 사이트와
    입력 파일 사이트를 대조하며 **100p 사이트·미지정 파일 모두 통과, 403 은 다른 사이트 귀속 파일만**.
    100p 대조: 검증은 워커 키(`lib/storige/client.ts:459`), 업로드는 편집기 키인데 두 키가 같은 100p 사이트 행이다(§0-17 P4 항목, Storige 09-30 확인)
    → 켜도 100p 경로에서 403 없음. **남은 확인은 키 회전 시 두 키의 사이트 일치뿐**(어긋나면 검증 403/404 → `ERROR` → 무검증 발주 위험, 함정 25).
  · **Wave 10 서버 정비 사전 고지**(2026-10-14 05:45~06:15Z UTC, ACK 불요): api·worker 재시작(각 수십 초). 바뀌는 것 — v1 도서 확정 실패 응답 `errorDetail` 에
    `jobErrorCode` 키 추가(100p 미사용) · 잡 상태 보고 라우트 `PATCH /api/worker-jobs/external/:id/status`·`PATCH /api/worker-jobs/:id/status` 내부 전용화.
    100p 대조: Storige 호출 중 PATCH 0건(`lib/storige/client.ts` 의 유일한 PUT 은 R2 presigned 직결 업로드), v1·errorDetail·jobErrorCode 0건, 저장소 문서에도 상태 보고 라우트 언급 0건
    (Storige 가 말한 "검토 권장 문구"는 Storige 측 파트너 안내 문서). 불변 — 잡·세션·업로드 응답·상태 코드·웹훅, 검증 `result.result`, presign 503 `STORAGE_NOT_S3`.
    잡 응답 필드 한정(§0-24)은 이번에 켜지 않음(별도 사전 통지). **100p 영향 없음.**
    → **완료 통지(2026-10-14 05:47Z)**: worker 05:45Z · api 05:47Z 재시작, Storige 스모크 정상. 변화는 고지한 두 가지뿐, 계약 문서 CONTRACT_FREEZE **v1.19**.
    잡·세션·업로드 응답·`result.result`·`STORAGE_NOT_S3` 불변, 필드 한정 미적용(전환 시각 별도 사전 통지 대기).
  · **api·worker 재빌드 사후 통지**(2026-10-17 04:31Z 적용, 통지는 10-24 수신, 동작 변경 없음·회신 불요): 10-21 뒤 사전 통지 예정이던 재빌드분이 앞당겨 함께 배포됨.
    ① `/api/docs` 에 파트너 잡 응답 스키마 `PartnerJobViewDto` 추가(문서만, 실제 응답 14키·`result.result` 불변) ② 관리자 미리보기 전용 `GET /api/worker-jobs/:id/output`
    사이트 범위 검사 강화(파트너 키로는 원래 불가) ③ 업로드 크기 상한을 코드 상수로 고정(값 불변).
    100p 대조: 잡 호출은 `POST worker-jobs/validate/external`(`lib/storige/client.ts:465`)·`GET worker-jobs/external/:id`(`:496`) 뿐 — `/output` 0건,
    ≤90MB multipart 경로는 Storige multer 100MB 캡(`client.ts:43`) 기준이며 값 불변. **100p 영향 없음.**
    또 FREEZE v1.20 7일 관찰은 10-21 종료 — 점검 구간 이상 없음, 누락 시간대는 10-28 전 재집계(달라지면 재통지).
  · **편집기·관리자(Vercel) 배포 사전 통지**(2026-10-26 04:3xZ 예정, 통지 10-26 수신, 회신 불요 · api(VPS) 배포는 별도 사전 통지 예정 — api 재시작 수십 초 끊김 가능):
    전부 선택 키 추가(ADDITIVE) — 템플릿셋 조회 `productProfile.calendar` 선택 키(v1.26·v1.27·v1.29) · 편집 세션 `metadata.calendar` 편집기 기록 키(v1.26·v1.29·v1.30) ·
    편집 완료 자동 검증 잡의 기본 도련이 재단선 템플릿셋에서 세트 `bleedMm`(v1.28, 직접 전송 `validate/external` 규칙은 그대로) · 캘린더 벽걸이 1단 구성 추가 · 편집기 화면 개선.
    불변 — `/embed` 파라미터·postMessage 봉투·editor.complete·v1 오퍼레이션·웹훅 서명·잡 응답 14키·업로드 상한.
    100p 대조: Storige 호출은 upload/external(`lib/storige/client.ts:228`)·presigned-upload-public(`:310`)·validate/external(`:465`, `bleed` 를 직접 전송 `:438`)·
    worker-jobs/external/:id(`:496`)와 download·DELETE 뿐 — `/embed`·템플릿셋·편집 세션·postMessage 0건. **100p 영향 없음.**
    → **완료 통지(2026-10-26 05:17Z)**: 편집기·관리자 Vercel 04:58Z · api·worker VPS 05:17Z. api 는 예고한 별도 사전 통지 없이 이번에 함께 배포됨(완료 통지로 갈음).
      Storige 확인 — `[FLAGS-CHECK] ok`, 스모크 정상(책 세트 저장·완료, 템플릿 교체, 오류 로그 0). 가이드 적용 시점 = 05:17Z. 이상 시 UTC 시각 + 세션/잡 id 앞 8자로 통보.
  · **worker(파일 검증) 배포 완료 통지**(2026-10-28 08:21Z, 회신 불요 · api·편집기·관리자 불변, 요청·응답·웹훅 구조 불변): 재단선 포함 PDF 판형 판정 2건 완화
    (종전 거부 → 통과 방향, 기존 통과 결과 불변). ① 내지 TrimBox·BleedBox 역전 기록 파일을 맞바꿔 재단 크기로 판정 ② 무선 표지 MediaBox 어긋남(SPINE_SIZE_MISMATCH) 중
    TrimBox 가 앞+책등+뒤×높이이고 TrimBox+도련이 MediaBox 안이면 통과 — **검증 요청에 책등 정보가 있을 때만**. 응답은 TRIMBOX_SIZE_BASIS details 에
    `boxesSwapped`·`fileType:'cover'` 선택 키 추가(보정 시에만).
    100p 대조: PDF 빌더에 TrimBox/BleedBox 설정 0건(MediaBox 만, 함정 25) → ① 미발동 · 표지 검증은 `spineWidthMm` 을 의도적으로 보내지 않음
    (`lib/pdf/build-job.ts:308`, 함정 9) → ② 미발동 · 응답 경고 details 는 관리자 화면 표시뿐. **100p 영향 없음.**
  · **편집기·api·worker 배포 사후 통지**(2026-11-04 14:23~14:25Z — 편집기 Vercel 14:23Z · api·worker 14:25Z, Storige master `6ab73407`, CONTRACT_FREEZE **v1.31**, 조치 불필요):
    ADDITIVE ① 검증 잡 `orderOptions.source?:'editor'` — 입력 파일 metadata `generatedBy:'editor'` 일 때만 서버가 싣고 호출자 값은 소독. 이때만 PDF 표준 14폰트 미임베드를
    FONT_NOT_EMBEDDED 에서 제외하고 `metadata.ignoredStandardFonts` 에 기록(고객 업로드·직접 전달은 종전 그대로) ② 내지 펼침면 세트의 편집 완료 검증 잡이 `trimSize`·`workSize` 도
    펼침면 기준으로 생성(TRIMBOX_SIZE_MISMATCH 비차단 경고 소멸). 교정 1건 — 편집기 임베드가 편집 완료 뒤 입력이 없으면 자동저장을 보내지 않아 세션 status `complete` 유지.
    100p 대조: 100p 는 자체 PDF 를 `upload/external` 로 올리고 `validate/external` 에 `source` 를 보내지 않음(코드 0건) → ① 미적용·검증 종전 그대로 ·
    편집 세션·`/embed`·펼침면 세트 미사용 → ②·교정 무관. **100p 영향 없음.** Storige 창구 세션 이름 변경: `20261014 캘린더 편집기·워커 개발 진행`(같은 세션).
- 인계 문서 stale 정리(`7101c38`) — lint 0/0·`proxy.ts`·fabric 7 함정·Dependabot 열린 PR 0. `git fetch --prune` 으로 원격 추적 참조 16개 정리(원격 브랜치 `main` 하나).

### 0-16. fabric 6.9.1 → 7.4.0 전환 (2026-09-30) — prod audit 0

조사(공식 CHANGELOG·소스 대조 + 저장소 사용처 매핑) → 구현 → v6/v7 픽셀 비교 QA → 회귀 수정 → 재검증.
- **데이터 마이그레이션 없음** — DB 는 PageDoc(mm) 저장, PDF 렌더러는 fabric 무관. origin center 기본값 전환도
  우리는 이미 전부 center 명시라 무영향.
- 수정: `findTarget` 반환 형태 변경 + 이벤트 밖 좌표 오판정 → `gestures.ts` `targetAt()` ·
  `enlivenObjects` allSettled(실패 객체를 빼고 resolve) → `snapshot.ts` 개수 불일치 reject(undo 중 사진 유실 자동저장 방지) ·
  우클릭·가운데 클릭 기본값을 6 과 같게 명시.
- QA(Chromium): 내지·표지 × 데스크톱·모바일 캔버스 픽셀 **v6 대비 diff 0**(편집 진입 포함), 핀치 후 판정 441/441,
  우클릭 정상. 게이트 전부 + `e2e:auth` 5. **실제 iOS Safari 는 미확인**.
- 보안: fabric SVG XSS 2건 해소 → **`pnpm audit --prod` 0건**.

### 0-15. 기술 부채 3건 병렬 처리 (2026-09-28) — supabase 업그레이드 · canvas 1.x · react-hooks 경고 0

worktree 3개 병렬 구현 → 트랙별 적대 검토 → 수정 → 통합(`integ/tech-debt-3`) 후 main 반영.
- **`@supabase/supabase-js` 2.45.6→2.117.1 · `@supabase/ssr` 0.5.2→0.12.7** — `lib/db/types.ts` 를 GenericSchema 형태로
  (interface→type, `Relationships: []`, Views/Enums/CompositeTypes, rpc 14종 Functions 선언; 756 타입 오류→0).
  `lib/db/server.ts`·`middleware.ts` 쿠키 어댑터를 `getAll/setAll` 로. 인증 쿠키 인코딩·청크·옵션 동일(소스 대조 + stub 런타임 비교).
  **의도된 변화**: 쿠키를 쓰는 middleware 응답에 no-store 캐시 헤더 3종. 카카오 OAuth 왕복은 수동 1회 확인 필요(런북 백로그).
- **`@napi-rs/canvas` 0.1.100→1.0.9** — 1.0.3~1.0.4 가 그림자 알파 제곱 버그를 고치고 blur 를 Chromium 과 맞췄다.
  브라우저(Chromium Canvas2D·fabric) 기준 비교에서 **1.0.9 무보정이 일치**(평균 차 0.013/255), 0.1.x 가 옅고 넓게 틀렸던 것.
  렌더 로직 무변경, `photo-shadow` baseline(darwin·linux 컨테이너) 갱신. **인쇄물 그림자가 이전보다 짙고 선명**해진다(표지 템플릿 저알파 halo 약 8배).
- **react-hooks v7 경고 38건 + 미사용 disable 3건 → lint 0/0**, 4규칙 warn→error. 억제는 사유 적은 3건 + `assignFabricProps` 의도적 우회 1건.
  드래그 재정렬 계산을 `lib/editor/reorder-pages.ts` 순수 함수로 분리(+테스트 8).
- 통합 검증: typecheck 0 · lint 0/0 · vitest 84파일 1,440 · test:pdf 4 · build · e2e 12 · a11y 25 · 로컬 운영 빌드 대상 **`e2e:auth` 5 passed**(QA-1/2/4 포함).

### 0-14. ✅ `0033`·`0032` 운영 적용 (2026-09-28) — `0033` 09-24 1차 시도는 미반영이었다

**`0032` 적용·검증(09-28)** — precheck 요약(`docs/sql/0032-precheck-summary.sql`) 33행 전부 기대대로
(`c1_admin_only=21` 은 `is_admin()` 관리자 정책 4개, 관리자 1명 = 오너 확인, `[11](c)` 53행 `c11c_suspicious=0`·
최신 06-20 → 구 기록 방식 오탐 확정) → 오너가 SQL Editor 로 적용(`Success`). 검증:
- `scripts/verify-0032.ts`(신규) **12/12 PASS** — anon 6종·authenticated 4종 PostgREST 쓰기(ZERO 필터 + 임시 계정 본인 행
  `role=admin`)가 전부 `42501`, service_role 로 본 임시 계정 role ≠ admin, 임시 계정 hard delete 확인.
- 운영 URL `pnpm e2e:auth` **5 passed**(업로드 sign-upload→서명 PUT→complete 포함, 정리 오류 0).
- `docs/sql/0032-postcheck-summary.sql`(신규, 27행 PASS/FAIL) — PGlite 에 `0001~0033` **실제 적용** 하네스로
  적용 전 23 FAIL / 적용 후 27 PASS, 음성 대조 42건 전부 FAIL 로 잡힘(적대 검토 2렌즈 반영). **운영 실행 27행 전부 PASS(09-28).**

**09-28 재적용 → 반영 확인.** 오너가 SQL Editor 에서 전체 실행(`Success. No rows returned`) 후
`scripts/verify-0033.ts`(읽기 전용) 결과: service `reserve/release_order_credits` = `{ok:false, code:"NOT_FOUND"}`
(함수 존재·권한 정상), anon = `42501 permission denied`, `orders.finalize_started_at` 조회 ok.
이제 confirm 은 캡처 **전** 선점 경로로 동작한다(폴백 경로는 코드에 남아 있지만 타지 않는다).

**`0032` precheck 진행 중(09-28)** — 오너가 `[11](c)`(사진 행↔원본 객체 불일치)만 먼저 실행해 **53행**:
전부 한 사용자·`draft` 프로젝트·주문 없음·2026-05-11~06-20 생성, 객체 크기 < 행 `size_bytes`, MIME 일치.
초기 `photos/complete`(`2c944d9`)가 sharp 로 다시 인코딩한 원본을 올리면서 `size_bytes` 에는 **클라 파일 크기**를
기록했고 `52e80a6`(2026-06-23)에서 실제 바이트로 고쳤다 → **구 기록 방식 오탐으로 판단**(precheck 주석의 "한계"와 같다).
확정은 요약 쿼리 `docs/sql/0032-precheck-summary.sql` 의 `c11c_suspicious = 0`·`c11c_newest < 06-23` 으로 한다.

**1차 시도(09-24) 경위** — 오너가 "0033 적용했다"고 보고했지만 `scripts/verify-0033.ts`(읽기 전용) 결과 운영 `vprifnztvlduhpuwgdau` 에
**반영되지 않았다**: `reserve/release_order_credits` = `PGRST202`(함수 없음), `orders.finalize_started_at` = `42703`
(컬럼 없음 — 캐시 문제 아님). MCP 로 볼 수 있는 storige·bookmoa·printy 에도 흔적 없음.
유력 원인: SQL Editor 의 **파괴적 작업 확인창**(0033 에 퍼널 중복 정리 `DELETE` 포함)을 닫음 · 일부만 선택한 채 Run ·
실행 오류로 전체 롤백 · 다른 계정/프로젝트(CLI 계정 조직의 cardcraft-ai·sharesnap 은 확인 불가). 절차·확인은 런북 §9.

### 0-13. 적대 리뷰 후속 3건 (2026-09-21~24) — 운영 배포 완료

| 커밋 | 내용 |
|---|---|
| `a41e195` | 잠긴(결제 완료) 포토북의 **내지 목록 제목 입력 비활성화** — 표지와 잠금 UX 통일. 읽기 전용 배너 3벌을 `components/editor/ReadOnlyNotice.tsx` 로, 잠금 문구·판정을 `lib/editor/lock-ui.ts` 로 단일화. 잠금 상태에선 PATCH 자체를 보내지 않는다 |
| `c931801` | **선물 미리보기 GET 의 쓰기 부작용 제거**(소유 불일치 시 `gifts.status='expired'` 쓰기 → 404 + 로그만, 쓰기는 수령 POST 에만). **고아 썸네일 추측 삭제 차단** — cron 이 원본만 스캔하고 썸네일은 "원본 키 → `.webp`" 로 추측 삭제해, 선물 폴백으로 공유된 **살아 있는 썸네일을 지울 수 있었다**. 이제 두 버킷을 각각 스캔하고 `storage_key`/`thumb_key` 실제 참조로만 판정(`orphan-select.ts`) |
| `2d403ae` | `orphan-photos` 가 **실제 삭제 건수를 런타임 로그에 남긴다**. 이전엔 삭제 실패만 로그에 남아 사후에 삭제 규모를 알 수 없었다 |

**운영 관찰** — `c931801` 배포(09-21) 뒤 `orphan-photos` cron 이 09-21·22·23 20:00 UTC 에
자동 실행됐다. 09-23 실행은 200 · 삭제 실패 경고 0건이지만 **삭제 건수는 로그에 없었다**(`2d403ae` 이전).
남은 고아 규모는 `?dryRun=1`(Bearer `CRON_SECRET`)로 확인할 수 있다 — 런북 §12.

검증: typecheck 0 · lint 0 error/41 warning · vitest 82파일 1,427 pass/1 skip · test:pdf 4 ·
build(Turbopack) · e2e 12 · a11y 25 · 운영 URL `e2e:auth` 5 passed(`c931801`) · 런타임 오류·5xx 0건.

### 0-12. Next.js 16 + React 19 전환 (2026-09-21) — 운영 배포 완료

**배경** — Next 14.2.35 는 업스트림 지원이 끝나 잔존 advisory 23건의 patched 범위가 **전부 `>=15.x`**
였다. 14.x 안에서는 해결 경로가 없어 15 를 거치지 않고 **16.3.5 로 직행**했다(SECURITY.md).

**전환 내용** (`4346c0b`) — codemod 2-hop(`upgrade 15` → `next-async-request-api` → `upgrade 16` →
`types-react` preset-19) 후 수동 정리.

| 영역 | 변경 |
|---|---|
| 의존성 | `next` 14.2.35 → **16.3.5** · `react`/`react-dom` 18.3.1 → **19.3.0** · `@types/react(-dom)` 19 · `eslint` **9.39.5** + `eslint-config-next` 16.3.5 (`@typescript-eslint` 직접 의존은 프리셋에 내장돼 제거) |
| 비동기 요청 API | `createServerSupabase` 를 **async** 로 바꾸고(`await cookies()`, `@supabase/ssr` 어댑터 형태는 유지) 호출부 **41곳**에 `await` 추가. `withAdmin` 이 `ctx.params` 를 **바깥에서 await 해 넘기므로 관리자 라우트 21개는 무수정** |
| 페이지 | `params`/`searchParams` await (13+3곳). 결제 success/fail 은 분기·props 동일 |
| 캐시 무효화 | `revalidateTag(SITE_CONTENT_TAG, { expire: 0 })` — Next 16 은 **2번째 인자가 필수**이고 `{ expire: 0 }` 이 즉시 무효화다(CMS 즉시 반영 유지) |
| ESLint | **flat config** `eslint.config.mjs` 신설 · `.eslintrc.json` 삭제. Next 16 이 `next lint` 를 제거했으므로 `pnpm lint` 가 `eslint` CLI 를 직접 부른다. 기존 규칙·검사 범위는 그대로 두고 **전환으로 새로 생긴 규칙은 warn** 으로 가시화만 한다 |
| next.config | `experimental.serverComponentsExternalPackages` → 최상위 **`serverExternalPackages`** 이관 · **`images.minimumCacheTTL: 60` 명시**(Next 16 기본값이 60초 → 4시간으로 바뀌어 서명 URL 회전·콘텐츠 교체 반영 체감이 달라지는 것을 상쇄) · **`agentRules: false`**(dev 서버가 `AGENTS.md`·`CLAUDE.md` 를 자동 생성/수정하지 않게) · `eslint.ignoreDuringBuilds` 키 제거(Next 16 에서 설정 검증 오류) |
| 기타 | `public/sw.js` `CACHE_NAME` v2 → **v3**(배포 스큐) · `tsconfig` `jsx: react-jsx` |

**검증 — 전환 후 로컬 실측(기준선은 `34a5897`)**

| 항목 | 결과 |
|---|---|
| `pnpm typecheck` | 0 에러 |
| `pnpm lint` | **0 error / 41 warning** — 그중 38건이 `react-hooks` v7(React Compiler 기반) 신규 규칙. 방침상 warn 유지 |
| `pnpm test` | 78 파일 / 1,371 passed / 1 skipped — **기준선과 동일** |
| `pnpm test:pdf` | 4 케이스 baseline 일치(baseline 파일 무수정) |
| `pnpm build` | **Turbopack 성공**(클린 재빌드 포함, `--webpack` 불요). 라우트 **121개의 렌더링 모드 변경 0** |
| `pnpm e2e` · `pnpm test:a11y` | 12 · 25 |
| `pnpm e2e:auth` | **5 passed** — 로컬과 운영 배포본 **양쪽** |

**운영 검증 (배포 후)** — CI 3잡 success · Vercel success · 공개 경로 7종 200 ·
CSP·`X-Frame-Options` 유지 · `x-powered-by` 없음 · `/api/health` 비인증 최소 응답 ·
cron 무인증 401 · `/_next/image` 최적화 200 · 오픈 리다이렉트 차단 ·
**Vercel 런타임 오류 0건 · 5xx 0건**(배포 후 40분 구간).

**의도적으로 제외한 것 (후속 웨이브)**

| 항목 | 이유 |
|---|---|
| ~~`middleware.ts` → `proxy.ts` 전환~~ | ✅ 2026-09-28 완료 — `proxy.ts`/`export function proxy`, Node.js 런타임(구 Edge). 빌드 deprecation 경고 해소 |
| `@supabase/ssr` 0.5.2 · `@supabase/supabase-js` 2.45.6 업그레이드 | 인증·쿠키 경로의 회귀 범위가 따로 커서 분리했다 |
| React Compiler · Cache Components | 동작·성능 변화가 커서 측정과 함께 별도 판단. codemod 가 넣은 `instant = false` 47건도 되돌렸다 |
| AVIF 재활성화 | `GHSA-2xp9-vwfh-vxw4` 자체는 16.3.5 에서 해소됐지만 인코딩 비용·품질 회귀를 따로 측정한 뒤 판단한다. `images.formats` 는 **webp 유지**(Next 16 기본값도 webp 단독) |

**남은 후속**

| 항목 | 상태 |
|---|---|
| Vercel Preview 런타임 검증 | **불가** — Preview 환경변수가 0종이라 PDF 네이티브 바이너리·토스 결제·카카오 콜백을 프리뷰에서 실증할 수 없다 |
| Lighthouse 성능 비교 | Next 16 이 빌드 출력에 **First Load JS 표를 내지 않아** 기준선(§0-5)과 같은 방식의 비교가 불가능하다. 비교하려면 측정 방법을 먼저 새로 정해야 한다 |
| `middleware` → `proxy` 전환 | 위 제외 항목 |
| `@supabase/ssr`·`supabase-js` 업그레이드 | 위 제외 항목. 잔존 `@supabase/auth-js` low 1건도 여기서 해소된다(SECURITY.md) |
| `react-hooks` v7 경고 38건 정리 | 규칙별로 수정하고 error 승격 여부를 판단 |
| Dependabot 메이저 ignore 규칙 재검토 | `.github/dependabot.yml` 의 `next`/`react`/`react-dom`/`@types/react*`/`eslint*` 메이저 ignore 는 **14/18 기준으로 쓴 것**이라 16/19 기준으로 다시 본다 |

---

### 0-11. 보안·결제 무결성·편집 무결성 일괄 (2026-09-17~21)

6렌즈 전수 감사(이슈 레지스터 기준)에서 확정된 항목을 샤드로 나눠 병렬 구현하고, 샤드마다
적대적 리뷰 + 뮤테이션 검출을 거친 뒤 통합했다.
**2026-09-21 기준 전량 `main` 에 반영됐다 — 미병합 브랜치는 없다.**
통합 브랜치 `integ/wave2` 는 `bacadc1` 위로 rebase 해 ff 병합했으므로 **rebase 이전 SHA
(`552f6e1`·`c6deee9`·`f4af049` 등)는 더 이상 존재하지 않는다.**

#### A. 1차 반영 — `bacadc1` 까지 (CI 3잡 success · Vercel prod success)

| 커밋 | 내용 |
|---|---|
| `2d77e6f` | **SEC-1 업로드 이미지 안전** — `/api/photos/complete` 가 취약한 sharp 0.33.5 로 사용자 바이트를 **포맷 검사 전에** 전부 디코드했다(GHSA-rgj7-g3m4-5g8c `<0.35.4`, GHSA-f88m-g3jw-g9cj `<0.35.0`). sharp `^0.35.4` 승격 + `lib/image/sniff.ts` 매직바이트 사전 판정(JPEG/PNG/WebP/HEIC 만 통과, AVIF 거부) + `lib/image/sharp-safe.ts` 로 불필요한 libvips 로더 차단·`limitInputPixels` 명시. 관리자 리소스 업로드에도 동일 적용 |
| `55020ab` | **SEC-3 오픈 리다이렉트 / DEBT-3 탈퇴 / SEC-13** — `startsWith("/") && !startsWith("//")` 만 보던 판정이 `/\evil.example`·`/%09/evil.example` 를 통과시켰다. `lib/auth/safe-redirect.ts` 단일 헬퍼(서버·클라 공용 순수 함수, 표 기반 175건 + 퍼징). 탈퇴는 주문 이력이 있으면 auth hard delete 가 FK 로 실패하는데 200 을 반환했고 `requireUser` 가 `deleted_at` 을 보지 않아 탈퇴 후 로그인·주문이 가능했다 → soft delete + global signOut + 단계 멱등화, 미주문 콘텐츠 파기, 돈·정체성 변경 라우트에 `requireActiveUser` |
| `f605028` | **OPS-1 메일 cron / GAP-5 에러 경계 / SEC-14 cron 인증 / SEC-19 health / SEC-4·OPS-12** — process-emails 가 `0 9 * * *` × 배치 10건 = **하루 10통 상한**이었다. `*/5` 로 복원하고 워커가 시간 예산 안에서 배치를 소진. 렌더 예외 시 흰 화면이던 것에 error boundary 6종 + 공용 `ErrorFallback`. 위조 가능한 `x-vercel-cron` 신뢰를 `lib/security/cron-auth.ts` 로 일원화(배포 환경은 Bearer `CRON_SECRET` 만, **미설정이면 fail-closed**). `/api/health` 비인증 응답은 최소 상태만. `poweredByHeader:false`, `remotePatterns` 축소, `images.formats` 에서 avif 일시 제외. Dependabot 설정 + CI 비차단 audit 요약 |
| `833c20a` | `.claude/` 워크트리 사본이 루트 vitest 에 수집돼 결과가 오염되던 것 제외(tsconfig·vitest.config) |
| `205deba` | **메일 후속** — 즉시 발송이 워커와 같은 payload·Idempotency-Key 를 쓰게 통일(중복 발송 차단), 실패 백오프 5분→30분→2시간, 함수 강제 종료로 `sending` 에 갇힌 잡 reaper. 런치 체크에 "Cron 실행 (`CRON_SECRET` 필수)" 차단 항목 추가 |
| `0f2b77d` | **QA-1/2/3/4 편집 무결성 (critical)** — 아래 별도 항목 |
| `bacadc1` | **편집 무결성 회귀 E2E** — `e2e/editor-integrity.spec.ts`. 판정을 버튼 라벨이 아니라 **PATCH 본문·서버 GET** 으로. 운영 Supabase 를 쓰므로 CI 기본 파이프라인에는 넣지 않는다 |

**QA-1 (`0f2b77d`) 원인** — fabric **6.9.1** 의 `canvas.toJSON()` 은 **인자를 무시한다**
(`index.mjs:2939`). 그래서 히스토리 스냅샷에서 `oType`·`objectId`·`photoId`·슬롯 태그가 빠졌고,
undo/redo 후 직렬화가 태그 없는 객체를 건너뛰어 **페이지·표지가 0객체로 자동저장**됐다
(화면에는 보이고 라벨은 "저장됨"). 노출 구간은 undo 가 실제로 동작하기 시작한 `9250ddf`
(2026-08-08) 이후다.

**수정** — `lib/fabric/snapshot.ts`(`toObject(FABRIC_EXTRA_PROPS)` 기반 스냅샷, 정밀도 17자리로
슬롯 왕복 오차 제거) · `serializeForSave` 불변식(chrome 이 아닌 객체에 `oType` 이 없으면 저장 중단) ·
`HistoryRecorder` 가 로드·복원 중 이벤트를 무시하고 no-op push 로 dirty 를 만들지 않게(QA-4).
QA-2/QA-3 은 저장 후 `router.refresh()` 직후 `push()` 를 하면 당시 Next 14.2.35 의 action-queue 가 refresh 를
폐기해 `staleTimes` 30초 안의 왕복이 옛 RSC 를 재생하던 문제 → 이동을 `push → refresh` 순으로 바꾸고,
서버 측 stale-write 방어로 `PATCH /api/pages/[id]`·`/api/cover` 에 **`baseVersion`(내용 해시) →
불일치 시 409 `EDIT_CONFLICT`**, `updated_at` CAS 로 원자 판정을 넣었다.

**검증** — 각 커밋 게이트 전부 통과(typecheck 0 · lint 0 · vitest · test:pdf · build · e2e 12 · a11y 25),
`bacadc1` 에서 **운영 URL `pnpm e2e:auth` 5 passed**(골든 플로우 + QA-1/4/2, 1.8m), 테스트 데이터 정리 확인.

> ⚠️ **운영 피해 조회가 필요하다.** QA-1 은 실제 사용자 문서를 0객체로 덮어썼을 수 있다.
> 읽기 전용 조회 SQL 은 런북 §11 에 있다.

#### B. 2차 반영 — `bacadc1` → `34a5897` (결제·주문·RLS·편집 잠금)

통합 브랜치를 `bacadc1` 위로 rebase 해 ff 병합했다. 아래가 **현재 main 에 있는 SHA** 다.

| 커밋 | 내용 |
|---|---|
| `31eaabf` | `requireActiveUser` 를 콘텐츠 쓰기 라우트 전반으로 확대. **`lib/orders/edit-lock.ts`** — paid·in_production·shipped·delivered 주문이 있는 프로젝트의 인쇄물 영향 쓰기를 409 `PROJECT_LOCKED` 로 거부(판정표 `Record<OrderStatus>`, 모르는 상태는 fail-closed, **소유권 검증 뒤에만** 판정해 남의 결제 여부 비노출). 탈퇴 회원 공유 링크는 404 |
| `88163d0` | **DEBT-1/DEBT-7/SEC-7/SEC-8 결제 무결성** — 확정 부수효과(포인트 차감·할인 기록·프로젝트 상태·PDF 잡·퍼널·메일)를 `lib/orders/finalize-paid.ts` 단일 멱등 함수로 모으고 confirm·웹훅이 함께 호출(웹훅 paid 전이가 부수효과를 건너뛰던 문제 해소). 포인트·할인은 **캡처 전 선점**(0033 reserve/release RPC, service_role 전용, 0033 미적용이면 기존 경로 폴백). 토스 confirm Idempotency-Key + 결제 상태 5종 분류로 CANCELED 결제를 멱등 재생으로 paid 확정하던 경로 차단. 신규 마이그레이션 `0033_payment_credit_reservation.sql` |
| `488cccb` | **DEBT-6/8/9 주문 수명주기** — 본인 pending 주문 취소(토스 orderId probe 로 결제 기록 없음을 확인한 뒤에만), `expire-pending-orders` cron(매시, 24h), `reap-pdf-jobs` cron(10분), 주문이 연결된 프로젝트 DELETE 는 자식 삭제 **전에** 409 `HAS_ORDERS` |
| `061273a` | **관리자 전액 환불** — `POST /v1/payments/{paymentKey}/cancel` 전액 취소만 연동(`lib/payments/toss-cancel.ts`), 환불 가능 판정 순수 함수(부분취소·가상계좌 차단), 토스 취소 → 조건부 `refunded` 전이 → `restoreOrderCredits` → 감사 로그 → 고객 메일 |
| `be00e1b` | **0032 클라이언트 직접 쓰기 봉쇄** — 아래 별도 항목 |
| `b47834c` | 0033 `reserve` 금액 비교를 `is distinct from` 으로(NULL 이면 금액 검사를 건너뛰고 `ok:true` 를 돌려주던 것, PGlite 로 재현) |
| `aed8404` | 0032 에 **사진 버킷 사용자 storage 쓰기 정책 제거** 추가 — 0004 의 `photo_originals_user_insert/update/delete`·`photo_thumbs_user_delete` 는 로그인 사용자가 anon 키 + JWT(x-upsert)로 본인 폴더 원본을 직접 덮어쓸 수 있게 했다. 검증된 원본을 바꿔치기하면 `lib/pdf/photos.ts` 가 **재검증 없이** PDF 로 가져간다. anon 의 photos DELETE 잔여 grant 도 회수 |
| `513ba21` | **샤드 간 정합** — 대기 주문 정책 통일(결제 실패 화면의 자동 취소 제거 → 재시도 + 명시적 취소, `orders/create` 가 기존 pending 재사용, 24h cron 이 정리), 취소↔확정 경합(결제 키가 바인딩된 pending 은 "캡처됐을 수 있는 주문"이라 사용자 취소·자동 만료 대상에서 제외, confirm 이 캡처 후 cancelled 를 발견하면 전액 취소 + 크레딧 복원 후 409 `ORDER_CANCELLED`), 크레딧 복원 누락 보강, CAS 조건 보강 |
| `34a5897` | **편집 잠금 완결 + 409 읽기 전용 전환 + 방어 보강** — 아래 별도 항목 |

**0032 (`be00e1b`+`aed8404`) 원인** — 로그인 사용자는 공개 anon 키 + 자기 JWT 로 PostgREST 를
직접 호출할 수 있다. 0002 의 `profiles_update_self` 는 `using/with check (auth.uid() = id)` 뿐이고
**컬럼 제한이 없어** 자기 `profiles.role` 을 `'admin'` 으로 바꾸거나(`is_admin()` 이 이 값을 읽는다)
`deleted_at` 을 되돌려 탈퇴 가드를 풀 수 있는 구조였다. 같은 부류의 "소유자 전체 쓰기" 정책을
public 전체에서 전수 점검해, 앱이 사용자 세션으로 쓰지 않는 표면(gifts·attendances·review_likes·
photos INSERT/UPDATE·사진 버킷 storage 쓰기)을 회수하고, reviews 는 명령별 정책 + 컬럼 grant +
`WITH CHECK` 로 라우트 검증을 DB 에서 강제했다. `profiles` 민감 컬럼은 **SECURITY INVOKER**
BEFORE UPDATE 트리거로 막는다(DEFINER 면 `current_user` 가 소유자라 절대 발동하지 않는다).

**INT-ui (`34a5897`)** — 샤드들이 남긴 UI·방어 구멍을 닫는 마지막 통합 커밋이다.

- **편집 잠금(DEBT-2) 완결**: `pages/[id]` PATCH·DELETE, `cover` PATCH 에 `requireActiveUser` +
  `assertProjectsEditable`. 판정 순서는 **소유권 → 잠금 → `baseVersion`** 으로 고정했다
  (남의 결제 여부가 409/403 차이로 새지 않게). 주문 조회 실패는 **503 fail-closed**.
  cover/editor/page/upload 서버 페이지는 진입 시 잠금을 미리 판정한다.
- **409 읽기 전용 전환**: 클라이언트가 `PROJECT_LOCKED` 를 받으면 안내 1회 후 읽기 전용으로
  바뀐다(자동저장 중단, dirty·이탈 경고 해제, 도구 숨김, FabricStage `selection`/`skipTargetFind` 가드).
  실패 토스트가 반복되지 않는다.
- **저장 불능·유실 보강**: `loadDoc` 실패를 동기 래치로 잡아 `whenIdle` 대기 저장이 먼저 나가지
  못하게 하고, `CoverEditor.handleStageReady` 가 첫 렌더 props 대신 현재 props 를 쓰며,
  blocked 상태에서 "저장하지 않고 이동" 탈출구를 준다.
- **방어 보강**: `gifts/[token]` 수령 시 `gift.sender_id = order.user_id = project.user_id`
  3중 일치 검증(불일치는 토큰 없음과 동일한 404 — 0032 이전에 생겼을 수 있는 부정 gift 대비) ·
  `photos/purge` storage 키 소유(prefix) 검증 + 행 삭제 후 참조 재조회로 선물 폴백 공유 키 보호
  (DB→Storage 순서로 교정) · reviews POST 소유·배송완료 회귀 테스트 · 탈퇴 안내 문구 정합 ·
  휴지통/복원 토스트가 서버 응답(`updated`/`restored`·`skippedLocked`)을 표시.
- 🔧 **출석 20일 월 보너스(+1,000P) 미지급 버그 수정** — 아래 별도 항목.

**출석 20일 보너스 수정 (`34a5897`)** — `attendance-reset` cron 이 중복 지급을 막으려고
`point_ledger.reason='attendance_bonus'` + `memo LIKE '%YYYY-MM%'` 로 조회했는데, 같은 달
**10일 달성 보너스**(+500P)가 같은 reason 에 `"YYYY-MM 10일 달성 보너스"` memo 로 기록된다.
20일 이상 출석한 사용자는 거의 전부 10일 보너스를 이미 받았으므로 "이미 지급됨"으로 분류돼
**월 보너스가 사실상 지급되지 않았다.** 적립 memo 와 조회 조건을 `monthly-bonus.ts` 헬퍼
하나로 묶고 조회를 **memo 정확 일치**로 바꿨다. 과거 cron 이 남긴 20일 보너스도 같은 문구라
그대로 중복으로 잡히므로 **소급 이중 지급은 없다.**

> ⚠️ **운영 안내** — 수정 배포 이후부터 20일 보너스가 정상 지급된다.
> **과거 미지급분의 소급 지급 여부는 오너 결정 사항**이다(런북 §오너 결정).

**마이그레이션 실행 검증 (로컬 PGlite = PostgreSQL 18.3)** — `0001~0031` + `0033` + `0032` 를
순차 적용·재적용하고 동작까지 확인: **295 PASS / FAIL 0**. 확인한 것에는 사용자 직접 업로드
`42501` 거부 · service_role 업로드 허용 · anon photos DELETE `42501` · 적용 순서 독립성
(`0032→0033` 과 `0033→0032` 의 최종 카탈로그 동일) · precheck/postcheck 기대값이 포함된다.

**기준선 (`34a5897`, 2026-09-21 실측)** — typecheck 0 · lint 0 ·
**vitest 78 파일 / 1,371 passed / 1 skipped** · `test:pdf` 4 케이스 OK(394ms) ·
e2e 12 · a11y 25 · build 성공. `e2e:auth` 5 는 `bacadc1`·`34a5897` 두 배포본 모두 운영 URL 실측 통과.

#### C. GitHub 저장소 설정 변경 (2026-09-17)

- Dependabot **alerts + security updates 활성화**. 당시 열려 있던 `next` 15.5.24 보안 PR 은
  **§0-12 의 16.3.5 직행 전환으로 해소**됐다. 현재 열린 PR 과 ignore 규칙 재검토는 §0-12 "남은 후속" 참조.
- `main` 브랜치 보호: CI 3잡 필수 체크, force-push·삭제 금지, 관리자 우회 허용(`enforce_admins=false`).

#### D. 이번 작업에서 새로 발견돼 **아직 미해결**인 것 (백로그 — 런북에도 등재)

| 항목 | 현재 상태 |
|---|---|
| 결제 키가 남은 오래된 pending 주문 | `513ba21` 이후 결제 키가 바인딩된 pending 은 사용자 취소·만료 cron 대상에서 제외되고 관리자 취소도 토스가 DONE 이면 409 `PAYMENT_CAPTURED_OR_IN_PROGRESS` 다. **확정 또는 환불로 수렴시킬 관리자 도구가 없다** |
| 잠긴 포토북의 TopBar 제목 입력 | 내지 목록 화면에서 편집 잠금이 걸린 프로젝트인데도 TopBar 제목 입력만 비활성화되지 않는다. **데이터 위험은 없다**(서버가 409 로 거부) — UI 일관성 문제 |
| 선물 미리보기 GET 의 쓰기 부작용 | 소유 불일치를 판정하면 `gifts.status='expired'` 로 **쓰기**를 한다. 읽기 요청이 상태를 바꾸는 구조라 **claim 경로로 한정**하는 것이 권고안 |
| `thumb_key` 고아 객체 회수 미검증 | 썸네일 키의 고아 객체를 `orphan-photos` cron 이 실제로 회수하는지 확인되지 않았다 |
| `photo-originals` SELECT 정책 잔존 | 0032 는 쓰기 정책만 회수했다. 읽기는 유지 |
| ~~`lib/pdf/photos.ts` 원본 재검증 부재~~ | ✅ 2026-09-28 해소 — PDF 조립 전 `validatePdfOriginal`(크기·매직 바이트·하드닝 sharp·픽셀 한도). 실패 시 빌드 잡이 오류로 끝나 검증 안 된 바이트가 인쇄 디코더에 닿지 않는다 |
| 출석 20일 보너스 **과거 미지급분** | 버그 자체는 `34a5897` 에서 수정됐다(소급 이중 지급 없음). **과거 미지급분의 소급 지급 여부는 오너 결정** |
| 법정 고지·고객 문의 창구 | `/terms`·`/privacy`·`/refund` 는 있으나 전자상거래법 사업자 정보 고지와 문의 채널이 없다 — **사업자 정보 입력이 선행 조건(오너)** |
| 관측성 | 에러 추적 SDK 미도입. 현재는 Vercel 로그 + `digest` 만 |
| Preview 환경변수 0종 | 프리뷰 배포는 빌드만 통과하고 런타임 동작 불가 |
| ~~Next 16 전환~~ | ✅ **2026-09-21 완료·운영 배포**(`4346c0b`, §0-12). 남은 후속(Preview 런타임 검증·Lighthouse 비교 방법·`middleware`→`proxy`·`@supabase/ssr`·react-hooks 경고)은 §0-12 |

---

## 🆕 최근 작업 (2026-09-04 ~ 09-07)

### 0-10. 표지 템플릿 WYSIWYG — 사진 슬롯 직렬화 수정 (2026-09-07)

**증상**: 표지 템플릿을 적용하면 화면에는 프레임 안에 크롭돼 보이는데, 저장본·서버 렌더·
3D 미리보기·인쇄물에서는 사진이 책등을 넘어 뒷표지까지 번지고 우측 재단선을 넘었다.

**원인**: `PhotoObject` 의 박스는 **슬롯**(칸)이고 렌더러는 그 칸으로 clip 한 뒤 채운다.
그런데 Fabric 의 cover 사진은 *칸보다 큰 이미지*를 칸으로 clip 해 그리므로
**fabric bounding box ≠ 슬롯**이다. `serializeOne` 이 그 차이를 모르고
`width * scaleX`(= 이미지 박스)를 저장하면서 슬롯이 이미지 크기로 부풀었다.
실측(프레임 템플릿, 앞표지 151mm): 슬롯 131×168mm → 저장 224×168mm, leftMm 161.27 → 114.77.
4:3 사진을 131×168 슬롯에 cover 하면 높이가 구속조건이 되어 정확히 224×168 이 나온다.

**수정** (`lib/fabric/photo-slot.ts` 신설 — 슬롯 단일 소스)
- 슬롯을 `slotWidthMm/slotHeightMm/slotScaleX/slotScaleY` 태그로 보관하고
  (FABRIC_EXTRA_PROPS 에 등록 → history 라운드트립 보존),
  직렬화는 bounding box 가 아니라 이 슬롯을 기록한다. 태그 없는 legacy 객체는 기존 경로로 폴백.
- clip 을 absolutePositioned(페이지 좌표 고정) → **객체 로컬 좌표계**로 바꿨다. 그 결과
  ① 이동·확대·회전에 자동으로 따라붙어 동기화 핸들러가 아예 필요 없고,
  ② 회전 시 슬롯이 사진과 함께 도는 PDF 렌더러와 화면이 일치한다
     (이전에는 회전하면 화면과 인쇄가 달랐고, 사진을 옮기면 이미지만 크롭 창 아래로 미끄러졌다).
- 곁가지 2건도 같은 경로라 함께 고쳤다: 사진 교체 시 새 원본 크기로 슬롯 재적용
  (안 하면 교체한 사진만 슬롯을 벗어남), SelectionPanel 의 꽉채우기/맞춰넣기 토글이
  태그만 바꾸고 화면에 반영되지 않던 문제.

**검증**
- 실브라우저: 프레임 템플릿 적용 → 저장 photo `leftMm 161.18 / widthMm 131.00 / heightMm 168.00`
  (앞표지 구간 [151.18, 302.18] 안, 우측 292.18 < 302.18). 템플릿 의도와 정확히 일치.
- 적용 직후 캔버스 vs 새로고침 후 캔버스 픽셀 차이 0.78%(토스트·저장버튼 상태뿐, 사진 위치 동일).
- 서버 렌더(`POST /api/cover/preview`) PNG 도 동일 배치 — 3D 미리보기·인쇄 경로 확인.
- 회귀 가드: `lib/fabric/photo-slot.test.ts`(4건) + `serialize.test.ts` 슬롯 2건 추가.
- typecheck·lint·unit(181)·pdf 회귀(4)·a11y(25)·e2e smoke(12)·golden-flow(2) 전부 green.

---


### 0-9. 브라우저 실측 QA → 확정 5건 수정 (2026-09-04~07)

6개 렌즈(가입·업로드·내지·표지·주문·마이페이지)로 실브라우저 QA 를 돌려 나온 발견 중,
원인까지 코드로 확정한 5건을 고쳤다. 결제·제작을 막는 blocker 는 없었다.

**🔐 계정 탈취 경로 (두 결함의 결합)**
- **일반 사용자에게 로그아웃 UI 가 없었다.** `/api/auth/sign-out` 의 유일한 호출자가
  관리자 사이드바뿐이었다(`app/admin/AdminSidebar.tsx:81`). 헤더 계정 드롭다운·모바일
  드로어·`/mypage/account` 로그아웃 카드 3곳을 추가(`components/auth/SignOutButton.tsx`).
  라우트에는 same-origin 가드도 넣었다(외부 폼 POST 로 강제 로그아웃 방지).
- **`/reset-password` 가 "로그인 세션만 있으면" 열렸다.** 폼이 `data.session` 존재만 보고
  통과시켜, 공용 기기에 남은 세션으로 **현재 비밀번호 확인 없이** 변경이 가능했다(실측 재현).
  이제 서버 컴포넌트가 재설정 마커 쿠키(`/api/auth/callback` 이 httpOnly 로 굽고,
  `getUser()` 로 검증한 세션 사용자 id 와 일치해야 함)를 게이트로 쓴다
  (`lib/auth/recovery.ts`, `app/(auth)/reset-password/page.tsx`).
  실측: 로그인 상태로 `/reset-password` 직접 접근 → 폼 미노출, 안내 카드.

**🖼 모든 다이얼로그가 화면 중앙을 벗어나 있었다 (조작 불가 수준)**
- `dialog.tsx` 의 `-translate-x-1/2 -translate-y-1/2` 를 `animate-fade-in` 이 덮어썼다.
  `tailwind.config.ts` 의 fade-in 은 fill-mode `both` 이고 마지막 키프레임이
  `transform: translateY(0)` 이라, 애니메이션 종료 후 유틸리티 정렬이 **영구히** 사라진다.
  모바일 "영구 삭제" 버튼이 화면 밖, 1280×800 탈퇴 다이얼로그의 "취소/탈퇴하기" 가
  뷰포트 아래로 잘렸다.
- 중앙 정렬을 키프레임에 품은 `dialog-in`/`dialog-out` 과 transform 을 안 건드리는
  `fade-plain-in/out` 을 새로 만들고, 해당 패턴을 쓰던 **7개 컴포넌트 전부** 교체.
- 회귀 가드: `components/ui/dialog-centering.test.ts` — 중앙 정렬 유틸과 transform 을
  덮는 공용 애니메이션의 동시 사용을 소스 수준에서 금지한다. 이 테스트가 내가 눈으로
  놓친 2건(`DeleteAccountCard`, `CopyToProjectDialog`)을 실제로 잡아냈다.
- 실측: 탈퇴 다이얼로그 중심오차 1280×800 (0,0) / 390×844 (0,0), 양쪽 모두 뷰포트 내.

**🔄 저장 후 옛 화면이 재생되던 문제 (표지 게이트·편집 유실 체감)**
- `next.config.mjs` 의 `staleTimes.dynamic=30` 하에서 `CoverEditor`/`PageEditor` 가
  `router.push` 만 하고 `router.refresh()` 를 하지 않아, 저장 직후 30초 동안 저장 이전
  RSC 페이로드가 그대로 재생됐다. 두 곳 모두 refresh 를 선행하도록 수정.

**📤 업로드 중 삭제 시 사진 부활 · 스토리지 고아**
- 큐의 `remove/removeMany/cancelAll` 이 배열만 필터링해서, 진행 중 PUT 이 계속 돌고
  `pendingComplete` 에 남아 **삭제한 사진이 서버에 되살아났다**. 반대로 이미 올라간
  객체는 참조 행 없이 남아 고아가 됐다.
- `UploadQueue.abortItems()` 신설 — abort + pendingComplete 제거 + `/api/photos/abandon`
  으로 storage 회수. `pagehide` 에서 sendBeacon 으로 complete 를 밀어넣어 이탈 시
  고아 대신 정상 확정되게 했고, complete 발사 직전 재확인도 추가.
- 최후 방어선으로 `/api/cron/orphan-photos` (매일 20:00 UTC) 추가 — 24시간 지난 객체 중
  `photos` 행이 없는 것만 삭제. `?dryRun=1` 로 규모를 먼저 확인할 수 있다.
  ⚠️ 이 라우트는 `fetchCache = "force-no-store"` 가 **필수**다. 없으면 Next 가 storage list /
  photos 조회를 캐시해 낡은 스냅샷으로 삭제를 판단한다(실측: 삭제 직후에도 4ms 만에
  "고아 3건" 재보고 — standalone 동일 로직은 630ms·0건).
- 실측: 3장 업로드 중 1장 삭제 → abandon 200 1건, photos 2행, storage 2객체(부활 0·고아 0).

**🧹 미들웨어 로그 오염**
- `middleware.ts` 가 모든 일반 라우트에서 `session.user` 를 읽어 auth-js 의
  "getSession … could be insecure" 경고를 요청마다 찍었다. 실제 용도는 `?ref=` 쿠키
  판정 하나뿐이라 그때만 읽도록 바꿨다(`getSession()` 호출 자체는 토큰 갱신 때문에 유지).
- A/B 실측(dev, 인증 요청 8회): 수정 전 8건 → 수정 후 0건.
  ⚠️ `next start` 에서는 이 경고가 표면화되지 않으므로 **운영 로그에는 영향 없음**.
  QA 세션에서 관측한 5112줄 중 5101줄은 dev 서버 로그였다.

**검증**: typecheck·lint·unit(18파일 175건)·a11y(25)·e2e smoke(12)·golden-flow(2) 전부 green.
`tsconfig.json`/`vitest.config.ts` 에 `tmp` 제외 추가(스크래치 파일이 로컬 typecheck 를 깨던 문제).

**운영 조치 (2026-09-07 실행)**
- 운영 스토리지 고아 **3건 삭제 완료** — 승인 후 `/api/cron/orphan-photos` 실행.
  삭제 전 58객체/고아 3 → 삭제 후 55객체/고아 0 (standalone 직접 스캔으로 교차 확인).

**미결**
- QA 발견 중 적대 검증까지 끝난 것은 7건, **15건은 미검증**. `editor` 렌즈(내지 자동편집)는
  산출물 57개가 `tmp/qa/editor/` 에 있으나 정리된 발견 목록 복구에 실패했다.
- ~~표지 템플릿 WYSIWYG 불일치~~ → §0-10 에서 수정 완료(2026-09-07).

---

## 🆕 최근 작업 (2026-08-09 ~ 08-11)

### 0-8. 오픈 전 런치 감사 — 확정 블로커 8건 처리 + 보안 마이그레이션 0031 (2026-08-09~11)

6개 렌즈(결제·운영·인증/RLS·실패 UX·인프라·데이터 정합성)로 병렬 감사한 뒤 각 발견을
"반증하라"는 지시로 적대 검증했다. **22건 발견 → 8건 생존**. 생존분은 전부 처리했다.

**🔐 보안 2건 — 실측으로 뚫리는 것을 확인** (마이그레이션 `0031`, `8166be4`)
**→ 2026-08-11 운영 DB 적용·검증 완료**
- **포인트 RPC 가 anon 에게 열려 있었다.** SECURITY DEFINER 함수 대부분이
  `grant execute … to service_role` 만 하고 선행 `revoke` 를 빠뜨려, Postgres 기본값인
  PUBLIC EXECUTE 가 살아 있었다. **실증**: 공개 anon 키로
  `POST /rest/v1/rpc/deduct_user_points_v2` → 권한 거부가 아니라 `-1` 반환(= 실제 실행됨).
  같은 패턴의 `add_user_points_v2` 로 **포인트 무한 발급**이 가능했고, 1P=1원이라 곧 금전 손실.
  `pg_proc` 에서 시그니처를 읽어 일괄 revoke-then-grant(오타·누락 없음, 재실행 안전).
  제외 2개: `is_admin()`(RLS 정책 22곳에서 호출 — 잠그면 관리자 정책이 깨진다),
  `lookup_referral_code()`(의도적 anon 공개).
- **토큰 테이블이 전체 공개 SELECT 였다.** `share_tokens`(anon 포함)·`gifts` 에
  `using (true)` 정책 → 전체 토큰 덤프 가능. 선물은 토큰 소지자가 수령하므로
  **결제 완료된 포토북을 제3자가 가로챌** 수 있는 구조였다. 실측 시점 두 테이블 0행이라
  유출은 없었다(대조군: `projects` 37행인데 anon 조회는 빈 배열 → RLS 정상 동작).

  **적용 후 실측(2026-08-11)**: anon → `add/deduct_user_points_v2` = `42501 permission denied` ·
  그 외 SECURITY DEFINER 5종 = `PGRST202`(노출 자체 소멸) · `is_admin()` = `false`(정상) ·
  `lookup_referral_code()` = `null`(공개 유지) · service_role → `-1`(앱 경로 정상) ·
  골든 플로우 E2E 2 passed(운영 DB 상대 전 구간 정상).

**결제·운영 결함 5건** (`3f06ceb`)
- **CSP 가 우편번호 검색을 차단**하고 있었다. 다음/카카오 SDK 는 `postcode.map.kakao.com`
  으로 iframe 을 여는데 `frame-src` 에 없었다 → 모바일은 빈 바텀시트, 데스크톱 팝업도 차단.
  배송지는 결제 직전 필수 단계다.
- **미들웨어가 토스 결제 실패의 `?code=` 를 OAuth 코드로 오인.** failUrl 이
  `?code=PAY_PROCESS_CANCELED` 를 달고 오는데 이를 auth 콜백으로 넘겨, **로그인한 사용자가
  결제 실패 안내 대신 로그인 에러 화면**에 떨어졌다. 결제 결과 경로를 예외로 뒀다.
- **할인 코드 1인 1회 제한이 캡처 후에야 걸렸다.** `discount_uses` INSERT 가 결제 캡처
  뒤라, 같은 코드로 pending 주문을 여러 개 만들면 전부 할인된 채 캡처되고 두 번째부터
  23505 를 조용히 무시했다 → 할인 N회, 기록 1건. 포인트와 같이 캡처 전 재확인으로 이동.
- **부분 환불이 전액 환불로 기록**됐다. `PARTIAL_CANCELED` → `refunded` 매핑 탓에 일부만
  취소해도 주문이 종착 상태로 굳고 포인트·할인코드가 전액 복원됐다(`totalAmount` 는
  부분취소 후에도 원금이라 금액 검증도 통과). 매핑 제거 — 운영자 수동 판단으로.
- **관리자 주문 검색이 UUID 로 항상 0건.** uuid 컬럼에 `ilike` → 42883 으로 쿼리가 죽고
  클라가 500 을 삼켜 "주문이 없습니다"로 보였다(운영자 오진). prefix 를 범위 비교로 교체.

**메일 큐 유실 방지** (`e41cfd3`)
- `RESEND_API_KEY` 가 없으면 워커가 잡을 `cancelled` 로 종결시켜, 키를 나중에 등록해도
  그동안의 주문 확인·배송 알림이 **영구 유실**됐다. 게다가 잡을 claim 하며 attempt 를 올려
  cron 이 도는 것만으로 `max_attempts` 가 소진됐다. 이제 진입 시점에 키를 확인해 큐를
  **건드리지 않고** `{ deferred: true, queued: N }` 반환 → 키 등록 순간 밀린 것까지 자동 발송.
  회귀 테스트 3건으로 계약 고정.

**favicon 404 + a11y 안정화** (`815aeea`)
- metadata 가 없는 `/favicon.ico` 를 가리켜 운영에서 404 였다 → App Router 파일 규약으로 이전
  (다른 세션의 `3c5b3e9` 와 중복 작업이었으나 결과는 동일하게 수렴).
- 드로어 a11y 테스트에만 `settle()` 이 빠져 대비 위반이 실행마다 오갔다 → 적용, 25 passed ×3회.

**오너 결정으로 남긴 것**: 선물 수령 시 수신자 이메일 대조 여부(링크 전달 수령 UX ↔ 유출 시
제3자 수령). 토큰 덤프 경로는 0031 로 막혔다. 상세는 런북 "오너 결정이 필요한 항목".

### 0-7. 서비스 런치 마감 — 폰트 시딩 · 카카오 게이트 · 런치 체크판 · 런북 일원화 (2026-08-09)

- **인쇄용 한글 폰트 운영 시딩**: `resources` 가 완전히 비어 있어(감사로 발견) PDF 한글이
  폴백으로 렌더될 상태였다. Pretendard(variable woff2, OFL)를 admin 업로드 API 와 동일한
  3단계 절차로 시딩하고, 실코드 경로(`registerProjectFonts`)로 다운로드→등록→한글 렌더 검증.
  `lib/pdf/fonts.ts` 의 SYSTEM_FALLBACKS 에서 "Pretendard" 제거(Vercel Linux 에 없는 폰트를
  폴백으로 가정해 resources 조회를 건너뛰던 문제).
- **카카오 버튼 게이트**: 운영 Supabase 프로바이더가 비활성(authorize 400 실측)인데 로그인
  페이지 주 버튼으로 노출 중이었다. `NEXT_PUBLIC_KAKAO_ENABLED=1` 게이트로 숨김 —
  콘솔 설정 완료 후 env 만 켜면 노출.
- **관리자 런치 체크판**: `/admin` 대시보드에 "서비스 런치 체크" 카드 신설
  (`lib/admin/launch-status.ts` + `LaunchChecklist`) — 결제/인쇄/폰트/책사이즈(필수)와
  메일/rate limit/카카오(선택)의 on/off 를 실시간 표시, 조치는 런북 섹션 번호로 안내.
- **런북 일원화**: 흩어져 있던 운영 액션·백로그를 [docs/LAUNCH-RUNBOOK.md](docs/LAUNCH-RUNBOOK.md)
  로 통합. 이후 세션은 "다음 추천" 목록을 만들지 말고 런북만 갱신할 것.
- 운영 DB 읽기 전용 감사(프로필 3·프로젝트 37·주문 0·리소스 0→1) + 전체 로컬 스위트 green.

### 0-6. 🚨 에디터 ref 회귀 수정 — 저장·캔버스 조작이 3개월간 전면 불가였다 (2026-08-07)

**증상**: 표지/내지 에디터에서 "저장", "글 추가", "사진 추가", undo/redo 등 캔버스를 건드리는
모든 조작이 **아무 일도 하지 않았다**. 네트워크 요청도 캔버스 변화도 없다.

**원인**: `CoverEditor` 와 `PageEditor` 가 `FabricStage` 를 `dynamic(() => import(...))` 로
직접 감쌌는데, **next/dynamic 이 만드는 Loadable 래퍼는 함수 컴포넌트라 ref 를 전달하지
않는다**(React 가 "Function components cannot be given refs" 로 경고하고 ref 를 버린다).
그래서 `stageRef.current` 가 계속 null 이었고, `serializeLive()` 가 null 을 반환해
`save()` 가 fetch 도 없이 조기 반환했다. `handleStageReady` 의 `loadDoc` 도 같은 이유로 no-op.

**언제부터**: `46e8d4e`(2026-05-07, "perf: Bebas Neue self-hosting + fabric.js lazy chunk 분리")
에서 정적 import 를 dynamic 으로 바꾸며 끊겼다. main 에 포함돼 **약 3개월간 운영 배포 상태**.
성능 최적화가 기능을 조용히 죽인 전형적인 회귀다.

**영향**: 표지 저장이 안 되면 `cover_json` 이 없어 주문 페이지 게이트
(`order/[projectId]/page.tsx:70-103`)가 열리지 않는다 — **주문 진행 자체가 막힌다.**
서버 API 기반인 "자동 편집"(`/api/layout/generate`)은 정상이라 내지 페이지는 생성됐다.

**수정**: `components/editor/FabricStageLazy.tsx` 신설 — forwardRef 래퍼가 ref 를 받아
`forwardedRef` **prop 으로** 우회 전달하고, `FabricStage` 가 그것을 `useImperativeHandle` 에
연결한다(핸들은 `useMemo` 로 한 번 만들어 두 경로에 공유). lazy 청크 분리는 유지된다.
두 에디터는 이 래퍼를 import 한다.

**실증**: 골든 플로우 E2E 로 확인 — 수정 전에는 120초 동안 저장을 반복 클릭해도 PATCH 가
한 번도 안 나갔고(dev·프로덕션 빌드 모두), `addText` 클릭 후 캔버스도 그대로였다.
수정 후 **첫 클릭에 PATCH 성공, 업로드→편집→표지→주문 전 구간 통과(2 passed, 22초)**.

> 교훈: 이 회귀는 유닛 테스트·타입체크·빌드·공개 라우트 E2E 를 **전부 통과**한 채 배포됐다.
> 로그인 이후 화면을 실제로 조작하는 E2E 가 없었기 때문이다. 아래 ⑤ 픽스처가 그 공백을 메운다.

### 0-5. 퍼널 계측 완결 · 운영 env 실측 · 렌더링 재평가 · 인증 E2E 픽스처 (2026-08-07)

**① PR #2 머지 — 이메일 가입 퍼널 누락 수정** (`735fb2a`)
- 버그 재확인: `signup_completed` 가 `app/api/auth/callback/route.ts:87` 에만 있어
  이메일+비밀번호 가입자는 퍼널 1단계에서 통째로 빠져 있었다(그 경로는 callback 을 타지 않음).
- CI 신설 이전 브랜치라 GitHub Actions 결과가 없던 문제 → main rebase 후 재실행,
  **verify 1m44s / e2e 1m14s / a11y 2m24s 전건 green** 확인 후 rebase 머지. Vercel prod success.
- ⚠️ 머지 이전 `funnel_events` 데이터는 여전히 이메일 가입자가 빠져 있다 —
  전환율 분모가 과소하니 그대로 읽지 말 것.

**② `book_completed` 서버측 dedupe** — 마이그레이션 `0030` (운영 적용 대기)
- `POST /api/cover` 는 표지 저장마다 이벤트를 기록해, 표지를 10번 손보면 10건이 쌓여
  "책 완성" 분자가 부풀었다.
- `signup_completed` 와 같은 관례로 **DB 부분 유니크 인덱스**(`(project_id, event)`)로 멱등화.
  앱은 그대로 INSERT 하고 23505 를 헬퍼가 정상 무시한다. 키를 project 단위로 잡은 이유는
  한 사용자가 책 두 권을 만들면 2건이 기록돼야 하기 때문.
- 인덱스 생성 전에 기존 중복을 **가장 이른 1건만 남기고** 정리하는 DELETE 를 포함했다.

**③ 미설정 env 3종 실측 — 웹훅은 env 문제가 아니었다** → [docs/OPS-ENV-STATUS.md](docs/OPS-ENV-STATUS.md)
- **핵심 발견**: 토스페이먼츠는 개발자 지정 커스텀 헤더를 웹훅에 실어 보낼 수 없다.
  요청 헤더는 `tosspayments-webhook-*` 4종 고정이고 서명 헤더는 **지급대행 이벤트 전용**이다.
  우리 코드는 `x-webhook-secret` 을 요구하므로 → 미설정이면 500, **설정하면 401**.
  **어느 쪽이든 웹훅이 통과하지 못한다. `TOSS_WEBHOOK_SECRET` 등록은 조치가 아니다.**
- 실제 손실은 결제 승인이 아니라(그건 confirm 이 처리) "앱을 거치지 않은 상태 변화"의 자동 반영 —
  토스 콘솔 직접 취소/환불이 `refunded` 로 안 넘어오고 포인트·할인 복원이 안 돈다.
  대체 경로는 있다: 관리자 콘솔 수동 전이가 같은 `restoreOrderCredits` 를 호출한다.
- 조치 A/B/C 안과 Upstash·Resend 절차는 위 문서에 정리. **오너 결정 대기.**

**④ 렌더링 경로 최적화 재평가 — 결론: 착수 가치 있음, 레버는 폰트 하나뿐**
- prod(`735fb2a`) **5회 측정** 중앙값: Performance **83** · FCP **977ms**(편차 972~984, 매우 안정)
  · LCP **4,814ms** · TBT **0** · CLS **0** · SI 1,732ms(편차 972~4,318 — 신뢰 불가).
- **지난 세션의 "elementRenderDelay 가 지배적" 진단은 상황에 따라 다르다**: LCP breakdown 실측 합은
  run 별로 312ms / 937ms / 2,327ms 인데 보고된 LCP 는 4.5~5.2s 다. 이 격차는 Lighthouse 가
  **Lantern 시뮬레이션**(mobile, 1,474Kbps, RTT 150ms, CPU 4×)으로 재계산하기 때문이다.
- 진짜 원인은 대역폭이다: 총 전송 **938KB** ÷ 184KB/s ≈ **5.1초** — 보고 LCP 와 일치한다.
  그중 **폰트 core 533KB 가 57%**, 2위는 54KB 짜리 스크립트다.
- 다른 레버는 이미 소진: TBT 0 이라 JS·하이드레이션 여지 없음. LCP 요소인 hero `<img>` 는
  `fetchpriority=high` · eager · discoverable 진단을 **전부 통과**(51KB).
- **정량 실험**: 홈이 실제로 쓰는 고유 한글은 **245자**(RSC 페이로드 포함, 가시 텍스트 213자).
  그만 담은 서브셋은 104KB — 현재 core 533KB 대비 429KB 절감.
- **구현 완료 — 3단 분할**(`scripts/build-font-subsets.py` 재작성):
  - `ui` **199KB**(preload) = 라틴·기호 실사용분 + **앱 소스에 리터럴로 등장하는 한글 760자**.
    홈 245자가 아니라 소스 전체를 스캔한 이유: UI 문자열은 코드에 박혀 있어 정적으로 전부
    모을 수 있고, 그러면 앱의 **모든 고정 문구**가 첫 폰트로 커버된다. 사용자 생성 텍스트
    (제목·후기·주소)에서만 다음 단계를 받는다.
  - `kr` 301KB(preload 없음) = KS X 1001 중 ui 에 없는 1,591자
  - `ext` 1,315KB(preload 없음) = 나머지 완성형 8,821자
  - 부수 최적화: 블록별 실사용을 세어(전체 1,864자 중 124자만 사용) **라틴 확장·문자유사·
    도형·가나·전각 블록을 제거**해 267→199KB. 수학·기타기호는 실제 쓰는 10자만 개별 지정.
    통화(₩ 예비)와 한글 자모(사용자 입력 "ㅋㅋ")는 소스에 없어도 남겼다.
  - **크리티컬 경로 폰트 533KB → 199KB (-334KB)**. tailwind 폴백 체인은 ui → kr → ext 3단.
- **운영 실측 (배포 후 5회, 중앙값)** — 같은 방법(워밍업 1회 후 5회)으로 전/후 비교:

  | 지표 | 전(`735fb2a`) | 후(`3529f0d`) | |
  |---|---|---|---|
  | 총 전송 | 938KB | **605KB** | −333KB (−35%) |
  | 폰트 전송 | 533KB | **208KB** | (Bebas 8.6KB 포함) |
  | LCP | 4,814ms | **3,619ms** | −25% |
  | Performance | 83 | **88** | +5 |
  | FCP | 977ms | 974ms | 변화 없음 |
  | TBT | 0 | 0~23 | 낮게 유지 |
  | CLS | 0 | 0 | 유지 |

  전송 감소분(−333KB)이 폰트 절감분과 정확히 일치한다 — 예측대로 대역폭이 LCP 를 정했다.
  다만 예상치(LCP ~2.9s, 점수 90+)에는 못 미쳤다. 남은 605KB(이미지·JS)가 여전히 크다.
- 부수 발견 — **a11y 테스트가 flaky 했다**: 폰트가 3개로 늘자 스왑이 밀리면서 진입
  애니메이션도 함께 밀려, 고정 대기 600ms 뒤 측정하던 axe 가 `animate-fade-up` 의
  opacity 전환 중 텍스트를 재 대비 위반으로 보고했다(실행마다 실패 1~4건으로 요동).
  시간이 아닌 **상태**를 기다리도록 `settle()` 신설(`document.fonts.ready` +
  모든 `animate-*` 의 opacity===1) → **25 passed × 3회 연속 안정**.
  참고: coral(#FF6B5E)+night(#141414) 실제 대비는 6.59:1 로 애초에 기준을 넘는다 —
  색 문제가 아니라 측정 시점 문제였다.

**⑤ 인증 사용자 E2E 골든 플로우 — 픽스처·spec 구현 (실행 검증은 승인 대기)**
- 새 파일: `e2e/fixtures/test-user.ts`(service_role 계정 준비 + 데이터 정리),
  `e2e/fixtures/paths.ts`, `e2e/auth.setup.ts`(storageState), `e2e/golden-flow.spec.ts`,
  `e2e/fixtures/photos/sample-{1,2,3}.jpg`. `playwright.config.ts` 에 `setup` +
  `authenticated-desktop` 프로젝트 추가, `pnpm e2e:auth` 스크립트 신설.
- 설계 결정과 근거:
  - 세션 쿠키 위조는 불가능하다(`requireUser()` 가 `auth.getUser()` 로 GoTrue 왕복 검증)
    → **실제 로그인 폼을 통과**한 뒤 storageState 를 저장한다.
  - 비밀번호는 실행할 때마다 새로 만들어 프로세스 메모리에만 두고, 디스크에는
    세션 쿠키만 남긴다(`e2e/.auth/` 는 gitignore).
  - **결제창은 열지 않는다.** "결제하기" 버튼이 enabled 가 되는 것까지가 마지막 단언 —
    그 버튼을 누르면 `orders` 행이 생기고 곧바로 Toss 로 전체 리다이렉트된다.
  - 운영 Supabase 를 그대로 쓰므로 `afterAll` 에서 프로젝트·사진·스토리지를 지운다.
    `orders.project_id` 에 CASCADE 가 없어 주문 → 프로젝트 순서를 지켜야 한다.
  - 모바일 뷰포트 제외: `Dropzone` 의 `<input type="file">` 이 ≤768px 에서 DOM 에서 빠지고
    바텀시트 안으로 들어간다.
- 실측으로 잡은 함정 두 가지(주석에 근거 고정):
  - **숨은 input 에 `setInputFiles` 주입은 쓰면 안 된다.** 파일은 들어가는데(`input.files=3`)
    React `onChange` 가 실행되지 않아(`e.target.value=""` 리셋조차 안 됨) 큐가 빈 채 남는다.
    드롭존 클릭 → `filechooser` 경로로 바꾸면 "핸들러가 붙었는가"와 파일 선택이 함께 해결된다.
  - **표지 저장 완료는 버튼 라벨이 아니라 PATCH 응답으로 판정한다.** `save()` 가
    `setCurrentDoc` 으로 캔버스를 갱신하면 `onModified` 가 다시 발화해 dirty 가 되살아난다.
- 검증 상태: typecheck 0 · lint 0 · vitest 169p/1s · pdf 4케이스 OK · `pnpm e2e` 12 passed ·
  `pnpm test:a11y` 25 passed ×3회 · build 성공 · **골든 플로우 2 passed(22초)** ·
  cleanup 실동작 확인(프로젝트 1건 + 스토리지 6개 삭제) · CI green · Vercel prod success.
  ⚠️ 운영 Supabase 를 쓰므로 이 테스트는 CI 기본 파이프라인에 넣지 않았다
  (`pnpm e2e:auth` 수동 실행. service_role 키가 없으면 자동 skip).

## 이전 작업 (2026-06-13 ~ 2026-08-05)

### 0-4. Lighthouse SI/TTI 개선 — 폰트 분할 + 홈 번들 축소 (2026-08-05)
- **실측으로 병목을 재정의**: 기존 기록은 원인을 "클라이언트 JS 사이즈(fabric chunk 등)"로
  적어 뒀으나 실측 결과 TBT 는 이미 낮았고(7~80ms), 전송량 1위가
  `PretendardVariable.woff2` **2,011KB(전체의 82%)** 였다. 병목은 JS 가 아니라 폰트였다.
- **폰트 2분할**(`scripts/build-font-subsets.py`): core(라틴·기호·가나 + KS X 1001 한글 2,350자,
  **533KB**, preload) / ext(나머지 완성형 8,822자, 1,317KB, preload 안 함).
  `next/font` 를 두 번 선언하고 tailwind `fontFamily.sans` 에 core → ext 순으로 나열 —
  브라우저가 core 에 없는 글리프를 만날 때만 ext 를 받는다(unicode-range 불필요,
  next/font 의 size-adjust fallback 유지 → CLS 0).
  KS X 1001 판정은 `iso2022_kr` 인코딩 가능 여부(euc_kr·johab 은 CP949 확장까지 통과시켜 못 씀).
  실기 검증: 초기엔 core 만 로드, 희귀 음절(쀍뷁쭭꾧) 삽입 시 ext 자동 로드 확인.
- **홈 번들 축소**: `StepsSection` 이 레포에서 framer-motion 의 **유일한 사용처**였다.
  진입 애니메이션을 CSS(`animate-fade-up`/`line-grow`/`badge-pop`)로 옮겨 RSC 서버 컴포넌트화하고
  `dynamic(ssr:false)` 제거, framer-motion 의존성 삭제.
  → 홈 First Load JS **150kB → 102kB**, 라우트 청크 41.5kB → 190B.
- **부수 발견(실제 결함)**: `ssr:false` 때문에 axe 가 StepsSection 을 검사하지 못하고 있었다.
  SSR 로 바꾸자 CTA 의 `bg-coral text-white`(대비 2.79:1, GL-5 와 동일 유형)가 드러나
  `variant="coral"`(text-night)로 교정. a11y 25/25 통과 회복.
- **운영 실측 (각 3회 중앙값)** — 같은 조건에서 원본 코드와 직접 비교:

  | 지표 | 원본 | 변경본 |
  |---|---|---|
  | Performance | 73 | **81** |
  | LCP | 12,840ms | **5,186ms** |
  | TTI | 12,878ms | **5,223ms** |
  | Speed Index | 4,140ms | **2,209ms** |
  | FCP | 984ms | 959ms |
  | CLS | 0 | 0 |

- ⚠️ **측정 방법론 교훈**: 처음에 운영 baseline 을 **1회만** 재고 그 값(LCP 1,754ms)을 기준 삼아
  "LCP 회귀"로 오판해 한 차례 롤백했다. 롤백본을 3회 재보니 LCP 12,840ms —
  1회 값이 이상치였다. **Lighthouse 는 반드시 3회 이상 중앙값으로 비교할 것.**
  (이 과정에서 시도한 `core preload:false` 는 FCP 959→3,619ms 로 악화해 채택하지 않았다.)
- 검증: typecheck 0 · lint 0 · vitest 169p/1s · pdf 회귀 4케이스 · e2e 12p · a11y 25p ·
  build 성공 · 모바일 실화면(폰트·StepsSection) 확인 · CI green.
- **이미지 최적화 후속**(2026-08-05, `d1c17ea`) — 결론: **이미지는 이미 최적화 상태였고
  추가 성능 이득은 측정 한계 안에서 입증되지 않았다.**
  - 실측: 홈 이미지 총 150~161KB(8장), Lighthouse 이미지 진단 전부 통과(절감 0KB),
    `deviceSizes`/AVIF·WebP·lazy 모두 이미 적용돼 있었다.
  - 실제로 고친 것: 이미지 참조 16곳이 사진 6장을 `?w=400/600/900/1200/1920` 로 제각각
    참조 → next/image 는 원본 URL 단위로 캐시하므로 사진마다 변형 세트가 여러 벌 생겨
    캐시가 파편화됐다. 사진당 원본 하나로 통일(고유 원본 **16 → 6**).
  - 효과 판정(6회 vs 3회 중앙값): LCP -4% · TTI -5% · FCP -1% — 전부 **범위가 겹쳐**
    노이즈와 구분 불가. SI 는 중앙값이 4,150→1,577ms 로 낮지만 분포가
    [964~4232] vs [2210~4224] 로 크게 겹쳐 **개선으로 주장하지 않는다.**
  - 유지 근거: 성능 수치와 무관하게 캐시 키 정리는 구조적으로 옳고 부작용이 없다.
  - **남은 병목은 이미지가 아니다**: LCP 분해에서 `elementRenderDelay` 가 지배적이고
    실행마다 55~2,044ms 로 요동친다. 메인스레드 1.1s(Other 387ms / Style·Layout 281ms /
    Script 260ms). 다음 레버는 렌더링 경로이며, 지금의 Performance 81 에서 더 올리려면
    비용 대비 효과를 재평가해야 한다.

## 이전 작업 (2026-06-13 ~ 2026-08-03)

### 0-3. 품질 백로그 착수 — CI 신설 + PDF 회귀 + WCAG AA (2026-08-03) — **CI 전건 green**
- **CI 파이프라인 신설**(`.github/workflows/ci.yml`) — 그동안 CI 가 아예 없어 "push → Vercel 실패"
  로만 회귀를 알 수 있었다. 3 잡: `verify`(typecheck·lint·test·pdf 회귀·build) / `e2e` / `a11y`.
  운영 시크릿은 넣지 않고 형식만 유효한 더미 env 로 빌드한다(모든 env 접근이 lazy 임을 로컬 실증).
- **PDF 회귀 테스트**(`scripts/pdf-regression.ts`, `pnpm test:pdf`) — CLAUDE.md 명시 부채 해소.
  기존 `verify:pdf` 는 매직 헤더·크기만 봤다. 2계층 검증: ① 구조(페이지 수·페이지 크기 pt)는
  플랫폼 무관 엄격 비교 ② 첫 페이지 SHA-256 은 `${platform}-${arch}` 키별 비교.
  PDF 바이트 전체는 `setCreationDate(new Date())` 탓에 해시 대상이 될 수 없어 렌더 결과를 해싱한다.
  **회귀 감지 실증**: baseline 을 일부러 손상시켜 픽셀·구조 both FAIL 재현 후 복원.
- **WCAG 2.1 AA 감사**(`e2e/a11y.spec.ts`, `pnpm test:a11y`) — axe-core 로 공개 라우트 7종 ×
  desktop/mobile + 인터랙션 3종 + 다크 모드 3종. **실측 위반 5종을 발견해 전건 수정**:
  ① `--mute-fg` 46%→44% (soft-cloud 면 위 4.39:1 → 4.73:1) ② 홈 폴라로이드 캡션이 하드코딩
  `bg-white` 위에 테마 토큰 `text-mute` 를 써 다크에서 2.82:1 (GL-1 과 같은 유형) → 고정색
  ③ 텍스트 노드의 `text-coral` (2.79:1) → `coral-700` + `dark:coral-300` ④⑤ `bg-blue-500`
  흰 텍스트 버튼(3.68:1) → blue-600/700. 수정 후 **25/25 통과·위반 0**.
- 부수 정정: 문서에 오래 기록돼 있던 "로컬 lint/build 불가"가 **실측 결과 해소**됨(아래 환경 메모).
- 검증: typecheck 0 · lint 0 · vitest 169p/1s · pdf 회귀 4케이스 · e2e 12p · a11y 25p · build 성공.
- **CI 실측**(2026-08-03): 첫 실행에서 잡힌 실패 2건을 fix-forward 하고 전건 green.
  ① `pnpm/action-setup` 의 `version: 9` 가 `packageManager: pnpm@9.0.0` 과 충돌(3잡 셋업 실패)
  → action 쪽 지정 제거, node 20→22 로 로컬과 정렬. ② `npx tsx` 가 CI 에서 출력 없이 exit 1
  → `tsx` 를 devDependency 로 고정하고 `pnpm exec` 로 전환(설치 변수 제거).
  최종: verify 1m50s / e2e 1m34s(12p) / a11y 2m2s(25p) 모두 성공.
- **PDF 회귀 설계 실증**: 구조 스냅샷이 darwin-arm64 와 linux-x64 에서 **완전히 동일**(422.36pt·875.91pt)
  → 플랫폼 무관 계층이 의도대로 동작. 픽셀 해시는 두 플랫폼이 서로 달라 키 분리가 필요함도 확인.
  CI 첫 실행 로그의 linux-x64 해시 4종을 baseline 에 커밋해 **CI 에서도 픽셀 비교가 시작**됨.

### 0-2. UI/UX 전수감사 118건 잔여분 완결 (2026-08-03) — 커밋 `81506b9`, **Vercel 빌드 success**
- 배경: 8영역 UI/UX 감사(발견 119→적대검증 확정 118건) 중 `e656108`/`88b36d9`가 선반영한 부분을
  제외한 **잔여 ~75건**을 7샤드(표지/마이페이지/주문/에디터 페이지·그리드/업로드/온보딩)로 병렬 구현.
- 핵심: **CV-1 표지 폭 의미 완결**(`calcCoverDimensions`를 DB 정본 `cover_width_mm`=펼침 폭 기준으로
  공식 수정 — 선행 커밋은 주석만 수정된 모순 상태였음. 테스트 픽스처 시드값化 + 관리자 라벨 명확화 +
  CoverEditor 구규격 감지 배너/재생성 + **orders/create `COVER_FORMAT_OUTDATED` 409 게이트**),
  표지 모바일 면 세그먼트 편집(FabricStage `maxFitScale`로 책등 4× 확대), 배경 저장 소실 수정(CV-2),
  마이페이지 크래시 2건(MY-1/2 에러객체 렌더), 프로젝트 삭제 2단계 확인, 페이지 이동 dirty 저장-후-이동,
  주문서 입력 sessionStorage 복원, 업로드 재진입 복원 UI 배선, 갤러리/휴지통/출석 위젯 다크모드·브랜드 정리.
- 3렌즈 적대 리뷰(major 3·minor 6) 전건 반영: 책등 세그먼트 클램프, 다크모드 대비 2건, safe-area 2건,
  우편번호 레이어 언마운트 클린업, 삭제 다이얼로그 키보드 겹침, 약관 링크 터치 타깃, 레거시 표지 주문 게이트.
- 검증: `tsc --noEmit` 0 에러 · vitest **169 passed**/1 skipped · dev 서버 모바일 375px 실화면
  (로그인 카카오 상단/드로어 불투명+스크림+테마토글/갤러리 CTA·타이틀) 확인 · **Vercel 클린 빌드 success**(`81506b9`, 2026-08-03).
- 감수한 한계: 프로젝트 삭제는 여전히 하드 삭제(휴지통 편입은 스키마 변경 필요 — 백로그),
  `book_completed` 퍼널 이벤트 저장마다 재발화(서버 dedupe 백로그), 구규격 표지는 자동 변환 없이
  배너+주문 게이트로 유도. 운영 `book_sizes.cover_width_mm` 실값이 시드 의미(펼침 폭)인지 배포 전 1회 확인 권장.

### 0-1. 포인트 결제 배선 + 미적용 버그 수정 (2026-08-01)
- `clampPointsForMinPayment`를 클라(`OrderForm`)·서버(`orders/create`) **양쪽에 배선** — 사용 포인트/최종
  금액의 단일 정본(100P 단위 내림 + 토스 최소 100원 확보, 할인 후 기준).
- **버그 수정**: 클라가 `pointsToUse` 키로 전송 → 서버 스키마는 `usePoints` → zod가 버려서
  **포인트가 실제로는 전혀 적용되지 않던** 운영 버그(금액은 서버 재계산이라 과금 사고는 없었음).
- 적대적 리뷰(보안 렌즈) 발견 대응: ① 할인 코드 소계 변경 시 자동 재검증(클라/서버 금액 불일치 방지)
  ② `payments/confirm`에서 결제 캡처 **전** 포인트 잔액 재확인(다중 탭 이중 사용 차단 — 캡처 후
  차감까지 ms TOCTOU 창은 감수) ③ 서버 `AMOUNT_BELOW_MINIMUM` 게이트 + 클라 제출 버튼 게이트.
- 후속 제안(미착수): 포인트 홀드/예약 설계(pending 주문 합산 검증 또는 ledger hold),
  100% 할인 코드 발급 정책(현재는 100원 미만 주문 자체가 차단됨).

### 0. 모바일 UX/QA 일괄 개선 (2026-08-01) — 커밋 `e656108`
- 27+4개 파일, 약 +1.7k줄. 다른 세션이 시작(QA 발견 UP-x/EC-x 일괄 수정)한 것을 이어서 완결.
- 주요 내용: 로그인 개편(카카오 상단·약관은 가입시만·콜백 에러 한국어화), 업로드 서명 **배치화**(20개/호출,
  레이트리밋 회피)+재진입 복원+진행률/취소 시맨틱 정리, 에디터 자동저장 편집 유실 방지·배경 직렬화 보존·
  다이얼로그 단축키 차단, PreviewGrid 드래그앤드롭 재작성(오토스크롤·iOS long-press 충돌 해결),
  제스처 2손가락 팬·더블탭 리셋·핀치 앵커 보정, 모바일 드로어 스크림/스크롤락, a11y 대비·44px 터치 타깃.
- 이 세션에서 완결한 부분: `MobileToolbar` 퀵 바(Undo/Redo 상시+선택 도구), `ResourcePalette` `tabs` 제한,
  `PagePreviewDialog` `trimGuide` 정밀 재단선, `clampPointsForMinPayment` 테스트 8케이스.
- 검증: `tsc --noEmit` 0 에러 · vitest **169 passed**/1 skipped · dev 서버에서 에디터 라우트 컴파일+
  로그인 렌더 확인(콘솔/서버 에러 0) · **Vercel 클린 빌드 success**(`2d48ca7`).
- `clampPointsForMinPayment` 배선은 위 0-1에서 완료.

### 1. Storige 인쇄 백엔드 일원화 (PDF 저장·검증·다운로드) — 라이브
- 인쇄 PDF 저장처를 Supabase `pdfs` 버킷 → **Storige API**(`api.papascompany.co.kr/api`)로 이전.
  자체 렌더러(@napi-rs/canvas + pdf-lib)·에디터는 그대로 유지.
- `lib/storige/client.ts` — 유일한 외부 경계. **키 2종**: `STORIGE_API_KEY`(편집기 → `/files/*`),
  `STORIGE_WORKER_API_KEY`(워커 → `/worker-jobs/*` 인쇄검증). 둘 다 서버 env 전용.
- 업로드 2경로: ≤90MB multipart(`/files/upload/external`), **>90MB presigned 직결**
  (`/files/presigned-upload-public` → R2 PUT → complete, 최대 2GB). uploadUrl SSRF 검증 + Content-Length.
- 다운로드 **서버 프록시**(`/api/orders/[id]/download/[kind]`, `/api/pdf/download/[jobId]/[kind]`) — fileId 비노출.
- 보존정책 cron `/api/cron/storige-retention` (배송완료+N일 → 삭제+컬럼 NULL).
- DB: `orders.storige_cover_file_id / storige_interior_file_id / storige_validation`(마이그레이션 **0026**).
- E2E 실증: 100p(105.9MB) presigned 업로드→다운로드 바이트동일→인쇄검증 **COMPLETED**.

### 2. 100p 대용량 PDF 최적화 — 라이브
- PNG→**JPEG q90 임베드**(`embedJpg`) + 스트리밍 합성으로 100p PDF 578MB→~106MB, 빌드 156s→19s.
- 결제 confirm의 PDF 빌드를 **`waitUntil` 백그라운드**로 분리(응답 비블로킹).

### 3. 전수감사(서브에이전트) 46건 → **전부 수정·배포 + 적대적 검증**
- 발견: critical 4 / high 8 / medium 16 / low 14 / info 4 (거짓양성 0).
- 배포 커밋: critical=`e998870`, high=`81323d7`, medium/low/info=`52e80a6`, 리뷰 fix-forward=`296d02c`.
- 주요 수정: 인증우회(`requireUser`→`getUser` 서명검증), 결제 webhook 위조방지(시크릿 필수+재조회+금액검증),
  결제 멱등(조건부 클레임), 환불 포인트·할인 복원(`lib/orders/refund.ts`), 엑셀 수식인젝션, 탈퇴 admin 차단,
  출석/선물 멱등, 리뷰 PII 제거, RLS 보강 등. 모든 커밋 **Vercel 클린 빌드 SUCCESS**.

### Supabase 마이그레이션 운영 적용 현황 (대시보드 수동 — MCP는 타 계정이라 불가)

> **요약 (2026-09-21)**: `0001~0031` 운영 적용 완료. **`0032`·`0033` 은 미적용** —
> 적용 절차는 [docs/LAUNCH-RUNBOOK.md](docs/LAUNCH-RUNBOOK.md) §9(0033)·§10(0032).
> 두 파일 모두 로컬 PGlite(PostgreSQL 18.3) 하네스에서 적용·재적용·동작 검증 295 PASS / FAIL 0.

- `0032_lock_client_writes.sql` — 클라이언트 직접 쓰기 봉쇄(profiles 권한 상승 차단 포함).
  ⏳ **미적용.** precheck → 적용 → postcheck 순서를 지킬 것(런북 §10).
  미적용 동안 `profiles.role` 권한 상승 표면이 열려 있다.
- `0033_payment_credit_reservation.sql` — 결제 크레딧 선점 RPC.
  ⏳ **미적용.** ⚠️ **짝이 되는 코드는 이미 배포됐다**(`88163d0`) — 앱은 기존 경로로 폴백하므로
  장애는 없지만, 그동안 **SEC-7(주문 간 동시 confirm 이중 사용) 창이 남아 있다**(런북 §9).
- `0031_tighten_public_grants.sql` — **적용 완료(2026-08-11, 검증됨)** — §0-8.
- `0030_funnel_book_completed_once.sql` — **적용 완료(2026-08-09)**.
- `0026_storige_pdf_storage.sql` — **적용 완료**(사용자 확인).
- `0027_reviews_storage_rls.sql` — reviews 버킷 anon SELECT 차단. **적용 완료(2026-07-04)** — 사용자 확인.
- `0028_concurrency_unique_indexes.sql` — gift/출석보너스 멱등 부분유니크 인덱스.
  **적용 완료(2026-07-04)** — 사전 점검(gift 활성 중복·보너스 중복) 둘 다 0행 확인 후 적용.
- `0029_funnel_events.sql` — 온보딩 퍼널 계측 테이블(funnel_events)+RLS(admin SELECT only, PR #1).
  **적용 완료(2026-07-31)** — 사후 확인 rls_enabled=true / index 3 / policy 1 기대값 일치(사용자 확인).
  적용 즉시 배포된 계측 4종(signup_completed/project_created/book_completed/order_paid)이 기록 시작.

### 환경/배포 메모
- **GitHub auto-deploy 정상**(실커밋 push→자동 빌드 확인). 빈 커밋은 Vercel이 스킵하므로 무시.
- ~~로컬 `pnpm lint/build` 불가(node v22 ↔ comment-json 크래시)~~ → **2026-08-03 실측 해소**.
  (2026-09-11 시점 기록) 당시 node v22.22.2 에서 `pnpm lint`·`pnpm build` 모두 정상 동작했다(0 경고 / 빌드 성공).
  이후 런타임은 **Node 24.x 로 고정**됐다 — `.nvmrc`·`engines`·CI 모두 24.
  → **2026-11-23 Node 26.x 로 전환**(§0-40) — `.nvmrc`·`engines`·CI 모두 26.
  push 전 로컬 전체 검증이 가능하며, GitHub Actions CI 가 clean 환경에서 한 번 더 검증한다.
- Supabase MCP/CLI는 운영 조직 멤버가 아니다 → 운영 DB `vprifnztvlduhpuwgdau` 직접 SQL 불가 → 대시보드 수동.
- Supabase 계정 대응(2026-09-24 실측): 운영 프로젝트 `vprifnztvlduhpuwgdau`(100p_books)는 조직 `rpgjrckrcrxhrbrimjbv` 소속.
  이 세션 도구 중 그 조직 멤버는 없다 — CLI 로그인 = 조직 `storige.dev`(`rmmjkjvklogfmzmnrozp`: cardcraft-ai·sharesnap),
  MCP = `storige's Org`(`fvoavmovrkjkhysnbrbo`: storige·bookmoa·printy), `get_organization(rpgjrckrcrxhrbrimjbv)` = 권한 없음.
  소유 계정 이메일은 미확인(문서상 "papascompany"). 확인: 대시보드 `/dashboard/project/vprifnztvlduhpuwgdau` → Organization → Team.

### 보류 (착수 대기)
- **데모 모드**: 인증/RLS 무훼손 + `/login` "데모 둘러보기" 원클릭 로그인(`/api/auth/demo-login`, 전용 데모계정,
  `DEMO_MODE` env 토글). 사용자가 "구현 시작" 시 진행. 운영자 준비물: 데모계정 생성 + DEMO_* env.

---

## 🔗 플랫폼 계정 연동 상태 (2026-05-30 확인)

| 플랫폼 | 연결된 계정/조직 | 식별자 | 상태 |
|---|---|---|---|
| **GitHub (repo)** | `papascompany/100p_books` | git remote origin | ✅ 정상 |
| **GitHub (commit author)** | `storigehub` <storige.yohan@gmail.com> | `git config user` | ✅ 정상 |
| **GitHub CLI (gh)** | `papascompany` (active) + `storigehub` (보조) | keyring 2계정 | ✅ 정상 |
| **Vercel (project)** | team `team_dOpgsAqfLyl4qNlVgSiFVm6B` | `prj_TRSlQDOz5xZpfc5Bg0YlxTxGFasX` | ✅ 링크됨 |
| **Vercel (CLI 토큰)** | `papas-yohan` | `vercel env ls` 정상 | ✅ 정상 (2026-08-06 재확인 — 과거 '만료' 기록은 stale) |
| **Supabase (project)** | `100p_books` | ref `vprifnztvlduhpuwgdau` (Seoul) | ✅ 링크됨 |
| **Supabase (org)** | `rpgjrckrcrxhrbrimjbv` | linked-project.json | ✅ 정상 |
| **Supabase (CLI 로그인)** | `storige.dev` 조직 (타 계정, 2026-09-24 실측 — 예전 기록 "Storywork" 는 stale) | `supabase orgs list` | ⚠️ **다른 계정 — 100p 조직 미표시** |
| **Supabase (MCP)** | `storige's Org` (타 계정) | `list_organizations` | ⚠️ 100p 조직 권한 없음 |

### 계정 연동 주의사항
- ~~Vercel CLI 토큰 만료~~ → **2026-08-06 실측 정상**(`vercel env ls` 동작, papas-yohan 로그인). 이 항목은 해소됨.
- **Supabase CLI 가 타 계정(`storige.dev`)으로 로그인**: `100p_books`(rpgjrckrcrxhrbrimjbv) 조직이 안 보임.
  → `supabase db push` 직접 적용 불가. 마이그레이션은 SQL Editor 수동 실행으로 진행 중 (0023/0024 완료).
  papascompany 계정 운영 자동화 원하면 `supabase logout && supabase login` 재인증 필요.

---

## 전체 마일스톤 진척도

| 마일스톤 | 상태 | 완료일 | 비고 |
|---|---|---|---|
| M0 Bootstrap | ✅ 완료 | - | DB 스키마 0001~0023, Auth, RLS |
| M1 이미지 파이프라인 | ✅ 완료 | - | EXIF, HEIC→JPEG, 썸네일, 정렬 4종 |
| M2 자동 레이아웃 | ✅ 완료 | - | 폴라로이드/콜라주/커버 템플릿 |
| M3 Fabric.js 에디터 | ✅ 완료 | - | FabricStage, Toolbar, 모바일 제스처 |
| M4 표지 편집기 | ✅ 완료 | - | 3D 프리뷰, 책등 자동 계산 |
| M5 PDF 생성 | ✅ 완료 | - | 300dpi, 2mm bleed, @napi-rs/canvas |
| M6 주문/결제 | ✅ 완료 | - | TossPayments, 주문 상태 머신 |
| M7 관리자 콘솔 | ✅ 완료 | - | 책 사이즈 CRUD, 리소스, 주문, Excel |
| M16 성장 기능 | ✅ 완료 | 2026-05-13 | 공유/선물/할인/추천/후기/출석/포인트/카카오 OAuth |
| M17 모바일 PWA | ✅ 완료 | - | manifest, SW v2 (SWR), 카메라 업로드 |
| M8 QA & 폴리싱 | ✅ 완료 | 2026-08-03 | PDF 런타임·E2E·Lighthouse 측정 + **WCAG 2.1 AA 감사 완료**(axe-core 25/25, 위반 0) |
| M-홈리뉴얼 | ✅ 완료 | 2026-05-14 | §3 특징 / §4 사이즈 카드를 사진 배경 + fade-up 진입 |
| M-내비최적화 | ✅ 완료 | 2026-05-14 | staleTimes / loading 8개 / RPC 단일화 / SW SWR / legal 정적 |
| M5-패치 | ✅ 완료 | 2026-05-13 | PDF borderRadius+shadow 2-pass 분리 |

---

## M8 QA & 측정 결과 (2026-05-13)

### PDF 파이프라인 런타임 검증
- 스크립트: `pnpm verify:pdf` (`scripts/verify-pdf.ts`)
- 결과: 145mm sq · text 2 + rect 1 · **39,996 bytes / 353ms** · PDF 1.7 헤더 정상
- vitest jsdom 환경에서는 `@napi-rs/canvas` toBuffer 가 NaN → tsx 기반 별도 검증으로 우회
- 출력: `tmp/verify-pdf-out.pdf` (gitignored)

### Playwright E2E
- 설정: `playwright.config.ts` (chromium-desktop + mobile-chromium 2 프로젝트)
- 스모크: `e2e/smoke.spec.ts` 6 케이스 × 2 viewport = **12/12 통과** (5.7s)
- 실행: `pnpm e2e` (자동 dev 서버) / `PLAYWRIGHT_BASE_URL=... pnpm e2e` (외부 URL)
- 커버: 홈, /upload(가드), /gallery, /login, /mypage, /mypage/points

### Lighthouse 모바일 (운영) — ⚠️ **2026-05-13 옛 측정치. 성능 정본은 위 §0-4(2026-08-05)**
| 지표 | 값 | 점수 | 목표 |
|---|---|---|---|
| **Performance** | — | **97/100** | — |
| **LCP** | **1.5s** | 1.00 | < 2.5s ✅ |
| FCP | 1.3s | 0.98 | < 1.8s ✅ |
| TBT | 10ms | 1.00 | < 200ms ✅ |
| CLS | 0 | 1.00 | < 0.1 ✅ |
| Speed Index | 4.8s | 0.68 | < 3.4s ⚠ |
| TTI | 7.3s | 0.49 | < 3.8s ⚠ |

Core Web Vitals(LCP/CLS/INP-대용 TBT) 모두 통과. Speed Index/TTI 는 클라이언트 JS
사이즈(fabric chunk 등)의 영향이며 핵심 LCP 에는 영향 없음.
리포트: `tmp/lighthouse/100pbooks.report.html`

---

## M16 성장 기능 세부 현황 — ✅ 전부 완료

| 기능 | DB | API | UI | 상태 |
|---|---|---|---|---|
| 프로젝트 공유 링크 | ✅ | ✅ | ✅ `/share/[token]` | ✅ 완료 |
| 선물하기 | ✅ | ✅ | ✅ `/gift/[token]` | ✅ 완료 |
| 할인 코드 — Admin 관리 | ✅ | ✅ | ✅ `/admin/discounts` | ✅ 완료 |
| 할인 코드 — 결제 시 적용 | ✅ | ✅ `/api/discounts/validate` + `discount_uses` | ✅ `OrderForm` | ✅ 완료 |
| 친구 추천 (referral) | ✅ | ✅ | ✅ | ✅ 완료 |
| 후기 갤러리 — 공개 목록 | ✅ | ✅ | ✅ `/gallery` | ✅ 완료 |
| 후기 — 사용자 작성 | ✅ | ✅ | ✅ `ReviewDialog` (orders 리스트 + 주문 상세) | ✅ 완료 |
| 출석체크 + 포인트 적립 | ✅ | ✅ | ✅ `/attendance` | ✅ 완료 |
| 포인트 내역 전용 페이지 | ✅ | ✅ | ✅ `/mypage/points` (200건) + 인라인 카드 | ✅ 완료 |
| 이메일 발송 (Resend) | ✅ | ✅ | - | ⚠️ API Key 등록 필요 |

---

## M-내비최적화 (2026-05-14) — 페이지 이동 속도 개선

### Phase 1
- `next.config.mjs` `experimental.staleTimes { dynamic: 30, static: 180 }` — Router Cache TTL 활성화
- `loading.tsx` 8개 신규 추가 — 페이지 진입 즉시 pulse 스켈레톤
  - `/mypage/orders/[orderId]`, `/mypage/photos`, `/mypage/trash`, `/mypage/account`, `/mypage/points`, `/order/[projectId]`, `/cover/[projectId]`, `/login`
- `mypage/orders/[orderId]` 의 reviews(id) inline join — 평균 50~100ms 단축

### Phase 2
- `/terms` · `/privacy` · `/refund` 를 `force-static + revalidate=false` — ƒ Dynamic → ○ Static, CDN edge 캐시
- PWA Service Worker v1 → v2 (SWR) — 공개 페이지는 캐시 즉시 + 백그라운드 fetch / 보호 페이지는 network-first
- `/mypage` 카운트 4종을 `get_user_dashboard_counts` 단일 RPC 로 — RTT 2회 → 1회 (마이그레이션 0024)

---

## 현재 배포 상태

```
운영 빌드:  main = cda56a7 (2026-12-26, PR #83 — §0-56) — 원격 브랜치는 main + chore/tailwind-4(#82 보류) + Dependabot #75(자동 종료 대기)
Node.js:  26.x (2026-11-23 전환 — engines 26.x · .nvmrc 26 · CI 26, §0-40. Vercel 대시보드 설정은 24.x 로 남아 경고만)
Next.js:  16.5.3 / React 19.3.1  (2026-09-21 16.x 전환 — §0-12, 16.5.3 2026-12-18 §0-48). pnpm audit --prod 0건(12-18 — exceljs 제거 §0-43 이후)
          proxy.ts(Node.js 런타임, 2026-09-28 전환) · Turbopack 빌드
Supabase: vprifnztvlduhpuwgdau (Seoul / papascompany org)
Vercel:   yohans-projects-de3234df / icn1 리전
DB 마이그레이션: 0001 ~ 0033 운영 적용 (0029: 2026-07-31 / 0030: 2026-08-09 / 0031: 2026-08-11 / 0032·0033: 2026-09-28)
Cron (7종, 전부 활성): process-emails */5 · attendance-reset 0 15 · storige-retention 0 18 ·
                    pii-retention 30 18 · orphan-photos 0 20 · expire-pending-orders 30 * · reap-pdf-jobs */10 (UTC)
                    전부 Bearer CRON_SECRET 필요(미설정이면 fail-closed)
정적 라우트:    /terms, /privacy, /refund, /offline, /robots.txt, /sitemap.xml, /_not-found, /opengraph-image.png, /twitter-image.png
PWA Service Worker: CACHE_NAME v4 (2026-10-05 — `_next/static` 는 2xx·비-HTML 만 캐시, §0-18)
                    공개 페이지 Stale-While-Revalidate · 보호 페이지 network-first (v2→v3 는 Next 16 배포 스큐 대비, §0-12)
Vercel 방화벽:   Firewall 미설정 · Attack Mode Off · System Mitigations Active(기본 자동 보호) — 변경 불요(§0-18)
Router Cache:   staleTimes { dynamic: 30s, static: 180s }
```

---

## 운영 활성화를 위한 수동 작업 (코드 외) — 기록용

> **현재 해야 할 운영 액션의 정본은 [docs/LAUNCH-RUNBOOK.md](docs/LAUNCH-RUNBOOK.md) 다.**
> 아래는 과거 완료분을 포함한 기록이다.

### 1순위 — 없으면 서비스 불가

| 항목 | 작업 | 상태 |
|---|---|---|
| DB 마이그레이션 0023 적용 | `0023_point_ledger.sql` — 포인트 ledger + 카카오 sync RPC | ✅ 2026-05-14 완료 |
| DB 마이그레이션 0024 적용 | `0024_user_dashboard_counts.sql` — mypage 카운트 RPC | ✅ 2026-05-14 완료 |

### 2순위 — 소셜 로그인

| 항목 | 작업 | 참고 문서 |
|---|---|---|
| Kakao Developers 앱 생성 | REST API Key + Client Secret 발급 | `CLAUDE.local.md` §카카오 |
| Supabase Auth Providers | Kakao Enable + Key 입력 + Callback URL 등록 | `CLAUDE.local.md` §카카오 |

### 3순위 — 이메일

| 항목 | 작업 | 참고 문서 |
|---|---|---|
| Resend 가입 + API Key 발급 | resend.com | `CLAUDE.local.md` §이메일 |
| Vercel 환경변수 등록 | `RESEND_API_KEY`, `EMAIL_FROM` | `CLAUDE.local.md` §이메일 |
| (선택) 도메인 DNS 인증 | SPF/DKIM/DMARC 등록 | Resend 대시보드 |

### 4순위 — 결제

| 항목 | 작업 |
|---|---|
| TossPayments 계정 | 사업자 등록 후 심사 신청 |
| Vercel 환경변수 | `TOSS_SECRET_KEY`, `NEXT_PUBLIC_TOSS_CLIENT_KEY` |

---

## 다음 개발 우선순위 — 2026-10-05 갱신 (2026-12-27 메모 추가)

> **2026-12-27 CTO 점검**: `pnpm audit --prod` 0 · Dependabot 열린 알림 0 · 운영 런타임 오류 7일 0 · warning·error 로그 3일 0 · 코드 TODO 0.
> 바로 착수할 코드 항목 없음. 조건부 다음 항목: ① ✅ 12-29 병합(§0-64, 7일 규칙 예외 — 대표님 지시) — Dependabot **#89**(12-28 생성, 6종 — supabase-js 2.121.0 · `@vercel/functions` 4.0.8 · lucide 1.96.0 · resend 6.51.2 · zustand 5.1.1 · vite 8.4.6, PR CI 5체크 통과) — 7일 규칙상 **2026-12-31 14:15 KST**(vite 8.4.6 공개 12-24 05:15Z + 7일) 이후 재검증·병합. #75 는 #89 로 대체돼 Dependabot 이 12-28 자동 종료. radix 4종은 #89 에 없음 — 그때 별도 확인, canvas 제외 ·
> ② ✅ 12-28 완료(§0-63) — 인쇄 흐름(대기→접수→인쇄 완료→발송 차단·해제)을 `e2e:auth` 에 추가 · ③ CJ·로젠 업로드 양식 수령 뒤 송장 Excel 택배사별 양식 ·
> ④ 법무 검토 뒤 이용약관 99행 · ⑤ O2 뒤 canvas 1.2 · ⑥ 사양 확정 시 `lib/print/spec.ts`. 아래 표 13번(인쇄소 자동 발주)은 사내 인쇄 결정(12-25)으로 §0-56~§0-61 작업 지시 대기열이 대신한다.

> **운영 액션(키 발급·콘솔 클릭·SQL)과 백로그의 유일한 정본은
> [docs/LAUNCH-RUNBOOK.md](docs/LAUNCH-RUNBOOK.md) 다.** 여기에 목록을 다시 만들지 말 것
> (사용자 지시, 2026-08-09). 이 절에는 **코드 작업**만 남긴다.

### 지금 우선순위가 가장 높은 것

- 런치 차단 코드 이슈 없음. 운영 DB 마이그레이션 `0001~0034` 전부 적용, QA-1 피해 0(§0-14).
- 남은 것은 오너 운영 액션(Resend·Upstash·카카오·토스 웹훅·Storige 통지)과 오너 결정(법정 고지·랜딩 수치 문구 등) —
  정본은 런북 "현재 상태 요약"·"오너 결정이 필요한 항목".
- 코드 쪽 다음 후보(2026-10-05 CTO 보고 기준): 에러 추적 SDK 도입(서비스·키 오너 결정 선행) ·
  다중 선택 자동저장 좌표 재현 · `photo-originals` SELECT 정책 · 내 포토북 카드 썸네일/제목 · 표지 PATCH 2회 ·
  PDF 측정 x64 확정. 상세·근거는 런북 백로그.

### 코드 백로그

| # | 항목 | 메모 |
|---|---|---|
| 1 | ~~Next.js 16 마이그레이션~~ | ✅ **완료·운영 배포**(`4346c0b`, §0-12). 후속 중 `proxy.ts`·supabase 업그레이드·react-hooks 0/0·Dependabot 재검토는 ✅(09-28~30). **남은 후속**: AVIF 재검토, Lighthouse 비교 방법 재정의 |
| 2 | ~~Fabric.js 7.x 마이그레이션~~ | ✅ 2026-09-30 7.4.0(§0-16) — prod audit 0 |
| 3 | ~~결제 키가 남은 pending 주문의 관리자 복구 도구~~ | ✅ 2026-10-05 §0-19 — 주문 상세 "결제 상태 확인·수렴" |
| 4 | ~~선물 미리보기 GET 의 `expired` 쓰기 부작용 제거~~ | ✅ `c931801`(§0-13) |
| 5 | ~~잠긴 포토북 내지 목록의 TopBar 제목 입력 비활성화~~ | ✅ `a41e195`(§0-13) |
| 6 | ~~`thumb_key` 고아 객체 cron 회수 경로 검증~~ | ✅ `c931801` 두 버킷 각각 스캔·실제 참조로만 판정, 삭제 건수 로그 `2d403ae`(§0-13) |
| 7 | ~~`lib/pdf/photos.ts` 원본 재검증(sniff/sharp)~~ | ✅ 2026-09-28 `40fd966` `lib/pdf/validate-original.ts` |
| 8 | 에러 추적 SDK 도입 | 현재는 Vercel 로그 + `digest` 만 |
| 9 | ~~PDF 100페이지 부하 검증~~ | ✅ 2026-10-05 측정(§0-19) — 폴라로이드 통과, **collage-6 메모리 위험** → 런북 백로그 "PDF 렌더 메모리" |
| 10 | 인증 E2E 의 CI 편입 | staging Supabase 신설이 선행 조건 |
| 11 | PDF SSE 진행률 Redis 전환 | 멀티 인스턴스 라우팅 안정화 |
| 12 | PDF CMYK / ICC 프로파일 | 인쇄소 요구 시 |
| 13 | ~~인쇄소 자동 발주 연동~~ | 사내 인쇄로 결정(12-25) → 작업 지시 대기열 #83~#88(§0-56~§0-61)로 대체. 0035 운영 적용·플래그 on(12-27, §0-62) |

### 로컬 개발 환경 — CLI 재인증 (선택)

| 항목 | 증상 | 조치 |
|---|---|---|
| Supabase CLI 타 계정 로그인 | `storige.dev` 조직만 표시, 100p 안 보임 | `supabase logout && supabase login` (100p 조직 멤버 계정 — 이메일 미확인) |

> 운영에는 영향 없음(배포=GitHub auto-deploy, 마이그레이션=SQL Editor 수동).
> Vercel CLI 토큰은 2026-08-06 실측 정상 — 과거 "만료" 기록은 stale.

---

## PDF 파이프라인 운영 메모

- **아키텍처**: 별도 서버 불필요. Vercel Function 단독 처리 (POST `/api/pdf/build`)
- **렌더러**: `@napi-rs/canvas` (Rust 기반, Fabric.js 서버 사용 안 함)
- **Hobby 플랜**: `maxDuration=60s` 제한 → 20~30페이지 한도
- **Pro 플랜**: `maxDuration=300s` → 100페이지 안정 처리 (월 $20)
- **한글 폰트**: 관리자 콘솔에서 Pretendard 등 폰트 파일 업로드 필요 (Supabase Storage `resources` 버킷)
- **현재 폰트 폴백**: 미등록 시 Linux 시스템 기본 CJK 폰트 사용

---

## 기술 스택 버전 현황

> 버전은 `package.json` 의 선언 범위와 설치된 실제 버전이다(2026-10-05 확인, 2026-10-12 Dependabot 통합 반영 — §0-23, **2026-11-24 main `4a16c26` 기준 갱신 — §0-40**, 12-04 Dependabot #59 반영 — §0-41, 12-15 Dependabot #63 반영 — §0-42). 비고의 날짜는 각 변경 시점이다.

| 런타임 | 값 | 비고 |
|---|---|---|
| Node.js | `engines.node` `26.x` · `.nvmrc` 26 · CI 26 | 2026-11-23 24 → 26(§0-40). `@types/node` `^26.6.11` |
| pnpm | `packageManager` 9.0.0 | - |

| 패키지 | 선언 | 잠금(실제) | 비고 |
|---|---|---|---|
| next | `16.5.3` | 16.5.3 | 16.x 전환 2026-09-21(§0-12), 16.4.6 2026-11-24(§0-40), 16.5.1 2026-12-15(§0-42), 16.5.3 2026-12-18(§0-48). `pnpm audit --prod` 0건(12-18) |
| react / react-dom | `19.3.1` | 19.3.1 | 고정. `@types/react` 19.3.3 도 `pnpm.overrides` 로 고정(12-04 #59 에서 19.3.0 → 19.3.3) |
| eslint | `9.39.5` | 9.39.5 | **flat config**(`eslint.config.mjs`). `eslint-config-next` 16.5.3. `pnpm lint` = `eslint .`(저장소 전체, 0/0) · react-hooks v7 4규칙 error(§0-15) |
| fabric | `^7.4.0` | **7.4.0** | 2026-09-30 전환(§0-16). 6.9.x·7.x 의 `toJSON()` 은 **인자를 무시한다** — 스냅샷은 `lib/fabric/snapshot.ts`(QA-1). 제스처 판정은 `targetAt()` |
| @napi-rs/canvas | `1.0.13` | 1.0.13 | 1.0.13 2026-10-27(§0-27, 1.1 보류 §0-34) · 2026-09-28(§0-15) — 그림자가 Chromium 과 일치(인쇄 그림자 짙어짐은 의도) |
| @supabase/ssr · supabase-js | `0.12.7` · `2.120.1` | 0.12.7 · 2.120.1 | 2026-09-28(§0-15) — 쿠키 `getAll/setAll`, Database 타입 GenericSchema 화. 카카오 OAuth 실제 왕복 1회 확인은 오너 대기 |
| pdf-lib | `^1.17.1` | 1.17.1 | 최신 |
| resend | `^6.50.0` | 6.50.0 | 2026-12-19(§0-50) — 실제 발송 미확인(Resend 키 미설정) |
| zod | `^4.6.7` | 4.6.7 | 2026-10-12 v4(§0-23). `z.record` 는 키 스키마 필수 · `.uuid()` 는 RFC 엄격 |
| zustand | `^5.1.0` | 5.1.0 | 2026-10-12 v5. selector 는 참조 안정 값만 반환할 것(새 객체 반환 시 무한 렌더 — `useShallow`) |
| sharp | `^0.35.6` | **0.35.6** | 2026-09-17 승격(SEC-1). vips 8.18.6 / heif 1.23.2. `next` 가 따로 끌어오지 않는다 |
| vitest · jsdom | `^5.1.2` · `^31.3.0` | 5.1.2 · 31.3.0 | 2026-10-12 v5·v30(§0-23), 11-24 5.1.1·31.0.1(§0-40), 12-04 vitest 5.1.2·vite 8.4.0(§0-41), 12-15 jsdom 31.1.0·vite 8.4.2(§0-42). vitest 5 는 clearMocks 기본 true · vite ^6.4\|\|^7\|\|^8 필수 peer. jsdom 30 은 Node ^24.15 |
| typescript | `^6.0.3` | 6.0.3 | 2026-09-28 |

---

## 테스트 현황

**최신 로컬 실측 — 2026-12-27 PR #88 브랜치(→ `1b280eb`)**: typecheck 0 · lint 0/0 · vitest **139 파일 1,927 passed / 1 skipped** · build · e2e 12 · a11y 25(§0-61). test:pdf 는 PDF 경로 변경이 없어 이번엔 로컬 미실행 — CI verify 잡에서 통과. 직전 실측 12-19 PR #74(131 파일 / 1,865, test:pdf 5 포함, §0-52). 아래 표는 12-07 전체 기준선(`e2e:auth` 포함)이다.

**기준선 — `main`(`2c25303`, 운영 배포본) 에서 2026-12-07 로컬 실측(D17, darwin-arm64·Node 26.13.1)** — e2e 는 운영 URL 대상, a11y 는 로컬 dev 대상. 이전 기준선 11-24 `4a16c26`(108파일 / 1,709)

```
타입·린트:                pnpm typecheck 0 에러 · pnpm lint(eslint .) 0 error / 0 warning
                          (react-hooks v7 4규칙 error — §0-15)
유닛 테스트 (Vitest):     111 파일 / 1,738 passed / 1 skipped
E2E 스모크 (Playwright):  desktop+mobile chromium 12/12 통과 (운영 URL)
접근성 (axe-core):       WCAG 2.1 AA 25 passed / 1 skipped · 위반 0
PDF 회귀(페이지수+해시): pnpm test:pdf — 5 케이스(photo-downscale 추가, 2026-10-05) / 약 500ms
                          darwin-arm64·linux-x64 해시 모두 baseline 등재(CI 실제 비교)
PDF 런타임 검증:          pnpm verify:pdf — 1페이지 스모크
인증 골든 플로우:         pnpm e2e:auth — 6 passed (운영 URL 실측, 1.8m, 2026-12-28 §0-63 — 인쇄 흐름 추가)
                          (그 전 기준 5 passed)
                          골든 플로우 2 + 편집 무결성 회귀 3(QA-1/QA-4/QA-2)
                          bacadc1 · 34a5897 · 4346c0b · 0032 적용 후(09-28) · 10-12(2360f3c, 5aed177) · 12-07(2c25303) 배포본에서 통과
빌드:                     pnpm build 성공 (Turbopack, 라우트 121개 렌더링 모드 변경 0)
Lighthouse 모바일:        Performance 88 · LCP 3.6s · CLS 0 (2026-08-07, prod 5회 중앙값 — §0-5)
                          ⚠️ Next 16 전환 후 재측정은 미실시 — 빌드가 First Load JS 표를
                          더 이상 내지 않아 같은 방식의 비교가 불가능하다(§0-12)
CI (GitHub Actions):     3잡 verify / e2e / a11y — main push·PR 마다. e2e:auth 는 운영 DB 를 쓰므로 미포함
```

> ⚠️ `e2e:auth` 는 **운영 Supabase** 에 임시 계정·프로젝트를 만든다(`afterAll` 정리 포함).
> CI 에 넣지 말 것. `service_role` 키가 없으면 자동 skip.

테스트 실행:
```bash
pnpm test                   # 유닛 테스트 (단발)
pnpm test:watch             # 와치 모드
pnpm test:pdf               # PDF 회귀 (페이지 수·크기 + 첫 페이지 해시)
pnpm test:pdf:update        # ⚠️ 렌더 변경이 의도된 경우에만 baseline 갱신
pnpm test:a11y              # axe-core WCAG 2.1 AA 감사
pnpm verify:pdf             # PDF 파이프라인 런타임 1페이지 검증
pnpm e2e                    # Playwright 스모크 (자동 dev 서버)
pnpm e2e:auth               # 인증 골든 플로우 + 편집 무결성 (운영 Supabase)
PLAYWRIGHT_BASE_URL=https://100pbooks.vercel.app pnpm e2e   # 운영 대상 스모크
```

<!-- 2026-06-20: Storige 인쇄 백엔드 일원화 라이브 (PDF 저장/검증/다운로드 프록시/보존정책). -->
