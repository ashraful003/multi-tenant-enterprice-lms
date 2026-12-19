"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Flag,
  GraduationCap,
  Info,
  List,
  Loader2,
  LogOut,
  MessageSquareText,
  MinusCircle,
  Pause,
  Play,
  RefreshCw,
  Send,
  XCircle,
} from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import { useSession } from "@/components/providers/SessionProvider";
import { getCourse, getModule, learnerHref, type Course, type Module, type Quiz } from "@/lib/learner/catalog";
import { firstName, formatClock, formatDateTime, formatDuration, latestAttempt, nextStep, quizAttempts, type LearnerSnapshot, type QuizAttemptSummary } from "@/lib/learner/progress";
import { cn } from "@/lib/utils";
import { Trophy } from "../art";
import { BTN_PRIMARY, BTN_SOFT, CARD, Crumbs, Modal, NAVY, NeedHelp, QuickAction, ResourceRow, Ring, postJson, useToast } from "../kit";
import { Thread } from "../thread";
import { accountSessionStorage } from "@/lib/clientStorage";

const LETTERS = ["A", "B", "C", "D", "E"];

interface SubmitResult {
  attemptId: number;
  correct: number;
  total: number;
  percent: number;
  passed: boolean;
  timeTakenSeconds: number;
  moduleComplete: boolean;
  next: { kind: string; label: string; href: string };
}

/** One quiz attempt in the browser: answers, flags, timer (pausable) — kept in sessionStorage so a reload doesn't lose work. */
function useQuizRun(course: Course, quiz: Quiz, enabled: boolean, onSubmitted: (r: SubmitResult, answers: (number | null)[]) => void) {
  const storageKey = `proshikhon-quiz:${course.id}:${quiz.id}`;
  const limit = quiz.timeLimitMinutes * 60;
  const toast = useToast();
  const [answers, setAnswers] = useState<(number | null)[]>(() => quiz.questions.map(() => null));
  const [flagged, setFlagged] = useState<number[]>([]);
  const [current, setCurrent] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const loaded = useRef(false);
  const submittedRef = useRef(false);

  useEffect(() => {
    if (!enabled || loaded.current) return;
    loaded.current = true;
    try {
      const saved = JSON.parse(accountSessionStorage.get(storageKey) ?? "null");
      if (saved && Array.isArray(saved.answers) && saved.answers.length === quiz.questions.length) {
        setAnswers(saved.answers);
        setFlagged(saved.flagged ?? []);
        setCurrent(saved.current ?? 0);
        setElapsed(Math.min(limit, saved.elapsed ?? 0));
      }
    } catch {
      /* ignore */
    }
  }, [enabled, storageKey, quiz.questions.length, limit]);

  useEffect(() => {
    if (!enabled || !loaded.current || submittedRef.current) return;
    try {
      accountSessionStorage.set(storageKey, JSON.stringify({ answers, flagged, current, elapsed }));
    } catch {
      /* ignore */
    }
  }, [enabled, storageKey, answers, flagged, current, elapsed]);

  const submit = useCallback(
    async (auto = false) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);
      try {
        const res = await postJson<SubmitResult>("/api/learner/quizzes", { courseId: course.id, quizId: quiz.id, answers, flagged, timeTakenSeconds: Math.max(1, Math.round(elapsed)) });
        accountSessionStorage.remove(storageKey);
        if (auto) toast("Time's up — your quiz was submitted automatically.");
        onSubmitted(res, answers);
      } catch (e) {
        submittedRef.current = false;
        toast(e instanceof Error ? e.message : "Couldn't submit the quiz", "error");
      } finally {
        setSubmitting(false);
      }
    },
    [answers, flagged, elapsed, course.id, quiz.id, storageKey, toast, onSubmitted],
  );

  useEffect(() => {
    if (!enabled || paused || submitting || submittedRef.current) return;
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, [enabled, paused, submitting]);

  useEffect(() => {
    if (enabled && elapsed >= limit && !submittedRef.current) void submit(true);
  }, [elapsed, limit, enabled, submit]);

  function reset() {
    submittedRef.current = false;
    accountSessionStorage.remove(storageKey);
    setAnswers(quiz.questions.map(() => null));
    setFlagged([]);
    setCurrent(0);
    setElapsed(0);
    setPaused(false);
  }

  return {
    answers,
    setAnswer: (q: number, v: number) => setAnswers((a) => a.map((x, i) => (i === q ? v : x))),
    flagged,
    toggleFlag: (q: number) => setFlagged((f) => (f.includes(q) ? f.filter((x) => x !== q) : [...f, q])),
    current,
    setCurrent,
    remaining: Math.max(0, limit - elapsed),
    limit,
    paused,
    setPaused,
    submitting,
    submit,
    reset,
    exitQuiz: () => {
      /* progress stays in sessionStorage so the learner can resume */
    },
  };
}

function Option({ letter, text, selected, onClick, disabled, tone }: { letter: string; text: string; selected: boolean; onClick: () => void; disabled?: boolean; tone?: "correct" | "wrong" }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex w-full items-center gap-5 rounded-lg border px-6 py-[18px] text-left transition-colors disabled:cursor-default",
        tone === "correct" ? "border-[#16a34a] bg-[#eaf7ef]" : tone === "wrong" ? "border-[#ef4444] bg-[#fdeeee]" : selected ? "border-[#1a5cff] bg-[#eef3fd] ring-1 ring-[#1a5cff]" : "border-[#dbe5f7] bg-white hover:bg-[#f8faff]",
      )}
    >
      <span className={cn("flex h-8 w-8 flex-none items-center justify-center rounded-full border-2 bg-white", selected ? "border-[#1a5cff] shadow-[0_0_0_3px_rgba(26,92,255,0.15)]" : "border-[#9aa6bd]")}>{selected && <span className="h-4 w-4 rounded-full bg-[#1a5cff]" />}</span>
      <span className={cn(/[<>{}()=]/.test(text) ? "font-mono text-[18px]" : "text-[18px]", NAVY)}>
        {letter && <strong className="mr-2 font-sans">{letter}.</strong>}
        {text}
      </span>
    </button>
  );
}

