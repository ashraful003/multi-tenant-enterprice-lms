import { QuestionForm } from "@/components/studio/screens/QuestionBank";
import { requireStudioTrainer } from "@/lib/server/studioPage";
import { questionTopics } from "@/lib/server/studioAssess";

export const dynamic = "force-dynamic";

export default function NewQuestionPage() {
  const trainer = requireStudioTrainer("/studio/assessments/questions/new");
  return <QuestionForm question={null} topics={questionTopics(trainer.email)} />;
}
