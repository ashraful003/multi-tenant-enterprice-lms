"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Bookmark, CheckCircle2, CheckSquare, ChevronLeft, ChevronRight, Circle, Clock, Copy, Download, Flag, Loader2, Lock, NotebookPen, Play, Plus, Square, SunMoon, Lightbulb } from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import { allLessons, getCourse, getLesson, getModule, learnerHref, registerDynamicCourses, type ArticleBlock, type Course, type Lesson, type Module } from "@/lib/learner/catalog";
import { isLessonDone, lessonState, moduleProgress, type LearnerSnapshot, type LessonState } from "@/lib/learner/progress";
import { cn } from "@/lib/utils";
import { studioFileHref } from "@/lib/studio/format";
import { LessonSlide, MicTile } from "../art";
import { BTN_SOFT, CARD, Crumbs, Modal, NAVY, QuickAction, ReportIssueModal, ResourceRow, fileHref, postJson, useToast } from "../kit";
import { AudioPlayer, LessonMediaPlayer, VideoPlayer } from "../player";
import { useWatchGuard, type WatchGuard } from "../watchGuard";
import { lessonDurationSec, requiredSec } from "@/lib/playback/rules";
import { recordLessonVideo, saveBlob } from "../recordVideo";
import { NotesPanel, Thread, type NotesHandle } from "../thread";

export interface LessonProps {
  courseId: string;
  moduleId: string;
  lessonId: string;
  snap: LearnerSnapshot;
  initialCourse?: Course;
  /** Verified watch time for a video or audio lesson */
  watchedSec?: number;
}

export function useLessonContext({ courseId, moduleId, lessonId, snap, initialCourse }: LessonProps) {
  useEffect(() => {
    if (initialCourse) {
      registerDynamicCourses([initialCourse]);
    }
  }, [initialCourse]);
  const course = initialCourse ?? getCourse(courseId)!;
  const mod = getModule(course, moduleId)!;
  const lesson = getLesson(mod, lessonId)!;
  const flat = allLessons(course);
  const at = flat.findIndex((x) => x.mod.id === mod.id && x.lesson.id === lesson.id);
  const prev = flat[at - 1];
  const next = flat[at + 1];
  const nextOpen = next ? lessonState(snap, course, next.mod, next.lesson) !== "locked" : false;
  return { course, mod, lesson, prev, next, nextOpen, done: isLessonDone(snap, course.id, lesson.id) };
}

export function LessonHeader({ course, mod, lesson, prev, next, nextOpen, title, subtitle }: ReturnType<typeof useLessonContext> & { title?: string; subtitle?: string }) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
      <div className="min-w-0">
        <Crumbs
          items={[
            { label: "Learner Web", href: "/learn" },
            { label: "My Courses", href: "/learn/courses" },
            { label: course.title, href: learnerHref.course(course.id) },
            { label: `Module ${mod.number}`, href: learnerHref.mod(course.id, mod.id) },
            { label: title ?? `${lesson.number} ${lesson.title}` },
          ]}
        />
        <h1 className={cn("mt-2 text-[32px] font-extrabold leading-tight tracking-tight", NAVY)}>{title ?? `${lesson.number} ${lesson.title}`}</h1>
        <p className="mt-1 text-[17px] text-[#1a3fb8]">{subtitle ?? lesson.subtitle}</p>
      </div>
      <div className="flex flex-none gap-3">
        {prev ? (
          <Link href={learnerHref.lesson(course.id, prev.mod.id, prev.lesson.id)} className={cn(BTN_SOFT, "h-12 px-5 text-[16px]")}>
            <ChevronLeft className="h-5 w-5" /> Previous Lesson
          </Link>
        ) : (
          <button type="button" disabled className={cn(BTN_SOFT, "h-12 px-5 text-[16px]")}>
            <ChevronLeft className="h-5 w-5" /> Previous Lesson
          </button>
        )}
        {next && nextOpen ? (
          <Link href={learnerHref.lesson(course.id, next.mod.id, next.lesson.id)} className={cn(BTN_SOFT, "h-12 px-5 text-[16px]")}>
            Next Lesson <ChevronRight className="h-5 w-5" />
          </Link>
        ) : (
          <button type="button" disabled title={next ? "Complete this lesson to unlock the next one" : "This is the last lesson"} className={cn(BTN_SOFT, "h-12 px-5 text-[16px]")}>
            Next Lesson <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
  );
}

