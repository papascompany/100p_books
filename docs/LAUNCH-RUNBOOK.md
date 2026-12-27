# 서비스 런치 런북 (2026-09-21 갱신)

> **이 문서가 남은 운영 액션의 전부다.** 상태는 관리자 대시보드(`/admin`)의
> **"서비스 런치 체크"** 카드에 실시간으로 표시된다 — 카드가 "차단 항목 없음"이면
> 서비스 가능 상태다. 아래 섹션 번호(§)는 그 카드의 안내와 1:1 대응.
>
> 여기 있는 것은 **키 발급·콘솔 클릭·SQL 붙여넣기**뿐이다.
> §9~§11 은 2026-09-17 작업에서 새로 생긴 항목이고, **§11(QA-1 피해 조회)은 가능한 한 빨리** 할 것.

## 현재 상태 요약 (2026-10-05)

| 항목 | 상태 | 런치 차단? |
|---|---|---|
| 결제(토스)·인쇄(Storige)·DB(Supabase)·CRON 키 | ✅ 설정 완료 — 단 토스는 **테스트 키**(실결제 불가) | **예(실결제 오픈 시)** — 라이브 키 전환은 오픈 계획 O1 |
| 인쇄용 한글 폰트 | ✅ **시딩 완료**(Pretendard, 2026-08-09) | — |
| 책 사이즈 3종 | ✅ 활성 | — |
| 전체 테스트/CI/Vercel 빌드 | ✅ green (main 최신 — Next 16.3.6 · React 19.3 · fabric 7.4 · 운영 빌드는 STATUS 상단) | — |
| 마이그레이션 0030 · 0031 | ✅ **적용 완료**(2026-08-09 / 08-11) | — |
| QA-1 피해 조회 | ✅ **피해 없음**(2026-09-28, §11 — 빈 내지·표지·영향 주문 모두 0) | — |
| 마이그레이션 0033 (결제 크레딧 선점) | ✅ **적용 완료**(2026-09-28, §9) | — |
| 마이그레이션 0034 (환불 신청·주문 진행 시각) | ✅ **적용 완료**(2026-12-17, 오너 SQL Editor — `scripts/verify-0034.ts` 로 확인, STATUS §0-44) | — |
| 마이그레이션 0032 (직접 쓰기 봉쇄·권한 상승 차단) | ✅ **적용 완료**(2026-09-28, §10 — postcheck 27/27 PASS) | — |
| 토스 웹훅 URL 등록 | ✅ **2026-11-07 등록** — "개발 연동 체험 상점" 테스트 단계(운영 키와 같은 상점, 오너 확인). 라이브 키 전환 시 그 상점·MID 라이브 단계에 재등록(§1-b) | 아니오 (취소/환불 자동 반영만 누락) |
| 이메일(Resend) | ⬜ §3 | 아니오 (메일은 큐에 보존 — 키 등록 시 밀린 것까지 발송) |
| Rate limit(Upstash) | ⬜ §4 | 아니오 (fail-open 감수 시) |
| 카카오 로그인 | ⬜ §5 | 아니오 (버튼 자동 숨김 — 이메일 가입은 정상) |
| Storige 통지 전달 | ⬜ §7 (붙여넣기 1회) | 아니오 |
| 마이그레이션 0035 (사내 인쇄 작업 지시) + `PRINT_JOBS_ENABLED` | ✅ **적용 완료**(2026-12-27 — postcheck 5/5, `PRINT_JOBS_ENABLED=1` 재배포, STATUS §0-62) · 남은 것: 화면 확인·처음 5건 대조(§14-5) | — |

**→ 이메일 가입 → 업로드 → 편집 → 주문 → 결제 → 인쇄검증 경로는 전부 동작한다.**

> ⚠️ **§9·§10 의 마이그레이션과 짝이 되는 코드는 이미 배포됐다**(`34a5897`, 2026-09-21.
> 그 위의 `4346c0b` Next 16 전환은 이 동작을 바꾸지 않는다).
> ✅ `0033` 은 2026-09-28 적용돼 SEC-7(주문 간 동시 결제로 같은 포인트·할인 이중 사용) 창이 닫혔다.
> ✅ `0032` 도 2026-09-28 적용돼 `profiles.role` 권한 상승 등 PostgREST 직접 쓰기 표면이 닫혔다(`verify-0032.ts` 12/12).

---

## 🚀 서비스 오픈 계획 — 2026-12-10(목) 오픈 (2026-12-03 재수립)

> 11-20 오픈은 연기됐다(아래 11-20 계획 절은 기록용 — 체크리스트·NO-GO 조건·법률 항목 본문은 그대로 유효). **일정의 정본은 이 절이다.** 완료되면 행에 ✅와 날짜를 적는다.
> 12-03(목) 기준 남은 기간 7일. **크리티컬 패스는 그대로 O1(토스 라이브 키)·O2(실물 인쇄)·21×21 책등 값**이다. 코드 런치 차단 이슈 없음(main `e9e5534`, CI·운영 health 정상).
> 11-17 이후 오너 항목 진행 상황은 저장소에 기록이 없다 — 아래 "상태"가 `확인 필요`인 행은 오너가 확인해 채운다.

**오너 액션 (마감일 순)**

| # | 항목 | 마감 | 상태 | 근거 |
|---|---|---|---|---|
| O1 | 토스 라이브 심사 상태 확인 → 라이브 키 Vercel env(Production) → 재배포 → 웹훅 라이브 등록 | **키 반영 12/07(월)** | 확인 필요 — 심사가 12/07 까지 안 끝나면 12/10 오픈은 NO-GO | §1, 아래 "토스 라이브 전환" 13단계 |
| O2 | 실물 테스트 인쇄 1부 — 미발주면 즉시 발주 | 발주 12/04 · 수령 12/09 | 확인 필요 | 백로그 canvas |
| — | 🔴 21×21 책등 두께 `/admin/book-sizes` 인쇄소 사양 값으로(현재 1.000mm/쪽) | 12/04 | 11-17 미완 | 아래 "오너·법률 확인 항목" |
| O5 | 운영 도메인 결정(유지 / 자체 도메인) — 카카오·Resend·토스 등록값이 묶인다 | 12/04 | 확인 필요 | 아래 "도메인 전환" |
| O4 | Upstash Redis 연결(5분) | 12/04 | 11-16 꺼짐 | §4 |
| O3 | Resend 키 + 발신 도메인 DNS(+ 비밀번호 재설정용 Custom SMTP) | 12/05 | 11-16 꺼짐 | §3 |
| O7 | Storige 통지 붙여넣기 1회 | 12/05 | 확인 필요 | §7 |
| O6 | 카카오 콘솔 설정(선택 — 안 하면 버튼 숨김으로 오픈) | 12/05 | 11-16 꺼짐 | §5 |
| — | **약관·개인정보 처리방침·환불 정책 시행일 결정**(30일 전 공지 조항 — 법률 확인) | 12/04 | 확인 필요 | 아래 D12 |
| O9 | 클립아트·배경 리소스 업로드(선택) | 12/08 | 11-16 0건 | §2 |
| O8 | 랜딩 수치·후기 문구 최종 확인(현행 유지 결정, 실제 주문 0·후기 0) | 12/09 | — | 오너 결정 |

**개발 (CTO) — 12/07(월) 코드 프리즈, 이후 버그 수정만**

