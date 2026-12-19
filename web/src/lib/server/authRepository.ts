import "server-only";
import { getDb } from "./db";
import { AccountRefused, accountsApi, type ApiAccount } from "./accountsApi";
import { ensureAccount } from "./accountRepository";
import { demoUsers, isRole, type SessionUser } from "@/lib/session";
import { passwordProblem } from "@/lib/passwordPolicy";

/**
 * Who people are on the website. Their passwords are in the API (see accountsApi.ts): one account for the website
 * and the phone app.
 */

const normalize = (email: string) => email.trim().toLowerCase();

interface UserRow {
  email: string;
  role: string;
  full_name: string;
  phone: string;
  location: string;
  tenant: string | null;
  department: string | null;
  member_since: string;
  avatar: string | null;
}

function toSessionUser(row: UserRow): SessionUser {
  const demo = Object.values(demoUsers).find((u) => u.email === row.email);
  return {
    role: isRole(row.role) ? row.role : "learner",
    name: row.full_name,
    email: row.email,
    phone: row.phone || "—",
    tenant: row.tenant,
    department: row.department,
    location: row.location || "Bangladesh",
    memberSince: row.member_since,
    // no photo yet: the account's own demo default only
    avatarUrl: row.avatar === null ? demo?.avatarUrl ?? null : row.avatar || null,
  };
}

function userRow(email: string) {
  getDb(); // make sure demo users are seeded
  return getDb().prepare("SELECT email, role, full_name, phone, location, tenant, department, member_since, avatar FROM users WHERE email = ?").get(email) as UserRow | undefined;
}

/**
 * The website keeps no passwords, only the fact that this person has one (the admin screens show it). A row
 * from before passwords moved to the API is blanked here when its password changes.
 */
function markPassword(email: string, changed = false) {
  getDb()
    .prepare(
      changed
        ? `INSERT INTO auth_credentials (email, salt, hash) VALUES (?, '', '')
           ON CONFLICT(email) DO UPDATE SET salt = '', hash = '', temporary = 0, updated_at = datetime('now')`
        : "INSERT OR IGNORE INTO auth_credentials (email, salt, hash) VALUES (?, '', '')",
    )
    .run(normalize(email));
}

/** A new password for an account, already authorised by the caller (a reset link, or the old password). */
export async function setPassword(email: string, password: string) {
  const row = userRow(normalize(email));
  await accountsApi.setPassword(normalize(email), password, row ? { fullName: row.full_name, role: row.role, tenant: row.tenant ?? undefined } : undefined);
  markPassword(email, true);
}

export function accountExists(email: string) {
  return !!userRow(normalize(email));
}

export function lookupAccount(email: string): SessionUser | null {
  const row = userRow(normalize(email));
  return row ? toSessionUser(row) : null;
}

const isBuiltInDemo = (email: string) => Object.values(demoUsers).some((u) => u.email === email);

const today = () => new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });

/** The website's record of a person who has just signed in; someone who registered on the phone gets one now. */
function linkedRow(account: ApiAccount): UserRow {
  const row = userRow(account.email);
  if (!row) {
    ensureAccount({
      role: account.role,
      name: account.fullName,
      email: account.email,
      phone: account.phone || "—",
      tenant: account.organization,
      department: account.department,
      location: account.location || "Bangladesh",
      memberSince: today(),
    });
  } else if (!row.tenant && account.organization) {
    // joined an organization on the phone since the last visit
    getDb().prepare("UPDATE users SET tenant = ?, department = ? WHERE email = ?").run(account.organization, account.department, account.email);
  }
  markPassword(account.email);
  return userRow(account.email)!;
}

export interface SignIn {
  user: SessionUser;
  mustChangePassword: boolean;
}

/** null = wrong email or password. Throws AccountsUnavailable when the API cannot be asked. */
export async function authenticate(email: string, password: string): Promise<SignIn | null> {
  const normalized = normalize(email);
  if (!/^\S+@\S+\.\S+$/.test(normalized) || !password) return null;
  try {
    const account = await accountsApi.verify(normalized, password);
    return { user: toSessionUser(linkedRow(account)), mustChangePassword: account.mustChangePassword };
  } catch (e) {
    if (e instanceof AccountRefused) return null;
    throw e;
  }
}

/** Is there an account with this email, on the website or made in the phone app? */
export async function findableAccount(email: string) {
  const normalized = normalize(email);
  return accountExists(normalized) || accountsApi.exists(normalized);
}

export interface RegistrationInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

export type RegistrationResult = { ok: true; user: SessionUser } | { ok: false; field: keyof RegistrationInput; message: string };

