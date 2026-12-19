import { PlatformOrganizationDetailScreen } from "@/components/platform-admin/PlatformOrganizationDetailScreen";

export default function OrganizationDetailPage({ params }: { params: { id: string } }) {
  return <PlatformOrganizationDetailScreen orgId={params.id} />;
}
