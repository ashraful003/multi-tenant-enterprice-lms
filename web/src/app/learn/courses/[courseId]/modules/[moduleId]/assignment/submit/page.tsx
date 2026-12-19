import { redirect } from "next/navigation";
import { AssignmentSubmit } from "@/components/learner/screens/AssignmentScreens";
import { learnerHref } from "@/lib/learner/catalog";
import { moduleLocked } from "@/lib/learner/progress";
import { loadAssignment } from "@/lib/server/assignmentPage";

export const dynamic = "force-dynamic";

export default async function AssignmentSubmitPage({ params }: { params: { courseId: string; moduleId: string } }) {
  const { snap, course, mod, assignment } = await loadAssignment(params, `/learn/courses/${params.courseId}/modules/${params.moduleId}/assignment/submit`);
  if (moduleLocked(snap, course, mod)) redirect(learnerHref.mod(course.id, mod.id));
  return <AssignmentSubmit courseId={course.id} assignmentId={assignment.id} snap={snap} initialCourse={course} initialAssignment={assignment} />;
}
