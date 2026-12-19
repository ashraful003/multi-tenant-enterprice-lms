import { ExamBuilder } from "@/components/studio/screens/ExamScreens";
import { examActivity, loadExamPage } from "@/lib/server/studioExam";
import { loadKind } from "@/lib/server/studioRepository";

export const dynamic = "force-dynamic";

export default function ExamBuilderPage({ params }: { params: { examId: string } }) {
  const { trainer, exam, course } = loadExamPage(params.examId);
  return <ExamBuilder key={`${exam.id}-${exam.title}-${exam.durationMin}-${exam.totalMarks}-${exam.passing}-${exam.attempts}-${exam.availableFrom}-${exam.availableUntil}`} exam={exam} course={course} questions={loadKind(trainer.email, "questions")} activity={examActivity(trainer.email, `exam:${exam.id}`)} />;
}
