import "server-only";
import { getDb } from "./db";
import type { LearnerCertificate } from "@/lib/learner/content";

/**
 * A person's certificates, the same ones the phone app shows. They live in PostgreSQL behind the API; this app's
 * copy is brought up to date by `syncShared` before a page is shown.
 */

const THEMES: LearnerCertificate["theme"][] = ["blue", "teal", "purple", "gold"];

export function certificatesFor(email: string): LearnerCertificate[] {
  const rows = getDb()
    .prepare("SELECT course_id, title, credential_id, issued_at FROM shared_certificates WHERE email = ? ORDER BY issued_at DESC")
    .all(email.toLowerCase()) as { course_id: string; title: string; credential_id: string; issued_at: string }[];
  return rows.map((r, i) => ({
    id: r.credential_id,
    title: r.title,
    kind: "course",
    typeLabel: "Course Completion Certificate",
    description: `Awarded for successfully completing the ${r.title} course.`,
    issued: new Date(r.issued_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    status: "Completed",
    courseId: r.course_id,
    theme: THEMES[i % THEMES.length],
  }));
}

export const certificateFor = (email: string, id: string) => certificatesFor(email).find((c) => c.id === id);
