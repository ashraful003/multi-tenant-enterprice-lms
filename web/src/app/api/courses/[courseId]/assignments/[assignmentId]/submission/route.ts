import { NextResponse } from "next/server";
import { assignment, getCourse } from "@/lib/data/learnCourse";
import {
  ATTEMPTS_ALLOWED,
  MAX_FILE_BYTES,
  MAX_FILE_MB,
  TEXT_MAX,
  TEXT_MIN,
  type SubmissionResponse,
} from "@/lib/assignmentSubmission";
import { currentUserEmail } from "@/lib/server/currentUser";
import { getSubmission, readSubmittedFile, saveFileSubmission, saveTextSubmission } from "@/lib/server/submissionRepository";

export const dynamic = "force-dynamic";

type Params = { params: { courseId: string; assignmentId: string } };

function resolve(params: Params["params"]) {
  const course = getCourse(params.courseId);
  if (!course || params.assignmentId !== assignment.id) return null;
  return course;
}

function response(email: string, courseId: string): SubmissionResponse {
  const { submission, attemptsUsed } = getSubmission(email, courseId, assignment.id);
  return { submission, attemptsUsed, attemptsAllowed: ATTEMPTS_ALLOWED };
}

export function GET(request: Request, { params }: Params) {
  const course = resolve(params);
  if (!course) return NextResponse.json({ error: "Assignment not found." }, { status: 404 });
  const email = currentUserEmail();

  if (new URL(request.url).searchParams.get("download")) {
    const file = readSubmittedFile(email, course.id, assignment.id);
    if (!file) return NextResponse.json({ error: "No submitted file." }, { status: 404 });
    return new NextResponse(new Uint8Array(file.bytes), {
      headers: {
        "Content-Type": "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": `attachment; filename="${file.name.replace(/"/g, "")}"`,
      },
    });
  }
  return NextResponse.json(response(email, course.id));
}

export async function POST(request: Request, { params }: Params) {
  const course = resolve(params);
  if (!course) return NextResponse.json({ error: "Assignment not found." }, { status: 404 });
  const email = currentUserEmail();

  if (getSubmission(email, course.id, assignment.id).attemptsUsed >= ATTEMPTS_ALLOWED) {
    return NextResponse.json({ error: "You've already used your submission attempt." }, { status: 409 });
  }

  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Send the submission as form data." }, { status: 400 });

  const file = form.get("file");
  const text = form.get("text");

  if (file instanceof File) {
    if (file.size === 0) return NextResponse.json({ error: "The file is empty." }, { status: 400 });
    if (file.size > MAX_FILE_BYTES) return NextResponse.json({ error: `The file is larger than ${MAX_FILE_MB} MB.` }, { status: 413 });

    const bytes = Buffer.from(await file.arrayBuffer());
    saveFileSubmission(email, course.id, assignment.id, file.name, bytes);
  } else if (typeof text === "string") {
    const body = text.trim();
    if (body.length < TEXT_MIN) return NextResponse.json({ error: `Write at least ${TEXT_MIN} characters.` }, { status: 400 });
    if (body.length > TEXT_MAX) return NextResponse.json({ error: `Keep it under ${TEXT_MAX} characters.` }, { status: 400 });
    saveTextSubmission(email, course.id, assignment.id, body);
  } else {
    return NextResponse.json({ error: "Attach a file or write a text submission." }, { status: 400 });
  }

  return NextResponse.json(response(email, course.id), { status: 201 });
}
