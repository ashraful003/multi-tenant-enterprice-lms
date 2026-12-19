"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Award,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  ClipboardList,
  Clock3,
  Copy,
  Download,
  FileText,
  Megaphone,
  MessageSquare,
  Monitor,
  Pencil,
  Pin,
  Play,
  Plus,
  Settings,
  Star,
  Target,
  Upload,
  Users,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ago, courseLessons, courseMinutes, fmtDate, hm, hoursMinutes, monthDay, monthlyTrend } from "@/lib/studio/format";
import type { ActivityEntry, StudioAssignment, StudioCourse, StudioExam, StudioLearner, StudioReview } from "@/lib/studio/types";
import { StudioCover } from "../art";
import {
  ActionMenu,
  BTN,
  BTN_DANGER,
  BTN_LIGHT,
  BTN_WHITE,
  Badge,
  BarChart,
  Card,
  ConfirmModal,
  Empty,
  Field,
  INPUT,
  Initials,
  MUTED,
  Modal,
  NAVY,
  Pagination,
  ProgressBar,
  RingIcon,
  SCARD,
  SearchBox,
  Select,
  Studio,
  StudioHero,
  Toggle,
  ViewAll,
  useStudio,
} from "../kit";

const T3 = (t: string, size = "text-[16px]") => <span className={cn(size, "text-[#0b2fc0]")}>{t}</span>;
const Bars3 = () => (
  <svg viewBox="0 0 20 20" className="fill-[#1a5cff]" aria-hidden="true">
    <rect x="2" y="10" width="4.2" height="8" rx="1" />
    <rect x="7.9" y="6" width="4.2" height="12" rx="1" />
    <rect x="13.8" y="2" width="4.2" height="16" rx="1" />
  </svg>
);

type AssignmentRow = StudioAssignment & { submitted: number; pending: number };
type ExamRow = StudioExam & { attemptsCount: number; pending: number };
type Tab = "overview" | "curriculum" | "learners" | "assessments" | "reviews" | "analytics" | "settings";

