import { redirect } from "next/navigation";
import { AssignmentNextSteps } from "@/components/learner/screens/AssignmentScreens";
import { learnerHref } from "@/lib/learner/catalog";
import { submissionsFor } from "@/lib/learner/progress";
import { loadAssignment } from "@/lib/server/assignmentPage";

export const dynamic = "force-dynamic";

export default async function AssignmentNextPage({ params }: { params: { courseId: string; moduleId: string } }) {
  const { snap, course, mod, assignment } = await loadAssignment(params, `/learn/courses/${params.courseId}/modules/${params.moduleId}/assignment/next`);
  if (submissionsFor(snap, course.id, assignment.id).length === 0) redirect(learnerHref.assignment(course.id, mod.id));
  return <AssignmentNextSteps courseId={course.id} assignmentId={assignment.id} snap={snap} />;
}
