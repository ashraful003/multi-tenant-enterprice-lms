"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Copy,
  FileText,
  MessageCircle,
  MessageSquareText,
  Pencil,
  Plus,
  Settings,
  Star,
  Trophy,
  Upload,
  UserPlus,
  Users,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ago, fmtDate, monthDay, monthlyTrend } from "@/lib/studio/format";
import type { StudioData } from "@/lib/studio/types";
import { StudioCover } from "../art";
import { BTN, Badge, BarChart, Card, ConfirmModal, MUTED, NAVY, Pagination, ProgressBar, RingIcon, SearchBox, Select, StatCard, Studio, StudioHero, ViewAll, useStudio } from "../kit";
import { CourseMenu, CoursePicker, useCourseStats } from "./shared";

const activityIcon = (text: string) =>
  /published/i.test(text) ? (
    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#dcf5e6] text-[#16a34a]">
      <FileText className="h-4 w-4" />
    </span>
  ) : /enrolled/i.test(text) ? (
    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e3ecfd] text-[#1a5cff]">
      <UserPlus className="h-4 w-4" />
    </span>
  ) : /rating/i.test(text) ? (
    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#fff4d6] text-[#f59e0b]">
      <Star className="h-4 w-4 fill-current" />
    </span>
  ) : /completed/i.test(text) ? (
    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#dcf5e6] text-[#16a34a]">
      <MessageSquareText className="h-4 w-4" />
    </span>
  ) : (
    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e3ecfd] text-[#1a5cff]">
      <Pencil className="h-4 w-4" />
    </span>
  );

export type MyCoursesData = Pick<StudioData, "courses" | "reviews" | "activity" | "learners" | "attempts">;