export function CourseDetails({
  course,
  learners,
  reviews,
  activity,
  assignments,
  exams,
}: {
  course: StudioCourse;
  learners: StudioLearner[];
  reviews: StudioReview[];
  activity: ActivityEntry[];
  assignments: AssignmentRow[];
  exams: ExamRow[];
}) {
  const params = useSearchParams();
  const pathname = usePathname();
  const { run, router } = useStudio();
  const [tab, setTab] = useState<Tab>((params.get("tab") as Tab) || "overview");
  const [announce, setAnnounce] = useState(false);
  const [confirm, setConfirm] = useState<null | { title: string; body: string; confirm: string; danger?: boolean; run: () => Promise<unknown> }>(null);

  useEffect(() => {
    const t = params.get("tab") as Tab | null;
    if (t) setTab(t);
  }, [params]);

  function selectTab(t: Tab) {
    setTab(t);
    const q = new URLSearchParams(params.toString());
    if (t === "overview") q.delete("tab");
    else q.set("tab", t);
    q.delete("filter");
    router.replace(`${pathname}${q.toString() ? `?${q}` : ""}`, { scroll: false });
  }

  const minutes = courseMinutes(course);
  const duplicate = async () => {
    const res = await run<{ id: string }>("course.duplicate", { courseId: course.id }, { success: "Course duplicated as a draft." });
    if (res?.id) router.push(`/studio/courses/${res.id}`);
  };

  const quickActions = [
    { label: "Edit Course Content", icon: <Pencil className="h-5 w-5 fill-[#1a5cff]/20" strokeWidth={2.4} />, href: `/studio/courses/${course.id}/builder` },
    { label: "Upload New Lecture", icon: <Upload className="h-5 w-5" strokeWidth={2.6} />, href: `/studio/courses/${course.id}/builder?add=lesson` },
    { label: "Manage Assessments", icon: <FileText className="h-5 w-5 fill-[#1a5cff] text-white" strokeWidth={1.8} />, onClick: () => selectTab("assessments") },
    { label: "Send Announcement", icon: <Megaphone className="h-5 w-5 fill-[#1a5cff]" strokeWidth={2} />, onClick: () => setAnnounce(true) },
    { label: "View Course Analytics", icon: <span className="block h-5 w-5"><Bars3 /></span>, onClick: () => selectTab("analytics") },
    { label: "Duplicate Course", icon: <Copy className="h-5 w-5 fill-[#1a5cff]/20" strokeWidth={2.4} />, onClick: duplicate },
  ];

  return (
    <Studio>
      <StudioHero
        title="Course Details"
        screen="Screen 3"
        subtitle="View and manage your course content, track learner progress, and make updates to ensure the best learning experience."
        tagline={["Teach", "Inspire", "Empower", "a Brighter Tomorrow"]}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section className={cn(SCARD, "flex flex-col gap-4 p-4 md:flex-row")}>
          <StudioCover art={course.cover} title={course.title} thumbnailFileId={course.thumbnailFileId} detailed tags={course.tags.slice(0, 5)} duration={hm(minutes)} className="aspect-[3/2] w-full flex-none self-start rounded-xl md:w-[280px]" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start gap-3">
              <h2 className="flex-1 text-[20px] font-extrabold leading-tight tracking-[-0.01em] text-[#1a2be0]">{course.title}</h2>
              <StatusDropdown course={course} />
            </div>
            <p className="mt-1 text-[14px] text-[#1f3a9f]">{course.subtitle}</p>
            <div className="mt-3 flex flex-wrap gap-x-3.5 gap-y-2 whitespace-nowrap text-[12px] text-[#1f3a9f]">
              <span className="flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4 text-[#1a5cff]" strokeWidth={2.4} /> {course.category}
              </span>
              <span className="flex items-center gap-1.5">
                <Monitor className="h-4 w-4 text-[#1a5cff]" strokeWidth={2.4} /> {course.format}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock3 className="h-4 w-4 text-[#1a5cff]" strokeWidth={2.4} /> {hoursMinutes(minutes)}
              </span>
              <span className="flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4 text-[#1a5cff]" strokeWidth={2.4} /> Last updated {fmtDate(course.updatedAt)}
              </span>
            </div>
            <p className="mt-3 text-[13px] leading-relaxed text-[#3450a8]">{course.description}</p>
          </div>
        </section>

        <section className={cn(SCARD, "flex flex-col justify-center gap-5 px-4 py-5")}>
          <div className="grid grid-cols-3 items-start gap-1 text-center">
            <button type="button" onClick={() => selectTab("learners")} className="rounded-md px-0 py-1 hover:bg-[#f3f7ff]">
              <Users className="mx-auto h-9 w-9 fill-[#1a5cff] text-[#1a5cff]" />
              <span className="mt-1.5 block text-[24px] font-extrabold leading-tight text-[#0b1f8f]">{course.enrolled}</span>
              <span className="block whitespace-nowrap text-[11px] text-[#1a3fb8]">Total Learners</span>
            </button>
            <button type="button" onClick={() => selectTab("analytics")} className="rounded-md px-0 py-1 hover:bg-[#f3f7ff]">
              <span className="flex justify-center">
                <RingIcon value={course.completionRate} size={36} stroke={7} />
              </span>
              <span className="mt-1.5 block text-[24px] font-extrabold leading-tight text-[#0b1f8f]">{course.completionRate}%</span>
              <span className="block whitespace-nowrap text-[11px] text-[#1a3fb8]">Completion Rate</span>
            </button>
            <button type="button" onClick={() => selectTab("reviews")} className="rounded-md px-0 py-1 hover:bg-[#f3f7ff]">
              <Star className="mx-auto h-9 w-9 fill-[#f59e0b] text-[#f59e0b]" />
              <span className="mt-1.5 block text-[24px] font-extrabold leading-tight text-[#0b1f8f]">{course.rating || "—"}</span>
              <span className="block whitespace-nowrap text-[11px] leading-snug text-[#1a3fb8]">
                Average Rating
                <span className="block">({course.reviews} reviews)</span>
              </span>
            </button>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2">
            <Link href={`/studio/courses/${course.id}/builder`} className={cn(BTN_LIGHT, "h-11 min-w-0 gap-1.5 whitespace-nowrap !px-1.5 text-[13px] font-medium !text-[#0b1f8f] [&>svg]:flex-none")}>
              <Pencil className="h-4 w-4 text-[#1a3fb8]" strokeWidth={2.4} /> Edit Course
            </Link>
            <Link href={`/studio/courses/${course.id}/preview`} className={cn(BTN_WHITE, "h-11 min-w-0 gap-1.5 whitespace-nowrap !px-1.5 text-[13px] font-medium !text-[#0b1f8f] [&>svg]:flex-none")}>
              <Play className="h-[18px] w-[18px] fill-[#1a5cff] text-[#1a5cff]" /> Preview
            </Link>
            <ActionMenu
              className="flex-none"
              trigger={<span className={cn(BTN_WHITE, "h-11 w-11 !px-0 text-lg font-bold !text-[#1a3fb8]")}>•••</span>}
              items={[
                { label: "Open Course Builder", href: `/studio/courses/${course.id}/builder` },
                { label: "Course Settings", onClick: () => selectTab("settings") },
                { label: "Send Announcement", onClick: () => setAnnounce(true) },
                { label: "Duplicate Course", onClick: duplicate },
                { label: "Download Syllabus", href: `/api/trainer/files/generated?name=${encodeURIComponent(`${course.title} Syllabus.pdf`)}&title=${encodeURIComponent(course.title)}`, download: true },
                course.status === "Archived"
                  ? { label: "Restore Course", onClick: () => run("course.setStatus", { courseId: course.id, status: "Draft" }, { success: "Course restored as a draft." }) }
                  : {
                      label: "Archive Course",
                      danger: true,
                      onClick: () => setConfirm({ title: "Archive course?", body: "Learners keep their progress, but the course is hidden from new enrollments.", confirm: "Archive", danger: true, run: () => run("course.setStatus", { courseId: course.id, status: "Archived" }, { success: "Course archived." }) }),
                    },
              ]}
            />
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-w-0 flex-col gap-4">
          <div role="tablist" className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
            {(
              [
                ["overview", "Overview", <Clock3 key="i" className="h-[18px] w-[18px]" strokeWidth={2.6} />],
                ["curriculum", "Curriculum", <ClipboardList key="i" className="h-[18px] w-[18px]" strokeWidth={2.4} />],
                ["learners", `Learners (${course.enrolled})`, <Users key="i" className="h-[18px] w-[18px] fill-current" />],
                ["assessments", "Assessments", <FileText key="i" className="h-[18px] w-[18px] fill-current [&>path]:stroke-white" strokeWidth={1.8} />],
                ["reviews", `Reviews (${course.reviews})`, <MessageSquare key="i" className="h-[18px] w-[18px] fill-current" />],
                ["analytics", "Analytics", <span key="i" className="block h-[18px] w-[18px] [&_svg]:fill-current"><Bars3 /></span>],
                ["settings", "Settings", <Settings key="i" className="h-[18px] w-[18px] fill-current [&>circle]:stroke-white" strokeWidth={2} />],
              ] as [Tab, string, ReactNode][]
            ).map(([id, label, icon]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => selectTab(id)}
                className={cn(
                  "flex h-11 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-1 text-[12px] font-medium transition-colors [&>*]:flex-none",
                  tab === id ? "border-[#1a5cff] bg-[#1a5cff] text-white shadow-sm" : "border-[#dbe5f7] bg-white text-[#0b1f8f] hover:bg-[#f3f7ff] [&_svg]:text-[#1a5cff]",
                )}
              >
                {icon}
                {label}
              </button>
            ))}
          </div>
          {tab === "overview" && <OverviewTab course={course} onAnnounce={() => setAnnounce(true)} />}
          {tab === "curriculum" && <CurriculumTab course={course} expandedByDefault />}
          {tab === "learners" && <LearnersTab course={course} learners={learners} />}
          {tab === "assessments" && <AssessmentsTab course={course} assignments={assignments} exams={exams} />}
          {tab === "reviews" && <ReviewsTab course={course} reviews={reviews} initialFilter={params.get("filter") === "unanswered" ? "unanswered" : "all"} />}
          {tab === "analytics" && <AnalyticsTab course={course} learners={learners} reviews={reviews} />}
          {tab === "settings" && <SettingsTab course={course} onConfirm={setConfirm} />}
        </div>

        <div className="flex flex-col gap-4">
          <Card title={T3("Quick Actions")} icon={<Zap className="fill-[#1a5cff]" />}>
            <div className="space-y-2">
              {quickActions.map((a) =>
                a.href ? (
                  <Link key={a.label} href={a.href} className="flex h-10 items-center gap-3 rounded-lg border border-[#dbe5f7] px-3 text-[13px] font-medium text-[#0b1f8f] hover:bg-[#f3f7ff]">
                    <span className="text-[#1a5cff]">{a.icon}</span>
                    <span className="flex-1">{a.label}</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <button key={a.label} type="button" onClick={a.onClick} className="flex h-10 w-full items-center gap-3 rounded-lg border border-[#dbe5f7] px-3 text-left text-[13px] font-medium text-[#0b1f8f] hover:bg-[#f3f7ff]">
                    <span className="text-[#1a5cff]">{a.icon}</span>
                    <span className="flex-1">{a.label}</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                ),
              )}
            </div>
          </Card>

          <Card title={T3("Recent Learner Activity", "text-[15px]")} icon={<MessageSquare className="fill-[#1a5cff]" />} action={<button type="button" onClick={() => selectTab("learners")} className="text-[12.5px] font-medium text-[#1a3fb8] hover:underline">View All</button>}>
            <ul className="space-y-2.5">
              {activity.slice(0, 5).map((a) => (
                <li key={a.id} className="flex items-start gap-2.5">
                  <Initials name={a.who} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold text-[#0b1f8f]">{a.who}</span>
                    <span className="block truncate text-[11.5px] text-[#3450a8]">{a.text}</span>
                  </span>
                  <span className="flex-none text-[11px] text-[#4b5a7a]">{ago(a.at)}</span>
                </li>
              ))}
              {activity.length === 0 && <li className={cn("text-sm", MUTED)}>No learner activity yet.</li>}
            </ul>
          </Card>

          <DeadlinesCard course={course} />
        </div>
      </div>

      {announce && <AnnouncementModal course={course} onClose={() => setAnnounce(false)} />}
      {confirm && <ConfirmModal title={confirm.title} body={confirm.body} confirm={confirm.confirm} danger={confirm.danger} onConfirm={confirm.run} onClose={() => setConfirm(null)} />}
    </Studio>
  );
}

