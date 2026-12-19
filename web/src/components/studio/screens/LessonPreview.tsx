"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  ClipboardList,
  Folder,
  Search,
  ShieldCheck,
  Users,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bookmark,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock3,
  Download,
  Flag,
  FolderDown,
  Home,
  MessageSquare,
  NotebookPen,
  Pencil,
  Share2,
  Signal,
  Tag,
  Target,
  FileText,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { bytes, hm, resourceHref, studioFileHref } from "@/lib/studio/format";
import type {
  LessonType,
  StudioCourse,
  StudioLesson,
  StudioModule,
} from "@/lib/studio/types";
import { ReportIssueModal, shareLink } from "@/components/learner/kit";
import { LessonTitleSlide } from "../art";
import { StudioAudioPlayer } from "../audioPlayer";
import { StudioVideoPlayer } from "../videoPlayer";
import { TypeIcon, lessonHref, mediaHref } from "../builderKit";
import { RichTextView } from "../editor";
import { locateLesson } from "../lessonKit";
import {
  ActionMenu,
  BTN,
  BTN_WHITE,
  Badge,
  Card,
  Donut,
  INPUT,
  Initials,
  MUTED,
  NAVY,
  SCARD,
  Studio,
  StudioHero,
  UnderlineTabs,
  useStudio,
} from "../kit";
import { FileKindIcon } from "./ModuleBuilder";
import { accountStorage } from "@/lib/clientStorage";

type Tab = "overview" | "resources" | "transcript" | "discussion" | "notes";
type Comment = {
  id: string;
  name: string;
  text: string;
  ago: string;
  mine?: boolean;
};

const SAMPLE_COMMENTS: [string, string][] = [
  ["Sarah Khan", "This lesson made everything so much clearer, thank you!"],
  ["Md. Rahim", "Could you share another example of this in a real project?"],
  ["Tasnim Ahmed", "The resources were really helpful for practice."],
  ["Junaid Khan", "Loved the pace of this lesson."],
  ["Sumaiya Farah", "Is there a quiz for this part as well?"],
  ["Nusrat Jahan", "Great explanation of the basics."],
  ["Tanvir Ahmed", "I finally understand the structure now."],
  ["Mehedi Hasan", "The examples helped me fix my own project."],
  ["Sadia Afrin", "Very well organized content."],
  ["Rafiul Karim", "Can we get the slides as a PDF?"],
  ["Tanzila Islam", "Short and to the point — perfect."],
  ["Fahim Chowdhury", "Looking forward to the next lesson!"],
];

function useStored<T>(key: string, fallback: T) {
  const [v, setV] = useState<T>(fallback);
  useEffect(() => {
    try {
      const raw = accountStorage.get(key);
      if (raw) setV(JSON.parse(raw));
    } catch {
      /* storage unavailable */
    }
  }, [key]);
  const save = (next: T) => {
    setV(next);
    try {
      accountStorage.set(key, JSON.stringify(next));
    } catch {
      /* storage unavailable */
    }
  };
  return [v, save] as const;
}

