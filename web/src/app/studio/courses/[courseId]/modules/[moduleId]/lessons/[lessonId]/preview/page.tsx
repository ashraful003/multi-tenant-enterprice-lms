import { LessonPreview } from "@/components/studio/screens/LessonPreview";
import { loadLessonPage } from "@/lib/server/studioLesson";

export const dynamic = "force-dynamic";

export default function LessonPreviewPage({ params }: { params: { courseId: string; moduleId: string; lessonId: string } }) {
  const { trainer, course, mod, lesson } = loadLessonPage(params, "/preview");
  return <LessonPreview key={lesson.id} course={course} module={mod} lesson={lesson} trainerName={trainer.name} />;
}
