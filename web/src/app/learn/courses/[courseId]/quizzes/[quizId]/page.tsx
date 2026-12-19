import { notFound } from "next/navigation";
import { QuizRunner } from "@/components/learn/QuizRunner";
import { getCourse, quiz } from "@/lib/data/learnCourse";
import { currentUserEmail } from "@/lib/server/currentUser";
import { getOrStartAttempt } from "@/lib/server/quizRepository";

export const dynamic = "force-dynamic";

export default function QuizPage({ params }: { params: { courseId: string; quizId: string } }) {
  const course = getCourse(params.courseId);
  if (!course || params.quizId !== quiz.id) notFound();

  return <QuizRunner course={course} initial={getOrStartAttempt(currentUserEmail(), course.id)} />;
}