export function LessonPreview({
  course,
  module: mod,
  lesson,
  trainerName,
}: {
  course: StudioCourse;
  module: StudioModule;
  lesson: StudioLesson;
  trainerName: string;
}) {
  const { toast, router } = useStudio();
  const { prev, next, index, moduleIndex } = locateLesson(course, mod, lesson);
  const [tab, setTab] = useState<Tab>("overview");
  const [done, setDone] = useStored<string[]>(
    `studio-preview-done-${course.id}`,
    [],
  );
  const [bookmarked, setBookmarked] = useStored<boolean>(
    `studio-preview-bm-${lesson.id}`,
    false,
  );
  const [notes, setNotes] = useStored<string>(
    `studio-preview-notes-${lesson.id}`,
    "",
  );
  const [replies, setReplies] = useStored<Comment[]>(
    `studio-preview-comments-${lesson.id}`,
    [],
  );
  const [draftNote, setDraftNote] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [report, setReport] = useState(false);
  const complete = done.includes(lesson.id);
  const sample: Comment[] = SAMPLE_COMMENTS.map(([name, text], i) => ({
    id: `s${i}`,
    name,
    text,
    ago: `${i + 1} day${i ? "s" : ""} ago`,
  }));
  const comments = [...replies, ...sample];

  const markComplete = () => {
    if (complete) {
      setDone(done.filter((x) => x !== lesson.id));
      toast("Marked as not complete.");
    } else {
      setDone([...done, lesson.id]);
      toast("Lesson marked as complete.");
    }
  };

  const topics =
    lesson.tags.length >= 3
      ? lesson.tags.slice(0, 3)
      : ["Structure", "Elements", "Real-world Use Cases"];
  const duration = lesson.media?.durationSec ?? lesson.durationMin * 60;
  const media = lesson.media;
  const checks = [
    {
      ok: complete || lesson.type !== "Video",
      label:
        lesson.type === "Audio"
          ? "Audio listened"
          : lesson.type === "Video"
            ? "Video watched"
            : "Content viewed",
    },
    {
      ok: complete || lesson.resources.length === 0,
      label: "Resources viewed",
    },
    {
      ok: lesson.completionMode !== "quiz" || complete,
      label:
        lesson.completionMode === "quiz" ? "Quiz passed" : "Quiz not required",
    },
    { ok: complete, label: "Lesson completed" },
  ];
  const pct = Math.round(
    (checks.filter((c) => c.ok).length / checks.length) * 100,
  );

  const finish = () =>
    !done.includes(lesson.id) && setDone([...done, lesson.id]);
  let player: JSX.Element;
  if (lesson.type === "Video") {
    player = (
      <StudioVideoPlayer
        art={
          <LessonTitleSlide
            moduleLabel={`Module ${moduleIndex + 1}: ${mod.title}`}
            title={lesson.title}
            topics={topics}
            badge={course.tags[0] ?? "Learn"}
          />
        }
        durationSec={duration}
        src={media?.fileId ? studioFileHref(media.fileId, true) : undefined}
        transcript={lesson.transcript}
        label={`${lesson.title} player`}
        onEnded={finish}
      />
    );
  } else if (lesson.type === "Audio") {
    player = (
      <StudioAudioPlayer
        title={lesson.title}
        durationSec={duration}
        src={media?.fileId ? studioFileHref(media.fileId, true) : undefined}
      />
    );
  } else {
    player = (
      <div className="flex aspect-video w-full flex-col overflow-y-auto bg-white p-6">
        <span className="flex items-center gap-2 text-sm font-semibold text-[#1a3fb8]">
          <TypeIcon type={lesson.type} /> {lesson.type}
        </span>
        <h2 className="mt-2 text-2xl font-extrabold text-[#0b1f8f]">
          {lesson.title}
        </h2>
        {lesson.content ? (
          <RichTextView
            text={lesson.content}
            className="mt-3 text-sm text-[#26407f]"
          />
        ) : (
          <p className={cn("mt-3 text-sm", MUTED)}>
            {lesson.description ||
              "This lesson has no content yet. Add it in the Lesson Builder."}
          </p>
        )}
      </div>
    );
  }

  const lessonDone = (id: string) => done.includes(id);

  return (
    <Studio>
      <StudioHero
        title="Lesson Player"
        screen="Screen 10"
        subtitle="Preview and manage your lesson as learners will experience it."
        tagline={["Teach", "Inspire", "Empower", "a Brighter Tomorrow"]}
      />

      <section className="px-1">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-[13px] text-[#4b5a7a]"
        >
          <Home className="h-3.5 w-3.5" />
          <Link href="/studio/courses" className="hover:underline">
            My Courses
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link
            href={`/studio/courses/${course.id}`}
            className="hover:underline"
          >
            {course.title}
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link
            href={`/studio/courses/${course.id}/modules/${mod.id}`}
            className="hover:underline"
          >
            Module {moduleIndex + 1}: {mod.title}
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-[#0d1b52]">Lesson {index + 1}</span>
        </nav>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex flex-wrap items-center gap-3 text-[24px] font-extrabold text-[#0b1f8f]">
              <CalendarCheck className="h-7 w-7 fill-[#1a5cff] text-white" />{" "}
              {lesson.title}{" "}
              <Badge className="gap-1">
                {lesson.status === "Published" && (
                  <CheckCircle2 className="h-3.5 w-3.5 fill-[#16a34a] text-white" />
                )}
                {lesson.status}
              </Badge>
            </h1>
            <p className={cn("mt-1 text-sm", MUTED)}>{lesson.description}</p>
          </div>
          <div className="flex gap-2">
            <Link
              href={lessonHref(course.id, mod.id, lesson.id)}
              className={cn(BTN_WHITE, "h-10 border-[#1a5cff] text-sm")}
            >
              <Pencil className="h-4 w-4" /> Edit Lesson
            </Link>
            <Link
              href={`/studio/courses/${course.id}?tab=analytics`}
              className={cn(BTN_WHITE, "h-10 text-sm")}
            >
              <BarChart3 className="h-4 w-4" /> View Analytics
            </Link>
            <ActionMenu
              trigger={
                <span className="flex h-10 w-10 items-center justify-center rounded-md border border-[#d5e1f7] font-bold text-[#1a3fb8]">
                  •••
                </span>
              }
              items={[
                ...(lesson.type === "Video" || lesson.type === "Audio"
                  ? [
                      {
                        label: `Manage ${lesson.type}`,
                        href: mediaHref(
                          course.id,
                          mod.id,
                          lesson.id,
                          lesson.type,
                        ),
                      },
                    ]
                  : []),
                {
                  label: "Open Module Builder",
                  href: `/studio/courses/${course.id}/modules/${mod.id}`,
                },
                {
                  label: "Reset preview progress",
                  onClick: () => {
                    setDone([]);
                    toast("Preview progress reset.");
                  },
                },
                {
                  label: "Copy lesson link",
                  onClick: () =>
                    shareLink(
                      `${lessonHref(course.id, mod.id, lesson.id)}/preview`,
                      lesson.title,
                      toast,
                    ),
                },
              ]}
            />
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="self-start overflow-hidden rounded-xl border-[6px] border-[#0b1433] bg-[#0b1433] shadow-lg">
          {player}
        </div>
        <Card
          title={`Lesson Playlist (Module ${moduleIndex + 1})`}
          icon={<ClipboardList className="fill-[#1a5cff] text-white" />}
          action={
            <Link
              href={`/studio/courses/${course.id}/modules/${mod.id}`}
              className={cn(BTN_WHITE, "h-9 border-[#1a5cff] text-sm")}
            >
              View Module
            </Link>
          }
        >
          <p className={cn("-mt-2 mb-2 pl-7 text-xs", MUTED)}>
            {mod.lessons.length} lessons • {hm(mod.durationMin)}
          </p>
          <ol className="space-y-1.5">
            {mod.lessons.map((l, i) => (
              <li key={l.id}>
                <Link
                  href={`${lessonHref(course.id, mod.id, l.id)}/preview`}
                  className={cn(
                    "flex items-center gap-3 rounded-lg p-2",
                    l.id === lesson.id ? "bg-[#e8f0ff]" : "hover:bg-[#f7f9fd]",
                  )}
                >
                  <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-[#e3e9f5] text-xs font-bold text-[#1a3fb8]">
                    {i + 1}
                  </span>
                  <SolidTypeIcon type={l.type} />
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block truncate text-[13px] font-semibold",
                        NAVY,
                      )}
                    >
                      {l.title}
                    </span>
                    <span className={cn("block text-xs", MUTED)}>
                      {l.type} • {l.durationMin} min
                    </span>
                  </span>
                  {lessonDone(l.id) ? (
                    <CheckCircle2 className="h-6 w-6 flex-none fill-[#16a34a] text-white" />
                  ) : (
                    <Circle
                      className="h-6 w-6 flex-none text-[#94a3b8]"
                      strokeWidth={1.6}
                    />
                  )}
                </Link>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-4">
          <div
            className={cn(
              SCARD,
              "flex items-end justify-between gap-3 px-4 pt-3",
            )}
          >
            <div className="min-w-0 flex-1 overflow-x-auto">
              <UnderlineTabs<Tab>
                value={tab}
                onChange={setTab}
                tabs={[
                  {
                    id: "overview",
                    label: (
                      <TabLabel
                        icon={
                          <Search
                            className="h-5 w-5 text-[#1a5cff]"
                            strokeWidth={2.6}
                          />
                        }
                        text="Overview"
                      />
                    ),
                  },
                  {
                    id: "resources",
                    label: (
                      <TabLabel
                        icon={
                          <FileText className="h-5 w-5 fill-[#1a5cff] text-white" />
                        }
                        text={`Resources (${lesson.resources.length})`}
                      />
                    ),
                  },
                  {
                    id: "transcript",
                    label: (
                      <TabLabel
                        icon={
                          <ClipboardList className="h-5 w-5 fill-[#1a5cff] text-white" />
                        }
                        text="Transcript"
                      />
                    ),
                  },
                  {
                    id: "discussion",
                    label: (
                      <TabLabel
                        icon={
                          <MessageSquare className="h-5 w-5 fill-[#1a5cff] text-white" />
                        }
                        text={`Discussion (${comments.length})`}
                      />
                    ),
                  },
                  {
                    id: "notes",
                    label: (
                      <TabLabel
                        icon={
                          <NotebookPen
                            className="h-5 w-5 text-[#1a5cff]"
                            strokeWidth={2.4}
                          />
                        }
                        text="Notes"
                      />
                    ),
                  },
                ]}
              />
            </div>
            <div className="mb-2 flex flex-none gap-2">
              <button
                type="button"
                onClick={markComplete}
                className={cn(
                  complete ? BTN : BTN_WHITE,
                  "h-9 text-sm",
                  !complete && "border-[#1a5cff]",
                )}
              >
                <CheckCircle2 className="h-4 w-4" />{" "}
                {complete ? "Completed" : "Mark as Complete"}
              </button>
              <button
                type="button"
                aria-pressed={bookmarked}
                aria-label={bookmarked ? "Remove bookmark" : "Bookmark lesson"}
                onClick={() => {
                  setBookmarked(!bookmarked);
                  toast(
                    bookmarked ? "Bookmark removed." : "Lesson bookmarked.",
                  );
                }}
                className="flex h-9 w-9 flex-none items-center justify-center rounded-md border border-[#1a5cff] bg-white text-[#1a3fb8] hover:bg-[#f3f7ff]"
              >
                <Bookmark
                  className={cn("h-5 w-5", bookmarked && "fill-[#1a5cff]")}
                />
              </button>
            </div>
          </div>

          {tab === "overview" && (
            <>
              <Card
                title="Lesson Description"
                icon={<FileText className="fill-[#1a5cff] text-white" />}
              >
                {lesson.content ? (
                  <RichTextView
                    text={lesson.content}
                    className="text-sm text-[#26407f]"
                  />
                ) : (
                  <p className="text-sm text-[#26407f]">
                    {lesson.description || "No description yet."}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-[13px] text-[#26407f]">
                  <span className="flex items-center gap-1.5">
                    <Clock3 className="h-4 w-4" /> {lesson.durationMin} minutes
                  </span>
                  <span className="flex items-center gap-1.5">
                    <TypeIcon type={lesson.type} /> {lesson.type} Lesson
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Signal className="h-4 w-4" /> {lesson.level}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Tag className="h-4 w-4" />{" "}
                    {lesson.tags.join(", ") || course.category}
                  </span>
                </div>
              </Card>
              <Card
                title="What You'll Learn"
                icon={<Target className="text-[#1a5cff]" strokeWidth={2.6} />}
              >
                <ul className="space-y-2 rounded-lg border border-[#eef2f8] p-3">
                  {lesson.objectives.map((o) => (
                    <li
                      key={o}
                      className="flex items-center gap-2 text-[13.5px] text-[#26407f]"
                    >
                      <CheckCircle2 className="h-5 w-5 flex-none fill-[#1a5cff] text-white" />{" "}
                      {o}
                    </li>
                  ))}
                  {lesson.objectives.length === 0 && (
                    <li className={cn("text-sm", MUTED)}>
                      No objectives set for this lesson.
                    </li>
                  )}
                </ul>
              </Card>
            </>
          )}
          {tab === "resources" && (
            <Card title="Resources" icon={<FolderDown />}>
              <ul className="divide-y divide-[#eef2f8]">
                {lesson.resources.map((r) => (
                  <li
                    key={r.id}
                    className="flex items-center gap-2.5 py-2 text-[13px]"
                  >
                    <FileKindIcon name={r.url ? "x.url" : r.name} />
                    <span className={cn("flex-1", NAVY)}>{r.name}</span>
                    <span className={MUTED}>
                      {r.url ? "Link" : bytes(r.sizeBytes)}
                    </span>
                    <a
                      href={resourceHref(r, lesson.title)}
                      {...(r.url
                        ? { target: "_blank", rel: "noopener noreferrer" }
                        : { download: true })}
                      className="flex items-center gap-1 text-sm font-medium text-[#1a5cff] hover:underline"
                    >
                      <Download className="h-4 w-4" />{" "}
                      {r.url ? "Open" : "Download"}
                    </a>
                  </li>
                ))}
              </ul>
              {lesson.resources.length === 0 && (
                <p className={cn("py-4 text-center text-sm", MUTED)}>
                  No resources for this lesson.
                </p>
              )}
            </Card>
          )}
          {tab === "transcript" && (
            <Card title="Transcript" icon={<FileText />}>
              <ul className="space-y-1.5">
                {lesson.transcript.map((t, i) => (
                  <li key={`${t.time}-${i}`} className="flex gap-3 text-[13px]">
                    <span className="w-11 flex-none font-semibold text-[#1a5cff]">
                      {t.time}
                    </span>
                    <span className="text-[#26407f]">{t.text}</span>
                  </li>
                ))}
              </ul>
              {lesson.transcript.length === 0 && (
                <p className={cn("py-4 text-center text-sm", MUTED)}>
                  No transcript available for this lesson.
                </p>
              )}
            </Card>
          )}
          {tab === "discussion" && (
            <Card
              title={`Discussion (${comments.length})`}
              icon={<MessageSquare />}
            >
              {lesson.discussion ? (
                <form
                  className="mb-3 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!comment.trim()) return;
                    setReplies([
                      {
                        id: `c${Date.now()}`,
                        name: trainerName,
                        text: comment.trim().slice(0, 1000),
                        ago: "just now",
                        mine: true,
                      },
                      ...replies,
                    ]);
                    setComment("");
                    toast("Comment posted.");
                  }}
                >
                  <input
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    maxLength={1000}
                    placeholder="Reply to learners or start a discussion…"
                    aria-label="Write a comment"
                    className={INPUT}
                  />
                  <button type="submit" className={cn(BTN, "h-10 text-sm")}>
                    Post
                  </button>
                </form>
              ) : (
                <p className="mb-3 rounded-md bg-[#fff8eb] p-2 text-xs text-[#b45309]">
                  Discussion is turned off for this lesson.
                </p>
              )}
              <ul className="space-y-3">
                {comments.map((c) => (
                  <li key={c.id} className="flex gap-2.5">
                    <Initials name={c.name} className="h-8 w-8 text-xs" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px]">
                        <span className={cn("font-semibold", NAVY)}>
                          {c.name}
                        </span>{" "}
                        {c.mine && (
                          <Badge tone="bg-[#e3ecfd] text-[#1a3fb8]">
                            Instructor
                          </Badge>
                        )}{" "}
                        <span className={cn("text-xs", MUTED)}>{c.ago}</span>
                      </p>
                      <p className="text-[13px] text-[#26407f]">{c.text}</p>
                      {c.mine && (
                        <button
                          type="button"
                          onClick={() =>
                            setReplies(replies.filter((x) => x.id !== c.id))
                          }
                          className="text-xs text-rose-600 hover:underline"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {tab === "notes" && (
            <Card title="My Notes" icon={<NotebookPen />}>
              <textarea
                value={draftNote ?? notes}
                onChange={(e) => setDraftNote(e.target.value)}
                rows={6}
                maxLength={5000}
                placeholder="Private notes about this lesson (only you can see them)…"
                aria-label="Notes"
                className={INPUT}
              />
              <div className="mt-2 flex justify-end gap-2">
                <button
                  type="button"
                  disabled={draftNote === null || draftNote === notes}
                  onClick={() => {
                    setNotes(draftNote ?? "");
                    setDraftNote(null);
                    toast("Notes saved.");
                  }}
                  className={cn(BTN, "h-9 text-sm")}
                >
                  Save Notes
                </button>
              </div>
            </Card>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <Card
            title="Your Progress"
            icon={<ShieldCheck className="fill-[#1a5cff] text-white" />}
          >
            <div className="flex items-center gap-4">
              <Donut
                size={110}
                stroke={12}
                segments={[
                  { value: pct, color: "#16a34a" },
                  { value: 100 - pct, color: "transparent" },
                ]}
              >
                <span className="text-xl font-extrabold text-[#0b1f8f]">
                  {pct}%
                </span>
                <span className="text-[11px] text-[#0d1b52]">Completed</span>
              </Donut>
              <ul className="space-y-1.5 text-[13px] text-[#26407f]">
                {checks.map((c) => (
                  <li key={c.label} className="flex items-center gap-2">
                    {c.ok ? (
                      <CheckCircle2 className="h-4 w-4 fill-[#16a34a] text-white" />
                    ) : (
                      <Circle className="h-4 w-4 text-[#cfd8e8]" />
                    )}{" "}
                    {c.label}
                  </li>
                ))}
              </ul>
            </div>
            <p className={cn("mt-2 text-right text-xs", MUTED)}>
              {complete
                ? "Completed in preview mode"
                : "Preview progress is only visible to you"}
            </p>
          </Card>
          <Card
            title="Quick Actions"
            icon={<ClipboardList className="fill-[#1a5cff] text-white" />}
          >
            <ul className="divide-y divide-[#eef2f8]">
              {[
                ...(media
                  ? [
                      {
                        icon: (
                          <Download className="h-5 w-5" strokeWidth={2.6} />
                        ),
                        label: `Download ${lesson.type}`,
                        href: `/api/trainer/files/lesson-media-${course.id}~${mod.id}~${lesson.id}`,
                      },
                    ]
                  : []),
                {
                  icon: (
                    <Folder className="h-5 w-5 fill-[#1a5cff] text-[#1a5cff]" />
                  ),
                  label: "Download Resources (ZIP)",
                  href: lesson.resources.length
                    ? `/api/trainer/files/lesson-resources-${course.id}~${mod.id}~${lesson.id}`
                    : undefined,
                  onClick: lesson.resources.length
                    ? undefined
                    : () => toast("This lesson has no resources.", "error"),
                },
                {
                  icon: (
                    <Share2
                      className="h-5 w-5 fill-[#1a5cff]"
                      strokeWidth={2.4}
                    />
                  ),
                  label: "Share Lesson",
                  onClick: () =>
                    shareLink(
                      `${lessonHref(course.id, mod.id, lesson.id)}/preview`,
                      lesson.title,
                      toast,
                    ),
                },
                {
                  icon: (
                    <Flag
                      className="h-5 w-5 fill-[#1a5cff]"
                      strokeWidth={2.4}
                    />
                  ),
                  label: "Report an Issue",
                  onClick: () => setReport(true),
                },
              ].map((a) =>
                a.href ? (
                  <li key={a.label}>
                    <a
                      href={a.href}
                      download
                      className="flex items-center gap-3 py-2 text-[13px] text-[#0d1b52] hover:text-[#1a5cff]"
                    >
                      <span className="text-[#1a5cff]">{a.icon}</span>{" "}
                      <span className="flex-1">{a.label}</span>{" "}
                      <ChevronRight className="h-4 w-4" />
                    </a>
                  </li>
                ) : (
                  <li key={a.label}>
                    <button
                      type="button"
                      onClick={a.onClick}
                      className="flex w-full items-center gap-3 py-2 text-left text-[13px] text-[#0d1b52] hover:text-[#1a5cff]"
                    >
                      <span className="text-[#1a5cff]">{a.icon}</span>{" "}
                      <span className="flex-1">{a.label}</span>{" "}
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </li>
                ),
              )}
            </ul>
          </Card>
        </div>
      </div>

      <div className={cn(SCARD, "flex justify-between gap-3 p-3")}>
        <button
          type="button"
          disabled={!prev}
          onClick={() =>
            prev &&
            router.push(
              `${lessonHref(course.id, prev.m.id, prev.l.id)}/preview`,
            )
          }
          className={cn(BTN_WHITE, "h-11 border-[#1a5cff] px-6")}
        >
          <ArrowLeft className="h-4 w-4" /> Previous Lesson
        </button>
        <button
          type="button"
          disabled={!next}
          onClick={() =>
            next &&
            router.push(
              `${lessonHref(course.id, next.m.id, next.l.id)}/preview`,
            )
          }
          className={cn(BTN, "h-11 px-8")}
        >
          Next Lesson <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {report && (
        <ReportIssueModal
          context={`${course.title} — ${lesson.title}`}
          onClose={() => setReport(false)}
        />
      )}
    </Studio>
  );
}

function TabLabel({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <span className="flex items-center gap-1.5 whitespace-nowrap text-[13.5px]">
      {icon}
      {text}
    </span>
  );
}

/** Solid, coloured lesson-type icon for the playlist (design style). */
function SolidTypeIcon({ type }: { type: LessonType }) {
  const box = (bg: string, child: React.ReactNode) => (
    <span
      className={cn(
        "flex h-7 w-7 flex-none items-center justify-center rounded-md",
        bg,
      )}
    >
      {child}
    </span>
  );
  switch (type) {
    case "Video":
      return box(
        "bg-[#1a5cff]",
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
          <path d="M8 5.5v13l10.5-6.5Z" fill="#fff" />
        </svg>,
      );
    case "Audio":
      return box(
        "bg-[#0891b2]",
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4"
          fill="none"
          stroke="#fff"
          strokeWidth="2.4"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm10-2a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z" />
        </svg>,
      );
    case "Live Session":
      return (
        <Users className="h-7 w-7 flex-none fill-[#9333ea] text-[#9333ea]" />
      );
    case "Quiz":
      return (
        <FileText className="h-7 w-7 flex-none fill-[#9333ea] text-white" />
      );
    case "Assignment":
      return (
        <ClipboardList className="h-7 w-7 flex-none fill-[#ea580c] text-white" />
      );
    default:
      return (
        <FileText className="h-7 w-7 flex-none fill-[#1a5cff] text-white" />
      );
  }
}
