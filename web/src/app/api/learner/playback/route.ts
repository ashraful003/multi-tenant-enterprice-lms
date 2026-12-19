import { NextResponse } from "next/server";
import { getCourse, getLesson, getModule } from "@/lib/learner/catalog";
import { isLessonDone, lessonState, moduleComplete } from "@/lib/learner/progress";
import { isWatchLesson, lessonDurationSec } from "@/lib/playback/rules";
import { bad, readJson, requireLearner } from "@/lib/server/learnerApi";
import { getEnrichedCourse, getSnapshot, isEnrolled, setLessonDone } from "@/lib/server/learnerRepository";
import { learningError, reportPlayback, startPlayback } from "@/lib/server/learningRecords";
import { shareLesson } from "@/lib/server/sharedAccount";

export const dynamic = "force-dynamic";

function findLesson(courseId: string, moduleId: string, lessonId: string) {
  const course = getEnrichedCourse(courseId) ?? getCourse(courseId);
  const mod = course && getModule(course, moduleId);
  const lesson = mod && getLesson(mod, lessonId);
  return course && mod && lesson ? { course, mod, lesson } : null;
}

/**
 * Watch tracking for video and audio lessons.
 *   { action: "start", courseId, moduleId, lessonId } opens the learner's one live player.
 *   { action: "report", sessionId, position } says how far playback has got.
 * The browser never says a lesson is complete: the API decides that from the time actually watched.
 */
export async function POST(request: Request) {
  const { learner, error } = requireLearner();
  if (error) return error;
  const body = await readJson(request);

  if (body?.action === "start") {
    const found = findLesson(String(body.courseId ?? ""), String(body.moduleId ?? ""), String(body.lessonId ?? ""));
    if (!found || !isWatchLesson(found.lesson)) return bad("Send { action, courseId, moduleId, lessonId } for a video or audio lesson.");
    const { course, mod, lesson } = found;
    const snap = getSnapshot(learner.email);
    if (!isEnrolled(snap, course.id)) return bad("You're not enrolled in this course.", 403);
    if (lessonState(snap, course, mod, lesson) === "locked") return bad("Complete the previous lesson first.", 409);

    try {
      const { sessionId, watchedSec } = await startPlayback(learner, { courseId: course.id, moduleId: mod.id, lessonId: lesson.id }, lessonDurationSec(lesson));
      return NextResponse.json({ sessionId, watchedSec });
    } catch (e) {
      return learningError(e);
    }
  }

  if (body?.action === "report") {
    const position = Number(body.position);
    if (!Number.isFinite(position)) return bad("Send { action, sessionId, position }.");
    let record;
    try {
      record = await reportPlayback(learner, String(body.sessionId ?? ""), position);
    } catch (e) {
      return learningError(e);
    }

    const found = findLesson(record.courseRef, record.moduleRef, record.lessonRef);
    if (!found) return bad("Lesson not found.", 404);
    const { course, mod, lesson } = found;
    let moduleDone = false;
    if (record.completed && !isLessonDone(getSnapshot(learner.email), course.id, lesson.id)) {
      setLessonDone(learner.email, course.id, lesson.id, true);
      await shareLesson(learner.email, course.id, lesson.id, true);
      moduleDone = moduleComplete(getSnapshot(learner.email), course, mod);
    }
    return NextResponse.json({ watchedSec: record.watchedSec, completed: record.completed, moduleComplete: moduleDone });
  }

  return bad('Send { action: "start" } or { action: "report" }.');
}
