/**
 * Browser storage policy.
 *
 * - Personal data (notes, favorites, quiz progress, drafts, profile cache) is stored per account,
 *   under `<key>@<account email>`, so another account on the same browser never sees it.
 * - Account information (who is signed in, their profile/photo cache) is wiped at sign-out.
 * - Only Proshikhon data that carries no account information may be shared between the
 *   accounts of one browser, through `sharedStorage` — and only for keys on its allowlist,
 *   with account-identifying fields stripped before saving.
 */
import { ACCOUNT_STORAGE_KEY, AVATAR_STORAGE_KEY, PROFILE_STORAGE_KEY, currentAccountEmail } from "./session";

const ACCOUNT_SEPARATOR = "@@";

/** Keys that held other accounts' details or credentials in older versions — always removed. */
const LEGACY_KEYS = [
  "proshikhon_known_accounts",
  "proshikhon_accounts",
  "proshikhon_admin_orgs",
  "proshikhon_new_org_draft",
  "proshikhon:favorite-files",
  // Platform Admin settings + activity cached by an older version (now served by the server, admins only)
  "proshikhon.platformSettings.v1",
  AVATAR_STORAGE_KEY,
  PROFILE_STORAGE_KEY,
];
/** Unscoped personal keys from older versions (notes, quiz progress, trainer preview) — removed, they were readable by any account. */
const LEGACY_PREFIXES = ["proshikhon-notes:", "studio-preview-"];

/**
 * Shareable Proshikhon data (no account information): key → fields that must never be stored.
 * Add a key here only when every account on the browser may see its content.
 */
const SHARED_ALLOWLIST: Record<string, string[]> = {
  // UI preferences that are the same for everyone on this device
  "proshikhon_shared:ui": ["email", "name", "phone", "userId"],
};
const ACCOUNT_FIELDS = ["email", "name", "fullName", "phone", "password", "adminPassword", "avatar", "avatarUrl", "userId", "owner"];

function safe<T>(fn: () => T, fallback: T): T {
  try {
    return typeof window === "undefined" ? fallback : fn();
  } catch {
    return fallback;
  }
}

const scoped = (key: string, email: string) => `${key}${ACCOUNT_SEPARATOR}${email.trim().toLowerCase()}`;

/** Per-account storage: data belongs to the signed-in account only. Without a signed-in account nothing is stored. */
export const accountStorage = {
  get(key: string, store: Storage | null = safe(() => localStorage, null)): string | null {
    const email = currentAccountEmail();
    return email && store ? safe(() => store.getItem(scoped(key, email)), null) : null;
  },
  set(key: string, value: string, store: Storage | null = safe(() => localStorage, null)) {
    const email = currentAccountEmail();
    if (email && store) safe(() => store.setItem(scoped(key, email), value), undefined);
  },
  remove(key: string, store: Storage | null = safe(() => localStorage, null)) {
    const email = currentAccountEmail();
    if (email && store) safe(() => store.removeItem(scoped(key, email)), undefined);
  },
};

/** Account-scoped sessionStorage (tab-only drafts such as an in-progress quiz). */
export const accountSessionStorage = {
  get: (key: string) => accountStorage.get(key, safe(() => sessionStorage, null)),
  set: (key: string, value: string) => accountStorage.set(key, value, safe(() => sessionStorage, null)),
  remove: (key: string) => accountStorage.remove(key, safe(() => sessionStorage, null)),
};

function stripAccountFields(value: unknown, extra: string[]): unknown {
  if (Array.isArray(value)) return value.map((v) => stripAccountFields(v, extra));
  if (!value || typeof value !== "object") return value;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value)) if (!ACCOUNT_FIELDS.includes(k) && !extra.includes(k)) out[k] = stripAccountFields(v, extra);
  return out;
}

/** Data every account on this browser may see: allowlisted keys only, account fields removed. */
export const sharedStorage = {
  get<T>(key: string): T | null {
    if (!(key in SHARED_ALLOWLIST)) return null;
    return safe(() => {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : null;
    }, null);
  },
  set(key: string, value: unknown) {
    const banned = SHARED_ALLOWLIST[key];
    if (!banned) throw new Error(`"${key}" is not a shareable storage key`);
    safe(() => localStorage.setItem(key, JSON.stringify(stripAccountFields(value, banned))), undefined);
  },
};

/** Remove data from older versions that exposed account details or another account's personal data. */
export function purgeLegacyStorage() {
  safe(() => {
    for (const store of [localStorage, sessionStorage]) {
      for (const key of Object.keys(store)) {
        if (LEGACY_KEYS.includes(key) || LEGACY_PREFIXES.some((p) => key.startsWith(p)) || (key.startsWith("proshikhon-quiz:") && !key.includes(ACCOUNT_SEPARATOR))) {
          store.removeItem(key);
        }
      }
    }
  }, undefined);
}

/** At sign-out: drop the account information of the account that is leaving (its own notes etc. stay, scoped to it). */
export function clearAccountInformation(email: string | null | undefined) {
  safe(() => {
    localStorage.removeItem(ACCOUNT_STORAGE_KEY);
    if (email) {
      const lower = email.trim().toLowerCase();
      localStorage.removeItem(`${AVATAR_STORAGE_KEY}:${lower}`);
      localStorage.removeItem(`${PROFILE_STORAGE_KEY}:${lower}`);
    }
    // tab-only drafts never outlive the sign-in
    for (const key of Object.keys(sessionStorage)) if (key.includes(ACCOUNT_SEPARATOR)) sessionStorage.removeItem(key);
  }, undefined);
}
