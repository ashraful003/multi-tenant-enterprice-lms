import { MediaLesson } from "@/components/studio/screens/MediaLesson";
import { loadLessonPage } from "@/lib/server/studioLesson";

export const dynamic = "force-dynamic";

export default function AudioLessonPage({ params }: { params: { courseId: string; moduleId: string; lessonId: string } }) {
  const { course, mod, lesson, activity } = loadLessonPage(params, "/audio");
  return <MediaLesson key={lesson.id} kind="audio" course={course} module={mod} lesson={lesson} activity={activity} />;
}
