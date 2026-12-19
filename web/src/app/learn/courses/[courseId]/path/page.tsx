import { notFound } from "next/navigation";
import { LearningPath } from "@/components/learner/screens/CourseFlow";
import { getCourse, learnerHref } from "@/lib/learner/catalog";
import { getEnrichedCourse, isEnrolled } from "@/lib/server/learnerRepository";
import { loadLearner } from "@/lib/server/learnerPage";

export const dynamic = "force-dynamic";

export default async function LearningPathPage({ params }: { params: { courseId: string } }) {
  const course = getEnrichedCourse(params.courseId) ?? getCourse(params.courseId);
  if (!course) notFound();
  const { snap } = await loadLearner(learnerHref.path(course.id));
  if (!isEnrolled(snap, course.id)) notFound();
  return <LearningPath courseId={course.id} snap={snap} initialCourse={course} />;
}
