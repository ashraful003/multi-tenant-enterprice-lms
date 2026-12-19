"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronRight, Clock, FileText, Flag, Loader2, Lock, Star, XCircle } from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import { BarsSolid, BulbSolid } from "@/components/layout/learner/LearnerIcons";
import { quiz, type Course } from "@/lib/data/learnCourse";
import type { QuizAttemptState, QuizResult } from "@/lib/quizAttempt";
import { cn } from "@/lib/utils";

const LETTERS = ["A", "B", "C", "D"];
const NAVY = "text-[#0d1b52]";
const CARD = "rounded-lg border border-[#e3e9f5] bg-white shadow-[0_1px_3px_rgba(13,27,82,0.05)]";

export function QuizRunner({ course, initial }: { course: Course; initial: QuizAttemptState }) {
  const total = quiz.questions.length;
  const limit = quiz.timeLimitMinutes * 60;
  const apiUrl = `/api/courses/${course.id}/quizzes/${quiz.id}/attempt`;
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(initial.answers);
  const [flagged, setFlagged] = useState<Set<number>>(() => new Set(initial.flagged));
  const [result, setResult] = useState<QuizResult | null>(initial.result);
  const [remaining, setRemaining] = useState(initial.remainingSeconds);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const submitted = result !== null;
  const timeUp = !submitted && remaining === 0;

  const latest = useRef({ answers, flagged });
  latest.current = { answers, flagged };
  const inFlight = useRef(false);

  const submit = useCallback(
    async (reason: "manual" | "timeout") => {
      if (inFlight.current) return;
      inFlight.current = true;
      setSubmitting(true);
      setError(null);
      try {
        const res = await fetch(apiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers: latest.current.answers, flagged: [...latest.current.flagged], reason }),
        });
        const json = (await res.json().catch(() => null)) as (QuizAttemptState & { error?: string }) | null;
        if (json?.result) {
          setResult(json.result);
          setAnswers(json.answers);
          setFlagged(new Set(json.flagged));
          setRemaining(0);
          setConfirming(false);
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else {
          setError(json?.error ?? "Couldn't submit your quiz. Please try again.");
        }
      } catch {
        setError("Couldn't reach the server. Check your connection and try again.");
      } finally {
        inFlight.current = false;
        setSubmitting(false);
      }
    },
    [apiUrl],
  );

  useEffect(() => {
    if (submitted) return;
    const deadline = Date.now() + initial.remainingSeconds * 1000;
    let fired = false;
    const tick = () => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0 && !fired) {
        fired = true;
        void submit("timeout");
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [submitted, submit, initial.remainingSeconds]);

  function persist(nextAnswers: (number | null)[], nextFlagged: Set<number>) {
    fetch(apiUrl, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers: nextAnswers, flagged: [...nextFlagged] }),
    })
      .then((res) => setSaveFailed(!res.ok))
      .catch(() => setSaveFailed(true));
  }

  function choose(option: number) {
    if (submitted || timeUp) return;
    const next = answers.map((a, idx) => (idx === current ? option : a));
    setAnswers(next);
    persist(next, flagged);
  }

  function goTo(index: number) {
    setCurrent(index);
    setConfirming(false);
  }

  function toggleFlag() {
    if (submitted || timeUp) return;
    const next = new Set(flagged);
    if (next.has(current)) next.delete(current);
    else next.add(current);
    setFlagged(next);
    persist(answers, next);
  }

  const answeredCount = answers.filter((a) => a !== null).length;
  const question = quiz.questions[current];
  const isFlagged = flagged.has(current);
  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");
  const lowTime = remaining < 60 && !submitted;
  const courseHref = `/learn/courses/${course.id}/lectures/lecture-01`;

  return (
    <SharedShell>
      <div>
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm font-medium text-[#1f3a9f]">
          {[
            { label: "My Courses", href: "/learn/courses" },
            { label: course.title, href: courseHref },
          ].map((crumb) => (
            <span key={crumb.label} className="flex items-center gap-2.5">
              <Link href={crumb.href} className="hover:underline">
                {crumb.label}
              </Link>
              <ChevronRight className="h-4 w-4" />
            </span>
          ))}
          <span aria-current="page" className={NAVY}>
            Quiz 01
          </span>
        </nav>
        <h1 className={cn("mt-4 text-[36px] font-extrabold leading-tight tracking-tight", NAVY)}>{quiz.title.replace(": ", ":  ")}</h1>
        <p className="mt-1 text-lg text-[#4b5a7a]">{quiz.summary}</p>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_356px]">
        <div className="flex min-w-0 flex-col gap-5">
          {result ? (
            <section className={cn(CARD, "p-5 sm:p-7")}>
              <div className="flex flex-col items-center text-center">
                {result.passed ? <CheckCircle2 className="h-14 w-14 text-emerald-500" /> : <XCircle className="h-14 w-14 text-rose-500" />}
                <h2 className={cn("mt-3 text-2xl font-bold", NAVY)}>{result.passed ? "You passed!" : "Not quite there yet"}</h2>
                {result.timedOut && <p className="mt-1 text-sm font-medium text-rose-600">Time&apos;s up — your quiz was submitted automatically.</p>}
                <p className="mt-1 text-[#4b5a7a]">
                  You scored <strong className={NAVY}>{result.score}/{result.total}</strong> ({result.percent}%). Passing score is {quiz.passingScore}%.
                </p>
                <p className="mt-1 text-sm text-[#4b5a7a]">
                  Submitted {formatWhen(result.submittedAt)} <span className="mx-1 text-[#9aa6bd]">|</span> Time taken {formatDuration(result.timeTakenSeconds)}
                </p>
                <p className="mt-4 flex items-center gap-2 rounded-md bg-[#f3f6fb] px-4 py-2.5 text-sm text-[#3d4b6b]">
                  <Lock className="h-4 w-4 flex-none text-[#5b6479]" />
                  Your result has been saved. This quiz allows one attempt, so it can&apos;t be retaken.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <Link href={courseHref} className="flex h-11 items-center rounded-md bg-[#1a5cff] px-5 text-[15px] font-medium text-white hover:bg-[#1450e6]">
                    Back to Course
                  </Link>
                </div>
              </div>
              <h3 className={cn("mt-8 text-lg font-bold", NAVY)}>Review answers</h3>
              <ol className="mt-3 space-y-3">
                {quiz.questions.map((q, i) => {
                  const correct = answers[i] === q.answer;
                  return (
                    <li key={q.prompt} className="rounded-lg border border-[#e3e9f5] p-3 text-[15px]">
                      <p className={cn("flex gap-2 font-semibold", NAVY)}>
                        {correct ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-emerald-500" />
                        ) : (
                          <XCircle className="mt-0.5 h-4 w-4 flex-none text-rose-500" />
                        )}
                        {i + 1}. {q.prompt}
                      </p>
                      <p className="ml-6 mt-1 text-sm text-[#4b5a7a]">
                        Your answer: {answers[i] === null ? "Not answered" : q.options[answers[i] as number]}
                        {!correct && <span className="block text-emerald-700">Correct answer: {q.options[q.answer]}</span>}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </section>
          ) : (
            <section className={cn(CARD, "p-5 sm:p-7")}>
              <div className="flex items-center justify-between text-base">
                <span className="text-[#3d4b6b]">
                  <strong className={cn("font-semibold", NAVY)}>Question {current + 1}</strong> of {total}
                </span>
                <span className="text-[#4b5a7a]">1 point</span>
              </div>
              <h2 className={cn("mt-5 text-[23px] font-bold leading-snug tracking-tight", NAVY)}>{question.prompt}</h2>

              <div className="mt-4 space-y-3.5" role="radiogroup" aria-label={question.prompt}>
                {question.options.map((option, i) => {
                  const selected = answers[current] === i;
                  return (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={timeUp || submitting}
                      onClick={() => choose(i)}
                      className={cn(
                        "flex w-full items-start gap-5 rounded-md border px-3.5 py-3 text-left transition-colors disabled:cursor-not-allowed",
                        selected ? "border-[#1a5cff] bg-[#eef3ff] ring-1 ring-[#1a5cff]" : "border-[#e3e9f5] bg-white hover:border-[#bcd0f7] hover:bg-[#f7faff]",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex h-[30px] w-[30px] flex-none items-center justify-center rounded-full border-2",
                          selected ? "border-[#1a5cff] bg-white shadow-[0_0_0_3px_rgba(26,92,255,0.15)]" : "border-[#b9c2d3] bg-white",
                        )}
                      >
                        {selected && <span className="h-[16px] w-[16px] rounded-full bg-[#1a5cff]" />}
                      </span>
                      <span className={cn("flex gap-3 pt-0.5 text-[19px] leading-snug", selected ? NAVY : "text-[#2a3a66]")}>
                        <strong className={cn("font-bold", NAVY)}>{LETTERS[i]}.</strong>
                        <span>{option}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-11 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => goTo(Math.max(0, current - 1))}
                  className={cn(
                    "flex h-[52px] items-center gap-2.5 rounded-md border border-[#cfd8e8] px-6 text-lg font-medium text-[#3d4b6b] hover:bg-[#f3f6fb]",
                    current === 0 && "invisible",
                  )}
                >
                  <ArrowLeft className="h-5 w-5" />
                  Previous
                </button>
                {current < total - 1 ? (
                  <button
                    type="button"
                    onClick={() => goTo(current + 1)}
                    className="flex h-[52px] items-center gap-4 rounded-md bg-[#1a5cff] px-8 text-lg font-medium text-white hover:bg-[#1450e6]"
                  >
                    Next Question
                    <ArrowRight className="h-5 w-5" strokeWidth={2.2} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirming(true)}
                    disabled={submitting || timeUp}
                    className="flex h-[52px] items-center gap-4 rounded-md bg-[#1a5cff] px-8 text-lg font-medium text-white hover:bg-[#1450e6] disabled:opacity-70"
                  >
                    Submit Quiz
                    {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckCircle2 className="h-5 w-5" strokeWidth={2.2} />}
                  </button>
                )}
              </div>

              {timeUp && !error && (
                <p role="status" className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-4 text-[15px] font-medium text-rose-700">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Time&apos;s up — submitting your answers…
                </p>
              )}

              {error && (
                <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 p-4 text-[15px] text-rose-700">
                  <span>{error}</span>
                  <button
                    type="button"
                    onClick={() => void submit(timeUp ? "timeout" : "manual")}
                    disabled={submitting}
                    className="h-10 rounded-md bg-rose-600 px-4 font-medium text-white hover:bg-rose-700 disabled:opacity-70"
                  >
                    Try again
                  </button>
                </div>
              )}

              {saveFailed && !error && (
                <p className="mt-3 text-sm text-amber-700">Your last answer couldn&apos;t be saved yet — it will still be sent when you submit.</p>
              )}

              {confirming && !timeUp && (
                <div role="alertdialog" aria-label="Submit quiz" className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-[15px]">
                  <p className="font-medium text-amber-800">
                    Submit now? You&apos;ve answered {answeredCount} of {total} questions
                    {flagged.size > 0 && ` and flagged ${flagged.size} for review`}.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => void submit("manual")}
                      disabled={submitting}
                      className="flex h-10 items-center gap-2 rounded-md bg-[#1a5cff] px-4 font-medium text-white hover:bg-[#1450e6] disabled:opacity-70"
                    >
                      {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                      Yes, submit
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirming(false)}
                      className="h-10 rounded-md border border-[#cfd8e8] bg-white px-4 font-medium text-[#3d4b6b] hover:bg-[#f3f6fb]"
                    >
                      Keep reviewing
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          <section className={cn(CARD, "p-5 sm:px-6")}>
            <h3 className={cn("flex items-center gap-3 text-xl font-bold", NAVY)}>
              <InfoCircleSolid className="h-8 w-8 text-[#1a5cff]" />
              Quiz Information
            </h3>
            <dl className="mt-4 grid grid-cols-2 gap-y-4 sm:grid-cols-4 sm:divide-x sm:divide-[#e3e9f5]">
              <InfoFact icon={<FileText className="h-7 w-7" strokeWidth={1.8} />} label="Total Questions" value={String(total)} />
              <InfoFact icon={<Star className="h-7 w-7" strokeWidth={1.8} />} label="Total Marks" value={String(total)} />
              <InfoFact icon={<Clock className="h-7 w-7" strokeWidth={1.8} />} label="Time Limit" value={`${quiz.timeLimitMinutes} minutes`} />
              <InfoFact icon={<BarsSolid className="h-7 w-7" />} label="Passing Score" value={`${quiz.passingScore}%`} />
            </dl>
          </section>

          <div className="flex gap-4 rounded-lg border border-[#d6e2fb] bg-[#eef3fd] px-5 py-4">
            <BulbSolid className="mt-0.5 h-9 w-9 flex-none text-[#1a5cff]" cutout="#eef3fd" />
            <div className="text-sm">
              <p className={cn("font-bold", NAVY)}>Tip:</p>
              <p className="mt-0.5 text-[#3d4b6b]">
                Read each question carefully before selecting your answer. You can flag a question and come back to it later.
              </p>
            </div>
          </div>
        </div>

        <aside className="flex flex-col gap-5">
          <section className={cn(CARD, "p-6")}>
            <h3 className={cn("flex items-center gap-4 text-xl font-bold", NAVY)}>
              <Clock className="h-8 w-8 text-[#1a5cff]" strokeWidth={2.2} />
              Time Remaining
            </h3>
            <p
              className={cn("mt-3 text-[36px] font-bold tabular-nums leading-none", lowTime ? "text-rose-600" : NAVY)}
              aria-live="polite"
              aria-label={`${mm} minutes ${ss} seconds remaining`}
            >
              {mm}:{ss}
            </p>
            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-[#e9eef7]">
              <div
                className={cn("h-full rounded-full transition-[width] duration-1000 ease-linear", lowTime ? "bg-rose-500" : "bg-[#1a5cff]")}
                style={{ width: `${(remaining / limit) * 100}%` }}
              />
            </div>
            {result && (
              <p className="mt-3 text-sm text-[#4b5a7a]">
                {result.timedOut ? "Time ran out" : "Quiz submitted"} — timer stopped. Time taken {formatDuration(result.timeTakenSeconds)}.
              </p>
            )}
          </section>

          <section className={cn(CARD, "p-6")}>
            <h3 className={cn("text-xl font-bold", NAVY)}>Quiz Navigation</h3>
            <div className="mt-5 grid grid-cols-5 gap-3">
              {quiz.questions.map((_, i) => {
                const isCurrent = i === current && !submitted;
                const answered = answers[i] !== null;
                const correct = answers[i] === quiz.questions[i].answer;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => !submitted && goTo(i)}
                    disabled={submitted}
                    aria-current={isCurrent ? "step" : undefined}
                    aria-label={`Question ${i + 1}${answered ? ", answered" : ", not answered"}${flagged.has(i) ? ", flagged for review" : ""}`}
                    className={cn(
                      "relative flex aspect-[51/48] items-center justify-center rounded-md border text-lg font-medium disabled:cursor-default",
                      submitted
                        ? correct
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-rose-200 bg-rose-50 text-rose-700"
                        : isCurrent
                          ? "border-[#1a5cff] bg-[#1a5cff] text-white"
                          : answered
                            ? "border-emerald-500 bg-emerald-500 text-white"
                            : cn("border-[#d6deeb] bg-white hover:border-[#1a5cff] hover:bg-[#f7faff]", NAVY),
                    )}
                  >
                    {i + 1}
                    {flagged.has(i) && <Flag className="absolute -right-1.5 -top-1.5 h-4 w-4 fill-amber-400 text-amber-500" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
            <ul className="mt-6 space-y-2 text-[15px] text-[#3d4b6b]">
              <li className="flex items-center gap-3.5">
                <span className="h-[18px] w-[18px] rounded-full bg-[#1a5cff]" /> Current Question
              </li>
              <li className="flex items-center gap-3.5">
                <span className="h-[18px] w-[18px] rounded-full border-2 border-[#5b6479]" /> Not Answered
              </li>
              <li className="flex items-center gap-3.5">
                <span className="h-[18px] w-[18px] rounded-full bg-emerald-500" /> Answered
              </li>
            </ul>
            <button
              type="button"
              onClick={toggleFlag}
              disabled={submitted || timeUp}
              aria-pressed={isFlagged}
              className={cn(
                "mt-6 flex h-[52px] w-full items-center justify-center gap-3 rounded-md border text-lg font-medium disabled:opacity-50",
                isFlagged ? "border-amber-400 bg-amber-50 text-amber-700 hover:bg-amber-100" : "border-[#1a5cff] text-[#1a3fb8] hover:bg-[#eef3ff]",
              )}
            >
              <Flag className={cn("h-6 w-6", isFlagged && "fill-amber-400 text-amber-500")} strokeWidth={2} />
              {isFlagged ? "Unflag Question" : "Flag for Review"}
            </button>
            {flagged.size > 0 && !submitted && (
              <p className="mt-2.5 text-center text-sm text-[#4b5a7a]">
                {flagged.size} question{flagged.size > 1 ? "s" : ""} flagged for review
              </p>
            )}
          </section>
        </aside>
      </div>
    </SharedShell>
  );
}

function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m} min ${s} sec` : `${s} sec`;
}

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

function InfoFact({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex gap-3.5 sm:px-5 sm:first:pl-1">
      <span className="flex-none text-[#3d4b6b]">{icon}</span>
      <div>
        <dt className="whitespace-nowrap text-[15px] text-[#4b5a7a]">{label}</dt>
        <dd className={cn("mt-1 text-[17px] font-bold", NAVY)}>{value}</dd>
      </div>
    </div>
  );
}

function InfoCircleSolid({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="currentColor" />
      <circle cx="12" cy="7.2" r="1.5" fill="#fff" />
      <rect x="10.7" y="10" width="2.6" height="8" rx="1.1" fill="#fff" />
    </svg>
  );
}
