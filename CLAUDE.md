# 프로젝트 규약 — 100p_books

## 프로젝트 개요
사진 최대 100장으로 포토북을 제작·주문하는 웹앱. Fabric.js 기반 표지/내지 에디터, 300dpi PDF 출력, 관리자 콘솔 포함.

자세한 사양은 [PLAN.md](PLAN.md), 기술 아키텍처는 [ARCHITECTURE.md](ARCHITECTURE.md) 참조.

## 기술 스택
Next.js 16 (App Router) + React 19 + TypeScript + Tailwind + shadcn/ui + Fabric.js 7 + Supabase +
pdf-lib + sharp. 버전 정본은 [STATUS.md](STATUS.md) "기술 스택 버전 현황",
Next 16 전환 경위는 STATUS.md §0-12.

- `cookies()`·`params`·`searchParams` 는 **async** 다 — `createServerSupabase()` 는 `await` 필수.
- 관리자 라우트는 `withAdmin` 이 `ctx.params` 를 바깥에서 await 해 넘긴다(핸들러 시그니처 유지).
- `revalidateTag` 는 2번째 인자가 필수다(`{ expire: 0 }` = 즉시 무효화).
- 요청 전처리는 **`proxy.ts`**(구 `middleware.ts`, 2026-09-28 전환) — Next 16 규약상 **Node.js 런타임 고정**(runtime 설정 불가).

## 코드 규약
- 파일명: 컴포넌트 `PascalCase.tsx`, 그 외 `kebab-case.ts`
- 경로 별칭: `@/components`, `@/lib`, `@/app`
- 서버 전용 모듈은 `"server-only"` 임포트
- 이미지/PDF 생성은 **서버 API 라우트**에서만 처리 (클라에 노출 금지)
- 좌표·치수는 **mm** 단위 사용, 렌더 시점에 px 변환
- Fabric 객체 직렬화는 반드시 버전 필드 포함 (`version: "1"`)

## 커밋
- Conventional Commits: `feat:`, `fix:`, `chore:`, `refactor:`, `docs:`, `test:`
- 스코프 권장: `feat(editor):`, `fix(pdf):`, `chore(admin):`

## 서브에이전트
`.claude/agents/` 참조. 오토파일럿 시 `orchestrator` 먼저 호출.
각 에이전트는 정의된 범위 외 파일 수정 금지.

## 테스트
| 대상 | 명령 | 비고 |
|---|---|---|
| 유닛 | `pnpm test` | Vitest |
| E2E 스모크 | `pnpm e2e` | Playwright, desktop + mobile 390px |
| 접근성 | `pnpm test:a11y` | axe-core WCAG 2.1 AA, 공개 라우트 + 다크 모드 |
| PDF 회귀 | `pnpm test:pdf` | 페이지 수·페이지 크기 + 첫 페이지 SHA-256 |
| 인증 + 편집 무결성 + 인쇄 흐름 | `pnpm e2e:auth` | ⚠️ **운영 Supabase** 에 임시 계정·프로젝트를 만든다(afterAll 정리). `print-flow.spec.ts` 는 전용 계정에 테스트 동안만 관리자 권한을 주고 가짜 paid 주문을 쓴다(관리자 화면 미진입). CI 는 별도 워크플로 `e2e-auth.yml`(main push·수동, environment `e2e-production` 시크릿) |
| 타입·린트·빌드 | `pnpm typecheck && pnpm lint && pnpm build` | lint 는 **ESLint 9 flat config**(`eslint.config.mjs`) — `eslint .`(저장소 전체). 빌드는 Turbopack |

- PDF 회귀 baseline: `test/fixtures/pdf-baseline.json`. 구조(페이지 수·크기)는 플랫폼 무관하게
  엄격 비교하고, 픽셀 해시는 `${platform}-${arch}` 키별로 비교한다(래스터라이저·폰트 폴백이 OS마다 다름).
  렌더 변경이 **의도된** 경우에만 `pnpm test:pdf:update` 로 갱신하고 diff 를 리뷰에 포함한다.
- `e2e:auth` 를 제외한 위 전부는 `.github/workflows/ci.yml`(3잡: verify / e2e / a11y)에서
  **main push 와 PR 마다** 자동 실행된다. 피처 브랜치 단독 push 로는 돌지 않는다.
- 현재 기준선(검증 수치)은 [STATUS.md](STATUS.md) '테스트 현황' 절이 정본이다. lint 는 **0 error / 0 warning** 을 유지하고, react-hooks v7 4규칙(set-state-in-effect·immutability·refs·purity)은 **error** 다.
- fabric 7(2026-09-30 전환): 기본 origin 이 center(우리는 원래 전부 center 명시) · `findTarget` 은 `{target,…}`
  정보 객체를 반환하고 이벤트 밖에서는 좌표가 어긋난다 → 판정은 `lib/fabric/gestures.ts` 의 `targetAt()` 방식 ·
  `enlivenObjects` 는 실패 객체를 빼고 resolve 하므로 `snapshot.ts` 가 개수 불일치를 reject 한다.
- Fabric 스냅샷은 `lib/fabric/snapshot.ts` 가 정본이다 — fabric 6.9.x·7.x 의 `canvas.toJSON()` 은
  **인자를 무시**하므로 `toJSON(props)` 로 커스텀 속성을 담을 수 없다(QA-1 원인).

## 금지 사항
- `.env`, 서비스 키 커밋 금지 (클라우드 세션에는 사용자 전역 지침이 없을 수 있어 여기 둔다)
- 클라이언트에서 Supabase `service_role` 키 사용 금지
- Fabric.js를 서버에서 직접 import 금지 (서버 렌더는 `lib/pdf/` 의 `@napi-rs/canvas` 경로 — `fabric>canvas` 는 pnpm override 로 제거됨)
