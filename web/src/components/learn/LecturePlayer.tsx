"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import {
  Clock,
  Play,
  Lock,
  ChevronDown,
  ChevronRight,
  Check,
  Undo2,
  Loader2,
} from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import {
  BarsSolid,
  BookSolid,
  ExternalLinkSolid,
  PersonSolid,
  QuestionSolid,
} from "@/components/layout/learner/LearnerIcons";
import { FileKindIcon } from "@/components/shared/SharedCards";
import { Card } from "@/components/common/Card";
import { Avatar } from "@/components/common/Avatar";
import { VideoPlayer } from "./VideoPlayer";
import { lectureDetails, lectureDiscussions, type Course, type CourseLesson } from "@/lib/data/learnCourse";
import { getMediaFile, type MediaFile } from "@/lib/data/mediaFiles";
import { lessonStates, type CourseProgressResponse } from "@/lib/courseProgress";
import { cn } from "@/lib/utils";
import { accountStorage } from "@/lib/clientStorage";

type TabId = "overview" | "notes" | "discussions" | "resources" | "transcript";

const resourceIds = ["lecture-01-ml-basics", "ml-basics-slides", "lecture-01-recording", "sample-dataset"];

function durationLabel(duration: string) {
  const [m, s] = duration.split(":");
  return `${Number(m)} minutes ${Number(s)} seconds`;
}

