import type { UserProfile } from "@/lib/profile";

export type Role = "learner" | "trainer" | "org_admin" | "platform_admin";

/** Readable role hint for the UI, set by the server at sign-in. Never trusted for access decisions. */
export const ROLE_COOKIE = "proshikhon_role";

export const roles: Role[] = ["learner", "trainer", "org_admin", "platform_admin"];

export const roleLabels: Record<Role, string> = {
  learner: "Learner",
  trainer: "Trainer",
  org_admin: "Org Admin",
  platform_admin: "Platform Admin",
};

export interface SessionUser {
  role: Role;
  name: string;
  email: string;
  phone: string;
  tenant: string | null;
  department: string | null;
  location: string;
  memberSince: string;
  avatarUrl?: string | null;
}

export const demoUsers: Record<Role, SessionUser> = {
  learner: {
    role: "learner",
    name: "Niloy Debnath",
    email: "niloy.debnath@example.com",
    phone: "+880 17XXX XXXXX",
    tenant: "Acme Corp",
    department: "Engineering",
    location: "Dhaka, Bangladesh",
    memberSince: "Jan 15, 2024",
    avatarUrl: "/images/niloy-avatar.png",
  },
  trainer: {
    role: "trainer",
    name: "Dr. Ahmad Rahman",
    email: "ahmad.rahman@example.com",
    phone: "+880 18XXX XXXXX",
    tenant: "Acme Corp",
    department: "Data Science Academy",
    location: "Dhaka, Bangladesh",
    memberSince: "Mar 02, 2023",
  },
  org_admin: {
    role: "org_admin",
    name: "HR-L&D Manager",
    email: "hr.manager@acmecorp.com",
    phone: "+880 19XXX XXXXX",
    tenant: "Acme Corp",
    department: "Human Resources",
    location: "Dhaka, Bangladesh",
    memberSince: "Nov 10, 2022",
  },
  platform_admin: {
    role: "platform_admin",
    name: "Platform Admin",
    email: "admin@proshikhon.com",
    phone: "+880 16XXX XXXXX",
    tenant: null,
    department: null,
    location: "Dhaka, Bangladesh",
    memberSince: "Jun 01, 2022",
  },
};

export const roleHome: Record<Role, string> = {
  learner: "/learn",
  trainer: "/studio",
  org_admin: "/dashboard",
  platform_admin: "/platform-admin",
};

export function isRole(value: string | undefined | null): value is Role {
  return !!value && (roles as string[]).includes(value);
}

export function readRoleCookie(): Role | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${ROLE_COOKIE}=([^;]*)`));
  const value = match ? decodeURIComponent(match[1]) : null;
  return isRole(value) ? value : null;
}

/** Old, forgeable identity cookie — no longer set; only cleared at sign-in/out. */
export const USER_COOKIE = "proshikhon_user";
export const ACCOUNT_STORAGE_KEY = "proshikhon_session_account";

/**
 * Profile photo and full profile are cached in localStorage per account
 * (`<key>:<email>`) so one account's changes never show up in another account.
 */
export const AVATAR_STORAGE_KEY = "proshikhon_profile_avatar";
export const AVATAR_CHANGE_EVENT = "proshikhon-avatar-changed";
/** Full profile (personal info, education, skills, interests, social links) of an account. */
export const PROFILE_STORAGE_KEY = "proshikhon_profile";

export interface AvatarChangeDetail {
  email: string;
  avatarUrl: string | null;
}

const accountKey = (base: string, email: string) => `${base}:${email.trim().toLowerCase()}`;
/** true for this module's per-account keys, e.g. in a "storage" event */
export const isAccountKey = (key: string | null, base: string) => !!key && key.startsWith(`${base}:`);

/** Email of the account signed in on this browser, if any. */
export function currentAccountEmail(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(ACCOUNT_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<SessionUser>) : null;
    return parsed?.email ?? null;
  } catch {
    return null;
  }
}

/** Remove the old browser-wide photo/profile caches, which were shared by every account. */
export function clearLegacyProfileCache() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(AVATAR_STORAGE_KEY);
    localStorage.removeItem(PROFILE_STORAGE_KEY);
  } catch {
    // storage unavailable
  }
}

/** An account's cached photo: a URL, null when the photo was removed, undefined when nothing is cached. */
export function readStoredAvatar(email: string | null | undefined = currentAccountEmail()): string | null | undefined {
  if (typeof window === "undefined" || !email) return undefined;
  try {
    const value = localStorage.getItem(accountKey(AVATAR_STORAGE_KEY, email));
    if (value === null) return undefined;
    return value === "__none__" ? null : value;
  } catch {
    return undefined;
  }
}

export function writeStoredAvatar(avatarUrl: string | null | undefined, email: string | null | undefined = currentAccountEmail()) {
  if (typeof window === "undefined" || !email || avatarUrl === undefined) return;
  try {
    localStorage.setItem(accountKey(AVATAR_STORAGE_KEY, email), avatarUrl === null || avatarUrl === "" ? "__none__" : avatarUrl);

    const rawAccount = localStorage.getItem(ACCOUNT_STORAGE_KEY);
    if (rawAccount) {
      const parsed = JSON.parse(rawAccount) as SessionUser;
      if (parsed && typeof parsed === "object" && parsed.email === email) {
        parsed.avatarUrl = avatarUrl || null;
        localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(parsed));
      }
    }

    const detail: AvatarChangeDetail = { email, avatarUrl: avatarUrl || null };
    window.dispatchEvent(new CustomEvent(AVATAR_CHANGE_EVENT, { detail }));
  } catch {
    // storage full or blocked
  }
}

/** An account's full profile as cached in localStorage (null when nothing is cached for that account). */
export function readStoredProfile(email: string | null | undefined): UserProfile | null {
  if (typeof window === "undefined" || !email) return null;
  try {
    const raw = localStorage.getItem(accountKey(PROFILE_STORAGE_KEY, email));
    if (!raw) return null;
    const profile = JSON.parse(raw) as UserProfile;
    if (!profile || typeof profile !== "object" || profile.email?.toLowerCase() !== email.toLowerCase()) return null;
    return profile;
  } catch {
    return null;
  }
}

/** Cache a profile under its own account; `writeStoredProfile(null, email)` clears that account's cache. */
export function writeStoredProfile(profile: UserProfile | null, email?: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (profile) localStorage.setItem(accountKey(PROFILE_STORAGE_KEY, profile.email), JSON.stringify(profile));
    else if (email) localStorage.removeItem(accountKey(PROFILE_STORAGE_KEY, email));
  } catch {
    // storage full or blocked
  }
}
