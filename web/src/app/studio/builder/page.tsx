import { redirect } from "next/navigation";
import { requireStudioTrainer } from "@/lib/server/studioPage";
import { loadKind } from "@/lib/server/studioRepository";

export const dynamic = "force-dynamic";

/** Sidebar "Course Builder": open the most recently edited course. */
export default function BuilderEntryPage() {
  const trainer = requireStudioTrainer("/studio/builder");
  const courses = loadKind(trainer.email, "courses").filter((c) => c.status !== "Archived");
  if (!courses.length) redirect("/studio/courses/new");
  const latest = courses.find((c) => c.id === "web-dev-bootcamp") ?? [...courses].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  redirect(`/studio/courses/${latest.id}/builder`);
}