export function MyCourses({ data }: { data: MyCoursesData }) {
  const params = useSearchParams();
  const stats = useCourseStats(data);
  const { run, router } = useStudio();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [category, setCategory] = useState("All Categories");
  const [status, setStatus] = useState(params.get("status") ?? "All Statuses");
  const [perPage, setPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [range, setRange] = useState("Last 6 Months");
  const [picker, setPicker] = useState<null | "duplicate" | "settings">(null);
  const [confirmDelete, setConfirmDelete] = useState<null | (() => Promise<unknown>)>(null);
  const [showAllActivity, setShowAllActivity] = useState(false);
  const [showAllDeadlines, setShowAllDeadlines] = useState(false);

  useEffect(() => setPage(1), [q, category, status, perPage]);

  const categories = useMemo(() => ["All Categories", ...Array.from(new Set(data.courses.map((c) => c.category)))], [data.courses]);
  const rows = data.courses.filter(
    (c) => (!q.trim() || `${c.title} ${c.category}`.toLowerCase().includes(q.trim().toLowerCase())) && (category === "All Categories" || c.category === category) && (status === "All Statuses" || c.status === status),
  );
  const pages = Math.max(1, Math.ceil(rows.length / perPage));
  const shown = rows.slice((page - 1) * perPage, page * perPage);

  const activity = data.activity.filter((a) => a.scope === "course").sort((a, b) => b.at.localeCompare(a.at));
  const deadlines = data.courses
    .filter((c) => c.id !== "web-dev-bootcamp")
    .flatMap((c) => c.deadlines.filter((d) => !d.done).map((d) => ({ ...d, course: c })))
    .sort((a, b) => a.due.localeCompare(b.due));
  const top = [...data.courses].filter((c) => c.status === "Published").sort((a, b) => b.rating - a.rating || b.enrolled - a.enrolled).slice(0, 5);
  const trend = monthlyTrend(stats.learners * 1.25, 5).slice(range === "Last 3 Months" ? 3 : 0);

  const dist = [5, 4, 3, 2, 1].map((star) => {
    const n = data.reviews.filter((r) => r.rating === star).length;
    return { star, pct: data.reviews.length ? Math.round((n / data.reviews.length) * 100) : 0 };
  });
  const quote = [...data.reviews].sort((a, b) => b.at.localeCompare(a.at)).find((r) => r.rating === 5);

  return (
    <Studio>
      <StudioHero
        title="My Courses"
        screen="Screen 2"
        subtitle="Manage and monitor all of your courses in one place. Create, update, and track performance to make a bigger impact with your learners."
        tagline={["Share Knowledge", "Create Opportunities", "Build a Brighter Tomorrow"]}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard icon={<BookOpen />} label="Total Courses" value={data.courses.length} delta="20%" onClick={() => setStatus("All Statuses")} active={status === "All Statuses"} />
        <StatCard icon={<CheckCircle2 className="fill-[#1a5cff] text-white" />} label="Published Courses" value={data.courses.filter((c) => c.status === "Published").length} delta="33%" onClick={() => setStatus("Published")} active={status === "Published"} />
        <StatCard icon={<FileText />} label="Draft Courses" value={data.courses.filter((c) => c.status === "Draft").length} delta="33%" up={false} onClick={() => setStatus("Draft")} active={status === "Draft"} />
        <StatCard icon={<Users />} label="Total Learners" value={stats.learners} delta="18%" href="/studio/learners" />
        <StatCard icon={<RingIcon value={stats.completion} />} label="Average Completion Rate" value={`${stats.completion}%`} delta="12%" href="/studio/performance" />
        <StatCard icon={<Star className="fill-[#f59e0b] text-[#f59e0b]" />} label="Average Rating" value={stats.rating.toFixed(1)} delta="0.3" href="/studio/performance" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card title="My Course Directory" icon={<BookOpen />}>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-[1.3fr_1fr_1fr_auto]">
            <SearchBox value={q} onChange={setQ} placeholder="Search your courses..." />
            <Select value={category} onChange={setCategory} options={categories} label="Category" />
            <Select value={status} onChange={setStatus} options={["All Statuses", "Published", "Draft", "Review", "Archived"]} label="Status" />
            <Link href="/studio/courses/new" className={cn(BTN, "h-10 text-sm")}>
              <Plus className="h-4 w-4" /> Create Course
            </Link>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-[12px] [&_td:nth-child(n+2)]:whitespace-nowrap">
              <thead>
                <tr className={cn("border-b border-[#e3e9f5] bg-[#f7f9fd] font-semibold", NAVY)}>
                  <th className="px-2 py-2">Course Title</th>
                  <th className="px-2 py-2">Category</th>
                  <th className="px-2 py-2">Format</th>
                  <th className="px-2 py-2">Enrolled</th>
                  <th className="px-2 py-2">Completion Rate</th>
                  <th className="px-2 py-2 text-center">Status</th>
                  <th className="px-2 py-2">Last Updated</th>
                  <th className="px-2 py-2 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((c) => (
                  <tr key={c.id} className="border-b border-[#eef2f8] text-[#0d1b52] hover:bg-[#fafcff]">
                    <td className="px-2 py-2.5">
                      <Link href={`/studio/courses/${c.id}`} className="hover:text-[#1a5cff] hover:underline">
                        {c.title}
                      </Link>
                    </td>
                    <td className="px-2 py-2.5">{c.category}</td>
                    <td className="px-2 py-2.5">{c.format}</td>
                    <td className="px-2 py-2.5">{c.enrolled}</td>
                    <td className="px-2 py-2.5">
                      <span className="flex items-center gap-2">
                        <ProgressBar value={c.completionRate} className="h-2 w-[70px]" />
                        {c.completionRate}%
                      </span>
                    </td>
                    <td className="px-2 py-2.5 text-center">
                      <Badge className="min-w-[72px]">{c.status}</Badge>
                    </td>
                    <td className="px-2 py-2.5">{fmtDate(c.updatedAt)}</td>
                    <td className="px-2 py-2.5 text-center">
                      <CourseMenu course={c} onDelete={setConfirmDelete} />
                    </td>
                  </tr>
                ))}
                {shown.length === 0 && (
                  <tr>
                    <td colSpan={8} className={cn("py-8 text-center", MUTED)}>
                      No courses match your filters.{" "}
                      <button
                        type="button"
                        className="font-medium text-[#1a5cff] hover:underline"
                        onClick={() => {
                          setQ("");
                          setCategory("All Categories");
                          setStatus("All Statuses");
                        }}
                      >
                        Clear filters
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[13px] text-[#0d1b52]">
            <span>
              Showing {rows.length ? (page - 1) * perPage + 1 : 0} - {Math.min(page * perPage, rows.length)} of {rows.length} courses
            </span>
            <Pagination page={page} pages={pages} onPage={setPage} />
            <Select value={String(perPage)} onChange={(v) => setPerPage(Number(v))} options={[{ value: "5", label: "Show 5 per page" }, { value: "10", label: "Show 10 per page" }, { value: "20", label: "Show 20 per page" }]} label="Rows per page" className="w-[150px]" />
          </div>
        </Card>

        <div className="flex flex-col gap-4">
          <Card title="Recent Course Activity" icon={<Clock3 />} action={<ViewAll onClick={() => setShowAllActivity((v) => !v)}>{showAllActivity ? "Show Less" : "View All"}</ViewAll>}>
            <ul className="space-y-2.5">
              {activity.slice(0, showAllActivity ? 20 : 5).map((a) => {
                const [head, sub] = a.text.split("|");
                const course = data.courses.find((c) => c.title === sub);
                return (
                  <li key={a.id}>
                    <Link href={course ? `/studio/courses/${course.id}` : "/studio/courses"} className="flex items-start gap-2.5 rounded-md hover:bg-[#f7f9fd]">
                      {activityIcon(head)}
                      <span className="min-w-0 flex-1">
                        <span className={cn("block text-[13px] font-semibold", NAVY)}>{head}</span>
                        {sub && <span className={cn("block truncate text-xs", MUTED)}>{sub}</span>}
                      </span>
                      <span className="flex-none text-[11px] text-[#4b5a7a]">{ago(a.at)}</span>
                    </Link>
                  </li>
                );
              })}
              {activity.length === 0 && <li className={cn("text-sm", MUTED)}>No recent activity.</li>}
            </ul>
          </Card>

          <Card title="Upcoming Course Deadlines" icon={<CalendarDays />} action={<ViewAll onClick={() => setShowAllDeadlines((v) => !v)}>{showAllDeadlines ? "Show Less" : "View All"}</ViewAll>}>
            <ul className="space-y-2">
              {deadlines.slice(0, showAllDeadlines ? 20 : 3).map((d) => {
                const md = monthDay(d.due);
                const left = Math.ceil((new Date(d.due).getTime() - Date.now()) / 86_400_000);
                return (
                  <li key={d.id} className="flex items-center gap-3">
                    <span className="flex h-11 w-11 flex-none flex-col items-center justify-center rounded-md border border-[#dbe5f7] bg-[#f3f7ff] leading-none">
                      <span className="text-[10px] font-semibold text-[#1a3fb8]">{md.month}</span>
                      <span className="text-lg font-extrabold text-[#0b1f8f]">{md.day}</span>
                    </span>
                    <Link href={`/studio/courses/${d.course.id}?tab=overview`} className="min-w-0 flex-1 hover:underline">
                      <span className={cn("block text-[13px] font-semibold", NAVY)}>{d.title}</span>
                      <span className={cn("block truncate text-xs", MUTED)}>{d.course.title}</span>
                    </Link>
                    <span className="flex flex-none flex-col items-end gap-1">
                      <span className={cn("text-[11px]", left < 0 ? "font-semibold text-rose-600" : "text-[#4b5a7a]")}>{left < 0 ? `${-left} days overdue` : left === 0 ? "Due today" : `${left} days left`}</span>
                      <button type="button" onClick={() => run("course.deadline", { courseId: d.course.id, id: d.id, done: true }, { success: "Marked as done." })} className="text-[11px] font-medium text-[#1a5cff] hover:underline">
                        Mark done
                      </button>
                    </span>
                  </li>
                );
              })}
              {deadlines.length === 0 && <li className={cn("text-sm", MUTED)}>You&apos;re all caught up.</li>}
            </ul>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)_minmax(0,0.9fr)_minmax(0,0.85fr)]">
        <Card title="Course Performance Trend" icon={<BarChart3 />} action={<Select value={range} onChange={setRange} options={["Last 6 Months", "Last 3 Months"]} label="Range" className="w-[128px]" />}>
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

        <Card title="Learner Feedback Summary" icon={<MessageCircle />}>
          <div className="flex items-center gap-3">
            <span className="text-[40px] font-extrabold leading-none text-[#0b1f8f]">{stats.rating.toFixed(1)}</span>
            <span>
              <span className="flex gap-0.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className={cn("h-5 w-5", n <= Math.round(stats.rating) ? "fill-[#f59e0b] text-[#f59e0b]" : "text-[#d6deeb]")} />
                ))}
              </span>
              <span className={cn("text-xs", MUTED)}>Based on {stats.reviewCount.toLocaleString()} reviews</span>
            </span>
          </div>
          <ul className="mt-3 space-y-1.5">
            {dist.map((d) => (
              <li key={d.star} className="flex items-center gap-2 text-xs text-[#0d1b52]">
                <span className="flex w-7 items-center gap-0.5">
                  {d.star} <Star className="h-3 w-3 fill-[#f59e0b] text-[#f59e0b]" />
                </span>
                <ProgressBar value={d.pct} className="h-2.5 flex-1" />
                <span className="w-8 text-right">{d.pct}%</span>
              </li>
            ))}
          </ul>
          {quote && (
            <Link href={`/studio/courses/${quote.courseId}?tab=reviews`} className="mt-3 block rounded-lg border border-[#e3e9f5] p-3 text-xs italic text-[#26407f] hover:bg-[#f7f9fd]">
              &ldquo;{quote.text}&rdquo;
              <span className="mt-1 block not-italic text-[#4b5a7a]">— Recent learner feedback</span>
            </Link>
          )}
        </Card>

        <Card title="Quick Actions" icon={<Zap />}>
          <div className="space-y-2">
            <Link href="/studio/courses/new" className="flex h-11 items-center gap-3 rounded-lg bg-[#1a5cff] px-3 text-[13px] font-semibold text-white hover:bg-[#1450e6]">
              <Plus className="h-5 w-5" /> <span className="flex-1">Create New Course</span> <ChevronRight className="h-4 w-4" />
            </Link>
            {[
              { label: "Duplicate Course", icon: <Copy className="h-5 w-5" />, onClick: () => setPicker("duplicate") },
              { label: "Upload Content / Media", icon: <Upload className="h-5 w-5" />, href: "/studio/media?upload=1" },
              { label: "View Course Analytics", icon: <BarChart3 className="h-5 w-5" />, href: "/studio/performance" },
              { label: "Manage Course Settings", icon: <Settings className="h-5 w-5" />, onClick: () => setPicker("settings") },
            ].map((a) =>
              a.href ? (
                <Link key={a.label} href={a.href} className="flex h-11 items-center gap-3 rounded-lg border border-[#dbe5f7] px-3 text-[13px] font-semibold text-[#0b1f8f] hover:bg-[#f3f7ff]">
                  <span className="text-[#1a5cff]">{a.icon}</span> <span className="flex-1">{a.label}</span> <ChevronRight className="h-4 w-4" />
                </Link>
              ) : (
                <button key={a.label} type="button" onClick={a.onClick} className="flex h-11 w-full items-center gap-3 rounded-lg border border-[#dbe5f7] px-3 text-left text-[13px] font-semibold text-[#0b1f8f] hover:bg-[#f3f7ff]">
                  <span className="text-[#1a5cff]">{a.icon}</span> <span className="flex-1">{a.label}</span> <ChevronRight className="h-4 w-4" />
                </button>
              ),
            )}
          </div>
        </Card>
      </div>

      {picker === "duplicate" && (
        <CoursePicker
          courses={data.courses}
          title="Duplicate a course"
          confirm="Duplicate"
          onClose={() => setPicker(null)}
          onPick={async (c) => {
            const res = await run<{ id: string }>("course.duplicate", { courseId: c.id }, { success: `"${c.title}" duplicated as a draft.` });
            if (res?.id) router.push(`/studio/courses/${res.id}`);
          }}
        />
      )}
      {picker === "settings" && <CoursePicker courses={data.courses} title="Manage course settings" confirm="Open Settings" onClose={() => setPicker(null)} onPick={(c) => router.push(`/studio/courses/${c.id}?tab=settings`)} />}
      {confirmDelete && <ConfirmModal title="Delete course?" body="This permanently removes the course and its content." confirm="Delete" danger onConfirm={confirmDelete} onClose={() => setConfirmDelete(null)} />}
    </Studio>
  );
}
