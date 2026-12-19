import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSession } from "@/lib/server/authSession";
import { demoUsers, isRole, ROLE_COOKIE, type Role } from "@/lib/session";
import { getDb } from "@/lib/server/db";
import {
  getNotificationsForUser,
  createAppNotification,
  updateUserNotificationState,
  markAllUserNotificationsRead,
} from "@/lib/server/notificationsRepository";
import { shareNotificationState, syncShared } from "@/lib/server/sharedAccount";

export const dynamic = "force-dynamic";

function resolveUser() {
  const session = getSession();
  if (session) {
    const userRow = getDb().prepare("SELECT tenant FROM users WHERE email = ?").get(session.email) as { tenant: string } | undefined;
    return { email: session.email, role: session.role, tenant: userRow?.tenant || "Acme Corp" };
  }
  const roleCookie = cookies().get(ROLE_COOKIE)?.value;
  const role: Role = isRole(roleCookie) ? roleCookie : "learner";
  const email = demoUsers[role].email;
  const userRow = getDb().prepare("SELECT tenant FROM users WHERE email = ?").get(email) as { tenant: string } | undefined;
  return { email, role, tenant: userRow?.tenant || "Acme Corp" };
}

export async function GET() {
  const user = resolveUser();
  if (getSession()) await syncShared(user.email); // notifications from the API and the phone app
  const items = getNotificationsForUser(user.email, user.role, user.tenant);
  const unreadCount = items.filter((n) => n.unread).length;
  return NextResponse.json({ items, unreadCount, email: user.email, role: user.role });
}

export async function POST(request: Request) {
  const user = resolveUser();
  // announcements reach other people (and their phones): only administrators send them
  const signedIn = getSession()?.role;
  if (signedIn !== "org_admin" && signedIn !== "platform_admin") {
    return NextResponse.json({ error: "Only an administrator can send announcements." }, { status: 403 });
  }
  try {
    const body = await request.json();
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const {
      kind = "announcement",
      category = "announcements",
      title,
      body: contentBody,
      detailedMessage,
      actionUrl,
      actionLabel,
      targetRole = "all",
      targetTenant = "all",
      targetEmail = "",
      courseId,
      meta,
    } = body;

    if (!title || !contentBody) {
      return NextResponse.json({ error: "Title and body are required" }, { status: 400 });
    }

    // Role-based validation
    let resolvedTenant = targetTenant;
    let resolvedRole = targetRole;

    if (user.role === "org_admin") {
      // Org admin announcements belong to their organization
      resolvedTenant = user.tenant;
    }

    const id = createAppNotification({
      kind,
      category,
      title,
      body: contentBody,
      detailedMessage,
      actionUrl,
      actionLabel,
      targetRole: resolvedRole,
      targetTenant: resolvedTenant,
      targetEmail,
      courseId,
      meta,
    });

    return NextResponse.json({ success: true, id });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error)?.message || "Failed to create notification" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const user = resolveUser();
  try {
    const body = await request.json();
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    if (body.allRead === true) {
      const unread = getNotificationsForUser(user.email, user.role, user.tenant).filter((n) => n.unread);
      markAllUserNotificationsRead(user.email, user.role, user.tenant);
      if (getSession()) for (const n of unread) await shareNotificationState(user.email, n.id, { read: true });
    } else if (typeof body.id === "string") {
      const state = {
        read: typeof body.read === "boolean" ? body.read : undefined,
        deleted: typeof body.deleted === "boolean" ? body.deleted : undefined,
      };
      if (!body.id.startsWith("shared-")) {
        updateUserNotificationState(user.email, body.id, { ...state, archived: typeof body.archived === "boolean" ? body.archived : undefined });
      }
      if (getSession() && (state.read !== undefined || state.deleted !== undefined)) await shareNotificationState(user.email, body.id, state);
    } else {
      return NextResponse.json({ error: "Specify id or allRead: true" }, { status: 400 });
    }

    const items = getNotificationsForUser(user.email, user.role, user.tenant);
    const unreadCount = items.filter((n) => n.unread).length;
    return NextResponse.json({ items, unreadCount, email: user.email, role: user.role });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error)?.message || "Failed to update notification" }, { status: 500 });
  }
}
