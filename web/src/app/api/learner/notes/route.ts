import { NextResponse } from "next/server";
import { bad, readJson, requireLearner } from "@/lib/server/learnerApi";
import { getNote, saveNote } from "@/lib/server/learnerRepository";

export const dynamic = "force-dynamic";

const KEY = /^[a-z0-9-]+~[a-z0-9-]+~[a-z0-9-]+$/;
const MAX = 5000;

export function GET(request: Request) {
  const { learner, error } = requireLearner();
  if (error) return error;
  const key = new URL(request.url).searchParams.get("key") ?? "";
  if (!KEY.test(key)) return bad("Unknown note.");
  return NextResponse.json(getNote(learner.email, key));
}

export async function PUT(request: Request) {
  const { learner, error } = requireLearner();
  if (error) return error;
  const body = await readJson(request);
  const key = String(body?.key ?? "");
  if (!KEY.test(key) || typeof body?.body !== "string") return bad("Send { key, body }.");
  if (body.body.length > MAX) return bad(`Notes can be up to ${MAX} characters.`);
  return NextResponse.json(saveNote(learner.email, key, body.body));
}
