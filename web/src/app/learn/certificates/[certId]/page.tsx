import { notFound } from "next/navigation";
import { CertificateDetails } from "@/components/learner/screens/Certificates";
import { certificateFor } from "@/lib/server/certificates";
import { loadLearner } from "@/lib/server/learnerPage";

export const dynamic = "force-dynamic";

export default async function CertificateDetailsPage({ params }: { params: { certId: string } }) {
  const { learner } = await loadLearner(`/learn/certificates/${params.certId}`);
  const cert = certificateFor(learner.email, params.certId);
  if (!cert) notFound();
  return <CertificateDetails cert={cert} />;
}