/* ------------------------------------------------------------------ header pieces */

function StatusDropdown({ course }: { course: StudioCourse }) {
  const { run } = useStudio();
  return (
    <ActionMenu
      label="Change course status"
      trigger={
        <span className={cn("inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium", course.status === "Published" ? "bg-[#dcf5e6] text-[#15803d]" : course.status === "Archived" ? "bg-[#e5e7eb] text-[#4b5563]" : "bg-[#fff4d6] text-[#b45309]")}>
          {course.status} <ChevronDown className="h-4 w-4" />
        </span>
      }
      items={(["Published", "Draft", "Review", "Archived"] as const)
        .filter((s) => s !== course.status)
        .map((s) => ({ label: s === "Review" ? "Submit for Review" : s === "Published" ? "Publish" : s === "Draft" ? "Move to Draft" : "Archive", onClick: () => run("course.setStatus", { courseId: course.id, status: s }, { success: `Course status changed to ${s}.` }) }))}
    />
  );
}

function DeadlinesCard({ course }: { course: StudioCourse }) {
  const { run } = useStudio();
  const [adding, setAdding] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const list = course.deadlines.filter((d) => showDone || !d.done);
  return (
    <Card title={T3("Upcoming Deadlines & Tasks", "text-[13px]")} icon={<CalendarDays strokeWidth={2.4} />} action={<button type="button" onClick={() => setShowDone((v) => !v)} className="whitespace-nowrap text-[11.5px] font-medium text-[#1a3fb8] hover:underline">{showDone ? "Hide Done" : "View All"}</button>}>
      <ul className="space-y-2">
        {list.map((d) => {
          const md = monthDay(d.due);
          return (
            <li key={d.id} className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 flex-none flex-col items-center justify-center rounded border border-[#dbe5f7] bg-[#f3f7ff] leading-none">
                <span className="text-[9px] font-semibold text-[#1a3fb8]">{md.month}</span>
                <span className="text-base font-extrabold text-[#0b1f8f]">{md.day}</span>
              </span>
              {d.href ? (
                <Link href={d.href} className={cn("min-w-0 flex-1 hover:underline", d.done && "line-through opacity-60")}>
                  <span className={cn("block truncate text-[12.5px] font-semibold", NAVY)}>{d.title}</span>
                  <span className={cn("block truncate text-[11px]", MUTED)}>
                    {d.note}
                    {d.count ? ` (${d.count} pending)` : ""}
                  </span>
                </Link>
              ) : (
                <span className={cn("min-w-0 flex-1", d.done && "line-through opacity-60")}>
                  <span className={cn("block truncate text-[12.5px] font-semibold", NAVY)}>{d.title}</span>
                  <span className={cn("block truncate text-[11px]", MUTED)}>{d.note}</span>
                </span>
              )}
              {d.count && !d.done ? <span className="rounded bg-[#ef4444] px-1.5 text-[11px] font-bold text-white">{d.count}</span> : null}
              <button type="button" aria-label={d.done ? `Mark "${d.title}" as not done` : `Mark "${d.title}" as done`} onClick={() => run("course.deadline", { courseId: course.id, id: d.id, done: !d.done }, { success: d.done ? "Task reopened." : "Task completed." })}>
                {d.done ? <CheckCircle2 className="h-5 w-5 fill-[#16a34a] text-white" /> : <Circle className="h-5 w-5 text-[#ef4444]" />}
              </button>
            </li>
          );
        })}
        {list.length === 0 && <li className={cn("text-sm", MUTED)}>No open tasks.</li>}
      </ul>
      {adding ? (
        <AddDeadline course={course} onDone={() => setAdding(false)} />
      ) : (
        <button type="button" onClick={() => setAdding(true)} className="mt-3 flex items-center gap-1 text-sm font-medium text-[#1a5cff] hover:underline">
          <Plus className="h-4 w-4" /> Add task
        </button>
      )}
    </Card>
  );
}

function AddDeadline({ course, onDone }: { course: StudioCourse; onDone: () => void }) {
  const { run, busy } = useStudio();
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  return (
    <form
      className="mt-3 space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const res = await run("course.deadline", { courseId: course.id, title, due, note: course.title }, { success: "Task added." });
        if (res) onDone();
      }}
    >
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Task title" aria-label="Task title" maxLength={120} className={INPUT} required />
      <input type="date" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Due date" className={INPUT} required />
      <div className="flex gap-2">
        <button type="button" onClick={onDone} className={cn(BTN_LIGHT, "h-9 flex-1 text-sm")}>
          Cancel
        </button>
        <button type="submit" disabled={busy !== null} className={cn(BTN, "h-9 flex-1 text-sm")}>
          Add
        </button>
      </div>
    </form>
  );
}

