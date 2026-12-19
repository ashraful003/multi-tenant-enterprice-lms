import { Certificates } from "@/components/studio/screens/Certificates";
import { requireStudioTrainer } from "@/lib/server/studioPage";
import { loadKind } from "@/lib/server/studioRepository";

export const dynamic = "force-dynamic";

export default function CertificatesPage() {
  const trainer = requireStudioTrainer("/studio/certificates");
  return <Certificates certificates={loadKind(trainer.email, "certificates")} templates={loadKind(trainer.email, "templates")} requests={loadKind(trainer.email, "requests")} />;
}
