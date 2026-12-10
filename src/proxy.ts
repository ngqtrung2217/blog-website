import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "@/i18n/routing";
import { hasSupabaseAuthCookie } from "@/lib/supabase/auth-cookies";

/**
 * Next.js 16 Proxy (formerly middleware).
 *
 * Responsibilities:
 *  1. Refresh the Supabase session (cookie rotation) on every page request.
 *  2. Add a nonce-based Content-Security-Policy to every HTML response.
 *  3. Redirect unprefixed site URLs to /{locale}/...
 *
 * Authorization is NOT done here — it is enforced in server layouts/actions
 * and, above all, by Postgres Row Level Security.
 */

function detectLocale(request: NextRequest): string {
  const cookieLocale = request.cookies.get("NEXT_LOCALE")?.value;
  if (
    cookieLocale &&
    (routing.locales as readonly string[]).includes(cookieLocale)
  ) {
    return cookieLocale;
  }

  const acceptLanguage = request.headers.get("accept-language") ?? "";
  const preferred = acceptLanguage
    .split(",")
    .map((part) => part.split(";")[0]?.trim().toLowerCase())
    .filter(Boolean);

  for (const language of preferred) {
    const base = language.split("-")[0];
    if ((routing.locales as readonly string[]).includes(base)) return base;
  }

  return routing.defaultLocale;
}

function buildCsp(nonce: string, isDev: boolean): string {
  const r2Endpoint = "https://*.r2.cloudflarestorage.com";

  let publicMediaOrigin = "";
  try {
    const publicBase = process.env.R2_PUBLIC_BASE_URL;
    if (publicBase) publicMediaOrigin = new URL(publicBase).origin;
  } catch {
    publicMediaOrigin = "";
  }

  const mediaSources = [r2Endpoint, publicMediaOrigin]
    .filter(Boolean)
    .join(" ");

  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    // Shiki emits inline style attributes → unsafe-inline is required here.
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: https://*.supabase.co https://avatars.githubusercontent.com ${mediaSources}`,
    "font-src 'self' data:",
    `connect-src 'self' https://*.supabase.co wss://*.supabase.co ${mediaSources}${isDev ? " ws://localhost:* http://localhost:*" : ""}`,
    "media-src 'self'",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}

export async function proxy(request: NextRequest) {
  const isDev = process.env.NODE_ENV === "development";
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp(nonce, isDev);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  let response = NextResponse.next({ request: { headers: requestHeaders } });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (
    supabaseUrl &&
    supabaseKey &&
    hasSupabaseAuthCookie(request.cookies.getAll().map((cookie) => cookie.name))
  ) {
    const supabase = createServerClient(supabaseUrl, supabaseKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({
            request: { headers: requestHeaders },
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    });

    // Validates the JWT and rotates the session cookie if needed.
    await supabase.auth.getUser();
  }

  response.headers.set("Content-Security-Policy", csp);

  const { pathname } = request.nextUrl;

  const bypassLocale =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/auth") ||
    pathname.startsWith("/api");

  if (bypassLocale) {
    return response;
  }

  const firstSegment = pathname.split("/")[1] ?? "";
  const hasLocale = (routing.locales as readonly string[]).includes(
    firstSegment,
  );

  if (!hasLocale) {
    const locale = detectLocale(request);
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;

    const redirectResponse = NextResponse.redirect(url);
    redirectResponse.headers.set("Content-Security-Policy", csp);
    for (const cookie of response.cookies.getAll()) {
      redirectResponse.cookies.set(cookie);
    }
    return redirectResponse;
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next|_vercel|.*\\..*).*)"],
};
