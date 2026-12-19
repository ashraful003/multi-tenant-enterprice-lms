import "server-only";
import { createHash } from "node:crypto";
import { getDb } from "./db";
import { getPublishedDatabaseCourses } from "./learnerRepository";
import { sharedApi } from "./sharedApi";
import { allCourses, recommendedCourses, registerDynamicCourses, type Course } from "@/lib/learner/catalog";

/**
 * Courses are written and published here; the phone app lists what the API has. So the courses offered on this
 * website are copied to the API whenever they change.
 */

/** The built-in courses (assigned and recommended) and everything published in the studio. */
export function websiteCatalogue(): Course[] {
  const published = getPublishedDatabaseCourses();
  registerDynamicCourses(published);
  return [...published, ...allCourses.filter((c) => !published.some((p) => p.id === c.id))];
}

const LEVELS: Record<string, string> = { beginner: "BEGINNER", intermediate: "INTERMEDIATE", advanced: "ADVANCED" };
const whole = (n: unknown) => Math.max(0, Math.round(Number(n) || 0));
const strings = (list: unknown) => (Array.isArray(list) ? list.filter((s): s is string => typeof s === "string" && !!s).slice(0, 100) : []);

function outgoing(courses: Course[]) {
  const owners = new Map(
    (getDb().prepare("SELECT id, instructor_email FROM courses").all() as { id: string; instructor_email: string | null }[]).map((r) => [r.id, r.instructor_email]),
  );
  const recommended = new Set(recommendedCourses.map((c) => c.id));
  return courses.map((c) => ({
    ref: c.id,
    title: c.title,
    subtitle: c.subtitle ?? "",
    summary: c.summary ?? "",
    about: c.about ?? "",
    category: c.category?.trim() || "Others",
    level: LEVELS[String(c.level).toLowerCase()] ?? "BEGINNER",
    durationLabel: c.durationLabel ?? "",
    hours: Math.max(0, Number(c.hours) || 0),
    cover: c.cover ?? "webdev",
    rating: Math.min(5, Math.max(0, Number(c.rating) || 0)),
    reviewsCount: whole(c.reviewsCount),
    enrolledLearners: whole(c.enrolledLearners),
    instructorEmail: owners.get(c.id) || undefined,
    instructorName: c.instructor?.name ?? "",
    recommended: recommended.has(c.id),
    learn: strings(c.learn),
    requirements: strings(c.requirements),
    modules: c.modules.map((m, i) => ({
      number: Number(m.number) || i + 1,
      title: m.title || `Module ${i + 1}`,
      subtitle: m.subtitle ?? "",
      lessons: m.lessons.map((l) => ({
        ref: l.id,
        number: l.number,
        title: l.title,
        subtitle: l.subtitle ?? "",
        about: l.about ?? "",
        kind: l.kind.toUpperCase(),
        minutes: whole(l.minutes),
        durationLabel: l.durationLabel ?? "",
        objectives: strings(l.objectives),
        topics: strings(l.topics),
        article: l.article ?? [],
      })),
    })),
  }));
}

const CHECK_MS = 5_000;
// sent again now and then even when nothing changed here: the API's database may have been set up anew
const RESEND_MS = 5 * 60_000;
let running: Promise<void> | null = null;
let checkedAt = 0;
let sent = { hash: "", at: 0 };

async function publish() {
  const courses = outgoing(websiteCatalogue());
  if (!courses.length) return;
  const hash = createHash("sha1").update(JSON.stringify(courses)).digest("hex");
  if (hash === sent.hash && Date.now() - sent.at < RESEND_MS) return;
  if (await sharedApi.catalogue(courses)) sent = { hash, at: Date.now() };
}

/** Bring the API's copy up to date. `changed` is for right after courses were edited here. */
export function shareCatalogue(changed = false): Promise<void> {
  if (running) return changed ? running.then(() => shareCatalogue(true)) : running;
  if (!changed && Date.now() - checkedAt < CHECK_MS) return Promise.resolve();
  running = publish()
    .catch((e) => console.error("[shared] catalogue", e))
    .finally(() => {
      running = null;
      checkedAt = Date.now();
    });
  return running;
}
