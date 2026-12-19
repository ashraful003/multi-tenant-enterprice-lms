import { notFound, redirect } from "next/navigation";
import { AssignmentDetail } from "@/components/learn/AssignmentDetail";
import { assignment, getCourse } from "@/lib/data/learnCourse";
import { ATTEMPTS_ALLOWED } from "@/lib/assignmentSubmission";
import { currentUserEmail } from "@/lib/server/currentUser";
import { getSubmission } from "@/lib/server/submissionRepository";
import { getEnrichedCourse } from "@/lib/server/learnerRepository";
import { learnerHref } from "@/lib/learner/catalog";

export const dynamic = "force-dynamic";

export default function AssignmentPage({ params }: { params: { courseId: string; assignmentId: string } }) {
  const dynamicCourse = getEnrichedCourse(params.courseId);
  if (dynamicCourse) {
    const mod = dynamicCourse.modules.find((m) => m.assignment?.id === params.assignmentId) || dynamicCourse.modules[0];
    if (mod) {
      redirect(learnerHref.assignment(dynamicCourse.id, mod.id));
    }
  }

  const course = getCourse(params.courseId);
  if (!course) notFound();

  if (params.assignmentId !== assignment.id) {
    const mod = (course as any).modules?.find((m: any) => m.assignment?.id === params.assignmentId);
    if (mod) {
      redirect(learnerHref.assignment(course.id, mod.id));
    }
    notFound();
  }

  const { submission, attemptsUsed } = getSubmission(currentUserEmail(), course.id, assignment.id);

  return <AssignmentDetail course={course} initial={{ submission, attemptsUsed, attemptsAllowed: ATTEMPTS_ALLOWED }} />;
}
