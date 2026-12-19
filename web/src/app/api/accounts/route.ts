import { NextResponse } from "next/server";
import { requireSession } from "@/lib/server/currentUser";
import { loginStatus, lookupAccount, PROVISION_ROLES, provisionAccount, type ProvisionRole } from "@/lib/server/authRepository";
import { AccountsUnavailable } from "@/lib/server/accountsApi";

export const dynamic = "force-dynamic";

/**
 * Admins create sign-in accounts for other people. Self-registration (/signup) only ever
 * creates learners; trainers and organization (HR) admins exist only through this route.
 *  - an organization admin acts inside their own organization only
 *  - a platform admin chooses the organization
 */
const text = (v: unknown, max = 200) => (typeof v === "string" ? v.slice(0, max) : "");

function adminScope() {
  const gate = requireSession(["org_admin", "platform_admin"]);
  if (gate.error) return { error: gate.error };
  const me = lookupAccount(gate.session.email);
  if (!me) return { error: NextResponse.json({ error: "Please sign in again." }, { status: 401 }) };
  if (me.role === "org_admin" && !me.tenant) return { error: NextResponse.json({ error: "Your account isn't linked to an organization." }, { status: 403 }) };
  return { me };
}

/** `action: "status"` — which emails can sign in; `action: "create"` — a new account; `action: "set-password"` — create, or give an existing account in the organization a new password. */
export async function POST(request: Request) {
  const scope = adminScope();
  if (scope.error) return scope.error;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const action = text(body.action, 20);
  // which of these emails can sign in (sent in the body, so addresses never land in URLs or logs)
  if (action === "status") {
    const emails = Array.isArray(body.emails) ? body.emails.filter((e): e is string => typeof e === "string") : [];
    return NextResponse.json({ logins: loginStatus(emails, scope.me.role === "org_admin" ? scope.me.tenant : null) });
  }
  if (action !== "create" && action !== "set-password") return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  const role = text(body.role, 20) as ProvisionRole;
  if (!PROVISION_ROLES.includes(role)) return NextResponse.json({ error: "Choose learner, trainer or organization admin.", field: "role" }, { status: 400 });
  const tenant = scope.me.role === "org_admin" ? scope.me.tenant! : text(body.tenant, 120).trim();
  const email = text(body.email).trim().toLowerCase();
  if (email === scope.me.email) return NextResponse.json({ error: "Change your own password from your profile instead.", field: "email" }, { status: 400 });

  const result = await provisionAccount(
    {
      name: text(body.name, 80),
      email,
      role,
      tenant,
      department: text(body.department, 80),
      phone: text(body.phone, 30),
      password: text(body.password, 200),
      mustChange: body.mustChange !== false,
    },
    { allowExisting: action === "set-password" },
  ).catch((e) => {
    if (!(e instanceof AccountsUnavailable)) throw e;
    return { ok: false as const, status: 503, field: undefined, message: e.message };
  });
  if (!result.ok) return NextResponse.json({ error: result.message, field: result.field }, { status: result.status });
  return NextResponse.json({ ok: true, created: result.created, user: { email: result.user.email, role: result.user.role, tenant: result.user.tenant, name: result.user.name } }, { status: result.created ? 201 : 200 });
}