| # | 항목 | 작업량 | 일정 |
|---|---|---|---|
| D12 | ✅ 12-04 PR #60 `6676692` — 시행일 2026-12-10 으로 반영(운영 `/terms` 확인). **법률 확인 결과 날짜가 다르면 이 값만 교체** — 약관·개인정보 처리방침·환불 정책 시행일·개정 이력 갱신 — `app/(legal)/terms`·`privacy`·`refund` 가 "2026-11-20" 하드코딩(이미 지남). 날짜는 오너·법률 확인 값으로 | 작음 | 12/04 |
| D13 | ✅ 12-04 PR #60 — "사진 추가"가 빈 사진 자리(선택 우선, 없으면 첫 자리)를 채움 · 빈 자리는 PDF 비인쇄. **표지 편집기 실제 클릭 확인은 오너 로그인 후 남음** — 편집기 백로그 ① 표지 "사진 추가"가 앞표지 사진 자리를 채우지 않음 + 빈 사진 자리 편집기 회색 ↔ **PDF 점선 테두리 인쇄** 불일치(인쇄물 영향) | 중간 | 12/04 |
| D14 | ✅ 12-04 PR #60 — 주문서 미리보기 printView(빈 안내 문구·빈 자리 숨김) · 로그인 필요 7개 경로 proxy 307(운영 `/projects` → `/login?next=/projects` 확인) — 편집기 백로그 ⑤ 주문서 "인쇄 전 확인"에 빈 캡션 안내 문구 표시 · ⑥ 로그아웃 `/projects` 빈 화면 → 로그인 안내 | 작음 | 12/04 |
| D15 | ✅ 12-04 PR #59 `6f39410` 병합(현 main 위 로컬 재검증 후, main CI·운영 Ready) — Dependabot #59(10종) 병합 여부 — `@types/react` 19.3.3 이 `pnpm.overrides` 19.3.0 고정과 겹치는지 확인. 프리즈 전 병합 또는 오픈 후로 | 작음 | 12/04 |
| D16 | ✅ 12-05 PR #61 `97fb3f5` 병합(main CI·운영 Ready, 운영 `/terms` 에 og:image·twitter:image 절대 URL 확인) — OG 공유 이미지: `app/opengraph-image.png`·`twitter-image.png` 1200×630 + alt, 재생성 `pnpm gen-og`. 카카오톡 실제 미리보기는 미확인(캐시 시 카카오 공유 디버거로 초기화) | 작음 | 12/05 |
| D7 | 카카오 OAuth 실제 왕복 1회(O6 후, O6 생략 시 제외) | 확인 | 12/08 |
| D8 | iOS Safari 실기기 핀치·더블탭·결제창 CSP | 확인 | 12/09 |
| D17 | ✅ 12-07 main `2c25303`(운영 배포본) 전 항목 통과 — §8 "최신 실행" 참조. 로컬 Playwright 1.65.1 브라우저 미설치로 첫 실행 전부 실패 → `pnpm exec playwright install chromium` 후 통과(코드 무관) — 전체 회귀(§8) + `e2e:auth` — 마지막 실행 11-10(PR #50), 이후 PR #51~#58·Node 26 반영분 미실행 | 확인 | 12/07 |
| — | ✅ 12-08 리소스 버킷 제한 SQL 운영 적용(오너, `file_size_limit` 10485760 · MIME 10종 — 적용 전 둘 다 NULL) → 관리자 폰트 업로드(woff2) "업로드 완료" · `text/plain` 서명 PUT 은 415 `invalid_mime_type` 거부 확인 · ✅ 고아 정리 cron dryRun 12-08 확인(§12 — resources 포함 고아 0). 테스트 폰트 "업로드 확인 테스트 (삭제 예정)"는 확인 후 삭제(등록 리소스 1 = Pretendard 만). 첫 시도에서 finalize 전에 끊겨 남은 미등록 객체 1개는 ✅ **12-10 05:00 KST 자동 실행에서 회수 확인**(`resources=1/1 scanned=2`, §12) — 12-09 05:00 실행은 `resources=0/0 scanned=1`(업로드 24h 미경과로 후보 아님) | 확인 | 12/08 |
| — | ✅ 12-08 판정: **Dependabot 알림 6건·PR #62 는 오픈 후 처리, NO-GO 사유 아님** — 운영에서 도달 가능한 경로 없음(근거·처리 계획은 백로그 "Dependabot 알림 6건"). 프리즈 중 next 16.5 마이너 업그레이드(#62)는 회귀 위험만 늘림 | 판정 | 12/08 |

**오픈 주간**

| 날짜 | 할 일 |
|---|---|
| 12/04(금) | D12~D15 PR · O1 심사 상태·O2 발주·책등 값·도메인 결정 |
| 12/05~06(주말) | 버퍼 — 개발 지연분 흡수 |
| 12/07(월) | 코드 프리즈 · 전체 회귀(§8) + `e2e:auth`(D17) · 라이브 키 반영 마감 |
| 12/08(화) | 라이브 키 확인 → **실결제 소액 1건 → 관리자 "전액 환불" 리허설**(#58 이후 미확인인 결제·PDF·메일 경로 실호출 겸) · 메일 발송 · 카카오 왕복 |
| 12/09(수) | 실물 인쇄물 확인 · iOS 실기기 · 운영 리허설(제작 시작 → 송장 → 배송 완료 · 환불) · 런치 체크 차단 0 · **GO/NO-GO 판정** |
| 12/10(목) | **오픈** — 배포 동결, 하루 3회 런치 체크·cron `queued`·Vercel 로그 확인 |

**NO-GO 조건**(11-20 계획과 동일): 라이브 키 미반영 · 실결제/환불 리허설 실패 · 실물 인쇄 품질 불합격 · 런치 체크 차단 항목 존재 · (추가) 21×21 책등 값 미수정.
**오픈 후**: 아래 11-20 계획 절의 "오픈 후" 목록 + ~~편집기 백로그 ②~④~~(✅ 12-17 PR #67, STATUS §0-45) · 선물 수신자 이메일 마스킹 cron · Vercel 대시보드 Node 설정 26.x · ~~Dependabot 알림~~(✅ 12-16 PR #65 로 마지막 2건 해소 — 열린 알림 0건).

---

## (기록용) 서비스 오픈 계획 — 2026-11-20(금) 오픈 (2026-11-10 수립) — 연기됨, 위 12-10 계획이 정본

> 보고서: `docs/reports/launch-plan-2026-11-10.html`. **이 절은 11-20 계획 기록이다 — 일정 정본은 위 12-10 계획 절.** 아래 체크리스트(토스 라이브 전환·도메인 전환)·오너·법률 확인 항목 본문은 12-10 계획에서도 그대로 쓴다.
> **크리티컬 패스 = 토스 라이브 키(O1)와 실물 테스트 인쇄(O2).** 코드는 런치 차단 이슈가 없다. 테스트 키로는 실결제가 되지 않으므로 O1이 늦어지면 오픈일이 밀린다.

**오너 액션 (마감일 순)**

| # | 항목 | 마감 | 근거 § |
|---|---|---|---|
| O5 | 운영 도메인 결정(`100pbooks.vercel.app` 유지 / 자체 도메인). 카카오·Resend·토스 등록값이 여기에 묶인다 | 11/12 | — |
| O4 | Upstash Redis 연결(5분) | 11/12 | §4 |
| O1 | **토스 라이브 계약·심사 즉시 신청** → 라이브 키를 Vercel env 에 → 웹훅 라이브 단계 재등록 | 신청 11/11 · 키 11/16 | §1 |
| O2 | **실물 테스트 인쇄 1부 발주**(인쇄소 수동 발주 절차 확정 + canvas 1.1 굵기 판단 겸) | 발주 11/13 · 수령 11/18 | 백로그 canvas |
| O7 | Storige 통지 붙여넣기 1회 | 11/13 | §7 |
| O3 | Resend 키 + 발신 도메인 DNS(SPF/DKIM/DMARC) | 11/14 | §3 |
| O6 | 카카오 콘솔 설정(선택 — 미설정이면 버튼 숨김) | 11/14 | §5 |
| O9 | 클립아트·배경 리소스 업로드(선택, D3 이후) | 11/17 | §2 |
| O8 | 랜딩 수치·후기 문구 재확인 — 11-06 "현행 유지" 결정이나 오픈부터 실제 고객에게 노출(주문 0·후기 0) | 11/19 | 오너 결정 |

**개발 (CTO) — 11/16(월) 코드 프리즈, 이후 버그 수정만**

| # | 항목 | 작업량 | 일정 |
|---|---|---|---|
| D1 | ✅ 11-10 PR #50 — UX P15 주문 금액 내역 공용 컴포넌트(주문서·완료·상세 동일 표기) | 작음 | 11/11 |
| D2 | ✅ 11-10 PR #50 — UX P10 오류 코드 → 사용자 문구·이동 버튼 매핑 | 중간 | 11/11~12 |
| D3 | ✅ 11-10 PR #50 병합 `16b2ac7`· 11-10 운영 6.8MB 배경 업로드 성공 확인(테스트 리소스는 오너 승인 후 삭제, STATUS §0-36) — UX P12 관리자 리소스 업로드 서명 URL 방식 — 지금은 `formData` 로 함수 경유라 4.5MB 초과 배경(한도 10MB)·폰트 업로드가 실패한다 | 중간 | 11/12~13 |
| D4 | ✅ 11-10 PR #50 — **실제 버그였음**, 수정 — 다중 선택 중 자동저장 좌표 재현·수정(편집물 손상 가능성) | 작음~중간 | 11/12 |
| D5 | ✅ 11-10 측정 — 메모리 통과(최대 1,235MB, 한도 70%), 시간은 48MP 스트레스에서 미확정(STATUS §0-36) — PDF collage-6 메모리 x64(Linux) 실측 확정 | 작음 | 11/13 |
| D6 | ✅ 11-10 PR #50 — 내 포토북 카드 썸네일 폴백·"Untitled" 제목 · 표지 PATCH 2회 | 작음 | 11/13 |
| D7 | 카카오 OAuth 실제 왕복 1회 확인(O6 후) | 확인 | 11/17 |
| D8 | iOS Safari 실기기 핀치·더블탭 확인 | 확인 | 11/18 |
| D9 | ✅ 11-12 PR #51 병합 `6d4b458` — 오픈 사전 점검(감사) 반영: 사이즈 가격 매칭(21×21 25,000원·미등록 사이즈 주문 차단 + 런치 체크 차단 항목)·법적 고지(연락처 전화만·보호책임자 대표 조요한·환불 절차 실제화·위탁/국외 이전/파기)·canonical·공유/선물 noindex·랜딩 사이즈 기본값·PDF 사진 재사용 캐시·리소스 업로드 고아 정리(STATUS §0-37) | 중간 | 11/11~12 |
| D11 | ✅ 11-17 PR #54 `219d404`·#55 `92639c5` — **책등 제목 세로쓰기 기본**(오너 결정): 고객이 입력하면 편집·인쇄 반영, 입력 없으면 비인쇄. 표지 편집기 "책등 제목 (세로쓰기)" 입력칸(세로 박스는 캔버스 클릭 편집이 어려움). 예전 90° 회전 책등은 자동 변환. 운영 실측 완료(STATUS §0-39) | 중간 | 11/17 |
| D10 | ✅ 11-16 PR #53 병합 `48da471` — Chrome 전수 점검(STATUS §0-38)에서 찾은 **인쇄물 결함** 수정: 편집기가 빈 캡션의 안내 문구("여기에 글을 입력하세요"·"뒷표지 캡션")를 실제 텍스트로 저장해 PDF 에 회색으로 찍히던 문제. 이미 잘못 저장된 문서도 PDF·미리보기에서 빈 칸 처리 | 중간 | 11/16 |

**오픈 주간**

| 날짜 | 할 일 |
|---|---|
| 11/14~15(주말) | 버퍼 — 개발 지연분 흡수 |
| 11/16(월) | 코드 프리즈 · 전체 회귀(§8) |
| 11/17(화) | 라이브 키 반영 확인 → **실결제 소액 1건 → 관리자 "전액 환불" 리허설** · 메일 발송 · 카카오 왕복 |
| 11/18(수) | 실물 인쇄물 확인 · iOS 실기기 · `e2e:auth` · **GO/NO-GO 판정** |
| 11/19(목) | 운영 리허설(제작 시작 → 송장 → 배송 완료 · 환불) · 랜딩 문구 최종 · 런치 체크 카드 차단 0 확인 |
| 11/20(금) | **오픈** — 배포 동결, 하루 3회 런치 체크·cron `queued`·Vercel 로그 확인. 금요일 오픈이라 주말 고객 응대 담당 지정 |

**오너 체크리스트 — 토스 라이브 전환 (O1, 2026-11-11 점검 결과)**

코드에는 테스트/라이브 분기·하드코딩이 없다. 환경변수 2개(`TOSS_SECRET_KEY`, `NEXT_PUBLIC_TOSS_CLIENT_KEY` — 후자는 빌드 시 번들에 들어가므로 **교체 후 재배포 필수**)만 바꾸면 된다. SDK 는 v1 `requestPayment("카드")` 라 **"API 개별 연동 키"(ck/sk)** 를 쓴다 — 결제위젯 키(gck/gsk)는 동작하지 않을 가능성이 높다(공식 문서 재확인).

1. 토스 개발자센터에서 라이브 심사가 끝난 **100p용 상점·MID** 선택(더스토리지 printy용 MID 사용 금지).
2. 그 상점의 "API 개별 연동 키" `live_ck_…`·`live_sk_…` 확인 — 두 키가 같은 상점 것인지 확인.
3. 전환 **전에** `/admin/orders` 에서 테스트 키로 결제된 paid 주문 확인 → 있으면 테스트 키가 살아 있을 때 "전액 환불"로 정리(전환 후에는 환불 API 가 결제를 못 찾는다).
4. Vercel env **Production 만** 두 키를 라이브 값으로. Preview 는 운영 DB 를 공유하므로 정책 결정 필요(테스트 키 유지 시 테스트 주문이 운영 DB 에 섞임).
5. Production 재배포(가능하면 빌드 캐시 없이).
6. `/admin` 런치 체크 카드 토스 "정상" 확인 — 이 카드는 키 존재만 본다, 라이브 여부는 7~8단계로 확인.
7. 웹훅 **라이브** 탭에 `https://<운영 도메인>/api/payments/webhook` 등록(기존과 같은 이벤트).
8. `/admin/discounts` 에서 1회용 정액 할인 코드 생성(결제 금액 약 1,000원).
9. 실카드 소액 결제(`/upload` → 편집 → 주문서 할인 적용 → 결제) — 결제창에 테스트 표시 없음, iOS Safari 1건 포함 콘솔 CSP 오류 없음.
10. success 화면·`/mypage/orders/<id>` "결제 완료"·토스 상점관리자 결제내역 확인. 이 결제로 PDF·Storige 업로드·메일 큐가 돈다 — **인쇄소 발주 금지**.
11. `/admin/orders/<id>` **"전액 환불"**(상태만 기록 아님) — 미리보기 금액 확인 후 실행.
12. "환불됨"·토스 "취소 완료"·할인 코드 사용 횟수 복원·웹훅 도착 후 상태 불변(Vercel 로그) 확인.
13. 할인 코드 비활성화 · 결과를 위 O1 행에 기록.

**오너 체크리스트 — 도메인 전환 (O5 에서 자체 도메인을 고를 경우)**

코드 변경은 없고 `NEXT_PUBLIC_APP_URL` 교체 + 재빌드로 끝난다(metadataBase·canonical·robots·sitemap·공유·선물·추천 링크가 전부 이 값을 쓴다). 도메인을 바꾸면 기존 로그인 세션은 이어지지 않는다(고객 1회 재로그인).

1. Vercel → Domains 에 추가 + DNS(A/CNAME) + 인증서 확인.
2. 새 도메인을 Primary, `100pbooks.vercel.app` → 새 도메인 **308 리다이렉트**(발송된 공유·선물·추천 링크 보존).
3. `NEXT_PUBLIC_APP_URL=https://<새 도메인>`(끝 슬래시 없음) — Production, Preview 는 정책대로.
4. Production 재배포.
5. Supabase → Auth → URL Configuration: Site URL 교체, Redirect URLs 에 `https://<새 도메인>/api/auth/callback`·`https://<새 도메인>/**` 추가(전환 기간 기존 항목 유지).
6. Supabase → Auth → SMTP: Custom SMTP(예: Resend SMTP) 설정 확인 — 비밀번호 재설정 메일.
7. 카카오 Developers → Web 사이트 도메인에 추가(Redirect URI 는 Supabase 콜백이라 그대로).
8. 토스 웹훅(라이브) URL 교체·추가, 라이브 심사 신청서 사이트 URL 과 일치.
9. Resend 에 새 도메인(또는 발신 서브도메인) + SPF/DKIM/DMARC → Verified 후 `EMAIL_FROM` 설정·재배포.
10. `robots.txt`·`sitemap.xml` 호스트, 홈 `og:url`·canonical 이 새 도메인인지 확인.
11. 시크릿 창: 이메일 로그인 · 비밀번호 재설정 링크 · 카카오 왕복 · 선물 링크 복사 URL.
12. 런북 §1(웹훅 URL)·`supabase/config.toml` 도메인 갱신을 개발에 요청.

**오너·법률 확인 항목 (2026-11-11 점검 — 코드 밖, 11/18 GO/NO-GO 전)**

| 항목 | 할 일 |
|---|---|
| 랜딩 사이즈 카드 | ✅ 11-12 운영 홈에 A5 148×210·145×145·210×210 노출 확인(CMS 덮어쓴 값 없음). 이후 CMS 에서 바꾸면 그 값이 우선 |
| 🔴 21×21 책등 두께 | **11-16 실측: 12쪽 책의 책등이 12.00mm 로 계산됨**(A5·14.5 는 0.090mm/쪽, 21×21 만 1.000). 100쪽이면 100mm — 표지 PDF 가 틀어진다. `/admin/book-sizes` 에서 인쇄소 사양 값으로 수정(오너) |
| ~~책등 제목~~ | ✅ 11-17 오너 결정·반영(D11): 세로쓰기 기본, 고객 입력 시에만 인쇄, 입력 없으면 비인쇄 |
| 비밀번호 재설정 메일 | Supabase 기본 메일은 운영용 아님(발송 제한) → Custom SMTP 설정 여부 확인 |
| 개인정보 처리방침 | 국외 이전(Supabase·Vercel·Resend 등)·Storige 를 위탁/제3자 중 무엇으로 볼지 법률 검토. 인쇄·배송 협력업체는 계약 시 상호 고지 |
| 약관 변경 공지 | 시행일 2026-11-20. 기존 가입자에게 불리한 변경이면 약관상 30일 전 공지 조항과 충돌 가능 — 법률 확인 |
| 푸터 표시 항목 · 만 14세 미만 | 전자우편·호스팅 제공자 표기 필요 여부, 만 14세 미만 가입 확인 필요 여부 — 법률 확인 |
| 로그인 전 가격 노출 | 지금은 주문서에서만 가격이 보인다 — 토스 카드사 심사 기준을 심사 담당자에게 확인 |
| 리소스 버킷 제한 | ✅ 12-08 `docs/sql/resources-bucket-limits.sql` 운영 적용 · 폰트 업로드 통과 · 비허용 MIME 415 거부. 롤백은 파일의 3번 |
| 리소스 고아 정리 첫 실행 | ✅ 12-08 운영 dryRun — `resources` ok·scanned 1·orphans 0(§12). 정식 삭제는 매일 20:00 UTC 자동 실행에 맡김 |
| OG 이미지 | ✅ PR #61 — `app/opengraph-image.png`·`twitter-image.png`(재생성 `pnpm gen-og`) |

**NO-GO 조건**: 라이브 키 미반영 · 실결제/환불 리허설 실패 · 실물 인쇄 품질 불합격 · 런치 체크 차단 항목 존재.
**오픈 후(11/23~)**: ~~UX P8(환불 신청·배송 타임라인)~~(✅ 12-17 PR #66, STATUS §0-44) · ~~P13(업로드 큐 상향)~~(✅ 12-18 PR #69, STATUS §0-47) · ~~P11 · P14~~(✅ 12-17 PR #68, STATUS §0-46) · 인쇄 자동 발주 1단계 · 에러 추적(오너 보류 중) · staging Supabase → `e2e:auth` CI 편입 · Tailwind 4 · canvas 1.1(O2 결과).

---

## §0. ✅ 보안 마이그레이션 0031 — 적용 완료 (2026-08-11)

2026-08-09 오픈 전 감사에서 **실측으로 확인된** 두 구멍을 닫는다.

1. **포인트 RPC 가 anon 에게 열려 있었다.** SECURITY DEFINER 함수 대부분이
   `grant execute ... to service_role` 만 하고 선행 `revoke` 를 빠뜨려, Postgres 기본값인
   PUBLIC EXECUTE 가 살아 있었다. 실측: 공개 anon 키로
   `POST /rest/v1/rpc/deduct_user_points_v2` 호출 시 권한 거부가 아니라 `-1` 이 돌아왔다
   (= 함수가 실제로 실행됨). 같은 패턴의 `add_user_points_v2` 로 **누구나 자기 계정에
   포인트를 무한 발급**할 수 있었고, 1P=1원이라 그대로 결제 금액이 깎인다.
2. **토큰 테이블이 전체 공개 SELECT 였다.** `share_tokens`(anon 포함)·`gifts`(로그인 시)에
   `using (true)` 정책이 있어 전체 토큰 덤프가 가능했다. 선물은 토큰 소지자가 수령하므로
   **결제 완료된 포토북을 제3자가 가로챌** 수 있는 구조였다.
   (실측 시점에 두 테이블은 0행이라 실제 유출은 없었다. 공유·선물을 쓰기 시작하면 열린다.)

**2026-08-11 운영 DB 에 적용 완료. 아래는 기록용이다**(스테이징 등 다른 환경에 재적용할 때 사용).
Supabase 대시보드 → SQL Editor, **상단이 `100p_books / PRODUCTION` 인지 먼저 확인** 후
`supabase/migrations/0031_tighten_public_grants.sql` 전체를 붙여넣고 Run.
`locked down: public.xxx(...)` NOTICE 가 함수 수만큼 출력되면 정상이다.

### 적용 후 실측 결과 (2026-08-11)

| 확인 | 결과 |
|---|---|
| anon → `deduct_user_points_v2` | `42501 permission denied` (적용 전에는 `-1` = 실행됨) |
| anon → `add_user_points_v2` | `42501 permission denied` — **포인트 무한 발급 경로 차단** |
| anon → 그 외 SECURITY DEFINER 5종 | `PGRST202` (스키마에서 노출 자체가 사라짐) |
| anon → `is_admin()` | `false` — 제외 대상이라 **정상 동작**(RLS 정책 22곳 안전) |
| anon → `lookup_referral_code()` | `null` — 의도적 공개 유지 |
| service_role → `deduct_user_points_v2` | `-1` — 앱 경로 **정상** |
| 골든 플로우 E2E(운영 DB) | 2 passed — 로그인→업로드→편집→표지→주문서 전 구간 정상 |

재확인용 커맨드 (`<ref>`/`<anon>` 은 프로젝트 값):
```bash
curl -s -X POST "https://<ref>.supabase.co/rest/v1/rpc/deduct_user_points_v2" \
  -H "apikey: <anon>" -H "Authorization: Bearer <anon>" -H "Content-Type: application/json" \
  -d '{"p_user_id":"00000000-0000-0000-0000-000000000000","p_amount":1,"p_reason":"probe","p_ref_type":null,"p_ref_id":null,"p_memo":"probe"}'
```
`-1` 이 아니라 **권한 거부(42501/PGRST202)** 가 나와야 정상이다.

앱 영향 없음: 모든 RPC 호출이 service_role 이고, 두 토큰 테이블 조회도 전부 service_role 이다.
`is_admin()`(RLS 정책 22곳에서 사용)과 `lookup_referral_code()`(의도적 공개)는 제외했다.

---

## §1. 토스페이먼츠 — 키 확인 + 웹훅 URL 등록

**a) 라이브 키 확인 (1분)** — Vercel env 의 `TOSS_SECRET_KEY` 가 `live_sk_...` 인지 확인.
`test_sk_...` 면 실결제가 안 된다. 토스 상점 심사가 끝났다면 라이브 키로 교체.

**b) 웹훅 URL 등록 (1분)** — 토스 개발자센터 → 웹훅 → 엔드포인트 추가:

```
https://100pbooks.vercel.app/api/payments/webhook
```

> 2026-11-07 현황: 운영 키는 "개발 연동 체험 상점" **테스트** 키(오너 확인) → 그 상점 테스트 단계에 `100pbooks` 웹훅 등록 완료.
> 실결제 전환(라이브 키) 시 라이브 키를 발급한 상점·MID 의 **라이브** 탭에 같은 URL·이벤트로 다시 등록한다. 더스토리지 상점의 MID(`pa_jumbok42vl`·`printy14cj`)는 printy 용이므로 쓰지 않는다.

헤더/시크릿 설정은 **없다**(코드가 paymentKey 재조회 4겹 검증으로 진위 확인 — `ee261d8`).
등록하지 않으면: 토스 콘솔에서 직접 취소/환불한 건이 앱에 자동 반영되지 않아
관리자 콘솔에서 수동 전이해야 한다(데이터 유실은 아님).

## §2. 콘텐츠 리소스 — 폰트는 완료, 나머지는 선택

- **인쇄용 한글 폰트: 완료.** Pretendard(variable woff2, OFL)가 `resources`에 시딩됐고
  실코드 경로(`registerProjectFonts`)로 다운로드→등록→한글 렌더까지 검증 완료.
- (선택) 폰트 추가·클립아트·배경: `/admin/resources` 에서 업로드.
  현재 클립아트/배경은 0종 — 에디터 팔레트에 "표시할 리소스가 없어요"로 표시될 뿐
  사진+텍스트 편집은 전부 정상이다. 상품성 강화용이지 차단 아님.

## §3. 이메일 발송 (Resend) — 알림 메일 6종 활성화

미설정이어도 기능은 전부 동작한다. 메일만 안 나가는데, **큐는 보존된다** —
잡이 `pending` 으로 쌓여 있다가 키를 등록하는 순간 다음 cron(5분)에
그동안 밀린 주문 확인·배송 알림까지 순서대로 자동 발송된다.
대기량은 `GET /api/cron/process-emails` 응답의 `{ deferred: true, queued: N }` 으로 확인.

1. resend.com → API Keys → **Sending access** 키 발급
2. (권장) 도메인 인증 SPF/DKIM/DMARC — 미인증이면 `onboarding@resend.dev`로 테스트만 가능
3. Vercel env(Production+Preview): `RESEND_API_KEY`, `EMAIL_FROM`(인증 도메인과 일치)
4. 확인: 재배포 후 `/admin` 런치 체크가 "정상"으로 바뀌고,
   `GET /api/cron/process-emails` 호출 시 `{ sent: N }`

상세 절차: `CLAUDE.local.md` §이메일.
예외 하나 — 2026-08-08 이전(큐 보존 도입 전)에 `cancelled` 로 종결된 잡은 되살아나지 않는다.
필요하면 `/admin/emails` 에서 개별 재시도.

## §4. Rate limit (Upstash Redis) — 스팸/남용 방어

미설정 시 가입·업로드·후기·탈퇴 속도 제한이 전면 해제(fail-open) 상태로 동작한다.

1. Vercel 대시보드 → Storage/Marketplace → **Upstash Redis** 구독(무료 티어 있음) → 프로젝트 연결
2. `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN` 자동 주입 확인 (수동이면 Prod+Preview 둘 다)
3. 확인: 재배포 후 가입 11회 반복 → 11번째 `429 RATE_LIMITED`

## §5. 카카오 로그인 — 콘솔 설정 후 스위치 켜기

**현재 카카오 버튼은 자동 숨김 상태다**(프로바이더 미설정 → 죽은 버튼 노출 방지,
`NEXT_PUBLIC_KAKAO_ENABLED` 게이트). 이메일 가입/로그인은 정상 동작.

1. Kakao Developers 앱 생성 → REST API 키 + Client Secret 발급 (`CLAUDE.local.md` §카카오 상세)
2. Supabase 대시보드 → Authentication → Providers → Kakao ON + 키 입력
3. Supabase가 보여주는 Callback URL 을 카카오 콘솔 Redirect URI 에 그대로 등록
4. Vercel env: `NEXT_PUBLIC_KAKAO_ENABLED=1` (Production+Preview) → 재배포 시 버튼 노출
5. 확인: 시크릿 창에서 `/login` → 카카오 버튼 → 동의 → 로그인 완료

## §6. 마이그레이션 0030 — ✅ 적용 완료 (2026-08-09)

운영 DB 에 적용됐다. 아래는 기록용 — 다른 환경(스테이징 등)에 재적용할 때만 쓴다.
Supabase 대시보드 → SQL Editor, **상단이 `100p_books / PRODUCTION` 인지 먼저 확인**
(다른 프로젝트면 `42P01 relation does not exist`):

```sql
-- book_completed 프로젝트당 1회 멱등화 (0030)
delete from public.funnel_events dup
 using public.funnel_events keep
 where dup.event = 'book_completed'
   and keep.event = 'book_completed'
   and dup.project_id is not null
   and dup.project_id = keep.project_id
   and (dup.created_at, dup.id) > (keep.created_at, keep.id);

create unique index if not exists uq_funnel_book_completed_once
  on public.funnel_events (project_id, event)
  where event = 'book_completed';
```

적용 전 데이터는 `book_completed` 가 표지 저장마다 중복 기록돼 있으므로,
퍼널 전환율을 읽을 때 적용 시점(2026-08-09) 이전 구간은 분자가 부풀어 있다는 점을 감안할 것.

## §7. Storige측 통지 전달 (붙여넣기 1회)

**보낼 것(미전달) — `docs/STORIGE-NOTICE.md` 하나. 붙여넣기 1회로 끝난다.**

2026-07-21 자 통지(계약 동결 요청)와 2026-08-24 자 통지(사용 경로 공유)를 한 장으로 합쳤다.
담긴 것: 우리가 실제 호출하는 8개 경로(API 7 + R2 직결 PUT) · 쓰지 않는 것(edit-sessions 계열
전부) · **변경 시 사전 통지가 필요한 계약 6가지** · FROZEN_ROUTES 등재와 검증 result 골든 spec
요청(2026-07-21 조사 기준이라 "이미 반영됐으면 넘어가 달라"고 명시) · 우리 쪽 대응 완료 현황.

가장 중요한 한 줄: **presign `uploadUrl` 호스트 화이트리스트**
(`r2.cloudflarestorage.com` / `amazonaws.com`) — Storige 가 스토리지 백엔드를 옮기면 우리
업로드가 전면 차단된다. 이것만은 사전 통지가 꼭 필요하다.

전달 후 이 항목을 지울 것.

**받은 것(조치 불요)** — 2026-08-24 Storige 운영 통지, 2026-08-23 프로덕션 반영:
회원 세션 API(`/api/edit-sessions` 상세·수정·완료·삭제·버전·목록·보관함)에 shop-session JWT
`siteId` ↔ 세션 `siteId` 대조가 확장됐고, 임베드 편집기 `editor.saved` 에 `EDITOR_BUSY` 응답이 추가됐다.
**우리 연동은 무영향 — 코드로 검증했다(2026-08-24)**:
- 우리가 호출하는 Storige 엔드포인트는 7개뿐이고, 전부 `/external` 계열이거나 `@Public` 이다 —
  `files/upload/external` · `files/{id}/complete` · `files/{id}/download/external` ·
  `files/{id}/external`(DELETE) [편집기 키] · `worker-jobs/validate/external` ·
  `worker-jobs/external/{jobId}` [워커 키] · `files/presigned-upload-public` [@Public, 키 없음].
  회원 세션 JWT 라우트는 하나도 없다.
- 레포 전체에서 `edit-sessions` · `shop-session` · `siteId` · `/embed` · `editor.saved` 는 **0건**.
- Storige 가이드 §1.5 도 "게스트 세션 저장·`compose-mixed`·**`/external`(X-API-Key) 경로는
  기존 격리 규칙 그대로이며 이번 확장의 영향이 없다**"고 명시한다.
- 참고: 통지문은 우리가 `/edit-sessions/external` 도 쓴다고 봤지만 실제로는 사용하지 않는다
  (Storige 측이 파악한 연동 범위가 실제보다 넓다 — 무영향 결론에는 영향 없음).
- 향후 임베드 편집기나 shop-session JWT 회원 라우트를 도입할 때만 가이드 §1.5·§3.2 를 볼 것.

## §8. 릴리스 전 최종 확인 (로컬 1회, 5분)

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm test:pdf && pnpm build
```

```bash
PLAYWRIGHT_BASE_URL=https://100pbooks.vercel.app pnpm e2e
pnpm test:a11y
```

```bash
pnpm e2e:auth
```

**최신 실행 2026-12-07** (`main` = `2c25303`, 운영 배포본, Node 26.13.1 — D17): typecheck 0 · lint 0/0 · vitest 111파일 1,738 / 1 skip · test:pdf 5 · 운영 e2e 12 · a11y 25(+1 skip, 로컬 dev 대상) · build 성공 · `e2e:auth` **5 passed**(운영 URL, 1.8분 — 정리: 프로젝트 2건·스토리지 12개 삭제).
Playwright 버전이 바뀐 뒤에는 `pnpm exec playwright install chromium` 을 먼저 실행한다(미설치 시 전 테스트가 `Executable doesn't exist` 로 실패).

**이전 실행 2026-11-07** (`main` = `c001e86`, 운영 배포본): typecheck 0 · lint 0/0 · vitest 91파일 1,537 / 1 skip · test:pdf 5 · 운영 e2e 12 · a11y 25(+1 skip) ·
build 성공 · `e2e:auth` **5 passed**(STATUS §0-30).

**2026-09-21 기준선** (`main` = `4346c0b`, Next 16 전환 후): typecheck 0 ·
lint **0 error / 41 warning**(38건이 `react-hooks` v7 신규 규칙 — 전환 방침상 warn 유지) ·
vitest **78 파일 / 1,371 passed / 1 skipped**(`2d403ae` 에서는 82 파일 / 1,427) · `test:pdf` 4 케이스 · e2e 12 · a11y 25 ·
build 성공(Turbopack) · `e2e:auth` **5 passed**(골든 플로우 2 + 편집 무결성 3 — 운영 URL 실측.
`bacadc1`·`34a5897`·`4346c0b` 세 배포본에서 각각 통과. **2026-10-12 운영 배포본(코드 `2360f3c`, 10-05 변경분 포함)에서도 5 passed** — STATUS §0-22).

(`e2e:auth` 는 **운영 Supabase** 에 임시 계정·프로젝트를 만들어 업로드→편집→표지→주문서까지
실제로 돌리고 `afterAll` 에서 정리한다. CI 에는 넣지 않는다.
포트 3000 에 옛 dev 서버가 있으면 먼저 `lsof -ti:3000` 으로 정리.)

---

## §9. 마이그레이션 `0033` — 결제 크레딧 선점 (✅ 2026-09-28 적용 완료)

**무엇을 고치나** — 지금은 포인트·할인 차감이 토스 캡처 **뒤에** 일어난다. 그래서 한 사용자가
서로 다른 두 주문을 동시에 confirm 하면 **같은 포인트·할인코드가 두 번 쓰일 수 있다**(SEC-7).
`0033` 은 캡처 **전에** 선점하고 승인 실패·금액 불일치 시 해제하는 `reserve`/`release` RPC를 만든다
(service_role 전용).

> ✅ **2026-09-28 재적용으로 반영 확인**(`verify-0033.ts`: service `NOT_FOUND`, anon `42501`, 신규 컬럼 존재 — STATUS §0-14).
> 09-24 1차 시도는 반영되지 않았다. 아래는 다른 환경에 다시 적용할 때의 체크리스트다:
> ① 주소에 `/project/vprifnztvlduhpuwgdau/` ② 에디터에 **선택 영역 없이** Run ③ "destructive operation" **확인창에서 확인**
> (퍼널 중복 정리 `DELETE` 때문에 뜬다) ④ 결과 패널에 오류가 없는지. 적용 후 **한 줄 확인**(기대 `2 / true / true`):
>
> ```sql
> select (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
>          where n.nspname = 'public' and p.proname in ('reserve_order_credits','release_order_credits')) as fn_count,
>        exists(select 1 from information_schema.columns where table_schema = 'public'
>                and table_name = 'orders' and column_name = 'finalize_started_at') as has_finalize_col,
>        exists(select 1 from pg_indexes where indexname = 'uq_funnel_order_paid_once') as has_index;
> ```
>
> 바깥 검증(개발 머신): `pnpm exec tsx scripts/verify-0033.ts` — 적용됐으면 service 호출이 `NOT_FOUND`, anon 은 오류.

**적용 시점 — 지금 바로.** 짝이 되는 코드는 **이미 배포됐다**(`88163d0`, main `34a5897`).
미적용이어도 코드는 기존 경로(캡처 후 차감)로 폴백하므로 **장애는 없지만**,
그동안 SEC-7 이중 사용 창이 열려 있다.
`0032` 와는 독립이며, 어느 쪽을 먼저 적용해도 최종 결과가 같다는 것을 로컬 하네스에서 확인했다.

**절차**

1. Supabase 대시보드 → SQL Editor. **상단이 `100p_books / PRODUCTION` 인지 먼저 확인**
   (다른 프로젝트면 `42P01 relation does not exist`).
2. `supabase/migrations/0033_payment_credit_reservation.sql` 전체를 붙여넣고 Run.
   재실행 안전하다(같은 파일을 두 번 돌려도 된다).
3. 확인 — 다음이 각각 1행이면 정상이다.

```sql
-- 기대: 2행 (reserve_order_credits / release_order_credits, 둘 다 security_definer = true)
select p.proname,
       pg_get_function_identity_arguments(p.oid) as args,
       p.prosecdef                               as security_definer
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public'
   and p.proname in ('reserve_order_credits', 'release_order_credits')
 order by p.proname;

-- anon/authenticated/PUBLIC 에 EXECUTE 가 남아 있지 않아야 한다. 기대: 0 rows.
-- (0031 의 교훈 — SECURITY DEFINER 는 revoke-then-grant. 0033 파일에 이미 들어 있다.)
select p.proname,
       case when acl.grantee = 0 then 'PUBLIC'
            else pg_get_userbyid(acl.grantee) end as grantee
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  cross join lateral aclexplode(p.proacl) as acl
 where n.nspname = 'public'
   and p.proname in ('reserve_order_credits', 'release_order_credits')
   and acl.privilege_type = 'EXECUTE'
   and (acl.grantee = 0 or pg_get_userbyid(acl.grantee) in ('anon', 'authenticated'));
```

**로컬 검증 근거** — PGlite(PostgreSQL 18.3) 하네스에서 `0001~0031` + `0033` 적용·재적용 후
`reserve`/`release` 동작 대조 70건을 포함해 **295 PASS / FAIL 0**.
`reserve` 의 금액 비교가 NULL 이면 검사를 건너뛰던 버그는 이 검증에서 발견해 고쳤다(`b47834c`).

---

## §10. 마이그레이션 `0032` — 클라이언트 직접 쓰기 봉쇄 (✅ 2026-09-28 적용 완료)

**무엇을 고치나** — 로그인 사용자는 공개 anon 키 + 자기 JWT 로 PostgREST 를 직접 호출할 수 있다.
0002 의 `profiles_update_self` 는 `auth.uid() = id` 만 보고 **컬럼 제한이 없어서**, 자기
`profiles.role` 을 `'admin'` 으로 바꾸거나(`is_admin()` 이 이 값을 읽는다) `deleted_at` 을
되돌려 탈퇴 가드를 풀 수 있는 구조였다. 같은 부류의 "소유자 전체 쓰기" 표면도 함께 닫는다:
`gifts`(남의 주문으로 gift 생성 후 수령), `attendances`(과거 날짜 삽입으로 보너스 편취),
`review_likes`, `photos` INSERT/UPDATE(`storage_key` 를 타인 경로로), `reviews`,
그리고 사진 버킷의 사용자 직접 storage 쓰기.

> ⚠️ **`0032` 는 앞으로의 직접 쓰기를 막을 뿐, 이미 만들어진 부정 행은 되돌리지 않는다.**
> 그래서 precheck 를 먼저 돌려야 한다.

**절차 — 순서를 지킬 것**

1. **precheck** — 먼저 **`docs/sql/0032-precheck-summary.sql`** 을 한 번 실행해 요약표(33행: 점검·값·기대)를 본다
   (SQL Editor 는 여러 문장을 한 번에 돌리면 **마지막 결과만** 보여 주므로 29개 쿼리를 하나씩 돌리는 대신).
   각 칸 주석의 기대와 다른 칸만 `docs/sql/0032-precheck.sql` 의 해당 섹션을 **따로 선택해** 실행한다.
   전부 SELECT 라 데이터를 바꾸지 않는다.
   - `[11](c)` 는 2026-06-23(`52e80a6`) 이전 사진 행이 **구 기록 방식**(클라 파일 크기를 `size_bytes` 에 기록)
     때문에 크기 불일치로 나온다(09-28 운영 53행). 요약의 `c11c_suspicious = 0` 이고 `c11c_newest` 가
     06-23 이전이면 오탐이다.
   - `[1-c]` 의 `is_admin()` 관리자 전용 정책 4개(book_sizes·resources·site_content·discount_codes, 운영 21행)는
     범위 밖 표면이 아니다 — `is_admin()` 이 읽는 `profiles.role` 을 0032 가 잠그므로 함께 안전해진다(`c1_admin_only`).
   - `[1]`~`[2]`: 지금 실제로 열려 있는 쓰기 표면 전수(0032 범위 밖에 더 열린 게 있는지도 본다).
   - `[3]`~`[11]`: **악용 흔적** — 권한 상승(`profiles.role='admin'`) · 탈퇴 가드 우회 ·
     선물 IDOR · 출석 편취 · `likes_count` 불일치 · `photos` 키 바꿔치기 ·
     `reviews` 직접 쓰기 · reviews 버킷 직접 업로드 · 사진 원본 객체 바꿔치기/직접 삭제.
   - **`[3]`~`[11]` 에서 1건이라도 나오면 적용과 별개로 개별 시정이 필요하다.**
     파일 안에 조치 템플릿이 주석으로 들어 있다 — 결과를 검토한 뒤 운영자가 따로 실행한다.
     특히 `[3]`(role 상승)과 `[11]`(사진 원본 바꿔치기)은 적용 **전에** 처리할 것.
2. **적용** — `supabase/migrations/0032_lock_client_writes.sql` 전체를 붙여넣고 Run.
   revoke-then-grant 구조라 재실행 안전하다.
3. **postcheck** — 먼저 **`docs/sql/0032-postcheck-summary.sql`** 을 한 번 실행한다(27행 · `pass` 컬럼, **전부 true** 면 통과).
   false 인 행만 `docs/sql/0032-postcheck.sql` 의 해당 섹션(note 의 `[n]`)을 따로 실행해 본다.
   바깥 검증: `pnpm exec tsx scripts/verify-0032.ts` — anon·임시 계정 JWT 의 PostgREST 쓰기가 전부 `42501` 이면 통과
   (2026-09-28 운영 12/12 PASS). 원문 섹션 요지:
   - `[1]` 대상 테이블 쓰기 권한 0 rows(단 `photos` DELETE 는 의도적으로 남긴다)
   - `[3]` `profiles` 민감 컬럼 가드 트리거 존재
   - `[4]` `0031` 이 회귀하지 않았는지
   - `[7]`·`[8]` reviews·photo 버킷의 사용자 세션 storage 정책 제거 확인
   - `[8-스모크]` 적용 직후 **앱 경로 1회 확인** — 사진 업로드 1장이 정상 완료되는지.
4. 적용 후 `/admin` 과 후기 작성·사진 업로드·선물 수령을 한 번씩 눌러 앱 경로가 살아 있는지 본다.

**로컬 검증 근거** — PGlite(PostgreSQL 18.3) 하네스에서 `0001~0031` + `0033` + `0032` 를
적용·재적용하고 동작까지 확인: **295 PASS / FAIL 0**. 포함된 확인 —
사용자 직접 업로드 `42501` 거부 · service_role 업로드 허용 · anon `photos` DELETE `42501` ·
적용 전 공격 재현 10건이 적용 후 전부 차단 · `0032→0033` 과 `0033→0032` 의 최종 카탈로그 동일.

---

## §11. ✅ QA-1 피해 조회 (읽기 전용) — 되돌리기 후 빈 문서 자동저장

> ✅ **2026-09-28 운영 조회 — 피해 없음**: `empty_pages=0` · `empty_covers=0` · `paid_orders_affected=0`
> (2026-08-08 이후 0객체 저장 내지·표지 없음, 결제 주문 영향 없음). 추가 조치 불필요.

**무슨 일이 있었나** — fabric 6.9.1 의 `canvas.toJSON()` 이 인자를 무시해 히스토리 스냅샷에서
객체 태그가 빠졌고, **되돌리기/다시실행 뒤 자동저장이 페이지·표지를 0객체로 덮어썼다.**
화면에는 그대로 보이고 라벨은 "저장됨"이라 사용자가 알아차리기 어렵다.
노출 구간은 undo 가 실제로 동작하기 시작한 2026-08-08 ~ 수정 배포(2026-09-17) 다.
수정은 운영 반영 완료(`0f2b77d`) + 회귀 E2E 고정(`bacadc1`).

**남은 일은 이미 발생한 피해 확인이다.** 아래는 전부 SELECT 다.
Supabase SQL Editor 상단이 **`100p_books / PRODUCTION`** 인지 먼저 확인할 것.

```sql
-- 1) 객체 0개로 저장된 내지 페이지
--    (같은 프로젝트에 사진이 있는데 빈 페이지인 경우가 의심 대상)
select pg.project_id,
       pg.id          as page_id,
       pg.page_no,
       pg.updated_at,
       (select count(*) from public.photos ph where ph.project_id = pg.project_id) as project_photos
  from public.pages pg
 where pg.updated_at >= '2026-08-08'
   and pg.fabric_json is not null
   and jsonb_array_length(coalesce(pg.fabric_json -> 'objects', '[]'::jsonb)) = 0
 order by pg.updated_at desc;
```

```sql
-- 2) 객체 0개로 저장된 표지
select pr.id as project_id, pr.title, pr.status, pr.updated_at
  from public.projects pr
 where pr.updated_at >= '2026-08-08'
   and pr.cover_json is not null
   and jsonb_array_length(coalesce(pr.cover_json -> 'objects', '[]'::jsonb)) = 0
 order by pr.updated_at desc;
```

```sql
-- 3) 위 프로젝트 중 이미 결제(주문)된 건 — 빈 내지·표지가 인쇄로 넘어갔는지
select o.id as order_id, o.status, o.paid_at, o.project_id
  from public.orders o
 where o.status not in ('pending', 'cancelled')
   and (
     exists (select 1 from public.pages pg
              where pg.project_id = o.project_id
                and pg.fabric_json is not null
                and jsonb_array_length(coalesce(pg.fabric_json -> 'objects', '[]'::jsonb)) = 0)
     or exists (select 1 from public.projects pr
                 where pr.id = o.project_id
                   and pr.cover_json is not null
                   and jsonb_array_length(coalesce(pr.cover_json -> 'objects', '[]'::jsonb)) = 0)
   );
```

**결과를 읽는 법**

- 1)·2) 가 0행이면 피해 없음 — 여기서 끝이다.
- 행이 나오면 해당 사용자에게 알리고 재편집을 안내한다.
  **빈 페이지는 자동으로 복구되지 않는다**(옛 내용이 남아 있지 않다).
