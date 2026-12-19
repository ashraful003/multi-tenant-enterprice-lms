import { SubmissionReview } from "@/components/studio/screens/Grading";
import { loadAssignmentPage } from "@/lib/server/studioGrading";

export const dynamic = "force-dynamic";

export default function ReviewPage({ params, searchParams }: { params: { assignmentId: string }; searchParams: { s?: string } }) {
  const { assignment, course, submissions } = loadAssignmentPage(params.assignmentId, "/review");
  return <SubmissionReview assignment={assignment} course={course} submissions={submissions} selectedId={searchParams.s} />;
}
