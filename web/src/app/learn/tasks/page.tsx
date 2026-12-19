import { MyTasks } from "@/components/learner/screens/MyTasks";
import { loadLearner } from "@/lib/server/learnerPage";

export const dynamic = "force-dynamic";

export default async function MyTasksPage() {
  await loadLearner("/learn/tasks");
  return <MyTasks />;
}