- 3) 에 행이 나오면 **이미 인쇄 단계로 넘어간 건**이다. 주문 상태를 확인하고,
  `in_production` 이전이면 재생성·재편집, 이후면 재인쇄 여부를 판단해야 한다.

---

## §12. 고아 사진 정리 cron 점검 (읽기 전용 dryRun)

> ✅ **2026-12-10 05:00 KST(12-09 20:00 UTC) 자동 실행 로그 — 미등록 객체 회수 완료** — `삭제 resources=1/1 scanned=2 truncated=false` ·
> `photo-originals=0/0 photo-thumbs=0/0 scanned=140 truncated=false`(배포 `dpl_8rvvTiuY9RX7ewL44wTTxygp1dE1`). 후보 2 = Pretendard + 12-08 미등록 객체, 그중 미참조 1개 삭제.

> **2026-12-09 05:00 KST(12-08 20:00 UTC) 자동 실행 로그** — `삭제 resources=0/0 scanned=1 truncated=false` · `photo-originals=0/0 photo-thumbs=0/0 scanned=140`.
> `scanned` 는 버킷 전체가 아니라 **cutoff(24h)를 넘긴 후보 수**다(`lib/admin/resource-orphans.ts`) — 1 = 등록된 Pretendard. 12-08 버킷 제한 확인 때 남은 미등록 객체는
> 12-08 낮(KST) 업로드라 아직 후보가 아니었다. **12-10 05:00 KST 실행 로그에 `resources=1/1` 이 찍히면 회수 완료** — Vercel 런타임 로그에서 `cron/orphan-photos` 검색.

