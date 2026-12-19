import { NextResponse } from "next/server";
import { bad, readJson, requireLearner } from "@/lib/server/learnerApi";
import { addPost, listPosts } from "@/lib/server/learnerRepository";

export const dynamic = "force-dynamic";

const KEY = /^[a-z0-9-]+(~[a-z0-9-]+){1,2}$/;
const kinds = ["discussion", "qa"] as const;

export function GET(request: Request) {
  const { learner, error } = requireLearner();
  if (error) return error;
  const url = new URL(request.url);
  const key = url.searchParams.get("key") ?? "";
  const kind = url.searchParams.get("kind") as (typeof kinds)[number];
  if (!KEY.test(key) || !kinds.includes(kind)) return bad("Unknown thread.");
  return NextResponse.json({ posts: listPosts(learner.email, key, kind) });
}

export async function POST(request: Request) {
  const { learner, error } = requireLearner();
  if (error) return error;
  const body = await readJson(request);
  const key = String(body?.key ?? "");
  const kind = body?.kind as (typeof kinds)[number];
  const text = typeof body?.body === "string" ? body.body.trim() : "";
  if (!KEY.test(key) || !kinds.includes(kind)) return bad("Unknown thread.");
  if (text.length < 2 || text.length > 1000) return bad("Write between 2 and 1000 characters.");
  return NextResponse.json({ posts: addPost(learner.email, learner.name, key, kind, text) }, { status: 201 });
}
