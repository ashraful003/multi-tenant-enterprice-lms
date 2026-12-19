"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import { BTN_PRIMARY, BTN_SOFT, CARD, Crumbs, PageTitle, Pill } from "@/components/learner/kit";
import { lms, LmsError, useLms } from "@/lib/lmsClient";
import { cn } from "@/lib/utils";
import { QuestionField } from "./QuestionField";
import type { AnswerValue, Attachment, Blocker, Paper, QuizOverview, QuizResult } from "./types";

const AUTOSAVE_MS = 15_000;
const clockText = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
const asResponses = (answers: Record<string, AnswerValue>) => ({
  responses: Object.entries(answers).map(([questionId, response]) => ({ questionId, response })),
});

async function uploadAttachment(path: string, file: File) {
  const form = new FormData();
  form.set("file", file);
  const res = await fetch(`/api/lms/${path}`, { method: "POST", body: form });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new LmsError(json.message || "The file could not be added.", res.status, json.error?.code);
  return json.data.attachment as Attachment;
}

/** The running attempt: answers are saved as they are written and handed in when time runs out. */
function AttemptForm({ quizId, paper, onDone }: { quizId: string; paper: Paper; onDone: (result: QuizResult) => void }) {
  const base = `learner/quizzes/${quizId}/attempts/${paper.attemptId}`;
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>(() => {
    const start: Record<string, AnswerValue> = {};
    // an ordering question left untouched means "the order shown is my answer"
    for (const q of paper.questions) if (q.items) start[q.id] = { orderedIds: q.items.map((i) => i.id) };
    for (const d of paper.drafts) if (Object.keys(d.response).length) start[d.questionId] = d.response;
    return start;
  });
  const [files, setFiles] = useState<Record<string, Attachment | null>>(() => Object.fromEntries(paper.drafts.map((d) => [d.questionId, d.attachment])));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  // the server's clock decides; this only counts down the difference it reported
  const [deadline] = useState(() => (paper.expiresAt ? Date.now() + (Date.parse(paper.expiresAt) - Date.parse(paper.serverNow)) : null));
  const [left, setLeft] = useState<number | null>(deadline ? Math.max(0, Math.round((deadline - Date.now()) / 1000)) : null);
  const latest = useRef(answers);
  latest.current = answers;
  const dirty = useRef(false);
  const handedIn = useRef(false);

  const save = useCallback(
    async (keepalive = false) => {
      if (!dirty.current || handedIn.current) return;
      dirty.current = false;
      try {
        await lms(`${base}/draft`, { method: "PUT", body: asResponses(latest.current), keepalive });
        setSavedAt(new Date());
      } catch {
        dirty.current = true; // tried again at the next tick
      }
    },
    [base],
  );

  useEffect(() => {
    const timer = setInterval(() => save(), AUTOSAVE_MS);
    const leave = () => save(true);
    window.addEventListener("pagehide", leave);
    return () => {
      clearInterval(timer);
      window.removeEventListener("pagehide", leave);
      leave();
    };
  }, [save]);

  const submit = useCallback(async () => {
    if (handedIn.current) return;
    handedIn.current = true;
    setBusy(true);
    setError(null);
    try {
      onDone(await lms<QuizResult>(`${base}/submit`, { body: asResponses(latest.current) }));
    } catch (e) {
      handedIn.current = false;
      setError((e as Error).message);
      setBusy(false);
    }
  }, [base, onDone]);

  useEffect(() => {
    if (!deadline) return;
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.round((deadline - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds === 0) {
        clearInterval(timer);
        submit();
      }
    }, 500);
    return () => clearInterval(timer);
  }, [deadline, submit]);

  const attach = async (questionId: string, file: File) => {
    setError(null);
    try {
      await save();
      const added = await uploadAttachment(`${base}/questions/${questionId}/attachment`, file);
      setFiles((all) => ({ ...all, [questionId]: added }));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <form
      className="mt-4 space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className={cn(CARD, "sticky top-[68px] z-10 flex flex-wrap items-center justify-between gap-2 p-3")}>
        <span className="text-sm text-[#5b6786]">
          Attempt {paper.attemptNumber}
          {savedAt && ` · saved ${savedAt.toLocaleTimeString()}`}
        </span>
        {left !== null && (
          <span role="timer" className={cn("flex items-center gap-1.5 font-bold", left < 60 ? "text-[#b42318]" : "text-[#0d1b52]")}>
            <Clock className="h-4 w-4" /> {clockText(left)} left
          </span>
        )}
      </div>
      {paper.questions.map((question, i) => (
        <div key={question.id} className={cn(CARD, "p-4")}>
          <QuestionField
            question={question}
            number={i + 1}
            answer={answers[question.id]}
            attachment={files[question.id]}
            onChange={(answer) => {
              dirty.current = true;
              setAnswers((all) => ({ ...all, [question.id]: answer }));
            }}
            onAttach={(file) => attach(question.id, file)}
          />
        </div>
      ))}
      {error && (
        <p role="alert" className="rounded-md bg-[#fdecec] p-3 text-[#b42318]">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className={cn(BTN_PRIMARY, "h-11")}>
        {busy ? "Handing in…" : "Hand in answers"}
      </button>
    </form>
  );
}

/** A finished attempt, with the written answers a trainer sent back open for rewriting. */
function ResultView({ quizId, result, onRevised }: { quizId: string; result: QuizResult; onRevised: () => void }) {
  const sentBack = result.results.filter((r) => r.gradingStatus === "revision_requested");
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>(() => Object.fromEntries(sentBack.map((r) => [r.id, r.response])));
  const [files, setFiles] = useState<Record<string, Attachment | null>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const base = `learner/quizzes/${quizId}/attempts/${result.attemptId}`;

  const resend = async () => {
    setBusy(true);
    setError(null);
    try {
      await lms(`${base}/revise`, { body: asResponses(answers) });
      onRevised();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };

  const waiting = result.attemptStatus === "submitted_pending_grading";
  return (
    <section className="space-y-4" aria-label="Result">
      <div role="status" className={cn("flex flex-wrap items-center gap-3 rounded-lg p-4", waiting ? "bg-[#fff7e6] text-[#8a5a00]" : result.isPassed ? "bg-[#e8f7ee] text-[#146c34]" : "bg-[#fdecec] text-[#b42318]")}>
        {waiting ? <Clock className="h-6 w-6" /> : result.isPassed ? <CheckCircle2 className="h-6 w-6" /> : <XCircle className="h-6 w-6" />}
        <div>
          <p className="font-bold">
            {sentBack.length ? "Your trainer asked for changes" : waiting ? "Handed in: waiting for your trainer" : result.isPassed ? "Passed" : "Not passed"}
            {result.percentageScore !== null && ` · ${Math.round(result.percentageScore)}%`}
          </p>
          {result.late && <p className="text-sm">The time ran out, so only the answers saved before then were counted.</p>}
          {result.segmentStatus === "completed_pending_final_review" && <p className="text-sm">You can carry on. The certificate is issued once your written answers have passed.</p>}
          {result.segmentStatus === "pending_manual_grading" && <p className="text-sm">The next part opens when your trainer has marked your answer.</p>}
          {result.rewatchRequired && <p className="text-sm">Watch the segment again before your next try.</p>}
          {result.moduleCompleted && <p className="text-sm">That completes the course.</p>}
        </div>
      </div>

      {result.results.map((item, i) => {
        const editing = item.gradingStatus === "revision_requested";
        return (
          <div key={item.id} className={cn(CARD, "space-y-3 p-4")}>
            <div className="flex flex-wrap gap-2">
              {item.gradingStatus === "pending" && <Pill tone="amber">Waiting for grading</Pill>}
              {editing && <Pill tone="amber">Changes requested</Pill>}
              {item.pointsAwarded !== null && (
                <Pill tone={item.pointsAwarded >= item.points ? "green" : "gray"}>
                  {item.pointsAwarded} of {item.points} points
                </Pill>
              )}
            </div>
            {item.feedback && <p className="rounded-md bg-[#eef3ff] p-3 text-sm text-[#1a3fb8]">Trainer: {item.feedback}</p>}
            <QuestionField
              question={item}
              number={i + 1}
              answer={editing ? answers[item.id] : item.response}
              attachment={files[item.id] ?? item.attachment}
              onChange={editing ? (answer) => setAnswers((all) => ({ ...all, [item.id]: answer })) : undefined}
              onAttach={
                editing
                  ? async (file) => {
                      try {
                        const added = await uploadAttachment(`${base}/questions/${item.id}/attachment`, file);
                        setFiles((all) => ({ ...all, [item.id]: added }));
                      } catch (e) {
                        setError((e as Error).message);
                      }
                    }
                  : undefined
              }
            />
            {item.explanation && <p className="text-sm text-[#5b6786]">{item.explanation}</p>}
          </div>
        );
      })}

      {error && (
        <p role="alert" className="rounded-md bg-[#fdecec] p-3 text-[#b42318]">
          {error}
        </p>
      )}
      {sentBack.length > 0 && (
        <button type="button" disabled={busy} className={cn(BTN_PRIMARY, "h-11")} onClick={resend}>
          {busy ? "Sending…" : "Send the changes back"}
        </button>
      )}
    </section>
  );
}

function BlockerNote({ blocker, courseId, segmentId, onReady }: { blocker: Blocker; courseId: string; segmentId: string | null; onReady: () => void }) {
  const [wait, setWait] = useState<number | null>(null);
  useEffect(() => {
    if (!blocker.until) return;
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((Date.parse(blocker.until!) - Date.now()) / 1000));
      setWait(seconds);
      if (seconds === 0) onReady();
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [blocker.until, onReady]);

  return (
    <div role="status" className="flex flex-wrap items-center gap-3 rounded-md bg-[#eef3ff] p-4 text-[#1a3fb8]">
      <span>
        {blocker.message}
        {wait ? ` (${clockText(wait)})` : ""}
      </span>
      {(blocker.reason === "MEDIA_NOT_COMPLETE" || blocker.reason === "REWATCH_REQUIRED") && (
        <Link className={cn(BTN_PRIMARY, "h-9")} href={`/learn/training/${courseId}?segment=${segmentId}`}>
          Go to the segment
        </Link>
      )}
    </div>
  );
}

function Quiz({ courseId, quizId }: { courseId: string; quizId: string }) {
  const overview = useLms<QuizOverview>(`learner/quizzes/${quizId}`);
  const [paper, setPaper] = useState<Paper | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // what handing in answered: it says more (late, what opened) than reading the attempt back does
  const [handedIn, setHandedIn] = useState<QuizResult | null>(null);
  const reload = overview.reload;

  const begin = async () => {
    setBusy(true);
    setError(null);
    try {
      setPaper(await lms<Paper>(`learner/quizzes/${quizId}/attempts`, { body: {} }));
    } catch (e) {
      setError((e as Error).message);
      await reload();
    }
    setBusy(false);
  };

  const finished = useCallback(async (result: QuizResult) => {
    setHandedIn(result);
    await reload();
    setPaper(null);
    window.scrollTo({ top: 0 });
  }, [reload]);

  if (overview.error)
    return (
      <p role="alert" className="mt-4 rounded-md bg-[#fdecec] p-4 text-[#b42318]">
        {overview.error}
      </p>
    );
  if (!overview.data) return <p className="mt-4 text-[#5b6786]">Loading the quiz…</p>;
  const { quiz, attemptsUsed, activeAttemptId, canStart, blocker, lastResult } = overview.data;

  return (
    <>
      <PageTitle title={quiz.title} subtitle={`${quiz.courseTitle} · ${quiz.isFinal ? "Final exam" : quiz.segmentTitle}`} className="mt-2" />
      {paper ? (
        <AttemptForm key={paper.attemptId} quizId={quizId} paper={paper} onDone={finished} />
      ) : (
        <div className="mt-4 space-y-4">
          <div className={cn(CARD, "flex flex-wrap items-center gap-x-6 gap-y-2 p-4 text-sm text-[#3d4b6b]")}>
            <span>{quiz.questionCount} question(s)</span>
            <span>Pass mark {quiz.passThresholdPct}%</span>
            <span>
              {attemptsUsed} of {quiz.maxAttempts} attempts used
            </span>
            {quiz.timeLimitSec && <span>{Math.round(quiz.timeLimitSec / 60)} min time limit</span>}
            {quiz.hasWritten && <span>Includes written answers marked by your trainer</span>}
            {(canStart || activeAttemptId) && (
              <button type="button" disabled={busy} className={cn(BTN_PRIMARY, "h-10")} onClick={begin}>
                {activeAttemptId ? "Resume attempt" : attemptsUsed ? "Try again" : "Start quiz"}
              </button>
            )}
            <Link href={`/learn/training/${courseId}${quiz.segmentId ? `?segment=${quiz.segmentId}` : ""}`} className={cn(BTN_SOFT, "h-10")}>
              Back to the course
            </Link>
          </div>
          {error && (
            <p role="alert" className="rounded-md bg-[#fdecec] p-3 text-[#b42318]">
              {error}
            </p>
          )}
          {blocker && <BlockerNote blocker={blocker} courseId={courseId} segmentId={quiz.segmentId} onReady={reload} />}
          {lastResult && (
            <ResultView
              key={`${lastResult.attemptId}:${lastResult.submittedAt}:${lastResult.attemptStatus}`}
              quizId={quizId}
              result={handedIn?.attemptId === lastResult.attemptId && handedIn.attemptStatus === lastResult.attemptStatus ? { ...handedIn, ...lastResult } : lastResult}
              onRevised={() => {
                setHandedIn(null);
                reload();
              }}
            />
          )}
        </div>
      )}
    </>
  );
}

export function QuizPlayer({ courseId, quizId }: { courseId: string; quizId: string }) {
  return (
    <SharedShell>
      <Crumbs items={[{ label: "My Training", href: "/learn/training" }, { label: "Course", href: `/learn/training/${courseId}` }, { label: "Quiz" }]} />
      <Quiz courseId={courseId} quizId={quizId} />
    </SharedShell>
  );
}