function ReviewModal({ quiz, answers, onClose }: { quiz: Quiz; answers: (number | null)[]; onClose: () => void }) {
  return (
    <Modal title="Review Answers" onClose={onClose} wide>
      <ol className="space-y-3">
        {quiz.questions.map((q, i) => {
          const a = answers[i];
          const ok = a === q.answer;
          return (
            <li key={i} className="rounded-lg border border-[#e3e9f5] p-3">
              <p className={cn("flex gap-2 font-semibold", NAVY)}>
                {a === null ? <MinusCircle className="mt-0.5 h-5 w-5 flex-none text-[#9aa6bd]" /> : ok ? <CheckCircle2 className="mt-0.5 h-5 w-5 flex-none fill-[#16a34a] text-white" /> : <XCircle className="mt-0.5 h-5 w-5 flex-none fill-[#ef4444] text-white" />}
                {i + 1}. {q.prompt}
              </p>
              <p className="ml-7 mt-1 text-sm text-[#3d4b6b]">
                Your answer: <span className="font-mono">{a === null ? "Not answered" : q.options[a]}</span>
              </p>
              {!ok && <p className="ml-7 text-sm text-[#15803d]">Correct answer: <span className="font-mono">{q.options[q.answer]}</span></p>}
              <p className="ml-7 mt-1 text-sm text-[#4b5a7a]">{q.explanation}</p>
            </li>
          );
        })}
      </ol>
    </Modal>
  );
}

