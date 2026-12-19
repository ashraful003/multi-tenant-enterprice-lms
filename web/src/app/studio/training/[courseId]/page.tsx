import { CourseEditor } from "@/components/lms/studio/CourseEditor";

export default function TrainingCoursePage({ params }: { params: { courseId: string } }) {
  return <CourseEditor courseId={params.courseId} />;
}