> ✅ **2026-12-08 운영 dryRun(오너 실행, `resources` 버킷 회수 추가 후 첫 확인)** — `resources`: `ok=true` · `scanned=1` · `orphans=0` · `wouldDelete=0` ·
> `truncated=false` · `listCalls=3`. 사진: `scanned=140`(원본 70·썸네일 70) · `orphans=0` · `wouldDelete=0` · `truncated=false` · `listCalls=30` ·
> `cutoffHours=24` · 2.9s. 지울 고아 없음 — 정식 삭제는 자동 실행(매일 20:00 UTC)에 맡긴다.

> ✅ **2026-09-28 운영 실행** — `scanned=114`(원본 57·썸네일 57) · `orphans=0` · `wouldDelete=0` · `truncated=false` ·
> `listCalls=22` · 2.6s. 지울 고아 없음, 참조 판정 정상(`photos` 57행과 일치). 다시 볼 필요는 cron 로그에 삭제가 찍힐 때뿐이다.

`/api/cron/orphan-photos` 는 매일 20:00 UTC 에 24시간 지난 **참조 없는** 사진 객체를 지운다.
`c931801`(09-21)부터 썸네일 버킷(`photo-thumbs`)도 회수 대상이고, 판정은 `photos.storage_key` /
`photos.thumb_key` 실제 참조로만 한다. 09-21~23 자동 실행은 성공(200, 삭제 실패 0건)했지만 그 시점엔
**삭제 건수를 로그에 남기지 않았다** — `2d403ae` 부터는 매 실행 `[cron/orphan-photos] 삭제 …` 한 줄이
Vercel 런타임 로그에 남는다.

