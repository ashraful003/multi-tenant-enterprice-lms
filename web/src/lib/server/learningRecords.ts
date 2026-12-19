import "server-only";
import { NextResponse } from "next/server";
import { getDb } from "./db";
import { getSnapshot, setLessonDone } from "./learnerRepository";

/**
 * Lesson completion and watch time are owned by the API: it decides what counts and keeps the record.
 * The local lesson_progress table is this app's copy, so screens can be rendered without a call per
 * read. Every change goes to the API first and is copied here only once it has been accepted.
 */

const BASE_URL = (process.env.BACKEND_API_URL || "http://localhost:4000/api/v1").replace(/\/$/, "");
const UNAVAILABLE = "Learning records are unavailable right now. Please try again shortly.";
/** The old lecture screen keeps its own progress and isn't part of the API's records. */
const LOCAL_ONLY_COURSES = new Set(["intro-to-machine-learning"]);

export class LearningApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
  }
}

/** The response for a refused or failed call; anything else is a bug and keeps propagating. */
export function learningError(e: unknown) {
  if (!(e instanceof LearningApiError)) throw e;
  return NextResponse.json({ error: e.message, code: e.code }, { status: e.status });
}

export interface Learner {
  email: string;
  name: string;
}

export interface LessonRecord {
  courseRef: string;
  moduleRef: string;
  lessonRef: string;
  watchedSec: number;
  durationSec: number;
  completed: boolean;
  completedAt: string | null;
}

interface LessonRefs {
  courseId: string;
  moduleId: string;
  lessonId: string;
}

const refs = ({ courseId, moduleId, lessonId }: LessonRefs) => ({ courseRef: courseId, moduleRef: moduleId, lessonRef: lessonId });

async function call<T>(path: string, learner: Learner, body: Record<string, unknown>): Promise<T> {
  const key = process.env.LEARNING_SERVICE_KEY;
  if (!key) {
    console.error("[learning] LEARNING_SERVICE_KEY is not set; see web/README.md");
    throw new LearningApiError(UNAVAILABLE, 503);
  }
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/internal/learning/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-service-key": key },
      body: JSON.stringify({ learner: { email: learner.email, fullName: learner.name || learner.email }, ...body }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
  } catch (e) {
    console.error(`[learning] ${path}: the API can't be reached (${e instanceof Error ? e.message : e})`);
    throw new LearningApiError(UNAVAILABLE, 503);
  }
  const json = await res.json().catch(() => null);
  // a refusal (not watched yet, playing elsewhere, suspended) is meant for the learner
  if (res.status === 409 || res.status === 403) throw new LearningApiError(json?.message ?? UNAVAILABLE, res.status, json?.error?.code);
  if (!res.ok || !json) {
    console.error(`[learning] ${path}: the API answered ${res.status} ${json?.error?.code ?? ""}`);
    throw new LearningApiError(UNAVAILABLE, 503);
  }
  return json.data as T;
}

export function startPlayback(learner: Learner, lesson: LessonRefs, durationSec: number) {
  return call<LessonRecord & { sessionId: string }>("playback/start", learner, { ...refs(lesson), durationSec });
}

export function reportPlayback(learner: Learner, sessionId: string, position: number) {
  return call<LessonRecord>("playback/report", learner, { sessionId, position });
}

/** Ask the API to mark or unmark a lesson. It refuses video and audio that haven't been watched. */
export function sendCompletion(learner: Learner, lesson: LessonRefs, kind: string, completed: boolean, via: "marked" | "quiz" = "marked") {
  return call<{ completed: boolean }>("completion", learner, { ...refs(lesson), kind, completed, via });
}

/**
 * Bring the local copy in line with the API. Completions this app held before the API kept them are
 * imported the first time. Returns the learner's records.
 */
export async function syncLearningRecords(learner: Learner): Promise<LessonRecord[]> {
  getSnapshot(learner.email); // gives a new demo learner their starting progress before it is read
  const db = getDb();
  const local = (db.prepare("SELECT course_id, lesson_id, completed_at FROM lesson_progress WHERE email = ?").all(learner.email) as { course_id: string; lesson_id: string; completed_at: string }[]).filter(
    (row) => !LOCAL_ONLY_COURSES.has(row.course_id),
  );
  const known = db.prepare("SELECT api_user_id FROM learning_sync WHERE email = ?").get(learner.email) as { api_user_id: string } | undefined;

  const { userId, records } = await call<{ userId: string; records: LessonRecord[] }>("sync", learner, {
    knownUserId: known?.api_user_id,
    local: local.map((row) => ({ courseRef: row.course_id, lessonRef: row.lesson_id, completedAt: `${row.completed_at.replace(" ", "T")}Z` })),
  });

  const done = records.filter((r) => r.completed && r.completedAt);
  const kept = new Set(done.map((r) => `${r.courseRef}\n${r.lessonRef}`));
  const remove = db.prepare("DELETE FROM lesson_progress WHERE email = ? AND course_id = ? AND lesson_id = ?");
  for (const row of local) if (!kept.has(`${row.course_id}\n${row.lesson_id}`)) remove.run(learner.email, row.course_id, row.lesson_id);
  const add = db.prepare("INSERT OR IGNORE INTO lesson_progress (email, course_id, lesson_id, completed_at) VALUES (?, ?, ?, ?)");
  for (const r of done) add.run(learner.email, r.courseRef, r.lessonRef, new Date(r.completedAt!).toISOString().replace("T", " ").slice(0, 19));
  db.prepare("INSERT OR REPLACE INTO learning_sync (email, api_user_id) VALUES (?, ?)").run(learner.email, userId);
  return records;
}

/** Mark or unmark in the API, then in the local copy. */
export async function completeLesson(learner: Learner, lesson: LessonRefs, kind: string, completed: boolean) {
  await sendCompletion(learner, lesson, kind, completed);
  setLessonDone(learner.email, lesson.courseId, lesson.lessonId, completed);
}
