"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, CircleDashed, Clock, FileText, Film, Lock } from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import { Bar, BTN_PRIMARY, BTN_SOFT, CARD, Crumbs, NAVY, PageTitle, Pill } from "@/components/learner/kit";
import { formatDate, formatDuration, lms, LmsError, useLms } from "@/lib/lmsClient";
import { cn } from "@/lib/utils";
import { sendKept } from "./reporting";
import { SlidePlayer } from "./SlidePlayer";
import { DONE, type Answer, type CourseView, type PlaySession, type SegmentView } from "./types";
import { VideoPlayer } from "./VideoPlayer";

const STATUS_TEXT: Record<string, string> = {
  media_complete: "Watched: quiz waiting",
  quiz_in_progress: "Quiz in progress",
  pending_manual_grading: "Waiting for grading",
  completed_pending_final_review: "Done: answers under review",
  failed_remediation: "Try the quiz again",
};

const statusText = (s: SegmentView) => (s.rewatchRequired ? "Watch again, then retry the quiz" : STATUS_TEXT[s.status]);

function StatusIcon({ segment }: { segment: SegmentView }) {
  if (segment.locked) return <Lock className="h-4 w-4 text-[#9aa3bd]" aria-label="Locked" />;
  if (DONE.includes(segment.status)) return <CheckCircle2 className="h-4 w-4 text-[#16a34a]" aria-label="Completed" />;
  if (segment.status === "pending_manual_grading") return <Clock className="h-4 w-4 text-[#b45309]" aria-label="Waiting for grading" />;
  if (segment.status === "available") return <Circle className="h-4 w-4 text-[#1a5cff]" aria-label="Not started" />;
  return <CircleDashed className="h-4 w-4 text-[#1a5cff]" aria-label="In progress" />;
}

const opening = new Map<string, Promise<PlaySession>>();

/**
 * One request per segment at a time: a second mint would replace the first player's session (React
 * mounts effects twice in development, and a double click could do the same).
 */
function mintSession(segmentId: string) {
  let pending = opening.get(segmentId);
  if (!pending) {
    pending = sendKept(segmentId)
      .then(() => lms<PlaySession>(`learner/segments/${segmentId}/session`, { body: {} }))
      .finally(() => opening.delete(segmentId));
    opening.set(segmentId, pending);
  }
  return pending;
}

/** Opens a play session for one segment and shows the matching player. */
function SegmentStage({ segmentId, onAnswer, after }: { segmentId: string; onAnswer: (answer: Answer) => void; after: (session: PlaySession, status: string) => React.ReactNode }) {
  const [session, setSession] = useState<PlaySession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [elsewhere, setElsewhere] = useState(false);
  const [status, setStatus] = useState("");

  const open = useCallback(async () => {
    setError(null);
    setElsewhere(false);
    setSession(null);
    try {
      const opened = await mintSession(segmentId);
      setSession(opened);
      setStatus(opened.progress.status);
    } catch (e) {
      setError((e as LmsError).message);
    }
  }, [segmentId]);
  useEffect(() => {
    open();
  }, [open]);

  if (error) return <p role="alert" className="rounded-md bg-[#fdecec] p-4 text-[#b42318]">{error}</p>;
  if (!session) return <p className="text-[#5b6786]">Opening the player…</p>;
  if (elsewhere) {
    return (
      <div role="alert" className="rounded-lg border border-[#f4d9a6] bg-[#fff7e6] p-5 text-[#8a5a00]">
        <p className="font-semibold">Your training is playing in another tab or device.</p>
        <p className="text-sm">Only one player counts at a time.</p>
        <button type="button" className={cn(BTN_PRIMARY, "mt-3 h-10")} onClick={open}>
          Play here
        </button>
      </div>
    );
  }

  const Player = session.media.kind === "video" ? VideoPlayer : SlidePlayer;
  return (
    <div className="space-y-3">
      <h2 className={cn("text-xl font-bold", NAVY)}>{session.segment.title}</h2>
      {session.segment.learningObjective && <p className="text-sm text-[#5b6786]">{session.segment.learningObjective}</p>}
      <Player
        key={session.playSessionId}
        session={session}
        onElsewhere={() => setElsewhere(true)}
        onAnswer={(answer) => {
          setStatus(answer.status);
          onAnswer(answer);
        }}
      />
      {after(session, status)}
    </div>
  );
}

