import { MyCertificates } from "@/components/learner/screens/Certificates";
import { loadLearner } from "@/lib/server/learnerPage";
import { certificatesFor } from "@/lib/server/certificates";

export const dynamic = "force-dynamic";

export default async function MyCertificatesPage() {
  const { learner } = await loadLearner("/learn/certificates");
  return <MyCertificates certificates={certificatesFor(learner.email)} />;
}
