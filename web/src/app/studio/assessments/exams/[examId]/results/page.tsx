import { ExamResults } from "@/components/studio/screens/ExamScreens";
import { examActivity, loadExamPage } from "@/lib/server/studioExam";
import { loadKind } from "@/lib/server/studioRepository";

export const dynamic = "force-dynamic";

export default function ExamResultsPage({ params }: { params: { examId: string } }) {
  const { trainer, exam, course } = loadExamPage(params.examId, "/results");
  return <ExamResults exam={exam} course={course} attempts={loadKind(trainer.email, "attempts").filter((a) => a.examId === exam.id)} activity={examActivity(trainer.email, `exam-results:${exam.id}`)} />;
}
