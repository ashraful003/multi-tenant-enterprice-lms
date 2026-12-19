import { MyAssignments, type AssignmentRow } from "@/components/learn/MyAssignments";
import { assignment, courses } from "@/lib/data/learnCourse";
import { learnerHref } from "@/lib/learner/catalog";
import { submissionsFor } from "@/lib/learner/progress";
import { getSubmission } from "@/lib/server/submissionRepository";
import { isEnrolled, myCourses } from "@/lib/server/learnerRepository";
import { loadLearner } from "@/lib/server/learnerPage";
import { gradeFor } from "@/lib/server/bridge";

export const dynamic = "force-dynamic";

export default async function MyAssignmentsPage() {
  const { learner, snap } = await loadLearner("/learn/assignments");

  // Assignments in the learner's enrolled courses (Learner Web catalog).
  const catalogRows: AssignmentRow[] = myCourses(snap)
    .filter((course) => isEnrolled(snap, course.id))
    .flatMap((course) =>
      course.modules
        .filter((m) => m.assignment)
        .map((m) => {
          const a = m.assignment!;
          const latest = submissionsFor(snap, course.id, a.id)[0];
          const [dueDate, dueTime = ""] = a.dueLabel.split(/,\s(?=\d{1,2}:)/);
          return {
            href: learnerHref.assignment(course.id, m.id),
            courseId: course.id,
            courseTitle: course.title,
            instructor: course.instructor.name,
            assignmentId: a.id,
            title: a.title,
            summary: a.subtitle,
            dueDate,
            dueTime,
            totalPoints: a.points,
            type: a.type,
            submission: latest ? { id: latest.id, kind: "file" as const, fileName: latest.fileName, fileSize: latest.fileSize, text: null, submittedAt: latest.submittedAt.replace("T", " ").slice(0, 19) } : null,
            grade: latest ? gradeFor(learner.email, course.id, a.id) : null,
          };
        }),
    );

  // The earlier Machine Learning course assignment (only if enrolled).
  const legacyRows: AssignmentRow[] = courses
    .filter((course) => isEnrolled(snap, course.id))
    .map((course) => ({
      courseId: course.id,
      courseTitle: course.title,
      instructor: course.instructor,
      assignmentId: assignment.id,
      title: assignment.title,
      summary: assignment.summary,
      dueDate: assignment.details.dueDate,
      dueTime: assignment.details.dueTime,
      totalPoints: assignment.details.totalPoints,
      type: assignment.details.type,
      submission: getSubmission(learner.email, course.id, assignment.id).submission,
      grade: gradeFor(learner.email, course.id, assignment.id),
    }));

  return <MyAssignments rows={[...catalogRows, ...legacyRows]} />;
}
