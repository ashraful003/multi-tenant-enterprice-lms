import { StudioSearch, type SearchHit } from "@/components/studio/screens/Extras";
import { requireStudioTrainer } from "@/lib/server/studioPage";
import { loadStudio } from "@/lib/server/studioRepository";

export const dynamic = "force-dynamic";

export default function StudioSearchPage({ searchParams }: { searchParams: { q?: string } }) {
  const trainer = requireStudioTrainer("/studio/search");
  const q = (searchParams.q ?? "").trim().slice(0, 100);
  const hits: SearchHit[] = [];
  if (q) {
    const t = q.toLowerCase();
    const has = (...s: (string | undefined)[]) => s.some((x) => x?.toLowerCase().includes(t));
    const d = loadStudio(trainer.email);
    for (const c of d.courses) {
      if (has(c.title, c.category, c.subtitle, ...c.tags)) hits.push({ kind: "Course", title: c.title, sub: `${c.category} • ${c.status} • ${c.enrolled} learners`, href: `/studio/courses/${c.id}` });
      for (const m of c.modules)
        for (const l of m.lessons) if (has(l.title, l.description)) hits.push({ kind: "Lesson", title: l.title, sub: `${c.title} › ${m.title} • ${l.type}`, href: `/studio/courses/${c.id}/modules/${m.id}/lessons/${l.id}` });
    }
    for (const a of d.assignments) if (has(a.title, a.description)) hits.push({ kind: "Assignment", title: a.title, sub: `${a.status} • ${a.totalMarks} marks`, href: `/studio/assignments/${a.id}/submissions` });
    for (const e of d.exams) if (has(e.title, e.instructions)) hits.push({ kind: "Exam", title: e.title, sub: `${e.durationMin} min • ${e.status}`, href: `/studio/assessments/exams/${e.id}` });
    for (const s of d.sessions) if (has(s.title, s.description)) hits.push({ kind: "Session", title: s.title, sub: `${s.status} • ${s.start}`, href: s.status === "Completed" ? `/studio/live-sessions/${s.id}` : `/studio/live-sessions?session=${s.id}` });
    for (const x of d.questions) if (has(x.text, x.topic, ...x.tags)) hits.push({ kind: "Question", title: x.text, sub: `${x.type} • ${x.topic} • ${x.status}`, href: `/studio/assessments/questions/${x.id}` });
    for (const l of d.learners) if (has(l.name, l.email)) hits.push({ kind: "Learner", title: l.name, sub: `${l.email} • ${l.progress}% • ${l.status}`, href: `/studio/messages?to=${encodeURIComponent(l.email)}` });
  }
  return <StudioSearch q={q} hits={hits} />;
}
