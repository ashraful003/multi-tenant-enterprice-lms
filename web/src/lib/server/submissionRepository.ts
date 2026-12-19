import "server-only";
import fs from "node:fs";
import path from "node:path";
import { getDb } from "./db";
import { onSubmission } from "./bridge";
import type { AssignmentSubmission } from "@/lib/assignmentSubmission";

const UPLOAD_ROOT = path.join(process.cwd(), "data", "uploads");

interface SubmissionRow {
  id: number;
  kind: "file" | "text";
  file_name: string | null;
  file_size: number | null;
  file_path: string | null;
  text_body: string | null;
  submitted_at: string;
}

function toSubmission(row: SubmissionRow): AssignmentSubmission {
  return {
    id: row.id,
    kind: row.kind,
    fileName: row.file_name,
    fileSize: row.file_size,
    text: row.text_body,
    submittedAt: row.submitted_at,
  };
}

function latestRow(email: string, courseId: string, assignmentId: string): SubmissionRow | undefined {
  return getDb()
    .prepare(
      `SELECT id, kind, file_name, file_size, file_path, text_body, submitted_at FROM assignment_submissions
       WHERE email = ? AND course_id = ? AND assignment_id = ? ORDER BY id DESC LIMIT 1`,
    )
    .get(email, courseId, assignmentId) as SubmissionRow | undefined;
}

export function getSubmission(email: string, courseId: string, assignmentId: string) {
  const row = latestRow(email, courseId, assignmentId);
  const attempts = getDb()
    .prepare("SELECT COUNT(*) AS n FROM assignment_submissions WHERE email = ? AND course_id = ? AND assignment_id = ?")
    .get(email, courseId, assignmentId) as { n: number };
  return { submission: row ? toSubmission(row) : null, attemptsUsed: Number(attempts.n) };
}

function safeName(value: string) {
  return value.replace(/[^A-Za-z0-9._-]+/g, "_").replace(/^\.+/, "").slice(0, 120) || "file";
}

export function saveFileSubmission(email: string, courseId: string, assignmentId: string, fileName: string, bytes: Buffer): AssignmentSubmission {
  const db = getDb();
  const result = db
    .prepare("INSERT INTO assignment_submissions (email, course_id, assignment_id, kind, file_name, file_size) VALUES (?, ?, ?, 'file', ?, ?)")
    .run(email, courseId, assignmentId, fileName, bytes.length);
  const id = Number(result.lastInsertRowid);

  const relative = path.join(safeName(email), `${id}-${safeName(fileName)}`);
  const absolute = path.join(UPLOAD_ROOT, relative);
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(absolute, bytes);
  db.prepare("UPDATE assignment_submissions SET file_path = ? WHERE id = ?").run(relative, id);
  onSubmission(email, courseId, assignmentId, id, { name: fileName, size: bytes.length }, null);

  return toSubmission(latestRow(email, courseId, assignmentId)!);
}

export function saveTextSubmission(email: string, courseId: string, assignmentId: string, text: string): AssignmentSubmission {
  const res = getDb()
    .prepare("INSERT INTO assignment_submissions (email, course_id, assignment_id, kind, text_body) VALUES (?, ?, ?, 'text', ?)")
    .run(email, courseId, assignmentId, text);
  onSubmission(email, courseId, assignmentId, Number(res.lastInsertRowid), null, text);
  return toSubmission(latestRow(email, courseId, assignmentId)!);
}

export function readSubmittedFileById(email: string, id: number): { name: string; bytes: Buffer } | null {
  const row = getDb().prepare("SELECT kind, file_name, file_path FROM assignment_submissions WHERE id = ? AND email = ?").get(id, email) as
    | { kind: string; file_name: string | null; file_path: string | null }
    | undefined;
  if (!row || row.kind !== "file" || !row.file_path || !row.file_name) return null;
  const absolute = path.join(UPLOAD_ROOT, row.file_path);
  if (!absolute.startsWith(UPLOAD_ROOT) || !fs.existsSync(absolute)) return null;
  return { name: row.file_name, bytes: fs.readFileSync(absolute) };
}

export function readSubmittedFile(email: string, courseId: string, assignmentId: string): { name: string; bytes: Buffer } | null {
  const row = latestRow(email, courseId, assignmentId);
  if (!row || row.kind !== "file" || !row.file_path || !row.file_name) return null;
  const absolute = path.join(UPLOAD_ROOT, row.file_path);
  if (!absolute.startsWith(UPLOAD_ROOT) || !fs.existsSync(absolute)) return null;
  return { name: row.file_name, bytes: fs.readFileSync(absolute) };
}
