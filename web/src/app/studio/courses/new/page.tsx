import { CreateCourse } from "@/components/studio/screens/CreateCourse";
import { requireStudioTrainer } from "@/lib/server/studioPage";
import { getItem, loadKind } from "@/lib/server/studioRepository";

export const dynamic = "force-dynamic";

export default function CreateCoursePage({ searchParams }: { searchParams: { id?: string; step?: string } }) {
  const trainer = requireStudioTrainer("/studio/courses/new");
  const draft = searchParams.id ? getItem(trainer.email, "courses", searchParams.id) : null;
  const drafts = loadKind(trainer.email, "courses")
    .filter((c) => c.status === "Draft")
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 4);
  const step = Math.min(4, Math.max(1, Number(searchParams.step) || 1));
  return <CreateCourse key={`${draft?.id ?? "new"}-${step}`} trainerName={trainer.name} draft={draft} drafts={drafts} step={draft ? step : 1} />;
}