function StatsModal({ attempts, quiz, onClose }: { attempts: QuizAttemptSummary[]; quiz: Quiz; onClose: () => void }) {
  const best = attempts.reduce((m, a) => Math.max(m, a.percent), 0);
  const avg = attempts.length ? Math.round(attempts.reduce((s, a) => s + a.percent, 0) / attempts.length) : 0;
  return (
    <Modal title="Quiz Statistics" onClose={onClose}>
      <div className="grid grid-cols-3 gap-3 text-center">
        {[
          ["Attempts", String(attempts.length)],
          ["Best Score", `${best}%`],
          ["Average", `${avg}%`],
        ].map(([l, v]) => (
          <div key={l} className="rounded-lg bg-[#f3f7fd] p-3">
            <p className={cn("text-xl font-bold", NAVY)}>{v}</p>
            <p className="text-xs text-[#4b5a7a]">{l}</p>
          </div>
        ))}
      </div>
      <ul className="mt-4 divide-y divide-[#eef2f8] text-sm">
        {attempts.map((a, i) => (
          <li key={a.id} className="flex items-center justify-between py-2">
            <span className="text-[#3d4b6b]">
              Attempt {attempts.length - i} · {formatDateTime(a.submittedAt)}
            </span>
            <span className={cn("font-semibold", a.percent >= quiz.passingPercent ? "text-[#15803d]" : "text-[#dc2626]")}>
              {a.correct}/{a.total} ({a.percent}%)
            </span>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

function ConfirmSubmit({ unanswered, onCancel, onConfirm, submitting }: { unanswered: number; onCancel: () => void; onConfirm: () => void; submitting: boolean }) {
  return (
    <Modal title="Submit quiz?" onClose={onCancel}>
      <p className="text-[15px] text-[#3d4b6b]">{unanswered > 0 ? `You have ${unanswered} unanswered question${unanswered > 1 ? "s" : ""}. Unanswered questions count as incorrect.` : "You've answered every question. Ready to submit?"}</p>
      <div className="mt-5 flex justify-end gap-3">
        <button type="button" onClick={onCancel} className={cn(BTN_SOFT, "h-10")}>
          Keep Reviewing
        </button>
        <button type="button" onClick={onConfirm} disabled={submitting} className={cn(BTN_PRIMARY, "h-10")}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Submit Quiz
        </button>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ Lesson quiz (Screens 10 & 11) */

export function LessonQuiz({ courseId, moduleId, lessonId, snap, initialCourse }: { courseId: string; moduleId: string; lessonId: string; snap: LearnerSnapshot; initialCourse?: Course }) {
  const course = initialCourse ?? getCourse(courseId)!;
  const mod = getModule(course, moduleId)!;
  const lesson = mod.lessons.find((l) => l.id === lessonId)!;
  const quiz = lesson.quiz!;
  const router = useRouter();
  const latest = latestAttempt(snap, course.id, quiz.id);
  const [mode, setMode] = useState<"quiz" | "result">(latest ? "result" : "quiz");
  const [result, setResult] = useState<{ correct: number; total: number; percent: number; passed: boolean; time: number; answers: (number | null)[]; next?: SubmitResult["next"] } | null>(
    latest ? { correct: latest.correct, total: latest.total, percent: latest.percent, passed: latest.passed, time: latest.timeTakenSeconds, answers: latest.answers } : null,
  );
  const onSubmitted = useCallback(
    (r: SubmitResult, answers: (number | null)[]) => {
      setResult({ correct: r.correct, total: r.total, percent: r.percent, passed: r.passed, time: r.timeTakenSeconds, answers, next: r.next });
      setMode("result");
      window.scrollTo({ top: 0, behavior: "smooth" });
      router.refresh();
    },
    [router],
  );
  const run = useQuizRun(course, quiz, mode === "quiz", onSubmitted);
  const [confirm, setConfirm] = useState(false);
  const title = `${lesson.number} ${lesson.title}`;
  const crumbs = [
    { label: "LearnerWeb", href: "/learn" },
    { label: "My Courses", href: "/learn/courses" },
    { label: course.title, href: learnerHref.course(course.id) },
    { label: `Module ${mod.number}`, href: learnerHref.mod(course.id, mod.id) },
    { label: title },
  ];

  if (mode === "result" && result)
    return (
      <LessonQuizResult
        course={course}
        mod={mod}
        quiz={quiz}
        title={title}
        crumbs={crumbs}
        result={result}
        snap={snap}
        onRetake={() => {
          run.reset();
          setMode("quiz");
        }}
      />
    );

  const q = quiz.questions[run.current];
  const chosen = run.answers[run.current];
  const answeredCount = run.answers.filter((a) => a !== null).length;
  const pct = Math.round((answeredCount / quiz.questions.length) * 100);
  const last = run.current === quiz.questions.length - 1;

  return (
    <SharedShell>
      <div>
        <Crumbs items={crumbs} />
        <h1 className={cn("mt-2 text-[32px] font-extrabold leading-tight tracking-tight", NAVY)}>{title}</h1>
        <p className="mt-1 text-[17px] text-[#1a3fb8]">{lesson.subtitle}</p>
      </div>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_350px]">
        <section className={cn(CARD, "p-5 sm:p-7")}>
          <div className="flex items-center gap-3">
            <span className={cn("text-lg font-bold", NAVY)}>
              Question {run.current + 1} of {quiz.questions.length}
            </span>
            <span className="rounded-md bg-[#e3ecfd] px-3 py-1 text-sm text-[#1a3fb8]">{quiz.questionType}</span>
            <span className="ml-auto rounded-md bg-[#f3f6fb] px-3 py-1 text-sm text-[#1f2f5c]">1 point</span>
          </div>
          <h2 className={cn("mt-6 text-[25px] font-extrabold leading-snug tracking-tight", NAVY)}>{q.prompt}</h2>
          <div className="mt-5 space-y-3" role="radiogroup" aria-label={q.prompt}>
            {q.options.map((o, i) => (
              <Option key={o} letter={LETTERS[i]} text={o} selected={chosen === i} disabled={chosen !== null} onClick={() => run.setAnswer(run.current, i)} />
            ))}
          </div>
          {chosen !== null && (
            <div role="status" className={cn("mt-5 flex gap-4 rounded-lg p-5", chosen === q.answer ? "bg-[#e7f7ee]" : "bg-[#fdeeee]")}>
              {chosen === q.answer ? <CheckCircle2 className="h-12 w-12 flex-none fill-[#16a34a] text-white" /> : <XCircle className="h-12 w-12 flex-none fill-[#ef4444] text-white" />}
              <div>
                <p className={cn("text-[19px] font-bold", chosen === q.answer ? "text-[#14532d]" : "text-[#b91c1c]")}>{chosen === q.answer ? "Correct!" : "Incorrect"}</p>
                {chosen !== q.answer && (
                  <p className="text-[15px] text-[#1f2f5c]">
                    The correct answer is <span className="font-mono font-semibold">{q.options[q.answer]}</span>.
                  </p>
                )}
                <p className="mt-1 text-[16px] text-[#1f2f5c]">{q.explanation}</p>
              </div>
            </div>
          )}
          <div className="mt-8 flex items-center justify-between">
            <button type="button" onClick={() => run.current > 0 && run.setCurrent(run.current - 1)} aria-disabled={run.current === 0} title={run.current === 0 ? "This is the first question" : undefined} className={cn(BTN_SOFT, "h-[60px] px-8 text-[19px] font-semibold", run.current === 0 && "cursor-not-allowed")}>
              <ChevronLeft className="h-6 w-6" /> Previous
            </button>
            {last ? (
              <button type="button" onClick={() => setConfirm(true)} className={cn(BTN_PRIMARY, "h-[60px] px-8 text-[19px] font-semibold")}>
                Finish Quiz <ChevronRight className="h-6 w-6" />
              </button>
            ) : (
              <button type="button" onClick={() => run.setCurrent(run.current + 1)} className={cn(BTN_PRIMARY, "h-[60px] px-8 text-[19px] font-semibold")}>
                Next Question <ChevronRight className="h-6 w-6" />
              </button>
            )}
          </div>
        </section>

        <aside className="flex flex-col gap-5">
          <section className={cn(CARD, "p-5")}>
            <div className="flex items-center justify-between">
              <h2 className={cn("text-lg font-bold", NAVY)}>Quiz Progress</h2>
              <span className={cn("text-lg font-semibold", NAVY)}>
                {answeredCount} / {quiz.questions.length}
              </span>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <div className="h-3 flex-1 overflow-hidden rounded-full bg-[#e5eaf2]">
                <div className="h-full rounded-full bg-[#16a34a]" style={{ width: `${pct}%` }} />
              </div>
              <span className={cn("text-sm", NAVY)}>{pct}%</span>
            </div>
          </section>
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Time Remaining</h2>
            <p className="mt-3 flex items-center gap-4">
              <Clock className="h-9 w-9 text-[#1a5cff]" />
              <span className={cn("text-[34px] font-bold tabular-nums", run.remaining < 60 ? "text-[#dc2626]" : NAVY)} aria-live="polite">
                {formatClock(run.remaining)}
              </span>
            </p>
            <p className="mt-3 rounded-md bg-[#f3f7fd] px-4 py-2.5 text-center text-sm text-[#1f2f5c]">Make sure to submit before time runs out.</p>
          </section>
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Question Navigation</h2>
            <QuestionGrid count={quiz.questions.length} current={run.current} answers={run.answers} flagged={[]} onPick={run.setCurrent} variant="solid" />
            <ul className="mt-4 space-y-2 border-b border-[#eef2f8] pb-4 text-[15px] text-[#1f2f5c]">
              <Legend swatch="bg-[#1a5cff]">Current Question</Legend>
              <Legend swatch="bg-[#eef3fd] border border-[#dbe5f7]">Not Answered</Legend>
              <Legend swatch="bg-[#16a34a]">Answered</Legend>
            </ul>
            <button type="button" onClick={() => setConfirm(true)} className={cn(BTN_PRIMARY, "mt-4 h-14 w-full text-[18px]")}>
              <Send className="h-5 w-5 fill-white" /> Submit Quiz
            </button>
            <p className="mt-3 flex gap-3 rounded-md bg-[#f3f7fd] px-4 py-3 text-sm text-[#1f2f5c]">
              <Info className="h-5 w-5 flex-none fill-[#1a5cff] text-white" /> You can review your answers before submitting.
            </p>
          </section>
        </aside>
      </div>
      {confirm && (
        <ConfirmSubmit
          unanswered={run.answers.filter((a) => a === null).length}
          submitting={run.submitting}
          onCancel={() => setConfirm(false)}
          onConfirm={() => {
            setConfirm(false);
            void run.submit();
          }}
        />
      )}
    </SharedShell>
  );
}

function Legend({ swatch, children }: { swatch: string; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3">
      <span className={cn("h-5 w-5 rounded", swatch)} />
      {children}
    </li>
  );
}

function QuestionGrid({ count, current, answers, flagged, onPick, variant }: { count: number; current: number; answers: (number | null)[]; flagged: number[]; onPick: (i: number) => void; variant: "solid" | "outline" }) {
  return (
    <div className="mt-3 grid grid-cols-5 gap-3">
      {[...Array(count)].map((_, i) => {
        const isCurrent = i === current;
        const answered = answers[i] !== null;
        return (
          <button
            key={i}
            type="button"
            onClick={() => onPick(i)}
            aria-label={`Question ${i + 1}${answered ? ", answered" : ", not answered"}${flagged.includes(i) ? ", flagged" : ""}`}
            aria-current={isCurrent ? "step" : undefined}
            className={cn(
              "relative flex h-12 items-center justify-center rounded-md text-lg font-medium",
              variant === "solid"
                ? isCurrent
                  ? "bg-[#1a5cff] text-white"
                  : answered
                    ? "bg-[#16a34a] text-white"
                    : "bg-[#eef3fd] text-[#0d1b52] hover:bg-[#e2eafc]"
                : isCurrent
                  ? "border-2 border-[#1a5cff] bg-[#eef3fd] text-[#1a3fb8]"
                  : answered
                    ? "bg-[#dcf5e6] text-[#15803d]"
                    : "bg-[#f1f3f7] text-[#1f2f5c] hover:bg-[#e8ebf1]",
            )}
          >
            {i + 1}
            {flagged.includes(i) && <Flag className="absolute -right-1 -top-1 h-4 w-4 fill-[#f59e0b] text-[#f59e0b]" />}
          </button>
        );
      })}
    </div>
  );
}

function SummaryGrid({ quiz, answers }: { quiz: Quiz; answers: (number | null)[] }) {
  return (
    <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-10">
      {quiz.questions.map((q, i) => {
        const a = answers[i];
        const ok = a === q.answer;
        return (
          <div
            key={i}
            title={`Question ${i + 1}: ${a === null ? "not answered" : ok ? "correct" : "incorrect"}`}
            className={cn("flex h-[76px] flex-col items-center justify-center gap-2.5 rounded-lg border", a === null ? "border-[#e1e6ef] bg-[#f3f5f9]" : ok ? "border-[#cdeedb] bg-[#eaf8f0]" : "border-[#f8cfcf] bg-[#fdecec]")}
          >
            <span className={cn("text-[17px] font-bold leading-none", a !== null && !ok ? "text-[#dc2626]" : NAVY)}>{i + 1}</span>
            {a === null ? <MinusCircle className="h-[26px] w-[26px] fill-[#9aa6bd] text-white" /> : ok ? <CheckCircle2 className="h-[26px] w-[26px] fill-[#16a34a] text-white" /> : <XCircle className="h-[26px] w-[26px] fill-[#ef4444] text-white" />}
          </div>
        );
      })}
    </div>
  );
}

function LessonQuizResult({
  course,
  mod,
  quiz,
  title,
  crumbs,
  result,
  snap,
  onRetake,
}: {
  course: Course;
  mod: Module;
  quiz: Quiz;
  title: string;
  crumbs: { label: string; href?: string }[];
  result: { correct: number; total: number; percent: number; passed: boolean; time: number; answers: (number | null)[]; next?: SubmitResult["next"] };
  snap: LearnerSnapshot;
  onRetake: () => void;
}) {
  const { user } = useSession();
  const [review, setReview] = useState(false);
  const [forum, setForum] = useState(false);
  const next = result.next ?? nextStep(snap, course);
  const name = firstName(user.name);
  return (
    <SharedShell>
      <div>
        <Crumbs items={crumbs} />
        <h1 className={cn("mt-2 text-[32px] font-extrabold leading-tight tracking-tight", NAVY)}>{title}</h1>
        <p className="mt-1 text-[17px] text-[#1a3fb8]">Test your understanding of the key concepts from this module.</p>
      </div>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_372px]">
        <section className={cn(CARD, "p-5 sm:p-6")}>
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <Trophy className="h-44 w-44 flex-none" />
            <div>
              <p className={cn("text-[34px] font-extrabold", NAVY)}>Quiz Completed!</p>
              <p className={cn("text-2xl font-bold", NAVY)}>{result.passed ? `Great job, ${name}!` : `Keep practicing, ${name}!`}</p>
              <p className="mt-2 text-[17px] text-[#1a3fb8]">{result.passed ? "You have successfully completed the quiz. Keep learning to strengthen your skills!" : `You need ${quiz.passingPercent}% to pass. Review the answers and try again.`}</p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 items-center gap-4 rounded-xl border border-[#e3e9f5] bg-[#f8faff] p-4 sm:grid-cols-[170px_1fr]">
            <div className="flex flex-col items-center">
              <p className={cn("mb-2 text-lg font-bold", NAVY)}>Score</p>
              <Ring value={result.percent} size={140} stroke={14} color={result.passed ? "#16a34a" : "#ef4444"}>
                <span className={cn("text-2xl font-bold", NAVY)}>
                  {result.correct}/{result.total}
                </span>
                <span className="text-sm text-[#1f2f5c]">{result.percent}%</span>
              </Ring>
            </div>
            <div className="grid grid-cols-1 gap-4 divide-[#e3e9f5] text-center sm:grid-cols-3 sm:gap-0 sm:divide-x">
              <Stat icon={<CheckCircle2 className="h-6 w-6 fill-[#16a34a] text-white" />} label="Correct Answers" value={String(result.correct)} />
              <Stat icon={<XCircle className="h-6 w-6 fill-[#ef4444] text-white" />} label="Incorrect Answers" value={String(result.total - result.correct)} />
              <Stat icon={<Clock className="h-6 w-6 text-[#0d1b52]" />} label="Time Taken" value={formatDuration(result.time)} />
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-[#e3e9f5] bg-white p-4 sm:p-5">
            <h2 className="text-[19px] font-extrabold tracking-tight text-[#12208a]">Question Summary</h2>
            <SummaryGrid quiz={quiz} answers={result.answers} />
            <div className="mt-6 flex flex-wrap gap-x-11 gap-y-2 pb-3 text-[16px] text-[#1f2f6b]">
              <span className="flex items-center gap-3">
                <CheckCircle2 className="h-[26px] w-[26px] fill-[#16a34a] text-white" /> Correct
              </span>
              <span className="flex items-center gap-3">
                <XCircle className="h-[26px] w-[26px] fill-[#ef4444] text-white" /> Incorrect
              </span>
              <span className="flex items-center gap-3">
                <MinusCircle className="h-[26px] w-[26px] fill-[#9aa6bd] text-white" /> Not Answered
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <button type="button" onClick={() => setReview(true)} className={cn(BTN_SOFT, "h-[60px] rounded-lg px-9 text-[18px] font-semibold")}>
              <ChevronLeft className="h-6 w-6" strokeWidth={2.6} /> Review Answers
            </button>
            <Link href={next.href} className={cn(BTN_PRIMARY, "h-[60px] rounded-lg px-7 text-[18px] font-semibold shadow-[0_8px_18px_-10px_rgba(26,92,255,0.8)]")}>
              {next.kind === "lesson" ? "Continue to Next Lesson" : next.kind === "quiz" ? "Continue to Module Quiz" : next.kind === "assignment" ? "Continue to Assignment" : "Back to Course"} <ChevronRight className="h-6 w-6" />
            </Link>
          </div>
        </section>

        <aside className="flex flex-col gap-5">
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Your Progress</h2>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-[#e5eaf2]">
              <div className="h-full rounded-full bg-[#16a34a]" style={{ width: "100%" }} />
            </div>
            <p className="mt-2 flex justify-between text-[15px] text-[#1f2f5c]">
              {title}
              <span>100%</span>
            </p>
            <h2 className={cn("mt-5 text-lg font-bold", NAVY)}>Quiz Score</h2>
            <div className="mt-3 flex items-center gap-4">
              <Ring value={result.percent} size={130} stroke={13} color={result.passed ? "#16a34a" : "#ef4444"}>
                <span className={cn("text-2xl font-bold", NAVY)}>
                  {result.correct}/{result.total}
                </span>
                <span className="text-sm text-[#1f2f5c]">{result.percent}%</span>
              </Ring>
              <div className="rounded-lg bg-[#f3f7fd] p-3">
                <p className={cn("text-lg font-bold", result.passed ? "text-[#166534]" : "text-[#b91c1c]")}>{result.percent >= 90 ? "Excellent!" : result.passed ? "Well done!" : "Not passed"}</p>
                <p className="text-sm text-[#1f2f5c]">{result.passed ? "You've passed this quiz. Keep up the good work!" : `You need ${quiz.passingPercent}% to pass.`}</p>
              </div>
            </div>
          </section>
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Quick Actions</h2>
            <ul className="mt-2">
              <QuickAction icon={<List className="h-6 w-6 text-[#1a5cff]" strokeWidth={3} />} onClick={() => setReview(true)}>
                Review All Answers
              </QuickAction>
              <QuickAction icon={<RefreshCw className="h-6 w-6 text-[#1a5cff]" strokeWidth={2.5} />} onClick={onRetake}>
                Retake Quiz
              </QuickAction>
              <QuickAction icon={<Play className="h-6 w-6 fill-[#1a5cff] text-[#1a5cff]" />} href={next.href}>
                Go to Next Lesson
              </QuickAction>
              <QuickAction icon={<BookOpen className="h-6 w-6 fill-[#1a5cff] text-[#1a5cff]" />} href={learnerHref.mod(course.id, mod.id)}>
                Back to Module
              </QuickAction>
            </ul>
          </section>
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Related Resources</h2>
            <ul className="mt-2 space-y-0.5">
              {quiz.relatedResources.map((r) => (
                <ResourceRow key={r.id} id={r.id} name={r.name} format={r.format} />
              ))}
              <li>
                <button type="button" onClick={() => setForum(true)} className="flex w-full items-center gap-3 rounded-md px-1 py-2 text-left text-[15px] text-[#1f2f5c] hover:bg-[#f3f7ff]">
                  <MessageSquareText className="h-6 w-6 fill-[#1a5cff] text-white" />
                  <span className="flex-1">Discussion Forum</span>
                  <ChevronRight className="h-5 w-5 text-[#1a3fb8]" />
                </button>
              </li>
            </ul>
          </section>
        </aside>
      </div>
      {review && <ReviewModal quiz={quiz} answers={result.answers} onClose={() => setReview(false)} />}
      {forum && (
        <Modal title={`Discussion Forum — Module ${mod.number}: ${mod.title}`} onClose={() => setForum(false)} wide>
          <Thread threadKey={`${course.id}~${mod.id}`} kind="discussion" />
        </Modal>
      )}
    </SharedShell>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="px-2">
      <p className="flex items-center justify-center gap-2 whitespace-nowrap text-[15px] text-[#1f2f5c]">
        <span className="flex flex-none">{icon}</span>
        {label}
      </p>
      <p className={cn("mt-3 text-[22px] font-bold", NAVY)}>{value}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ Module quiz (Screens 15 & 16) */

export function ModuleQuiz({ courseId, moduleId, initialCourse }: { courseId: string; moduleId: string; initialCourse?: Course }) {
  const course = initialCourse ?? getCourse(courseId)!;
  const mod = getModule(course, moduleId) ?? course.modules.find((m) => m.quiz) ?? course.modules[0];
  const quiz = mod.quiz ?? course.modules.find((m) => m.quiz)?.quiz!;
  const router = useRouter();
  const toast = useToast();
  const onSubmitted = useCallback(
    (r: SubmitResult) => {
      if (r.moduleComplete) toast(`Module ${mod.number} completed! 🎉`);
      router.push(learnerHref.moduleQuizResult(course.id, mod.id));
      router.refresh();
    },
    [router, toast, course.id, mod.id, mod.number],
  );
  const run = useQuizRun(course, quiz, true, onSubmitted);
  const [confirm, setConfirm] = useState(false);
  const [exit, setExit] = useState(false);
  const q = quiz.questions[run.current];
  const last = run.current === quiz.questions.length - 1;
  const moduleHref = learnerHref.mod(course.id, mod.id);

  return (
    <SharedShell>
      <Crumbs
        items={[
          { label: "LearnerWeb", href: "/learn" },
          { label: "My Courses", href: "/learn/courses" },
          { label: course.title, href: learnerHref.course(course.id) },
          { label: `Module ${mod.number}`, href: moduleHref },
          { label: quiz.title },
        ]}
      />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_372px]">
        <div className="flex min-w-0 flex-col gap-5">
          <div>
            <button type="button" onClick={() => setExit(true)} className="flex items-center gap-2 text-[17px] text-[#1f2f5c] hover:text-[#1a3fb8]">
              <ArrowLeft className="h-5 w-5" /> Back to Module
            </button>
            <h1 className={cn("mt-3 text-[34px] font-extrabold leading-tight tracking-tight", NAVY)}>{quiz.title}</h1>
            <p className="mt-1 text-[18px] text-[#1a3fb8]">Test your understanding of the key concepts from this module.</p>
          </div>
          <section className={cn(CARD, "relative p-5 sm:p-8")}>
            <div className="flex items-center justify-between">
              <span className="text-[18px] text-[#1f2f5c]">
                Question {run.current + 1} of {quiz.questions.length}
              </span>
              <span className="flex items-center gap-2">
                {run.flagged.includes(run.current) && (
                  <span className="flex items-center gap-1 rounded-md bg-[#fff4d6] px-2 py-1 text-sm text-[#b45309]">
                    <Flag className="h-4 w-4 fill-current" /> Flagged
                  </span>
                )}
                <span className="rounded-md border border-[#dbe5f7] bg-[#f8faff] px-3 py-1 text-sm text-[#1f2f5c]">{quiz.questionType}</span>
              </span>
            </div>
            <h2 className={cn("mt-8 text-[26px] font-bold leading-snug", NAVY)}>{q.prompt}</h2>
            <div className="mt-6 space-y-4" role="radiogroup" aria-label={q.prompt}>
              {q.options.map((o, i) => (
                <Option key={o} letter="" text={o} selected={run.answers[run.current] === i} onClick={() => run.setAnswer(run.current, i)} disabled={run.paused} />
              ))}
            </div>
            <div className="mt-10 flex items-center justify-between">
              <button type="button" onClick={() => run.setCurrent(run.current - 1)} disabled={run.current === 0} className={cn(BTN_SOFT, "h-14 px-8 text-[18px]")}>
                <ChevronLeft className="h-6 w-6" /> Previous
              </button>
              {last ? (
                <button type="button" onClick={() => setConfirm(true)} className={cn(BTN_PRIMARY, "h-14 px-8 text-[18px]")}>
                  Submit Quiz <Send className="h-5 w-5" />
                </button>
              ) : (
                <button type="button" onClick={() => run.setCurrent(run.current + 1)} className={cn(BTN_PRIMARY, "h-14 px-8 text-[18px]")}>
                  Next Question <ChevronRight className="h-6 w-6" />
                </button>
              )}
            </div>
            {run.paused && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-xl bg-white/95 backdrop-blur-sm">
                <Pause className="h-12 w-12 text-[#1a5cff]" />
                <p className={cn("text-2xl font-bold", NAVY)}>Quiz paused</p>
                <p className="text-[#3d4b6b]">The timer is stopped. Resume when you&apos;re ready.</p>
                <button type="button" onClick={() => run.setPaused(false)} className={cn(BTN_PRIMARY, "h-12 px-8 text-[17px]")}>
                  <Play className="h-5 w-5 fill-white" /> Resume Quiz
                </button>
              </div>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-5">
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Time Remaining</h2>
            <div className="mt-3 flex items-center gap-4">
              <Clock className="h-10 w-10 text-[#1a5cff]" />
              <span className={cn("text-[36px] font-bold tabular-nums", run.remaining < 60 ? "text-[#dc2626]" : NAVY)} aria-live="polite">
                {formatClock(run.remaining)}
              </span>
              <span className="ml-auto text-right text-[15px] text-[#3d4b6b]">
                Total Time
                <br />
                <strong className={NAVY}>{quiz.timeLimitMinutes} minutes</strong>
              </span>
            </div>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-[#e5eaf2]">
              <div className="h-full rounded-full bg-[#1a5cff]" style={{ width: `${(run.remaining / run.limit) * 100}%` }} />
            </div>
          </section>
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Quiz Progress</h2>
            <QuestionGrid count={quiz.questions.length} current={run.current} answers={run.answers} flagged={run.flagged} onPick={run.setCurrent} variant="outline" />
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[15px] text-[#1f2f5c]">
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 rounded-full bg-[#16a34a]" /> Answered
              </span>
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 rounded-full bg-[#1a5cff]" /> Current
              </span>
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 rounded-full bg-[#cbd2de]" /> Not Answered
              </span>
            </div>
          </section>
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Quick Actions</h2>
            <ul className="mt-2">
              <QuickAction icon={run.paused ? <Play className="h-6 w-6 fill-[#1a5cff] text-[#1a5cff]" /> : <Pause className="h-6 w-6 fill-[#1a5cff] text-[#1a5cff]" />} onClick={() => run.setPaused(!run.paused)}>
                {run.paused ? "Resume Quiz" : "Pause Quiz"}
              </QuickAction>
              <QuickAction icon={<Flag className={cn("h-6 w-6 text-[#1a5cff]", run.flagged.includes(run.current) && "fill-[#f59e0b] text-[#f59e0b]")} />} onClick={() => run.toggleFlag(run.current)}>
                {run.flagged.includes(run.current) ? "Unflag Question" : "Flag Question"}
              </QuickAction>
              <QuickAction icon={<LogOut className="h-6 w-6 text-[#1a5cff]" />} onClick={() => setExit(true)}>
                Exit Quiz
              </QuickAction>
            </ul>
          </section>
          <NeedHelp text="If you face any issues during the quiz, we're here to help!" />
        </aside>
      </div>
      {confirm && (
        <ConfirmSubmit
          unanswered={run.answers.filter((a) => a === null).length}
          submitting={run.submitting}
          onCancel={() => setConfirm(false)}
          onConfirm={() => {
            setConfirm(false);
            void run.submit();
          }}
        />
      )}
      {exit && (
        <Modal title="Exit quiz?" onClose={() => setExit(false)}>
          <p className="text-[15px] text-[#3d4b6b]">Your answers so far are saved in this browser tab, so you can come back and continue. The timer keeps your used time.</p>
          <div className="mt-5 flex justify-end gap-3">
            <button type="button" onClick={() => setExit(false)} className={cn(BTN_SOFT, "h-10")}>
              Stay
            </button>
            <Link href={moduleHref} className={cn(BTN_PRIMARY, "h-10")}>
              Exit Quiz
            </Link>
          </div>
        </Modal>
      )}
    </SharedShell>
  );
}

export function ModuleQuizResult({ courseId, moduleId, snap, initialCourse }: { courseId: string; moduleId: string; snap: LearnerSnapshot; initialCourse?: Course }) {
  const course = initialCourse ?? getCourse(courseId)!;
  const mod = getModule(course, moduleId) ?? course.modules.find((m) => m.quiz) ?? course.modules[0];
  const quiz = mod.quiz ?? course.modules.find((m) => m.quiz)?.quiz!;
  const attempts = quizAttempts(snap, course.id, quiz.id);
  const a = attempts[0];
  const [review, setReview] = useState(false);
  const [stats, setStats] = useState(false);
  const next = nextStep(snap, course);
  const nextLesson = useMemo(() => {
    const nextModule = course.modules[course.modules.indexOf(mod) + 1];
    return nextModule?.lessons[0];
  }, [course, mod]);

  const topics = useMemo(() => {
    const map = new Map<string, { right: number; total: number }>();
    quiz.questions.forEach((q, i) => {
      const t = map.get(q.topic) ?? { right: 0, total: 0 };
      t.total++;
      if (a.answers[i] === q.answer) t.right++;
      map.set(q.topic, t);
    });
    return [...map.entries()].map(([topic, t]) => ({ topic, pct: Math.round((t.right / t.total) * 100) }));
  }, [quiz, a]);

  const moduleHref = learnerHref.mod(course.id, mod.id);
  return (
    <SharedShell>
      <Crumbs
        items={[
          { label: "LearnerWeb", href: "/learn" },
          { label: "My Courses", href: "/learn/courses" },
          { label: course.title, href: learnerHref.course(course.id) },
          { label: `Module ${mod.number}`, href: moduleHref },
          { label: quiz.title, href: learnerHref.moduleQuiz(course.id, mod.id) },
          { label: "Result" },
        ]}
      />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_372px]">
        <div className="flex min-w-0 flex-col gap-5">
          <div>
            <h1 className={cn("text-[36px] font-extrabold leading-tight tracking-tight", NAVY)}>{a.passed ? "Quiz Completed!" : "Quiz Submitted"}</h1>
            <p className="mt-1 text-[20px] text-[#1a3fb8]">
              {a.passed ? "Great job!" : "Keep practicing!"} You scored {a.correct} out of {a.total}.
            </p>
          </div>
          <section className={cn(CARD, "p-5 sm:p-6")}>
            <div className="flex flex-col items-center gap-8 sm:flex-row">
              <Trophy className="h-52 w-52 flex-none" />
              <div>
                <p className={cn("text-xl font-bold", NAVY)}>Your Score</p>
                <p className={cn("text-[52px] font-extrabold leading-none", NAVY)}>
                  {a.correct} / {a.total}
                </p>
                <div className="mt-3 flex items-center gap-6">
                  <span className={cn("text-3xl font-bold", NAVY)}>{a.percent}%</span>
                  <span className={cn("flex items-center gap-2 rounded-full px-5 py-2 text-lg font-semibold", a.passed ? "bg-[#dcf5e6] text-[#166534]" : "bg-[#fde6e6] text-[#b91c1c]")}>
                    {a.passed ? <CheckCircle2 className="h-6 w-6 fill-[#16a34a] text-white" /> : <XCircle className="h-6 w-6 fill-[#ef4444] text-white" />}
                    {a.passed ? "Passed!" : "Not Passed"}
                  </span>
                </div>
                <p className="mt-4 text-[17px] text-[#1f2f5c]">{a.passed ? "You have a strong understanding of the topic. Keep up the great work!" : `You need ${quiz.passingPercent}% to pass. Review the answers and retake the quiz.`}</p>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Tile icon={<CheckCircle2 className="h-8 w-8 text-[#16a34a]" />} tone="bg-[#dcf5e6]" value={String(a.correct)} label="Correct Answers" />
              <Tile icon={<XCircle className="h-8 w-8 text-[#ef4444]" />} tone="bg-[#fde6e6]" value={String(a.total - a.correct)} label={a.total - a.correct === 1 ? "Incorrect Answer" : "Incorrect Answers"} />
              <Tile icon={<Clock className="h-8 w-8 text-[#1a5cff]" />} tone="bg-[#dbe5f7]" value={formatClock(a.timeTakenSeconds)} label="Time Taken" />
              <Tile icon={<GraduationCap className="h-8 w-8 text-[#f59e0b]" />} tone="bg-[#fff1d6]" value={`${a.percent}%`} label="Score" />
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={() => setReview(true)} className={cn(BTN_SOFT, "h-13 h-[52px] px-8 text-[18px]")}>
                <ChevronLeft className="h-6 w-6" /> Review Answers
              </button>
              <Link href={a.passed ? next.href : learnerHref.moduleQuiz(course.id, mod.id)} className={cn(BTN_PRIMARY, "h-[52px] px-8 text-[18px]")}>
                {a.passed ? "Continue Learning" : "Retake Quiz"} <ChevronRight className="h-6 w-6" />
              </Link>
            </div>
          </section>
          <section className={cn(CARD, "p-5 sm:p-6")}>
            <h2 className={cn("text-xl font-bold", NAVY)}>Performance by Topic</h2>
            <ul className="mt-4 space-y-3">
              {topics.map((t) => (
                <li key={t.topic} className="grid grid-cols-[180px_1fr_50px] items-center gap-4 text-[16px] text-[#1f2f5c]">
                  {t.topic}
                  <div className="h-3 overflow-hidden rounded-full bg-[#e5eaf2]">
                    <div className={cn("h-full rounded-full", t.pct >= 60 ? "bg-[#16a34a]" : "bg-[#f59e0b]")} style={{ width: `${t.pct}%` }} />
                  </div>
                  <span>{t.pct}%</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="flex flex-col gap-5">
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Quiz Details</h2>
            <ul className="mt-3 space-y-3 text-[16px] text-[#1f2f5c]">
              <li className="flex items-center gap-4">
                <FileText className="h-6 w-6 text-[#1a5cff]" /> {quiz.title}
              </li>
              <li className="flex items-center gap-4">
                <BookOpen className="h-6 w-6 text-[#1a5cff]" /> Module {mod.number}: {mod.title}
              </li>
              <li className="flex items-center gap-4">
                <Clock className="h-6 w-6 text-[#1a5cff]" /> Total Questions: {quiz.questions.length}
              </li>
              <li className="flex items-center gap-4">
                <CheckCircle2 className="h-6 w-6 fill-[#16a34a] text-white" /> Passing Score: {quiz.passingPercent}%
              </li>
              <li className="flex items-center gap-4">
                <BarChart3 className="h-6 w-6 text-[#1a5cff]" strokeWidth={3} /> Your Score: {a.percent}%
              </li>
              <li className="flex items-center gap-4">
                <CalendarDays className="h-6 w-6 text-[#1a5cff]" /> Completed on: {formatDateTime(a.submittedAt)}
              </li>
            </ul>
          </section>
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Next Steps</h2>
            <p className="mt-2 flex gap-3 text-[16px] text-[#1f2f5c]">
              <FileText className="h-7 w-7 flex-none text-[#1a5cff]" />
              {nextLesson ? `Continue with the next lesson to learn more about ${course.modules[course.modules.indexOf(mod) + 1].title.replace(/ Basics$/, "")}.` : "You've reached the end of this course's modules."}
            </p>
            <Link href={next.href} className={cn(BTN_PRIMARY, "mt-4 h-12 w-full text-[17px]")}>
              Go to Next Lesson <ChevronRight className="h-5 w-5" />
            </Link>
          </section>
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Quick Actions</h2>
            <ul className="mt-2">
              <QuickAction icon={<RefreshCw className="h-6 w-6 text-[#1a5cff]" strokeWidth={2.5} />} href={learnerHref.moduleQuiz(course.id, mod.id)}>
                Retake Quiz
              </QuickAction>
              <QuickAction icon={<FileText className="h-6 w-6 text-[#1a5cff]" />} onClick={() => setReview(true)}>
                Review Answers
              </QuickAction>
              <QuickAction icon={<BarChart3 className="h-6 w-6 text-[#1a5cff]" strokeWidth={3} />} onClick={() => setStats(true)}>
                View Quiz Statistics
              </QuickAction>
              <QuickAction icon={<BookOpen className="h-6 w-6 fill-[#1a5cff] text-[#1a5cff]" />} href={moduleHref}>
                Back to Module
              </QuickAction>
              <QuickAction icon={<GraduationCap className="h-6 w-6 fill-[#1a5cff] text-[#1a5cff]" />} href="/learn/courses">
                Go to My Courses
              </QuickAction>
            </ul>
          </section>
          <NeedHelp />
        </aside>
      </div>
      {review && <ReviewModal quiz={quiz} answers={a.answers} onClose={() => setReview(false)} />}
      {stats && <StatsModal attempts={attempts} quiz={quiz} onClose={() => setStats(false)} />}
    </SharedShell>
  );
}

function Tile({ icon, tone, value, label }: { icon: React.ReactNode; tone: string; value: string; label: string }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-[#e3e9f5] p-4 text-center">
      <span className={cn("flex h-14 w-14 items-center justify-center rounded-full", tone)}>{icon}</span>
      <p className={cn("mt-3 text-[28px] font-bold", NAVY)}>{value}</p>
      <p className="text-[16px] text-[#3d4b6b]">{label}</p>
    </div>
  );
}

