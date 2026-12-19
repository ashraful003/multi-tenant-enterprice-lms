import { NextResponse } from "next/server";
import { getCourse, quiz } from "@/lib/data/learnCourse";
import { currentUserEmail } from "@/lib/server/currentUser";
import { getOrStartAttempt, saveProgress, submitAttempt } from "@/lib/server/quizRepository";

export const dynamic = "force-dynamic";

type Params = { params: { courseId: string; quizId: string } };

function resolve(params: Params["params"]) {
  const course = getCourse(params.courseId);
  return course && params.quizId === quiz.id ? course : null;
}

type Body = { answers?: unknown; flagged?: unknown; reason?: unknown } | null;

export function GET(_request: Request, { params }: Params) {
  const course = resolve(params);
  if (!course) return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
  return NextResponse.json(getOrStartAttempt(currentUserEmail(), course.id));
}

export async function PUT(request: Request, { params }: Params) {
  const course = resolve(params);
  if (!course) return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
  const body = (await request.json().catch(() => null)) as Body;
  if (!body || !Array.isArray(body.answers)) return NextResponse.json({ error: "Send { answers: [...], flagged: [...] }." }, { status: 400 });
  return NextResponse.json(saveProgress(currentUserEmail(), course.id, body.answers, body.flagged));
}

export async function POST(request: Request, { params }: Params) {
  const course = resolve(params);
  if (!course) return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
  const body = (await request.json().catch(() => null)) as Body;
  if (!body || !Array.isArray(body.answers)) return NextResponse.json({ error: "Send { answers: [...], flagged: [...] }." }, { status: 400 });

  const { state, alreadySubmitted } = submitAttempt(
    currentUserEmail(),
    course.id,
    body.answers,
    body.flagged,
    body.reason === "timeout" ? "timeout" : "manual",
  );
  if (alreadySubmitted) {
    return NextResponse.json({ ...state, error: "You've already completed this quiz. Retakes aren't allowed." }, { status: 409 });
  }
  return NextResponse.json(state, { status: 201 });
}
