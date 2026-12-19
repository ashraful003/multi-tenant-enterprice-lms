import { NextResponse } from "next/server";
import { findAssignment, getCourse } from "@/lib/learner/catalog";
import { moduleLocked, submissionsFor } from "@/lib/learner/progress";
import { bad, requireLearner } from "@/lib/server/learnerApi";
import { getSnapshot, getEnrichedCourse, isEnrolled, readSubmission, saveSubmission } from "@/lib/server/learnerRepository";

export const dynamic = "force-dynamic";

const COMMENT_MAX = 500;

/** GET ?id= — download one of your own submitted files. */
export function GET(request: Request) {
  const { learner, error } = requireLearner();
  if (error) return error;
  const id = Number(new URL(request.url).searchParams.get("id"));
  const file = Number.isInteger(id) ? readSubmission(learner.email, id) : null;
  if (!file) return bad("Submission not found.", 404);
  return new NextResponse(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": `attachment; filename="${file.name.replace(/["\\\r\n]/g, "")}"`,
    },
  });
}

/** POST multipart: courseId, assignmentId, file (.zip, ≤ max MB), comment (optional, ≤ 500 chars). */
export async function POST(request: Request) {
  const { learner, error } = requireLearner();
  if (error) return error;
  const form = await request.formData().catch(() => null);
  if (!form) return bad("Send the submission as form data.");
  const course = getEnrichedCourse(String(form.get("courseId") ?? "")) ?? getCourse(String(form.get("courseId") ?? ""));
  const found = course && findAssignment(course, String(form.get("assignmentId") ?? ""));
  if (!course || !found) return bad("Assignment not found.", 404);
  const { mod, assignment } = found;

  const snap = getSnapshot(learner.email);
  if (!isEnrolled(snap, course.id)) return bad("You're not enrolled in this course.", 403);
  if (moduleLocked(snap, course, mod)) return bad("This module is still locked.", 409);
  if (submissionsFor(snap, course.id, assignment.id).length >= assignment.attempts) return bad("You've used all your submission attempts.", 409);

  const file = form.get("file");
  if (!(file instanceof File)) return bad("Choose a file to submit.");
  if (!file.name.toLowerCase().endsWith(assignment.acceptExtension)) return bad(`Only ${assignment.acceptExtension} files are accepted.`);
  if (file.size === 0) return bad("The file is empty.");
  if (file.size > assignment.maxMb * 1024 * 1024) return bad(`The file is larger than ${assignment.maxMb} MB.`, 413);
  const bytes = Buffer.from(await file.arrayBuffer());
  if (assignment.acceptExtension.toLowerCase() === ".zip" && (bytes[0] !== 0x50 || bytes[1] !== 0x4b)) {
    return bad("That file isn't a valid ZIP archive.");
  }
  const comment = String(form.get("comment") ?? "").trim();
  if (comment.length > COMMENT_MAX) return bad(`Keep comments under ${COMMENT_MAX} characters.`);

  const id = saveSubmission(learner.email, course.id, assignment.id, file.name, bytes, comment);
  return NextResponse.json({ submissionId: id }, { status: 201 });
}
