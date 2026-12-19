import { notFound } from "next/navigation";
import { CourseDetails } from "@/components/learner/screens/CourseDetails";
import { getEnrichedCourse, isEnrolled, listReviews } from "@/lib/server/learnerRepository";
import { loadLearner } from "@/lib/server/learnerPage";

export const dynamic = "force-dynamic";

export default async function CourseDetailsPage({ params }: { params: { courseId: string } }) {
  const course = getEnrichedCourse(params.courseId);
  if (!course) notFound();
  const { learner, snap } = await loadLearner(`/learn/courses/${course.id}`);
  return (
    <CourseDetails
      courseId={course.id}
      initialCourse={course}
      snap={snap}
      enrolled={isEnrolled(snap, course.id)}
      reviews={listReviews(course.id)}
      email={learner.email}
      initialInstructor={course.instructor}
    />
  );
}
