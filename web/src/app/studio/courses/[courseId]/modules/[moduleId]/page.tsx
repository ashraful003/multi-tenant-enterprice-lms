import { notFound } from "next/navigation";
import { ModuleBuilder } from "@/components/studio/screens/ModuleBuilder";
import { courseOr404, requireStudioTrainer } from "@/lib/server/studioPage";
import { loadKind } from "@/lib/server/studioRepository";

export const dynamic = "force-dynamic";

export default function ModuleBuilderPage({ params }: { params: { courseId: string; moduleId: string } }) {
  const trainer = requireStudioTrainer(`/studio/courses/${params.courseId}/modules/${params.moduleId}`);
  const course = courseOr404(trainer.email, params.courseId);
  const mod = course.modules.find((m) => m.id === params.moduleId);
  if (!mod) notFound();
  return (
    <ModuleBuilder
      key={mod.id}
      course={course}
      module={mod}
      learners={loadKind(trainer.email, "learners").filter((l) => l.courseId === course.id)}
      activity={loadKind(trainer.email, "activity").filter((a) => a.scope === "builder")}
    />
  );
}
