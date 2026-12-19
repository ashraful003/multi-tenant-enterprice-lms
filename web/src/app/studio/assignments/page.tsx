import { redirect } from "next/navigation";
import { Assignments } from "@/components/studio/screens/Assignments";
import { requireStudioTrainer } from "@/lib/server/studioPage";
import { getItem, loadKind } from "@/lib/server/studioRepository";

export const dynamic = "force-dynamic";

export default function AssignmentsPage({ searchParams }: { searchParams: { course?: string; edit?: string } }) {
  const trainer = requireStudioTrainer("/studio/assignments");
  const courses = loadKind(trainer.email, "courses").filter((c) => c.status !== "Archived");
  if (!courses.length) redirect("/studio/courses/new");
  const editing = searchParams.edit ? getItem(trainer.email, "assignments", searchParams.edit) : null;
  const targetCourseId = editing?.courseId ?? searchParams.course ?? (courses.find((c) => c.id === "web-dev-bootcamp")?.id ?? courses[0].id);
  const course = getItem(trainer.email, "courses", targetCourseId) ?? courses[0];
  const submissions = loadKind(trainer.email, "submissions");
  const assignments = loadKind(trainer.email, "assignments")
    .filter((a) => a.courseId === course.id)
    .sort((a, b) => b.dueDate.localeCompare(a.dueDate))
    .map((a) => {
      const subs = submissions.filter((s) => s.assignmentId === a.id || s.assignmentId.endsWith(`~${a.id}`));
      return { ...a, submitted: subs.length, pending: subs.filter((s) => s.status === "Pending" || s.status === "Late").length };
    });
  const coursesList = courses.map((c) => ({ id: c.id, title: c.title }));
  return <Assignments key={`${course.id}-${editing?.id ?? "new"}`} course={course} courses={coursesList} assignments={assignments} editing={editing} />;
}
