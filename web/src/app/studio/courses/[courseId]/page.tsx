import { CourseDetails } from "@/components/studio/screens/CourseDetails";
import { courseOr404, requireStudioTrainer } from "@/lib/server/studioPage";
import { loadKind } from "@/lib/server/studioRepository";

export const dynamic = "force-dynamic";

export default function TrainerCourseDetailsPage({ params }: { params: { courseId: string } }) {
  const trainer = requireStudioTrainer(`/studio/courses/${params.courseId}`);
  const course = courseOr404(trainer.email, params.courseId);
  const assignments = loadKind(trainer.email, "assignments").filter((a) => a.courseId === course.id);
  const submissions = loadKind(trainer.email, "submissions");
  const exams = loadKind(trainer.email, "exams").filter((e) => e.courseId === course.id);
  const attempts = loadKind(trainer.email, "attempts");
  return (
    <CourseDetails
      course={course}
      learners={loadKind(trainer.email, "learners").filter((l) => l.courseId === course.id)}
      reviews={loadKind(trainer.email, "reviews").filter((r) => r.courseId === course.id)}
      activity={loadKind(trainer.email, "activity").filter((a) => a.scope === "learner")}
      assignments={assignments.map((a) => {
        const subs = submissions.filter((s) => s.assignmentId === a.id);
        return { ...a, submitted: subs.length, pending: subs.filter((s) => s.status === "Pending" || s.status === "Late").length };
      })}
      exams={exams.map((e) => {
        const at = attempts.filter((x) => x.examId === e.id);
        return { ...e, attemptsCount: at.length, pending: at.filter((x) => x.manual === "Pending").length };
      })}
    />
  );
}
