import "server-only";
import { getDb } from "./db";
import { quiz } from "@/lib/data/learnCourse";
import type { QuizAttemptState } from "@/lib/quizAttempt";

const GRACE_MS = 15_000;

interface AttemptRow {
  started_ms: number;
  answers: string;
  flagged: string;
  submitted_ms: number | null;
  score: number | null;
  total: number | null;
  percent: number | null;
  passed: number | null;
  timed_out: number;
}

const limitMs = () => quiz.timeLimitMinutes * 60_000;

function parseAnswers(json: string): (number | null)[] {
  const list = safeJson(json);
  return quiz.questions.map((q, i) => {
    const v = list[i];
    return typeof v === "number" && Number.isInteger(v) && v >= 0 && v < q.options.length ? v : null;
  });
}

function parseFlagged(json: string): number[] {
  return [...new Set(safeJson(json))].filter((v): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v < quiz.questions.length);
}

function safeJson(json: string): unknown[] {
  try {
    const value = JSON.parse(json);
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function readRow(email: string, courseId: string): AttemptRow | undefined {
  return getDb()
    .prepare(
      `SELECT started_ms, answers, flagged, submitted_ms, score, total, percent, passed, timed_out
       FROM quiz_attempts WHERE email = ? AND course_id = ? AND quiz_id = ?`,
    )
    .get(email, courseId, quiz.id) as AttemptRow | undefined;
}

function toState(row: AttemptRow, now = Date.now()): QuizAttemptState {
  const answers = parseAnswers(row.answers);
  const flagged = parseFlagged(row.flagged);
  if (row.submitted_ms !== null) {
    return {
      status: "submitted",
      remainingSeconds: 0,
      answers,
      flagged,
      result: {
        score: Number(row.score),
        total: Number(row.total),
        percent: Number(row.percent),
        passed: row.passed === 1,
        timedOut: row.timed_out === 1,
        submittedAt: new Date(Number(row.submitted_ms)).toISOString(),
        timeTakenSeconds: Math.min(quiz.timeLimitMinutes * 60, Math.round((Number(row.submitted_ms) - Number(row.started_ms)) / 1000)),
      },
    };
  }
  const remaining = Math.max(0, Math.ceil((Number(row.started_ms) + limitMs() - now) / 1000));
  return { status: "in_progress", remainingSeconds: remaining, answers, flagged, result: null };
}

function finalize(email: string, courseId: string, row: AttemptRow, answers: (number | null)[], flagged: number[], timedOut: boolean, now: number) {
  const total = quiz.questions.length;
  const score = answers.filter((a, i) => a === quiz.questions[i].answer).length;
  const percent = Math.round((score / total) * 100);
  const submittedMs = timedOut ? Math.min(now, Number(row.started_ms) + limitMs()) : now;
  getDb()
    .prepare(
      `UPDATE quiz_attempts SET answers = ?, flagged = ?, submitted_ms = ?, score = ?, total = ?, percent = ?, passed = ?, timed_out = ?
       WHERE email = ? AND course_id = ? AND quiz_id = ? AND submitted_ms IS NULL`,
    )
    .run(
      JSON.stringify(answers),
      JSON.stringify(flagged),
      submittedMs,
      score,
      total,
      percent,
      percent >= quiz.passingScore ? 1 : 0,
      timedOut ? 1 : 0,
      email,
      courseId,
      quiz.id,
    );
}

export function getAttempt(email: string, courseId: string): QuizAttemptState | null {
  const now = Date.now();
  let row = readRow(email, courseId);
  if (!row) return null;
  if (row.submitted_ms === null && now >= Number(row.started_ms) + limitMs() + GRACE_MS) {
    finalize(email, courseId, row, parseAnswers(row.answers), parseFlagged(row.flagged), true, now);
    row = readRow(email, courseId)!;
  }
  return toState(row, now);
}

export function getOrStartAttempt(email: string, courseId: string): QuizAttemptState {
  const now = Date.now();
  let row = readRow(email, courseId);
  if (!row) {
    getDb().prepare("INSERT OR IGNORE INTO quiz_attempts (email, course_id, quiz_id, started_ms) VALUES (?, ?, ?, ?)").run(email, courseId, quiz.id, now);
    row = readRow(email, courseId)!;
  }
  if (row.submitted_ms === null && now >= Number(row.started_ms) + limitMs() + GRACE_MS) {
    finalize(email, courseId, row, parseAnswers(row.answers), parseFlagged(row.flagged), true, now);
    row = readRow(email, courseId)!;
  }
  return toState(row, now);
}

export function saveProgress(email: string, courseId: string, answers: unknown, flagged: unknown): QuizAttemptState {
  const state = getOrStartAttempt(email, courseId);
  if (state.status === "submitted" || state.remainingSeconds === 0) return state;
  getDb()
    .prepare("UPDATE quiz_attempts SET answers = ?, flagged = ? WHERE email = ? AND course_id = ? AND quiz_id = ? AND submitted_ms IS NULL")
    .run(JSON.stringify(parseAnswers(JSON.stringify(answers ?? []))), JSON.stringify(parseFlagged(JSON.stringify(flagged ?? []))), email, courseId, quiz.id);
  return getOrStartAttempt(email, courseId);
}

export function submitAttempt(
  email: string,
  courseId: string,
  answers: unknown,
  flagged: unknown,
  reason: "manual" | "timeout",
): { state: QuizAttemptState; alreadySubmitted: boolean } {
  const before = getOrStartAttempt(email, courseId);
  if (before.status === "submitted") return { state: before, alreadySubmitted: true };

  const now = Date.now();
  const row = readRow(email, courseId)!;
  const deadline = Number(row.started_ms) + limitMs();
  const late = now > deadline + GRACE_MS;
  const finalAnswers = late ? parseAnswers(row.answers) : parseAnswers(JSON.stringify(answers ?? []));
  const finalFlagged = late ? parseFlagged(row.flagged) : parseFlagged(JSON.stringify(flagged ?? []));
  finalize(email, courseId, row, finalAnswers, finalFlagged, reason === "timeout" || now >= deadline, now);
  return { state: toState(readRow(email, courseId)!), alreadySubmitted: false };
}
