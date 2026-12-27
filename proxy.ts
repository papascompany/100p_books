import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { isLoginRequiredPath, loginRedirectTarget } from "@/lib/auth/protected-paths";
import type { Database } from "@/lib/db/types";

/**
 * `?code=` 를 Supabase 인증 코드로 오인하면 안 되는 경로.
 *
 * 토스페이먼츠는 결제 실패 시 failUrl 로 `?code=PAY_PROCESS_CANCELED&message=…&orderId=…`
 * 를 붙여 **top-level GET 리다이렉트**로 돌려보낸다(성공 URL 에는 code 가 없다).
 * 아래 예외가 없으면 미들웨어가 그 요청을 /api/auth/callback 으로 넘겨
 * `exchangeCodeForSession("PAY_PROCESS_CANCELED")` 가 실패하고, **이미 로그인한 사용자가
 * 결제 실패 안내 대신 "로그인 처리 중 문제가 발생했어요" 화면에 떨어진다.**
 * 결제 취소는 흔한 경로라 재시도 동선이 통째로 끊긴다.
 */
const CODE_PARAM_EXEMPT_PATHS = /^\/order\/[^/]+\/(fail|success)\/?$/;

/** 친구 추천(M16-4) — ?ref=CODE 를 30일 쿠키에 저장. */
const REFERRAL_COOKIE = "referral_code";
const REFERRAL_COOKIE_MAX_AGE_SEC = 60 * 60 * 24 * 30;
const REFERRAL_CODE_REGEX = /^[A-Z0-9]{4,16}$/;

/**
 * Next 16 `proxy` 파일 규약(구 middleware, 2026-09-28 전환). **Node.js 런타임 고정**이다
 * (proxy 는 runtime 설정 불가 — 구 middleware 는 Edge 였다). Vercel 에서는 함수 리전(icn1)에서 돈다.
 *
 * 세션 쿠키를 새로고침하고 /admin/** · /api/admin/** 는 role=admin 을 강제한다.
 */
