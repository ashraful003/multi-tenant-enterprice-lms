import "server-only";
import { NextResponse } from "next/server";
import { getSession } from "./authSession";
import { currentLearner } from "./learnerRepository";

/** The signed-in learner for an API route, or the error response to return (401 signed out, 403 other roles). */
export function requireLearner(): { learner: { email: string; name: string }; error?: undefined } | { learner?: undefined; error: NextResponse } {
  if (!getSession()) return { error: NextResponse.json({ error: "Please sign in as a learner." }, { status: 401 }) };
  const learner = currentLearner();
  if (!learner) return { error: NextResponse.json({ error: "Only learners can use this." }, { status: 403 }) };
  return { learner };
}

export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  const body = await request.json().catch(() => null);
  return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
}

export const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
