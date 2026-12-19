import { AssignmentOverview } from "@/components/learner/screens/AssignmentScreens";
import { loadAssignment } from "@/lib/server/assignmentPage";
import { gradeFor } from "@/lib/server/bridge";

export const dynamic = "force-dynamic";

export default async function AssignmentPage({ params }: { params: { courseId: string; moduleId: string } }) {
  const { learner, snap, course, assignment } = await loadAssignment(params, `/learn/courses/${params.courseId}/modules/${params.moduleId}/assignment`);
  return <AssignmentOverview courseId={course.id} assignmentId={assignment.id} snap={snap} grade={gradeFor(learner.email, course.id, assignment.id)} initialCourse={course} initialAssignment={assignment} />;
}
