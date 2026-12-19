import { NextResponse } from "next/server";
import { getCourse, learnerHref } from "@/lib/learner/catalog";
import { bad, readJson, requireLearner } from "@/lib/server/learnerApi";
import { enroll, getEnrichedCourse } from "@/lib/server/learnerRepository";
import { shareEnrollment } from "@/lib/server/sharedAccount";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const { learner, error } = requireLearner();
  if (error) return error;
  const body = await readJson(request);
  const courseId = String(body?.courseId ?? "");
  const course = getEnrichedCourse(courseId) ?? getCourse(courseId);
  if (!course) return bad("Course not found.", 404);
  enroll(learner.email, course.id);
  await shareEnrollment(learner.email, course.id);
  return NextResponse.json({ enrolled: true, href: learnerHref.course(course.id) }, { status: 201 });
}
