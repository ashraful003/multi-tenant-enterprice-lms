import "server-only";
import { NextResponse } from "next/server";
import { getSession } from "./authSession";
import { currentTrainer } from "./studioRepository";

/** The signed-in trainer for an API route, or the error response to return (401 signed out, 403 other roles). */
export function requireTrainer(): { trainer: { email: string; name: string }; error?: undefined } | { trainer?: undefined; error: NextResponse } {
  if (!getSession()) return { error: NextResponse.json({ error: "Please sign in as a trainer." }, { status: 401 }) };
  const trainer = currentTrainer();
  if (!trainer) return { error: NextResponse.json({ error: "Only trainers can use this." }, { status: 403 }) };
  return { trainer };
}
