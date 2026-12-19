import "server-only";
import type { Role } from "@/lib/session";

/**
 * Passwords live in the API (PostgreSQL), so one account works on the website and in the phone app. The website
 * decides who may ask for what and calls with its service key; the API checks and stores the passwords.
 */
const base = () => (process.env.BACKEND_API_URL || "http://localhost:4000/api/v1").replace(/\/$/, "");

/** The API's refusals that are meant for the person; anything else means sign-in cannot work right now. */
const REFUSALS = new Set(["INVALID_CREDENTIALS", "ACCOUNT_SUSPENDED", "EMAIL_ALREADY_EXISTS", "OUTSIDE_ORGANIZATION", "ACCOUNT_NOT_FOUND"]);

export class AccountsUnavailable extends Error {
  constructor() {
    super("Sign-in is unavailable right now. Please try again shortly.");
  }
}

export class AccountRefused extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

export interface ApiAccount {
  email: string;
  fullName: string;
  phone: string;
  location: string;
  role: Role;
  organization: string | null;
  department: string | null;
  mustChangePassword: boolean;
}

async function call<T>(path: string, body: object): Promise<T> {
  const key = process.env.LEARNING_SERVICE_KEY;
  if (!key) {
    console.error("[accounts] LEARNING_SERVICE_KEY is not set; see web/README.md");
    throw new AccountsUnavailable();
  }
  const res = await fetch(`${base()}/internal/accounts${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-service-key": key },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  }).catch((e) => {
    console.error(`[accounts] the API can't be reached at ${base()} (${e instanceof Error ? e.message : e})`);
    throw new AccountsUnavailable();
  });
  const json = await res.json().catch(() => null);
  if (res.ok && json) return json.data as T;
  const code: string = json?.error?.code ?? "";
  if (REFUSALS.has(code)) throw new AccountRefused(code);
  console.error(`[accounts] ${path || "create"}: the API answered ${res.status} ${code}`);
  throw new AccountsUnavailable();
}

export const accountsApi = {
  verify: (email: string, password: string) => call<ApiAccount>("/verify", { email, password }),
  exists: async (email: string) => (await call<{ exists: boolean }>("/exists", { email })).exists,
  create: (account: { email: string; password: string; fullName: string; phone?: string }) => call<{ userId: string }>("", account),
  setPassword: (email: string, password: string, identity?: { fullName: string; role: string; tenant?: string }) =>
    call<{ userId: string }>("/password", { email, password, identity }),
  provision: (account: {
    email: string;
    password: string;
    fullName: string;
    role: string;
    tenant: string;
    department?: string;
    phone?: string;
    mustChange: boolean;
    allowExisting: boolean;
    knownMember: boolean;
  }) => call<{ userId: string; created: boolean }>("/provision", account),
};
