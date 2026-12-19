import { GradeConfirmation } from "@/components/studio/screens/Grading";
import { loadAssignmentPage } from "@/lib/server/studioGrading";

export const dynamic = "force-dynamic";

export default function GradedPage({ params, searchParams }: { params: { assignmentId: string }; searchParams: { s?: string } }) {
  const { assignment, course, submissions } = loadAssignmentPage(params.assignmentId, "/graded");
  return <GradeConfirmation assignment={assignment} course={course} submissions={submissions} submission={submissions.find((s) => s.id === searchParams.s) ?? null} />;
}
