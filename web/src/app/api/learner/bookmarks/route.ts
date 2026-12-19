import { NextResponse } from "next/server";
import { bad, readJson, requireLearner } from "@/lib/server/learnerApi";
import { toggleBookmark } from "@/lib/server/learnerRepository";
import { shareBookmark } from "@/lib/server/sharedAccount";

export const dynamic = "force-dynamic";

const KEY = /^(course|lesson|playlist):[a-z0-9-]+(~[a-z0-9-]+){0,2}$/;

export async function POST(request: Request) {
  const { learner, error } = requireLearner();
  if (error) return error;
  const body = await readJson(request);
  const key = String(body?.key ?? "");
  if (!KEY.test(key) || typeof body?.on !== "boolean") return bad("Send { key, on }.");
  toggleBookmark(learner.email, key, body.on);
  await shareBookmark(learner.email, key, body.on);
  return NextResponse.json({ key, on: body.on });
}
