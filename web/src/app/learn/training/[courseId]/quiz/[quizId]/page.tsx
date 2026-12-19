import { QuizPlayer } from "@/components/lms/quiz/QuizPlayer";
import { loadLearner } from "@/lib/server/learnerPage";

export const dynamic = "force-dynamic";

export default async function QuizPage({ params }: { params: { courseId: string; quizId: string } }) {
  await loadLearner(`/learn/training/${params.courseId}/quiz/${params.quizId}`);
  return <QuizPlayer courseId={params.courseId} quizId={params.quizId} />;
}
