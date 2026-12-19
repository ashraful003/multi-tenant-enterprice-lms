import { notFound } from "next/navigation";
import { QuestionForm } from "@/components/studio/screens/QuestionBank";
import { requireStudioTrainer } from "@/lib/server/studioPage";
import { getItem } from "@/lib/server/studioRepository";
import { questionTopics } from "@/lib/server/studioAssess";

export const dynamic = "force-dynamic";

export default function EditQuestionPage({ params }: { params: { questionId: string } }) {
  const trainer = requireStudioTrainer(`/studio/assessments/questions/${params.questionId}/edit`);
  const question = getItem(trainer.email, "questions", params.questionId);
  if (!question) notFound();
  return <QuestionForm key={question.updatedAt} question={question} topics={questionTopics(trainer.email)} />;
}
