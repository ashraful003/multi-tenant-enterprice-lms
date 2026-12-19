"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, Clock, Lock, Play, RefreshCw, Search, XCircle } from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import { CalendarSolid, DocumentSolid, ExamSolid, TrophySolid } from "@/components/layout/learner/LearnerIcons";
import { Crumbs } from "@/components/learner/kit";
import { formatDateTime, formatDuration } from "@/lib/learner/progress";
import { cn } from "@/lib/utils";

export interface ExamRow {
  id: string;
  quizId: string;
  courseId: string;
  courseTitle: string;
  moduleId?: string;
  moduleLabel: string;
  instructor: string;
  title: string;
  summary: string;
  category: "final_exam" | "module_quiz" | "lesson_quiz";
  categoryLabel: string;
  questionType: string;
  questionCount: number;
  timeLimitMinutes: number;
  passingPercent: number;
  scheduledLabel: string;
  countdownLabel?: string;
  unlocked: boolean;
  lockedReason?: string;
  lessonsDone: number;
  lessonsTotal: number;
  quizHref: string;
  resultHref: string;
  moduleHref: string;
  canRetake: boolean;
  attemptsCount: number;
  bestPercent: number | null;
  latestAttempt: {
    correct: number;
    total: number;
    percent: number;
    passed: boolean;
    timeTakenSeconds: number;
    submittedAt: string;
  } | null;
}

type StatusFilter = "all" | "upcoming" | "completed";
type KindFilter = "all" | "final_exam" | "module_quiz" | "lesson_quiz";

const NAVY = "text-[#0d1b52]";

