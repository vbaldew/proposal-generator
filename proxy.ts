import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED_PREFIX = "/dashboard";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
          Object.entries(headers).forEach(([key, value]) => {
            response.headers.set(key, value);
          });
        },
      },
    },
  );

  // getClaims() verifies the JWT (locally when possible) rather than just
  // reading it, so this is safe to use for an authorization decision.
  const { data } = await supabase.auth.getClaims();
  const isAuthenticated = !!data?.claims;

  const pathname = request.nextUrl.pathname;
  const isProtectedRoute = pathname.startsWith(PROTECTED_PREFIX);
  const isLoginRoute = pathname === "/login";

  if (isProtectedRoute && !isAuthenticated) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (isLoginRoute && isAuthenticated) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return response;
}

// Broad matcher on purpose: only _next/static, _next/image, and favicon.ico
// are excluded here. Everything else — including /p/** and public API
// routes — passes through proxy, but the function body above only acts
// (redirects) on /dashboard/** and /login; every other path falls through
// to `return response` unchanged. Narrowing the matcher itself with a
// regex that tries to guess every public API path is fragile and risks
// silently un-protecting /dashboard if the regex is ever slightly wrong.
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
