import { NextResponse } from "next/server";
import { parseProfileUpdate, type UserProfile } from "@/lib/profile";
import { getSession } from "@/lib/server/currentUser";
import { getProfile, updateProfile } from "@/lib/server/profileRepository";
import { shareProfile, syncShared } from "@/lib/server/sharedAccount";
import type { Role } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Check if viewer has permission to view target user's profile */
function canViewProfile(
  viewerEmail: string,
  viewerRole: Role,
  viewerTenant: string | null,
  target: UserProfile
): boolean {
  if (viewerEmail === target.email.toLowerCase()) return true;

  // 1. Platform Admin has global access to view any user profile
  if (viewerRole === "platform_admin") return true;

  const sameTenant =
    (viewerTenant && target.tenant && viewerTenant.toLowerCase() === target.tenant.toLowerCase()) ||
    (!viewerTenant && target.tenant === "Acme Corp") ||
    (viewerTenant === "Acme Corp" && !target.tenant);

  // 2. Org Admin can view any user in their organization/tenant
  if (viewerRole === "org_admin") {
    if (sameTenant || target.tenant === "Acme Corp") return true;
  }

  // 3. Trainer can view learners, or users in same tenant
  if (viewerRole === "trainer") {
    if (target.role === "learner") return true;
    if (sameTenant) return true;
  }

  // 4. Learner can view trainers/instructors, or users in same tenant
  if (viewerRole === "learner") {
    if (target.role === "trainer") return true;
    if (sameTenant) return true;
  }

  return false;
}

/** The signed-in account's profile or an authorized cross-role view. */
export async function GET(request: Request) {
  const session = getSession();
  if (!session) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const requested = new URL(request.url).searchParams.get("email")?.trim().toLowerCase();
  const targetEmail = requested || session.email.toLowerCase();
  if (targetEmail === session.email.toLowerCase()) await syncShared(targetEmail); // changes made in the phone app

  const targetProfile = getProfile(targetEmail);
  if (!targetProfile) return NextResponse.json({ error: "Account not found." }, { status: 404 });

  if (targetEmail !== session.email.toLowerCase()) {
    const viewerProfile = getProfile(session.email);
    const viewerTenant = viewerProfile?.tenant ?? null;

    if (!canViewProfile(session.email.toLowerCase(), session.role, viewerTenant, targetProfile)) {
      return NextResponse.json({ error: "You do not have permission to view this profile." }, { status: 403 });
    }
  }

  return NextResponse.json(targetProfile);
}

export async function PUT(request: Request) {
  const session = getSession();
  if (!session) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  if (session.mustChangePassword) return NextResponse.json({ error: "Please change your password first." }, { status: 403 });
  const parsed = parseProfileUpdate(await request.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const profile = updateProfile(session.email, parsed.update);
  if (!profile) return NextResponse.json({ error: "Account not found." }, { status: 404 });
  await shareProfile(session.email, parsed.update);
  return NextResponse.json(profile);
}
