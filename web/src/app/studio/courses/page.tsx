import { MyCourses } from "@/components/studio/screens/MyCourses";
import { loadKinds } from "@/lib/server/studioPage";

export const dynamic = "force-dynamic";

export default function TrainerCoursesPage() {
  // only what the courses screen shows, so the page stays light
  const { trainer: _trainer, ...data } = loadKinds("/studio/courses", ["courses", "reviews", "activity", "learners", "attempts"]);
  return <MyCourses data={data} />;
}
