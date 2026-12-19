import { isRole, type Role } from "./session";

/**
 * Signed session tokens, shared by the middleware (Edge runtime → Web Crypto)
 * and the server (Node). Format: `<base64url(JSON claims)>.<base64url(HMAC-SHA256)>`.
 * The token lives in an httpOnly cookie, so page scripts can neither read nor forge it.
 */
export const SESSION_COOKIE = "proshikhon_session";

export interface SessionClaims {
  /** session id (row in auth_sessions — lets the server revoke it) */
  sid: string;
  /** account email */
  sub: string;
  role: Role;
  /** expiry, epoch ms */
  exp: number;
  /** the account still uses a shared/temporary password and must change it first */
  pc: boolean;
}

const DEV_FALLBACK_SECRET = "proshikhon-dev-only-secret-change-me-0123456789abcdef";

/** HMAC key. Production refuses to run without SESSION_SECRET (every request is then treated as signed out). */
export function sessionSecret(): string | null {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 32) return secret;
  return process.env.NODE_ENV === "production" ? null : DEV_FALLBACK_SECRET;
}

export function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromBase64Url(text: string): Uint8Array {
  const base64 = text.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((text.length + 3) % 4);
  const binary = atob(base64);
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

/** Parse claims without checking the signature (callers verify first). */
export function parseClaims(payload: string): SessionClaims | null {
  try {
    const value = JSON.parse(new TextDecoder().decode(fromBase64Url(payload))) as Partial<SessionClaims>;
    if (typeof value.sid !== "string" || typeof value.sub !== "string" || !isRole(value.role) || typeof value.exp !== "number") return null;
    return { sid: value.sid, sub: value.sub, role: value.role, exp: value.exp, pc: value.pc === true };
  } catch {
    return null;
  }
}

/** Verify signature and expiry with Web Crypto (usable in the Edge middleware). Revocation is checked by the server. */
export async function verifySessionToken(token: string | undefined | null): Promise<SessionClaims | null> {
  const secret = sessionSecret();
  if (!token || !secret) return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return null;
  try {
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    const sig = fromBase64Url(signature);
    const ok = await crypto.subtle.verify("HMAC", key, sig.buffer.slice(sig.byteOffset, sig.byteOffset + sig.byteLength) as ArrayBuffer, new TextEncoder().encode(payload));
    if (!ok) return null;
  } catch {
    return null;
  }
  const claims = parseClaims(payload);
  return claims && claims.exp > Date.now() ? claims : null;
}
