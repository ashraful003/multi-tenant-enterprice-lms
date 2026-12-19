import "server-only";
import { redirect } from "next/navigation";
import { learnerHref, type Course, type Module } from "@/lib/learner/catalog";
import { isLessonDone, moduleComplete, moduleLocked, submissionsFor, type LearnerSnapshot } from "@/lib/learner/progress";
import { assignmentSuccessSeen, markModuleIntroSeen, moduleCelebrated, moduleIntroSeen } from "./learnerRepository";

const notStarted = (snap: LearnerSnapshot, course: Course, mod: Module) => !mod.lessons.some((l) => isLessonDone(snap, course.id, l.id));

/**
 * Steps when moving on to the next module, each shown once:
 *  1a. the previous module's "Assignment Submitted Successfully" screen (when that module has an assignment),
 *  1b. the previous module's "Module Completed" screen.
 * Only while the next module hasn't been started, so learners already inside it aren't interrupted.
 */
export function showModuleCompletedFirst(email: string, snap: LearnerSnapshot, course: Course, mod: Module) {
  const index = course.modules.indexOf(mod);
  if (index <= 0) return;
  const prev = course.modules[index - 1];
  if (!moduleComplete(snap, course, prev)) return;
  if (!notStarted(snap, course, mod)) return;
  if (prev.assignment && submissionsFor(snap, course.id, prev.assignment.id).length > 0 && !assignmentSuccessSeen(email, course.id, prev.assignment.id)) {
    redirect(learnerHref.assignmentSubmitted(course.id, prev.id));
  }
  if (moduleCelebrated(email, course.id, prev.id)) return;
  redirect(learnerHref.moduleComplete(course.id, prev.id));
}

/**
 * Step 2: before the first lesson/quiz/assignment of a newly reached module, show that module's overview page once.
 * Call on lesson, quiz and assignment pages (after showModuleCompletedFirst).
 */
export function showModuleOverviewFirst(email: string, snap: LearnerSnapshot, course: Course, mod: Module) {
  if (course.modules.indexOf(mod) <= 0) return;
  if (moduleLocked(snap, course, mod) || !notStarted(snap, course, mod)) return;
  if (moduleIntroSeen(email, course.id, mod.id)) return;
  redirect(learnerHref.mod(course.id, mod.id));
}

/** The module overview page itself: step 1 first, then remember that the overview was shown. */
export function enterModuleOverview(email: string, snap: LearnerSnapshot, course: Course, mod: Module) {
  showModuleCompletedFirst(email, snap, course, mod);
  if (!moduleLocked(snap, course, mod)) markModuleIntroSeen(email, course.id, mod.id);
}
