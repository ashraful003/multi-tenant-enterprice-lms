import { AssessmentResults } from "@/components/studio/screens/Grading";
import { loadAssignmentPage } from "@/lib/server/studioGrading";

export const dynamic = "force-dynamic";

export default function ResultsPage({ params }: { params: { assignmentId: string } }) {
  const { assignment, course, submissions } = loadAssignmentPage(params.assignmentId, "/results");
  return <AssessmentResults assignment={assignment} course={course} submissions={submissions} />;
}
