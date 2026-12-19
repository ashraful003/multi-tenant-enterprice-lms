import { Performance } from "@/components/studio/screens/Extras";
import { requireStudioTrainer } from "@/lib/server/studioPage";
import { loadKind } from "@/lib/server/studioRepository";

export const dynamic = "force-dynamic";

export default function PerformancePage() {
  const trainer = requireStudioTrainer("/studio/performance");
  const assignments = loadKind(trainer.email, "assignments");
  const graded = loadKind(trainer.email, "submissions").filter((s) => s.status === "Graded" && s.marks !== null);
  const pct = graded.map((s) => ((s.marks ?? 0) / (assignments.find((a) => a.id === s.assignmentId)?.totalMarks ?? 100)) * 100);
  return (
    <Performance
      courses={loadKind(trainer.email, "courses")}
      learners={loadKind(trainer.email, "learners")}
      reviews={loadKind(trainer.email, "reviews")}
      submissionsGraded={graded.length}
      avgGrade={pct.length ? Math.round(pct.reduce((a, b) => a + b, 0) / pct.length) : 0}
    />
  );
}
