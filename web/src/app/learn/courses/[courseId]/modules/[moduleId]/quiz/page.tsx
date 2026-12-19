import { notFound, redirect } from "next/navigation";
import { ModuleQuiz } from "@/components/learner/screens/QuizScreens";
import { getCourse, getModule, learnerHref } from "@/lib/learner/catalog";
import { isLessonDone, moduleLocked } from "@/lib/learner/progress";
import { getEnrichedCourse, isEnrolled } from "@/lib/server/learnerRepository";
import { loadLearner } from "@/lib/server/learnerPage";
import { showModuleCompletedFirst, showModuleOverviewFirst } from "@/lib/server/moduleGate";

export const dynamic = "force-dynamic";

export default async function ModuleQuizPage({ params }: { params: { courseId: string; moduleId: string } }) {
  const course = getEnrichedCourse(params.courseId) ?? getCourse(params.courseId);
  const mod = course && getModule(course, params.moduleId);
  if (!course || !mod?.quiz) notFound();
  const { learner, snap } = await loadLearner(learnerHref.moduleQuiz(course.id, mod.id));
  if (!isEnrolled(snap, course.id)) redirect(learnerHref.course(course.id));
  showModuleCompletedFirst(learner.email, snap, course, mod);
  showModuleOverviewFirst(learner.email, snap, course, mod);
  if (moduleLocked(snap, course, mod) || !mod.lessons.every((l) => isLessonDone(snap, course.id, l.id))) redirect(learnerHref.mod(course.id, mod.id));
  return <ModuleQuiz courseId={course.id} moduleId={mod.id} initialCourse={course} />;
}
