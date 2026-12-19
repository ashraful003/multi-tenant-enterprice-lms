import { MyCourses } from "@/components/learner/screens/MyCourses";
import { myCourses } from "@/lib/server/learnerRepository";
import { loadLearner } from "@/lib/server/learnerPage";

export const dynamic = "force-dynamic";

export default async function MyCoursesPage() {
  const { snap } = await loadLearner("/learn/courses");
  return <MyCourses snap={snap} courses={myCourses(snap)} />;
}
