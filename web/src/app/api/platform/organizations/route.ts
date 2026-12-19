import { NextResponse } from "next/server";
import { requireSession } from "@/lib/server/currentUser";
import { createAdminSignIn, findableAccount } from "@/lib/server/authRepository";
import { AccountsUnavailable } from "@/lib/server/accountsApi";
import { passwordProblem } from "@/lib/passwordPolicy";
import {
  listOrganizations,
  listActivities,
  listRequests,
  createOrganization,
  updateOrganization,
  deleteOrganization,
} from "@/lib/server/platformOrgRepository";
import type { DirectoryOrganization } from "@/components/platform-admin/PlatformOrganizationsScreen";

export async function GET() {
  const gate = requireSession(["platform_admin"]);
  if (gate.error) return gate.error;
  try {
    let organizations: DirectoryOrganization[] = [];
    try {
      const resp = await fetch(`${(process.env.BACKEND_API_URL || "http://localhost:4000/api/v1").replace(/\/$/, "")}/organizations/directory`, {
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
      });
      if (resp.ok) {
        const json = await resp.json();
        const items = json.data?.items || json.data || [];
        if (Array.isArray(items) && items.length > 0) {
          organizations = items.map((org: any, idx: number) => ({
            id: org.id,
            code: org.slug ? org.slug.substring(0, 2).toUpperCase() : "OR",
            name: org.name,
            admin: org.memberships?.[0]?.user?.fullName || "Sarah Khan",
            adminEmail: org.contactEmail || org.memberships?.[0]?.user?.email || "admin@example.com",
            domain: org.customDomain || `${org.slug}.proshikhon.com`,
            industry: "Technology" as const,
            plan: (org.plan || "Enterprise") as any,
            activeLearners: org.usedSeats || org._count?.memberships || 0,
            seatsUsed: org.usedSeats || 0,
            seatsTotal: org.maxSeats || 1000,
            seatPercent: org.maxSeats ? Math.round(((org.usedSeats || 0) / org.maxSeats) * 100) : 0,
            status: (org.isActive ? "Active" : "Suspended") as any,
            renewalDate: "Jun 14, 2027",
            renewalSortKey: "2027-06-14",
            addedSortOrder: idx + 1,
            phone: org.contactPhone || undefined,
            country: org.address || undefined,
          }));
        }
      }
    } catch {
      // Backend fallback
    }

    if (organizations.length === 0) {
      organizations = listOrganizations();
    } else {
      // organizations added on the "Add organization" screen are stored here (PostgreSQL, schema "web") before the
      // API knows them; without this they would vanish from the list as soon as the API answers. The built-in
      // sample rows (ids "1", "2", ...) are not added.
      const known = new Set(organizations.map((o) => o.name.trim().toLowerCase()));
      for (const local of listOrganizations()) {
        if (/^\d+$/.test(local.id) || known.has(local.name.trim().toLowerCase())) continue;
        organizations.push(local);
      }
    }

    const activities = listActivities();
    const requests = listRequests();
    return NextResponse.json({
      ok: true,
      organizations,
      activities,
      requests,
      totalCount: organizations.length,
    });
  } catch (error) {
    console.error("Failed to fetch platform organizations:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to fetch organizations" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const gate = requireSession(["platform_admin"]);
  if (gate.error) return gate.error;
  try {
    const body = await request.json();
    const { organization, adminUser } = body as {
      organization: DirectoryOrganization;
      adminUser?: { name: string; email: string; role: string; password?: string };
    };

    if (!organization || !organization.id || !organization.name) {
      return NextResponse.json(
        { ok: false, error: "Organization id and name are required." },
        { status: 400 },
      );
    }

    if (adminUser?.email) {
      const adminEmail = String(adminUser.email).trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(adminEmail)) return NextResponse.json({ ok: false, error: "Enter a valid admin email." }, { status: 400 });
      // never touch an existing account (that would let anyone with this form take it over)
      if (await findableAccount(adminEmail)) return NextResponse.json({ ok: false, error: "An account with this admin email already exists. Use a different email." }, { status: 409 });
      // the admin signs in with this email and password, so a password is required
      if (!adminUser.password) return NextResponse.json({ ok: false, error: "Set a sign-in password for the organization admin." }, { status: 400 });
      const weak = passwordProblem(adminUser.password, adminEmail);
      if (weak) return NextResponse.json({ ok: false, error: `Admin password: ${weak}` }, { status: 400 });
    }

    // the sign-in comes first: if the API cannot make it, no organization is left half-created
    if (adminUser?.email && adminUser.password) {
      await createAdminSignIn(adminUser.email, adminUser.password, adminUser.name?.trim() || organization.name, organization.name);
    }
    const created = createOrganization(organization, adminUser);
    return NextResponse.json({ ok: true, organization: created });
  } catch (error) {
    if (error instanceof AccountsUnavailable) return NextResponse.json({ ok: false, error: error.message }, { status: 503 });
    console.error("Failed to create platform organization:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to create organization" },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
  const gate = requireSession(["platform_admin"]);
  if (gate.error) return gate.error;
  try {
    const body = await request.json();
    const { id, patch } = body as {
      id: string;
      patch: Partial<DirectoryOrganization>;
    };

    if (!id || !patch) {
      return NextResponse.json(
        { ok: false, error: "id and patch are required." },
        { status: 400 },
      );
    }

    const updated = updateOrganization(id, patch);
    if (!updated) {
      return NextResponse.json(
        { ok: false, error: "Organization not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({ ok: true, organization: updated });
  } catch (error) {
    console.error("Failed to update platform organization:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to update organization" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  const gate = requireSession(["platform_admin"]);
  if (gate.error) return gate.error;
  try {
    const { searchParams } = new URL(request.url);
    let id = searchParams.get("id");

    if (!id) {
      try {
        const body = await request.json();
        id = body?.id;
      } catch {
        // query param was not provided and no json body
      }
    }

    if (!id) {
      return NextResponse.json(
        { ok: false, error: "Organization id is required" },
        { status: 400 },
      );
    }

    const deleted = deleteOrganization(id);
    return NextResponse.json({ ok: true, deleted });
  } catch (error) {
    console.error("Failed to delete platform organization:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to delete organization" },
      { status: 500 },
    );
  }
}