function Course({ courseId, initialSegment }: { courseId: string; initialSegment?: string }) {
  const view = useLms<CourseView>(`learner/courses/${courseId}`);
  const router = useRouter();
  const [chosen, setChosen] = useState<string | null>(initialSegment ?? null);
  const [seen, setSeen] = useState("");

  if (view.error) return <p role="alert" className="mt-4 rounded-md bg-[#fdecec] p-4 text-[#b42318]">{view.error}</p>;
  if (!view.data) return <p className="mt-4 text-[#5b6786]">Loading the course…</p>;
  const { course, enrollment, modules } = view.data;
  const segments = modules.flatMap((m) => m.segments);
  const selected = segments.find((s) => s.id === chosen && !s.locked)?.id ?? view.data.resumeSegmentId;
  // the first choice sticks, so finishing a segment never swaps the player under the learner
  if (selected && chosen === null) setChosen(selected);

  const select = (id: string) => {
    setChosen(id);
    router.replace(`/learn/training/${courseId}?segment=${id}`, { scroll: false });
  };

  const onAnswer = (answer: Answer) => {
    const key = `${answer.segmentId}:${answer.status}`;
    if (key !== seen) {
      setSeen(key);
      view.reload();
    }
  };

  const next = segments[segments.findIndex((s) => s.id === selected) + 1];

  return (
    <>
      <PageTitle title={course.title} className="mt-2" />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {enrollment.isMandatory ? <Pill tone="blue">Mandatory</Pill> : <Pill tone="gray">Optional</Pill>}
        {enrollment.isRecertification && <Pill tone="amber">Recertification</Pill>}
        {enrollment.status === "completed" && <Pill tone="green">Completed</Pill>}
        {enrollment.status === "pending_grading" && <Pill tone="amber">Awaiting grading</Pill>}
        <Bar value={enrollment.progressPct} className="w-48" />
        <span className="text-sm font-semibold text-[#3d4b6b]">{Math.round(enrollment.progressPct)}%</span>
        {enrollment.dueAt && enrollment.status !== "completed" && <span className="text-sm text-[#5b6786]">Due {formatDate(enrollment.dueAt)}</span>}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_320px]">
        <section className={cn(CARD, "min-w-0 p-4")}>
          {selected ? (
            <SegmentStage
              key={selected}
              segmentId={selected}
              onAnswer={onAnswer}
              after={(session, status) => {
                const quiz = () => router.push(`/learn/training/${courseId}/quiz/${session.segment.quizId}`);
                if (DONE.includes(status)) {
                  return (
                    <div className="flex flex-wrap items-center gap-3 rounded-md bg-[#e8f7ee] p-3 text-[#146c34]" role="status">
                      <CheckCircle2 className="h-5 w-5" /> <b>Segment complete.</b>
                      {session.segment.quizId && (
                        <button type="button" className={cn(BTN_SOFT, "h-9")} onClick={quiz}>
                          Quiz result
                        </button>
                      )}
                      {next && !next.locked && (
                        <button type="button" className={cn(BTN_PRIMARY, "h-9")} onClick={() => select(next.id)}>
                          Next: {next.title}
                        </button>
                      )}
                    </div>
                  );
                }
                if (status === "failed_remediation" && segments.find((s) => s.id === session.segment.id)?.rewatchRequired) {
                  return (
                    <p className="rounded-md bg-[#fff7e6] p-3 text-[#8a5a00]" role="status">
                      <b>Watch this segment again</b> to open the quiz for another try.
                    </p>
                  );
                }
                if (session.segment.quizId && !["available", "in_progress"].includes(status)) {
                  return (
                    <div className="flex flex-wrap items-center gap-3 rounded-md bg-[#eef3ff] p-3 text-[#1a3fb8]" role="status">
                      <b>{STATUS_TEXT[status] ?? "Checkpoint quiz"}</b>
                      <button type="button" className={cn(BTN_PRIMARY, "h-9")} onClick={quiz}>
                        Open the quiz
                      </button>
                    </div>
                  );
                }
                return null;
              }}
            />
          ) : (
            <p className="text-[#5b6786]">This course has no video or narrated segments. Its lessons are in the course catalogue.</p>
          )}
        </section>

        <aside className="space-y-4">
          {modules.map((module, i) => (
            <section key={module.id} className={cn(CARD, "p-3")}>
              <h3 className={cn("font-bold", NAVY)}>
                Module {i + 1}: {module.title}
              </h3>
              <ol className="mt-2 space-y-1">
                {module.segments.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      disabled={s.locked}
                      aria-current={s.id === selected}
                      onClick={() => select(s.id)}
                      className={cn("flex w-full items-start gap-2 rounded-md p-2 text-left text-sm", s.id === selected ? "bg-[#eef3ff]" : "hover:bg-[#f6f8fd]", s.locked && "cursor-not-allowed opacity-60")}
                    >
                      <span className="mt-0.5">
                        <StatusIcon segment={s} />
                      </span>
                      <span className="flex-1">
                        <span className="block font-medium text-[#0d1b52]">{s.title}</span>
                        <span className="flex items-center gap-1.5 text-xs text-[#5b6786]">
                          {s.type === "video_slice" ? <Film className="h-3 w-3" /> : <FileText className="h-3 w-3" />}
                          {formatDuration(s.durationSec)}
                          {s.quiz && " · quiz"}
                          {!s.locked && s.coveragePct > 0 && !DONE.includes(s.status) && ` · ${Math.round(s.coveragePct)}%`}
                          {statusText(s) && ` · ${statusText(s)}`}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
              {module.lessonCount > 0 && <p className="mt-2 text-xs text-[#5b6786]">{module.lessonCount} lesson(s) in the course catalogue</p>}
              {module.finalQuiz && (
                <button type="button" disabled={!module.finalQuiz.unlocked} className={cn(BTN_SOFT, "mt-2 h-9 w-full text-sm disabled:opacity-60")} onClick={() => router.push(`/learn/training/${courseId}/quiz/${module.finalQuiz!.id}`)}>
                  {module.finalQuiz.unlocked ? null : <Lock className="h-4 w-4" />} Final exam: {module.finalQuiz.title}
                </button>
              )}
            </section>
          ))}
        </aside>
      </div>
    </>
  );
}

export function CoursePlayer({ courseId, initialSegment }: { courseId: string; initialSegment?: string }) {
  return (
    <SharedShell>
      <Crumbs items={[{ label: "My Training", href: "/learn/training" }, { label: "Course" }]} />
      <Course courseId={courseId} initialSegment={initialSegment} />
    </SharedShell>
  );
}
