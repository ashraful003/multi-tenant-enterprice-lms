import { notFound, redirect } from "next/navigation";
import { ModuleQuizResult } from "@/components/learner/screens/QuizScreens";
import { getCourse, getModule, learnerHref } from "@/lib/learner/catalog";
import { latestAttempt } from "@/lib/learner/progress";
import { getEnrichedCourse, isEnrolled } from "@/lib/server/learnerRepository";
import { loadLearner } from "@/lib/server/learnerPage";

export const dynamic = "force-dynamic";

export default async function ModuleQuizResultPage({ params }: { params: { courseId: string; moduleId: string } }) {
  const course = getEnrichedCourse(params.courseId) ?? getCourse(params.courseId);
  const mod = course && getModule(course, params.moduleId);
  if (!course || !mod?.quiz) notFound();
  const { snap } = await loadLearner(learnerHref.moduleQuizResult(course.id, mod.id));
  if (!isEnrolled(snap, course.id)) redirect(learnerHref.course(course.id));
  if (!latestAttempt(snap, course.id, mod.quiz.id)) redirect(learnerHref.moduleQuiz(course.id, mod.id));
  return <ModuleQuizResult courseId={course.id} moduleId={mod.id} snap={snap} initialCourse={course} />;
}
