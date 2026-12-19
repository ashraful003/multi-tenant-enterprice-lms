import "server-only";
import { NextResponse } from "next/server";
import type { Role } from "@/lib/session";
import { getSession, type AuthSession } from "./authSession";

/**
 * The signed-in account's email, taken only from the verified server session.
 * Empty when nobody is signed in — repositories then find nothing, so a
 * signed-out caller can never act as (or read the data of) another account.
 */
export function currentUserEmail(): string {
  return getSession()?.email ?? "";
}

export { getSession };

/** For API routes: the session, or the response to return (401 signed out, 403 wrong role / password change pending). */
export function requireSession(roles?: Role[]): { session: AuthSession; error?: undefined } | { session?: undefined; error: NextResponse } {
  const session = getSession();
  if (!session) return { error: NextResponse.json({ error: "Please sign in." }, { status: 401 }) };
  if (session.mustChangePassword) return { error: NextResponse.json({ error: "Please change your password first.", code: "PASSWORD_CHANGE_REQUIRED" }, { status: 403 }) };
  if (roles && !roles.includes(session.role)) return { error: NextResponse.json({ error: "You don't have permission to do this." }, { status: 403 }) };
  return { session };
}
