"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BarChart3, BookOpen, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, CircleHelp, Clock, Download, FileText, Lightbulb, ListChecks, Lock, MessageSquareText, Play, Target } from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import { getCourse, getModule, learnerHref, registerDynamicCourses, type Course, type Lesson, type Module } from "@/lib/learner/catalog";
import { seedDiscussion } from "@/lib/learner/content";
import {
  bestAttempt,
  isLessonDone,
  lessonState,
  moduleComplete,
  moduleLocked,
  moduleProgress,
  moduleState,
  submissionsFor,
  formatHoursLeft,
  type LearnerSnapshot,
  type LessonState,
} from "@/lib/learner/progress";
import { cn } from "@/lib/utils";
import { ModuleBanner, ModuleTile } from "../art";
import { BTN_PRIMARY, BTN_SOFT, CARD, Crumbs, NAVY, NeedHelp, Pill, ResourceRow } from "../kit";
import { Thread } from "../thread";

export function ModuleScreen({ courseId, moduleId, snap, initialCourse }: { courseId: string; moduleId: string; snap: LearnerSnapshot; initialCourse?: Course }) {
  useEffect(() => {
    if (initialCourse) {
      registerDynamicCourses([initialCourse]);
    }
  }, [initialCourse]);
  const course = initialCourse ?? getCourse(courseId)!;
  const mod = (course && getModule(course, moduleId)) ?? course?.modules?.[0]!;
  return course.moduleLayout === "tabs" ? <ModuleTabsLayout course={course} mod={mod} snap={snap} /> : <ModuleDetailedLayout course={course} mod={mod} snap={snap} />;
}

function crumbs(course: Course, mod: Module, compact = false) {
  return [
    { label: compact ? "LearnerWeb" : "Learner Web", href: "/learn" },
    { label: "My Courses", href: "/learn/courses" },
    { label: course.title, href: learnerHref.course(course.id) },
    { label: `Module ${mod.number}` },
  ];
}

function nextInModule(snap: LearnerSnapshot, course: Course, mod: Module) {
  const lesson = mod.lessons.find((l) => ["current", "available"].includes(lessonState(snap, course, mod, l)) && !isLessonDone(snap, course.id, l.id));
  if (lesson) return { label: lesson.title, href: learnerHref.lesson(course.id, mod.id, lesson.id) };
  if (mod.lessons.every((l) => isLessonDone(snap, course.id, l.id))) {
    if (mod.quiz && !bestAttempt(snap, course.id, mod.quiz.id)?.passed) return { label: mod.quiz.title, href: learnerHref.moduleQuiz(course.id, mod.id) };
    if (mod.assignment && submissionsFor(snap, course.id, mod.assignment.id).length === 0) return { label: mod.assignment.title, href: learnerHref.assignment(course.id, mod.id) };
    return { label: "Module summary", href: learnerHref.moduleComplete(course.id, mod.id) };
  }
  return null;
}

function LockedBanner({ course, mod }: { course: Course; mod: Module }) {
  const prev = course.modules[course.modules.indexOf(mod) - 1];
  return (
    <p role="status" className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-[15px] text-amber-800">
      <Lock className="h-5 w-5 flex-none" />
      This module unlocks after you complete{" "}
      <Link href={learnerHref.mod(course.id, prev.id)} className="font-semibold underline">
        Module {prev.number}: {prev.title}
      </Link>
      .
    </p>
  );
}