function AnnouncementModal({ course, onClose, edit }: { course: StudioCourse; onClose: () => void; edit?: undefined }) {
  const { run, busy } = useStudio();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(true);
  void edit;
  return (
    <Modal title="Send Announcement" onClose={onClose} wide>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const res = await run("course.announce", { courseId: course.id, title, body, pinned }, { success: `Announcement sent to ${course.enrolled} learners.` });
          if (res) onClose();
        }}
      >
        <Field label="Title" required>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className={INPUT} required placeholder="e.g. Live Q&A Session this Friday" />
        </Field>
        <Field label="Message" required hint={`${body.length}/1000`}>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000} rows={5} className={INPUT} required placeholder="Write your announcement to all learners in this course…" />
        </Field>
        <label className="flex items-center gap-3 text-sm text-[#0d1b52]">
          <Toggle checked={pinned} onChange={setPinned} label="Pin announcement" /> Pin to the top of Instructor Notes
        </label>
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className={cn(BTN_LIGHT, "h-10")}>
            Cancel
          </button>
          <button type="submit" disabled={busy !== null} className={cn(BTN, "h-10")}>
            <Megaphone className="h-4 w-4" /> Send Announcement
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ overview */

function OverviewTab({ course, onAnnounce }: { course: StudioCourse; onAnnounce: () => void }) {
  const { run } = useStudio();
  const [range, setRange] = useState("Last 6 Months");
  const trend = monthlyTrend(100, 7)
    .map((d) => ({ label: d.label, a: Math.round(d.a * 0.95), b: Math.round(d.b * 0.95) }))
    .slice(range === "Last 3 Months" ? 3 : 0);
  const minutes = courseMinutes(course);
  const watchMin = Math.round(minutes * 1);
  return (
    <>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title={T3("Course Overview")} icon={<FileText className="fill-[#1a5cff] text-white" strokeWidth={1.8} />}>
          <p className="text-[13px] leading-relaxed text-[#3450a8]">{course.overview || course.description || "No overview yet — add one in Settings."}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {course.tags.map((t, i) => (
              <span key={t} className={cn("rounded-md border px-3 py-1 text-[11.5px] font-medium", i >= 4 ? "border-[#c9eed6] bg-[#e7f7ee] text-[#15803d]" : "border-[#dbe3f0] bg-[#f5f7fb] text-[#26407f]")}>
                {t}
              </span>
            ))}
          </div>
        </Card>
        <Card title={T3("Learning Objectives")} icon={<Target strokeWidth={2.6} />}>
          <ul className="space-y-2">
            {course.objectives.map((o) => (
              <li key={o} className="flex items-start gap-2.5 text-[13px] text-[#1f3a9f]">
                <CheckCircle2 className="mt-0.5 h-5 w-5 flex-none fill-[#16a34a] text-white" />
                {o}
              </li>
            ))}
            {course.objectives.length === 0 && <li className={cn("text-sm", MUTED)}>No objectives yet.</li>}
          </ul>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <CurriculumTab course={course} />
          <Card title={T3("Instructor Notes & Announcements", "text-[15px]")} icon={<Megaphone className="fill-[#1a5cff]" />} action={<button type="button" onClick={onAnnounce} className="text-[13px] font-medium text-[#1a3fb8] hover:underline">Add New</button>}>
            <ul className="space-y-2">
              {[...course.announcements]
                .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.date.localeCompare(a.date))
                .map((a) => (
                  <li key={a.id} className="flex items-start gap-2.5 border-b border-[#eef2f8] pb-2 last:border-0">
                    <Pin className={cn("mt-0.5 h-4 w-4 flex-none", a.pinned ? "fill-[#ef4444] text-[#ef4444]" : "text-[#94a3b8]")} />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-baseline gap-x-3">
                        <span className={cn("text-[13px] font-semibold", NAVY)}>{a.title}</span>
                        <span className="text-[11px] text-[#4b5a7a]">{fmtDate(a.date)}</span>
                      </span>
                      <span className={cn("block text-xs", MUTED)}>{a.body}</span>
                    </span>
                    <ActionMenu
                      items={[
                        { label: a.pinned ? "Unpin" : "Pin to top", onClick: () => run("course.announcementUpdate", { courseId: course.id, id: a.id, pinned: !a.pinned }, { success: a.pinned ? "Announcement unpinned." : "Announcement pinned." }) },
                        { label: "Delete", danger: true, onClick: () => run("course.announcementUpdate", { courseId: course.id, id: a.id, delete: true }, { success: "Announcement deleted." }) },
                      ]}
                    />
                  </li>
                ))}
              {course.announcements.length === 0 && <li className={cn("text-sm", MUTED)}>No announcements yet.</li>}
            </ul>
          </Card>
        </div>
        <div className="flex flex-col gap-4">
          <Card
            title={T3("Learner Enrollment Trends", "text-[15px]")}
            icon={<Bars3 />}
            action={
              <label className="relative block">
                <select value={range} onChange={(e) => setRange(e.target.value)} aria-label="Range" className="h-9 w-[128px] appearance-none rounded-md border border-[#cfd8e8] bg-white pl-3 pr-8 text-[12.5px] text-[#0b1f8f] focus:border-[#1a5cff] focus:outline-none">
                  <option>Last 6 Months</option>
                  <option>Last 3 Months</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0b1f8f]" strokeWidth={2.6} />
              </label>
            }
          >
            <BarChart data={trend} legend={["New Enrollments", "Active Learners"]} max={100} step={20} />
          </Card>
          <Card title={T3("Course Performance Metrics", "text-[15px]")} icon={<Bars3 />}>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { icon: <Users className="h-6 w-6 fill-[#16a34a] text-[#16a34a]" />, value: course.enrolled, label: "Total Learners", delta: "18%" },
                { icon: <RingIcon value={course.completionRate} size={26} stroke={5} />, value: `${course.completionRate}%`, label: "Completion Rate", delta: "12%" },
                { icon: <Star className="h-6 w-6 fill-[#f59e0b] text-[#f59e0b]" />, value: course.rating || "—", label: "Average Rating", delta: "0.3" },
                { icon: <Clock3 className="h-6 w-6 fill-[#1a5cff] text-white" strokeWidth={2.2} />, value: hm(watchMin), label: "Total Watch Time", delta: "25%" },
              ].map((m) => (
                <div key={m.label} className="rounded-lg border border-[#e3e9f5] px-1 py-2 text-center">
                  <span className="flex justify-center">{m.icon}</span>
                  <span className="mt-1 block whitespace-nowrap text-[17px] font-extrabold text-[#0b1f8f]">{m.value}</span>
                  <span className="block whitespace-nowrap text-[11px] text-[#3450a8]">{m.label}</span>
                  <span className="mt-1 block text-xs font-semibold text-[#16a34a]">↑ {m.delta}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

function CurriculumTab({ course, expandedByDefault }: { course: StudioCourse; expandedByDefault?: boolean }) {
  const [open, setOpen] = useState<Record<string, boolean>>(() => (expandedByDefault ? Object.fromEntries(course.modules.map((m) => [m.id, true])) : {}));
  const allOpen = course.modules.length > 0 && course.modules.every((m) => open[m.id]);
  return (
    <Card
      title={T3("Course Curriculum")}
      icon={<BookOpen className="fill-[#1a5cff]" strokeWidth={1.8} />}
      action={
        <span className="flex items-center gap-3">
          {expandedByDefault && (
            <Link href={`/studio/courses/${course.id}/builder`} className="text-sm font-medium text-[#1a5cff] hover:underline">
              + Add Module
            </Link>
          )}
          <ViewAll onClick={() => setOpen(allOpen ? {} : Object.fromEntries(course.modules.map((m) => [m.id, true])))}>{allOpen ? "Collapse All" : "Expand All"}</ViewAll>
        </span>
      }
    >
      <ol className="divide-y divide-[#eef2f8]">
        {course.modules.map((m, i) => (
          <li key={m.id}>
            <div className="flex items-center gap-2 py-1.5">
              <span className="flex h-5 w-5 flex-none items-center justify-center rounded-full bg-[#e3ecfd] text-[11px] font-bold text-[#1a3fb8]">{i + 1}</span>
              <button type="button" onClick={() => setOpen((o) => ({ ...o, [m.id]: !o[m.id] }))} className="min-w-0 flex-1 truncate text-left text-[12.5px] font-medium text-[#1f3abf] hover:text-[#1a5cff]" aria-expanded={!!open[m.id]}>
                {m.title}
              </button>
              <span className="flex-none text-[11px] text-[#4b5a7a]">{m.lessons.length} lessons</span>
              <span className="w-14 flex-none text-right text-[11px] text-[#4b5a7a]">{hm(m.durationMin)}</span>
              <Link href={`/studio/courses/${course.id}/modules/${m.id}`} aria-label={`Open ${m.title}`} className="text-[#1a3fb8] hover:text-[#1a5cff]">
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
            {open[m.id] && (
              <ul className="mb-2 ml-7 space-y-1">
                {m.lessons.map((l) => (
                  <li key={l.id} className="flex items-center gap-2 text-xs">
                    <Badge tone="bg-[#eef3fd] text-[#1a3fb8]" className="w-[70px]">
                      {l.type}
                    </Badge>
                    <Link href={`/studio/courses/${course.id}/modules/${m.id}/lessons/${l.id}`} className="min-w-0 flex-1 truncate text-[#0d1b52] hover:text-[#1a5cff] hover:underline">
                      {l.title}
                    </Link>
                    {l.status === "Draft" && <Badge>Draft</Badge>}
                    <span className="text-[#4b5a7a]">{l.durationMin}m</span>
                  </li>
                ))}
                {m.lessons.length === 0 && <li className={cn("text-xs", MUTED)}>No lessons yet.</li>}
              </ul>
            )}
          </li>
        ))}
      </ol>
      {course.modules.length === 0 && <Empty>No modules yet. Open the Course Builder to add one.</Empty>}
      <p className="mt-2 text-xs text-[#0d1b52]">
        Total: {courseLessons(course)} lessons • {hoursMinutes(courseMinutes(course))}
      </p>
    </Card>
  );
}

/* ------------------------------------------------------------------ learners */

function LearnersTab({ course, learners }: { course: StudioCourse; learners: StudioLearner[] }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("All Statuses");
  const [page, setPage] = useState(1);
  const rows = learners.filter((l) => (!q.trim() || `${l.name} ${l.email}`.toLowerCase().includes(q.trim().toLowerCase())) && (status === "All Statuses" || l.status === status));
  const pages = Math.max(1, Math.ceil(rows.length / 10));
  useEffect(() => setPage(1), [q, status]);
  const csv = useMemo(() => {
    const lines = [["Name", "Email", "Progress", "Status", "Last Active"], ...rows.map((l) => [l.name, l.email, `${l.progress}%`, l.status, fmtDate(l.lastActive)])];
    return `data:text/csv;charset=utf-8,${encodeURIComponent(lines.map((r) => r.map((c) => (/[",]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(",")).join("\n"))}`;
  }, [rows]);
  return (
    <Card
      title={`Learners (${course.enrolled})`}
      icon={<Users />}
      action={
        <a href={csv} download={`${course.title} - learners.csv`} className={cn(BTN_WHITE, "h-9 text-sm")}>
          <Download className="h-4 w-4" /> Export CSV
        </a>
      }
    >
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_180px]">
        <SearchBox value={q} onChange={setQ} placeholder="Search learners by name or email..." />
        <Select value={status} onChange={setStatus} options={["All Statuses", "Active", "Completed", "At Risk", "Not Started"]} label="Status" />
      </div>
      <p className={cn("mt-2 text-xs", MUTED)}>Showing {rows.length} learners with recent activity in this course.</p>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-[13px]">
          <thead>
            <tr className={cn("border-b border-[#e3e9f5] bg-[#f7f9fd] font-semibold", NAVY)}>
              <th className="px-2 py-2">Learner</th>
              <th className="px-2 py-2">Progress</th>
              <th className="px-2 py-2">Status</th>
              <th className="px-2 py-2">Last Active</th>
              <th className="px-2 py-2 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice((page - 1) * 10, page * 10).map((l) => (
              <tr key={l.id} className="border-b border-[#eef2f8] text-[#0d1b52]">
                <td className="px-2 py-2">
                  <span className="flex items-center gap-2">
                    <Initials name={l.name} className="h-8 w-8 text-xs" />
                    <span>
                      <span className="block font-medium">{l.name}</span>
                      <span className={cn("block text-xs", MUTED)}>{l.email}</span>
                    </span>
                  </span>
                </td>
                <td className="px-2 py-2">
                  <span className="flex items-center gap-2">
                    <ProgressBar value={l.progress} className="h-2 w-24" />
                    {l.progress}%
                  </span>
                </td>
                <td className="px-2 py-2">
                  <Badge>{l.status}</Badge>
                </td>
                <td className="px-2 py-2">{ago(l.lastActive)}</td>
                <td className="px-2 py-2 text-center">
                  <Link href={`/studio/messages?to=${encodeURIComponent(l.email)}`} className="text-sm font-medium text-[#1a5cff] hover:underline">
                    Message
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty>No learners match your filters.</Empty>}
      </div>
      <div className="mt-3 flex justify-end">
        <Pagination page={page} pages={pages} onPage={setPage} />
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ assessments */

function AssessmentsTab({ course, assignments, exams }: { course: StudioCourse; assignments: AssignmentRow[]; exams: ExamRow[] }) {
  const { run, router } = useStudio();
  const [newExam, setNewExam] = useState(false);
  const [examTitle, setExamTitle] = useState("");
  const lessonQuizzes = course.modules.flatMap((m) => m.lessons.filter((l) => l.type === "Quiz").map((l) => ({ l, m })));
  return (
    <div className="flex flex-col gap-4">
      <Card
        title="Assignments"
        icon={<ClipboardList />}
        action={
          <Link href={`/studio/assignments?course=${course.id}`} className={cn(BTN, "h-9 text-sm")}>
            <Plus className="h-4 w-4" /> Create Assignment
          </Link>
        }
      >
        <ul className="divide-y divide-[#eef2f8]">
          {assignments.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-3 py-2.5">
              <span className="min-w-0 flex-1">
                <span className={cn("block text-sm font-semibold", NAVY)}>{a.title}</span>
                <span className={cn("block text-xs", MUTED)}>
                  Due {fmtDate(a.dueDate)} • {a.totalMarks} marks • {a.submitted} submissions{a.pending ? ` • ${a.pending} to grade` : ""}
                </span>
              </span>
              <Badge>{a.status}</Badge>
              <Link href={`/studio/assignments/${a.id}/submissions`} className={cn(BTN_LIGHT, "h-8 text-xs")}>
                View Submissions
              </Link>
              <Link href={`/studio/assignments?edit=${a.id}`} className="text-xs font-medium text-[#1a5cff] hover:underline">
                Edit
              </Link>
            </li>
          ))}
        </ul>
        {assignments.length === 0 && <Empty>No assignments for this course yet.</Empty>}
      </Card>
      <Card
        title="Exams"
        icon={<Award />}
        action={
          <button type="button" onClick={() => setNewExam(true)} className={cn(BTN, "h-9 text-sm")}>
            <Plus className="h-4 w-4" /> Create Exam
          </button>
        }
      >
        <ul className="divide-y divide-[#eef2f8]">
          {exams.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center gap-3 py-2.5">
              <span className="min-w-0 flex-1">
                <span className={cn("block text-sm font-semibold", NAVY)}>{e.title}</span>
                <span className={cn("block text-xs", MUTED)}>
                  {e.sections.reduce((s, x) => s + x.items.length, 0)} questions • {e.durationMin} min • {e.attemptsCount} attempts{e.pending ? ` • ${e.pending} pending review` : ""}
                </span>
              </span>
              <Badge>{e.status}</Badge>
              <Link href={`/studio/assessments/exams/${e.id}`} className={cn(BTN_LIGHT, "h-8 text-xs")}>
                Exam Builder
              </Link>
              <Link href={`/studio/assessments/exams/${e.id}/results`} className="text-xs font-medium text-[#1a5cff] hover:underline">
                Results
              </Link>
            </li>
          ))}
        </ul>
        {exams.length === 0 && <Empty>No exams for this course yet.</Empty>}
      </Card>
      <Card title="Lesson Quizzes" icon={<FileText />}>
        <ul className="divide-y divide-[#eef2f8]">
          {lessonQuizzes.map(({ l, m }) => (
            <li key={l.id} className="flex items-center gap-3 py-2">
              <span className="min-w-0 flex-1">
                <span className={cn("block text-sm font-medium", NAVY)}>{l.title}</span>
                <span className={cn("block text-xs", MUTED)}>{m.title}</span>
              </span>
              <Link href={`/studio/courses/${course.id}/modules/${m.id}/lessons/${l.id}`} className="text-xs font-medium text-[#1a5cff] hover:underline">
                Edit Quiz
              </Link>
            </li>
          ))}
        </ul>
        {lessonQuizzes.length === 0 && <Empty>No lesson quizzes yet.</Empty>}
      </Card>
      {newExam && (
        <Modal title="Create Exam" onClose={() => setNewExam(false)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await run<{ id: string }>("exam.create", { courseId: course.id, title: examTitle }, { success: "Exam created." });
              if (res?.id) router.push(`/studio/assessments/exams/${res.id}`);
            }}
          >
            <Field label="Exam title" required>
              <input value={examTitle} onChange={(e) => setExamTitle(e.target.value)} maxLength={120} className={INPUT} required placeholder="e.g. Final Assessment" />
            </Field>
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" onClick={() => setNewExam(false)} className={cn(BTN_LIGHT, "h-10")}>
                Cancel
              </button>
              <button type="submit" className={cn(BTN, "h-10")}>
                Create & Open Builder
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ reviews */

function ReviewsTab({ course, reviews, initialFilter }: { course: StudioCourse; reviews: StudioReview[]; initialFilter: "all" | "unanswered" }) {
  const { run, busy } = useStudio();
  const [filter, setFilter] = useState<"all" | "unanswered" | "5" | "4" | "3">(initialFilter);
  const [replying, setReplying] = useState<string | null>(null);
  const [text, setText] = useState("");
  const rows = [...reviews]
    .sort((a, b) => b.at.localeCompare(a.at))
    .filter((r) => (filter === "all" ? true : filter === "unanswered" ? !r.reply : r.rating === Number(filter)));
  return (
    <Card
      title={`Reviews (${course.reviews})`}
      icon={<MessageSquare />}
      action={<Select value={filter} onChange={(v) => setFilter(v as typeof filter)} options={[{ value: "all", label: "All reviews" }, { value: "unanswered", label: "Needs a reply" }, { value: "5", label: "5 stars" }, { value: "4", label: "4 stars" }, { value: "3", label: "3 stars" }]} label="Filter reviews" className="w-[160px]" />}
    >
      <ul className="divide-y divide-[#eef2f8]">
        {rows.map((r) => (
          <li key={r.id} className="py-3">
            <div className="flex items-start gap-3">
              <Initials name={r.learnerName} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cn("text-sm font-semibold", NAVY)}>{r.learnerName}</span>
                  <span className="flex">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} className={cn("h-3.5 w-3.5", n <= r.rating ? "fill-[#f59e0b] text-[#f59e0b]" : "text-[#d6deeb]")} />
                    ))}
                  </span>
                  <span className="text-xs text-[#4b5a7a]">{fmtDate(r.at)}</span>
                  {!r.reply && <Badge tone="bg-[#fff4d6] text-[#b45309]">Needs reply</Badge>}
                </div>
                <p className="mt-1 text-sm text-[#26407f]">{r.text}</p>
                {r.reply && replying !== r.id && (
                  <div className="mt-2 rounded-lg bg-[#f5f8fd] p-2.5 text-sm text-[#0d1b52]">
                    <span className="font-semibold">Your reply:</span> {r.reply.body}
                    <span className="ml-2 inline-flex gap-2 text-xs">
                      <button
                        type="button"
                        className="font-medium text-[#1a5cff] hover:underline"
                        onClick={() => {
                          setReplying(r.id);
                          setText(r.reply?.body ?? "");
                        }}
                      >
                        Edit
                      </button>
                      <button type="button" className="font-medium text-rose-600 hover:underline" onClick={() => run("review.reply", { reviewId: r.id, delete: true }, { success: "Reply removed." })}>
                        Delete
                      </button>
                    </span>
                  </div>
                )}
                {replying === r.id ? (
                  <form
                    className="mt-2 space-y-2"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const res = await run("review.reply", { reviewId: r.id, body: text }, { success: "Reply posted." });
                      if (res) {
                        setReplying(null);
                        setText("");
                      }
                    }}
                  >
                    <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={1000} className={INPUT} placeholder="Write a public reply…" required aria-label="Reply" />
                    <div className="flex gap-2">
                      <button type="submit" disabled={busy !== null} className={cn(BTN, "h-9 text-sm")}>
                        Post Reply
                      </button>
                      <button type="button" onClick={() => setReplying(null)} className={cn(BTN_LIGHT, "h-9 text-sm")}>
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  !r.reply && (
                    <button
                      type="button"
                      onClick={() => {
                        setReplying(r.id);
                        setText("");
                      }}
                      className="mt-1 text-sm font-medium text-[#1a5cff] hover:underline"
                    >
                      Reply
                    </button>
                  )
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
      {rows.length === 0 && <Empty>No reviews match this filter.</Empty>}
    </Card>
  );
}

