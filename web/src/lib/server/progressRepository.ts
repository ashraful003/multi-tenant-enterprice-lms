import "server-only";
import { getDb } from "./db";
import { onProgress } from "./bridge";

export function listCompletedLessons(email: string, courseId: string): string[] {
  const rows = getDb()
    .prepare("SELECT lesson_id FROM lesson_progress WHERE email = ? AND course_id = ? ORDER BY completed_at")
    .all(email, courseId) as { lesson_id: string }[];
  return rows.map((r) => r.lesson_id);
}

export function setLessonCompleted(email: string, courseId: string, lessonId: string, completed: boolean) {
  const db = getDb();
  if (completed) {
    db.prepare("INSERT OR IGNORE INTO lesson_progress (email, course_id, lesson_id) VALUES (?, ?, ?)").run(email, courseId, lessonId);
  } else {
    db.prepare("DELETE FROM lesson_progress WHERE email = ? AND course_id = ? AND lesson_id = ?").run(email, courseId, lessonId);
  }
  onProgress(email, courseId);
}
