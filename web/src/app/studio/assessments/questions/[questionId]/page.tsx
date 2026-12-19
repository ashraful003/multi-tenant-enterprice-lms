import { notFound } from "next/navigation";
import { QuestionDetails } from "@/components/studio/screens/QuestionBank";
import { requireStudioTrainer } from "@/lib/server/studioPage";
import { getItem } from "@/lib/server/studioRepository";
import { examLites } from "@/lib/server/studioAssess";

export const dynamic = "force-dynamic";

export default function QuestionDetailsPage({ params }: { params: { questionId: string } }) {
  const trainer = requireStudioTrainer(`/studio/assessments/questions/${params.questionId}`);
  const question = getItem(trainer.email, "questions", params.questionId);
  if (!question) notFound();
  return <QuestionDetails question={question} exams={examLites(trainer.email)} trainerName={trainer.name} />;
}
