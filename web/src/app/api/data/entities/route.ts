import { NextResponse } from "next/server";
import { getSession } from "@/lib/server/authSession";
import { lookupAccount } from "@/lib/server/authRepository";
import {
  getPlatformAdmins,
  getHrAdmins,
  getTrainers,
  getLearners,
  getCourses,
} from "@/lib/server/entityRepository";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const session = getSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Please log in to access this data." }, { status: 401 });
  }

  const caller = lookupAccount(session.email);
  if (!caller) {
    return NextResponse.json({ ok: false, error: "Account not found." }, { status: 401 });
  }

  const url = new URL(req.url);
  const type = url.searchParams.get("type");
  const category = url.searchParams.get("category") || undefined;
  const search = url.searchParams.get("search") || undefined;
  const tenant = url.searchParams.get("tenant") || undefined;

  switch (type) {
    case "platform_admins": {
      if (caller.role !== "platform_admin") {
        return NextResponse.json(
          { ok: false, error: "Access denied: Only Platform Admins can view the platform_admins table." },
          { status: 403 },
        );
      }
      const items = getPlatformAdmins(caller);
      return NextResponse.json({ ok: true, table: "platform_admins", count: items.length, items });
    }

    case "hr_admins": {
      if (caller.role === "learner") {
        return NextResponse.json(
          { ok: false, error: "Access denied: Learners cannot view the hr_admins table." },
          { status: 403 },
        );
      }
      const items = getHrAdmins(caller);
      return NextResponse.json({ ok: true, table: "hr_admins", count: items.length, items });
    }

    case "trainers": {
      const items = getTrainers(caller);
      return NextResponse.json({ ok: true, table: "trainers", count: items.length, items });
    }

    case "learners": {
      const items = getLearners(caller);
      return NextResponse.json({ ok: true, table: "learners", count: items.length, items });
    }

    case "courses": {
      const items = getCourses(caller, { category, search, tenant });
      return NextResponse.json({ ok: true, table: "courses", count: items.length, items });
    }

    default:
      return NextResponse.json(
        {
          ok: false,
          error: "Invalid entity type. Valid types: platform_admins, hr_admins, trainers, learners, courses",
        },
        { status: 400 },
      );
  }
}
