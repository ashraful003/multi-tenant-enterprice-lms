"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { SessionName } from "@/components/common/SessionName";
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  FileText,
  GraduationCap,
  MessageCircle,
  Pencil,
  PlayCircle,
  Plus,
  Star,
  Trophy,
  Upload,
  Users,
  Video,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ago, longDay, monthDay, monthlyTrend } from "@/lib/studio/format";
import type { StudioData } from "@/lib/studio/types";
import { StudioCover } from "../art";
import { BTN, Badge, BarChart, Card, ConfirmModal, Initials, MUTED, NAVY, ProgressBar, RingIcon, SCARD, SearchBox, Select, StatCard, Studio, StudioHero, ViewAll } from "../kit";
import { CourseMenu, useCourseStats } from "./shared";

export type DashboardData = Pick<StudioData, "courses" | "media" | "submissions" | "attempts" | "activity" | "sessions" | "learners" | "reviews">;

export function Dashboard({ data }: { data: DashboardData }) {
  const stats = useCourseStats(data);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("All Categories");
  const [status, setStatus] = useState("All Statuses");
  const [range, setRange] = useState("Last 6 Months");
  const [confirmDelete, setConfirmDelete] = useState<null | (() => Promise<unknown>)>(null);

  const categories = useMemo(() => ["All Categories", ...Array.from(new Set(data.courses.map((c) => c.category)))], [data.courses]);
  const rows = data.courses.filter(
    (c) => (!q.trim() || c.title.toLowerCase().includes(q.trim().toLowerCase())) && (category === "All Categories" || c.category === category) && (status === "All Statuses" || c.status === status),
  );
  const upcoming = data.sessions.filter((s) => s.status === "Upcoming").sort((a, b) => a.date.localeCompare(b.date));
  const top = [...data.courses].filter((c) => c.status !== "Archived").sort((a, b) => b.rating - a.rating || b.enrolled - a.enrolled).slice(0, 5);
  const interactions = data.activity.filter((a) => a.scope === "learner").sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);
  const trend = monthlyTrend(stats.learners * 1.25, 3).slice(range === "Last 3 Months" ? 3 : 0);

  const lessons = data.courses.flatMap((c) => c.modules.flatMap((m) => m.lessons));
  const production = [
    { label: "Draft Lessons", value: lessons.filter((l) => l.status === "Draft").length, href: "/studio/builder", icon: <Pencil className="h-5 w-5" />, tone: "text-[#1a5cff]" },
    { label: "Published Lessons", value: lessons.filter((l) => l.status === "Published").length, href: "/studio/courses?status=Published", icon: <CheckCircle2 className="h-6 w-6 fill-[#16a34a] text-white" />, tone: "text-[#16a34a]" },
    { label: "Videos Processing", value: data.media.filter((m) => m.status === "Processing").length, href: "/studio/media?status=Processing", icon: <PlayCircle className="h-6 w-6 fill-[#1a5cff] text-white" />, tone: "text-[#1a5cff]" },
    { label: "Assessments to Review", value: data.attempts.filter((a) => a.manual === "Pending").length, href: "/studio/assessments/exams/midterm-assessment/results?filter=pending", icon: <FileText className="h-5 w-5" />, tone: "text-[#1a5cff]" },
  ];

  const pendingSubs = data.submissions.filter((s) => s.status === "Pending" || s.status === "Late").length;
  const tasks = [
    { label: `${pendingSubs} assignments to grade`, href: "/studio/assignments/portfolio-website/submissions?status=Pending", icon: <ClipboardList className="h-4 w-4" />, tone: "bg-[#fff1e0] text-[#ea580c]" },
    { label: `${stats.pendingAttempts} quiz submissions to review`, href: "/studio/assessments/exams/midterm-assessment/results?filter=pending", icon: <FileText className="h-4 w-4" />, tone: "bg-[#efe7fd] text-[#7c3aed]" },
    { label: `${stats.unansweredReviews} course reviews to respond`, href: "/studio/courses/web-dev-bootcamp?tab=reviews&filter=unanswered", icon: <Star className="h-4 w-4" />, tone: "bg-[#e3ecfd] text-[#1a5cff]" },
    { label: `${data.media.filter((m) => m.status === "Processing").length} video files processing`, href: "/studio/media?status=Processing", icon: <PlayCircle className="h-4 w-4" />, tone: "bg-[#dcf5e6] text-[#16a34a]" },
  ];

  return (
    <Studio>
      <StudioHero
        title={<>Welcome back, <SessionName /></>}
        wave
        screen="Screen 1"
        subtitle="Manage your courses, create engaging content, connect with learners, and track performance — all in one place."
        tagline={["Teach", "Inspire", "Empower", "a Brighter Tomorrow"]}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard icon={<BookOpen />} label="Total Courses" value={data.courses.length} delta="20%" href="/studio/courses" />
        <StatCard icon={<Users />} label="Active Learners" value={stats.learners} delta="18%" href="/studio/learners" />
        <StatCard icon={<CalendarDays />} label="Upcoming Sessions" value={upcoming.length} delta="150%" href="/studio/live-sessions" />
        <StatCard icon={<FileText />} label="Pending Reviews" value={pendingSubs + stats.unansweredReviews} delta="33%" up={false} href="/studio/assignments/portfolio-website/submissions?status=Pending" />
        <StatCard icon={<RingIcon value={stats.completion} />} label="Course Completion Rate" value={`${stats.completion}%`} delta="12%" href="/studio/performance" />
        <StatCard icon={<Star className="fill-[#f59e0b] text-[#f59e0b]" />} label="Average Rating" value={stats.rating.toFixed(1)} delta="0.3" href="/studio/performance" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)_250px]">
        <Card
          title="My Courses"
          icon={<BookOpen />}
          action={
            <Link href="/studio/courses/new" className={cn(BTN, "h-9 text-sm")}>
              <Plus className="h-4 w-4" /> Create Course
            </Link>
          }
        >
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_150px_150px]">
            <SearchBox value={q} onChange={setQ} placeholder="Search your courses..." />
            <Select value={category} onChange={setCategory} options={categories} label="Category" />
            <Select value={status} onChange={setStatus} options={["All Statuses", "Published", "Draft", "Review", "Archived"]} label="Status" />
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[12.5px] [&_td:nth-child(n+2)]:whitespace-nowrap">
              <thead>
                <tr className={cn("border-b border-[#e3e9f5] bg-[#f7f9fd] font-semibold", NAVY)}>
                  <th className="w-[30%] px-2 py-2">Course Title</th>
                  <th className="px-2 py-2">Category</th>
                  <th className="px-2 py-2">Format</th>
                  <th className="px-2 py-2">Enrolled</th>
                  <th className="px-2 py-2">Progress</th>
                  <th className="px-2 py-2 text-center">Status</th>
                  <th className="px-2 py-2 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 5).map((c) => (
                  <tr key={c.id} className="border-b border-[#eef2f8] text-[#0d1b52]">
                    <td className="max-w-[170px] px-2 py-2">
                      <Link href={`/studio/courses/${c.id}`} className="hover:text-[#1a5cff] hover:underline">
                        {c.title}
                      </Link>
                    </td>
                    <td className="px-2 py-2">{c.category}</td>
                    <td className="px-2 py-2">{c.format}</td>
                    <td className="px-2 py-2">{c.enrolled}</td>
                    <td className="px-2 py-2">
                      <span className="flex items-center gap-2">
                        <ProgressBar value={c.completionRate} className="h-2 w-[86px]" />
                        {c.completionRate}%
                      </span>
                    </td>
                    <td className="px-2 py-2 text-center">
                      <Badge>{c.status}</Badge>
                    </td>
                    <td className="px-2 py-2 text-center">
                      <CourseMenu course={c} onDelete={setConfirmDelete} />
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={7} className={cn("py-6 text-center", MUTED)}>
                      No courses match your filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {rows.length > 5 && (
            <p className="mt-2 text-right text-[13px]">
              <Link href="/studio/courses" className="font-medium text-[#1a3fb8] hover:underline">
                See all {rows.length} courses →
              </Link>
            </p>
          )}
        </Card>

        <Card title="Upcoming Live Sessions" icon={<CalendarDays />} action={<ViewAll href="/studio/live-sessions" />}>
          <ul className="space-y-2">
            {upcoming.slice(0, 4).map((s) => {
              const d = monthDay(s.date);
              return (
                <li key={s.id}>
                  <Link href={`/studio/live-sessions?session=${s.id}`} className="flex items-center gap-3 rounded-lg border border-[#e3e9f5] p-2 hover:bg-[#f7f9fd]">
                    <span className="flex h-12 w-12 flex-none flex-col items-center justify-center rounded-md border border-[#dbe5f7] bg-[#f3f7ff] leading-none">
                      <span className="text-[11px] font-semibold text-[#1a3fb8]">{d.month}</span>
                      <span className="text-xl font-extrabold text-[#0b1f8f]">{d.day}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block truncate text-sm font-semibold", NAVY)}>{s.title}</span>
                      <span className={cn("block text-xs", MUTED)}>
                        {longDay(s.date)} • {s.start} – {s.end}
                      </span>
                    </span>
                    <span className="flex flex-none flex-col items-end gap-1">
                      <Badge>{s.kind}</Badge>
                      <span className="flex items-center gap-1 text-xs text-[#4b5a7a]">
                        <Users className="h-3.5 w-3.5 text-[#1a5cff]" />
                        {s.registered} registered
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
            {upcoming.length === 0 && <li className={cn("py-6 text-center text-sm", MUTED)}>No upcoming sessions.</li>}
          </ul>
        </Card>

        <Card title="Quick Actions" icon={<Zap />}>
          <div className="space-y-2.5">
            {[
              { label: "Create New Course", href: "/studio/courses/new", icon: <Plus className="h-5 w-5" />, primary: true },
              { label: "Upload Video / Media", href: "/studio/media?upload=1", icon: <Upload className="h-5 w-5" /> },
              { label: "Start Live Session", href: "/studio/live-sessions?new=1", icon: <Video className="h-5 w-5" /> },
              { label: "Create Assessment", href: "/studio/assessments?create=exam", icon: <FileText className="h-5 w-5" /> },
            ].map((a) => (
              <Link
                key={a.label}
                href={a.href}
                className={cn(
                  "flex h-12 items-center gap-2.5 whitespace-nowrap rounded-lg border px-3 text-[13px] font-semibold transition-colors",
                  a.primary ? "border-[#1a5cff] bg-[#1a5cff] text-white hover:bg-[#1450e6]" : "border-[#dbe5f7] bg-white text-[#0b1f8f] hover:bg-[#f3f7ff]",
                )}
              >
                <span className={a.primary ? "" : "text-[#1a5cff]"}>{a.icon}</span>
                <span className="flex-1">{a.label}</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)_minmax(0,1.1fr)_minmax(0,1fr)]">
        <Card title="Content Production Progress" icon={<FileText />}>
          <div className="grid grid-cols-2 gap-2.5">
            {production.map((p) => (
              <Link key={p.label} href={p.href} className="rounded-lg bg-[#f5f8fd] p-3 transition-colors hover:bg-[#eaf1fd]">
                <span className={cn("block text-[13px]", NAVY)}>{p.label}</span>
                <span className="mt-1 flex items-center justify-between">
                  <span className="text-2xl font-extrabold text-[#0b1f8f]">{p.value}</span>
                  <span className={cn("flex h-9 w-9 items-center justify-center rounded-full bg-white", p.tone)}>{p.icon}</span>
                </span>
              </Link>
            ))}
          </div>
        </Card>

        <Card title="Course Performance Overview" icon={<BarChart3 />} action={<Select value={range} onChange={setRange} options={["Last 6 Months", "Last 3 Months"]} label="Range" className="w-[128px]" />}>
          <BarChart data={trend} legend={["New Enrollments", "Course Completions"]} max={1000} step={200} />
        </Card>

        <Card title="Top Performing Courses" icon={<Trophy />} action={<ViewAll href="/studio/performance" />}>
          <ol className="space-y-2">
            {top.map((c, i) => (
              <li key={c.id}>
                <Link href={`/studio/courses/${c.id}`} className="flex items-center gap-2.5 rounded-md p-1 hover:bg-[#f7f9fd]">
                  <span className={cn("flex h-6 w-6 flex-none items-center justify-center rounded-full text-xs font-bold text-white", ["bg-[#1a5cff]", "bg-[#16a34a]", "bg-[#f59e0b]", "bg-[#94a3b8]", "bg-[#94a3b8]"][i])}>{i + 1}</span>
                  <StudioCover art={c.cover} title={c.title} thumbnailFileId={c.thumbnailFileId} className="h-9 w-14 flex-none rounded" />
                  <span className="min-w-0">
                    <span className={cn("block truncate text-[13px] font-semibold", NAVY)}>{c.title}</span>
                    <span className={cn("flex items-center gap-1 text-xs", MUTED)}>
                      {c.enrolled} learners | {c.rating} <Star className="h-3 w-3 fill-[#f59e0b] text-[#f59e0b]" />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </Card>

        <Card title="Recent Learner Interactions" icon={<MessageCircle />} action={<ViewAll href="/studio/learners?tab=activity" />}>
          <ul className="space-y-2.5">
            {interactions.map((a) => (
              <li key={a.id} className="flex items-start gap-2.5">
                <Initials name={a.who} />
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-[13px] font-semibold", NAVY)}>{a.who}</span>
                  <span className={cn("block truncate text-xs", MUTED)}>{a.text}</span>
                </span>
                <span className="flex-none text-[11px] text-[#4b5a7a]">{ago(a.at)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className={cn(SCARD, "p-4")}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className={cn("flex items-center gap-2 text-[16px] font-bold", NAVY)}>
              <ClipboardList className="h-5 w-5 text-[#1a5cff]" /> Pending Tasks / Review Queue
            </h2>
            <ViewAll href="/studio/assignments/portfolio-website/submissions?status=Pending" />
          </div>
          <div className="flex flex-wrap gap-2.5">
            {tasks.map((t) => (
              <Link key={t.label} href={t.href} className="flex items-center gap-2 rounded-lg border border-[#e3e9f5] bg-[#f9fbff] px-3 py-2 text-[13px] font-medium text-[#0d1b52] hover:bg-[#eef3fd]">
                <span className={cn("flex h-6 w-6 items-center justify-center rounded", t.tone)}>{t.icon}</span>
                {t.label}
              </Link>
            ))}
          </div>
        </section>
        <section className="relative flex min-h-[75px] items-center gap-3.5 overflow-hidden rounded-xl border border-[#dcecf8] bg-gradient-to-r from-[#f3fafe] via-[#f1f9fe] to-[#eef8fd] px-4 py-3 shadow-[0_1px_4px_rgba(13,27,82,0.05)]">
          <span className="relative z-10 flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-[#dbeafe]">
            <GraduationCap className="h-7 w-7 fill-[#0a3ef7] text-[#0a3ef7]" strokeWidth={1.6} />
          </span>
          <div className="relative z-10 min-w-0">
            <p className="text-[17px] font-bold leading-tight text-[#0414f5]">Keep creating. Keep inspiring.</p>
            <p className="mt-0.5 text-[14px] text-[#1c2ddc]">Your knowledge changes lives.</p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/studio-card-mountain.png" alt="" aria-hidden="true" className="pointer-events-none absolute bottom-0 right-3 h-[64px] w-auto select-none" />
        </section>
      </div>

      {confirmDelete && (
        <ConfirmModal title="Delete course?" body="This permanently removes the draft course and its content." confirm="Delete" danger onConfirm={confirmDelete} onClose={() => setConfirmDelete(null)} />
      )}
    </Studio>
  );
}