/** Marks the lesson complete/incomplete in the database, then refreshes progress everywhere on the page. */
export function useCompletion(course: Course, mod: Module, lesson: Lesson, initiallyDone: boolean) {
  const router = useRouter();
  const toast = useToast();
  const [done, setDone] = useState(initiallyDone);
  const [saving, setSaving] = useState(false);

  async function set(completed: boolean, quiet = false) {
    if (saving || lesson.kind === "quiz") return;
    setSaving(true);
    try {
      const res = await postJson<{ moduleComplete: boolean; next: { kind: string; label: string; href: string } }>("/api/learner/lessons", { courseId: course.id, moduleId: mod.id, lessonId: lesson.id, completed });
      setDone(completed);
      if (completed && res.moduleComplete) {
        toast(`Module ${mod.number} completed! 🎉`);
        router.push(learnerHref.moduleComplete(course.id, mod.id));
        return;
      }
      if (!quiet || completed) toast(completed ? `Lesson completed! Next: ${res.next.label}` : "Marked as not completed");
      router.refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't update progress", "error");
    } finally {
      setSaving(false);
    }
  }
  /** The server completed the lesson from verified watch time. */
  const markVerified = () => {
    setDone(true);
    toast("Lesson completed!");
    router.refresh();
  };
  return { done, saving, set, markVerified };
}

/** Playback rules for the video or audio lesson on screen. */
function useLessonGuard({ course, mod, lesson }: { course: Course; mod: Module; lesson: Lesson }, completion: ReturnType<typeof useCompletion>, savedSec: number) {
  const router = useRouter();
  const guard = useWatchGuard({
    courseId: course.id,
    moduleId: mod.id,
    lessonId: lesson.id,
    durationSec: lessonDurationSec(lesson),
    savedSec,
    completed: completion.done,
    onCompleted: completion.markVerified,
  });
  const onEnded = async () => {
    if (await guard.finish()) router.push(learnerHref.moduleComplete(course.id, mod.id));
  };
  return { guard, onEnded };
}

function StateIcon({ state, active }: { state: LessonState; active: boolean }) {
  // every icon sits in the same 28px slot on a white backing so the timeline line stops at its edge
  const slot = "relative z-10 flex h-7 w-7 flex-none items-center justify-center";
  if (state === "completed")
    return (
      <span className={cn(slot, "rounded-full bg-[#16a34a] text-white")}>
        <Check className="h-4 w-4" strokeWidth={3.2} />
      </span>
    );
  if (active)
    return (
      <span className={slot}>
        <Play className="ml-0.5 h-6 w-6 fill-[#1a5cff] text-[#1a5cff]" strokeWidth={1.5} />
      </span>
    );
  if (state === "locked")
    return (
      <span className={cn(slot, "rounded-md bg-[#7c3aed] text-white")}>
        <Lock className="h-4 w-4" strokeWidth={2.6} />
      </span>
    );
  // not started yet
  return (
    <span className={cn(slot, "rounded-full bg-white text-[#1e2a6b]")}>
      <Clock className="h-7 w-7" strokeWidth={2.2} />
    </span>
  );
}

