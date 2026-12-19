import { NextResponse } from "next/server";
import { findQuiz, getCourse } from "@/lib/learner/catalog";
import { isLessonDone, lessonState, moduleComplete, moduleLocked, nextStep } from "@/lib/learner/progress";
import { bad, readJson, requireLearner } from "@/lib/server/learnerApi";
import { getSnapshot, getEnrichedCourse, isEnrolled, recordQuizAttempt, setLessonDone } from "@/lib/server/learnerRepository";
import { onQuizAttempt } from "@/lib/server/bridge";
import { learningError, sendCompletion } from "@/lib/server/learningRecords";
import { shareLesson } from "@/lib/server/sharedAccount";

export const dynamic = "force-dynamic";

/** POST — submit a quiz attempt. It is graded here on the server; answers from the browser are never trusted for the score. */
export async function POST(request: Request) {
  const { learner, error } = requireLearner();
  if (error) return error;
  const body = await readJson(request);
  const course = getEnrichedCourse(String(body?.courseId ?? "")) ?? getCourse(String(body?.courseId ?? ""));
  const found = course && findQuiz(course, String(body?.quizId ?? ""));
  if (!course || !found || !Array.isArray(body?.answers)) return bad("Send { courseId, quizId, answers, flagged, timeTakenSeconds }.");
  const { mod, quiz, lesson } = found;

  const snap = getSnapshot(learner.email);
  if (!isEnrolled(snap, course.id)) return bad("You're not enrolled in this course.", 403);
  if (lesson ? lessonState(snap, course, mod, lesson) === "locked" : moduleLocked(snap, course, mod) || !mod.lessons.every((l) => isLessonDone(snap, course.id, l.id))) {
    return bad("Finish the lessons before taking this quiz.", 409);
  }

  const answers = quiz.questions.map((q, i) => {
    const v = (body.answers as unknown[])[i];
    return typeof v === "number" && Number.isInteger(v) && v >= 0 && v < q.options.length ? v : null;
  });
  const flagged = Array.isArray(body.flagged) ? (body.flagged as unknown[]).filter((v): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v < quiz.questions.length) : [];
  const limit = quiz.timeLimitMinutes * 60;
  const timeTaken = Math.max(1, Math.min(limit, Math.round(Number(body.timeTakenSeconds) || limit)));

  const correct = quiz.questions.filter((q, i) => answers[i] === q.answer).length;
  const percent = Math.round((correct / quiz.questions.length) * 100);
  const passed = percent >= quiz.passingPercent;
  if (lesson && passed) {
    // asked first, so that if the record can't be saved nothing is, and the learner can submit again
    try {
      await sendCompletion(learner, { courseId: course.id, moduleId: mod.id, lessonId: lesson.id }, lesson.kind, true, "quiz");
    } catch (e) {
      return learningError(e);
    }
  }
  const attemptId = recordQuizAttempt(learner.email, course.id, quiz.id, answers, flagged, timeTaken);
  onQuizAttempt(learner.email, course.id, quiz.id, percent, passed, timeTaken);
  if (lesson && passed) {
    setLessonDone(learner.email, course.id, lesson.id, true);
    await shareLesson(learner.email, course.id, lesson.id, true);
  }

  const after = getSnapshot(learner.email);
  return NextResponse.json(
    { attemptId, correct, total: quiz.questions.length, percent, passed, timeTakenSeconds: timeTaken, moduleComplete: moduleComplete(after, course, mod), next: nextStep(after, course) },
    { status: 201 },
  );
}
