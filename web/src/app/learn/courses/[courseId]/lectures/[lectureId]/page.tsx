import { notFound } from "next/navigation";
import { LecturePlayer } from "@/components/learn/LecturePlayer";
import { getCourse } from "@/lib/data/learnCourse";
import { currentUserEmail } from "@/lib/server/currentUser";
import { listCompletedLessons } from "@/lib/server/progressRepository";

export const dynamic = "force-dynamic";

export default function LecturePage({
  params,
  searchParams,
}: {
  params: { courseId: string; lectureId: string };
  searchParams: { tab?: string };
}) {
  const course = getCourse(params.courseId);
  const lesson = course?.lessons.find((l) => l.id === params.lectureId);
  if (!course || !lesson) notFound();

  const completedIds = listCompletedLessons(currentUserEmail(), course.id);

  return <LecturePlayer course={course} lesson={lesson} initialTab={searchParams.tab} completedIds={completedIds} />;
}