남은 규모 확인(삭제하지 않는다). `CRON_SECRET` 은 Vercel → Settings → Environment Variables 에서 확인:

```bash
read -rs CRON_SECRET && curl -s -H "Authorization: Bearer $CRON_SECRET" "https://100pbooks.vercel.app/api/cron/orphan-photos?dryRun=1" | python3 -m json.tool
```

`read -rs` 뒤 값을 붙여넣고 엔터(화면에 표시되지 않음). 응답의 `buckets["photo-originals" | "photo-thumbs"]`
에서 `orphans`·`wouldDelete` 를 본다. `truncated: true` 면 한 번에 다 못 본 것이라 다음 실행이 이어받는다.
401 `UNAUTHORIZED` 는 값이 틀렸거나 자리표시자를 그대로 보낸 경우다.

---

## §13. 개인정보 보관 기간 정리 cron (2026-12-19 추가, PR #74)

`/api/cron/pii-retention` 은 매일 **18:30 UTC(03:30 KST)** 에 돈다(첫 실행 예정 2026-12-20 03:30 KST). 기준은 `lib/privacy/retention.ts`, 방침 문구는 `/privacy` 3절.

| 대상 | 기준 | 가리는 값 | 남기는 값 |
|---|---|---|---|
| `gifts` | 수령(`claimed_at`) 또는 수령 기한(`expires_at`) 후 30일 | `recipient_email` → `redacted@redacted.invalid`, `message` → null | 발신자·주문·상태·일시 |
| `email_jobs` | 생성 후 90일, `sent`·`failed`·`cancelled` 만 | `to_email`(위 주소)·`to_name`·`body_text`·`body_html`·`context` | `template`·`subject`·`status`·`sent_at` |
| `audit_logs` (2026-12-25 추가) | 생성 후 1년 | `ip_address`·`user_agent` → null | 관리자·작업·대상·`details`·일시 |

