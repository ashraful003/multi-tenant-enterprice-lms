import type { SessionUser } from "./session";

/**
 * Client-side account helpers. Accounts, passwords and sessions live on the server (`/api/auth`):
 * the session is an httpOnly cookie this code can't read. This browser keeps no list of accounts
 * and no credentials.
 */

const normalize = (email: string) => email.trim().toLowerCase();

async function call<T>(body: Record<string, unknown>): Promise<{ ok: boolean; status: number; data: T }> {
  const res = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), credentials: "same-origin" });
  const data = (await res.json().catch(() => ({}))) as T;
  return { ok: res.ok, status: res.status, data };
}

export type SignInResult = { ok: true; user: SessionUser; mustChangePassword: boolean } | { ok: false; message: string };

/** Sign in; the server sets the session cookie. */
export async function authenticate(email: string, password: string): Promise<SignInResult> {
  const res = await call<{ user?: SessionUser; mustChangePassword?: boolean; error?: string }>({ action: "login", email: normalize(email), password });
  if (res.ok && res.data.user) return { ok: true, user: res.data.user, mustChangePassword: !!res.data.mustChangePassword };
  return { ok: false, message: res.data.error ?? "Invalid email or password." };
}

/** Ends the server session (and clears its cookies). */
export async function signOutOnServer(): Promise<void> {
  await call({ action: "logout" }).catch(() => undefined);
}

/** The account the server says is signed in (null when the session is missing, expired or revoked). */
export async function fetchSessionUser(): Promise<{ user: SessionUser; mustChangePassword: boolean } | null> {
  try {
    const res = await fetch("/api/auth", { cache: "no-store", credentials: "same-origin" });
    if (!res.ok) return null;
    const data = (await res.json()) as { user?: SessionUser | null; mustChangePassword?: boolean };
    return data.user ? { user: data.user, mustChangePassword: !!data.mustChangePassword } : null;
  } catch {
    return null;
  }
}

/** Step 1 of "forgot password". The answer is the same whether or not the account exists. */
export async function requestPasswordReset(email: string): Promise<{ message: string; devResetLink?: string }> {
  const res = await call<{ message?: string; devResetLink?: string }>({ action: "reset-request", email: normalize(email) });
  return { message: res.data.message ?? "If an account exists for that email, a password reset link has been sent.", devResetLink: res.data.devResetLink };
}

/** Is this one-time reset link still valid? Returns the (masked) email it belongs to. */
export async function checkResetLink(token: string): Promise<{ valid: true; email: string } | { valid: false; message: string }> {
  const res = await call<{ valid?: boolean; email?: string; error?: string }>({ action: "reset-check", token });
  return res.ok && res.data.valid ? { valid: true, email: res.data.email ?? "" } : { valid: false, message: res.data.error ?? "This reset link is invalid or has expired." };
}

/** Step 2: set a new password with the one-time link. */
export async function resetPassword(token: string, newPassword: string): Promise<{ ok: true } | { ok: false; message: string }> {
  const res = await call<{ error?: string }>({ action: "reset", token, password: newPassword });
  return res.ok ? { ok: true } : { ok: false, message: res.data.error ?? "Could not reset your password." };
}

export async function changePassword(email: string, current: string, next: string): Promise<{ ok: true; user?: SessionUser } | { ok: false; message: string }> {
  const res = await call<{ error?: string; user?: SessionUser }>({ action: "change", email: normalize(email), current, password: next });
  return res.ok ? { ok: true, user: res.data.user } : { ok: false, message: res.data.error ?? "Could not change your password." };
}

export interface RegistrationInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

export type RegistrationResult = { ok: true; user: SessionUser } | { ok: false; field: keyof RegistrationInput; message: string };

/** Creates the account and signs it in (the server sets the session cookie). */
export async function registerAccount(input: RegistrationInput): Promise<RegistrationResult> {
  const res = await call<{ user?: SessionUser; field?: keyof RegistrationInput; message?: string; error?: string }>({ action: "register", ...input });
  if (res.ok && res.data.user) return { ok: true, user: res.data.user };
  return { ok: false, field: res.data.field ?? "email", message: res.data.message ?? res.data.error ?? "Could not create your account." };
}

/* ---------------- admin-created sign-in accounts ---------------- */

export type LoginRole = "learner" | "trainer" | "org_admin";
export interface NewLoginInput {
  name: string;
  email: string;
  role: LoginRole;
  /** platform admins choose the organization; organization admins always use their own */
  tenant?: string;
  department?: string;
  phone?: string;
  password: string;
  /** ask the person to pick their own password at first sign-in */
  mustChange: boolean;
}
export type NewLoginResult = { ok: true; created: boolean } | { ok: false; message: string; field?: string };

/** An admin creates a login for someone (`set-password` also resets an existing one in the organization). */
export async function createLogin(input: NewLoginInput, action: "create" | "set-password" = "create"): Promise<NewLoginResult> {
  try {
    const res = await fetch("/api/accounts", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ action, ...input, email: normalize(input.email) }) });
    const data = (await res.json().catch(() => ({}))) as { created?: boolean; error?: string; field?: string };
    return res.ok ? { ok: true, created: !!data.created } : { ok: false, message: data.error ?? "The account could not be created.", field: data.field };
  } catch {
    return { ok: false, message: "Couldn't reach the server. Try again." };
  }
}

/** email → role for the given emails that can sign in. */
export async function fetchLoginStatus(emails: string[]): Promise<Record<string, string>> {
  if (!emails.length) return {};
  try {
    const res = await fetch("/api/accounts", { method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store", credentials: "same-origin", body: JSON.stringify({ action: "status", emails: emails.map(normalize) }) });
    if (!res.ok) return {};
    return ((await res.json()) as { logins?: Record<string, string> }).logins ?? {};
  } catch {
    return {};
  }
}
