import { notFound, redirect } from "next/navigation";
import { ModuleCompleted } from "@/components/learner/screens/CourseFlow";
import { getCourse, getModule, learnerHref } from "@/lib/learner/catalog";
import { moduleComplete } from "@/lib/learner/progress";
import { getEnrichedCourse, isEnrolled, markModuleCelebrated } from "@/lib/server/learnerRepository";
import { loadLearner } from "@/lib/server/learnerPage";
import { certificatesFor } from "@/lib/server/certificates";

export const dynamic = "force-dynamic";

export default async function ModuleCompletePage({ params }: { params: { courseId: string; moduleId: string } }) {
  const course = getEnrichedCourse(params.courseId) ?? getCourse(params.courseId);
  const mod = course && getModule(course, params.moduleId);
  if (!course || !mod) notFound();
  const { learner, snap } = await loadLearner(learnerHref.moduleComplete(course.id, mod.id));
  if (!isEnrolled(snap, course.id)) redirect(learnerHref.course(course.id));
  // Only reachable once everything in the module is done.
  if (!moduleComplete(snap, course, mod)) redirect(learnerHref.mod(course.id, mod.id));
  markModuleCelebrated(learner.email, course.id, mod.id);
  return <ModuleCompleted courseId={course.id} moduleId={mod.id} snap={snap} cert={certificatesFor(learner.email).find((c) => c.courseId === course.id)} />;
}
