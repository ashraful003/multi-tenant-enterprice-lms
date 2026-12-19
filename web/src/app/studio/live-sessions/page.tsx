import { LiveSessions, SessionAnalytics } from "@/components/studio/screens/LiveSessions";
import { requireStudioTrainer } from "@/lib/server/studioPage";
import { loadKind } from "@/lib/server/studioRepository";

export const dynamic = "force-dynamic";

export default function LiveSessionsPage({ searchParams }: { searchParams?: { view?: string; session?: string } }) {
  const trainer = requireStudioTrainer("/studio/live-sessions");
  const sessions = loadKind(trainer.email, "sessions");
  const courses = loadKind(trainer.email, "courses").filter((c) => c.status !== "Archived").map((c) => ({ id: c.id, title: c.title }));
  if (searchParams?.view === "all") {
    return <LiveSessions sessions={sessions} courses={courses} />;
  }
  const active =
    (searchParams?.session ? sessions.find((s) => s.id === searchParams.session) : undefined) ??
    sessions.find((s) => s.id === "html-css-qa") ??
    sessions.find((s) => s.status === "Completed") ??
    sessions[0];
  if (!active) return <LiveSessions sessions={sessions} courses={courses} />;
  return <SessionAnalytics session={active} courses={courses} />;
}
