"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudUpload,
  FileText,
  FolderOpen,
  GraduationCap,
  Hash,
  Info,
  Loader2,
  PlayCircle,
  Users,
  X,
} from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import { useSession } from "@/components/providers/SessionProvider";
import { findAssignment, getCourse, learnerHref, type Assignment, type Course, type Module } from "@/lib/learner/catalog";
import { courseProgress, firstName, formatDateTime, moduleLocked, nextStep, quizPassed, submissionsFor, type LearnerSnapshot, type SubmissionSummary } from "@/lib/learner/progress";
import { cn } from "@/lib/utils";
import { ClockDoc, SuccessCheck } from "../art";
import { BTN_PRIMARY, BTN_SOFT, CARD, Crumbs, Modal, NAVY, NeedHelp, Ring, fileHref } from "../kit";
import { Thread } from "../thread";

const COMMENT_MAX = 500;

const sizeLabel = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

function useAssignment(courseId: string, assignmentId: string, initialCourse?: Course, initialAssignment?: Assignment) {
  const course = initialCourse ?? getCourse(courseId)!;
  const found = course ? findAssignment(course, assignmentId) : undefined;
  const mod = found?.mod ?? course?.modules?.find((m) => m.assignment?.id === assignmentId || m.assignment) ?? course?.modules?.[0]!;
  const assignment = initialAssignment ?? found?.assignment ?? mod?.assignment!;
  return { course, mod, assignment };
}

function crumbs(course: Course, mod: Module, assignment: Assignment, tail?: string) {
  const short = assignment.title.split(":")[0];
  return [
    { label: "LearnerWeb", href: "/learn" },
    { label: "My Courses", href: "/learn/courses" },
    { label: course.title, href: learnerHref.course(course.id) },
    { label: `Module ${mod.number}`, href: learnerHref.mod(course.id, mod.id) },
    { label: short, href: tail ? learnerHref.assignment(course.id, mod.id) : undefined },
    ...(tail ? [{ label: tail }] : []),
  ];
}

function UploadCloudSolid({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 48" className={className} aria-hidden="true">
      <path d="M50 44H16C8 44 2 38 2 30.5 2 23.6 7.2 18 14 17.1 16.4 8.4 24.3 2 33.6 2c10.7 0 19.5 8.2 20.3 18.6C59 22 62 26.6 62 32c0 6.6-5.4 12-12 12Z" fill="#1a5cff" />
      <path d="M32 38V20m0 0-8 8m8-8 8 8" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

function ReadingIcon() {
  return (
    <svg viewBox="0 0 28 28" className="h-8 w-8" aria-hidden="true">
      <rect x="5" y="3" width="18" height="22" rx="3.5" fill="#1a5cff" />
      <rect x="9" y="9" width="10" height="2" rx="1" fill="#fff" />
      <rect x="9" y="13" width="10" height="2" rx="1" fill="#fff" />
      <rect x="9" y="17" width="10" height="2" rx="1" fill="#fff" />
    </svg>
  );
}

function VideoIcon() {
  return (
    <svg viewBox="0 0 28 28" className="h-8 w-8" aria-hidden="true">
      <rect x="2" y="5" width="24" height="18" rx="5" fill="#1a5cff" />
      <path d="M12 10v8l7-4Z" fill="#fff" />
    </svg>
  );
}

function CertificateIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-14 w-14 flex-none" aria-hidden="true">
      <rect x="5" y="6" width="32" height="34" rx="4" fill="none" stroke="#1a5cff" strokeWidth="3" />
      <path d="M12 15h18M12 21h18M12 27h9" stroke="#1a5cff" strokeWidth="3" strokeLinecap="round" />
      <circle cx="33" cy="32" r="7" fill="#fff" stroke="#1a5cff" strokeWidth="3" />
      <path d="m29 38-1 8 5-3 5 3-1-8" fill="#1a5cff" />
    </svg>
  );
}