/** Self-registration — always a learner. Trainers and organization admins are created by an admin. */
export async function registerAccount(input: RegistrationInput): Promise<RegistrationResult> {
  const email = normalize(input.email ?? "");
  const name = (input.fullName ?? "").trim();
  if (!name) return { ok: false, field: "fullName", message: "Please enter your full name." };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { ok: false, field: "email", message: "Please enter a valid email address." };
  const weak = passwordProblem(input.password ?? "", email);
  if (weak) return { ok: false, field: "password", message: weak };
  const taken = { ok: false as const, field: "email" as const, message: "An account with this email already exists. Try logging in." };
  if (accountExists(email)) return taken;
  try {
    await accountsApi.create({ email, password: input.password, fullName: name, phone: (input.phone ?? "").trim().slice(0, 30) });
  } catch (e) {
    if (e instanceof AccountRefused && e.code === "EMAIL_ALREADY_EXISTS") return taken;
    throw e;
  }
  const user: SessionUser = {
    role: "learner",
    name,
    email,
    phone: (input.phone ?? "").trim() || "—",
    // self-registered learners aren't tied to an organization; an organization admin adds people to theirs
    tenant: null,
    department: null,
    location: "Bangladesh",
    memberSince: today(),
  };
  ensureAccount(user);
  markPassword(email, true);
  return { ok: true, user };
}

/** Roles an admin may create. Learners can also register themselves; trainers and admins can't. */
export type ProvisionRole = "learner" | "trainer" | "org_admin";
export const PROVISION_ROLES: ProvisionRole[] = ["learner", "trainer", "org_admin"];

export interface ProvisionInput {
  name: string;
  email: string;
  role: ProvisionRole;
  tenant: string;
  department?: string | null;
  phone?: string;
  password: string;
  /** the person must pick their own password at first sign-in */
  mustChange: boolean;
}

export type ProvisionResult =
  | { ok: true; user: SessionUser; created: boolean }
  | { ok: false; status: number; field?: "name" | "email" | "password" | "role" | "tenant"; message: string };

/**
 * An admin creates a login (email + password) for someone in an organization, or sets a new
 * password for an existing account there. `resetOnly` refuses to create a new account.
 * Callers decide which organization the admin may act in; this never touches platform admins
 * or accounts in another organization.
 */
export async function provisionAccount(input: ProvisionInput, opts: { allowExisting: boolean }): Promise<ProvisionResult> {
  const email = normalize(input.email ?? "");
  const name = (input.name ?? "").trim();
  const tenant = (input.tenant ?? "").trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) return { ok: false, status: 400, field: "email", message: "Enter a valid email address." };
  if (!PROVISION_ROLES.includes(input.role)) return { ok: false, status: 400, field: "role", message: "Choose learner, trainer or organization admin." };
  if (!tenant) return { ok: false, status: 400, field: "tenant", message: "Choose an organization." };
  const weak = passwordProblem(input.password ?? "", email);
  if (weak) return { ok: false, status: 400, field: "password", message: weak };

  const alreadyExists = { ok: false as const, status: 409, field: "email" as const, message: "An account with this email already exists. Use “Reset password” on that person instead." };
  const outsider = { ok: false as const, status: 403, field: "email" as const, message: "This email belongs to an account outside your organization." };

  const existing = userRow(email);
  if (existing) {
    if (!opts.allowExisting) return alreadyExists;
    // never reach into another organization or a platform admin account
    if (existing.role === "platform_admin" || existing.tenant !== tenant) return outsider;
  } else if (name.length < 2) {
    return { ok: false, status: 400, field: "name", message: "Enter the person's full name." };
  }

  const department = (input.department ?? "").trim();
  try {
    await accountsApi.provision({
      email,
      password: input.password,
      fullName: existing?.full_name || name,
      role: existing?.role || input.role,
      tenant,
      department: department || undefined,
      phone: (input.phone ?? "").trim().slice(0, 30) || undefined,
      mustChange: input.mustChange,
      allowExisting: opts.allowExisting,
      knownMember: !!existing,
    });
  } catch (e) {
    if (!(e instanceof AccountRefused)) throw e;
    if (e.code === "EMAIL_ALREADY_EXISTS") return alreadyExists;
    if (e.code === "OUTSIDE_ORGANIZATION") return outsider;
    throw e;
  }

  if (existing) {
    markPassword(email, true);
    return { ok: true, user: toSessionUser(existing), created: false };
  }
  const user: SessionUser = {
    role: input.role,
    name,
    email,
    phone: (input.phone ?? "").trim() || "—",
    tenant,
    department: department || null,
    location: "Bangladesh",
    memberSince: today(),
  };
  ensureAccount(user);
  markPassword(email, true);
  return { ok: true, user, created: true };
}

/** The sign-in of a new organization's first admin, who must replace this password at first sign-in. */
export async function createAdminSignIn(email: string, password: string, fullName: string, tenant: string) {
  await accountsApi.provision({ email: normalize(email), password, fullName, role: "org_admin", tenant, mustChange: true, allowExisting: false, knownMember: false });
  markPassword(email, true);
}

/** Which of these emails already have a login in the organization (email → role). */
export function loginStatus(emails: string[], tenant: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  const db = getDb();
  for (const raw of emails.slice(0, 500)) {
    const email = normalize(raw);
    const row = db.prepare("SELECT u.role, u.tenant, c.email AS cred FROM users u LEFT JOIN auth_credentials c ON c.email = u.email WHERE u.email = ?").get(email) as { role: string; tenant: string | null; cred: string | null } | undefined;
    if (!row || (tenant !== null && row.tenant !== tenant)) continue;
    // a login works when the account has a password (or is a built-in demo account)
    if (row.cred || isBuiltInDemo(email)) out[email] = row.role;
  }
  return out;
}
