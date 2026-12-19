import "server-only";
import { notFound } from "next/navigation";
import { courseOr404, requireStudioTrainer } from "./studioPage";
import { getItem, loadKind } from "./studioRepository";

export function loadExamPage(examId: string, suffix = "") {
  const trainer = requireStudioTrainer(`/studio/assessments/exams/${examId}${suffix}`);
  const exam = getItem(trainer.email, "exams", examId);
  if (!exam) notFound();
  const course = courseOr404(trainer.email, exam.courseId);
  return { trainer, exam, course };
}

export const examActivity = (email: string, scope: string) => loadKind(email, "activity").filter((a) => a.scope === scope);