- **되돌릴 수 없다.** 행은 지우지 않고 값만 바꾼다. 테이블별 한 번에 500행, 남은 분량은 다음 날 이어서 처리한다(응답 `more: true`).
- 가려진 메일은 관리자 화면 재시도가 `EMAIL_REDACTED`(409)로 거절된다 — 정상 동작이다.
- 보관 기간을 바꾸려면 `lib/privacy/retention.ts` 상수와 `/privacy` 문구를 **함께** 고친다(방침과 실제가 어긋나면 안 된다).
  감사 로그는 관리자(직원) 접속 정보라 고객용 `/privacy` 에는 적지 않는다(12-25 대표님 결정 1년).

대상 건수 확인(바꾸지 않는다). `CRON_SECRET` 은 Vercel → Settings → Environment Variables 에서 확인:

```bash
read -rs CRON_SECRET && curl -s -H "Authorization: Bearer $CRON_SECRET" "https://100pbooks.vercel.app/api/cron/pii-retention?dryRun=1" | python3 -m json.tool
```

응답의 `giftsMatched`·`emailJobsMatched`·`auditLogsMatched` 가 다음 실행에서 가릴 건수다. 401 `UNAUTHORIZED` 는 값이 틀린 경우다.

**실행 로그**(2026-12-25 추가): 매 실행 Vercel 런타임 로그에 `[cron/pii-retention] gifts=가림/대상 email_jobs=가림/대상 audit_logs=가림/대상 more=…` 한 줄이 남는다(건수만, 개인정보 없음).
dryRun 이면 `dryRun ` 이 앞에 붙고 가림 수는 0 이다. 실패는 `[cron/pii-retention] 실패 <코드>: <메시지>` warn 한 줄. 런타임 로그에서 `cron/pii-retention` 으로 검색한다.

> 2026-12-19~25 실행분은 이 로그가 생기기 전이라 기록이 없다(로그 검색 0건, 12-25 확인). 그 기간 처리 여부는 dryRun(남은 대상 0 이면 처리됨)으로만 확인할 수 있다.

## §14. 사내 인쇄 작업 지시 대기열 — 마이그레이션 `0035` (2026-12-26 추가)

> 결정 기록: [PRINT-ORDER-DECISIONS.md](PRINT-ORDER-DECISIONS.md). 인쇄는 자사 직접 — 외부 발주 없음.

1. **0035 적용 (대표님)** — Supabase SQL Editor 에 `supabase/migrations/0035_print_jobs.sql` 전체 붙여넣기 → 실행.
   추가 전용(새 테이블 1개)이라 기존 동작은 바뀌지 않는다. 재실행 안전.
2. **적용 확인** — `docs/sql/0035-postcheck.sql` 실행. 기대값은 파일 주석(RLS on · 정책 1개 · anon/authenticated 쓰기 0행 · 인덱스 2 · 트리거 1).
3. **자동 생성 켜기** — Vercel Production 환경변수 `PRINT_JOBS_ENABLED=1` 추가 → 재배포.
   켜기 전에는 "제작 시작"해도 작업 지시가 안 생긴다(대기열의 '작업 지시 없음'에서 직접 만들 수 있음).
   ⚠️ 0035 적용 **전에** 켜지 말 것 — 테이블이 없으면 생성이 실패한다(주문 전이는 그대로 성공, 감사 로그 `printJob.error`).
4. **흐름** — 관리자 "제작 시작"(paid → in_production) → 작업 지시 `대기` + 제작팀(활성 관리자 전원) 메일 →
   `/admin/print-jobs` 에서 작업 지시서 출력(A4) → `접수` → `인쇄 완료` → 주문 화면에서 송장 입력(발송, CJ대한통운·로젠택배).
   - 발송은 대기열의 `인쇄 완료` 줄에서 택배사(CJ대한통운·로젠택배)와 송장번호를 넣어 바로 처리한다(주문 전이와 같은 API — 고객 발송 메일·감사 로그 동일). 그 밖의 택배사는 주문 화면 송장 입력에서.
   - 작업 지시가 `대기`·`접수`면 발송이 409 `PRINT_JOB_NOT_PRINTED` 로 막힌다(인쇄 전 발송 방지). 작업 지시가 없는 주문(플래그 off·0035 적용 전)은 예전처럼 발송된다.
   - 접수·인쇄 완료 상태에서는 PDF 재생성이 409 로 막힌다 → 다시 만들려면 대기열에서 `대기로` 되돌린다.
   - 환불·취소(관리자 전이·관리자 환불·토스 웹훅)되면 작업 지시가 자동 `취소` + 제작팀에 "작업 중지" 메일. 환불은 막지 않는다.
5. **그림자 운영(권장안 B)** — 처음 5건은 종이 작업 지시서와 실제 출력물의 사양(판형·쪽수·수량)을 대조해 STATUS 에 기록.
6. **사양 확정 시** — `lib/print/spec.ts` 의 `PRINT_SPEC_DEFAULTS` 만 고친다(현재 내지 아르떼 160g, 나머지 "확인 필요").
   이미 만든 작업 지시는 만든 시점 사양 스냅샷을 유지한다.
7. **지연 표시·아침 메일** (2026-12-27) — 대기열 줄의 'N일째 · 지연'과 대시보드 지연 수는 `lib/print/aging.ts`
   기준(대기 1 · 접수 2 · 인쇄 완료 1영업일, 주말·관공서 공휴일 제외). 지연이 있으면 `/api/cron/print-overdue` 가
   **평일 08:30 KST** 에 제작팀(활성 관리자 전원)에게 한 통 보낸다 — 공휴일·플래그 off·지연 0건·같은 날 재호출은 건너뜀.
   로그 한 줄 `[cron/print-overdue] overdue=N recipients=M queued=K`(건너뛰면 `skip=사유`).
   **해마다 6월 무렵** 다음 해 월력요항이 나오면 `aging.ts` 의 공휴일 목록·`HOLIDAYS_COVERED_THROUGH` 를 올린다
   (덮인 해 12월부터 `aging.test.ts` 가 실패해 CI 가 알려 준다). 선거일·임시공휴일은 지정될 때 추가.
   묶음 인쇄: 대기열 '대기'·'접수' 칸의 "작업 지시서 한 번에 인쇄" → `/admin/print-jobs/sheets`.

---

## 운영 규칙 (오픈 후 지켜야 할 것)

- **환불은 `/admin` 주문 상세의 "전액 환불" 버튼을 쓴다.**
  버튼이 토스 취소 API 를 호출하고 → 조건부 `refunded` 전이 → 포인트·할인 복원 → 감사 로그 →
  고객 메일까지 한 번에 처리한다. `TOSS_SECRET_KEY` 가 없으면 503 이다.
- **토스 콘솔에서 직접 환불할 때도 전액 취소만.** 부분 취소(`PARTIAL_CANCELED`)는 앱이 의도적으로
  무시한다 — 부분 환불 모델이 없어서 받아들이면 주문이 전액 refunded 로 굳고 포인트·
  할인코드가 **전액** 복원되기 때문이다(금전 손실). 부분 환불이 필요하면 콘솔에서 처리한 뒤
  `/admin` 에서 주문 상태를 손으로 맞춘다.
- **대기(`pending`) 주문은 손대지 않아도 된다.** 결제 이탈 건은 사용자가 재시도하면 같은 주문을
  재사용하고, 24시간 지난 무결제 건은 만료 cron 이 정리한다.
  결제 키가 바인딩된 pending 은 "캡처됐을 수 있는 주문"이라 취소가 거부된다(409).
  **오래 남은 키 바인딩 pending 은 주문 상세의 "결제 상태 확인·수렴" 버튼**으로 정리한다(2026-10-05) —
  토스를 다시 조회해 확정(DONE)·선점 해제(미캡처)·취소(토스 전액 취소됨) 중 하나를 미리 보여주고, 확인하면 실행한다.
  "대기"·"수동" 으로 나오면 실행되지 않는다(진행 중 결제 · 부분 취소 · 식별자 불일치 → 토스 콘솔 확인).
  결제 키로 조회되지 않는 주문은 **키가 묶인 지 30분이 지나야** 해제 대상이 된다.
- **편집 잠금** — 결제된(paid·in_production·shipped·delivered) 주문이 있는 프로젝트는 인쇄물에
  영향을 주는 편집이 막힌다. 사용자 화면은 안내 1회 후 **읽기 전용**으로 바뀐다(자동저장 중단).
  고객이 "수정하고 싶다"고 문의하면 주문 취소·환불 후 편집하도록 안내한다.
- **오픈 직후 며칠은 `/admin` 런치 체크 카드를 매일 확인.** 차단 항목이 0인지, 그리고
  cron 응답(`/api/cron/process-emails`)의 `queued` 가 계속 쌓이고만 있지 않은지 본다.
- **`CRON_SECRET` 을 지우지 말 것.** cron 인증이 fail-closed 라 키가 없으면 메일 발송·출석 리셋·
  보존 정리 등 모든 cron 이 401 로 막힌다(`/admin` 런치 체크의 차단 항목으로 표시된다).

## 오너 결정이 필요한 항목 (기능 트레이드오프)

- ~~**선물 수령에 수신자 이메일 대조를 넣을까?**~~ — ✅ **2026-11-06 오너 결정: 넣지 않는다**(현행 유지 — 링크 보유자 수령). 아래는 판단 근거 기록.
  현재는 `gifts/<token>` 링크를 가진 사람이면
  누구나 수령한다. 0031 로 토큰 덤프 경로는 막았으므로 링크는 이메일 수신자와 발송자만
  알지만, "링크를 전달받은 사람"도 수령할 수 있다는 뜻이기도 하다.
  - 대조를 넣으면: 링크 전달·재전달 수령이 막히고, 카카오 로그인은 이메일 동의가 선택이라
    이메일 없는 계정은 수령 자체가 불가능해진다.
  - 넣지 않으면: 링크가 유출될 경우 제3자 수령이 가능하다.
  - 판단이 서면 `app/api/gifts/[token]/route.ts` 한 곳에 조건 추가로 끝난다.
