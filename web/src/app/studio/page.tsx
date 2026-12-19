import { Dashboard } from "@/components/studio/screens/Dashboard";
import { loadKinds } from "@/lib/server/studioPage";

export const dynamic = "force-dynamic";

export default function TrainerDashboardPage() {
  // only what the dashboard shows, so the page stays light
  const { trainer: _trainer, ...data } = loadKinds("/studio", ["courses", "media", "submissions", "attempts", "activity", "sessions", "learners", "reviews"]);
  return <Dashboard data={data} />;
}
