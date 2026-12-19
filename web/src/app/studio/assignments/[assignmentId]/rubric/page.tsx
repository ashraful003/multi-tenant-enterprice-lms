import { RubricGrading } from "@/components/studio/screens/Grading";
import { loadAssignmentPage } from "@/lib/server/studioGrading";

export const dynamic = "force-dynamic";

export default function RubricPage({ params, searchParams }: { params: { assignmentId: string }; searchParams: { s?: string } }) {
  const { assignment, course, submissions } = loadAssignmentPage(params.assignmentId, "/rubric");
  return <RubricGrading assignment={assignment} course={course} submissions={submissions} selectedId={searchParams.s} />;
}
