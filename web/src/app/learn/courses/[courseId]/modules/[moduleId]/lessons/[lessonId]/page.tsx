import { notFound, redirect } from "next/navigation";
import { AudioLesson, ReadingLesson, VideoLesson } from "@/components/learner/screens/LessonScreen";
import { LessonQuiz } from "@/components/learner/screens/QuizScreens";
import { getCourse, getLesson, getModule, learnerHref } from "@/lib/learner/catalog";
import { lessonState } from "@/lib/learner/progress";
import { isWatchLesson } from "@/lib/playback/rules";
import { syncLearningRecords, type LessonRecord } from "@/lib/server/learningRecords";
import { getEnrichedCourse, isEnrolled } from "@/lib/server/learnerRepository";
import { loadLearner } from "@/lib/server/learnerPage";
import { showModuleCompletedFirst, showModuleOverviewFirst } from "@/lib/server/moduleGate";

export const dynamic = "force-dynamic";

export default async function LessonPage({ params }: { params: { courseId: string; moduleId: string; lessonId: string } }) {
  const course = getEnrichedCourse(params.courseId) ?? getCourse(params.courseId);
  const mod = course && getModule(course, params.moduleId);
  const lesson = mod && getLesson(mod, params.lessonId);
  if (!course || !mod || !lesson) notFound();
  const path = learnerHref.lesson(course.id, mod.id, lesson.id);
  const { learner } = await loadLearner(path);
  let records: LessonRecord[] = [];
  try {
    records = await syncLearningRecords(learner);
  } catch (e) {
    // the lesson still opens from the local copy; the player says so if it can't save
    console.error("[learning] lesson page: could not sync", e instanceof Error ? e.message : e);
  }
  const { snap } = await loadLearner(path);
  if (!isEnrolled(snap, course.id)) redirect(learnerHref.course(course.id));
  showModuleCompletedFirst(learner.email, snap, course, mod);
  showModuleOverviewFirst(learner.email, snap, course, mod);
  // Locked lessons can't be opened by typing the URL — back to the module to finish the earlier lessons.
  if (lessonState(snap, course, mod, lesson) === "locked") redirect(learnerHref.mod(course.id, mod.id));

  const props = {
    courseId: course.id,
    moduleId: mod.id,
    lessonId: lesson.id,
    snap,
    initialCourse: course,
    watchedSec: isWatchLesson(lesson) ? (records.find((r) => r.courseRef === course.id && r.lessonRef === lesson.id)?.watchedSec ?? 0) : 0,
  };
  if (lesson.kind === "assignment") redirect(learnerHref.assignment(course.id, mod.id));
  if (lesson.kind === "quiz") return <LessonQuiz {...props} />;
  if (lesson.kind === "audio") return <AudioLesson {...props} />;
  if (lesson.kind === "reading") return <ReadingLesson {...props} />;
  return <VideoLesson {...props} />;
}
