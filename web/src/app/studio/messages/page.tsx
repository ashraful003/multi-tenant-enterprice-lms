import { TrainerMessages } from "@/components/studio/screens/Extras";
import { requireStudioTrainer } from "@/lib/server/studioPage";
import { loadKind } from "@/lib/server/studioRepository";

export const dynamic = "force-dynamic";

export default function TrainerMessagesPage() {
  const trainer = requireStudioTrainer("/studio/messages");
  return <TrainerMessages conversations={loadKind(trainer.email, "conversations")} learners={loadKind(trainer.email, "learners").map((l) => ({ name: l.name, email: l.email, courseId: l.courseId }))} />;
}