export function LecturePlayer({
  course,
  lesson,
  initialTab,
  completedIds,
}: {
  course: Course;
  lesson: CourseLesson;
  initialTab?: string;
  completedIds: string[];
}) {
  const details = lectureDetails[lesson.id] ?? {
    summary: `Part ${lesson.number} of ${course.title}.`,
    about: "Lecture notes and materials for this lesson will appear here once published by your trainer.",
    level: "Beginner",
    materials: "Slides",
    tags: ["Machine Learning"],
    transcript: [],
  };
  const [tab, setTab] = useState<TabId>(isTab(initialTab) ? initialTab : "overview");
  const [discussions, setDiscussions] = useState(lectureDiscussions);
  const [done, setDone] = useState<string[]>(completedIds);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [theater, setTheater] = useState(false);

  const states = lessonStates(course, done);
  const completed = states[lesson.id].completed;
  const completedCount = done.length;
  const progress = Math.floor((completedCount / course.lessons.length) * 100);
  const lessonIndex = course.lessons.findIndex((l) => l.id === lesson.id);
  const nextLesson = course.lessons[lessonIndex + 1];
  const resumeLesson = course.lessons.find((l) => !states[l.id].locked && !states[l.id].completed) ?? course.lessons[0];
  const visibleCount = Math.max(8, lessonIndex + 2);
  const lessons = showAll ? course.lessons : course.lessons.slice(0, visibleCount);

  async function toggleCompleted() {
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch(`/api/courses/${course.id}/progress`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId: lesson.id, completed: !completed }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error ?? "Couldn't save your progress.");
      setDone((json as CourseProgressResponse).completed);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Couldn't save your progress.");
    } finally {
      setSaving(false);
    }
  }

  const tabs: { id: TabId; label: string; icon: (props: { className?: string }) => JSX.Element }[] = [
    { id: "overview", label: "Overview", icon: OverviewTabIcon },
    { id: "notes", label: "Notes", icon: NotesTabIcon },
    { id: "discussions", label: `Discussions (${discussions.length + 9})`, icon: DiscussionsTabIcon },
    { id: "resources", label: "Resources", icon: ResourcesTabIcon },
    { id: "transcript", label: "Transcript", icon: TranscriptTabIcon },
  ];

  const lectureShortLabel = `Lecture ${String(lesson.number).padStart(2, "0")}`;

  if (states[lesson.id].locked) {
    return (
      <SharedShell>
        <div>
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[15px] font-medium text-[#1f3a9f]">
            <Link href="/learn/courses" className="hover:underline">
              My Courses
            </Link>
            <ChevronRight className="h-4 w-4" />
            <Link href={`/learn/courses/${course.id}/lectures/lecture-01`} className="hover:underline">
              {course.title}
            </Link>
            <ChevronRight className="h-4 w-4" />
            <span className="font-semibold text-[#0d1b52]">{lectureShortLabel}</span>
          </nav>
          <h1 className="mt-3 text-[28px] font-extrabold leading-tight tracking-tight text-[#0d1b52] sm:text-[31px]">{lesson.title}</h1>
        </div>
        <Card className="flex flex-col items-center py-14 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <Lock className="h-8 w-8" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-[#0d1b52]">This lesson is locked</h2>
          <p className="mt-1 max-w-md text-sm text-[#4b5a7a]">
            Finish the previous lesson and click <strong>Mark as Completed</strong> to unlock it.
          </p>
          <Link
            href={`/learn/courses/${course.id}/lectures/${resumeLesson.id}`}
            className="mt-5 h-10 rounded-md bg-[#1a5cff] px-5 text-sm font-semibold leading-10 text-white hover:bg-[#1450e6]"
          >
            Go to Lecture {String(resumeLesson.number).padStart(2, "0")}
          </Link>
        </Card>
      </SharedShell>
    );
  }

  return (
    <SharedShell>
      <div>
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[15px] font-medium text-[#1f3a9f]">
          <Link href="/learn/courses" className="hover:underline">
            My Courses
          </Link>
          <ChevronRight className="h-4 w-4 text-[#1f3a9f]" />
          <Link href={`/learn/courses/${course.id}/lectures/lecture-01`} className="hover:underline">
            {course.title}
          </Link>
          <ChevronRight className="h-4 w-4 text-[#1f3a9f]" />
          <span aria-current="page" className="font-semibold text-[#0d1b52]">
            {lectureShortLabel}
          </span>
        </nav>
        <h1 className="mt-3 text-[26px] font-extrabold leading-tight tracking-tight text-[#0d1b52] sm:text-[31px]">{lesson.title}</h1>
        <p className="mt-1.5 text-[15.5px] text-[#4b5a7a]">{details.summary}</p>
      </div>

      <div className={cn("grid grid-cols-1 gap-5", !theater && "xl:grid-cols-[minmax(0,1fr)_370px]")}>
        <div className="flex min-w-0 flex-col gap-5">
          <VideoPlayer
            title={course.title}
            subtitle={lesson.title}
            presenter={["Presented by", course.instructor, "September 2026"]}
            duration={lesson.duration}
            onTheaterToggle={() => setTheater((t) => !t)}
          />

          <div
            className="flex items-center justify-between gap-2 overflow-x-auto border-b border-[#dbe3f2] px-1 no-scrollbar"
            role="tablist"
          >
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "-mb-px flex flex-none items-center gap-2.5 whitespace-nowrap border-b-[3px] px-4 py-3 text-[15px] transition-colors",
                    active
                      ? "border-[#1a5cff] font-semibold text-[#1a5cff]"
                      : "border-transparent font-medium text-[#3d4b6b] hover:text-[#0d1b52]",
                  )}
                >
                  <Icon className={cn("h-[19px] w-[19px]", active ? "text-[#1a5cff]" : "text-[#3d4b6b]")} />
                  {t.label}
                </button>
              );
            })}
          </div>

          <section className="rounded-lg border border-[#e3e9f5] bg-white p-6 shadow-[0_1px_3px_rgba(13,27,82,0.05)]">
            {tab === "overview" && (
              <>
                <h2 className="text-[19px] font-bold text-[#0d1b52]">About This Lecture</h2>
                <p className="mt-2.5 text-[15px] leading-[1.6] text-[#3d4b6b]">{details.about}</p>
                <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <Fact icon={<Clock className="h-5 w-5 stroke-[2.1]" />} label="Duration" value={durationLabel(lesson.duration)} />
                  <Fact icon={<BarsSolid className="h-5 w-5" />} label="Level" value={details.level} />
                  <Fact icon={<BookSolid className="h-5 w-5" />} label="Materials" value={details.materials} />
                  <Fact icon={<PersonSolid className="h-5 w-5" />} label="Instructor" value={course.instructor} />
                </dl>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  {details.tags.map((tag) => (
                    <span key={tag} className="rounded-md bg-[#e8f0fe] px-3.5 py-1.5 text-[13.5px] font-medium text-[#1a3fb8]">
                      {tag}
                    </span>
                  ))}
                </div>
              </>
            )}
            {tab === "notes" && <LectureNotes storageKey={`proshikhon-notes:${course.id}:${lesson.id}`} />}
            {tab === "discussions" && (
              <Discussions items={discussions} onPost={(text) => setDiscussions((d) => [...d, { author: "You", time: "Just now", text }])} />
            )}
            {tab === "resources" && <Resources />}
            {tab === "transcript" &&
              (details.transcript.length ? (
                <ol className="space-y-2 text-sm text-[#3d4b6b]">
                  {details.transcript.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-[#4b5a7a]">Transcript will be available after processing.</p>
              ))}
          </section>
        </div>

        <aside className="flex flex-col gap-5">
          <section className="rounded-lg border border-[#e3e9f5] bg-white p-4 shadow-[0_1px_3px_rgba(13,27,82,0.05)]">
            <div className="flex items-center justify-between px-1 pb-3">
              <h3 className="text-[18px] font-bold text-[#0d1b52]">Course Content</h3>
              <span className="text-[14px] text-[#4b5a7a]">{course.lessons.length} lessons</span>
            </div>
            <ul>
              {lessons.map((l) => {
                const current = l.id === lesson.id;
                const row = (
                  <>
                    <span
                      className={cn(
                        "flex h-6 w-6 flex-none items-center justify-center rounded-full text-xs font-bold",
                        current ? "bg-[#1a5cff] text-white" : "bg-[#dbe7ff] text-[#1f3a9f]",
                      )}
                    >
                      {l.number}
                    </span>
                    <span
                      className={cn(
                        "min-w-0 flex-1 text-[13.5px] leading-snug",
                        current ? "font-semibold text-[#0d1b52]" : "truncate text-[#1e293b]",
                      )}
                    >
                      {l.title}
                    </span>
                    <span
                      className={cn(
                        "flex-none text-[13px] tabular-nums",
                        current ? "font-semibold text-[#0d1b52]" : "text-[#4b5a7a]",
                      )}
                    >
                      {l.duration}
                    </span>
                    {current ? (
                      <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-[#1a5cff] text-white">
                        <Play className="ml-0.5 h-3 w-3 fill-current" />
                      </span>
                    ) : states[l.id].locked ? (
                      <Lock className="h-4 w-4 flex-none text-[#4b5a7a]" aria-label="Locked" />
                    ) : states[l.id].completed ? (
                      <span className="flex h-5 w-5 flex-none items-center justify-center rounded-full bg-emerald-500 text-white" aria-label="Completed">
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                    ) : (
                      <Play className="h-4 w-4 flex-none fill-[#1a5cff] text-[#1a5cff]" aria-label="Unlocked" />
                    )}
                  </>
                );
                return (
                  <li key={l.id} className={cn(!current && "border-b border-[#eef2f9] last:border-b-0")}>
                    {states[l.id].locked || current ? (
                      <div
                        className={cn(
                          "flex items-center gap-3 px-3 py-2.5",
                          current && "rounded-md bg-[#eaf2ff]",
                        )}
                      >
                        {row}
                      </div>
                    ) : (
                      <Link
                        href={`/learn/courses/${course.id}/lectures/${l.id}`}
                        className="flex items-center gap-3 rounded-md px-3 py-2.5 hover:bg-[#f5f8ff]"
                      >
                        {row}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              onClick={() => setShowAll((s) => !s)}
              className="mt-1 flex items-center gap-1.5 px-2 pt-2.5 text-[13.5px] font-semibold text-[#1f3a9f] hover:text-[#1a5cff]"
            >
              {showAll ? "Show Fewer Lessons" : "Show More Lessons"}
              <ChevronDown className={cn("h-4 w-4 transition-transform", showAll && "rotate-180")} />
            </button>
          </section>

          <section className="rounded-lg border border-[#e3e9f5] bg-white p-5 shadow-[0_1px_3px_rgba(13,27,82,0.05)]">
            <h3 className="text-[18px] font-bold text-[#0d1b52]">Your Progress</h3>
            <div className="mt-3.5 flex items-center gap-4">
              <div className="relative h-[86px] w-[86px] flex-none">
                <svg viewBox="0 0 86 86" className="h-[86px] w-[86px] -rotate-90">
                  <circle cx="43" cy="43" r="35" fill="none" stroke="#e6ecf7" strokeWidth="8" />
                  <circle
                    cx="43"
                    cy="43"
                    r="35"
                    fill="none"
                    stroke="#1a5cff"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={`${(progress / 100) * 219.9} 219.9`}
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-[18px] font-extrabold text-[#0d1b52]">
                  {progress}%
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[14.5px] font-medium text-[#0d1b52]">
                  {completedCount} of {course.lessons.length} lessons completed
                </p>
                <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[#e6ecf7]">
                  <div className="h-full rounded-full bg-[#1a5cff]" style={{ width: `${Math.max(progress, 8)}%` }} />
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleCompleted}
              disabled={saving}
              className={cn(
                "mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-md text-[14.5px] font-medium transition-colors disabled:opacity-70",
                completed
                  ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "bg-[#1a5cff] text-white hover:bg-[#1450e6]",
              )}
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : completed ? (
                <Undo2 className="h-4 w-4" />
              ) : (
                <Check className="h-4 w-4 stroke-[2.5]" />
              )}
              {completed ? "Completed — Undo" : "Mark as Completed"}
            </button>
            {saveError && (
              <p role="alert" className="mt-2 text-sm text-rose-600">
                {saveError}
              </p>
            )}
            {completed && nextLesson && !states[nextLesson.id].locked && (
              <Link
                href={`/learn/courses/${course.id}/lectures/${nextLesson.id}`}
                className="mt-2.5 flex h-10 w-full items-center justify-center gap-2 rounded-md border border-[#1a5cff] bg-white text-[14.5px] font-medium text-[#1a3fb8] hover:bg-[#eef3ff]"
              >
                Start Lecture {String(nextLesson.number).padStart(2, "0")}
                <ChevronRight className="h-4 w-4" />
              </Link>
            )}
            {completed && !nextLesson && (
              <p role="status" className="mt-2.5 text-center text-sm font-medium text-emerald-700">
                You&apos;ve finished the last lecture of this course.
              </p>
            )}
          </section>

          <section className="rounded-lg border border-[#e3e9f5] bg-white p-5 shadow-[0_1px_3px_rgba(13,27,82,0.05)]">
            <div className="flex items-start gap-3.5">
              <QuestionSolid className="h-9 w-9 flex-none text-[#1a5cff]" />
              <div className="min-w-0">
                <h3 className="text-[16.5px] font-bold leading-snug text-[#0d1b52]">Need Help?</h3>
                <p className="mt-1 text-[13px] leading-relaxed text-[#3d4b6b]">
                  If you have any questions about this lecture, ask in the discussion forum or contact support.
                </p>
              </div>
            </div>
            <Link
              href="/help"
              className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-md border border-[#5b8def] bg-white text-[14px] font-medium text-[#1a3fb8] hover:bg-[#eef3ff]"
            >
              <ExternalLinkSolid className="h-4 w-4 text-[#1a5cff]" />
              Go to Help &amp; Support
            </Link>
          </section>
        </aside>
      </div>
    </SharedShell>
  );
}

function isTab(value: string | undefined): value is TabId {
  return value === "overview" || value === "notes" || value === "discussions" || value === "resources" || value === "transcript";
}

function Fact({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 flex-none text-[#2c4688]">{icon}</span>
      <div>
        <dt className="text-[15px] font-bold leading-snug text-[#0d1b52]">{label}</dt>
        <dd className="mt-0.5 text-[13px] text-[#4b5a7a]">{value}</dd>
      </div>
    </div>
  );
}

function OverviewTabIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 4.5 C 5.5 3.8 9 4.3 12 6 C 15 4.3 18.5 3.8 22 4.5 V 19 C 18.5 18.3 15 18.8 12 20.5 C 9 18.8 5.5 18.3 2 19 Z" />
      <path d="M12 6 v 14.5" />
    </svg>
  );
}

function NotesTabIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M8 8 h 8 M8 12 h 8 M8 16 h 5" />
    </svg>
  );
}

function DiscussionsTabIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 14 a 2 2 0 0 1 -2 2 H 8 l -5 4 V 6 a 2 2 0 0 1 2 -2 h 14 a 2 2 0 0 1 2 2 Z" />
      <path d="M8 9 h 8 M8 12.5 h 5" />
    </svg>
  );
}

function ResourcesTabIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2.5 H 6 a 2 2 0 0 0 -2 2 v 15 a 2 2 0 0 0 2 2 h 12 a 2 2 0 0 0 2 -2 V 8.5 Z" />
      <path d="M14 2.5 v 6 h 6 M8 13 h 8 M8 17 h 5" />
    </svg>
  );
}

function TranscriptTabIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M7 9 h 10 M7 13 h 10 M7 17 h 6" />
    </svg>
  );
}

