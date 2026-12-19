import "server-only";
import { getDb } from "./db";
import { getSession } from "./authSession";

/**
 * The NestJS API, on behalf of whoever is signed in here. The web server swaps its service key for a
 * short-lived token for that person, so the API applies its own role and organization checks.
 */
const base = () => (process.env.BACKEND_API_URL || "http://localhost:4000/api/v1").replace(/\/$/, "");

const tokens = new Map<string, { token: Promise<string>; expires: number }>();

export class LmsUnavailable extends Error {}

export async function lmsToken(): Promise<string | null> {
  const session = getSession();
  if (!session) return null;
  const who = `${session.email}|${session.role}`;
  const cached = tokens.get(who);
  if (cached && cached.expires > Date.now()) return cached.token;

  const entry = { token: requestToken(session), expires: Date.now() + 30_000 };
  tokens.set(who, entry);
  entry.token.then(
    () => (entry.expires = Date.now() + 9 * 60_000),
    () => tokens.delete(who),
  );
  return entry.token;
}

async function requestToken(session: { email: string; role: string }) {
  const person = getDb().prepare("SELECT full_name, tenant FROM users WHERE email = ?").get(session.email) as
    | { full_name: string; tenant: string }
    | undefined;
  const key = process.env.LEARNING_SERVICE_KEY || "";
  const res = await fetch(`${base()}/internal/auth/token`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-service-key": key },
    body: JSON.stringify({
      email: session.email,
      fullName: person?.full_name || session.email,
      role: session.role,
      tenant: person?.tenant || undefined,
    }),
    cache: "no-store",
  }).catch(() => null);
  if (!res?.ok) throw new LmsUnavailable("The training service is unavailable right now.");
  const { data } = (await res.json()) as { data: { accessToken: string } };
  return data.accessToken;
}

export const lmsUrl = (path: string) => `${base()}/${path.replace(/^\//, "")}`;
