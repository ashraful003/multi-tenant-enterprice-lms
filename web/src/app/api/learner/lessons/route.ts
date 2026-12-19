import { NextResponse } from "next/server";
import { getCourse, getLesson, getModule } from "@/lib/learner/catalog";
import { lessonState, moduleComplete, nextStep } from "@/lib/learner/progress";
import { bad, readJson, requireLearner } from "@/lib/server/learnerApi";
import { getSnapshot, getEnrichedCourse, isEnrolled } from "@/lib/server/learnerRepository";
import { completeLesson, learningError } from "@/lib/server/learningRecords";
import { shareLesson } from "@/lib/server/sharedAccount";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const { learner, error } = requireLearner();
  if (error) return error;
  const body = await readJson(request);
  const course = getEnrichedCourse(String(body?.courseId ?? "")) ?? getCourse(String(body?.courseId ?? ""));
  const mod = course && getModule(course, String(body?.moduleId ?? ""));
  const lesson = mod && getLesson(mod, String(body?.lessonId ?? ""));
  if (!course || !mod || !lesson || typeof body?.completed !== "boolean") return bad("Send { courseId, moduleId, lessonId, completed }.");

  const snap = getSnapshot(learner.email);
  if (!isEnrolled(snap, course.id)) return bad("You're not enrolled in this course.", 403);
  if (lesson.kind === "quiz") return bad("Quiz lessons are completed by passing the quiz.", 409);
  if (body.completed && lessonState(snap, course, mod, lesson) === "locked") return bad("Complete the previous lesson first.", 409);
  try {
    // the API refuses video and audio it hasn't seen watched
    await completeLesson(learner, { courseId: course.id, moduleId: mod.id, lessonId: lesson.id }, lesson.kind, body.completed);
  } catch (e) {
    return learningError(e);
  }
  await shareLesson(learner.email, course.id, lesson.id, body.completed);
  const after = getSnapshot(learner.email);
  return NextResponse.json({ completed: body.completed, moduleComplete: moduleComplete(after, course, mod), next: nextStep(after, course) });
}