export async function proxy(req: NextRequest) {
  // Supabase 매직링크/OAuth 후속 ?code= 가 콜백 경로가 아닌 곳에 도착하면
  // /api/auth/callback 으로 보존하여 라우트 핸들러가 세션 교환을 수행하게 한다.
  // (Supabase Auth 가 redirect_to path 를 일관되게 strip 하는 동작에 대한 우회.)
  // OAuth/매직링크 콜백은 항상 GET 네비게이션이므로 GET 으로만 한정한다.
  // (메서드 가드 없으면 ?code= 를 단 임의의 POST /api/* 요청이 GET 콜백으로
  //  307 리다이렉트되어 본문이 유실될 수 있음.)
  const codeParam = req.nextUrl.searchParams.get("code");
  if (
    codeParam &&
    req.method === "GET" &&
    req.nextUrl.pathname !== "/api/auth/callback" &&
    !CODE_PARAM_EXEMPT_PATHS.test(req.nextUrl.pathname)
  ) {
    const url = req.nextUrl.clone();
    const next = url.pathname === "/" ? "/" : url.pathname;
    url.pathname = "/api/auth/callback";
    if (!url.searchParams.has("next")) {
      url.searchParams.set("next", next);
    }
    return NextResponse.redirect(url);
  }

  const res = NextResponse.next({
    request: { headers: req.headers },
  });

  // 친구 추천 코드 캡처
  //   ?ref=CODE → referral_code 쿠키 (30일).
  //   - 이미 동일 쿠키가 있으면 갱신만, 다른 코드면 덮어쓰기.
  //   - 인증 여부는 아래에서 알 수 있으므로 일단 캡처는 모든 요청에 적용.
  //     (로그인된 사용자에 대한 무시는 아래 user 확인 후 처리.)
  const refParam = req.nextUrl.searchParams.get("ref");

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // 환경변수 미설정 로컬 부트에서도 빌드가 되게끔 — 인증 검사 스킵
  if (!supabaseUrl || !supabaseAnonKey) {
    return res;
  }

  const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    // @supabase/ssr 0.12 공식 getAll/setAll 어댑터(0.5.2 get/set/remove 는 deprecated).
    // 쓰기 대상은 이전과 같다 — 요청 쿠키(req)와 응답 쿠키(res) 양쪽. 삭제는 value "" 항목으로 온다.
    // headers 는 인증 쿠키를 쓰는 응답에 라이브러리가 요구하는 no-store 캐시 헤더
    // (Cache-Control/Expires/Pragma) — 한 사용자의 세션 쿠키가 CDN 에 캐시되지 않게 그대로 붙인다.
    cookies: {
      getAll() {
        return req.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value, options } of cookiesToSet) {
          req.cookies.set(name, value);
          res.cookies.set(name, value, options);
        }
        for (const [key, value] of Object.entries(headers)) {
          res.headers.set(key, value);
        }
      },
    },
  });

  const { pathname } = req.nextUrl;
  const isAdminPage = pathname.startsWith("/admin");
  const isAdminApi = pathname.startsWith("/api/admin");

  if (isAdminPage || isAdminApi) {
    // admin 라우트: 서버 검증 필수 (네트워크 왕복 1회 발생)
    const {
      data: { user: verifiedUser },
    } = await supabase.auth.getUser();

    // 친구 추천 코드 — admin 라우트에서는 저장하지 않음 (로그인 사용자)
    if (!verifiedUser) {
      if (isAdminApi) {
        return new NextResponse(
          JSON.stringify({ ok: false, error: { code: "UNAUTHORIZED", message: "로그인이 필요합니다." } }),
          { status: 401, headers: { "content-type": "application/json" } },
        );
      }
      // 원래 쿼리(`?status=paid` 등)는 next 안에 담는다 — 예전에는 쿼리가 /login 쪽에 붙고 next 에서 빠져
      // 로그인 뒤 필터 없는 화면으로 돌아왔다. 사용자 페이지와 같은 형식.
      return NextResponse.redirect(new URL(loginRedirectTarget(pathname, req.nextUrl.search), req.url));
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", verifiedUser.id)
      .single();

    if (!profile || profile.role !== "admin") {
      if (isAdminApi) {
        return new NextResponse(
          JSON.stringify({ ok: false, error: { code: "FORBIDDEN", message: "관리자 권한이 필요합니다." } }),
          { status: 403, headers: { "content-type": "application/json" } },
        );
      }
      const url = req.nextUrl.clone();
      url.pathname = "/";
      return NextResponse.redirect(url);
    }
  } else {
    // 일반 라우트: 쿠키에서 세션 읽기만 (네트워크 없음).
    //
    // 호출 자체는 유지해야 한다 — getSession() 이 만료된 access token 을 갱신하고
    // 그 결과를 res 쿠키에 써주므로, 빼면 1시간 뒤 서버 렌더가 비로그인으로 떨어진다.
    //
    // 다만 `session.user` 접근은 refParam 이 있을 때만 한다. auth-js 는 user 프로퍼티를
    // Proxy 로 감싸 접근 시마다 "getSession() ... could be insecure" 경고를 찍는데,
    // 모든 요청에서 읽으면 dev 서버 로그가 그 한 줄로 덮인다
    // (실측: 인증 요청 8회 → 경고 8건 → 수정 후 0건. QA 세션에서는 5112줄 중 5101줄 = 99.8%).
    // 참고: `next start` 에서는 이 경고가 표면화되지 않아 운영 로그에는 영향이 없었다.
    // 여기서 user 가 필요한 유일한 목적은 아래 추천 코드 쿠키 판정이다.
    const {
      data: { session },
    } = await supabase.auth.getSession();

    // 로그인 필요 페이지 — 세션이 없으면 렌더 전에 /login 으로(스트리밍 중 리다이렉트로 빈 화면이 보이던 문제).
    // `session` 존재 여부만 본다(user 프로퍼티 접근 없음 — 위 경고 주석).
    if (!session && isLoginRequiredPath(pathname)) {
      return NextResponse.redirect(
        new URL(loginRedirectTarget(pathname, req.nextUrl.search), req.url),
      );
    }

    // 친구 추천 코드 — 비로그인 사용자에 한해 쿠키 set.
    if (refParam && !session?.user) {
      const code = refParam.trim().toUpperCase();
      if (REFERRAL_CODE_REGEX.test(code)) {
        const existing = req.cookies.get(REFERRAL_COOKIE)?.value;
        if (existing !== code) {
          res.cookies.set({
            name: REFERRAL_COOKIE,
            value: code,
            path: "/",
            maxAge: REFERRAL_COOKIE_MAX_AGE_SEC,
            sameSite: "lax",
            httpOnly: false,
            secure: process.env.NODE_ENV === "production",
          });
        }
      }
    }
  }

  return res;
}

export const config = {
  // 정적 자산은 매칭하지 않음
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
