import "server-only";
import { notFound } from "next/navigation";
import { courseOr404, requireStudioTrainer } from "./studioPage";
import { getItem, loadKind } from "./studioRepository";

export function loadAssignmentPage(assignmentId: string, suffix: string) {
  const trainer = requireStudioTrainer(`/studio/assignments/${assignmentId}${suffix}`);
  let assignment = getItem(trainer.email, "assignments", assignmentId);
  if (!assignment) {
    const all = loadKind(trainer.email, "assignments");
    assignment = all.find((a) => a.id === assignmentId || a.id.endsWith(`~${assignmentId}`)) ?? null;
  }
  if (!assignment) notFound();
  const course = courseOr404(trainer.email, assignment.courseId);
  const submissions = loadKind(trainer.email, "submissions").filter(
    (s) => s.assignmentId === assignment.id || s.assignmentId.endsWith(`~${assignment.id}`)
  );
  return { trainer, assignment, course, submissions };
}