function DocTile({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-none items-center justify-center rounded-2xl bg-[#fde2e4] text-[#c81e3a]", className)} aria-hidden="true">
      <svg viewBox="0 0 24 24" className="h-1/2 w-1/2">
        <path d="M6 2.5h8l5 5V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V4A1.5 1.5 0 0 1 6.5 2.5Z" fill="currentColor" />
        <rect x="8" y="8" width="8" height="2" rx="1" fill="#fde2e4" />
        <rect x="8" y="12" width="8" height="1.6" rx="0.8" fill="#fde2e4" />
        <rect x="8" y="15.2" width="8" height="1.6" rx="0.8" fill="#fde2e4" />
      </svg>
    </div>
  );
}

function StatusCard({ assignment, subs, showSubmit, submitHref, locked }: { assignment: Assignment; subs: SubmissionSummary[]; showSubmit?: boolean; submitHref: string; locked: boolean }) {
  const submitted = subs.length > 0;
  const noAttempts = subs.length >= assignment.attempts;
  return (
    <section className={cn(CARD, "p-5")}>
      <h2 className={cn("text-lg font-bold", NAVY)}>Assignment Status</h2>
      <span className={cn("mt-3 inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-[17px] font-semibold", submitted ? "bg-[#dcf5e6] text-[#166534]" : "bg-[#fde6e6] text-[#dc2626]")}>
        {submitted ? <CheckCircle2 className="h-6 w-6" /> : <Clock className="h-6 w-6" />}
        {submitted ? "Submitted" : "Not Submitted"}
      </span>
      <ul className="mt-5 space-y-4">
        <li className="flex items-start gap-4">
          <CalendarDays className="h-8 w-8 flex-none text-[#1a5cff]" />
          <span className="min-w-0 flex-1">
            <span className={cn("block text-[16px] font-semibold", NAVY)}>Due Date</span>
            <span className="flex flex-wrap justify-between gap-x-3 text-[15px] text-[#1f2f5c]">
              {assignment.dueLabel}
              {!submitted && <span className="text-[#dc2626]">{assignment.dueCountdown}</span>}
            </span>
          </span>
        </li>
        <li className="flex items-start gap-4">
          <FileText className="h-8 w-8 flex-none text-[#1a5cff]" />
          <span>
            <span className={cn("block text-[16px] font-semibold", NAVY)}>Total Points</span>
            <span className="text-[15px] text-[#1f2f5c]">{assignment.points}</span>
          </span>
        </li>
        <li className="flex items-start gap-4">
          <UploadCloudSolid className="h-8 w-8 flex-none" />
          <span>
            <span className={cn("block text-[16px] font-semibold", NAVY)}>Submission Attempts</span>
            <span className="text-[15px] text-[#1f2f5c]">
              {subs.length} / {assignment.attempts} attempts used
            </span>
          </span>
        </li>
      </ul>
      {showSubmit &&
        (noAttempts || locked ? (
          <button type="button" disabled className={cn(BTN_PRIMARY, "mt-5 h-12 w-full text-[17px]")} title={locked ? "This module is locked" : "No attempts left"}>
            <CloudUpload className="h-6 w-6" /> {locked ? "Module Locked" : "No Attempts Left"}
          </button>
        ) : (
          <Link href={submitHref} className={cn(BTN_PRIMARY, "mt-5 h-12 w-full text-[17px]")}>
            <CloudUpload className="h-6 w-6" /> {submitted ? "Resubmit Assignment" : "Submit Assignment"}
          </Link>
        ))}
    </section>
  );
}

/* ------------------------------------------------------------------ Screen 17 */

type ATab = "instructions" | "submission" | "rubric" | "resources";

export function AssignmentOverview({
  courseId,
  assignmentId,
  snap,
  grade,
  initialCourse,
  initialAssignment,
}: {
  courseId: string;
  assignmentId: string;
  snap: LearnerSnapshot;
  grade?: { status: "Pending" | "Graded" | "Revision"; marks: number | null; total: number; feedback: string } | null;
  initialCourse?: Course;
  initialAssignment?: Assignment;
}) {
  const { course, mod, assignment } = useAssignment(courseId, assignmentId, initialCourse, initialAssignment);
  const [tab, setTab] = useState<ATab>("instructions");
  const subs = submissionsFor(snap, course.id, assignment.id);
  const locked = moduleLocked(snap, course, mod);
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t === "submission" || t === "rubric" || t === "resources") setTab(t);
  }, []);
  const tabs: { id: ATab; label: string }[] = [
    { id: "instructions", label: "Instructions" },
    { id: "submission", label: "Submission" },
    { id: "rubric", label: "Grading Rubric" },
    { id: "resources", label: "Resources" },
  ];
  const nextTab = tabs[tabs.findIndex((t) => t.id === tab) + 1];
  const iconFor = (k: string) =>
    k === "folder" ? <FolderOpen className="h-7 w-7 fill-[#1a5cff] text-[#1a5cff]" /> : k === "video" ? <PlayCircle className="h-7 w-7 fill-[#1a5cff] text-white" /> : k === "book" ? <BookOpen className="h-7 w-7 fill-[#1a5cff] text-[#1a5cff]" /> : <FileText className="h-7 w-7 text-[#1a5cff]" />;

  return (
    <SharedShell>
      <Crumbs items={crumbs(course, mod, assignment)} />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-5">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <DocTile className="h-[118px] w-[118px]" />
            <div>
              <h1 className={cn("text-[32px] font-extrabold leading-tight tracking-tight", NAVY)}>{assignment.title}</h1>
              <p className="mt-1 text-[18px] text-[#1f2f5c]">{assignment.subtitle}</p>
              <p className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-[15px] text-[#1f2f5c]">
                <span className="flex items-center gap-2">
                  <CalendarDays className="h-5 w-5" /> Due: {assignment.dueLabel}
                </span>
                <span className="flex items-center gap-2">
                  <FileText className="h-5 w-5" /> Total Points: {assignment.points}
                </span>
                <span className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-[#1a3fb8]" strokeWidth={3} /> {assignment.type}
                </span>
              </p>
            </div>
          </div>
          {grade && grade.status !== "Pending" && (
            <div className={cn("flex gap-4 rounded-lg p-5", grade.status === "Graded" ? "bg-[#e7f7ee]" : "bg-[#fdecec]")}>
              <Info className={cn("h-8 w-8 flex-none text-white", grade.status === "Graded" ? "fill-[#16a34a]" : "fill-[#dc2626]")} />
              <div>
                <p className={cn("text-lg font-bold", NAVY)}>{grade.status === "Graded" ? `Graded: ${grade.marks}/${grade.total}` : "Your instructor asked for a revision"}</p>
                {grade.feedback && <p className="mt-1 text-[15px] text-[#1f2f5c]">{grade.feedback}</p>}
              </div>
            </div>
          )}
          <div className="flex flex-wrap gap-2" role="tablist">
            {tabs.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={cn("h-12 rounded-md border px-6 text-[16px] font-medium", tab === t.id ? "border-[#1a5cff] bg-[#1a5cff] text-white" : "border-[#e3e9f5] bg-white text-[#1f2f5c] hover:bg-[#f3f7ff]")}>
                {t.label}
              </button>
            ))}
          </div>
          <section className={cn(CARD, "p-5 sm:p-6")}>
            {tab === "instructions" && (
              <>
                <h2 className={cn("text-xl font-bold", NAVY)}>Assignment Instructions</h2>
                <p className="mt-2 text-[16px] leading-relaxed text-[#1f2f5c]">{assignment.intro}</p>
                <ol className="mt-4 space-y-3">
                  {assignment.instructions.map((s, i) => (
                    <li key={s} className="flex items-center gap-4 text-[16px] text-[#1f2f5c]">
                      <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-[#eef3fd] font-bold text-[#1a3fb8]">{i + 1}</span>
                      {s}
                    </li>
                  ))}
                </ol>
                <div className="mt-6 flex gap-4 rounded-lg bg-[#eef3fd] p-5">
                  <Info className="h-9 w-9 flex-none fill-[#1a5cff] text-white" />
                  <div>
                    <p className={cn("text-lg font-bold", NAVY)}>Submission Format</p>
                    <p className="text-[16px] text-[#1f2f5c]">{assignment.submissionFormat}</p>
                    <p className="text-sm text-[#3d4b6b]">
                      Accepted file format: {assignment.acceptExtension} (Max size: {assignment.maxMb} MB)
                    </p>
                  </div>
                </div>
              </>
            )}
            {tab === "submission" && (
              <>
                <h2 className={cn("text-xl font-bold", NAVY)}>Your Submissions</h2>
                {subs.length === 0 ? (
                  <p className="mt-3 text-[15px] text-[#3d4b6b]">You haven&apos;t submitted this assignment yet. You have {assignment.attempts} attempts.</p>
                ) : (
                  <ul className="mt-3 divide-y divide-[#eef2f8]">
                    {subs.map((s, i) => (
                      <li key={s.id} className="flex flex-wrap items-center gap-4 py-3">
                        <FileText className="h-7 w-7 text-[#1a5cff]" />
                        <span className="min-w-0 flex-1">
                          <span className={cn("block font-semibold", NAVY)}>
                            Attempt {subs.length - i}: {s.fileName}
                          </span>
                          <span className="block text-sm text-[#4b5a7a]">
                            {sizeLabel(s.fileSize)} · {formatDateTime(s.submittedAt)} · Awaiting review
                          </span>
                          {s.comment && <span className="mt-1 block text-sm text-[#3d4b6b]">Comment: {s.comment}</span>}
                        </span>
                        <a href={`/api/learner/assignments?id=${s.id}`} className={cn(BTN_SOFT, "h-9 text-sm")}>
                          Download
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
                {subs.length < assignment.attempts && !locked && (
                  <Link href={learnerHref.assignmentSubmit(course.id, mod.id)} className={cn(BTN_PRIMARY, "mt-4 h-11 text-[15px]")}>
                    <CloudUpload className="h-5 w-5" /> {subs.length ? "Submit a New Attempt" : "Submit Assignment"}
                  </Link>
                )}
              </>
            )}
            {tab === "rubric" && (
              <>
                <h2 className={cn("text-xl font-bold", NAVY)}>Grading Rubric</h2>
                <div className="mt-3 overflow-x-auto rounded-lg border border-[#e3e9f5]">
                  <table className="w-full text-left text-[15px]">
                    <thead className="bg-[#f3f6fb] text-[#0d1b52]">
                      <tr>
                        <th className="px-4 py-3">Criterion</th>
                        <th className="px-4 py-3">What we look for</th>
                        <th className="px-4 py-3 text-right">Points</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignment.rubric.map((r) => (
                        <tr key={r.criterion} className="border-t border-[#eef2f8]">
                          <td className={cn("px-4 py-3 font-semibold", NAVY)}>{r.criterion}</td>
                          <td className="px-4 py-3 text-[#3d4b6b]">{r.description}</td>
                          <td className="px-4 py-3 text-right text-[#1f2f5c]">{r.points}</td>
                        </tr>
                      ))}
                      <tr className="border-t border-[#e3e9f5] bg-[#f8faff] font-semibold text-[#0d1b52]">
                        <td className="px-4 py-3" colSpan={2}>
                          Total
                        </td>
                        <td className="px-4 py-3 text-right">{assignment.rubric.reduce((s, r) => s + r.points, 0)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </>
            )}
            {tab === "resources" && (
              <>
                <h2 className={cn("text-xl font-bold", NAVY)}>Resources</h2>
                <ul className="mt-3 space-y-1">
                  {assignment.resources.map((r) => (
                    <li key={r.resourceId}>
                      <a href={fileHref(r.resourceId)} download className="flex items-center gap-4 rounded-md px-1 py-2 text-[16px] font-medium text-[#1a3fb8] hover:bg-[#f3f7ff]">
                        {iconFor(r.kind)}
                        {r.name}
                      </a>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link href={learnerHref.mod(course.id, mod.id)} className={cn(BTN_SOFT, "h-14 px-7 text-[17px]")}>
              <ChevronLeft className="h-5 w-5" /> Back to Module {mod.number}
            </Link>
            {nextTab ? (
              <button type="button" onClick={() => setTab(nextTab.id)} className={cn(BTN_SOFT, "h-14 px-7 text-[17px]")}>
                Next: {nextTab.label} <ChevronRight className="h-5 w-5" />
              </button>
            ) : (
              <Link href={learnerHref.assignmentSubmit(course.id, mod.id)} className={cn(BTN_PRIMARY, "h-14 px-7 text-[17px]")}>
                Submit Assignment <ChevronRight className="h-5 w-5" />
              </Link>
            )}
          </div>
        </div>
        <aside className="flex flex-col gap-5">
          <StatusCard assignment={assignment} subs={subs} showSubmit submitHref={learnerHref.assignmentSubmit(course.id, mod.id)} locked={locked} />
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Related Resources</h2>
            <ul className="mt-2 space-y-1">
              {assignment.resources.map((r) => (
                <li key={r.resourceId}>
                  <a href={fileHref(r.resourceId)} download className="flex items-center gap-4 rounded-md px-1 py-2 text-[16px] font-medium text-[#1a3fb8] hover:bg-[#f3f7ff]">
                    {iconFor(r.kind)}
                    {r.name}
                  </a>
                </li>
              ))}
            </ul>
          </section>
          <NeedHelp text="If you have any questions about this assignment, we're here to help!" />
        </aside>
      </div>
    </SharedShell>
  );
}

/* ------------------------------------------------------------------ Screen 18 */

export function AssignmentSubmit({
  courseId,
  assignmentId,
  snap,
  initialCourse,
  initialAssignment,
}: {
  courseId: string;
  assignmentId: string;
  snap: LearnerSnapshot;
  initialCourse?: Course;
  initialAssignment?: Assignment;
}) {
  const { course, mod, assignment } = useAssignment(courseId, assignmentId, initialCourse, initialAssignment);
  const router = useRouter();
  const subs = submissionsFor(snap, course.id, assignment.id);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [drag, setDrag] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const noAttempts = subs.length >= assignment.attempts;

  function pick(f: File | undefined) {
    if (!f) return;
    setError(null);
    if (!f.name.toLowerCase().endsWith(assignment.acceptExtension)) {
      setFile(null);
      setError(`Only ${assignment.acceptExtension} files are accepted. Please zip your HTML and CSS files.`);
      return;
    }
    if (f.size === 0) {
      setFile(null);
      setError("That file is empty.");
      return;
    }
    if (f.size > assignment.maxMb * 1024 * 1024) {
      setFile(null);
      setError(`The file is larger than ${assignment.maxMb} MB.`);
      return;
    }
    setFile(f);
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDrag(false);
    pick(e.dataTransfer.files?.[0]);
  }

  async function submit() {
    if (!file) return;
    setSubmitting(true);
    setError(null);
    try {
      const form = new FormData();
      form.set("courseId", course.id);
      form.set("assignmentId", assignment.id);
      form.set("file", file);
      form.set("comment", comment);
      const res = await fetch("/api/learner/assignments", { method: "POST", body: form });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error ?? "Couldn't submit your assignment.");
      router.push(`${learnerHref.assignmentSubmitted(course.id, mod.id)}?id=${json.submissionId}`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't submit your assignment.");
      setSubmitting(false);
    }
  }

  return (
    <SharedShell>
      <Crumbs items={crumbs(course, mod, assignment, "Submission")} />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_368px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Link href={learnerHref.assignment(course.id, mod.id)} className="flex w-fit items-center gap-2 text-[17px] text-[#1f2f5c] hover:text-[#1a3fb8]">
            <ArrowLeft className="h-5 w-5" /> Back to Assignment
          </Link>
          <div className="flex items-center gap-6">
            <DocTile className="h-[100px] w-[100px]" />
            <div>
              <h1 className={cn("text-[34px] font-extrabold leading-tight tracking-tight", NAVY)}>{assignment.title.split(":")[0]}: Submission</h1>
              <p className="mt-1 text-[19px] text-[#1a3fb8]">Upload your completed assignment file.</p>
            </div>
          </div>
          <section className={cn(CARD, "p-5 sm:p-6")}>
            <h2 className={cn("text-xl font-bold", NAVY)}>Submit Your Assignment</h2>
            {noAttempts ? (
              <p className="mt-4 rounded-lg bg-[#fdeeee] p-4 text-[15px] text-[#b91c1c]">You&apos;ve used all {assignment.attempts} submission attempts for this assignment.</p>
            ) : (
              <>
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDrag(true);
                  }}
                  onDragLeave={() => setDrag(false)}
                  onDrop={onDrop}
                  className={cn("mt-4 flex flex-col items-center rounded-xl border-2 border-dashed px-4 py-8 text-center", drag ? "border-[#1a5cff] bg-[#eef3fd]" : "border-[#9bbcf5] bg-[#f7faff]")}
                >
                  <UploadCloudSolid className="h-20 w-20" />
                  <p className={cn("mt-2 text-[20px] font-medium", NAVY)}>Drag and drop your file here</p>
                  <p className="text-[15px] text-[#4b5a7a]">or</p>
                  <button type="button" onClick={() => input.current?.click()} className={cn("mt-2 h-12 rounded-md border border-[#1a5cff] bg-white px-10 text-[17px] font-medium text-[#1a3fb8] hover:bg-[#eef3ff]")}>
                    Choose File
                  </button>
                  <p className="mt-3 text-[15px] text-[#3d4b6b]">
                    Accepted format: <strong>{assignment.acceptExtension}</strong> (Max size: {assignment.maxMb} MB)
                  </p>
                  <input
                    ref={input}
                    type="file"
                    accept={`${assignment.acceptExtension},application/zip`}
                    className="hidden"
                    onChange={(e) => {
                      pick(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </div>
                {file && (
                  <div className="mt-4 flex items-center gap-4 rounded-lg bg-[#f3f7fd] px-5 py-4">
                    <FileText className="h-10 w-10 flex-none text-[#3d4b6b]" />
                    <span className="min-w-0 flex-1">
                      <span className={cn("block truncate text-[17px] font-medium", NAVY)}>{file.name}</span>
                      <span className="block text-[15px] text-[#3d4b6b]">{sizeLabel(file.size)}</span>
                    </span>
                    <CheckCircle2 className="h-8 w-8 flex-none fill-[#16a34a] text-white" />
                    <button type="button" onClick={() => setFile(null)} aria-label="Remove file" className="flex h-9 w-9 items-center justify-center rounded-md text-[#3d4b6b] hover:bg-white">
                      <X className="h-6 w-6" />
                    </button>
                  </div>
                )}
                {error && (
                  <p role="alert" className="mt-3 flex items-start gap-2 text-[15px] text-rose-600">
                    <AlertCircle className="mt-0.5 h-5 w-5 flex-none" /> {error}
                  </p>
                )}
                <label htmlFor="comment" className={cn("mt-5 block text-[17px] font-semibold", NAVY)}>
                  Comments (Optional)
                </label>
                <textarea
                  id="comment"
                  value={comment}
                  onChange={(e) => setComment(e.target.value.slice(0, COMMENT_MAX))}
                  rows={4}
                  placeholder="Write any additional comments for your instructor..."
                  className="mt-2 w-full rounded-lg border border-[#cfd8e8] px-4 py-3 text-[16px] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20"
                />
                <p className="text-right text-[15px] text-[#4b5a7a]">
                  {comment.length}/{COMMENT_MAX}
                </p>
              </>
            )}
          </section>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link href={learnerHref.assignment(course.id, mod.id)} className={cn(BTN_SOFT, "h-14 px-8 text-[18px]")}>
              <ChevronLeft className="h-6 w-6" /> Previous
            </Link>
            <button type="button" onClick={submit} disabled={!file || submitting || noAttempts} className={cn(BTN_PRIMARY, "h-14 px-8 text-[18px]")}>
              {submitting ? <Loader2 className="h-6 w-6 animate-spin" /> : <CloudUpload className="h-7 w-7" />}
              Submit Assignment
            </button>
          </div>
        </div>
        <aside className="flex flex-col gap-5">
          <StatusCard assignment={assignment} subs={subs} submitHref="" locked={false} />
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Submission Guidelines</h2>
            <ul className="mt-3 space-y-3 text-[16px] text-[#1f2f5c]">
              {assignment.guidelines.map((g) => (
                <li key={g} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-6 w-6 flex-none fill-[#16a34a] text-white" />
                  {g}
                </li>
              ))}
            </ul>
          </section>
          <NeedHelp text="If you face any issues while submitting your assignment, we're here to help!" />
        </aside>
      </div>
    </SharedShell>
  );
}

/* ------------------------------------------------------------------ Screen 19 */

export function submissionCode(mod: Module, assignment: Assignment, s: SubmissionSummary) {
  const d = new Date(s.submittedAt);
  const p = (n: number) => String(n).padStart(2, "0");
  return `ASG${mod.number}-${String(assignment.number).padStart(3, "0")}-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

export function AssignmentSubmitted({
  courseId,
  assignmentId,
  submission,
  initialCourse,
  initialAssignment,
}: {
  courseId: string;
  assignmentId: string;
  submission: SubmissionSummary;
  initialCourse?: Course;
  initialAssignment?: Assignment;
}) {
  const { course, mod, assignment } = useAssignment(courseId, assignmentId, initialCourse, initialAssignment);
  const rows = [
    { icon: <FileText className="h-7 w-7" />, label: "Assignment", value: assignment.title },
    { icon: <BookOpen className="h-7 w-7" />, label: "Course", value: course.title },
    { icon: <GraduationCap className="h-7 w-7" />, label: "Module", value: `Module ${mod.number} (${mod.title})` },
    { icon: <CalendarDays className="h-7 w-7" />, label: "Submission Time", value: formatDateTime(submission.submittedAt) },
    { icon: <FileText className="h-7 w-7" />, label: "File Submitted", value: `${submission.fileName} (${sizeLabel(submission.fileSize)})` },
    { icon: <Hash className="h-7 w-7" />, label: "Submission ID", value: submissionCode(mod, assignment, submission) },
  ];
  return (
    <SharedShell>
      <Crumbs items={crumbs(course, mod, assignment, "Submission")} />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-5">
          <section role="status" className="flex flex-col items-center gap-6 rounded-xl bg-[#eaf7ef] p-6 sm:flex-row">
            <SuccessCheck className="h-36 w-36 flex-none" />
            <div>
              <h1 className={cn("text-[32px] font-extrabold leading-tight tracking-tight", NAVY)}>Assignment Submitted Successfully!</h1>
              <p className="mt-2 text-[18px] text-[#1f2f5c]">Your assignment has been submitted and is now awaiting review.</p>
              <p className="mt-2 text-[18px] text-[#1f2f5c]">Thank you for your hard work!</p>
            </div>
          </section>
          <section className={cn(CARD, "p-5 sm:p-6")}>
            <h2 className={cn("text-xl font-bold", NAVY)}>Submission Details</h2>
            <dl className="mt-4 space-y-4">
              {rows.map((r) => (
                <div key={r.label} className="grid grid-cols-[36px_170px_1fr] items-center gap-4 text-[17px]">
                  <span className="text-[#1a3fb8]">{r.icon}</span>
                  <dt className={NAVY}>{r.label}</dt>
                  <dd className="break-all text-[#1f2f5c]">{r.value}</dd>
                </div>
              ))}
              <div className="grid grid-cols-[36px_170px_1fr] items-center gap-4 text-[17px]">
                <CheckCircle2 className="h-8 w-8 fill-[#16a34a] text-white" />
                <dt className={NAVY}>Status</dt>
                <dd>
                  <span className="rounded-full bg-[#dcf5e6] px-6 py-2 font-semibold text-[#166534]">Submitted</span>
                </dd>
              </div>
            </dl>
            <div className="mt-6 flex gap-4 rounded-lg bg-[#eef3fd] p-4">
              <Info className="h-8 w-8 flex-none fill-[#1a5cff] text-white" />
              <div>
                <p className={cn("font-semibold", NAVY)}>You will be notified once your assignment has been reviewed.</p>
                <p className="text-[15px] text-[#3d4b6b]">You can check the status anytime from My Assignments.</p>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <Link href={learnerHref.course(course.id)} className={cn(BTN_SOFT, "h-14 px-8 text-[18px]")}>
                <ChevronLeft className="h-6 w-6" /> Back to Course
              </Link>
              <Link href="/learn/assignments" className={cn(BTN_PRIMARY, "h-14 px-8 text-[18px]")}>
                <FileText className="h-6 w-6" /> View All Assignments
              </Link>
            </div>
          </section>
        </div>
        <aside className="flex flex-col gap-5">
          <section className={cn(CARD, "p-5 text-center")}>
            <h2 className={cn("text-left text-lg font-bold", NAVY)}>What&apos;s Next?</h2>
            <ClockDoc className="mx-auto mt-3 h-32 w-32" />
            <p className={cn("mt-3 text-xl font-bold", NAVY)}>Keep Learning!</p>
            <p className="mt-1 text-[16px] text-[#1f2f5c]">Continue to the next lesson or explore more resources to strengthen your skills.</p>
            <Link href={learnerHref.assignmentNext(course.id, mod.id)} className={cn(BTN_PRIMARY, "mt-4 h-12 w-full text-[17px]")}>
              Go to Next Lesson <ChevronRight className="h-5 w-5" />
            </Link>
          </section>
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Quick Links</h2>
            <ul className="mt-2">
              {[
                { href: learnerHref.assignment(course.id, mod.id), label: "View Assignment Details", icon: <FileText className="h-6 w-6 text-[#1a5cff]" /> },
                { href: learnerHref.mod(course.id, mod.id), label: `Back to Module ${mod.number}`, icon: <BookOpen className="h-6 w-6 fill-[#1a5cff] text-[#1a5cff]" /> },
                { href: "/learn/courses", label: "Go to My Courses", icon: <GraduationCap className="h-6 w-6 fill-[#1a5cff] text-[#1a5cff]" /> },
                { href: `${learnerHref.assignment(course.id, mod.id)}?tab=rubric`, label: "View Grading Rubric", icon: <BarChart3 className="h-6 w-6 text-[#1a5cff]" strokeWidth={3} /> },
              ].map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="flex items-center gap-4 rounded-md px-1 py-2 text-[16px] font-medium text-[#1a3fb8] hover:bg-[#f3f7ff]">
                    {l.icon}
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <NeedHelp text="If you have any questions about your submission, we're here to help!" />
        </aside>
      </div>
    </SharedShell>
  );
}

/* ------------------------------------------------------------------ Screen 20 */

export function AssignmentNextSteps({ courseId, assignmentId, snap }: { courseId: string; assignmentId: string; snap: LearnerSnapshot }) {
  const { course, mod, assignment } = useAssignment(courseId, assignmentId);
  const { user } = useSession();
  const [certInfo, setCertInfo] = useState(false);
  const [forum, setForum] = useState(false);
  const p = courseProgress(snap, course);
  const next = nextStep(snap, course);
  const nextLessonInfo = (() => {
    for (const m of course.modules)
      for (const l of m.lessons)
        if (next.kind === "lesson" && next.href.endsWith(`/modules/${m.id}/lessons/${l.id}`)) return { m, l };
    return null;
  })();
  const nextModule = course.modules.find((m) => next.href.includes(`/modules/${m.id}/`));
  const upcoming = course.modules
    .filter((m) => !moduleLocked(snap, course, m))
    .flatMap((m) => [
      ...(m.quiz && !quizPassed(snap, course.id, m.quiz.id) ? [{ label: m.quiz.title, href: learnerHref.moduleQuiz(course.id, m.id), due: `Module ${m.number}` }] : []),
      ...(m.assignment && submissionsFor(snap, course.id, m.assignment.id).length === 0 ? [{ label: m.assignment.title, href: learnerHref.assignment(course.id, m.id), due: m.assignment.dueLabel }] : []),
    ]);

  return (
    <SharedShell>
      <Crumbs items={crumbs(course, mod, assignment, "Next Steps")} />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_356px]">
        <div className="flex min-w-0 flex-col gap-5">
          <section className="flex flex-col items-center gap-6 overflow-hidden rounded-xl border border-[#dcf3e7] bg-[#eefcf5] px-5 py-5 sm:flex-row sm:gap-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/great-progress.png" alt="Learner working on a laptop next to a green check mark" width={203} height={174} className="h-[170px] w-auto flex-none" />
            <div className="min-w-0">
              <h1 className={cn("text-[31px] font-extrabold leading-tight tracking-tight", NAVY)}>Great Progress, {firstName(user.name)}!</h1>
              <p className="mt-2 text-[16px] leading-8 text-[#1f3a9f]">
                You have successfully completed <strong className="font-bold text-[#0d1b52]">{assignment.title.split(":")[0]}</strong> of Module {mod.number}.
              </p>
              <p className="text-[16px] leading-8 text-[#1f3a9f]">Keep going! You&apos;re one step closer to mastering {course.title.replace(/ Fundamentals$/, "")}.</p>
            </div>
          </section>
          <section className={cn(CARD, "p-5 sm:p-6")}>
            <h2 className={cn("text-[24px] font-bold", NAVY)}>What&apos;s Next?</h2>
            <p className="mt-1 text-[17px] text-[#1f2f5c]">Continue your learning journey with the next lesson or explore more resources.</p>
            <div className="mt-4 flex flex-col gap-5 rounded-xl border border-[#e3e9f5] p-5 sm:flex-row sm:items-center">
              <span className="flex h-28 w-28 flex-none items-center justify-center rounded-lg bg-[#dbe8fb]">
                <PlayCircle className="h-16 w-16 fill-[#1a5cff] text-white" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[16px] text-[#3d4b6b]">{nextLessonInfo ? `Module ${nextLessonInfo.m.number}` : nextModule ? `Module ${nextModule.number}` : course.title}</p>
                <p className={cn("text-[19px] font-bold leading-snug", NAVY)}>{nextLessonInfo ? `Lesson ${nextLessonInfo.l.number}: ${nextLessonInfo.l.title}` : next.label}</p>
                <p className="text-[16px] text-[#3d4b6b]">
                  {nextLessonInfo?.l.subtitle ??
                    (next.kind === "quiz"
                      ? `Test what you learned in ${nextModule?.title ?? "this module"} — ${nextModule?.quiz?.questions.length ?? 10} questions.`
                      : next.kind === "assignment"
                        ? nextModule?.assignment?.subtitle ?? "Submit your assignment."
                        : "You have finished this course — review any module.")}
                </p>
                {nextLessonInfo && (
                  <p className="mt-2 flex items-center gap-5 text-[15px] text-[#1f2f5c]">
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-5 w-5" /> {nextLessonInfo.l.durationLabel}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <BarChart3 className="h-5 w-5 text-[#1a3fb8]" strokeWidth={3} /> {nextLessonInfo.m.level}
                    </span>
                  </p>
                )}
              </div>
              <Link href={next.href} className={cn(BTN_PRIMARY, "h-12 flex-none px-7 text-[17px]")}>
                {next.kind === "lesson" ? "Start Lesson" : next.kind === "quiz" ? "Start Quiz" : next.kind === "assignment" ? "Open Assignment" : "Review Course"} <ChevronRight className="h-5 w-5" />
              </Link>
            </div>
            <h3 className={cn("mt-6 text-[22px] font-bold", NAVY)}>Explore More</h3>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                { icon: <ReadingIcon />, title: "Reading Materials", text: "Check out additional documents and articles.", cta: "View Resources", href: `${learnerHref.mod(course.id, mod.id)}?tab=resources` },
                { icon: <VideoIcon />, title: "Video Tutorials", text: "Watch extra tutorials to strengthen your skills.", cta: "View Videos", href: `${learnerHref.mod(course.id, mod.id)}?tab=lessons` },
                { icon: <Users className="h-7 w-7 fill-[#1a5cff] text-[#1a5cff]" />, title: "Discussion Forum", text: "Join the discussion and ask questions.", cta: "Go to Forum", href: "", forum: true },
              ].map((c) => (
                <div key={c.title} className="rounded-xl border border-[#e3e9f5] p-5">
                  <span className="flex h-14 w-14 items-center justify-center rounded-lg bg-[#eef3fd]">{c.icon}</span>
                  <p className={cn("mt-3 text-[19px] font-bold", NAVY)}>{c.title}</p>
                  <p className="mt-1 text-[16px] text-[#1f2f5c]">{c.text}</p>
                  {"forum" in c ? (
                    <button type="button" onClick={() => setForum(true)} className="mt-3 flex items-center gap-2 text-[17px] font-medium text-[#1a3fb8] hover:underline">
                      {c.cta} <ArrowRight className="h-5 w-5" />
                    </button>
                  ) : (
                    <Link href={c.href} className="mt-3 flex items-center gap-2 text-[17px] font-medium text-[#1a3fb8] hover:underline">
                      {c.cta} <ArrowRight className="h-5 w-5" />
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </section>
          <Link href={learnerHref.mod(course.id, mod.id)} className={cn(BTN_SOFT, "h-14 w-fit px-8 text-[18px]")}>
            <ChevronLeft className="h-6 w-6" /> Back to Module {mod.number}
          </Link>
        </div>
        <aside className="flex flex-col gap-5">
          <section className={cn(CARD, "p-5 text-center")}>
            <h2 className={cn("text-left text-lg font-bold", NAVY)}>Course Progress</h2>
            <div className="mt-3 flex justify-center">
              <Ring value={p.percent} size={150} stroke={16}>
                <span className={cn("text-2xl font-bold", NAVY)}>{p.percent}%</span>
              </Ring>
            </div>
            <p className="mt-3 text-[16px] text-[#1f2f5c]">
              You have completed <strong>
                {p.modulesCompleted} out of {p.totalModules} modules
              </strong>{" "}
              in this course.
            </p>
            <Link href={learnerHref.course(course.id)} className="mt-3 inline-flex items-center gap-2 text-[17px] font-medium text-[#1a3fb8] hover:underline">
              View Course Overview <ArrowRight className="h-5 w-5" />
            </Link>
          </section>
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Upcoming Tasks</h2>
            {upcoming.length === 0 ? (
              <div className="mt-3 flex items-center gap-4">
                <CalendarDays className="h-12 w-12 flex-none text-[#1a5cff]" />
                <p className="text-[16px] text-[#1f2f5c]">
                  No upcoming Tasks
                  <br />
                  Great job! You&apos;re all caught up.
                </p>
              </div>
            ) : (
              <ul className="mt-2 space-y-1">
                {upcoming.slice(0, 3).map((u) => (
                  <li key={u.href}>
                    <Link href={u.href} className="flex items-center gap-3 rounded-md px-1 py-2 hover:bg-[#f3f7ff]">
                      <CalendarDays className="h-6 w-6 flex-none text-[#1a5cff]" />
                      <span className="min-w-0 flex-1">
                        <span className={cn("block truncate text-[15px] font-medium", NAVY)}>{u.label}</span>
                        <span className="block text-sm text-[#4b5a7a]">{u.due}</span>
                      </span>
                      <ChevronRight className="h-5 w-5 text-[#1a3fb8]" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Earn a Certificate</h2>
            <div className="mt-3 flex items-center gap-4">
              <CertificateIcon />
              <p className="text-[16px] text-[#1f2f5c]">Complete all modules and assignments to earn your course certificate.</p>
            </div>
            <button type="button" onClick={() => setCertInfo(true)} className={cn(BTN_SOFT, "mt-4 h-12 w-full text-[16px]")}>
              View Certificate Requirements
            </button>
          </section>
          <NeedHelp text="If you have any questions, we're here to support you." />
        </aside>
      </div>
      {forum && (
        <Modal title={`Discussion Forum — Module ${mod.number}: ${mod.title}`} onClose={() => setForum(false)} wide>
          <Thread threadKey={`${course.id}~${mod.id}`} kind="discussion" />
        </Modal>
      )}
      {certInfo && (
        <Modal title="Certificate Requirements" onClose={() => setCertInfo(false)}>
          <ul className="space-y-3 text-[15px] text-[#1f2f5c]">
            <li>
              Modules completed: <strong>{p.modulesCompleted} / {p.totalModules}</strong>
            </li>
            <li>
              Assignments submitted: <strong>{p.assignmentsSubmitted} / {p.totalAssignments}</strong>
            </li>
            <li>
              Quizzes passed: <strong>{p.examsPassed} / {p.totalExams}</strong>
            </li>
          </ul>
          <Link href="/learn/certificates" className={cn(BTN_SOFT, "mt-5 h-10 w-full text-sm")}>
            View My Certificates
          </Link>
        </Modal>
      )}
    </SharedShell>
  );
}