function LectureNotes({ storageKey }: { storageKey: string }) {
  const [text, setText] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      setText(accountStorage.get(storageKey) ?? "");
    } catch {
    }
  }, [storageKey]);

  function save() {
    try {
      accountStorage.set(storageKey, text);
    } catch {
    }
    setSaved(true);
  }

  return (
    <div>
      <h2 className="text-lg font-semibold text-ink-900">My Notes</h2>
      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setSaved(false);
        }}
        rows={6}
        placeholder="Write down key points from this lecture…"
        className="mt-3 w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
      />
      <div className="mt-2 flex items-center gap-3">
        <button type="button" onClick={save} className="h-9 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700">
          Save Notes
        </button>
        {saved && <span className="text-sm text-emerald-600">Saved on this device</span>}
      </div>
    </div>
  );
}

function Discussions({ items, onPost }: { items: { author: string; time: string; text: string }[]; onPost: (text: string) => void }) {
  const [draft, setDraft] = useState("");
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim()) return;
    onPost(draft.trim());
    setDraft("");
  }
  return (
    <div>
      <form onSubmit={submit} className="flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask a question or share a thought…"
          className="h-10 flex-1 rounded-lg border border-slate-200 px-3 text-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
        />
        <button type="submit" className="h-10 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700">
          Post
        </button>
      </form>
      <ul className="mt-4 divide-y divide-slate-100">
        {items.map((item, i) => (
          <li key={i} className="flex gap-3 py-3">
            <Avatar name={item.author} size="sm" />
            <div>
              <p className="text-sm">
                <span className="font-semibold text-ink-900">{item.author}</span>
                <span className="ml-2 text-xs text-slate-400">{item.time}</span>
              </p>
              <p className="mt-0.5 text-sm text-slate-600">{item.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Resources() {
  const files = resourceIds.map(getMediaFile).filter((f): f is MediaFile => !!f);
  return (
    <ul className="divide-y divide-slate-100">
      {files.map((file) => (
        <li key={file.id} className="flex items-center gap-3 py-3">
          <FileKindIcon kind={file.kind} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-ink-900">{file.name}</span>
            <span className="block text-xs text-slate-500">
              {file.size} | {file.typeLabel}
            </span>
          </span>
          <Link href={`/files/${file.id}`} className="h-9 rounded-lg border border-brand-200 px-4 text-sm font-medium leading-9 text-brand-700 hover:bg-brand-50">
            Open
          </Link>
        </li>
      ))}
    </ul>
  );
}
