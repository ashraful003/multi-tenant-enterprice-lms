import { redirect } from "next/navigation";
import { QuestionBank } from "@/components/studio/screens/QuestionBank";
import { requireStudioTrainer } from "@/lib/server/studioPage";
import { loadKind } from "@/lib/server/studioRepository";
import { examLites } from "@/lib/server/studioAssess";

export const dynamic = "force-dynamic";

export default function QuestionBankPage() {
  const trainer = requireStudioTrainer("/studio/assessments");
  const courses = loadKind(trainer.email, "courses").filter((c) => c.status !== "Archived");
  if (!courses.length) redirect("/studio/courses/new");
  const course = courses.find((c) => c.id === "web-dev-bootcamp") ?? courses[0];
  const quizCount = course.modules.flatMap((m) => m.lessons).filter((l) => l.type === "Quiz" && l.status === "Published").length;
  return <QuestionBank course={course} courses={courses.map((c) => ({ id: c.id, title: c.title }))} questions={loadKind(trainer.email, "questions")} exams={examLites(trainer.email)} quizCount={quizCount} />;
}
