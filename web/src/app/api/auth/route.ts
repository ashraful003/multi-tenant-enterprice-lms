import { NextResponse } from "next/server";
import { authenticate, findableAccount, lookupAccount, registerAccount, setPassword, type RegistrationInput } from "@/lib/server/authRepository";
import { AccountsUnavailable } from "@/lib/server/accountsApi";
import {
  clearFailures,
  clearSessionCookies,
  clientIp,
  consumeResetToken,
  createResetToken,
  createSession,
  getSession,
  lockedUntil,
  peekResetToken,
  recordFailure,
  revokeAllSessions,
  revokeSession,
  setSessionCookies,
} from "@/lib/server/authSession";
import { syncLearningRecords } from "@/lib/server/learningRecords";
import { syncShared } from "@/lib/server/sharedAccount";
import { passwordProblem } from "@/lib/passwordPolicy";
import type { SessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

type Body = Record<string, unknown>;
const text = (v: unknown, max = 200) => (typeof v === "string" ? v.slice(0, max) : "");
const bad = (error: string, status = 400, extra: Record<string, unknown> = {}) => NextResponse.json({ error, ...extra }, { status });
const GENERIC_LOGIN_ERROR = "Invalid email or password.";

function signedIn(user: SessionUser, mustChangePassword: boolean, status = 200) {
  const { token, expires } = createSession(user.email, user.role, mustChangePassword);
  const res = NextResponse.json({ user, mustChangePassword }, { status });
  setSessionCookies(res, token, expires, user.role);
  return res;
}

const maskEmail = (email: string) => email.replace(/^(.)(.*)(.@.*)$/, (_m, a: string, mid: string, b: string) => a + "*".repeat(Math.min(mid.length, 6)) + b);

/** Who is signed in (used by the app to resync after reloads). */
export function GET() {
  const session = getSession();
  // "nobody is signed in" is a normal answer for this check, not an error
  if (!session) return NextResponse.json({ user: null });
  return NextResponse.json({ user: lookupAccount(session.email), mustChangePassword: session.mustChangePassword });
}

/** Server-side accounts: sign-in, sign-out, sign-up, password reset and change. */
export async function POST(request: Request) {
  try {
    return await handle(request);
  } catch (e) {
    if (e instanceof AccountsUnavailable) return bad(e.message, 503);
    throw e;
  }
}

async function handle(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return bad("Invalid request.");
  }
  const action = text(body.action, 20);
  const email = text(body.email).trim().toLowerCase();

  switch (action) {
    case "login": {
      const ip = clientIp();
      const until = lockedUntil(email, ip);
      if (until) {
        const minutes = Math.max(1, Math.ceil((until - Date.now()) / 60_000));
        return bad(`Too many failed sign-in attempts. Try again in ${minutes} minute${minutes > 1 ? "s" : ""}.`, 429);
      }
      const signIn = await authenticate(email, text(body.password, 200));
      if (!signIn) {
        recordFailure(email, ip);
        return bad(GENERIC_LOGIN_ERROR, 401);
      }
      const { user, mustChangePassword } = signIn;
      clearFailures(email);
      await syncShared(user.email); // what was done in the phone app
      if (user.role === "learner") {
        await syncLearningRecords(user).catch((e) => console.error("[learning] sign-in: could not sync", e instanceof Error ? e.message : e));
      }
      return signedIn(user, mustChangePassword);
    }

    case "logout": {
      const session = getSession();
      if (session) revokeSession(session.sid);
      const res = NextResponse.json({ ok: true });
      clearSessionCookies(res);
      return res;
    }

    case "register": {
      const result = await registerAccount(body as unknown as RegistrationInput);
      return result.ok ? signedIn(result.user, false, 201) : NextResponse.json(result, { status: 400 });
    }

    // Step 1 of "forgot password": always the same answer, so the form can't be used to discover accounts.
    case "reset-request": {
      const response: Record<string, unknown> = { ok: true, message: "If an account exists for that email, a password reset link has been sent. It expires in 30 minutes." };
      if (/^\S+@\S+\.\S+$/.test(email) && (await findableAccount(email))) {
        const token = createResetToken(email);
        const link = `/reset-password?token=${token}`;
        // There is no mail server yet. Development builds hand the link back so the flow can be tested;
        // production must email it instead (and never log or return it).
        if (process.env.NODE_ENV !== "production") {
          console.info(`[auth] dev password reset link for ${email}: ${link}`);
          response.devResetLink = link;
        }
      }
      return NextResponse.json(response);
    }

    case "reset-check": {
      const owner = peekResetToken(text(body.token, 100));
      return owner ? NextResponse.json({ valid: true, email: maskEmail(owner) }) : bad("This reset link is invalid or has expired. Request a new one.", 410);
    }

    // Step 2: a valid one-time link + a strong new password. Signs the account out everywhere.
    case "reset": {
      const token = text(body.token, 100);
      const password = text(body.password, 200);
      const owner = peekResetToken(token);
      if (!owner) return bad("This reset link is invalid or has expired. Request a new one.", 410);
      const weak = passwordProblem(password, owner);
      if (weak) return bad(weak);
      if (!consumeResetToken(token)) return bad("This reset link is invalid or has expired. Request a new one.", 410);
      await setPassword(owner, password);
      revokeAllSessions(owner);
      clearFailures(owner);
      return NextResponse.json({ ok: true });
    }

    case "change": {
      const session = getSession();
      if (!session) return bad("Please sign in again.", 401);
      if (email && email !== session.email) return bad("Please sign in again.", 401);
      if (!(await authenticate(session.email, text(body.current, 200)))) {
        recordFailure(session.email, clientIp());
        return bad("Your current password is incorrect.", 403);
      }
      const password = text(body.password, 200);
      const weak = passwordProblem(password, session.email);
      if (weak) return bad(weak);
      if (password === text(body.current, 200)) return bad("Choose a password different from your current one.");
      await setPassword(session.email, password);
      // every other device is signed out; this one gets a fresh session without the "must change" flag
      revokeAllSessions(session.email);
      const user = lookupAccount(session.email);
      if (!user) return bad("Account not found.", 404);
      return signedIn(user, false);
    }

    default:
      return bad("Unknown action.");
  }
}
