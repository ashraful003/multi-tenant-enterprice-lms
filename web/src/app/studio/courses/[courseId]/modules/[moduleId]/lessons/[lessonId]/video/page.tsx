import { MediaLesson } from "@/components/studio/screens/MediaLesson";
import { loadLessonPage } from "@/lib/server/studioLesson";

export const dynamic = "force-dynamic";

export default function VideoLessonPage({ params }: { params: { courseId: string; moduleId: string; lessonId: string } }) {
  const { course, mod, lesson, activity } = loadLessonPage(params, "/video");
  return <MediaLesson key={lesson.id} kind="video" course={course} module={mod} lesson={lesson} activity={activity} />;
}
