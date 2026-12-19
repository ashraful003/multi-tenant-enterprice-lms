"use client";

import { useCallback, useEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import Link from "next/link";
import { ChevronRight, X, AlertCircle, CheckCircle2, Loader2, Paperclip, RefreshCw, Clock, Circle, Eye } from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import {
  BarsSolid,
  CalendarSolid,
  DocumentSolid,
  DownloadSolid,
  GearSolid,
  TrophySolid,
} from "@/components/layout/learner/LearnerIcons";
import { assignment, type Course } from "@/lib/data/learnCourse";
import { getMediaFile, type MediaFile, type MediaKind } from "@/lib/data/mediaFiles";
import {
  MAX_FILE_BYTES,
  MAX_FILE_MB,
  TEXT_MAX,
  TEXT_MIN,
  type SubmissionResponse,
} from "@/lib/assignmentSubmission";
import { cn } from "@/lib/utils";
import { FileViewerModal, SubmissionFileCard } from "./SubmissionFileCard";

const NAVY = "text-[#0d1b52]";
type Mode = "file" | "text";

const rubricDetails: Record<string, string> = {
  "Data Cleaning": "Missing values, duplicates and outliers are handled, and each choice is justified.",
  "Feature Encoding": "Categorical columns are encoded appropriately (e.g. one-hot for city and plan).",
  "Feature Scaling": "Numeric features are standardized or normalized with the right scaler.",
  "Code Explanation": "Every step has a clear Markdown explanation of what and why.",
  Visualization: "Before/after plots show the effect of the main transformations.",
};

function formatSubmittedAt(sqliteUtc: string) {
  return new Date(`${sqliteUtc.replace(" ", "T")}Z`).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function AssignmentDetail({ course, initial }: { course: Course; initial: SubmissionResponse }) {
  const { details } = assignment;
  const [state, setState] = useState<SubmissionResponse>(initial);
  const [mode, setMode] = useState<Mode>("file");
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [showRubric, setShowRubric] = useState(false);
  const [submittedBlob, setSubmittedBlob] = useState<Blob | null>(null);
  const [loadingSubmitted, setLoadingSubmitted] = useState(false);
  const [viewError, setViewError] = useState<string | null>(null);
  const [viewing, setViewing] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const resources = assignment.resourceIds.map(getMediaFile).filter((f): f is MediaFile => !!f);
  const submission = state.submission;
  const attemptsLeft = state.attemptsAllowed - state.attemptsUsed;
  const apiBase = `/api/courses/${course.id}/assignments/${assignment.id}/submission`;
  const closeViewer = useCallback(() => setViewing(false), []);

  useEffect(() => {
    if (!viewing || submittedBlob || submission?.kind !== "file") return;
    let cancelled = false;
    setLoadingSubmitted(true);
    setViewError(null);
    fetch(`${apiBase}?download=1`, { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.blob();
      })
      .then((blob) => {
        if (!cancelled) setSubmittedBlob(blob);
      })
      .catch(() => {
        if (!cancelled) setViewError("Couldn't load your submitted file. Please try again.");
      })
      .finally(() => {
        if (!cancelled) setLoadingSubmitted(false);
      });
    return () => {
      cancelled = true;
    };
  }, [viewing, submittedBlob, submission?.kind, apiBase]);

  function pick(selected: File | undefined) {
    if (!selected) return;
    if (selected.size === 0) {
      setError("That file is empty.");
      return;
    }
    if (selected.size > MAX_FILE_BYTES) {
      setError(`File is larger than ${MAX_FILE_MB} MB.`);
      return;
    }
    setError(null);
    setFile(selected);
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    pick(event.dataTransfer.files[0]);
  }

  async function submit() {
    if (mode === "file" && !file) return setError("Choose a file to upload first.");
    if (mode === "text" && text.trim().length < TEXT_MIN) return setError(`Write at least ${TEXT_MIN} characters for a text submission.`);

    const form = new FormData();
    if (mode === "file" && file) form.append("file", file);
    else form.append("text", text.trim());

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(apiBase, { method: "POST", body: form });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error ?? "Couldn't submit your assignment.");
      setState(json as SubmissionResponse);
      setJustSubmitted(true);
      if (mode === "file" && file) setSubmittedBlob(file);
      setFile(null);
      setText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't submit your assignment.");
    } finally {
      setSubmitting(false);
    }
  }

  const detailRows: { label: string; labelIcon: ReactNode; valueIcon: ReactNode; value: ReactNode }[] = [
    {
      label: "Due Date",
      labelIcon: <CalendarSolid className="h-[18px] w-[18px]" />,
      valueIcon: <CalendarSolid className="h-[18px] w-[18px] text-[#e02424]" cutout="#fff" />,
      value: (
        <span className="font-medium text-[#e02424]">
          {details.dueDate} <span className="mx-1 text-[#f3a3a3]">|</span> {details.dueTime}
        </span>
      ),
    },
    {
      label: "Total Points",
      labelIcon: <TrophySolid className="h-[18px] w-[18px]" />,
      valueIcon: <TrophySolid className="h-[18px] w-[18px] text-[#f0a30a]" />,
      value: `${details.totalPoints} points`,
    },
    {
      label: "Type",
      labelIcon: <DocumentSolid className="h-[18px] w-[18px]" />,
      valueIcon: <DocumentSolid className="h-[18px] w-[18px] text-[#5b6479]" />,
      value: details.type,
    },
    {
      label: "Status",
      labelIcon: <GearSolid className="h-[18px] w-[18px]" />,
      valueIcon: <Clock className="h-[18px] w-[18px] text-[#3d4b6b]" strokeWidth={2.2} />,
      value: (
        <span
          className={cn(
            "rounded-md px-3 py-1 text-[15px] font-medium",
            submission ? "bg-[#e3ecfd] text-[#1a3fb8]" : "bg-[#dcf5e6] text-[#15803d]",
          )}
        >
          {submission ? "Submitted" : details.status}
        </span>
      ),
    },
    {
      label: "Attempts Allowed",
      labelIcon: <RefreshCw className="h-[18px] w-[18px]" strokeWidth={2.4} />,
      valueIcon: <Circle className="h-[18px] w-[18px] text-[#3d4b6b]" strokeWidth={2.4} />,
      value: state.attemptsUsed > 0 ? `${state.attemptsUsed} of ${state.attemptsAllowed} used` : details.attempts,
    },
    ...(submission
      ? [
          {
            label: "Submitted On",
            labelIcon: <Clock className="h-[18px] w-[18px]" strokeWidth={2.4} />,
            valueIcon: <CheckCircle2 className="h-[18px] w-[18px] text-emerald-600" strokeWidth={2.4} />,
            value: formatSubmittedAt(submission.submittedAt),
          },
          {
            label: "Submitted File",
            labelIcon: <Paperclip className="h-[18px] w-[18px] -rotate-45" strokeWidth={2.4} />,
            valueIcon: <DocumentSolid className="h-[18px] w-[18px] text-[#1a5cff]" />,
            value:
              submission.kind === "file" ? (
                <a
                  href={`${apiBase}?download=1`}
                  title={submission.fileName ?? undefined}
                  className="block max-w-[190px] truncate font-medium text-[#1a3fb8] hover:underline"
                >
                  {submission.fileName}
                </a>
              ) : (
                "Text submission"
              ),
          },
          {
            label: "Grade",
            labelIcon: <TrophySolid className="h-[18px] w-[18px]" />,
            valueIcon: <Clock className="h-[18px] w-[18px] text-[#f0a30a]" strokeWidth={2.4} />,
            value: (
              <span className="rounded-md bg-[#fff4d6] px-3 py-1 text-[15px] font-medium text-[#a15c00]">
                Pending review
              </span>
            ),
          },
        ]
      : []),
    {
      label: "File Format",
      labelIcon: <DocumentSolid className="h-[18px] w-[18px]" />,
      valueIcon: <DocumentSolid className="h-[18px] w-[18px] text-[#5b6479]" />,
      value: details.fileFormat,
    },
    {
      label: "Max File Size",
      labelIcon: <DriveIcon className="h-[18px] w-[18px]" />,
      valueIcon: <CloudUploadSolid className="h-[18px] w-[18px] text-[#5b6479]" />,
      value: `${details.maxFileSizeMb} MB`,
    },
  ];

  return (
    <SharedShell>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="flex min-w-0 flex-col gap-5">
          <div>
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm font-medium text-[#1f3a9f]">
              {[
                { label: "My Courses", href: "/learn/courses" },
                { label: course.title, href: `/learn/courses/${course.id}/lectures/lecture-01` },
                { label: "Assignments", href: "/learn/assignments" },
              ].map((crumb) => (
                <span key={crumb.label} className="flex items-center gap-2.5">
                  <Link href={crumb.href} className="hover:underline">
                    {crumb.label}
                  </Link>
                  <ChevronRight className="h-4 w-4" />
                </span>
              ))}
              <span aria-current="page">{assignment.title}</span>
            </nav>
            <h1 className={cn("mt-4 text-[36px] font-extrabold leading-tight tracking-tight", NAVY)}>{assignment.title}</h1>
            <p className="mt-1 text-lg text-[#4b5a7a]">{assignment.summary}</p>
            {submission && (
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-[15px] text-[#1f2f5c]">
                <CheckCircle2 className="h-5 w-5 flex-none text-emerald-600" />
                <span className="font-semibold text-emerald-700">Submitted</span>
                <span className="text-[#9aa6bd]">|</span>
                <span>{formatSubmittedAt(submission.submittedAt)}</span>
                <span className="text-[#9aa6bd]">|</span>
                <span className="min-w-0 truncate font-medium">{submission.kind === "file" ? submission.fileName : "Text submission"}</span>
                <span className="text-[#9aa6bd]">|</span>
                <span className="text-[#a15c00]">Awaiting grading</span>
              </div>
            )}
          </div>

          <section className="rounded-lg border border-[#e3e9f5] bg-white p-5 shadow-[0_1px_3px_rgba(13,27,82,0.05)] sm:p-6">
            <h2 className={cn("flex items-center gap-3 text-2xl font-bold", NAVY)}>
              <DocumentSolid className="h-7 w-7 text-[#1a5cff]" />
              Assignment Description
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#3d4b6b]">{assignment.description}</p>

            <h3 className={cn("mt-6 text-[21px] font-bold", NAVY)}>Objectives</h3>
            <ul className="mt-2.5 space-y-2 text-base text-[#3d4b6b]">
              {assignment.objectives.map((objective) => (
                <li key={objective} className="flex gap-4">
                  <span className="mt-[7px] h-0 w-0 flex-none border-y-[5px] border-l-[7px] border-y-transparent border-l-[#3d4b6b]" />
                  {objective}
                </li>
              ))}
            </ul>

            <h3 className={cn("mt-6 text-[21px] font-bold", NAVY)}>Instructions</h3>
            <ol className="mt-3 space-y-3 text-base text-[#3d4b6b]">
              {assignment.instructions.map((step, i) => (
                <li key={step} className="flex items-center gap-4">
                  <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-[#e3ecfd] text-[15px] font-semibold text-[#1a3fb8]">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>

            <div className="mt-7 rounded-lg bg-[#f5f8fe] p-4">
              <h3 className={cn("flex items-center gap-3 text-xl font-bold", NAVY)}>
                <Paperclip className="h-6 w-6 -rotate-45 text-[#1a5cff]" strokeWidth={2.4} />
                Resources
              </h3>
              <ul className="mt-2 space-y-1">
                {resources.map((resource) => (
                  <li key={resource.id} className="flex items-center gap-4 rounded-md bg-white/60 px-3 py-2.5">
                    <ResourceTile kind={resource.kind} />
                    <span className="min-w-0 flex-1">
                      <span className={cn("block truncate text-base font-medium", NAVY)}>{resource.name}</span>
                      <span className="block text-sm text-[#4b5a7a]">
                        {resource.size} <span className="mx-1 text-[#9aa6bd]">|</span> {resource.typeLabel}
                      </span>
                    </span>
                    <a
                      href={`/api/files/${resource.id}/download`}
                      download={resource.name}
                      className="flex h-10 flex-none items-center gap-2 rounded-md border border-[#1a5cff] bg-white px-5 text-[15px] font-medium text-[#1a3fb8] hover:bg-[#eef3ff]"
                    >
                      <DownloadSolid className="h-[18px] w-[18px] text-[#1a3fb8]" />
                      Download
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>

        <aside className="flex flex-col gap-5">
          <section className="rounded-lg border border-[#e3e9f5] bg-white p-5 shadow-[0_1px_3px_rgba(13,27,82,0.05)]">
            <h3 className={cn("flex items-center gap-3 text-xl font-bold", NAVY)}>
              <CalendarSolid className="h-7 w-7 text-[#1a5cff]" />
              Assignment Details
            </h3>
            <dl className="mt-4 space-y-3.5 text-sm">
              {detailRows.map((row) => (
                <div key={row.label} className="flex items-center gap-3">
                  <span className="flex-none text-[#5b6479]">{row.labelIcon}</span>
                  <dt className="w-[122px] flex-none text-[#1f2f5c]">{row.label}</dt>
                  <span className="flex-none">{row.valueIcon}</span>
                  <dd className="min-w-0 whitespace-nowrap text-[#1f2f5c]">{row.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="rounded-lg border border-[#e3e9f5] bg-white p-5 shadow-[0_1px_3px_rgba(13,27,82,0.05)]">
            <h3 className={cn("flex items-center gap-3 text-xl font-bold", NAVY)}>
              <CloudUploadSolid className="h-7 w-7 text-[#1a5cff]" />
              Submission
            </h3>

            {submission ? (
              <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-[15px]" role={justSubmitted ? "status" : undefined}>
                <p className="flex items-center gap-2 font-semibold text-emerald-700">
                  <CheckCircle2 className="h-5 w-5" />
                  {justSubmitted ? "Assignment submitted!" : "Assignment submitted"}
                </p>
                <p className="text-sm text-[#4b5a7a]">Submitted {formatSubmittedAt(submission.submittedAt)}</p>
                {submission.kind === "file" ? (
                  <SubmissionFileCard
                    className="mt-3"
                    name={submission.fileName ?? "Submission"}
                    size={submission.fileSize ?? 0}
                    blob={null}
                    showPreview={false}
                    icon={<ResourceTile kind={kindFromName(submission.fileName ?? "")} />}
                  />
                ) : (
                  <>
                    <p className="mt-1.5 font-medium text-[#1f2f5c]">Text submission</p>
                    <p className="mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap rounded-md border border-emerald-100 bg-white p-3 text-sm text-[#3d4b6b]">
                      {submission.text}
                    </p>
                  </>
                )}
                <p className="mt-3 flex items-center gap-1.5 text-sm text-[#4b5a7a]">
                  <Clock className="h-4 w-4" />
                  Your trainer has been notified to grade it.
                </p>
                {submission.kind === "file" && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setViewing(true)}
                      className="inline-flex h-9 items-center gap-2 rounded-md border border-[#1a5cff] bg-white px-4 text-sm font-medium text-[#1a3fb8] hover:bg-[#eef3ff]"
                    >
                      <Eye className="h-4 w-4" strokeWidth={2.4} />
                      View my submission
                    </button>
                    <a
                      href={`${apiBase}?download=1`}
                      className="inline-flex h-9 items-center gap-2 rounded-md border border-[#1a5cff] bg-white px-4 text-sm font-medium text-[#1a3fb8] hover:bg-[#eef3ff]"
                    >
                      <DownloadSolid className="h-4 w-4" />
                      Download my submission
                    </a>
                  </div>
                )}
                {viewing && submission.kind === "file" && (
                  <FileViewerModal
                    name={submission.fileName ?? "Submission"}
                    size={submission.fileSize ?? 0}
                    blob={submittedBlob}
                    loading={loadingSubmitted}
                    error={viewError}
                    icon={<ResourceTile kind={kindFromName(submission.fileName ?? "")} />}
                    downloadHref={`${apiBase}?download=1`}
                    onClose={closeViewer}
                  />
                )}
                {attemptsLeft <= 0 && <p className="mt-3 text-xs text-[#4b5a7a]">No attempts left for this assignment.</p>}
              </div>
            ) : (
              <>
                <div className="mt-4 grid grid-cols-2 text-base" role="tablist">
                  {(["file", "text"] as Mode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      role="tab"
                      aria-selected={mode === m}
                      onClick={() => {
                        setMode(m);
                        setError(null);
                      }}
                      className={cn(
                        "border-b-[3px] py-2.5 font-medium",
                        mode === m ? "border-[#1a5cff] text-[#1a3fb8]" : "border-transparent bg-[#f3f6fb] text-[#3d4b6b] hover:text-[#0d1b52]",
                      )}
                    >
                      {m === "file" ? "Upload File" : "Text Submission"}
                    </button>
                  ))}
                </div>

                <input
                  ref={input}
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    pick(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                {mode === "file" ? (
                  file ? (
                    <SubmissionFileCard
                      className="mt-4"
                      name={file.name}
                      size={file.size}
                      blob={file}
                      icon={<ResourceTile kind={kindFromName(file.name)} />}
                      caption={<p className="mt-0.5 text-xs font-medium text-[#1a3fb8]">Ready to submit</p>}
                      actions={
                        <>
                          <button
                            type="button"
                            onClick={() => input.current?.click()}
                            aria-label="Replace file"
                            title="Replace file"
                            className="flex h-9 w-9 items-center justify-center rounded-md border border-[#cfd8e8] text-[#3d4b6b] hover:bg-[#f3f6fb]"
                          >
                            <RefreshCw className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFile(null);
                              setError(null);
                            }}
                            aria-label="Remove file"
                            title="Remove file"
                            className="flex h-9 w-9 items-center justify-center rounded-md border border-[#cfd8e8] text-[#3d4b6b] hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </>
                      }
                    />
                  ) : (
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragging(true);
                      }}
                      onDragLeave={() => setDragging(false)}
                      onDrop={onDrop}
                      onClick={() => input.current?.click()}
                      className={cn(
                        "mt-4 flex cursor-pointer flex-col items-center rounded-lg border-2 border-dashed px-4 py-6 text-center",
                        dragging ? "border-[#1a5cff] bg-[#eef3ff]" : "border-[#9bbcf5] bg-[#f7faff]",
                      )}
                    >
                      <CloudUploadOutline className="h-11 w-11 text-[#1a5cff]" />
                      <p className="mt-2 text-lg text-[#3d4b6b]">Drag and drop your file here</p>
                      <p className="text-[15px] text-[#4b5a7a]">
                        or click to <span className="font-semibold text-[#1a5cff] underline-offset-2 hover:underline">browse</span>
                      </p>
                    </div>
                  )
                ) : (
                  <div className="mt-4">
                    <textarea
                      value={text}
                      onChange={(e) => {
                        setText(e.target.value);
                        setError(null);
                      }}
                      rows={6}
                      maxLength={TEXT_MAX}
                      placeholder="Describe your preprocessing steps and findings…"
                      className="w-full resize-y rounded-md border border-[#cfd8e8] px-3 py-2 text-[15px] text-[#0d1b52] focus:border-[#1a5cff] focus:outline-none focus:ring-2 focus:ring-[#1a5cff]/20"
                    />
                    <p className="text-right text-xs text-[#4b5a7a]">
                      {text.length}/{TEXT_MAX}
                    </p>
                  </div>
                )}

                {error && (
                  <p role="alert" className="mt-3 flex items-start gap-2 text-sm text-rose-600">
                    <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />
                    {error}
                  </p>
                )}

                <button
                  type="button"
                  onClick={submit}
                  disabled={submitting}
                  className="mt-4 flex h-12 w-full items-center justify-center gap-3 rounded-md bg-[#1a5cff] text-lg font-medium text-white hover:bg-[#1450e6] disabled:opacity-70"
                >
                  {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <PaperPlaneSolid className="h-6 w-6" />}
                  Submit Assignment
                </button>
              </>
            )}
          </section>

          <section className="rounded-lg border border-[#e3e9f5] bg-white p-5 shadow-[0_1px_3px_rgba(13,27,82,0.05)]">
            <div className="flex items-center justify-between">
              <h3 className={cn("flex items-center gap-3 text-xl font-bold", NAVY)}>
                <BarsSolid className="h-7 w-7 text-[#1a5cff]" />
                Grading Rubric
              </h3>
              <button
                type="button"
                onClick={() => setShowRubric((s) => !s)}
                aria-expanded={showRubric}
                className="text-[15px] font-medium text-[#1a3fb8] hover:text-[#1a5cff]"
              >
                {showRubric ? "Hide Details" : "View Details"}
              </button>
            </div>
            <ul className="mt-3 space-y-2.5 text-[15px]">
              {assignment.rubric.map((item) => (
                <li key={item.criterion}>
                  <div className="flex items-center gap-3">
                    <span className="h-0 w-0 flex-none border-y-[4px] border-l-[6px] border-y-transparent border-l-[#3d4b6b]" />
                    <span className="flex-1 text-[#1f2f5c]">{item.criterion}</span>
                    <span className="text-[#3d4b6b]">{item.points} points</span>
                  </div>
                  {showRubric && <p className="ml-[18px] mt-1 text-sm text-[#4b5a7a]">{rubricDetails[item.criterion]}</p>}
                </li>
              ))}
            </ul>
            {showRubric && (
              <p className="mt-3 border-t border-[#e9eef7] pt-3 text-sm font-medium text-[#1f2f5c]">
                Total: {assignment.rubric.reduce((sum, r) => sum + r.points, 0)} points
              </p>
            )}
          </section>
        </aside>
      </div>
    </SharedShell>
  );
}

function kindFromName(name: string): MediaKind {
  const ext = name.toLowerCase().split(".").pop() ?? "";
  if (["csv", "xls", "xlsx", "ods", "tsv"].includes(ext)) return "spreadsheet";
  if (ext === "pdf") return "pdf";
  return "notebook";
}

function ResourceTile({ kind }: { kind: MediaKind }) {
  const tone = kind === "spreadsheet" ? "bg-[#1f9d55]" : kind === "pdf" ? "bg-[#e02424]" : "bg-[#2f6df0]";
  return (
    <span className={cn("flex h-11 w-11 flex-none items-center justify-center rounded-md", tone)}>
      {kind === "spreadsheet" ? (
        <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
          <path d="M6 3 h 9 l 4 4 v 13 a 1 1 0 0 1 -1 1 H 6 a 1 1 0 0 1 -1 -1 V 4 a 1 1 0 0 1 1 -1 Z" fill="#fff" />
          <path d="M8 11 h 8 M8 14 h 8 M8 17 h 8 M12 11 v 6" stroke="#1f9d55" strokeWidth="1.4" />
        </svg>
      ) : kind === "pdf" ? (
        <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round">
          <path d="M5 19.5 C 8.5 15.5 10.5 10.5 11.3 5.2 C 11.6 3.6 12.9 3.6 13 5.2 C 13.3 9 15.4 12.8 19.4 14.4 C 20.8 15 20.4 16.3 19 16.1 C 14.6 15.4 9.8 16.4 6.2 19.3 C 5 20.2 4.2 19.9 5 19.5 Z" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
          <path d="M6 3 h 9 l 4 4 v 13 a 1 1 0 0 1 -1 1 H 6 a 1 1 0 0 1 -1 -1 V 4 a 1 1 0 0 1 1 -1 Z" fill="#fff" />
          <path d="M8 17 l 2.5 -3 l 2 2 l 3.5 -5" stroke="#2f6df0" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  );
}

function CloudUploadSolid({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M7 19 a 5 5 0 0 1 -0.6 -9.96 A 6.5 6.5 0 0 1 18.9 9.1 A 4.5 4.5 0 0 1 17.5 19 Z" fill="currentColor" />
      <path d="M12 16.5 V 10.5 M9.5 13 L 12 10.5 L 14.5 13" stroke="#fff" strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CloudUploadOutline({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 18 H 7 a 4.5 4.5 0 0 1 -0.5 -8.97 A 6 6 0 0 1 18 9.2 A 4.3 4.3 0 0 1 17.2 18 H 16" />
      <path d="M12 20 V 12 M9 15 L 12 12 L 15 15" />
    </svg>
  );
}

function PaperPlaneSolid({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M21.5 2.6 L 2.8 10.4 a 0.7 0.7 0 0 0 0.05 1.3 L 8.5 13.6 L 18 6.2 L 10.2 15.1 L 10.4 20.4 a 0.6 0.6 0 0 0 1.05 0.35 L 14.4 17.3 L 18.5 20.2 a 0.8 0.8 0 0 0 1.25 -0.5 L 22.4 3.5 a 0.7 0.7 0 0 0 -0.9 -0.9 Z" />
    </svg>
  );
}

function DriveIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M5.5 4 h 13 l 3 9 v 6 a 1 1 0 0 1 -1 1 h -17 a 1 1 0 0 1 -1 -1 v -6 Z" />
      <circle cx="17.5" cy="16.5" r="1.2" fill="#fff" />
    </svg>
  );
}