- ~~**법정 고지 + 고객 문의 창구**~~ — ✅ **2026-11-07 해소**: 통신판매업 신고 완료(오너 확인), 푸터에 **고객센터 02-2273-5131**(11-06)과
  **사업자 정보**(상호 더스토리지 · 대표자 조요한 · 사업자등록번호 274-31-01564 · 통신판매업 신고번호 제 2025-고양덕양구-2782호 · 주소, 공정위 사업자정보확인 링크) 표시 — `components/layout/Footer.tsx` 코드 상수(CMS 편집으로 누락 방지). 이하 기록용 — `/terms`·`/privacy`·`/refund` 는 있으나 전자상거래법상
  사업자 정보 고지(상호·대표자·사업자등록번호·통신판매업 신고번호·주소·연락처)와
  고객 문의 채널이 없다. **사업자 정보와 대표 연락처(또는 채널)를 주시면 코드 작업은 짧다.**
- ~~**에러 추적 서비스 도입**~~ — ⏸ **2026-11-06 오너 결정: 추후 계획으로 보류**(백로그 "관측성" 유지). 이하 기록용 — 지금은 운영 예외를 Vercel 로그 + `digest` 로만 본다(2026-10-05 점검의 hydration 오류·
  챌린지도 브라우저를 직접 열어서야 발견). Sentry 등 서비스와 계정·DSN 을 정해 주시면 연동은 코드 작업이다(백로그 "관측성").
- ~~**랜딩 수치·후기 문구**~~ — ✅ **2026-11-06 오너 결정: 현행 문구 유지.** 이하 기록용 — `/admin/content` 의 "5,000+ 제작·4.9★·후기 3건"이 실제(주문 0·후기 0)와 다르다. 표시 광고 관점에서
  문구를 정해 주시면 CMS 에서 바로 바꾼다(코드 변경 없음, 백로그에도 등재).
- ~~**탈퇴 회원의 주문된 제작 자료 보관 범위**~~ — ✅ **2026-11-06 결정: 현행 유지**(주문·결제 기록 전자상거래법 5년 보존, 미주문 콘텐츠 즉시 파기) +
  탈퇴 완료 전 **최종 안내 모달** 추가 — 문구 "회원 탈퇴 시 사진·작업 중인 포토북 등 데이터는 즉시 삭제되며, 주문·결제 기록은 전자상거래법에 따라 5년간 보관됩니다."
  (오너 원안 "주문정보와 데이터는 즉시 삭제"는 법정 보존 의무·실제 동작과 달라 오너 확인 후 사실 기준 문구로 조정). 이하 기록용 — 현재는 거래기록 보존 목적으로 남긴다
  (미주문 프로젝트·사진·공유 링크는 탈퇴 시 파기). 보관 기간·범위는 오너 정책 결정 사항이다.
- ~~**Dependabot PR 머지 정책**~~ — ✅ 2026-09-30 해소: 열린 PR 0건, ignore 규칙 유효 확인(아래 백로그 행). (이하 기록용)
  `next` 15.5.24 보안 PR 은 **16.3.5 직행 전환으로 해소**됐다.
  지금 열려 있는 것은 actions 메이저, `@napi-rs/canvas` 1.x, `lucide-react` 1.x, `nanoid` 6,
  `typescript` 6, `postcss` 패치, npm-minor-patch 그룹 등이다. **머지 전에
  `.github/dependabot.yml` 의 메이저 ignore 규칙(14/18 기준으로 작성됨)을 16/19 기준으로
  재검토**해야 한다 — 아래 백로그 참조.
- ~~**출석 20일 보너스 과거 미지급분을 소급 지급할까?**~~ — ✅ **2026-11-06 오너 결정: 출석 보너스는 30일 만근만 인정**(10일·20일 보너스 폐지),
  소급 지급은 관리자 `/admin/attendance` 회원별 출석 현황의 **"출석 채우기"(사유 입력 필수)** 로만 한다(STATUS §0-30). 아래 일괄 SQL 소급은 쓰지 않는다. 이하 기록용 — 2026-09-21(`34a5897`) 수정 배포
  **이후부터는 정상 지급**된다. 그 이전에는 중복 판정 버그로 월 보너스(+1,000P)가 사실상
  지급되지 않았다(같은 달 10일 보너스 memo 와 겹쳤다). 수정 자체는 소급 이중 지급을 만들지
  않으므로, **과거분을 채워 줄지는 별도 결정**이다.
  - 대상 조회: `attendances` 에서 월별 20일 이상 출석자 ↔ `point_ledger` 의
    `reason='attendance_bonus'` + `memo = '<YYYY-MM> 월 출석 보너스 (20일+)'` 부재 건.
  - 지급은 `add_user_points_v2(..., 'attendance_bonus', ..., '<YYYY-MM> 월 출석 보너스 (20일+)')`
    로 같은 memo 를 써야 이후 cron 이 중복으로 인식해 두 번 주지 않는다.

## 백로그 (결정 기록 — 서비스 개시와 무관, 요청 시에만 착수)