/* ------------------------------------------------------------------ analytics */

function AnalyticsTab({ course, learners, reviews }: { course: StudioCourse; learners: StudioLearner[]; reviews: StudioReview[] }) {
  const buckets = [
    { label: "0-25%", a: learners.filter((l) => l.progress < 25).length },
    { label: "25-50%", a: learners.filter((l) => l.progress >= 25 && l.progress < 50).length },
    { label: "50-75%", a: learners.filter((l) => l.progress >= 50 && l.progress < 75).length },
    { label: "75-99%", a: learners.filter((l) => l.progress >= 75 && l.progress < 100).length },
    { label: "100%", a: learners.filter((l) => l.progress >= 100).length },
  ];
  const funnel = course.modules.map((m, i) => ({ title: m.title, pct: Math.max(8, Math.round(course.completionRate + (100 - course.completionRate) * (1 - i / Math.max(1, course.modules.length - 1)))) }));
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card title="Enrollments vs. Completions" icon={<BarChart3 />}>
        <BarChart data={monthlyTrend(course.enrolled / 3, 2)} legend={["New Enrollments", "Course Completions"]} />
      </Card>
      <Card title="Learner Progress Distribution" icon={<Users />}>
        <BarChart data={buckets} legend={["Learners"]} />
      </Card>
      <Card title="Module Completion Funnel" icon={<Target />}>
        <ul className="space-y-2">
          {funnel.map((f, i) => (
            <li key={f.title} className="text-xs text-[#0d1b52]">
              <span className="flex justify-between">
                <span className="truncate">
                  {i + 1}. {f.title}
                </span>
                <span className="font-semibold">{f.pct}%</span>
              </span>
              <ProgressBar value={f.pct} className="mt-1 h-2" />
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Rating Breakdown" icon={<Star />}>
        <ul className="space-y-1.5">
          {[5, 4, 3, 2, 1].map((s) => {
            const n = reviews.filter((r) => r.rating === s).length;
            const pct = reviews.length ? Math.round((n / reviews.length) * 100) : 0;
            return (
              <li key={s} className="flex items-center gap-2 text-xs text-[#0d1b52]">
                <span className="w-6">{s}★</span>
                <ProgressBar value={pct} className="h-2.5 flex-1" color="#f59e0b" />
                <span className="w-8 text-right">{pct}%</span>
              </li>
            );
          })}
        </ul>
        <p className={cn("mt-3 text-xs", MUTED)}>
          Average {course.rating || "—"} from {course.reviews} reviews.
        </p>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ settings */

function SettingsTab({ course, onConfirm }: { course: StudioCourse; onConfirm: (c: { title: string; body: string; confirm: string; danger?: boolean; run: () => Promise<unknown> }) => void }) {
  const { run, busy, router } = useStudio();
  const [f, setF] = useState({
    title: course.title,
    subtitle: course.subtitle,
    description: course.description,
    overview: course.overview ?? "",
    category: course.category,
    level: course.level,
    format: course.format,
    language: course.language,
    visibility: course.visibility,
    certification: course.certification,
    completionRule: course.completionRule,
    tags: course.tags.join(", "),
    objectives: course.objectives.join("\n"),
    pricing: course.pricing,
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  return (
    <form
      className={cn(SCARD, "space-y-4 p-5")}
      onSubmit={async (e) => {
        e.preventDefault();
        await run(
          "course.update",
          { courseId: course.id, patch: { ...f, tags: f.tags.split(",").map((t) => t.trim()).filter(Boolean), objectives: f.objectives.split("\n").map((t) => t.trim()).filter(Boolean) } },
          { success: "Course settings saved." },
        );
      }}
    >
      <h2 className={cn("flex items-center gap-2 text-[16px] font-bold", NAVY)}>
        <Settings className="h-5 w-5 text-[#1a5cff]" /> Course Settings
      </h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="Course Title" required>
          <input value={f.title} onChange={(e) => set("title", e.target.value)} maxLength={100} className={INPUT} required />
        </Field>
        <Field label="Short Description">
          <input value={f.subtitle} onChange={(e) => set("subtitle", e.target.value)} maxLength={250} className={INPUT} />
        </Field>
        <Field label="Full Description" className="md:col-span-2">
          <textarea value={f.description} onChange={(e) => set("description", e.target.value)} maxLength={2000} rows={3} className={INPUT} />
        </Field>
        <Field label="Course Overview" className="md:col-span-2">
          <textarea value={f.overview} onChange={(e) => set("overview", e.target.value)} maxLength={3000} rows={3} className={INPUT} />
        </Field>
        <Field label="Category" required>
          <select value={f.category} onChange={(e) => set("category", e.target.value)} className={INPUT}>
            {Array.from(new Set(["Technology", "Data & Analytics", "Marketing", "Business", "Personal Development", "Design", "Language", f.category])).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Difficulty Level" required>
          <select value={f.level} onChange={(e) => set("level", e.target.value)} className={INPUT}>
            {["Beginner", "Intermediate", "Advanced", "All Levels"].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Course Format">
          <select value={f.format} onChange={(e) => set("format", e.target.value as typeof f.format)} className={INPUT}>
            {["Self-Paced", "Blended", "Instructor-Led"].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Language">
          <select value={f.language} onChange={(e) => set("language", e.target.value)} className={INPUT}>
            {["English", "Bangla", "Hindi", "Arabic"].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Visibility">
          <select value={f.visibility} onChange={(e) => set("visibility", e.target.value as typeof f.visibility)} className={INPUT}>
            {["Private (Only you can see)", "Organization", "Public"].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Completion Requirement">
          <select value={f.completionRule} onChange={(e) => set("completionRule", e.target.value)} className={INPUT}>
            {["Learner must complete all lessons", "Learner must pass the final exam", "Learner must complete 80% of lessons"].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Tags (comma separated)">
          <input value={f.tags} onChange={(e) => set("tags", e.target.value)} className={INPUT} />
        </Field>
        <Field label="Pricing">
          <div className="flex gap-2">
            <select value={f.pricing.type} onChange={(e) => set("pricing", { ...f.pricing, type: e.target.value as "Free" | "Paid", price: e.target.value === "Free" ? 0 : f.pricing.price || 20 })} className={INPUT}>
              <option>Free</option>
              <option>Paid</option>
            </select>
            {f.pricing.type === "Paid" && <input type="number" min={1} value={f.pricing.price} onChange={(e) => set("pricing", { ...f.pricing, price: Number(e.target.value) })} className={INPUT} aria-label="Price (USD)" />}
          </div>
        </Field>
        <Field label="Learning Objectives (one per line)" className="md:col-span-2">
          <textarea value={f.objectives} onChange={(e) => set("objectives", e.target.value)} rows={4} className={INPUT} />
        </Field>
        <label className="flex items-center gap-3 text-sm text-[#0d1b52]">
          <Toggle checked={f.certification} onChange={(v) => set("certification", v)} label="Enable certificate" /> Issue a certificate on completion
        </label>
      </div>
      <div className="flex flex-wrap justify-between gap-3 border-t border-[#eef2f8] pt-4">
        <div className="flex gap-2">
          {course.enrolled === 0 && (
            <button
              type="button"
              className={cn(BTN_DANGER, "h-10")}
              onClick={() =>
                onConfirm({
                  title: "Delete course?",
                  body: "This permanently removes the course and all of its content.",
                  confirm: "Delete",
                  danger: true,
                  run: async () => {
                    const res = await run("course.delete", { courseId: course.id }, { success: "Course deleted.", refresh: false });
                    if (res) router.push("/studio/courses");
                  },
                })
              }
            >
              Delete Course
            </button>
          )}
        </div>
        <button type="submit" disabled={busy !== null} className={cn(BTN, "h-10")}>
          Save Settings
        </button>
      </div>
    </form>
  );
}
