import { NextResponse } from "next/server";
import { getCourse } from "@/lib/learner/catalog";
import { bad, readJson, requireLearner } from "@/lib/server/learnerApi";
import { getSnapshot, getEnrichedCourse, isEnrolled, listReviews, saveReview } from "@/lib/server/learnerRepository";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const { learner, error } = requireLearner();
  if (error) return error;
  const body = await readJson(request);
  const course = getEnrichedCourse(String(body?.courseId ?? "")) ?? getCourse(String(body?.courseId ?? ""));
  const rating = Number(body?.rating);
  const text = typeof body?.body === "string" ? body.body.trim() : "";
  if (!course) return bad("Course not found.", 404);
  if (!isEnrolled(getSnapshot(learner.email), course.id)) return bad("Enroll in the course to review it.", 403);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return bad("Choose a rating from 1 to 5 stars.");
  if (text.length < 10 || text.length > 1000) return bad("Write between 10 and 1000 characters.");
  saveReview(learner.email, learner.name, course.id, rating, text);
  return NextResponse.json({ reviews: listReviews(course.id) }, { status: 201 });
}