export function MyExams({ rows }: { rows: ExamRow[] }) {
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [query, setQuery] = useState("");

  const completedRows = rows.filter((r) => r.latestAttempt !== null);
  const passedCount = rows.filter((r) => r.latestAttempt?.passed).length;
  const upcomingCount = rows.length - completedRows.length;
  const avgScore = completedRows.length
    ? Math.round(completedRows.reduce((sum, r) => sum + (r.bestPercent ?? r.latestAttempt!.percent), 0) / completedRows.length)
    : 0;

  const counts: Record<StatusFilter, number> = {
    all: rows.length,
    upcoming: upcomingCount,
    completed: completedRows.length,
  };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter === "upcoming" && r.latestAttempt !== null) return false;
      if (filter === "completed" && r.latestAttempt === null) return false;
      if (kindFilter !== "all" && r.category !== kindFilter) return false;
      return !q || `${r.title} ${r.courseTitle} ${r.moduleLabel} ${r.instructor} ${r.categoryLabel}`.toLowerCase().includes(q);
    });
  }, [rows, filter, kindFilter, query]);

  const stats = [
    {
      label: "Total Exams & Quizzes",
      value: rows.length,
      icon: <ExamSolid className="h-6 w-6" />,
      tone: "bg-[#e3ecfd] text-[#1a5cff]",
    },
    {
      label: "Upcoming",
      value: upcomingCount,
      icon: <Clock className="h-6 w-6" strokeWidth={2.4} />,
      tone: "bg-[#fff4d6] text-[#d98a00]",
    },
    {
      label: "Passed",
      value: passedCount,
      icon: <CheckCircle2 className="h-6 w-6" strokeWidth={2.4} />,
      tone: "bg-[#dcf5e6] text-[#15803d]",
    },
    {
      label: "Average Best Score",
      value: completedRows.length ? `${avgScore}%` : "—",
      icon: <TrophySolid className="h-6 w-6" />,
      tone: "bg-[#f1e8ff] text-[#7c3aed]",
    },
  ];

  return (
    <SharedShell>
      <div>
        <Crumbs items={[{ label: "Learner Web", href: "/learn" }, { label: "My Exams" }]} />
        <h1 className={cn("mt-2 text-[32px] font-extrabold leading-tight tracking-tight", NAVY)}>My Exams</h1>
        <p className="mt-1 text-base text-[#4b5a7a]">Upcoming and completed exams and quizzes across your enrolled courses.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="flex items-center gap-4 rounded-lg border border-[#e3e9f5] bg-white p-4 shadow-[0_1px_3px_rgba(13,27,82,0.05)]">
            <span className={cn("flex h-12 w-12 flex-none items-center justify-center rounded-full", stat.tone)}>{stat.icon}</span>
            <span className="min-w-0">
              <span className={cn("block text-2xl font-bold", NAVY)}>{stat.value}</span>
              <span className="block truncate text-sm text-[#4b5a7a]">{stat.label}</span>
            </span>
          </div>
        ))}
      </div>

      <section className="rounded-lg border border-[#e3e9f5] bg-white shadow-[0_1px_3px_rgba(13,27,82,0.05)]">
        <div className="flex flex-col gap-3 border-b border-[#e9eef7] p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex gap-1 rounded-lg bg-[#f3f6fb] p-1" role="tablist" aria-label="Filter exams by status">
              {(["all", "upcoming", "completed"] as StatusFilter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  role="tab"
                  aria-selected={filter === f}
                  onClick={() => setFilter(f)}
                  className={cn(
                    "rounded-md px-4 py-1.5 text-sm font-medium capitalize",
                    filter === f ? "bg-white text-[#1a3fb8] shadow-sm" : "text-[#4b5a7a] hover:text-[#0d1b52]",
                  )}
                >
                  {f} <span className="ml-1 text-xs text-[#7a869f]">({counts[f]})</span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5" aria-label="Filter by assessment type">
              {(
                [
                  { id: "all", label: "All Types" },
                  { id: "final_exam", label: "Final Exams" },
                  { id: "module_quiz", label: "Module Quizzes" },
                  { id: "lesson_quiz", label: "Lesson Quizzes" },
                ] as { id: KindFilter; label: string }[]
              ).map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setKindFilter(k.id)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    kindFilter === k.id
                      ? "border-[#1a5cff] bg-[#eef3fd] text-[#1a3fb8]"
                      : "border-[#e3e9f5] bg-white text-[#4b5a7a] hover:bg-[#f8faff]",
                  )}
                >
                  {k.label}
                </button>
              ))}
            </div>
          </div>

          <label className="relative block lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7a869f]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search exams or courses…"
              aria-label="Search exams or courses"
              className="h-10 w-full rounded-md border border-[#cfd8e8] pl-9 pr-3 text-sm text-[#0d1b52] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20"
            />
          </label>
        </div>

        {visible.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-14 text-center">
            <ExamSolid className="h-10 w-10 text-[#9bbcf5]" />
            <p className={cn("font-semibold", NAVY)}>No exams or quizzes found</p>
            <p className="text-sm text-[#4b5a7a]">
              {query
                ? "Try a different search term."
                : filter === "upcoming"
                  ? "You have completed all scheduled exams and quizzes!"
                  : "No completed exams match the selected filters yet."}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#e9eef7]">
            {visible.map((row) => {
              const attempt = row.latestAttempt;
              const passed = attempt?.passed ?? false;
              const primaryHref = attempt ? row.resultHref : row.unlocked ? row.quizHref : row.moduleHref;

              return (
                <li key={row.id} className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center">
                  <span
                    className={cn(
                      "flex h-12 w-12 flex-none items-center justify-center rounded-lg",
                      attempt
                        ? passed
                          ? "bg-[#dcf5e6] text-[#15803d]"
                          : "bg-[#fde6e6] text-[#dc2626]"
                        : row.category === "final_exam"
                          ? "bg-[#efe7fd] text-[#6d28d9]"
                          : "bg-[#e3ecfd] text-[#1a5cff]",
                    )}
                  >
                    <ExamSolid className="h-6 w-6" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={primaryHref} className={cn("text-lg font-bold hover:text-[#1a3fb8]", NAVY)}>
                        {row.title}
                      </Link>
                      <span
                        className={cn(
                          "rounded-md px-2.5 py-0.5 text-xs font-semibold",
                          row.category === "final_exam"
                            ? "bg-[#efe7fd] text-[#6d28d9]"
                            : row.category === "module_quiz"
                              ? "bg-[#e3ecfd] text-[#1a3fb8]"
                              : "bg-[#f3f6fb] text-[#4b5a7a]",
                        )}
                      >
                        {row.categoryLabel}
                      </span>
                      {attempt ? (
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-semibold",
                            passed ? "bg-[#dcf5e6] text-[#15803d]" : "bg-[#fde6e6] text-[#dc2626]",
                          )}
                        >
                          {passed ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                          {passed ? "Passed" : "Needs Retake"}
                        </span>
                      ) : row.unlocked ? (
                        <span className="rounded-md bg-[#fff4d6] px-2.5 py-0.5 text-xs font-semibold text-[#a15c00]">Ready to Take</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#eceef3] px-2.5 py-0.5 text-xs font-semibold text-[#4b5a7a]">
                          <Lock className="h-3 w-3" /> Prerequisite Pending
                        </span>
                      )}
                    </div>

                    <p className="mt-0.5 text-sm text-[#4b5a7a]">
                      {row.courseTitle} <span className="mx-1 text-[#9aa6bd]">•</span> {row.moduleLabel}{" "}
                      <span className="mx-1 text-[#9aa6bd]">•</span> {row.instructor}
                    </p>
                    <p className="mt-1 text-sm text-[#3d4b6b]">{row.summary}</p>

                    <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-[#1f2f5c]">
                      <span className="flex items-center gap-1.5">
                        <CalendarSolid className={cn("h-4 w-4", attempt ? "text-[#5b6479]" : "text-[#1a5cff]")} cutout="#fff" />
                        <span>
                          {row.scheduledLabel}
                          {!attempt && row.countdownLabel && (
                            <span className="ml-1.5 rounded bg-[#fde6e6] px-1.5 py-0.5 text-xs font-semibold text-[#dc2626]">
                              {row.countdownLabel}
                            </span>
                          )}
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <DocumentSolid className="h-4 w-4 text-[#5b6479]" />
                        {row.questionCount} questions ({row.questionType})
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock className="h-4 w-4 text-[#1a5cff]" />
                        {row.timeLimitMinutes} minutes
                      </span>
                      <span className="flex items-center gap-1.5">
                        <TrophySolid className="h-4 w-4 text-[#f0a30a]" />
                        Pass mark: {row.passingPercent}%
                      </span>
                    </div>

                    {attempt ? (
                      <div
                        className={cn(
                          "mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md px-3 py-2 text-sm",
                          passed ? "bg-emerald-50 text-[#1f2f5c]" : "bg-rose-50 text-[#1f2f5c]",
                        )}
                      >
                        {passed ? (
                          <CheckCircle2 className="h-4 w-4 flex-none text-emerald-600" />
                        ) : (
                          <XCircle className="h-4 w-4 flex-none text-rose-600" />
                        )}
                        <span>
                          Score:{" "}
                          <strong className={NAVY}>
                            {attempt.correct}/{attempt.total} ({attempt.percent}%)
                          </strong>
                        </span>
                        {row.bestPercent !== null && row.attemptsCount > 1 && (
                          <>
                            <span className="text-[#9aa6bd]">|</span>
                            <span>
                              Best: <strong className={NAVY}>{row.bestPercent}%</strong> ({row.attemptsCount} attempts)
                            </span>
                          </>
                        )}
                        <span className="text-[#9aa6bd]">|</span>
                        <span>Time: {formatDuration(attempt.timeTakenSeconds)}</span>
                        <span className="text-[#9aa6bd]">|</span>
                        <span>Completed {formatDateTime(attempt.submittedAt)}</span>
                      </div>
                    ) : !row.unlocked && row.lockedReason ? (
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-md bg-[#f3f6fb] px-3 py-2 text-xs text-[#3d4b6b]">
                        <span className="flex items-center gap-1.5">
                          <Lock className="h-3.5 w-3.5 flex-none text-[#5b6479]" />
                          {row.lockedReason}
                        </span>
                        <span className="font-semibold text-[#1a3fb8]">
                          {row.lessonsDone}/{row.lessonsTotal} lessons completed
                        </span>
                      </div>
                    ) : null}
                  </div>

                  <div className="flex flex-none flex-wrap items-center gap-2.5 lg:flex-col lg:items-stretch">
                    {attempt ? (
                      <>
                        <Link
                          href={row.resultHref}
                          className="flex h-10 items-center justify-center gap-2 rounded-md border border-[#1a5cff] bg-white px-5 text-sm font-medium text-[#1a3fb8] hover:bg-[#eef3ff]"
                        >
                          View Result <ArrowRight className="h-4 w-4" />
                        </Link>
                        {row.canRetake && (
                          <Link
                            href={row.quizHref}
                            className="flex h-9 items-center justify-center gap-1.5 rounded-md bg-[#eef3fd] px-4 text-xs font-medium text-[#1a3fb8] hover:bg-[#e2eafc]"
                          >
                            <RefreshCw className="h-3.5 w-3.5" /> Retake
                          </Link>
                        )}
                      </>
                    ) : row.unlocked ? (
                      <Link
                        href={row.quizHref}
                        className="flex h-10 items-center justify-center gap-2 rounded-md bg-[#1a5cff] px-5 text-sm font-medium text-white hover:bg-[#1450e6]"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        {row.category === "final_exam" ? "Start Exam" : "Start Quiz"}
                      </Link>
                    ) : (
                      <Link
                        href={row.moduleHref}
                        className="flex h-10 items-center justify-center gap-2 rounded-md border border-[#dbe5f7] bg-[#eef3fd] px-5 text-sm font-medium text-[#1a3fb8] hover:bg-[#e2eafc]"
                      >
                        <BookOpen className="h-4 w-4" /> Go to Module
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </SharedShell>
  );
}
