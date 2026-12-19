import { LessonBuilder } from "@/components/studio/screens/LessonBuilder";
import { loadLessonPage } from "@/lib/server/studioLesson";

export const dynamic = "force-dynamic";

export default function LessonBuilderPage({ params }: { params: { courseId: string; moduleId: string; lessonId: string } }) {
  const { course, mod, lesson, activity } = loadLessonPage(params);
  return <LessonBuilder key={`${lesson.id}-${lesson.title}-${lesson.status}`} course={course} module={mod} lesson={lesson} activity={activity} />;
}
