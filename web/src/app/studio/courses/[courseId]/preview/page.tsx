import { notFound, redirect } from "next/navigation";
import { courseOr404, requireStudioTrainer } from "@/lib/server/studioPage";

export const dynamic = "force-dynamic";

/** Course preview: open the first lesson (optionally of a given module) in the lesson player. */
export default function CoursePreviewPage({ params, searchParams }: { params: { courseId: string }; searchParams: { module?: string } }) {
  const trainer = requireStudioTrainer(`/studio/courses/${params.courseId}/preview`);
  const course = courseOr404(trainer.email, params.courseId);
  const mod = course.modules.find((m) => m.id === searchParams.module && m.lessons.length) ?? course.modules.find((m) => m.lessons.length);
  if (!mod) notFound();
  redirect(`/studio/courses/${course.id}/modules/${mod.id}/lessons/${mod.lessons[0].id}/preview`);
}
