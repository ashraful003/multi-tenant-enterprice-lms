import { Learners } from "@/components/studio/screens/Extras";
import { requireStudioTrainer } from "@/lib/server/studioPage";
import { loadKind } from "@/lib/server/studioRepository";

export const dynamic = "force-dynamic";

export default function LearnersPage() {
  const trainer = requireStudioTrainer("/studio/learners");
  return <Learners learners={loadKind(trainer.email, "learners")} courses={loadKind(trainer.email, "courses").map((c) => ({ id: c.id, title: c.title }))} />;
}
