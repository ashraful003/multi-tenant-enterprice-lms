import { Messages } from "@/components/learner/screens/Messages";
import { loadLearner } from "@/lib/server/learnerPage";

export const dynamic = "force-dynamic";

export default async function MessagesPage() {
  await loadLearner("/learn/messages");
  return <Messages />;
}