| 항목 | 현재 상태(감수 중) |
|---|---|
| ✅ Dependabot 알림 — **열린 것 0건** (2026-12-08 판정, 12-15 #63·#64 로 5건, 12-16 #65 로 2건 해소) | ✅ **2026-12-16 3단계: PR #65 `86a6aa9` — 송장 Excel 의 exceljs 제거, fflate 로 xlsx 직접 조립(STATUS §0-43). #116·#119 fixed → 열린 알림 0건.** ✅ **2026-12-15 1단계: PR #63(#62 후속, 18종 — next 16.5.1 등) 로컬 전체 회귀 후 squash 병합 `8bf5071`(STATUS §0-42).** ✅ **2단계: PR #64 `aed83f5` — `ws` ≥8.23.0·`cross-spawn@7` ≥7.1.1 overrides(+ `pnpm dedupe`), #112~#115 fixed(#117 은 #63 으로 fixed).** ~~남은 것: #116 glob·#119 unzipper — exceljs 경로~~ → 3단계로 해소. **12-13 #119 unzipper high(Zip Slip, 패치 0.12.5) 추가 — ⑤와 같은 exceljs 읽기 경로라 같은 판정.** 이하 12-08 판정: **운영 도달 경로 없음 → 프리즈 유지, 오픈 후 첫 주 처리.** ① cross-spawn 7.0.6(#112 critical·#114·#115 high) — **Windows 전용** 명령·인자 주입, eslint(devDependencies) 경로만. 운영 경로(`@vercel/functions`→execa)는 이미 7.1.2. ② ws 8.22.0(#113 high, pong 메모리 고갈 DoS) — `@vercel/functions` peer·fabric→jsdom 경로. 서버는 `waitUntil` 만 쓰고 WebSocket 서버를 열지 않으며 서버 코드에 jsdom import 없음. ③ glob 7.2.3(#116 moderate, 중괄호 경로에서 `ignore` 무시) — exceljs→archiver, 송장 Excel 은 메모리 `writeBuffer` 만. ④ minimatch 11.0.9(#117 low) — 개발 도구. ⑤ `pnpm audit --prod` 만 보고하는 unzipper 0.10.14(high, GHSA-2756-j7rr-9464) — exceljs 의 xlsx 읽기 경로, 우리는 쓰기만. **처리 계획**: PR #62(12종, CI 3잡 통과 — next 16.5.0·supabase-js 2.120 등, minimatch 만 해소)는 오픈 후 현 main 위 재검증 뒤 병합 → `pnpm.overrides` 로 `ws` ≥8.23.0·`cross-spawn` ≥7.1.1 고정(전체 회귀) → exceljs 경로(glob·unzipper)는 exceljs 갱신 대기 또는 대체 검토. 재판정 조건: 운영 경로에 닿는 새 알림, 또는 WebSocket·xlsx 읽기 기능 추가 시 |
| `@napi-rs/canvas` 1.1 보류 (2026-11-10) | 1.1.0 에서 PDF 텍스트 획이 얇아짐(잉크 −9%) → `1.0.13` 정확 고정 + dependabot ignore. **오너 실물 테스트 인쇄로 굵기 확인 후** 승인 시 ignore 제거·업데이트·`pnpm test:pdf:update`(STATUS §0-34) |
| UI/UX 구조 개선 P1~P15 (2026-11-07 전수 점검) | **11-10 오픈 계획: P10·P12·P15 오픈 전(D1~D3), P8·P11·P13·P14 오픈 후.** **P1~P4 ✅ 2026-11-08**(하단 고정 결제바·표지 캔버스 높이 맞춤·터치 44px·표지 규격 사전 판정, STATUS §0-32). **P5~P7 ✅ 2026-11-10**(결제 전 확인 카드·업로드 직후 자동 생성·에디터 전용 레이아웃, STATUS §0-33). **P8 ✅ 2026-12-17** — 환불·불량 신청(관리자 승인)·주문 진행 타임라인, 마이그레이션 0034(PR #66, STATUS §0-44). **P11·P14 ✅ 2026-12-17** — 관리자 공용 목록 훅·adminFetch·확인 다이얼로그, 콘텐츠 감사 로그·할인 사용 내역(PR #68, STATUS §0-46). **P13 ✅ 2026-12-18** — 화면을 옮겨도 업로드 계속 + 전역 진행 표시(PR #69, STATUS §0-47). **P11 잔여(OrderActions 확인창·출석 공용 훅) ✅ 2026-12-18**(PR #70, STATUS §0-48). **P13 후속(편집기 사진 자동 갱신) ✅ 2026-12-19**(PR #71, STATUS §0-49). **P1~P15 코드 과제 전부 완료.** **P9 ✅ 2026-11-10 오너 결정: 사본 공유 유지** — "포토북 사본 보내기"로 명칭 정리·수령 페이지 표지 미리보기·막다른 길 해소·받기 링크 404 수정(STATUS §0-33). 즉시 수정 대상(높음 9건 포함 50+건)은 PR #43(`de81b63`, 11-08 운영 반영)에서 처리. 남은 구조 개선 15건(모바일 하단 결제바·표지 캔버스 높이 맞춤·결제 전 확인 단계·업로드 직후 자동 생성·에디터 전용 레이아웃·환불 신청·선물 의미 결정 등)은 `docs/reports/ux-audit-2026-11-07.html` §3·§4 가 정본(STATUS §0-31) |
| ~~결제 키가 남은 오래된 pending 주문~~ | ✅ 2026-10-05 — 주문 상세 "결제 상태 확인·수렴"(위 운영 규칙, STATUS §0-19). 후속 후보: confirm 의 cancelled 분기에 키 없는 pending 재클레임(적대 리뷰 권고 c) |
| ~~선물 미리보기 GET 의 쓰기 부작용~~ | ✅ `c931801`(2026-09-21) — GET 은 404 + 로그만, 쓰기는 수령 POST 에만(STATUS §0-13) |
| ~~잠긴 포토북의 TopBar 제목 입력~~ | ✅ `a41e195`(2026-09-21) — 잠금 시 제목 입력 비활성화·PATCH 미전송(STATUS §0-13) |
| ~~`thumb_key` 고아 객체 회수 미검증~~ | ✅ `c931801` — 두 버킷 각각 스캔, 실제 참조로만 판정(추측 삭제로 살아 있는 썸네일을 지울 수 있던 결함도 함께 수정). 삭제 건수 로그는 `2d403ae` |
| `photo-originals` SELECT 정책 잔존 | 0032 는 쓰기만 회수했다 |
| ~~`lib/pdf/photos.ts` 원본 재검증 부재~~ | ✅ 2026-09-28 해소 — `lib/pdf/validate-original.ts` 가 `loadImage` 전에 크기·매직 바이트(JPEG/PNG/WebP)·하드닝 sharp 헤더·픽셀 한도를 재검증 |
| 편집기 UX 개선 (2026-11-16 Chrome 전수 점검, STATUS §0-38) | **①⑤⑥ ✅ 2026-12-04 PR #60(D13·D14), ②~④ ✅ 2026-12-17 PR #67(STATUS §0-45) — 전부 완료.** 남은 것: 이미 "Untitled" 글자로 저장된 표지의 인쇄(PDF 정규화 여부 오너 결정). ① "표지에 사진 추가"가 앞표지 사진 자리(placeholderSlot)를 채우지 않고 펼친 표지 중앙(뒤표지·책등·앞표지 걸침)에 떠 있는 사진으로 들어간다 — 빈 자리 채우기 로직 없음, "기본 템플릿 적용"을 다시 눌러야 앞표지에 들어감. 빈 자리는 편집기에서 회색 채움, PDF 에선 점선 테두리 인쇄(불일치) ② 표지 템플릿 선택 창 미리보기 깨짐(타원 카드·좌상단 소형) ③ 데스크톱에서 텍스트 속성이 우측 패널 + 하단 시트로 이중 표시(시트가 캔버스 가림) ④ 제목 입력 placeholder 영문 "Untitled" ⑤ 주문서 "인쇄 전 확인"이 빈 캡션에 안내 문구를 보여 줘 인쇄되는 것처럼 보임 ⑥ 로그아웃 상태 `/projects` 빈 화면(로그인 안내 없음) |
| 선물 수신자 이메일 보존 (2026-11-11) | `gifts` 의 수신자 이메일은 수령·만료 후에도 남는다 — 익명화·파기 작업 없음. 개인정보 처리방침의 파기 조항과 맞추려면 만료/수령 N일 후 마스킹 cron 필요 |
| 관측성 | 에러 추적 SDK 미도입 — 운영 예외를 Vercel 로그 + `digest` 로만 본다 |
| ~~Next 16 전환~~ | ✅ **2026-09-21 완료·운영 배포**(`4346c0b`). 아래 5개가 그 후속이다 |
| ~~Next 16 후속 ① `middleware` → `proxy` 전환~~ | ✅ 2026-09-28 `ee054c5` — `proxy.ts`(Node.js 런타임 고정), deprecation 경고 해소 |
| ~~Next 16 후속 ② `@supabase/ssr`·`supabase-js` 업그레이드~~ | ✅ 2026-09-28 — 2.117.1 / 0.12.7(STATUS §0-15). 카카오 OAuth 실제 왕복 1회 확인만 남음(아래 행) |
| ~~Next 16 후속 ③ `react-hooks` v7 경고 38건~~ | ✅ 2026-09-28 — lint 0/0, 4규칙 error 승격(STATUS §0-15) |
| Next 16 후속 ④ AVIF 재활성화 판단 | `GHSA-2xp9-vwfh-vxw4` 는 16.3.5 에서 해소됐지만 `images.formats` 는 webp 유지. 인코딩 비용·품질 회귀 측정 후 결정 |
| Next 16 후속 ⑤ Lighthouse 비교 방법 재정의 | Next 16 이 First Load JS 표를 내지 않아 기준선(2026-08-07 Performance 88 · LCP 3.6s)과 **같은 방식의 비교가 불가능**하다 |
| Vercel Preview 런타임 검증 | Preview 환경변수 0종이라 PDF 네이티브 바이너리·토스 결제·카카오 콜백을 프리뷰에서 실증할 수 없다. 필요하면 Production 값 복제가 선행 |
| ~~Dependabot 메이저 ignore 규칙 재검토~~ | ✅ 2026-09-30 재검토 — ignore 는 버전 번호가 아니라 semver-major 단위라 16/19 후에도 유효. 열린 PR 0건(`@napi-rs/canvas` 1.0.9 도 반영) |
| ~~에디터 그림자 크기가 사진 해상도에 따라 달라짐~~ | ✅ 2026-09-28 해소 — `buildPhotoShadow`(lib/fabric/serialize.ts)가 mm 메타에서 `nonScaling: true` 그림자를 만든다(뷰포트 줌만 반영) |
| ~~그림자 토글 px↔mm 불일치~~ | ✅ 2026-09-28 해소 — 토글도 같은 `buildPhotoShadow` 로 저장 mm 에서 그린다 |
| 카카오 OAuth 실제 왕복 확인 | supabase-js 2.117·ssr 0.12 로 PKCE verifier 쿠키 키가 flow 별로 바뀌었다(legacy 키 폴백 있음). `e2e:auth` 는 비밀번호 로그인이라 OAuth 콜백은 수동 1회 확인 필요 |
| ~~a11y `/ (홈) 다크` color-contrast 간헐 실패~~ | ✅ 2026-09-29 해소 — 홈 하단 섹션이 늦게 마운트되며 fade-up 을 재생하는 도중 axe 가 반투명 글자를 쟀다. `settle()` 이 측정 전 animation/transition 을 끈다(모바일·데스크톱 다크 360회 연속 통과) |
| ~~`eslint .` 전체 실행 실패~~ | ✅ 2026-09-29 해소 — 규칙 블록을 플러그인 파일 범위로 한정 + tmp/test-results 무시 + .cjs require 허용. `pnpm lint` 가 이제 `eslint .`(저장소 전체, 0/0) |
| ~~fabric 7.x 전환~~ | ✅ 2026-09-30 완료(7.4.0) — prod audit 0. 실제 iOS Safari 에서 핀치·더블탭 1회 수동 확인 권장(QA 는 Chromium 에뮬레이션) |
| ~~다중 선택 중 자동저장 좌표~~ | ✅ 2026-11-10 PR #50(D4) — 실제 버그로 재현·수정. 원래 내용: ActiveSelection 자식 left/top 은 선택 그룹 기준 상대좌표인데 `FabricStage.serialize()` 가 선택을 풀지 않고 읽는다는 추정(fabric 6·7 공통, 미재현). 재현·확인 필요 |
| ~~포인트 홀드/예약 설계~~ | ✅ `0033` reserve/release 로 구조적 해소 — 2026-09-28 운영 적용 |
| 100% 할인 코드 | 100원 미만 주문은 `AMOUNT_BELOW_MINIMUM` 차단 — 무료 주문 경로 없음 |
| 인증 E2E 의 CI 편입 | staging Supabase 신설이 선행 조건. 그 전까지 릴리스 전 로컬 1회 |
| ~~`pnpm audit --prod` 2건(tailwind 경유)~~ | ✅ 2026-10-12 `44edc75` — `tailwindcss-animate` 를 devDependencies 로 옮겨 prod audit 0. 원래 내용: `tailwindcss-animate` → `tailwindcss` 3.4 경유 `braces` 3.0.3(high, GHSA-vfj7-8cjw-p6xm, **패치 없음**)·`postcss-selector-parser` 6.1.4(moderate, ≥7.1.6). 빌드 시 우리 소스만 처리해 외부 입력 노출 없음. 해소 경로: `tailwindcss-animate` 를 devDependencies 로 옮기기(prod 트리에서 제외) 또는 Tailwind 4 전환. 회귀 아님(STATUS §0-23) |
| 프로젝트 소프트 삭제 | 현재 하드 삭제(스키마 변경 필요). 주문이 연결된 프로젝트는 409 `HAS_ORDERS` 로 막힌다 |
| 데모 모드 | "구현 시작" 지시 시: 데모 계정 + `DEMO_*` env + 원클릭 로그인 |
| Storige C-2 배포 통지 시 | PDF 검증 E2E 재실증(로컬 `.env.local`에 STORIGE 키 필요) |
| 성능 추가 개선 | 현재 Performance 88 · LCP 3.6s. 다음 레버는 전송량(이미지/JS) |
| ~~**PDF 렌더 메모리 (collage-6)**~~ | ✅ 2026-10-05 레버 ① 적용(STATUS §0-20) — 사진을 슬롯 크기로 줄여 디코드, collage-6 RSS 1,518~1,676 → 862~924MB(한도의 약 50%). 남은 레버(필요 시): ② `RENDER_CONCURRENCY=4` 픽셀 기준 제한 ③ `PHOTO_CACHE_MAX_BYTES` 적중률(사진 재사용 레이아웃에서 다운로드 반복) |
| PDF 측정 확정 | **메모리는 ✅ 2026-11-10 linux-x64 확정**(최대 1,235MB · 한도 70%, 48MP 포함 OOM 없음, STATUS §0-36). 남은 것은 **시간**: 48MP·사진 재사용 스트레스에서 원본 캐시 적중 0%(601회 다운로드)라 300s 위험 — native x64 재측정 또는 `PHOTO_CACHE_MAX_BYTES`/축소 결과 캐시 레버. 오픈 차단 아님 |
| ~~PDF 회귀 linux-x64 해시~~ | ✅ 2026-10-05 — CI(`4d77873`, run 37278059718) 로그의 `photo-downscale` linux-x64 해시를 baseline 에 반영 |
| ~~랜딩 CMS 수치·후기 문구~~ | ✅ 2026-11-06 오너 결정: 현행 유지. 이하 기록용 — `/admin/content` 의 "5,000+ 제작·4.9★·후기 3건"은 실제 주문 0·후기 0 상태와 다르다 — 표시 광고 관점에서 **오너가 문구를 결정**(2026-10-05 점검) |
| ~~내 포토북 카드 썸네일~~ | ✅ 2026-11-10 PR #50(D6) — 썸네일 폴백·제목 처리. 원래 내용: 표지에 사진 객체가 있을 때만 썸네일, 없으면 아이콘 — 첫 페이지 사진 폴백 개선 후보. 제목도 전부 "Untitled" |
| ~~에디터 진입 후 캔버스 공백 ~12초~~ | ✅ 2026-10-05 원인 확정 — Vercel 자동 완화(Security Checkpoint 403)가 자동화 브라우저의 청크 요청을 챌린지해 hydration 지연. 일반 사용자 조건 아님. 함께 드러난 **SW 403 캐시 오염 결함은 `ea1610e` 로 수정**(v4). 운영에서 사용자 챌린지가 의심되면 `x-vercel-mitigated` 헤더·SW 캐시 content-type 을 확인할 것. Vercel 설정은 CLI 로 확인 결과 변경 불요(Attack Mode Off·규칙 0·이벤트 0, 2026-10-05) |
| ~~exceljs 경유 minimatch 권고~~ | ✅ 2026-11-05 해소(STATUS §0-29) — 권고 범위가 `minimatch >=7.0.0 <11.0.1` 로 축소돼 exceljs 경유 3.1.5·5.1.9 는 해당 없음, `pnpm audit --prod` 0(lockfile 불변). 잔여는 dev 전용 `@typescript-eslint` 경유 10.2.6. 원래 내용: GHSA-g3hv-75wg-m249(moderate, 패치 ≥11) — `exceljs@4.4.0 > archiver > minimatch`. 앱의 `writeBuffer` 경로는 archiver 를 안 거쳐 도달 불가(STATUS §0-28). exceljs 가 archiver 를 올리거나 엑셀 생성 경로를 바꿀 때 재검토 |
| Tailwind 4 전환 | tailwindcss 4(`@tailwindcss/postcss`·CSS 설정)·tailwind-merge 3·`tailwindcss-animate` 대체를 함께. 그 전까지 dependabot 메이저 ignore(STATUS §0-27). postcss-selector-parser 는 2026-11-03 override 6.1.5 로 별도 해소 |
| ~~표지 수동 저장 시 PATCH 2회~~ | ✅ 2026-11-10 PR #50(D6). 원래 내용: 수동 클릭과 자동저장 debounce 가 겹쳐 `PATCH /api/cover` 가 2회 나간다(무해, 중복 요청) |
