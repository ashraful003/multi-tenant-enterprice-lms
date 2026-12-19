import { NextResponse } from "next/server";
import { getSession } from "@/lib/server/authSession";
import { lookupAccount } from "@/lib/server/authRepository";
import { getCourses, saveCourse, type CourseRecord } from "@/lib/server/entityRepository";
import { shareCatalogue } from "@/lib/server/catalogueShare";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const session = getSession();
  const caller = session ? lookupAccount(session.email) : null;

  // Fallback for public browsing
  const defaultCaller = caller || {
    role: "learner" as const,
    name: "Guest",
    email: "guest@example.com",
    phone: "",
    tenant: "Acme Corp",
    department: null,
    location: "Bangladesh",
    memberSince: "2024",
    avatarUrl: null,
  };

  const url = new URL(req.url);
  const category = url.searchParams.get("category") || undefined;
  const search = url.searchParams.get("search") || undefined;
  const tenant = url.searchParams.get("tenant") || undefined;

  const courses = getCourses(defaultCaller, { category, search, tenant });
  return NextResponse.json({ ok: true, count: courses.length, courses });
}

export async function POST(req: Request) {
  const session = getSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Please log in to manage courses." }, { status: 401 });
  }

  const caller = lookupAccount(session.email);
  if (!caller) {
    return NextResponse.json({ ok: false, error: "Account not found." }, { status: 401 });
  }

  if (caller.role === "learner") {
    return NextResponse.json({ ok: false, error: "Learners cannot create or edit courses." }, { status: 403 });
  }

  try {
    const body = (await req.json()) as Partial<CourseRecord> & { id: string; title: string };
    if (!body.id || !body.title) {
      return NextResponse.json({ ok: false, error: "Course id and title are required." }, { status: 400 });
    }
    const saved = saveCourse(caller, body);
    void shareCatalogue(true); // the phone app lists the courses published here
    return NextResponse.json({ ok: true, course: saved });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Failed to save course";
    return NextResponse.json({ ok: false, error: msg }, { status: 400 });
  }
}
