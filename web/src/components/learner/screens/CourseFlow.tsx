"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, BarChart3, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, Clock, Download, FileText, List, Lock, MessageSquare, Play, Search, Users, Layers, ClipboardCheck } from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import { getCourse, getModule, learnerHref, registerDynamicCourses, type Course, type Module } from "@/lib/learner/catalog";
import type { LearnerCertificate } from "@/lib/learner/content";
import {
  bestAttempt,
  courseProgress,
  formatDate,
  moduleComplete,
  moduleProgress,
  moduleState,
  nextStep,
  quizPassed,
  submissionsFor,
  type LearnerSnapshot,
} from "@/lib/learner/progress";
import { cn } from "@/lib/utils";
import { ModuleTile, Trophy } from "../art";
import { BTN_PRIMARY, BTN_SOFT, CARD, Crumbs, Modal, NAVY, NeedHelp, QuickAction, ReportIssueModal, Ring, fileHref, useToast } from "../kit";
import { Thread } from "../thread";

/* ------------------------------------------------------------------ Module completed (Screen 12) */

export function ModuleCompleted({ courseId, moduleId, snap, cert }: { courseId: string; moduleId: string; snap: LearnerSnapshot; cert?: LearnerCertificate }) {
  const course = getCourse(courseId)!;
  const mod = getModule(course, moduleId)!;
  const toast = useToast();
  const [feedback, setFeedback] = useState(false);
  const [forum, setForum] = useState(false);
  const index = course.modules.indexOf(mod);
  const next = course.modules[index + 1];
  const p = courseProgress(snap, course);
  const mp = moduleProgress(snap, course, mod);
  const quiz = mod.quiz ? bestAttempt(snap, course.id, mod.quiz.id) : null;
  const lessonQuizzes = mod.lessons.filter((l) => l.quiz);
  const lessonQuiz = lessonQuizzes.length ? bestAttempt(snap, course.id, lessonQuizzes[0].quiz!.id) : null;
  const shownQuiz = quiz ?? lessonQuiz;
  const subs = mod.assignment ? submissionsFor(snap, course.id, mod.assignment.id) : [];
  const parts = ["lessons", ...(mod.quiz || lessonQuizzes.length ? ["quizzes"] : []), ...(mod.assignment ? ["assignments"] : [])];
  const finishedParts = parts.length > 2 ? `${parts.slice(0, -1).join(", ")}, and ${parts[parts.length - 1]}` : parts.join(" and ");

  return (
    <SharedShell>
      <div>
        <Crumbs
          items={[
            { label: "LearnerWeb", href: "/learn" },
            { label: "My Courses", href: "/learn/courses" },
            { label: course.title, href: learnerHref.course(course.id) },
            { label: `Module ${mod.number}` },
          ]}
        />
        <h1 className={cn("mt-2 text-[34px] font-extrabold leading-tight tracking-tight", NAVY)}>Module {mod.number} Completed!</h1>
        <p className="mt-1 text-[20px] text-[#1a3fb8]">Great job! You have successfully completed Module {mod.number}.</p>
      </div>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className={cn(CARD, "p-5 sm:p-6")}>
          <div className="flex flex-col items-center gap-8 sm:flex-row">
            <Trophy className="h-56 w-56 flex-none" />
            <div>
              <p className={cn("text-[38px] font-extrabold leading-tight", NAVY)}>Congratulations!</p>
              <p className={cn("text-[28px] font-bold", NAVY)}>You have completed Module {mod.number}</p>
              <p className="mt-3 text-[18px] text-[#1f2f5c]">You&apos;ve finished all {finishedParts} in this module. Keep up the great work!</p>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <ResultCard label="Lessons Completed" value={`${mp.done} / ${mp.total}`} />
            <ResultCard label="Quiz Score" value={shownQuiz ? `${shownQuiz.correct} / ${shownQuiz.total}` : "—"} extra={shownQuiz ? `${shownQuiz.percent}%` : "No quiz"} />
            <ResultCard label="Assignments" value={mod.assignment ? `${Math.min(1, subs.length)} / 1` : "—"} extra={mod.assignment ? undefined : "No assignment"} />
          </div>
          <div className="mt-5 rounded-xl border border-[#e3e9f5] p-5">
            <h2 className={cn("text-xl font-bold", NAVY)}>What You Learned</h2>
            <ul className="mt-3 space-y-3 text-[17px] text-[#1f2f5c]">
              {mod.learned.map((l) => (
                <li key={l} className="flex items-center gap-3">
                  <CheckCircle2 className="h-6 w-6 flex-none fill-[#16a34a] text-white" />
                  {l}
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <Link href="/learn/courses" className={cn(BTN_SOFT, "h-14 px-8 text-[18px]")}>
              <ChevronLeft className="h-6 w-6" /> Back to My Courses
            </Link>
            <Link href={next ? learnerHref.mod(course.id, next.id) : learnerHref.course(course.id)} className={cn(BTN_PRIMARY, "h-14 px-8 text-[18px]")}>
              {next ? `Continue to Module ${next.number}` : "View Course"} <ChevronRight className="h-6 w-6" />
            </Link>
          </div>
        </section>

        <aside className="flex flex-col gap-5">
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Course Progress</h2>
            <div className="mt-3 flex items-center gap-3">
              <div className="h-3 flex-1 overflow-hidden rounded-full bg-[#e5eaf2]">
                <div className="h-full rounded-full bg-[#16a34a]" style={{ width: `${p.percent}%` }} />
              </div>
              <span className={cn("font-semibold", NAVY)}>{p.percent}%</span>
            </div>
            <p className="mt-2 text-[15px] text-[#15803d]">
              Module {p.modulesCompleted} of {p.totalModules} completed
            </p>
            <ol className="mt-3 space-y-1">
              {course.modules.map((m) => {
                const st = moduleState(snap, course, m);
                const current = next && m.id === next.id;
                return (
                  <li key={m.id}>
                    <Link href={learnerHref.mod(course.id, m.id)} className={cn("flex items-center gap-3 rounded-lg px-2 py-2 text-[16px]", current ? "bg-[#eef3fd]" : "hover:bg-[#f8faff]")}>
                      {st === "completed" ? (
                        <CheckCircle2 className="h-7 w-7 flex-none fill-[#16a34a] text-white" />
                      ) : (
                        <span className={cn("flex h-7 w-7 flex-none items-center justify-center rounded-full text-sm font-semibold text-white", current ? "bg-[#1a5cff]" : "bg-[#9aa6bd]")}>{m.number}</span>
                      )}
                      <span className={cn(current ? "font-semibold text-[#1a3fb8]" : "text-[#1f2f5c]")}>{m.title}</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>

          {next && (
            <section className={cn(CARD, "p-5")}>
              <h2 className={cn("text-lg font-bold", NAVY)}>Next Module</h2>
              <div className="mt-3 flex gap-4">
                <PaletteTile />
                <div>
                  <p className={cn("font-bold", NAVY)}>
                    Module {next.number}: {next.title}
                  </p>
                  <p className="text-sm text-[#3d4b6b]">{next.subtitle}</p>
                  <p className="mt-2 flex items-center gap-2 text-sm text-[#1f2f5c]">
                    <Clock className="h-4 w-4" /> {next.estimatedHours} hours
                  </p>
                </div>
              </div>
              <Link href={learnerHref.mod(course.id, next.id)} className={cn(BTN_PRIMARY, "mt-4 h-12 w-full text-[17px]")}>
                Start Module {next.number} <ChevronRight className="h-5 w-5" />
              </Link>
            </section>
          )}

          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Quick Actions</h2>
            <ul className="mt-2">
              <QuickAction icon={<List className="h-6 w-6 text-[#1a5cff]" strokeWidth={3} />} href={learnerHref.path(course.id)}>
                View Course Outline
              </QuickAction>
              {p.status === "Completed" && cert ? (
                <li>
                  <a href={fileHref(`certificate-${cert.id}`)} download className="flex w-full items-center gap-4 rounded-md px-1 py-2 text-[15px] font-medium text-[#1a3fb8] hover:bg-[#f3f7ff]">
                    <Download className="h-6 w-6 text-[#1a5cff]" /> Download Certificate
                  </a>
                </li>
              ) : (
                <QuickAction icon={<Download className="h-6 w-6 text-[#1a5cff]" />} onClick={() => toast(`Your certificate unlocks when you finish the course (${p.percent}% done).`)}>
                  Download Certificate (After Completion)
                </QuickAction>
              )}
              <QuickAction icon={<MessageSquare className="h-6 w-6 fill-[#1a5cff] text-white" />} onClick={() => setFeedback(true)}>
                Give Feedback
              </QuickAction>
              <QuickAction icon={<Users className="h-6 w-6 fill-[#1a5cff] text-[#1a5cff]" />} onClick={() => setForum(true)}>
                Ask in Discussion Forum
              </QuickAction>
            </ul>
          </section>
        </aside>
      </div>
      {feedback && <ReportIssueModal kind="feedback" context={`${course.title} — Module ${mod.number}`} onClose={() => setFeedback(false)} />}
      {forum && (
        <Modal title={`Discussion — Module ${mod.number}: ${mod.title}`} onClose={() => setForum(false)} wide>
          <Thread threadKey={`${course.id}~${mod.id}`} kind="discussion" />
        </Modal>
      )}
    </SharedShell>
  );
}

function PaletteTile() {
  return (
    <span className="flex h-16 w-16 flex-none items-center justify-center rounded-xl bg-gradient-to-br from-[#8b5cf6] to-[#6d28d9] shadow-sm" aria-hidden="true">
      <svg viewBox="0 0 32 32" className="h-9 w-9">
        <path d="M16 3C8.8 3 3 8.3 3 14.8 3 21 8.4 26 14.9 26c1.5 0 2.3-.9 2.3-2 0-.6-.3-1.1-.6-1.5-.4-.4-.6-.9-.6-1.5 0-1.2 1-2.1 2.2-2.1h2.6c4.8 0 8.2-3.3 8.2-7.4C29 7.3 23.2 3 16 3Z" fill="#fff" />
        <circle cx="9.5" cy="14" r="2.2" fill="#7c3aed" />
        <circle cx="13" cy="8.8" r="2.2" fill="#7c3aed" />
        <circle cx="19.5" cy="8.8" r="2.2" fill="#7c3aed" />
        <circle cx="23.5" cy="13.5" r="2.2" fill="#7c3aed" />
      </svg>
    </span>
  );
}

function ResultCard({ label, value, extra }: { label: string; value: string; extra?: string }) {
  return (
    <div className="flex items-start gap-4 rounded-xl border border-[#e3e9f5] p-5">
      <CheckCircle2 className="h-10 w-10 flex-none fill-[#16a34a] text-white" />
      <div>
        <p className="whitespace-nowrap text-[17px] text-[#1f2f5c]">{label}</p>
        <p className={cn("mt-1 text-[30px] font-bold leading-none", NAVY)}>{value}</p>
        {extra && <p className={cn("mt-2 text-lg font-semibold", NAVY)}>{extra}</p>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ Learning path (Screen 13) */

type PathTab = "all" | "in_progress" | "completed" | "not_started";
type SortKey = "accessed" | "order" | "progress";

export function LearningPath({ courseId, snap, initialCourse }: { courseId: string; snap: LearnerSnapshot; initialCourse?: Course }) {
  const course = initialCourse ?? getCourse(courseId)!;
  const [tab, setTab] = useState<PathTab>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("accessed");
  const [allActivity, setAllActivity] = useState(false);
  const p = courseProgress(snap, course);
  const next = nextStep(snap, course);

  const lastTouched = (m: Module) =>
    snap.events
      .filter((e) => e.courseId === course.id && m.lessons.some((l) => l.id === e.lessonId))
      .map((e) => e.at)
      .sort()
      .pop() ?? "";

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = course.modules
      .map((m) => ({ m, state: moduleState(snap, course, m), mp: moduleProgress(snap, course, m), touched: lastTouched(m) }))
      .filter(({ state }) => (tab === "all" ? true : tab === "completed" ? state === "completed" : tab === "in_progress" ? state === "in_progress" : state === "not_started" || state === "locked"))
      .filter(({ m }) => !q || `${m.title} ${m.subtitle}`.toLowerCase().includes(q));
    if (sort === "progress") list.sort((a, b) => b.mp.percent - a.mp.percent);
    if (sort === "accessed") list.sort((a, b) => (b.touched || "").localeCompare(a.touched || "") || a.m.number - b.m.number);
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course, snap, tab, query, sort]);

  const lessonQuizzes = course.modules.flatMap((m) => m.lessons.filter((l) => l.quiz).map((l) => l.quiz!.id));
  const moduleQuizzes = course.modules.filter((m) => m.quiz).map((m) => m.quiz!.id);
  const allQuizzes = [...lessonQuizzes, ...moduleQuizzes];
  const quizzesPassed = allQuizzes.filter((q) => quizPassed(snap, course.id, q)).length;

  const activity = useMemo(() => {
    const items: { at: string; text: string; kind: "lesson" | "quiz" | "assignment" | "module" }[] = [];
    for (const e of snap.events.filter((e) => e.courseId === course.id)) {
      const m = course.modules.find((mm) => mm.lessons.some((l) => l.id === e.lessonId));
      const l = m?.lessons.find((ll) => ll.id === e.lessonId);
      if (l) items.push({ at: e.at, text: `Completed Lesson: ${l.number} ${l.title}`, kind: "lesson" });
    }
    for (const a of snap.quizAttempts.filter((a) => a.courseId === course.id)) {
      const title = course.modules.flatMap((m) => [m.quiz, ...m.lessons.map((l) => l.quiz)]).find((q) => q?.id === a.quizId)?.title ?? "Quiz";
      items.push({ at: a.submittedAt, text: `Scored ${a.correct}/${a.total} in ${title.replace(/^[\d.]+\s/, "")}`, kind: "quiz" });
    }
    for (const s of snap.submissions.filter((s) => s.courseId === course.id)) {
      const a = course.modules.find((m) => m.assignment?.id === s.assignmentId)?.assignment;
      items.push({ at: s.submittedAt, text: `Submitted ${a?.title.split(":")[0] ?? "Assignment"}`, kind: "assignment" });
    }
    for (const m of course.modules) {
      if (!moduleComplete(snap, course, m)) continue;
      const at = lastTouched(m);
      if (at) items.push({ at: new Date(new Date(at).getTime() + 1000).toISOString(), text: `Completed Module ${m.number}: ${m.title}`, kind: "module" });
    }
    // newest first; events recorded in the same second keep their recorded order (later one on top)
    return items
      .map((item, i) => ({ item, i }))
      .sort((a, b) => b.item.at.localeCompare(a.item.at) || b.i - a.i)
      .map(({ item }) => item);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snap, course]);

  const tabs: { id: PathTab; label: string }[] = [
    { id: "all", label: "All Courses" },
    { id: "in_progress", label: "In Progress" },
    { id: "completed", label: "Completed" },
    { id: "not_started", label: "Not Started" },
  ];

  return (
    <SharedShell>
      <div>
        <h1 className={cn("text-[36px] font-extrabold leading-tight tracking-tight", NAVY)}>My Courses</h1>
        <p className="mt-1 text-[19px] text-[#1a3fb8]">Continue your learning journey. Track your progress and explore new modules.</p>
      </div>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="flex flex-wrap gap-2" role="tablist">
              {tabs.map((t) => (
                <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={cn("h-11 rounded-md border px-5 text-[16px] font-medium", tab === t.id ? "border-[#1a5cff] bg-[#1a5cff] text-white" : "border-[#e3e9f5] bg-white text-[#1f2f5c] hover:bg-[#f3f7ff]")}>
                  {t.label}
                </button>
              ))}
            </div>
            <label className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#3d4b6b]" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search my courses..." aria-label="Search modules" className="h-11 w-full rounded-md border border-[#cfd8e8] pl-10 pr-3 text-[15px] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20" />
            </label>
          </div>

          <article className={cn(CARD, "flex flex-col gap-5 p-5 md:flex-row md:items-center")}>
            <ModuleTile art="code" className="h-[100px] w-[100px] text-2xl" />
            <div className="min-w-0 flex-1">
              <h2 className={cn("text-[20px] font-bold", NAVY)}>{course.title}</h2>
              <p className="text-[16px] text-[#3d4b6b]">{course.summary}</p>
              <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[15px] text-[#3d4b6b]">
                <span className="flex items-center gap-1.5">
                  <FileText className="h-5 w-5" /> {course.modules.length} Modules
                </span>
                <span className="flex items-center gap-1.5">
                  <FileText className="h-5 w-5" /> {p.totalLessons} Lessons
                </span>
                <span className="flex items-center gap-1.5">
                  <BarChart3 className="h-5 w-5 text-[#1a3fb8]" strokeWidth={3} /> {course.level}
                </span>
              </p>
            </div>
            <div className="md:w-60">
              <p className="text-[15px] text-[#1f2f5c]">
                Module {p.modulesCompleted} of {p.totalModules} completed
              </p>
              <div className="mt-2 flex items-center gap-3">
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-[#e5eaf2]">
                  <div className="h-full rounded-full bg-[#16a34a]" style={{ width: `${p.percent}%` }} />
                </div>
                <span className={cn("text-[15px] font-medium", NAVY)}>{p.percent}%</span>
              </div>
              <Link href={next.href} className={cn(BTN_PRIMARY, "mt-3 h-12 w-full text-[16px]")}>
                {p.status === "Completed" ? "Review Course" : "Continue Learning"} <ChevronRight className="h-5 w-5" />
              </Link>
            </div>
          </article>

          {rows.length === 0 && <p className={cn(CARD, "p-10 text-center text-sm text-[#4b5a7a]")}>No modules match these filters.</p>}
          {rows.map(({ m, state, mp, touched }) => {
            const done = state === "completed";
            return (
              <article key={m.id} className={cn("flex flex-col gap-5 rounded-xl border p-5 md:flex-row md:items-center", done ? "border-[#cdebd8] bg-[#eaf7ef]" : "border-[#e3e9f5] bg-white shadow-[0_1px_3px_rgba(13,27,82,0.05)]")}>
                <ModuleTile art={m.art} done={done} className="h-[100px] w-[100px] text-2xl" />
                {done && <CheckCircle2 className="hidden h-10 w-10 flex-none fill-[#16a34a] text-white md:block" />}
                <div className="min-w-0 flex-1">
                  <h2 className={cn("text-[20px] font-bold", NAVY)}>
                    Module {m.number}: {m.title}
                  </h2>
                  {done ? (
                    <>
                      <p className="text-[16px] text-[#1f2f5c]">Completed on {touched ? formatDate(touched) : "—"}</p>
                      <p className="mt-2 text-[16px] text-[#1f2f5c]">Great job! You have completed this module.</p>
                    </>
                  ) : (
                    <>
                      <p className="text-[16px] text-[#3d4b6b]">{m.subtitle}</p>
                      <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[15px] text-[#3d4b6b]">
                        <span className="flex items-center gap-1.5">
                          <FileText className="h-5 w-5" /> {m.lessons.length} Lessons
                        </span>
                        <span className="flex items-center gap-1.5">
                          <BarChart3 className="h-5 w-5 text-[#1a3fb8]" strokeWidth={3} /> {m.level}
                        </span>
                      </p>
                    </>
                  )}
                </div>
                <div className="md:w-60">
                  <div className="flex items-center gap-3">
                    <div className="h-3 flex-1 overflow-hidden rounded-full bg-[#e5eaf2]">
                      <div className="h-full rounded-full bg-[#16a34a]" style={{ width: `${mp.percent}%` }} />
                    </div>
                    <span className={cn("text-[15px] font-medium", NAVY)}>{mp.percent}%</span>
                  </div>
                  {state === "locked" ? (
                    <button type="button" disabled title="Complete the previous module to unlock" className="mt-3 flex h-12 w-40 items-center justify-center gap-2 rounded-md bg-[#e5e8ef] text-[16px] font-medium text-[#1f2f5c]">
                      <Lock className="h-5 w-5 fill-current" /> Locked
                    </button>
                  ) : (
                    <Link
                      href={learnerHref.mod(course.id, m.id)}
                      className={cn(done ? "mt-3 inline-flex h-12 items-center gap-2 rounded-md bg-[#d4efdf] px-6 text-[16px] font-medium text-[#166534] hover:bg-[#c5e8d4]" : cn(BTN_PRIMARY, "mt-3 h-12 px-6 text-[16px]"))}
                    >
                      {done ? "Review Module" : state === "in_progress" ? "Continue Module" : "Start Module"} <ChevronRight className="h-5 w-5" />
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <aside className="flex flex-col gap-5">
          <div className="flex h-11 items-stretch overflow-hidden rounded-md border border-[#cfd8e8] bg-white">
            <span className="flex items-center border-r border-[#e3e9f5] px-4 text-[15px] text-[#1f2f5c]">Sort by</span>
            <label className="relative flex-1">
              <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort modules" className="h-full w-full appearance-none bg-transparent px-4 text-[15px] text-[#0d1b52] focus:outline-none">
                <option value="accessed">Last Accessed</option>
                <option value="order">Module Order</option>
                <option value="progress">Progress</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[#3d4b6b]" />
            </label>
          </div>
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Overall Progress</h2>
            <div className="mt-3 flex items-center gap-4">
              <Ring value={p.percent} size={120} stroke={13}>
                <span className={cn("text-2xl font-bold", NAVY)}>{p.percent}%</span>
              </Ring>
              <ul className="space-y-2.5 whitespace-nowrap text-[15px] text-[#1f2f5c]">
                <li className="flex items-center gap-2">
                  <Layers className="h-5 w-5 text-[#1a5cff]" />
                  <strong>
                    {p.modulesCompleted} / {p.totalModules}
                  </strong>{" "}
                  Modules
                </li>
                <li className="flex items-center gap-2">
                  <List className="h-5 w-5 text-[#1a5cff]" />
                  <strong>
                    {p.completedLessons} / {p.totalLessons}
                  </strong>{" "}
                  Lessons
                </li>
                <li className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-[#1a5cff]" />
                  <strong>
                    {quizzesPassed} / {allQuizzes.length}
                  </strong>{" "}
                  Quizzes
                </li>
                <li className="flex items-center gap-2">
                  <ClipboardCheck className="h-5 w-5 text-[#1a5cff]" />
                  <strong>
                    {p.assignmentsSubmitted} / {p.totalAssignments}
                  </strong>{" "}
                  Assignments
                </li>
              </ul>
            </div>
          </section>
          <section className={cn(CARD, "p-5")}>
            <div className="flex items-center justify-between">
              <h2 className={cn("text-xl font-bold", NAVY)}>Recent Activity</h2>
              {activity.length > 0 && (
                <button type="button" onClick={() => setAllActivity(true)} className="text-[16px] font-medium text-[#1a3fb8] hover:underline">
                  View All
                </button>
              )}
            </div>
            {activity.length === 0 ? <p className="mt-3 text-sm text-[#4b5a7a]">No activity yet — start your first lesson!</p> : <ActivityList items={activity.slice(0, 4)} />}
          </section>
          <NeedHelp />
        </aside>
      </div>
      {allActivity && (
        <Modal title="All Activity" onClose={() => setAllActivity(false)} wide>
          <ActivityList items={activity} />
        </Modal>
      )}
    </SharedShell>
  );
}

function ActivityList({ items }: { items: { at: string; text: string; kind: string }[] }) {
  return (
    <ul className="mt-4 space-y-4">
      {items.map((a, i) => (
        <li key={`${a.at}-${i}`} className="flex gap-4">
          {a.kind === "module" ? (
            <span className="mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-full bg-[#16a34a] text-white">
              <Check className="h-4 w-4" strokeWidth={3.2} />
            </span>
          ) : a.kind === "lesson" ? (
            <span className="mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-full border-2 border-[#1f3a9f] text-[#1f3a9f]">
              <Play className="ml-px h-3 w-3 fill-current" strokeWidth={2.5} />
            </span>
          ) : (
            <FileText className="mt-0.5 h-6 w-6 flex-none text-[#1f3a9f]" />
          )}
          <span className="min-w-0">
            <span className="block text-[16px] leading-snug text-[#16245a]">{a.text}</span>
            <span className="mt-0.5 block text-[15px] text-[#4b5f8a]">{formatDate(a.at)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

