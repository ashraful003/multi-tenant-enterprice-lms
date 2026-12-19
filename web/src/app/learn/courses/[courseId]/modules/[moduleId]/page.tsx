import { notFound, redirect } from "next/navigation";
import { ModuleScreen } from "@/components/learner/screens/ModuleScreen";
import { getCourse, getModule, learnerHref } from "@/lib/learner/catalog";
import { getEnrichedCourse, isEnrolled } from "@/lib/server/learnerRepository";
import { loadLearner } from "@/lib/server/learnerPage";
import { enterModuleOverview } from "@/lib/server/moduleGate";

export const dynamic = "force-dynamic";

export default async function ModulePage({ params }: { params: { courseId: string; moduleId: string } }) {
  const course = getEnrichedCourse(params.courseId) ?? getCourse(params.courseId);
  const mod = course && getModule(course, params.moduleId);
  if (!course || !mod) notFound();
  const { learner, snap } = await loadLearner(`/learn/courses/${course.id}/modules/${mod.id}`);
  if (!isEnrolled(snap, course.id)) redirect(learnerHref.course(course.id));
  enterModuleOverview(learner.email, snap, course, mod);
  return <ModuleScreen courseId={course.id} moduleId={mod.id} snap={snap} initialCourse={course} />;
}
