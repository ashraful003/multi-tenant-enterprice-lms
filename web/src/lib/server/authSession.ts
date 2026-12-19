import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import type { NextResponse } from "next/server";
import { getDb } from "./db";
import { ROLE_COOKIE, USER_COOKIE, isRole, type Role } from "@/lib/session";
import { SESSION_COOKIE, parseClaims, sessionSecret, toBase64Url, type SessionClaims } from "@/lib/sessionToken";

/** How long a sign-in lasts. */
export const SESSION_TTL_MS = 12 * 3600_000;

export interface AuthSession {
  sid: string;
  email: string;
  role: Role;
  /** must change a shared/temporary password before doing anything else */
  mustChangePassword: boolean;
}

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
const secure = process.env.NODE_ENV === "production";

function sign(payload: string, secret: string) {
  return toBase64Url(createHmac("sha256", secret).update(payload).digest());
}

function requestMeta() {
  try {
    const h = headers();
    const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "local";
    return { ip, userAgent: (h.get("user-agent") ?? "").slice(0, 200) };
  } catch {
    return { ip: "local", userAgent: "" };
  }
}

/** Client IP for rate limiting. */
export function clientIp(): string {
  return requestMeta().ip;
}

/** Record a new server-side session and return its signed token. */
export function createSession(email: string, role: Role, mustChangePassword: boolean): { token: string; expires: number } {
  const secret = sessionSecret();
  if (!secret) throw new Error("SESSION_SECRET is not configured");
  const sid = randomBytes(24).toString("hex");
  const now = Date.now();
  const expires = now + SESSION_TTL_MS;
  const { ip, userAgent } = requestMeta();
  getDb()
    .prepare("INSERT INTO auth_sessions (sid, email, role, created_ms, expires_ms, ip, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(sid, email, role, now, expires, ip, userAgent);
  const claims: SessionClaims = { sid, sub: email, role, exp: expires, pc: mustChangePassword };
  const payload = toBase64Url(new TextEncoder().encode(JSON.stringify(claims)));
  return { token: `${payload}.${sign(payload, secret)}`, expires };
}

/** httpOnly session cookie + a readable role hint for the UI (never trusted by the server). */
export function setSessionCookies(res: NextResponse, token: string, expires: number, role: Role) {
  const maxAge = Math.floor((expires - Date.now()) / 1000);
  res.cookies.set(SESSION_COOKIE, token, { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge });
  res.cookies.set(ROLE_COOKIE, role, { httpOnly: false, secure, sameSite: "lax", path: "/", maxAge });
  // the old, forgeable identity cookie is no longer used
  res.cookies.set(USER_COOKIE, "", { path: "/", maxAge: 0 });
}

export function clearSessionCookies(res: NextResponse) {
  for (const name of [SESSION_COOKIE, ROLE_COOKIE, USER_COOKIE]) res.cookies.set(name, "", { path: "/", maxAge: 0 });
}

/** Verify a token completely: signature, expiry, not revoked, and the account still has that role. */
export function verifySession(token: string | undefined | null): AuthSession | null {
  const secret = sessionSecret();
  if (!token || !secret) return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return null;
  const expected = Buffer.from(sign(payload, secret));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  const claims = parseClaims(payload);
  if (!claims || claims.exp <= Date.now()) return null;

  const db = getDb();
  const row = db.prepare("SELECT email, role, expires_ms, revoked FROM auth_sessions WHERE sid = ?").get(claims.sid) as
    | { email: string; role: string; expires_ms: number; revoked: number }
    | undefined;
  if (!row || row.revoked || row.expires_ms <= Date.now() || row.email !== claims.sub || row.role !== claims.role) return null;
  const user = db.prepare("SELECT role FROM users WHERE email = ?").get(claims.sub) as { role: string } | undefined;
  if (!user || !isRole(user.role) || user.role !== claims.role) return null;
  return { sid: claims.sid, email: claims.sub, role: claims.role, mustChangePassword: claims.pc };
}

/** The signed-in account for this request, or null. */
export function getSession(): AuthSession | null {
  try {
    return verifySession(cookies().get(SESSION_COOKIE)?.value);
  } catch {
    return null;
  }
}

export function revokeSession(sid: string) {
  getDb().prepare("UPDATE auth_sessions SET revoked = 1 WHERE sid = ?").run(sid);
}

/** Sign an account out everywhere (optionally keeping one session). */
export function revokeAllSessions(email: string, exceptSid?: string) {
  getDb().prepare("UPDATE auth_sessions SET revoked = 1 WHERE email = ? AND sid != ?").run(email, exceptSid ?? "");
}

/* ---------------- brute-force protection ---------------- */

const WINDOW_MS = 15 * 60_000;
const LIMITS = { account: 5, ip: 20 };
const LOCK_MS = 15 * 60_000;

const attemptKeys = (email: string, ip: string) => [
  { key: `email:${email}`, limit: LIMITS.account },
  { key: `ip:${ip}`, limit: LIMITS.ip },
];

/** epoch ms until which sign-in is locked for this account or IP (0 = not locked) */
export function lockedUntil(email: string, ip: string): number {
  const now = Date.now();
  let until = 0;
  for (const { key } of attemptKeys(email, ip)) {
    const row = getDb().prepare("SELECT locked_until FROM auth_attempts WHERE key = ?").get(key) as { locked_until: number } | undefined;
    if (row && row.locked_until > now) until = Math.max(until, row.locked_until);
  }
  return until;
}

export function recordFailure(email: string, ip: string) {
  const db = getDb();
  const now = Date.now();
  for (const { key, limit } of attemptKeys(email, ip)) {
    const row = db.prepare("SELECT failures, first_ms FROM auth_attempts WHERE key = ?").get(key) as { failures: number; first_ms: number } | undefined;
    const fresh = !row || now - row.first_ms > WINDOW_MS;
    const failures = fresh ? 1 : row.failures + 1;
    const locked = failures >= limit ? now + LOCK_MS : 0;
    db.prepare(
      `INSERT INTO auth_attempts (key, failures, first_ms, locked_until) VALUES (?, ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET failures = excluded.failures, first_ms = excluded.first_ms, locked_until = excluded.locked_until`,
    ).run(key, failures, fresh ? now : row.first_ms, locked);
  }
}

export function clearFailures(email: string) {
  getDb().prepare("DELETE FROM auth_attempts WHERE key = ?").run(`email:${email}`);
}

/* ---------------- one-time password reset links ---------------- */

const RESET_TTL_MS = 30 * 60_000;

export function createResetToken(email: string): string {
  const raw = randomBytes(32).toString("hex");
  const db = getDb();
  // only the newest link works
  db.prepare("UPDATE auth_reset_tokens SET used = 1 WHERE email = ?").run(email);
  db.prepare("INSERT INTO auth_reset_tokens (token_hash, email, expires_ms) VALUES (?, ?, ?)").run(sha256(raw), email, Date.now() + RESET_TTL_MS);
  return raw;
}

/** The email the reset link belongs to, when it is valid and unused (does not consume it). */
export function peekResetToken(raw: string): string | null {
  if (!/^[a-f0-9]{64}$/.test(raw)) return null;
  const row = getDb().prepare("SELECT email, expires_ms, used FROM auth_reset_tokens WHERE token_hash = ?").get(sha256(raw)) as
    | { email: string; expires_ms: number; used: number }
    | undefined;
  return row && !row.used && row.expires_ms > Date.now() ? row.email : null;
}

export function consumeResetToken(raw: string): string | null {
  const email = peekResetToken(raw);
  if (email) getDb().prepare("UPDATE auth_reset_tokens SET used = 1 WHERE token_hash = ?").run(sha256(raw));
  return email;
}
