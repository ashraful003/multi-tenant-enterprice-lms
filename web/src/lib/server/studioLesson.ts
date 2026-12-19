import "server-only";
import { notFound } from "next/navigation";
import { courseOr404, requireStudioTrainer } from "./studioPage";
import { loadKind } from "./studioRepository";

export function loadLessonPage(params: { courseId: string; moduleId: string; lessonId: string }, suffix = "") {
  const trainer = requireStudioTrainer(`/studio/courses/${params.courseId}/modules/${params.moduleId}/lessons/${params.lessonId}${suffix}`);
  const course = courseOr404(trainer.email, params.courseId);
  const mod = course.modules.find((m) => m.id === params.moduleId);
  const lesson = mod?.lessons.find((l) => l.id === params.lessonId);
  if (!mod || !lesson) notFound();
  return { trainer, course, mod, lesson, activity: loadKind(trainer.email, "activity").filter((a) => a.scope === "builder") };
}
