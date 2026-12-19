"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, FileText, Paperclip, Search, UploadCloud } from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import { CalendarSolid, DocumentSolid, TrophySolid } from "@/components/layout/learner/LearnerIcons";
import type { AssignmentSubmission } from "@/lib/assignmentSubmission";
import { cn } from "@/lib/utils";

export interface AssignmentRow {
  href?: string;
  courseId: string;
  courseTitle: string;
  instructor: string;
  assignmentId: string;
  title: string;
  summary: string;
  dueDate: string;
  dueTime: string;
  totalPoints: number;
  type: string;
  submission: AssignmentSubmission | null;
  /** The instructor's verdict on the latest submission. */
  grade?: { status: "Pending" | "Graded" | "Revision"; marks: number | null; total: number; feedback: string } | null;
}

type Filter = "all" | "pending" | "submitted";

const NAVY = "text-[#0d1b52]";

function formatSubmittedAt(sqliteUtc: string) {
  return new Date(`${sqliteUtc.replace(" ", "T")}Z`).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function MyAssignments({ rows }: { rows: AssignmentRow[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const submittedCount = rows.filter((r) => r.submission).length;
  const counts: Record<Filter, number> = { all: rows.length, pending: rows.length - submittedCount, submitted: submittedCount };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter === "pending" && r.submission) return false;
      if (filter === "submitted" && !r.submission) return false;
      return !q || `${r.title} ${r.courseTitle} ${r.instructor}`.toLowerCase().includes(q);
    });
  }, [rows, filter, query]);

  const stats = [
    { label: "Total Assignments", value: rows.length, icon: <DocumentSolid className="h-6 w-6" />, tone: "bg-[#e3ecfd] text-[#1a5cff]" },
    { label: "Pending", value: counts.pending, icon: <Clock className="h-6 w-6" strokeWidth={2.4} />, tone: "bg-[#fff4d6] text-[#d98a00]" },
    { label: "Submitted", value: submittedCount, icon: <CheckCircle2 className="h-6 w-6" strokeWidth={2.4} />, tone: "bg-[#dcf5e6] text-[#15803d]" },
    {
      label: "Awaiting Grade",
      value: submittedCount,
      icon: <TrophySolid className="h-6 w-6" />,
      tone: "bg-[#f1e8ff] text-[#7c3aed]",
    },
  ];

  return (
    <SharedShell>
      <div>
        <h1 className={cn("text-[32px] font-extrabold leading-tight tracking-tight", NAVY)}>My Assignments</h1>
        <p className="mt-1 text-base text-[#4b5a7a]">Track, submit and review your assignments.</p>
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
        <div className="flex flex-col gap-3 border-b border-[#e9eef7] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-1 rounded-lg bg-[#f3f6fb] p-1" role="tablist" aria-label="Filter assignments">
            {(["all", "pending", "submitted"] as Filter[]).map((f) => (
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
          <label className="relative block sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7a869f]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search assignments…"
              aria-label="Search assignments"
              className="h-10 w-full rounded-md border border-[#cfd8e8] pl-9 pr-3 text-sm text-[#0d1b52] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20"
            />
          </label>
        </div>

        {visible.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-14 text-center">
            <FileText className="h-10 w-10 text-[#9bbcf5]" />
            <p className={cn("font-semibold", NAVY)}>No assignments found</p>
            <p className="text-sm text-[#4b5a7a]">
              {query ? "Try a different search." : filter === "pending" ? "You're all caught up — nothing left to submit." : "Nothing submitted yet."}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#e9eef7]">
            {visible.map((row) => {
              const href = row.href ?? `/learn/courses/${row.courseId}/assignments/${row.assignmentId}`;
              const s = row.submission;
              return (
                <li key={`${row.courseId}/${row.assignmentId}`} className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center">
                  <span className="flex h-12 w-12 flex-none items-center justify-center rounded-lg bg-[#e3ecfd] text-[#1a5cff]">
                    <DocumentSolid className="h-6 w-6" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={href} className={cn("text-lg font-bold hover:text-[#1a3fb8]", NAVY)}>
                        {row.title}
                      </Link>
                      <span
                        className={cn(
                          "rounded-md px-2.5 py-0.5 text-xs font-semibold",
                          s ? "bg-[#e3ecfd] text-[#1a3fb8]" : "bg-[#fff4d6] text-[#a15c00]",
                        )}
                      >
                        {s ? "Submitted" : "Pending"}
                      </span>
                      {s && row.grade?.status === "Graded" ? (
                        <span className="rounded-md bg-[#dcf5e6] px-2.5 py-0.5 text-xs font-semibold text-[#15803d]">
                          Graded {row.grade.marks}/{row.grade.total}
                        </span>
                      ) : s && row.grade?.status === "Revision" ? (
                        <span className="rounded-md bg-[#fde8e8] px-2.5 py-0.5 text-xs font-semibold text-[#b91c1c]">Revision requested</span>
                      ) : (
                        s && <span className="rounded-md bg-[#fff4d6] px-2.5 py-0.5 text-xs font-semibold text-[#a15c00]">Pending review</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-sm text-[#4b5a7a]">
                      {row.courseTitle} <span className="mx-1 text-[#9aa6bd]">•</span> {row.instructor}
                    </p>

                    <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-[#1f2f5c]">
                      <span className="flex items-center gap-1.5">
                        <CalendarSolid className="h-4 w-4 text-[#e02424]" cutout="#fff" />
                        <span className={s ? "" : "font-medium text-[#e02424]"}>
                          Due {row.dueDate}, {row.dueTime}
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <TrophySolid className="h-4 w-4 text-[#f0a30a]" />
                        {row.totalPoints} points
                      </span>
                      <span className="flex items-center gap-1.5">
                        <DocumentSolid className="h-4 w-4 text-[#5b6479]" />
                        {row.type}
                      </span>
                    </div>

                    {s && (
                      <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md bg-emerald-50 px-3 py-2 text-sm text-[#1f2f5c]">
                        <CheckCircle2 className="h-4 w-4 flex-none text-emerald-600" />
                        Submitted {formatSubmittedAt(s.submittedAt)}
                        <span className="text-[#9aa6bd]">|</span>
                        {s.kind === "file" ? (
                          <span className="flex min-w-0 items-center gap-1 font-medium">
                            <Paperclip className="h-3.5 w-3.5 flex-none -rotate-45" />
                            <span className="truncate">{s.fileName}</span>
                          </span>
                        ) : (
                          <span className="font-medium">Text submission</span>
                        )}
                      </p>
                    )}
                    {s && row.grade?.feedback && (
                      <p className="mt-2 rounded-md bg-[#eef3fd] px-3 py-2 text-sm text-[#1f2f5c]">
                        <span className="font-semibold text-[#1a3fb8]">Instructor feedback:</span> {row.grade.feedback}
                      </p>
                    )}
                  </div>

                  <Link
                    href={href}
                    className={cn(
                      "flex h-10 flex-none items-center justify-center gap-2 rounded-md px-5 text-sm font-medium",
                      s
                        ? "border border-[#1a5cff] bg-white text-[#1a3fb8] hover:bg-[#eef3ff]"
                        : "bg-[#1a5cff] text-white hover:bg-[#1450e6]",
                    )}
                  >
                    {s ? (
                      <>
                        View Submission <ArrowRight className="h-4 w-4" />
                      </>
                    ) : (
                      <>
                        <UploadCloud className="h-4 w-4" /> Submit Assignment
                      </>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </SharedShell>
  );
}
