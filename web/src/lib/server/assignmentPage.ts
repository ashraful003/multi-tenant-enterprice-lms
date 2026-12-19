import "server-only";
import { notFound } from "next/navigation";
import { findAssignment, getCourse, getModule } from "@/lib/learner/catalog";
import { isEnrolled, getEnrichedCourse } from "./learnerRepository";
import { loadLearner } from "./learnerPage";
import { showModuleCompletedFirst, showModuleOverviewFirst } from "./moduleGate";

/** Course + module + assignment for an /assignment page, or 404. */
export async function loadAssignment(params: { courseId: string; moduleId: string }, path: string) {
  const course = getEnrichedCourse(params.courseId) ?? getCourse(params.courseId);
  if (!course) notFound();
  const mod = getModule(course, params.moduleId) ?? course.modules.find((m) => m.assignment?.id === params.moduleId || m.assignment) ?? course.modules[0];
  const assignment = mod?.assignment ?? findAssignment(course, params.moduleId)?.assignment;
  if (!mod || !assignment) notFound();
  const { learner, snap } = await loadLearner(path);
  if (!isEnrolled(snap, course.id)) notFound();
  showModuleCompletedFirst(learner.email, snap, course, mod);
  showModuleOverviewFirst(learner.email, snap, course, mod);
  return { learner, snap, course, mod, assignment };
}
