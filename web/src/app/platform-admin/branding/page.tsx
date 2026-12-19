import { Suspense } from "react";
import { PlatformTenantBrandingScreen } from "@/components/platform-admin/PlatformTenantBrandingScreen";

export default function TenantBrandingPage({
  searchParams,
}: {
  searchParams?: { orgId?: string };
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50 flex items-center justify-center p-8 text-xs text-slate-400 font-semibold">Loading Tenant Branding...</div>}>
      <PlatformTenantBrandingScreen initialOrgId={searchParams?.orgId} />
    </Suspense>
  );
}

