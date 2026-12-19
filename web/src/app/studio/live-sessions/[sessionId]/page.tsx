import { notFound } from "next/navigation";
import { SessionAnalytics } from "@/components/studio/screens/LiveSessions";
import { requireStudioTrainer } from "@/lib/server/studioPage";
import { getItem, loadKind } from "@/lib/server/studioRepository";

export const dynamic = "force-dynamic";

export default function SessionAnalyticsPage({ params }: { params: { sessionId: string } }) {
  const trainer = requireStudioTrainer(`/studio/live-sessions/${params.sessionId}`);
  const sessions = loadKind(trainer.email, "sessions");
  const session = sessions.find((s) => s.id === params.sessionId) ?? getItem(trainer.email, "sessions", params.sessionId);
  if (!session) notFound();
  return <SessionAnalytics session={session} courses={loadKind(trainer.email, "courses").map((c) => ({ id: c.id, title: c.title }))} />;
}
