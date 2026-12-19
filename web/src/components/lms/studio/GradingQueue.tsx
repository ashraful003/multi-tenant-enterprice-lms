"use client";

import { useState } from "react";
import { Paperclip } from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import { BTN_OUTLINE, BTN_PRIMARY, CARD, Crumbs, PageTitle, Pill, ToastProvider, useToast } from "@/components/learner/kit";
import type { Criterion } from "@/components/lms/quiz/types";
import { lms, useLms } from "@/lib/lmsClient";
import { cn } from "@/lib/utils";

interface Item {
  responseId: string;
  learner: { fullName: string; email: string };
  course: { id: string; title: string };
  segmentTitle: string | null;
  quizTitle: string;
  passThresholdPct: number;
  prompt: string;
  rubric: Criterion[];
  points: number;
  answer: string;
  attachmentUrl: string | null;
  previousFeedback: string | null;
  submittedAt: string;
  ageHours: number;
  overdue: boolean;
  otherPoints: number;
  totalPoints: number;
  othersWaiting: number;
}

const age = (hours: number) => (hours < 1 ? "just now" : hours < 48 ? `${hours} h ago` : `${Math.floor(hours / 24)} days ago`);

/** The answer on the left, the rubric on the right. */
function Marking({ item, onDone }: { item: Item; onDone: () => void }) {
  const toast = useToast();
  const [scores, setScores] = useState<number[]>(() => item.rubric.map(() => 0));
  const [touched, setTouched] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);

  const total = scores.reduce((sum, s) => sum + s, 0);
  const attemptPct = item.totalPoints ? Math.round(((item.otherPoints + total) / item.totalPoints) * 100) : 0;
  const passes = attemptPct >= item.passThresholdPct;

  const send = async (decision: "graded" | "revision_requested") => {
    setBusy(true);
    try {
      const result = await lms<{ isPassed: boolean | null }>(`trainer/grading-queue/${item.responseId}/grade`, {
        body: { decision, feedback, rubricScores: item.rubric.map((c, i) => ({ criterion: c.criterion, pointsAwarded: scores[i], maxPoints: c.maxPoints })) },
      });
      toast(decision === "revision_requested" ? "Sent back for changes." : result.isPassed === null ? "Marked. More answers of this attempt are waiting." : result.isPassed ? "Marked: passed." : "Marked: not passed.");
      onDone();
    } catch (e) {
      toast((e as Error).message, "error");
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <section className={cn(CARD, "space-y-3 p-4")} aria-label="Answer">
        <p className="font-semibold text-[#0d1b52]">{item.prompt}</p>
        <p className="max-h-[50vh] overflow-auto whitespace-pre-wrap rounded-md bg-[#f6f8fd] p-3 text-[#0d1b52]">{item.answer || "No text was written."}</p>
        {item.attachmentUrl && (
          <a className="inline-flex items-center gap-1.5 text-[#1a5cff] underline" href={item.attachmentUrl} target="_blank" rel="noreferrer">
            <Paperclip className="h-4 w-4" /> Open the attached file
          </a>
        )}
        {item.previousFeedback && <p className="text-sm text-[#5b6786]">Your earlier feedback: {item.previousFeedback}</p>}
      </section>

      <section className={cn(CARD, "space-y-4 p-4")} aria-label="Rubric">
        {item.rubric.map((c, i) => (
          <label key={c.criterion} className="block">
            <span className="flex justify-between gap-3 text-sm font-semibold text-[#0d1b52]">
              {c.criterion}
              <output>
                {scores[i]} / {c.maxPoints}
              </output>
            </span>
            {c.description && <span className="block text-xs text-[#5b6786]">{c.description}</span>}
            <input
              type="range"
              className="w-full"
              aria-label={c.criterion}
              min={0}
              max={c.maxPoints}
              step={0.5}
              value={scores[i]}
              onChange={(e) => {
                setTouched(true);
                setScores((all) => all.map((s, x) => (x === i ? Number(e.target.value) : s)));
              }}
            />
          </label>
        ))}
        <p className="text-sm font-semibold text-[#3d4b6b]">
          This answer: {total} of {item.points}
          {item.othersWaiting ? ` · ${item.othersWaiting} more answer(s) in this attempt to mark` : ` · attempt ${attemptPct}% (pass mark ${item.passThresholdPct}%)`}
        </p>
        <textarea aria-label="Feedback" rows={4} className="w-full rounded-md border border-[#cfd9ee] p-2.5 text-[#0d1b52]" placeholder="Feedback for the learner" value={feedback} maxLength={5000} onChange={(e) => setFeedback(e.target.value)} />
        <div className="flex flex-wrap gap-2">
          <button type="button" className={cn(BTN_PRIMARY, "h-10")} disabled={busy || !touched} onClick={() => send("graded")}>
            {item.othersWaiting ? "Save score" : passes ? "Pass" : "Mark as not passed"}
          </button>
          <button type="button" className={cn(BTN_OUTLINE, "h-10")} disabled={busy || !feedback.trim()} onClick={() => send("revision_requested")}>
            Request revision
          </button>
        </div>
        <p className="text-xs text-[#5b6786]">Set the scores to mark it. To ask for changes, say what should change in the feedback.</p>
      </section>
    </div>
  );
}

function Queue() {
  const queue = useLms<Item[]>("trainer/grading-queue");
  const [chosen, setChosen] = useState<string | null>(null);
  if (queue.error)
    return (
      <p role="alert" className="mt-4 rounded-md bg-[#fdecec] p-4 text-[#b42318]">
        {queue.error}
      </p>
    );
  if (!queue.data) return <p className="mt-4 text-[#5b6786]">Loading…</p>;
  if (!queue.data.length) return <p className="mt-4 text-[#5b6786]">No written answers are waiting.</p>;
  const current = queue.data.find((i) => i.responseId === chosen) ?? queue.data[0];

  return (
    <div className="mt-5 grid gap-4 lg:grid-cols-[300px_1fr]">
      <ul className="space-y-2" aria-label="Waiting answers">
        {queue.data.map((item) => (
          <li key={item.responseId}>
            <button type="button" aria-current={item === current} onClick={() => setChosen(item.responseId)} className={cn(CARD, "w-full p-3 text-left", item === current && "ring-2 ring-[#1a5cff]")}>
              <span className="flex items-center justify-between gap-2">
                <b className="text-[#0d1b52]">{item.learner.fullName}</b>
                {item.overdue ? <Pill tone="red">Overdue</Pill> : <span className="text-xs text-[#5b6786]">{age(item.ageHours)}</span>}
              </span>
              <span className="block text-sm text-[#3d4b6b]">{item.quizTitle}</span>
              <span className="block text-xs text-[#5b6786]">
                {item.course.title}
                {item.overdue && ` · ${age(item.ageHours)}`}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <Marking
        key={`${current.responseId}:${current.submittedAt}`}
        item={current}
        onDone={() => {
          setChosen(null);
          queue.reload();
        }}
      />
    </div>
  );
}

export function GradingQueue() {
  return (
    <SharedShell>
      <ToastProvider>
        <Crumbs items={[{ label: "Trainer Studio", href: "/studio" }, { label: "Grading Queue" }]} />
        <PageTitle title="Grading Queue" subtitle="Written answers, oldest first. Anything waiting over 48 hours is overdue." className="mt-2" />
        <Queue />
      </ToastProvider>
    </SharedShell>
  );
}