export function ModulePlaylist({ course, mod, lesson, snap, title, numbered }: { course: Course; mod: Module; lesson: Lesson; snap: LearnerSnapshot; title?: string; numbered?: boolean }) {
  const mp = moduleProgress(snap, course, mod);
  return (
    <section className={cn(CARD, "p-5")}>
      <div className="flex items-start justify-between gap-2">
        <h2 className={cn("text-lg font-bold leading-snug", NAVY)}>{title ?? `Module ${mod.number}: ${mod.title}`}</h2>
        {numbered && (
          <span className={cn("flex-none text-[15px] font-medium tabular-nums", NAVY)}>
            {mod.lessons.indexOf(lesson) + 1} / {mod.lessons.length}
          </span>
        )}
      </div>
      {!numbered && (
        <>
          <p className="mt-1 text-[15px] font-medium text-[#15803d]">
            {mp.done} of {mp.total} lessons completed
          </p>
          <div className="mt-2 flex items-center gap-3">
            <div className="h-3 flex-1 overflow-hidden rounded-full bg-[#e6ecf5]">
              <div className="h-full rounded-full bg-[#16a34a] transition-[width]" style={{ width: `${mp.percent}%` }} />
            </div>
            <span className={cn("w-10 text-right text-[15px] font-medium", NAVY)}>{mp.percent}%</span>
          </div>
        </>
      )}
      <ul className={cn("mt-4", numbered ? "space-y-1" : "space-y-1.5")}>
        {mod.lessons.map((l, i) => {
          const st = lessonState(snap, course, mod, l);
          const active = l.id === lesson.id;
          const row = (
            <>
              {numbered && <span className={cn("w-4 flex-none text-[15px]", active ? "font-semibold text-[#1a3fb8]" : "text-[#3d4b6b]")}>{i + 1}</span>}
              {numbered ? (
                st === "completed" ? (
                  <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-[#16a34a] text-white">
                    <Check className="h-[18px] w-[18px]" strokeWidth={3.2} />
                  </span>
                ) : active ? (
                  <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-[#1a5cff] text-white shadow-[0_2px_6px_-1px_rgba(26,92,255,0.55)]">
                    <Play className="ml-0.5 h-4 w-4 fill-current" />
                  </span>
                ) : (
                  <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-[#a3aec4] text-[13px] font-semibold text-white">{i + 1}</span>
                )
              ) : (
                <StateIcon state={st} active={active} />
              )}
              <span className="min-w-0">
                <span className={cn("block text-[15px]", numbered ? (active ? "font-semibold text-[#0d1b52]" : "font-medium text-[#16245a]") : "font-medium text-[#16245a]")}>
                  {l.number} {l.title}
                </span>
                <span className="block text-sm tabular-nums text-[#2f4a8a]">{l.durationLabel}</span>
              </span>
            </>
          );
          const cls = cn(
            "flex items-center gap-3 rounded-lg px-2 py-2",
            active ? "bg-[#e8f0fe] ring-1 ring-[#d3e1fb]" : st === "locked" ? "" : "hover:bg-[#f5f8ff]",
          );
          const last = i === mod.lessons.length - 1;
          return (
            <li key={l.id} className="relative">
              {/* timeline: joins this lesson icon to the next one */}
              {!numbered && !last && <span aria-hidden="true" className="absolute left-[21px] top-[calc(50%+14px)] h-[calc(100%-22px)] w-0.5 bg-[#d6deea]" />}
              {st === "locked" && !active ? (
                <div className={cn(cls, "cursor-not-allowed opacity-90")} title="Complete the previous lesson to unlock">
                  {row}
                </div>
              ) : (
                <Link href={learnerHref.lesson(course.id, mod.id, l.id)} className={cls} aria-current={active ? "page" : undefined}>
                  {row}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Resources({ lesson }: { lesson: Lesson }) {
  return (
    <section className={cn(CARD, "p-5")}>
      <h2 className={cn("text-lg font-bold", NAVY)}>Lesson Resources</h2>
      <ul className="mt-2 space-y-0.5">
        {lesson.resources.map((r) => (
          <ResourceRow key={r.id} id={r.id} name={r.name} format={r.format} />
        ))}
      </ul>
    </section>
  );
}

function AboutLesson({ lesson, audio }: { lesson: Lesson; audio?: boolean }) {
  return (
    <div className="space-y-5 text-[16px] text-[#1f2f5c]">
      <div>
        <h2 className={cn("text-xl font-bold", NAVY)}>About This Lesson</h2>
        <p className="mt-1.5 leading-relaxed">{lesson.about}</p>
      </div>
      <div>
        <h2 className={cn("text-xl font-bold", NAVY)}>Learning Objectives</h2>
        <ul className="mt-2 space-y-1.5">
          {lesson.objectives.map((o) => (
            <li key={o} className="flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 flex-none fill-[#16a34a] text-white" />
              {o}
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2 className={cn("text-xl font-bold", NAVY)}>{audio ? "Key Topics Covered" : "Key Topics"}</h2>
        <ul className="mt-2 space-y-1.5">
          {lesson.topics.map((t) => (
            <li key={t} className="flex items-center gap-3">
              <span className="ml-1.5 h-2 w-2 flex-none rounded-full bg-[#1f2f5c]" />
              {t}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function CompleteAction({ done, saving, onToggle, watch }: { done: boolean; saving: boolean; onToggle: () => void; watch?: WatchGuard }) {
  // video and audio complete themselves once enough has been watched
  if (!done && watch && watch.watchedSec < requiredSec(watch.durationSec)) {
    const percent = Math.floor((watch.watchedSec / watch.durationSec) * 100);
    return (
      <QuickAction icon={<Clock className="h-6 w-6" />} disabled>
        Watched {percent}% — completes at {Math.round((requiredSec(watch.durationSec) / watch.durationSec) * 100)}%
      </QuickAction>
    );
  }
  return (
    <QuickAction icon={saving ? <Loader2 className="h-5 w-5 animate-spin text-[#1a5cff]" /> : done ? <CheckCircle2 className="h-6 w-6 fill-[#16a34a] text-white" /> : <CheckSquare className="h-6 w-6 fill-[#1a5cff] text-white" />} onClick={onToggle} active={done}>
      {done ? "Completed — Mark as Incomplete" : "Mark as Completed"}
    </QuickAction>
  );
}

export function VideoLesson(props: LessonProps) {
  const ctx = useLessonContext(props);
  const { course, mod, lesson } = ctx;
  const toast = useToast();
  const completion = useCompletion(course, mod, lesson, ctx.done);
  const [tab, setTab] = useState<"video" | "notes" | "discussion" | "qa">("video");
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t === "notes" || t === "discussion" || t === "qa") setTab(t);
  }, []);
  const [counts, setCounts] = useState<{ discussion?: number; qa?: number }>({});
  const [report, setReport] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const notes = useRef<NotesHandle>(null);
  const slideTitle = course.id === "programming-with-python" ? `${lesson.title} in Python` : lesson.title;
  const key = `${course.id}~${mod.id}~${lesson.id}`;
  const { guard, onEnded } = useLessonGuard(ctx, completion, props.watchedSec ?? 0);

  async function downloadVideo() {
    if (lesson.media?.fileId) {
      const a = document.createElement("a");
      a.href = studioFileHref(lesson.media.fileId, false);
      a.download = lesson.media.fileName || `${lesson.title}.mp4`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast("Video download started");
      return;
    }
    setDownloading(true);
    try {
      saveBlob(await recordLessonVideo(slideTitle, lesson.tagline ?? lesson.subtitle), `${lesson.number} ${lesson.title}.webm`);
      toast("Video downloaded");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't create the video", "error");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <SharedShell>
      <LessonHeader {...ctx} subtitle={course.id === "programming-with-python" ? `${lesson.subtitle} in Python.` : lesson.subtitle} />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_372px]">
        <div className="flex min-w-0 flex-col gap-5">
          {lesson.media?.fileId ? (
            <LessonMediaPlayer kind="video" label={`${lesson.title} video`} src={studioFileHref(lesson.media.fileId, true)} guard={guard} onEnded={onEnded} />
          ) : (
            <VideoPlayer
              label={`${lesson.title} video`}
              durationSec={guard.durationSec}
              guard={guard}
              art={<LessonSlide cover={course.cover} title={slideTitle} tagline={lesson.tagline} code={lesson.codeArt} thumbnailFileId={course.thumbnailFileId} />}
              onEnded={onEnded}
            />
          )}
          <section className={cn(CARD, "p-4 sm:p-5")}>
            <div className="flex flex-col gap-2 border-b border-[#eef2f8] sm:flex-row sm:items-center sm:justify-between">
              <div className="flex overflow-x-auto" role="tablist">
                {[
                  { id: "video" as const, label: "Video" },
                  { id: "notes" as const, label: "Notes" },
                  { id: "discussion" as const, label: `Discussion${counts.discussion !== undefined ? ` (${counts.discussion})` : ""}` },
                  { id: "qa" as const, label: `Q&A${counts.qa !== undefined ? ` (${counts.qa})` : ""}` },
                ].map((t) => (
                  <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={cn("whitespace-nowrap border-b-[3px] px-5 py-3 text-[16px]", tab === t.id ? "border-[#1a5cff] font-semibold text-[#1a3fb8]" : "border-transparent text-[#3d4b6b] hover:text-[#0d1b52]")}>
                    {t.label}
                  </button>
                ))}
              </div>
              <button type="button" onClick={downloadVideo} disabled={downloading} className={cn(BTN_SOFT, "mb-2 h-10 text-[15px] sm:mb-0")}>
                {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                Download Video
              </button>
            </div>
            <div className="pt-4">
              {tab === "video" && <AboutLesson lesson={lesson} />}
              {tab === "notes" && <NotesPanel ref={notes} noteKey={key} />}
              {tab === "discussion" && <Thread threadKey={key} kind="discussion" onCount={(n) => setCounts((c) => ({ ...c, discussion: n }))} />}
              {tab === "qa" && <Thread threadKey={key} kind="qa" onCount={(n) => setCounts((c) => ({ ...c, qa: n }))} />}
            </div>
          </section>
        </div>
        <aside className="flex flex-col gap-5">
          <ModulePlaylist course={course} mod={mod} lesson={lesson} snap={props.snap} />
          <Resources lesson={lesson} />
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Quick Actions</h2>
            <ul className="mt-2">
              <QuickAction
                icon={<NotebookPen className="h-6 w-6 text-[#1a5cff]" />}
                onClick={() => {
                  setTab("notes");
                  setTimeout(() => notes.current?.focus(), 150);
                }}
              >
                Add to Notebook
              </QuickAction>
              <CompleteAction done={completion.done} saving={completion.saving} onToggle={() => completion.set(!completion.done)} watch={guard} />
              <QuickAction icon={<Flag className="h-6 w-6 fill-[#1a5cff] text-[#1a5cff]" />} onClick={() => setReport(true)}>
                Report an Issue
              </QuickAction>
            </ul>
          </section>
        </aside>
      </div>
      {report && <ReportIssueModal context={`${course.title} — ${lesson.number} ${lesson.title}`} onClose={() => setReport(false)} />}
    </SharedShell>
  );
}

export function AudioLesson(props: LessonProps) {
  const ctx = useLessonContext(props);
  const { course, mod, lesson } = ctx;
  const toast = useToast();
  const completion = useCompletion(course, mod, lesson, ctx.done);
  const [tab, setTab] = useState<"overview" | "transcript" | "notes" | "discussion" | "qa">("overview");
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t === "transcript" || t === "notes" || t === "discussion" || t === "qa") setTab(t);
  }, []);
  const [counts, setCounts] = useState<{ discussion?: number; qa?: number }>({});
  const [report, setReport] = useState(false);
  const playlistKey = `playlist:${course.id}~${mod.id}~${lesson.id}`;
  const [inPlaylist, setInPlaylist] = useState(props.snap.bookmarks.includes(playlistKey));
  const key = `${course.id}~${mod.id}~${lesson.id}`;
  const { guard, onEnded } = useLessonGuard(ctx, completion, props.watchedSec ?? 0);
  const words = lesson.title.split(" ");

  async function togglePlaylist() {
    try {
      await postJson("/api/learner/bookmarks", { key: playlistKey, on: !inPlaylist });
      setInPlaylist(!inPlaylist);
      toast(inPlaylist ? "Removed from your playlist" : "Added to your playlist");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't update playlist", "error");
    }
  }

  return (
    <SharedShell>
      <LessonHeader {...ctx} title={`${lesson.number} ${lesson.title} (Audio)`} />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_368px]">
        <div className="flex min-w-0 flex-col gap-5">
          {lesson.media?.fileId ? (
            <LessonMediaPlayer
              kind="audio"
              label={`${lesson.title} audio`}
              src={studioFileHref(lesson.media.fileId, true)}
              guard={guard}
              onEnded={onEnded}
              header={
                <div className="flex items-center gap-8">
                  <MicTile className="h-28 w-28 flex-none" />
                  <div className="text-white">
                    <p className="text-2xl font-bold leading-tight">{lesson.title}</p>
                    <p className="mt-2 text-sm text-[#dbeafe]">{lesson.tagline ?? lesson.subtitle}</p>
                  </div>
                </div>
              }
            />
          ) : (
            <AudioPlayer
              label={`${lesson.title} audio`}
              durationSec={guard.durationSec}
              guard={guard}
              onEnded={onEnded}
              art={
                <div className="flex items-center gap-8">
                  <MicTile className="h-40 w-40 flex-none" />
                  <div className="text-white">
                    <p className="text-[34px] font-bold leading-tight">{words.slice(0, 2).join(" ")}</p>
                    <p className="text-[34px] font-bold leading-tight">{words.slice(2).join(" ")}</p>
                    <p className="mt-3 max-w-md text-lg text-[#dbeafe]">{lesson.tagline ?? lesson.subtitle}</p>
                  </div>
                </div>
              }
            />
          )}
          <section className={cn(CARD, "p-4 sm:p-5")}>
            <div className="flex overflow-x-auto border-b border-[#eef2f8]" role="tablist">
              {[
                { id: "overview" as const, label: "Overview" },
                { id: "transcript" as const, label: "Transcript" },
                { id: "notes" as const, label: "Notes" },
                { id: "discussion" as const, label: `Discussion${counts.discussion !== undefined ? ` (${counts.discussion})` : ""}` },
                { id: "qa" as const, label: `Q&A${counts.qa !== undefined ? ` (${counts.qa})` : ""}` },
              ].map((t) => (
                <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={cn("whitespace-nowrap border-b-[3px] px-5 py-3 text-[16px]", tab === t.id ? "border-[#1a5cff] font-semibold text-[#1a3fb8]" : "border-transparent text-[#3d4b6b] hover:text-[#0d1b52]")}>
                  {t.label}
                </button>
              ))}
            </div>
            <div className="pt-4">
              {tab === "overview" && <AboutLesson lesson={lesson} audio />}
              {tab === "transcript" && (
                <ol className="space-y-2 text-[15px] text-[#1f2f5c]">
                  {(lesson.transcript ?? [`00:00 — ${lesson.about}`]).map((line) => (
                    <li key={line} className="rounded-md bg-[#f8faff] px-3 py-2">
                      {line}
                    </li>
                  ))}
                </ol>
              )}
              {tab === "notes" && <NotesPanel noteKey={key} />}
              {tab === "discussion" && <Thread threadKey={key} kind="discussion" onCount={(n) => setCounts((c) => ({ ...c, discussion: n }))} />}
              {tab === "qa" && <Thread threadKey={key} kind="qa" onCount={(n) => setCounts((c) => ({ ...c, qa: n }))} />}
            </div>
          </section>
        </div>
        <aside className="flex flex-col gap-5">
          <ModulePlaylist course={course} mod={mod} lesson={lesson} snap={props.snap} title={`Audio Playlist (Module ${mod.number})`} numbered />
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Lesson Resources</h2>
            <ul className="mt-2 space-y-0.5">
              {lesson.resources.map((r) => (
                <ResourceRow key={r.id} id={r.id} name={r.name} format={r.format} />
              ))}
            </ul>
          </section>
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Quick Actions</h2>
            <ul className="mt-2">
              <QuickAction icon={inPlaylist ? <CheckCircle2 className="h-6 w-6 fill-[#16a34a] text-white" /> : <Plus className="h-6 w-6 rounded bg-[#1a5cff] p-0.5 text-white" />} onClick={togglePlaylist} active={inPlaylist}>
                {inPlaylist ? "In Your Playlist" : "Add to Playlist"}
              </QuickAction>
              <CompleteAction done={completion.done} saving={completion.saving} onToggle={() => completion.set(!completion.done)} watch={guard} />
              <li>
                <a href={fileHref(`audio-${key}`)} download className="flex w-full items-center gap-4 rounded-md px-1 py-2 text-[15px] font-medium text-[#1a3fb8] hover:bg-[#f3f7ff]">
                  <span className="flex h-6 w-6 items-center justify-center">
                    <Download className="h-6 w-6 text-[#1a5cff]" />
                  </span>
                  Download Audio
                </a>
              </li>
              <QuickAction icon={<Flag className="h-6 w-6 fill-[#1a5cff] text-[#1a5cff]" />} onClick={() => setReport(true)}>
                Report an Issue
              </QuickAction>
            </ul>
          </section>
        </aside>
      </div>
      {report && <ReportIssueModal context={`${course.title} — ${lesson.number} ${lesson.title}`} onClose={() => setReport(false)} />}
    </SharedShell>
  );
}

export function ReadingLesson(props: LessonProps) {
  const ctx = useLessonContext(props);
  const { course, mod, lesson } = ctx;
  const toast = useToast();
  const completion = useCompletion(course, mod, lesson, ctx.done);
  const bookmarkKey = `lesson:${course.id}~${mod.id}~${lesson.id}`;
  const [bookmarked, setBookmarked] = useState(props.snap.bookmarks.includes(bookmarkKey));
  const [size, setSize] = useState(1);
  const [dark, setDark] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [report, setReport] = useState(false);
  const key = `${course.id}~${mod.id}~${lesson.id}`;
  const mp = moduleProgress(props.snap, course, mod);
  const position = mod.lessons.indexOf(lesson) + 1;

  async function toggleBookmark() {
    try {
      await postJson("/api/learner/bookmarks", { key: bookmarkKey, on: !bookmarked });
      setBookmarked(!bookmarked);
      toast(bookmarked ? "Bookmark removed" : "Lesson bookmarked");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't update bookmark", "error");
    }
  }

  return (
    <SharedShell>
      <LessonHeader {...ctx} />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className={cn(CARD, "min-w-0 p-4 sm:p-6", dark && "border-[#1e293b] bg-[#0f172a]")}>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <div className="flex overflow-hidden rounded-md border border-[#dbe5f7] bg-white">
              {[
                { label: "A−", v: 0.9, aria: "Smaller text" },
                { label: "A", v: 1, aria: "Default text size" },
                { label: "A+", v: 1.15, aria: "Larger text" },
              ].map((b) => (
                <button key={b.label} type="button" onClick={() => setSize(b.v)} aria-label={b.aria} aria-pressed={size === b.v} className={cn("h-11 w-11 text-[15px] font-medium text-[#1a3fb8]", size === b.v ? "bg-[#e2eafc]" : "hover:bg-[#f3f7ff]")}>
                  {b.label}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setDark((d) => !d)} aria-pressed={dark} aria-label="Toggle dark reading mode" className="flex h-11 w-11 items-center justify-center rounded-md border border-[#dbe5f7] bg-white text-[#0d1b52] hover:bg-[#f3f7ff]">
              <SunMoon className="h-6 w-6" />
            </button>
            <a href={fileHref(`lessonpdf-${key}`)} download className={cn(BTN_SOFT, "h-11 text-[15px]")}>
              <Download className="h-5 w-5" /> Download PDF
            </a>
          </div>
          <Article blocks={lesson.article ?? []} scale={size} dark={dark} />
        </section>

        <aside className="flex flex-col gap-5">
          <section className={cn(CARD, "p-5")}>
            <div className="flex items-center justify-between">
              <h2 className={cn("text-lg font-bold", NAVY)}>Lesson Content</h2>
              <span className={cn("text-[15px]", NAVY)}>
                {position} / {mod.lessons.length}
              </span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#e5eaf2]">
              <div className="h-full rounded-full bg-[#16a34a]" style={{ width: `${mp.percent}%` }} />
            </div>
            <ul className="mt-3 space-y-1">
              {mod.lessons.map((l) => {
                const st = lessonState(props.snap, course, mod, l);
                const active = l.id === lesson.id;
                const icon =
                  st === "completed" ? (
                    <CheckCircle2 className="h-7 w-7 flex-none fill-[#16a34a] text-white" />
                  ) : active ? (
                    <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-[#1a5cff] text-white">
                      <Square className="h-3.5 w-3.5 fill-white" />
                    </span>
                  ) : st === "locked" ? (
                    <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-[#5b6479] text-white">
                      <Lock className="h-3.5 w-3.5" />
                    </span>
                  ) : (
                    <Circle className="h-7 w-7 flex-none text-[#5b6479]" />
                  );
                const row = (
                  <>
                    {icon}
                    <span className={cn("text-[15px]", active ? "font-semibold text-[#1a3fb8]" : "text-[#1f2f5c]")}>
                      {l.number} {l.title}
                    </span>
                  </>
                );
                const cls = cn("flex items-center gap-3 rounded-lg px-2 py-2", active ? "bg-[#eef3fd]" : st !== "locked" && "hover:bg-[#f8faff]");
                return <li key={l.id}>{st === "locked" && !active ? <div className={cn(cls, "cursor-not-allowed")} title="Finish the earlier lessons to unlock">{row}</div> : <Link href={learnerHref.lesson(course.id, mod.id, l.id)} className={cls}>{row}</Link>}</li>;
              })}
            </ul>
          </section>
          <Resources lesson={lesson} />
          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Quick Actions</h2>
            <ul className="mt-2">
              <QuickAction icon={<Bookmark className={cn("h-6 w-6 text-[#1a5cff]", "fill-[#1a5cff]")} />} onClick={toggleBookmark} active={bookmarked}>
                {bookmarked ? "Bookmarked" : "Bookmark This Lesson"}
              </QuickAction>
              <CompleteAction done={completion.done} saving={completion.saving} onToggle={() => completion.set(!completion.done)} />
              <QuickAction icon={<NotebookPen className="h-6 w-6 text-[#1a5cff]" />} onClick={() => setNotesOpen(true)}>
                Add to Notes
              </QuickAction>
              <QuickAction icon={<Flag className="h-6 w-6 fill-[#1a5cff] text-[#1a5cff]" />} onClick={() => setReport(true)}>
                Report an Issue
              </QuickAction>
            </ul>
          </section>
        </aside>
      </div>
      {notesOpen && (
        <Modal title={`Notes — ${lesson.number} ${lesson.title}`} onClose={() => setNotesOpen(false)} wide>
          <NotesPanel noteKey={key} />
        </Modal>
      )}
      {report && <ReportIssueModal context={`${course.title} — ${lesson.number} ${lesson.title}`} onClose={() => setReport(false)} />}
    </SharedShell>
  );
}

function Article({ blocks, scale, dark }: { blocks: ArticleBlock[]; scale: number; dark: boolean }) {
  const toast = useToast();
  const text = dark ? "text-[#e2e8f0]" : "text-[#1f2f5c]";
  const heading = dark ? "text-white" : NAVY;
  let first = true;
  return (
    <article className="mt-4 space-y-4" style={{ fontSize: `${16 * scale}px` }}>
      {blocks.map((b, i) => {
        if (b.type === "h") {
          const isTitle = first;
          first = false;
          return isTitle ? (
            <h2 key={i} className={cn("text-[2.1em] font-extrabold leading-tight", heading)}>
              {b.text}
            </h2>
          ) : (
            <h3 key={i} className={cn("border-t pt-5 text-[1.3em] font-bold", dark ? "border-white/10" : "border-[#e3e9f5]", heading, i > 0 && blocks[i - 1].type !== "p" && "border-t-0 pt-0")}>
              {b.text}
            </h3>
          );
        }
        if (b.type === "p")
          return (
            <p key={i} className={cn("leading-relaxed", text)}>
              {b.text}
            </p>
          );
        if (b.type === "takeaway")
          return (
            <div key={i} className={cn("flex gap-4 rounded-lg p-4", dark ? "bg-white/5" : "bg-[#eef3fd]")}>
              <Lightbulb className="h-8 w-8 flex-none text-[#0d1b52]" />
              <div>
                <p className={cn("font-bold", heading)}>{b.title}</p>
                <p className={text}>{b.text}</p>
              </div>
            </div>
          );
        if (b.type === "code")
          return (
            <div key={i} className={cn("relative overflow-hidden rounded-lg border", dark ? "border-white/10 bg-[#020617]" : "border-[#e3e9f5] bg-[#f8faff]")}>
              <button
                type="button"
                onClick={() =>
                  navigator.clipboard
                    .writeText(b.lines.join("\n"))
                    .then(() => toast("Code copied to clipboard"))
                    .catch(() => toast("Couldn't copy", "error"))
                }
                className={cn("absolute right-3 top-2 flex items-center gap-1.5 rounded px-2 py-1 text-sm", dark ? "text-[#cbd5e1] hover:bg-white/10" : "text-[#1f2f5c] hover:bg-[#e2eafc]")}
              >
                <Copy className="h-4 w-4" /> Copy Code
              </button>
              <pre className="overflow-x-auto py-3 font-mono text-[0.88em] leading-7">
                {b.lines.map((line, n) => (
                  <div key={n} className="flex">
                    <span className={cn("w-10 flex-none select-none border-r pr-3 text-right", dark ? "border-white/10 text-[#64748b]" : "border-[#e3e9f5] text-[#7a869f]")}>{n + 1}</span>
                    <code className={cn("whitespace-pre pl-4", dark ? "text-[#bfdbfe]" : "text-[#1e3a8a]")}>{highlight(line)}</code>
                  </div>
                ))}
              </pre>
            </div>
          );
        return (
          <div key={i} className={cn("overflow-x-auto rounded-lg border", dark ? "border-white/10" : "border-[#e3e9f5]")}>
            <table className="w-full text-left text-[0.95em]">
              <thead className={dark ? "bg-white/5" : "bg-[#f3f6fb]"}>
                <tr>
                  {b.head.map((h) => (
                    <th key={h} className={cn("border-b px-4 py-3 font-bold", dark ? "border-white/10" : "border-[#e3e9f5]", heading)}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {b.rows.map((row) => (
                  <tr key={row[0]}>
                    {row.map((cell, c) => (
                      <td key={c} className={cn("border-b px-4 py-3", dark ? "border-white/10" : "border-[#eef2f8]", c !== 1 ? "font-mono text-[#c2410c]" : text)}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </article>
  );
}

/** Tiny HTML-ish highlighter: tags blue, attribute values green, text navy. */
function highlight(line: string) {
  const parts = line.split(/(<\/?[\w!-]+|"[^"]*"|>)/g).filter(Boolean);
  return parts.map((p, i) => (
    <span key={i} className={p.startsWith("<") || p === ">" ? "text-[#b91c1c]" : p.startsWith('"') ? "text-[#15803d]" : undefined}>
      {p}
    </span>
  ));
}
