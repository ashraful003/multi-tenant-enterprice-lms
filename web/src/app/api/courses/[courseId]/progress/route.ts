import { NextResponse } from "next/server";
import { getCourse } from "@/lib/data/learnCourse";
import { lessonStates } from "@/lib/courseProgress";
import { currentUserEmail } from "@/lib/server/currentUser";
import { listCompletedLessons, setLessonCompleted } from "@/lib/server/progressRepository";

export const dynamic = "force-dynamic";

type Params = { params: { courseId: string } };

export function GET(_request: Request, { params }: Params) {
  const course = getCourse(params.courseId);
  if (!course) return NextResponse.json({ error: "Course not found." }, { status: 404 });
  return NextResponse.json({ courseId: course.id, completed: listCompletedLessons(currentUserEmail(), course.id) });
}

export async function PUT(request: Request, { params }: Params) {
  const course = getCourse(params.courseId);
  if (!course) return NextResponse.json({ error: "Course not found." }, { status: 404 });

  const body = (await request.json().catch(() => null)) as { lessonId?: unknown; completed?: unknown } | null;
  const lesson = course.lessons.find((l) => l.id === body?.lessonId);
  if (!lesson || typeof body?.completed !== "boolean") {
    return NextResponse.json({ error: "Send { lessonId, completed: true | false } for a lesson in this course." }, { status: 400 });
  }

  const email = currentUserEmail();
  const states = lessonStates(course, listCompletedLessons(email, course.id));
  if (body.completed && states[lesson.id].locked) {
    return NextResponse.json({ error: "Complete the previous lesson first." }, { status: 409 });
  }

  setLessonCompleted(email, course.id, lesson.id, body.completed);
  return NextResponse.json({ courseId: course.id, completed: listCompletedLessons(email, course.id) });
}
