import { notFound } from "next/navigation";
import { SubmissionDetail } from "@/components/studio/screens/Grading";
import { loadAssignmentPage } from "@/lib/server/studioGrading";

export const dynamic = "force-dynamic";

export default function SubmissionDetailPage({ params }: { params: { assignmentId: string; submissionId: string } }) {
  const { assignment, course, submissions } = loadAssignmentPage(params.assignmentId, `/submissions/${params.submissionId}`);
  const submission = submissions.find((s) => s.id === params.submissionId);
  if (!submission) notFound();
  return <SubmissionDetail key={`${submission.id}-${submission.status}`} assignment={assignment} course={course} submissions={submissions} submission={submission} />;
}
