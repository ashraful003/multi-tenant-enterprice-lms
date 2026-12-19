import { redirect } from "next/navigation";
import { AssignmentSubmitted } from "@/components/learner/screens/AssignmentScreens";
import { learnerHref } from "@/lib/learner/catalog";
import { submissionsFor } from "@/lib/learner/progress";
import { loadAssignment } from "@/lib/server/assignmentPage";
import { markAssignmentSuccessSeen } from "@/lib/server/learnerRepository";

export const dynamic = "force-dynamic";

export default async function AssignmentSubmittedPage({ params, searchParams }: { params: { courseId: string; moduleId: string }; searchParams: { id?: string } }) {
  const { learner, snap, course, mod, assignment } = await loadAssignment(params, `/learn/courses/${params.courseId}/modules/${params.moduleId}/assignment/submitted`);
  const subs = submissionsFor(snap, course.id, assignment.id);
  const submission = subs.find((s) => String(s.id) === searchParams.id) ?? subs[0];
  if (!submission) redirect(learnerHref.assignment(course.id, mod.id));
  markAssignmentSuccessSeen(learner.email, course.id, assignment.id);
  return <AssignmentSubmitted courseId={course.id} assignmentId={assignment.id} submission={submission} initialCourse={course} initialAssignment={assignment} />;
}
