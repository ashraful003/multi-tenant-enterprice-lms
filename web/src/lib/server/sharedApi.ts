import "server-only";

/**
 * Calls to the API about the data a person shares between the website and the phone app. A failure is logged
 * and answered with null: the page then shows this app's copy, which is brought up to date on a later visit.
 * (This file imports nothing from the rest of the app, so anything may use it.)
 */
const base = () => (process.env.BACKEND_API_URL || "http://localhost:4000/api/v1").replace(/\/$/, "");

async function call<T>(path: string, body: object, timeoutMs = 5_000): Promise<T | null> {
  const key = process.env.LEARNING_SERVICE_KEY;
  if (!key) {
    console.error("[shared] LEARNING_SERVICE_KEY is not set; see web/README.md");
    return null;
  }
  try {
    const res = await fetch(`${base()}/internal/${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-service-key": key },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    const json = await res.json().catch(() => null);
    if (res.ok && json) return json.data as T;
    // no account in the API: a demo visitor who never signed in, nothing to share
    if (json?.error?.code !== "ACCOUNT_NOT_FOUND") console.error(`[shared] ${path}: the API answered ${res.status} ${json?.error?.code ?? ""}`);
  } catch (e) {
    console.error(`[shared] the API can't be reached at ${base()} (${e instanceof Error ? e.message : e})`);
  }
  return null;
}

export interface SharedNotice {
  id: string;
  kind: "server" | "app";
  /** set when the website raised it, so it is not listed twice there */
  webRef: string;
  title: string;
  body: string;
  href: string;
  category: string;
  read: boolean;
  deleted: boolean;
  createdAt: string;
}

export interface SharedState {
  userId: string;
  profile: { fullName: string; phone: string; location: string; bio: string; dateOfBirth: string; gender: string };
  photo: { base64: string | null } | null;
  settings: { theme: string | null; language: string | null; emailNotifications: boolean | null } | null;
  courses: { ref: string; lessons: string[] }[];
  certificates: SharedCertificate[];
  bookmarks: { ref: string; on: boolean }[];
  notifications: SharedNotice[];
}

export interface SharedCertificate {
  id: string;
  /** the course's id here, or "" for a course the website doesn't have */
  ref: string;
  title: string;
  instructor: string;
  credentialId: string;
  issuedAt: string;
}

export interface OutgoingNotice {
  webRef: string;
  title: string;
  body: string;
  href?: string;
  category?: string;
  read?: boolean;
  at?: string;
}

export const sharedApi = {
  sync: (body: object) => call<SharedState>("sync", body),
  change: async (email: string, change: object) => !!(await call<{ saved: boolean }>("sync/change", { email, ...change })),
  /** The courses offered here, which the phone app lists too. */
  catalogue: async (courses: object[]) => !!(await call<{ listed: number }>("catalogue", { courses }, 30_000)),
};

export const inboxRef = (id: number, atMs: number) => `inbox-${id}-${atMs}`;

export function outgoingNotice(row: { id: number; title: string; body: string; topic: string; href: string; at_ms: number; read?: number }): OutgoingNotice {
  return {
    webRef: inboxRef(Number(row.id), Number(row.at_ms)),
    title: row.title.slice(0, 300),
    body: row.body.slice(0, 3000),
    href: row.href.slice(0, 300),
    category: row.topic.slice(0, 40),
    read: Number(row.read ?? 0) === 1,
    at: new Date(Number(row.at_ms)).toISOString(),
  };
}
