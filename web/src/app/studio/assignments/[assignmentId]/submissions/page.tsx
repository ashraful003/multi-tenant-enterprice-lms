import { Submissions } from "@/components/studio/screens/Grading";
import { loadAssignmentPage } from "@/lib/server/studioGrading";

export const dynamic = "force-dynamic";

export default function SubmissionsPage({ params }: { params: { assignmentId: string } }) {
  const { assignment, course, submissions } = loadAssignmentPage(params.assignmentId, "/submissions");
  return <Submissions assignment={assignment} course={course} submissions={submissions} />;
}
