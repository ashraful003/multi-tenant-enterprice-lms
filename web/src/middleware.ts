import { NextResponse, type NextRequest } from "next/server";
import { canAccess } from "@/lib/access";
import { ROLE_COOKIE, USER_COOKIE, type Role } from "@/lib/session";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/sessionToken";

/**
 * Gatekeeper for every page and API. Identity comes only from the signed, httpOnly session
 * cookie (the readable role cookie is a UI hint and is never trusted). API routes re-check
 * the session against the database, so revoked sessions stop working there immediately.
 */

/** Pages anyone may open. */
/** ("/verify" is the public certificate check that the QR code on a certificate opens.) */
const publicPages = ["/login", "/signup", "/forgot-password", "/reset-password", "/403", "/maintenance", "/verify"];
/** APIs anyone may call (sign-in, sign-up, password reset, public courses catalog, media files). */
const publicApis = ["/api/auth", "/api/courses", "/api/trainer/files"];
/** While a temporary password is in use, only these are reachable. */
const passwordChangePages = ["/account-settings/change-password"];
const passwordChangeApis = ["/api/auth", "/api/account/profile"];

/** API areas limited to roles (anything not listed only needs a signed-in user). */
const apiRoles: { prefix: string; roles: Role[] }[] = [
  { prefix: "/api/learner/", roles: ["learner"] },
  { prefix: "/api/trainer/", roles: ["trainer"] },
  // Organization Admin screens keep their data in the "org.*" store collections
  { prefix: "/api/platform/store/org.", roles: ["org_admin"] },
  { prefix: "/api/platform/", roles: ["platform_admin"] },
  // only admins create sign-in accounts for other people (learners also self-register at /signup)
  { prefix: "/api/accounts", roles: ["org_admin", "platform_admin"] },
];

const inArea = (pathname: string, prefix: string) => pathname === prefix || pathname.startsWith(prefix.endsWith("/") || prefix.endsWith(".") ? prefix : `${prefix}/`);
const isApi = (pathname: string) => pathname === "/api" || pathname.startsWith("/api/");

function deny(request: NextRequest, status: 401 | 403, message: string) {
  if (isApi(request.nextUrl.pathname)) return NextResponse.json({ error: message }, { status });
  return NextResponse.rewrite(new URL("/403", request.url), { status });
}

function toLogin(request: NextRequest) {
  const login = new URL("/login", request.url);
  login.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
  const res = NextResponse.redirect(login);
  // a stale/forged session or role hint is cleared so the UI shows signed-out
  for (const name of [SESSION_COOKIE, ROLE_COOKIE, USER_COOKIE]) if (request.cookies.has(name)) res.cookies.set(name, "", { path: "/", maxAge: 0 });
  return res;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (process.env.MAINTENANCE_MODE === "true") {
    if (pathname === "/maintenance") return NextResponse.next();
    return NextResponse.rewrite(new URL("/maintenance", request.url), { status: 503 });
  }

  // Cross-site request forgery: state-changing API calls must come from this site.
  if (isApi(pathname) && !["GET", "HEAD", "OPTIONS"].includes(request.method)) {
    const origin = request.headers.get("origin");
    const site = request.headers.get("sec-fetch-site");
    if ((origin && new URL(origin).host !== request.nextUrl.host) || site === "cross-site") {
      return NextResponse.json({ error: "Cross-site requests are not allowed." }, { status: 403 });
    }
  }

  if (publicApis.some((p) => inArea(pathname, p))) return NextResponse.next();
  if (publicPages.some((p) => inArea(pathname, p))) return NextResponse.next();

  const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!session) {
    if (isApi(pathname)) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    if (pathname === "/") return NextResponse.redirect(new URL("/login", request.url));
    return toLogin(request);
  }

  if (session.pc) {
    const allowed = isApi(pathname) ? passwordChangeApis.some((p) => inArea(pathname, p)) : passwordChangePages.some((p) => inArea(pathname, p));
    if (!allowed) {
      if (isApi(pathname)) return NextResponse.json({ error: "Please change your password first.", code: "PASSWORD_CHANGE_REQUIRED" }, { status: 403 });
      return NextResponse.redirect(new URL("/account-settings/change-password?required=1", request.url));
    }
    return NextResponse.next();
  }

  if (isApi(pathname)) {
    const rule = apiRoles.find((r) => pathname.startsWith(r.prefix));
    if (rule && !rule.roles.includes(session.role)) return deny(request, 403, "You don't have permission to use this.");
    return NextResponse.next();
  }

  if (!canAccess(session.role, pathname)) return deny(request, 403, "Access denied.");
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/|favicon.ico|icon.svg|images/|.*\\.(?:png|jpg|jpeg|webp|svg|gif|ico|css|js|map|woff2?)$).*)"],
};
