
import { NextRequest, NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";

// ------------------------------------------------------
// NEXT-INTL CONFIGURATION
// ------------------------------------------------------

const LOCALES = ["en", "am", "or"] as const;

type Locale = (typeof LOCALES)[number];

const DEFAULT_LOCALE: Locale = "or";

const intlMiddleware = createMiddleware({
  locales: [...LOCALES],
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: "as-needed",
  localeDetection: false,
});

// ------------------------------------------------------
// ROUTE CONFIGURATION
// ------------------------------------------------------

const PUBLIC_ROUTES = [
  "/",
  "/auth/forgot-password",
  "/auth/forgot-password/verify-otp",
  "/auth/forgot-password/reset-password",
  "/unauthorized",
];

// ------------------------------------------------------
// HELPERS
// ------------------------------------------------------

function stripLocale(pathname: string): string {
  const parts = pathname.split("/");
  const firstSegment = parts[1];

  if (LOCALES.includes(firstSegment as Locale)) {
    parts.splice(1, 1);
  }

  return parts.join("/") || "/";
}

function getLocale(pathname: string): Locale {
  const firstSegment = pathname.split("/")[1];

  return LOCALES.includes(firstSegment as Locale)
    ? (firstSegment as Locale)
    : DEFAULT_LOCALE;
}

function isPublicRoute(path: string): boolean {
  return PUBLIC_ROUTES.some(
    (route) =>
      path === route ||
      (route !== "/" && path.startsWith(`${route}/`)),
  );
}

// ------------------------------------------------------
// SESSION COOKIE
// ------------------------------------------------------

function hasLaravelSession(request: NextRequest): boolean {
  const sessionCookie =
    request.cookies.get("laravel-session") ??
    request.cookies.get("laravel_session");

  return Boolean(sessionCookie?.value);
}

// ------------------------------------------------------
// REDIRECT HELPERS
// ------------------------------------------------------

function redirectToLogin(request: NextRequest): NextResponse {
  const url = request.nextUrl.clone();

  url.pathname = "/";
  url.search = "";

  const returnUrl =
    request.nextUrl.pathname + request.nextUrl.search;

  url.searchParams.set("redirect", returnUrl);

  return NextResponse.redirect(url);
}

function redirectToDashboard(
  request: NextRequest,
  locale: Locale,
): NextResponse {
  const url = request.nextUrl.clone();

  // Default locale has no prefix.
  url.pathname =
    locale === DEFAULT_LOCALE
      ? "/dashboard"
      : `/${locale}/dashboard`;

  url.search = "";

  return NextResponse.redirect(url);
}

// ------------------------------------------------------
// MIDDLEWARE
// ------------------------------------------------------

export function middleware(request: NextRequest): NextResponse {
  const pathname = request.nextUrl.pathname;

  const cleanPath = stripLocale(pathname);

  const locale = getLocale(pathname);

  const authenticated = hasLaravelSession(request);

  // ----------------------------------------------------
  // PUBLIC ROUTES
  // ----------------------------------------------------

  if (isPublicRoute(cleanPath)) {
    // Do not automatically redirect "/" to dashboard.
    // The API remains responsible for validating sessions.
    return intlMiddleware(request);
  }

  // ----------------------------------------------------
  // PROTECTED ROUTES
  // ----------------------------------------------------

  if (!authenticated) {
    return redirectToLogin(request);
  }

  // ----------------------------------------------------
  // AUTHENTICATED REQUEST
  // ----------------------------------------------------

  return intlMiddleware(request);
}

// ------------------------------------------------------
// MATCHER
// ------------------------------------------------------

export const config = {
  matcher: [
    "/((?!api|sanctum|_next|_vercel|.*\\..*).*)",
  ],
};
