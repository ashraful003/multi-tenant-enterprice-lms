import { CourseBuilder } from "@/components/studio/screens/CourseBuilder";
import { courseOr404, requireStudioTrainer } from "@/lib/server/studioPage";
import { loadKind } from "@/lib/server/studioRepository";

export const dynamic = "force-dynamic";

export default function CourseBuilderPage({ params }: { params: { courseId: string } }) {
  const trainer = requireStudioTrainer(`/studio/courses/${params.courseId}/builder`);
  const course = courseOr404(trainer.email, params.courseId);
  const courses = loadKind(trainer.email, "courses").map((c) => ({ id: c.id, title: c.title }));
  return (
    <CourseBuilder
      course={course}
      courses={courses}
      activity={loadKind(trainer.email, "activity").filter((a) => a.scope === "builder")}
      assignmentCount={loadKind(trainer.email, "assignments").filter((a) => a.courseId === course.id).length}
    />
  );
}