function ModuleDetailedLayout({ course, mod, snap }: { course: Course; mod: Module; snap: LearnerSnapshot }) {
  const [tab, setTab] = useState<"lessons" | "overview" | "resources" | "discussion">("lessons");
  const [discussionCount, setDiscussionCount] = useState<number | null>(null);
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t === "lessons" || t === "overview" || t === "resources" || t === "discussion") setTab(t);
  }, []);
  // show the Discussion count on the tab right away (the thread refreshes it once opened)
  useEffect(() => {
    let live = true;
    fetch(`/api/learner/posts?key=${encodeURIComponent(`${course.id}~${mod.id}`)}&kind=discussion`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { posts: [] }))
      .then((j: { posts?: unknown[] }) => live && setDiscussionCount((c) => c ?? (j.posts?.length ?? 0) + seedDiscussion.length))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [course.id, mod.id]);
  const index = course.modules.indexOf(mod);
  const prev = course.modules[index - 1];
  const next = course.modules[index + 1];
  const locked = moduleLocked(snap, course, mod);
  const mp = moduleProgress(snap, course, mod);
  const state = moduleState(snap, course, mod);
  const nextLocked = next ? moduleLocked(snap, course, next) : true;

  return (
    <SharedShell>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <Crumbs items={crumbs(course, mod)} />
          <h1 className={cn("mt-2 text-[32px] font-extrabold leading-tight tracking-tight", NAVY)}>
            Module {mod.number}: {mod.title}
          </h1>
          <p className="mt-1 text-[17px] text-[#1a3fb8]">{mod.subtitle}</p>
        </div>
        <div className="flex flex-none gap-3">
          <NavButton href={prev ? learnerHref.mod(course.id, prev.id) : undefined} dir="prev" label="Previous Module" />
          <NavButton href={next && !nextLocked ? learnerHref.mod(course.id, next.id) : undefined} dir="next" label="Next Module" title={next && nextLocked ? "Complete this module to unlock the next one" : undefined} />
        </div>
      </div>

      {locked && <LockedBanner course={course} mod={mod} />}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_356px]">
        <div className="flex min-w-0 flex-col gap-5">
          <section className={cn(CARD, "grid gap-5 p-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]")}>
            <ModuleBanner lines={mod.artLines} className="aspect-[16/7.6]" />
            <dl className="grid content-center gap-y-5 text-[15px]">
              {[
                { icon: <BookOpen className="h-5 w-5" />, label: "Module Type", value: mod.type },
                { icon: <ListChecks className="h-5 w-5" />, label: "Total Lessons", value: `${mod.lessons.length} Lessons` },
                { icon: <Clock className="h-5 w-5" />, label: "Estimated Time", value: `${mod.estimatedHours} hours` },
                { icon: <CheckCircle2 className="h-5 w-5" />, label: "Completion", value: `${mp.done} of ${mp.total} lessons` },
              ].map((r) => (
                <div key={r.label} className="flex items-center gap-3">
                  <dt className="flex w-40 flex-none items-center gap-3 text-[#3d4b6b]">
                    <span className="text-[#3d4b6b]">{r.icon}</span>
                    {r.label}
                  </dt>
                  <dd className="text-[#1f2f5c]">{r.value}</dd>
                </div>
              ))}
              <div className="flex items-center gap-3">
                <dt className="flex w-40 flex-none items-center gap-3 text-[#3d4b6b]">
                  <Target className="h-5 w-5" /> Status
                </dt>
                <dd>
                  <ModuleStatePill state={state} />
                </dd>
              </div>
            </dl>
          </section>

          <section className={cn(CARD, "p-4 sm:p-5")}>
            <div className="flex overflow-x-auto border-b border-[#eef2f8]" role="tablist">
              {[
                { id: "lessons" as const, label: `Lessons (${mod.lessons.length})` },
                { id: "overview" as const, label: "Overview" },
                { id: "resources" as const, label: `Resources (${mod.resources.length})` },
                { id: "discussion" as const, label: `Discussion${discussionCount !== null ? ` (${discussionCount})` : ""}` },
              ].map((t) => (
                <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={cn("whitespace-nowrap border-b-[3px] px-6 py-3 text-[16px]", tab === t.id ? "border-[#1a5cff] font-semibold text-[#1a3fb8]" : "border-transparent font-medium text-[#3d4b6b] hover:text-[#0d1b52]")}>
                  {t.label}
                </button>
              ))}
            </div>

            {tab === "lessons" && (
              <ul className="mt-2 space-y-1 divide-y divide-[#eef2f8]">
                {mod.lessons.map((l, i) => (
                  <LessonRow key={l.id} course={course} mod={mod} lesson={l} index={i + 1} state={lessonState(snap, course, mod, l)} />
                ))}
                {mod.quiz && <ExtraRow href={learnerHref.moduleQuiz(course.id, mod.id)} title={mod.quiz.title} subtitle={`${mod.quiz.questions.length} questions · pass with ${mod.quiz.passingPercent}%`} status={quizStatus(snap, course, mod)} index={mod.lessons.length + 1} />}
                {mod.assignment && <ExtraRow href={learnerHref.assignment(course.id, mod.id)} title={mod.assignment.title} subtitle={mod.assignment.subtitle} status={submissionsFor(snap, course.id, mod.assignment.id).length ? "done" : locked ? "locked" : "open"} index={mod.lessons.length + (mod.quiz ? 2 : 1)} />}
              </ul>
            )}
            {tab === "overview" && (
              <div className="space-y-5 pt-4 text-[16px] text-[#1f2f5c]">
                <p className="leading-relaxed">{mod.subtitle}</p>
                <div>
                  <h3 className={cn("text-lg font-bold", NAVY)}>In this module you will</h3>
                  <ul className="mt-2 space-y-1.5">
                    {mod.objectives.map((o) => (
                      <li key={o} className="flex items-center gap-3">
                        <CheckCircle2 className="h-5 w-5 flex-none fill-[#16a34a] text-white" />
                        {o}
                      </li>
                    ))}
                  </ul>
                </div>
                <p className="text-sm text-[#4b5a7a]">
                  Target completion date: <strong className={NAVY}>{mod.targetDate}</strong> · {mod.lessons.length} lessons · about {mod.estimatedHours} hours
                </p>
              </div>
            )}
            {tab === "resources" && (
              <ul className="mt-3 space-y-1">
                {mod.resources.map((r) => (
                  <ResourceRow key={r.id} id={r.id} name={r.name} format={r.format} />
                ))}
              </ul>
            )}
            {tab === "discussion" && (
              <div className="pt-4">
                <Thread threadKey={`${course.id}~${mod.id}`} kind="discussion" onCount={setDiscussionCount} />
              </div>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-5">
          <section className={cn(CARD, "p-5")}>
            <div className="flex items-center justify-between">
              <h2 className={cn("text-lg font-bold", NAVY)}>Module Progress</h2>
              <span className={cn("text-lg font-semibold", NAVY)}>{mp.percent}%</span>
            </div>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-[#e5eaf2]">
              <div className="h-full rounded-full bg-[#16a34a]" style={{ width: `${mp.percent}%` }} />
            </div>
            <p className="mt-2 text-[15px] text-[#15803d]">
              {mp.done} of {mp.total} lessons completed
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="flex items-center gap-3 rounded-lg bg-[#f3f7fd] p-3">
                <Clock className="h-7 w-7 flex-none text-[#1a5cff]" />
                <span>
                  <span className={cn("block text-[15px] font-medium", NAVY)}>{mp.minutesLeft ? formatHoursLeft(mp.minutesLeft) : "Done"}</span>
                  <span className="block text-xs text-[#4b5a7a]">Estimated time</span>
                </span>
              </div>
              <div className="flex items-center gap-3 rounded-lg bg-[#f3f7fd] p-3">
                <CalendarDays className="h-7 w-7 flex-none text-[#1a5cff]" />
                <span>
                  <span className={cn("block text-[15px] font-medium", NAVY)}>{mod.targetDate}</span>
                  <span className="block text-xs text-[#4b5a7a]">Target date</span>
                </span>
              </div>
            </div>
          </section>

          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Learning Objectives</h2>
            <ul className="mt-3 space-y-2.5 text-[15px] text-[#1f2f5c]">
              {mod.objectives.map((o) => (
                <li key={o} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 flex-none fill-[#16a34a] text-white" />
                  {o}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex gap-3 rounded-lg bg-[#eef3fd] p-4">
              <Lightbulb className="h-7 w-7 flex-none fill-[#1a5cff] text-[#1a5cff]" />
              <div>
                <p className={cn("font-bold", NAVY)}>Pro Tip</p>
                <p className="text-sm text-[#3d4b6b]">{mod.proTip}</p>
              </div>
            </div>
          </section>

          <section className={cn(CARD, "p-5")}>
            <div className="flex items-center justify-between">
              <h2 className={cn("text-lg font-bold", NAVY)}>Module Resources</h2>
              <button type="button" onClick={() => setTab("resources")} className="text-sm font-medium text-[#1a3fb8] underline">
                View All
              </button>
            </div>
            <ul className="mt-2 space-y-0.5">
              {mod.resources.map((r) => (
                <ResourceRow key={r.id} id={r.id} name={r.name} format={r.format} compact />
              ))}
            </ul>
            <button type="button" onClick={() => setTab("discussion")} className={cn(BTN_SOFT, "mt-4 h-12 w-full justify-between text-[16px]")}>
              <span className="flex items-center gap-3">
                <MessageSquareText className="h-5 w-5 fill-[#1a5cff] text-white" /> Join Discussion
              </span>
              <ChevronRight className="h-5 w-5" />
            </button>
          </section>
        </aside>
      </div>
    </SharedShell>
  );
}

function quizStatus(snap: LearnerSnapshot, course: Course, mod: Module): "done" | "open" | "locked" {
  if (!mod.quiz) return "locked";
  if (bestAttempt(snap, course.id, mod.quiz.id)?.passed) return "done";
  return mod.lessons.every((l) => isLessonDone(snap, course.id, l.id)) && !moduleLocked(snap, course, mod) ? "open" : "locked";
}

function ModuleStatePill({ state }: { state: ReturnType<typeof moduleState> }) {
  if (state === "completed") return <Pill tone="green">Completed</Pill>;
  if (state === "in_progress") return <Pill tone="green">In Progress</Pill>;
  if (state === "locked") return <Pill tone="gray">Locked</Pill>;
  return <Pill tone="blue">Not Started</Pill>;
}

function NavButton({ href, dir, label, title }: { href?: string; dir: "prev" | "next"; label: string; title?: string }) {
  const content = (
    <>
      {dir === "prev" && <ChevronLeft className="h-5 w-5" />}
      {label}
      {dir === "next" && <ChevronRight className="h-5 w-5" />}
    </>
  );
  const cls = cn(BTN_SOFT, "h-12 px-5 text-[16px]");
  return href ? (
    <Link href={href} className={cls}>
      {content}
    </Link>
  ) : (
    <button type="button" disabled className={cls} title={title}>
      {content}
    </button>
  );
}

/** Solid padlock: filled body with a keyhole and an open-stroke shackle (lucide's filled Lock blobs the shackle). */
function PadlockGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M7.5 10.5V7.5a4.5 4.5 0 0 1 9 0v3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="4.5" y="10" width="15" height="11" rx="2.5" fill="currentColor" />
      <circle cx="12" cy="15.5" r="1.6" fill="#fff" />
    </svg>
  );
}

function LessonIcon({ lesson, state }: { lesson: Lesson; state: LessonState }) {
  if (state === "locked")
    return (
      <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-[#ece7fb] text-[#312e81]">
        <PadlockGlyph className="h-6 w-6" />
      </span>
    );
  if (lesson.kind === "assignment")
    return (
      <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-[#fdeeee] text-[#dc2626]">
        <FileText className="h-6 w-6 fill-current text-[#dc2626] [&>path]:stroke-white" />
      </span>
    );
  if (lesson.kind === "reading" || lesson.kind === "quiz")
    return (
      <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-[#ece7fb] text-[#7c3aed]">
        <FileText className="h-6 w-6 fill-current text-[#7c3aed] [&>path]:stroke-white" />
      </span>
    );
  return (
    <span className={cn("flex h-12 w-12 flex-none items-center justify-center rounded-full", state === "current" ? "bg-[#dbe5f7] text-[#1a5cff]" : "bg-[#dcf5e6] text-[#16a34a]")}>
      <Play className="ml-0.5 h-6 w-6 fill-current" />
    </span>
  );
}

function LessonRow({ course, mod, lesson, index, state }: { course: Course; mod: Module; lesson: Lesson; index: number; state: LessonState }) {
  const href = lesson.kind === "assignment" ? learnerHref.assignment(course.id, mod.id) : learnerHref.lesson(course.id, mod.id, lesson.id);
  const inner = (
    <>
      <span className="w-6 text-center text-[16px] text-[#1f2f5c]">{index}</span>
      <LessonIcon lesson={lesson} state={state} />
      <span className="min-w-0 flex-1">
        <span className={cn("block text-[16px] font-bold", NAVY)}>
          {lesson.number} {lesson.title}
        </span>
        <span className="block text-[15px] text-[#3d4b6b]">{lesson.subtitle}</span>
      </span>
      <span className="hidden w-24 items-center gap-2 text-[15px] text-[#3d4b6b] sm:flex">
        <CalendarDays className="h-4 w-4" />
        {lesson.durationLabel}
      </span>
      <span className="w-32 flex-none">
        {state === "completed" && (
          <Pill tone="green" className="w-full justify-center py-2">
            <CheckCircle2 className="h-5 w-5 fill-[#16a34a] text-white" /> Completed
          </Pill>
        )}
        {state === "current" && <span className={cn(BTN_PRIMARY, "h-10 w-full text-[15px]")}>Continue</span>}
        {state === "locked" && (
          <Pill tone="gray" className="w-full justify-center py-2">
            <PadlockGlyph className="h-4 w-4" /> Locked
          </Pill>
        )}
        {state === "available" && (
          <Pill tone="gray" className="w-full justify-center py-2">
            <Clock className="h-4 w-4" strokeWidth={2.4} /> Not Started
          </Pill>
        )}
      </span>
      <ChevronRight className="h-5 w-5 flex-none text-[#1a5cff]" strokeWidth={2.4} />
    </>
  );
  const cls = cn("flex items-center gap-4 rounded-xl px-3 py-4 transition-colors", state === "current" ? "bg-[#e9f1fe] ring-1 ring-[#d3e1fb]" : "hover:bg-[#f7f9fe]");
  return (
    <li>
      {state === "locked" ? (
        <div className={cn(cls, "cursor-not-allowed")} title="Complete the previous lesson to unlock">
          {inner}
        </div>
      ) : (
        <Link href={href} className={cls}>
          {inner}
        </Link>
      )}
    </li>
  );
}

function ExtraRow({ href, title, subtitle, status, index }: { href: string; title: string; subtitle: string; status: "done" | "open" | "locked"; index: number }) {
  const inner = (
    <>
      <span className="w-6 text-center text-[16px] text-[#1f2f5c]">{index}</span>
      <span className={cn("flex h-12 w-12 flex-none items-center justify-center rounded-full", status === "locked" ? "bg-[#ece7fb] text-[#312e81]" : "bg-[#fde6e6] text-[#ef4444]")}>
        {status === "locked" ? <Lock className="h-6 w-6 fill-current" /> : <FileText className="h-6 w-6" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block text-[16px] font-bold", NAVY)}>{title}</span>
        <span className="block text-[15px] text-[#3d4b6b]">{subtitle}</span>
      </span>
      <span className="w-32 flex-none">
        {status === "done" && (
          <Pill tone="green" className="w-full justify-center py-2">
            <CheckCircle2 className="h-5 w-5 fill-[#16a34a] text-white" /> Completed
          </Pill>
        )}
        {status === "open" && <span className={cn(BTN_PRIMARY, "h-10 w-full text-[15px]")}>Open</span>}
        {status === "locked" && (
          <Pill tone="gray" className="w-full justify-center py-2">
            <Lock className="h-4 w-4 fill-current" /> Locked
          </Pill>
        )}
      </span>
      <ChevronRight className={cn("h-5 w-5 flex-none", status === "locked" ? "text-[#9aa6bd]" : "text-[#1a5cff]")} />
    </>
  );
  return <li>{status === "locked" ? <div className="flex cursor-not-allowed items-center gap-4 px-2 py-4">{inner}</div> : <Link href={href} className="flex items-center gap-4 px-2 py-4 hover:bg-[#f8faff]">{inner}</Link>}</li>;
}

function ModuleTabsLayout({ course, mod, snap }: { course: Course; mod: Module; snap: LearnerSnapshot }) {
  const [tab, setTab] = useState<"lessons" | "quiz" | "assignment" | "resources">("lessons");
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t === "lessons" || t === "quiz" || t === "assignment" || t === "resources") setTab(t);
  }, []);
  const index = course.modules.indexOf(mod);
  const prev = course.modules[index - 1];
  const next = course.modules[index + 1];
  const locked = moduleLocked(snap, course, mod);
  const mp = moduleProgress(snap, course, mod);
  const continueTo = locked ? null : nextInModule(snap, course, mod);
  const lessonsDone = mp.done === mp.total;
  const quiz = mod.quiz;
  const quizBest = quiz ? bestAttempt(snap, course.id, quiz.id) : null;
  const subs = mod.assignment ? submissionsFor(snap, course.id, mod.assignment.id) : [];
  const complete = moduleComplete(snap, course, mod);

  const footerNext = quiz
    ? { label: "Go to Quiz", href: learnerHref.moduleQuiz(course.id, mod.id), enabled: lessonsDone && !locked, hint: "Finish all lessons to unlock the quiz" }
    : mod.assignment
      ? { label: "Go to Assignment", href: learnerHref.assignment(course.id, mod.id), enabled: !locked, hint: "" }
      : next
        ? { label: `Go to Module ${next.number}`, href: learnerHref.mod(course.id, next.id), enabled: complete, hint: "Complete this module first" }
        : { label: "Module Summary", href: learnerHref.moduleComplete(course.id, mod.id), enabled: complete, hint: "Complete this module first" };

  return (
    <SharedShell>
      <Crumbs items={crumbs(course, mod, true)} />
      {locked && <LockedBanner course={course} mod={mod} />}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_368px]">
        <div className="flex min-w-0 flex-col gap-5">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <ModuleTile art={mod.art} className="h-[118px] w-[118px] text-[28px]" />
            <div className="min-w-0 flex-1">
              <h1 className={cn("text-[32px] font-extrabold leading-tight tracking-tight", NAVY)}>
                Module {mod.number}: {mod.title}
              </h1>
              <p className="mt-1 text-[18px] text-[#1f2f5c]">{mod.subtitle}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-[15px] text-[#3d4b6b]">
                <span className="flex items-center gap-2">
                  <FileText className="h-5 w-5" /> {mod.lessons.length} Lessons
                </span>
                <span className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-[#1a3fb8]" /> {mod.level}
                </span>
                <span className="flex items-center gap-2">
                  <Clock className="h-5 w-5" /> Approx. {mod.estimatedHours} hours
                </span>
              </div>
            </div>
            {continueTo && (
              <Link href={continueTo.href} className={cn(BTN_PRIMARY, "h-12 flex-none self-start px-6 text-[16px] sm:self-end")}>
                Continue Module <ChevronRight className="h-5 w-5" />
              </Link>
            )}
          </div>

          <div className="flex flex-wrap gap-2" role="tablist">
            {[
              { id: "lessons" as const, label: "Lessons" },
              { id: "quiz" as const, label: "Quiz" },
              { id: "assignment" as const, label: "Assignment" },
              { id: "resources" as const, label: "Resources" },
            ].map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={cn("h-12 rounded-md border px-6 text-[16px] font-medium", tab === t.id ? "border-[#1a5cff] bg-[#1a5cff] text-white" : "border-[#e3e9f5] bg-white text-[#1f2f5c] hover:bg-[#f3f7ff]")}>
                {t.label}
              </button>
            ))}
          </div>

          <section className={cn(CARD, "p-4 sm:p-5")}>
            {tab === "lessons" && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className={cn("text-xl font-bold", NAVY)}>Lesson List</h2>
                  <div className="flex items-center gap-3 text-[15px] text-[#1f2f5c]">
                    Progress: {mp.done} / {mp.total} lessons
                    <div className="h-2 w-28 overflow-hidden rounded-full bg-[#e5eaf2]">
                      <div className="h-full rounded-full bg-[#16a34a]" style={{ width: `${mp.percent}%` }} />
                    </div>
                    {mp.percent}%
                  </div>
                </div>
                <ul className="mt-4 space-y-3">
                  {mod.lessons.map((l, i) => {
                    const st = lessonState(snap, course, mod, l);
                    const href = learnerHref.lesson(course.id, mod.id, l.id);
                    const body = (
                      <>
                        <span className={cn("flex h-10 w-10 flex-none items-center justify-center rounded-full", st === "locked" ? "text-[#312e81]" : st === "completed" ? "bg-[#dcf5e6] text-[#16a34a]" : "bg-[#1a5cff] text-white")}>
                          {st === "locked" ? <Lock className="h-6 w-6 fill-current" /> : st === "completed" ? <CheckCircle2 className="h-6 w-6" /> : <Play className="ml-0.5 h-5 w-5 fill-current" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={cn("block text-[16px] font-bold", NAVY)}>
                            {i + 1}. {l.title}
                          </span>
                          <span className="block text-[15px] text-[#3d4b6b]">{l.subtitle}</span>
                        </span>
                        <span className="flex w-20 flex-none items-center gap-2 text-[15px] text-[#1f2f5c]">
                          <Clock className="h-5 w-5" /> {l.minutes} min
                        </span>
                        <span className="w-36 flex-none">
                          {st === "locked" && <span className="flex h-11 w-full items-center justify-center rounded-md bg-[#eceef3] text-[15px] text-[#3d4b6b]">Locked</span>}
                          {st === "completed" && (
                            <span className="flex h-11 w-full items-center justify-center gap-1.5 rounded-md bg-[#dcf5e6] text-[15px] font-medium text-[#15803d]">
                              <CheckCircle2 className="h-4 w-4" /> Completed
                            </span>
                          )}
                          {(st === "current" || st === "available") && <span className={cn(BTN_PRIMARY, "h-11 w-full text-[15px]")}>{st === "current" ? (mp.done === 0 && i === 0 ? "Start Lesson" : "Continue") : "Start Lesson"}</span>}
                        </span>
                      </>
                    );
                    return (
                      <li key={l.id}>
                        {st === "locked" ? (
                          <div className="flex cursor-not-allowed items-center gap-4 rounded-lg border border-[#eef2f8] px-4 py-3" title="Complete the previous lesson to unlock">
                            {body}
                          </div>
                        ) : (
                          <Link href={href} className={cn("flex items-center gap-4 rounded-lg border px-4 py-3", st === "current" ? "border-[#dbe5f7] bg-[#eef3fd]" : "border-[#eef2f8] hover:bg-[#f8faff]")}>
                            {body}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </>
            )}

            {tab === "quiz" &&
              (quiz ? (
                <div className="space-y-4">
                  <h2 className={cn("text-xl font-bold", NAVY)}>{quiz.title}</h2>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <Fact label="Questions" value={String(quiz.questions.length)} />
                    <Fact label="Time Limit" value={`${quiz.timeLimitMinutes} minutes`} />
                    <Fact label="Passing Score" value={`${quiz.passingPercent}%`} />
                    <Fact label="Best Score" value={quizBest ? `${quizBest.percent}%` : "—"} />
                  </div>
                  {!lessonsDone && <p className="text-sm text-[#b45309]">Finish all {mp.total} lessons to unlock the quiz.</p>}
                  <div className="flex flex-wrap gap-3">
                    {lessonsDone && !locked ? (
                      <Link href={learnerHref.moduleQuiz(course.id, mod.id)} className={cn(BTN_PRIMARY, "h-11 text-[15px]")}>
                        {quizBest ? "Retake Quiz" : "Start Quiz"}
                      </Link>
                    ) : (
                      <button type="button" disabled className={cn(BTN_PRIMARY, "h-11 text-[15px]")}>
                        <Lock className="h-4 w-4" /> Start Quiz
                      </button>
                    )}
                    {quizBest && (
                      <Link href={learnerHref.moduleQuizResult(course.id, mod.id)} className={cn(BTN_SOFT, "h-11 text-[15px]")}>
                        View Result
                      </Link>
                    )}
                  </div>
                </div>
              ) : (
                <p className="py-8 text-center text-sm text-[#4b5a7a]">This module has no quiz.</p>
              ))}

            {tab === "assignment" &&
              (mod.assignment ? (
                <div className="space-y-4">
                  <h2 className={cn("text-xl font-bold", NAVY)}>{mod.assignment.title}</h2>
                  <p className="text-[15px] text-[#3d4b6b]">{mod.assignment.subtitle}</p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <Fact label="Due" value={mod.assignment.dueLabel} />
                    <Fact label="Points" value={String(mod.assignment.points)} />
                    <Fact label="Attempts" value={`${subs.length} / ${mod.assignment.attempts} used`} />
                    <Fact label="Status" value={subs.length ? "Submitted" : "Not Submitted"} />
                  </div>
                  <Link href={learnerHref.assignment(course.id, mod.id)} className={cn(BTN_PRIMARY, "h-11 text-[15px]")}>
                    Open Assignment <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              ) : (
                <p className="py-8 text-center text-sm text-[#4b5a7a]">This module has no assignment.</p>
              ))}

            {tab === "resources" && (
              <ul className="space-y-1">
                {mod.resources.map((r) => (
                  <ResourceRow key={r.id} id={r.id} name={r.name} format={r.format} />
                ))}
              </ul>
            )}
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {prev ? (
              <Link href={learnerHref.mod(course.id, prev.id)} className={cn(BTN_SOFT, "h-14 px-7 text-[17px]")}>
                <ChevronLeft className="h-5 w-5" /> Back to Module {prev.number}
              </Link>
            ) : (
              <Link href={learnerHref.course(course.id)} className={cn(BTN_SOFT, "h-14 px-7 text-[17px]")}>
                <ChevronLeft className="h-5 w-5" /> Back to Course
              </Link>
            )}
            {footerNext.enabled ? (
              <Link href={footerNext.href} className={cn(BTN_PRIMARY, "h-14 px-10 text-[17px]")}>
                {footerNext.label} <ChevronRight className="h-5 w-5" />
              </Link>
            ) : (
              <button type="button" disabled title={footerNext.hint} className={cn(BTN_PRIMARY, "h-14 px-10 text-[17px]")}>
                {footerNext.label} <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>

        <aside className="flex flex-col gap-5">
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Module Progress</h2>
            <div className="mt-3 flex items-center gap-3">
              <div className="h-3 flex-1 overflow-hidden rounded-full bg-[#e5eaf2]">
                <div className="h-full rounded-full bg-[#16a34a]" style={{ width: `${mp.percent}%` }} />
              </div>
              <span className={cn("font-semibold", NAVY)}>{mp.percent}%</span>
            </div>
            <p className="mt-2 text-[15px] text-[#1f2f5c]">
              {mp.done} of {mp.total} lessons completed
            </p>
            {continueTo ? (
              <Link href={continueTo.href} className={cn(BTN_PRIMARY, "mt-4 h-12 w-full text-[16px]")}>
                Continue Learning <ChevronRight className="h-5 w-5" />
              </Link>
            ) : (
              <button type="button" disabled className={cn(BTN_PRIMARY, "mt-4 h-12 w-full text-[16px]")}>
                <Lock className="h-4 w-4" /> Locked
              </button>
            )}
          </section>

          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Module Contents</h2>
            <ul className="mt-2">
              {[
                { icon: <FileText className="h-6 w-6 text-[#1a3fb8]" />, label: `${mod.lessons.length} Lessons`, tab: "lessons" as const },
                { icon: <CircleHelp className="h-6 w-6 text-[#1a5cff]" />, label: `${quiz ? 1 : 0} Quiz`, tab: "quiz" as const },
                { icon: <FileText className="h-6 w-6 text-[#1a3fb8]" />, label: `${mod.assignment ? 1 : 0} Assignment`, tab: "assignment" as const },
                { icon: <Download className="h-6 w-6 text-[#1a5cff]" />, label: "Additional Resources", tab: "resources" as const },
              ].map((c) => (
                <li key={c.label}>
                  <button type="button" onClick={() => setTab(c.tab)} className="flex w-full items-center gap-4 rounded-md px-1 py-2 text-left text-[16px] text-[#1f2f5c] hover:bg-[#f3f7ff]">
                    {c.icon}
                    {c.label}
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Learning Objectives</h2>
            <ul className="mt-3 space-y-2.5 text-[15px] text-[#1f2f5c]">
              {mod.objectives.map((o) => (
                <li key={o} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 flex-none fill-[#16a34a] text-white" />
                  {o}
                </li>
              ))}
            </ul>
          </section>

          <NeedHelp />
        </aside>
      </div>
    </SharedShell>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-[#f3f7fd] p-3">
      <p className="text-xs text-[#4b5a7a]">{label}</p>
      <p className={cn("mt-0.5 font-semibold", NAVY)}>{value}</p>
    </div>
  );
}
