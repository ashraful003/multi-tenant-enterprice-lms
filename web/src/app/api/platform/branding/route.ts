import { NextResponse } from "next/server";
import { requireSession } from "@/lib/server/currentUser";
import {
  getTenantBranding,
  saveTenantBranding,
  resetTenantBranding,
  listOrganizations,
  listTenantBranding,
  saveTenantBrandingAssets,
} from "@/lib/server/platformOrgRepository";

export async function GET(request: Request) {
  const gate = requireSession(["platform_admin"]);
  if (gate.error) return gate.error;
  try {
    const { searchParams } = new URL(request.url);
    const orgId = searchParams.get("orgId") || "1";

    const organizations = listOrganizations();
    const branding = getTenantBranding(orgId);

    // KPIs are calculated from the branding saved for each organization
    const orgIds = new Set(organizations.map((o) => o.id));
    const records = listTenantBranding().filter((r) => orgIds.has(r.orgId));
    const isBranded = (r: (typeof records)[number]) =>
      Boolean(r.publishedAt) || Boolean((r as { logoUrl?: string }).logoUrl) || (r.primaryColor || "").toUpperCase() !== "#2563EB";
    const totalTenants = organizations.length;
    const branded = records.filter(isBranded).length;
    const pending = records.filter((r) => r.isDraft === true).length;
    const domains = records.filter((r) => r.customDomain && r.domainConnected !== false).length;
    const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
    const stats = {
      brandedTenants: { value: `${branded} / ${totalTenants}`, helperText: `${pct(branded, totalTenants)}% of organizations` },
      pendingReviews: { value: String(pending), note: pending ? "Needs approval" : "All published" },
      defaultThemeUsage: { value: String(totalTenants - branded), note: "Using default theme" },
      customDomainsActive: { value: String(domains), helperText: `${pct(domains, branded)}% of branded tenants` },
      brandedOrgIds: records.filter(isBranded).map((r) => r.orgId),
      pendingOrgIds: records.filter((r) => r.isDraft === true).map((r) => r.orgId),
      domainOrgIds: records.filter((r) => r.customDomain && r.domainConnected !== false).map((r) => r.orgId),
      assetStatus: (
        [
          ["Logos", (r: (typeof records)[number]) => Boolean((r as { logoUrl?: string }).logoUrl) || isBranded(r)],
          ["Favicons", (r: (typeof records)[number]) => Boolean((r as { faviconUrl?: string }).faviconUrl)],
          ["Custom Domains", (r: (typeof records)[number]) => Boolean(r.customDomain && r.domainConnected !== false)],
          ["Email Templates", (r: (typeof records)[number]) => Boolean((r as { emailFooterText?: string }).emailFooterText)],
          ["Certificate Templates", (r: (typeof records)[number]) => Boolean((r as { certificateFooterText?: string }).certificateFooterText)],
        ] as const
      ).map(([label, test]) => {
        const used = records.filter(test).length;
        return { label, used, total: totalTenants, percent: pct(used, totalTenants) };
      }),
    };

    return NextResponse.json({
      ok: true,
      branding,
      organizations,
      stats,
    });
  } catch (error) {
    console.error("Failed to fetch tenant branding:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to fetch tenant branding" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const gate = requireSession(["platform_admin"]);
  if (gate.error) return gate.error;
  try {
    const body = await request.json();
    const { orgId, branding, action } = body as {
      orgId: string;
      branding: any;
      action?: "save_draft" | "publish" | "reset" | "assets";
    };

    if (!orgId) {
      return NextResponse.json(
        { ok: false, error: "orgId is required." },
        { status: 400 },
      );
    }

    if (action === "assets") {
      const saved = saveTenantBrandingAssets(orgId, branding || {});
      return NextResponse.json({ ok: true, branding: saved });
    }

    if (action === "reset") {
      const reset = resetTenantBranding(orgId);
      return NextResponse.json({ ok: true, branding: reset, message: "Reset to default successful" });
    }

    const isPublish = action === "publish";
    const saved = saveTenantBranding(orgId, branding || {}, isPublish);

    return NextResponse.json({
      ok: true,
      branding: saved,
      message: isPublish ? "Branding published successfully" : "Draft saved successfully",
    });
  } catch (error) {
    console.error("Failed to save tenant branding:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to save tenant branding" },
      { status: 500 },
    );
  }
}
