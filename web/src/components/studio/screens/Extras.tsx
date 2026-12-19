"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Archive,
  BarChart3,
  Bell,
  BookOpen,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  Download,
  FileText,
  Inbox,
  Loader2,
  MessageSquare,
  Paperclip,
  PenSquare,
  Send,
  Star,
  Trash2,
  TrendingUp,
  UserPlus,
  Users,
  Video,
  AlertTriangle,
  Search,
  Eye,
  X,
} from "lucide-react";
import type { UserProfile } from "@/lib/profile";
import { cn } from "@/lib/utils";
import { ago, bytes, fmtDate, fmtDateTime, monthlyTrend, studioFileHref } from "@/lib/studio/format";
import type { StudioConversation, StudioCourse, StudioLearner, StudioNotification, StudioReview } from "@/lib/studio/types";
import { StudioCover } from "../art";
import { ActionMenu, BTN, BTN_LIGHT, Badge, BarChart, Card, Field, INPUT, Initials, MUTED, NAVY, Pagination, ProgressBar, SCARD, SearchBox, Select, StatCard, Studio, StudioHero, UnderlineTabs, inputCls, pickFile, useStudio } from "../kit";

/* ------------------------------------------------------------------ learners */

export function Learners({ learners, courses }: { learners: StudioLearner[]; courses: Pick<StudioCourse, "id" | "title">[] }) {
  const params = useSearchParams();
  const [q, setQ] = useState("");
  const [course, setCourse] = useState("all");
  const [status, setStatus] = useState("All Statuses");
  const [sort, setSort] = useState("active");
  const [page, setPage] = useState(1);
  const [selectedLearner, setSelectedLearner] = useState<StudioLearner | null>(null);
  const [learnerProfile, setLearnerProfile] = useState<UserProfile | null>(null);
  const [loadingLearnerProfile, setLoadingLearnerProfile] = useState(false);

  useEffect(() => {
    if (!selectedLearner) {
      setLearnerProfile(null);
      return;
    }
    setLoadingLearnerProfile(true);
    fetch(`/api/account/profile?email=${encodeURIComponent(selectedLearner.email)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setLearnerProfile(data))
      .catch(() => {})
      .finally(() => setLoadingLearnerProfile(false));
  }, [selectedLearner]);
  const title = (id: string) => courses.find((c) => c.id === id)?.title ?? "—";
  const rows = useMemo(
    () =>
      learners
        .filter((l) => (course === "all" || l.courseId === course) && (status === "All Statuses" || l.status === status) && (!q.trim() || `${l.name} ${l.email}`.toLowerCase().includes(q.trim().toLowerCase())))
        .sort((a, b) => (sort === "active" ? b.lastActive.localeCompare(a.lastActive) : sort === "progress" ? b.progress - a.progress : a.name.localeCompare(b.name))),
    [learners, course, status, q, sort],
  );
  useEffect(() => setPage(1), [q, course, status, sort]);
  const csv = useMemo(() => {
    const lines = [["Name", "Email", "Course", "Progress", "Status", "Last Active"], ...rows.map((l) => [l.name, l.email, title(l.courseId), `${l.progress}%`, l.status, fmtDate(l.lastActive)])];
    return `data:text/csv;charset=utf-8,${encodeURIComponent(lines.map((r) => r.map((c) => (/[",]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(",")).join("\n"))}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows]);
  const by = (s: StudioLearner["status"]) => learners.filter((l) => l.status === s).length;
  return (
    <Studio>
      <StudioHero title="Learners" subtitle="Everyone learning in your courses — track progress and reach out when someone needs help." tagline={["Teach", "Inspire", "Empower", "a Brighter Tomorrow"]} />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard icon={<Users />} label="Total Learners" value={learners.length} delta="18%" onClick={() => setStatus("All Statuses")} active={status === "All Statuses"} />
        <StatCard icon={<TrendingUp />} label="Active" value={by("Active")} onClick={() => setStatus("Active")} active={status === "Active"} />
        <StatCard icon={<CheckCircle2 />} label="Completed" value={by("Completed")} onClick={() => setStatus("Completed")} active={status === "Completed"} />
        <StatCard icon={<AlertTriangle />} label="At Risk" value={by("At Risk")} iconClass="bg-[#fde6e6] text-[#dc2626]" onClick={() => setStatus("At Risk")} active={status === "At Risk"} />
      </div>
      <section className={cn(SCARD, "p-4")}>
        {params.get("tab") === "activity" && <p className="mb-3 rounded-md bg-[#eef3fd] px-3 py-2 text-sm text-[#1a3fb8]">Sorted by most recent activity.</p>}
        <div className="grid grid-cols-1 gap-2 md:grid-cols-[1.5fr_1.4fr_1fr_1fr_auto]">
          <SearchBox value={q} onChange={setQ} placeholder="Search learners by name or email..." />
          <Select value={course} onChange={setCourse} options={[{ value: "all", label: "All Courses" }, ...courses.map((c) => ({ value: c.id, label: c.title }))]} label="Course" />
          <Select value={status} onChange={setStatus} options={["All Statuses", "Active", "Completed", "At Risk", "Not Started"]} label="Status" />
          <Select value={sort} onChange={setSort} options={[{ value: "active", label: "Recently active" }, { value: "progress", label: "Highest progress" }, { value: "name", label: "Name A–Z" }]} label="Sort" />
          <a href={csv} download="learners.csv" className={cn(BTN_LIGHT, "h-10 text-sm")}>
            <Download className="h-4 w-4" /> Export
          </a>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[13px]">
            <thead>
              <tr className={cn("border-b border-[#e3e9f5] bg-[#f7f9fd] font-semibold", NAVY)}>
                <th className="px-3 py-2">Learner</th>
                <th className="px-2 py-2">Course</th>
                <th className="px-2 py-2">Progress</th>
                <th className="px-2 py-2">Status</th>
                <th className="px-2 py-2">Last Active</th>
                <th className="px-2 py-2 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice((page - 1) * 12, page * 12).map((l) => (
                <tr key={l.id} className="border-b border-[#eef2f8] text-[#0d1b52]">
                  <td className="px-3 py-2">
                    <span className="flex items-center gap-2">
                      <Initials name={l.name} className="h-8 w-8 text-xs" />
                      <span>
                        <span className="block font-medium">{l.name}</span>
                        <span className={cn("block text-xs", MUTED)}>{l.email}</span>
                      </span>
                    </span>
                  </td>
                  <td className="max-w-[240px] truncate px-2 py-2">
                    <Link href={`/studio/courses/${l.courseId}?tab=learners`} className="hover:text-[#1a5cff] hover:underline">
                      {title(l.courseId)}
                    </Link>
                  </td>
                  <td className="px-2 py-2">
                    <span className="flex items-center gap-2">
                      <ProgressBar value={l.progress} className="h-2 w-24" /> {l.progress}%
                    </span>
                  </td>
                  <td className="px-2 py-2">
                    <Badge>{l.status}</Badge>
                  </td>
                  <td className="px-2 py-2">{ago(l.lastActive)}</td>
                  <td className="px-2 py-2 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedLearner(l)}
                        className="inline-flex items-center gap-1 text-sm font-medium text-[#1a5cff] hover:underline"
                      >
                        <Eye className="h-3.5 w-3.5" /> Profile
                      </button>
                      <Link href={`/studio/messages?to=${encodeURIComponent(l.email)}`} className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:underline">
                        <MessageSquare className="h-3.5 w-3.5" /> Message
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <p className={cn("py-8 text-center text-sm", MUTED)}>No learners match your filters.</p>}
        </div>
        <div className="mt-3 flex items-center justify-between text-[13px] text-[#0d1b52]">
          <span>
            Showing {rows.length ? (page - 1) * 12 + 1 : 0}–{Math.min(page * 12, rows.length)} of {rows.length} learners
          </span>
          <Pagination page={page} pages={Math.max(1, Math.ceil(rows.length / 12))} onPage={setPage} />
        </div>
      </section>

      {selectedLearner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                {learnerProfile?.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={learnerProfile.avatarUrl}
                    alt={selectedLearner.name}
                    className="h-12 w-12 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <Initials name={selectedLearner.name} className="h-12 w-12 text-sm" />
                )}
                <div>
                  <h3 className="text-base font-bold text-slate-900">{learnerProfile?.fullName || selectedLearner.name}</h3>
                  <p className="text-xs text-slate-500">{selectedLearner.email} · {learnerProfile?.department || "Learner"}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLearner(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {loadingLearnerProfile ? (
              <div className="flex items-center justify-center py-10 text-xs text-slate-400">
                Loading learner profile…
              </div>
            ) : (
              <div className="mt-4 space-y-4 text-xs">
                {learnerProfile?.bio && (
                  <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                    <p className="font-semibold text-slate-700 mb-1">About</p>
                    <p className="text-slate-600 leading-relaxed">{learnerProfile.bio}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-lg border border-slate-100 p-2.5">
                    <span className="text-slate-400 block text-[11px]">Enrolled Course</span>
                    <span className="font-semibold text-slate-800">{title(selectedLearner.courseId)}</span>
                  </div>
                  <div className="rounded-lg border border-slate-100 p-2.5">
                    <span className="text-slate-400 block text-[11px]">Course Progress</span>
                    <span className="font-semibold text-slate-800">{selectedLearner.progress}% ({selectedLearner.status})</span>
                  </div>
                  <div className="rounded-lg border border-slate-100 p-2.5">
                    <span className="text-slate-400 block text-[11px]">Phone</span>
                    <span className="font-semibold text-slate-800">{learnerProfile?.phone || "—"}</span>
                  </div>
                  <div className="rounded-lg border border-slate-100 p-2.5">
                    <span className="text-slate-400 block text-[11px]">Location</span>
                    <span className="font-semibold text-slate-800">{learnerProfile?.location || "—"}</span>
                  </div>
                </div>

                {learnerProfile?.skills && learnerProfile.skills.length > 0 && (
                  <div>
                    <p className="font-semibold text-slate-700 mb-1">Skills & Competencies</p>
                    <div className="flex flex-wrap gap-1.5">
                      {learnerProfile.skills.map((s) => (
                        <span key={s.name} className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 border border-blue-100">
                          {s.name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 flex justify-end border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setSelectedLearner(null)}
                className="rounded-lg bg-slate-100 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </Studio>
  );
}

/* ------------------------------------------------------------------ performance */

export function Performance({ courses, learners, reviews, submissionsGraded, avgGrade }: { courses: StudioCourse[]; learners: StudioLearner[]; reviews: StudioReview[]; submissionsGraded: number; avgGrade: number }) {
  const [range, setRange] = useState("Last 6 Months");
  const [sort, setSort] = useState("enrolled");
  const rated = courses.filter((c) => c.reviews);
  const reviewCount = rated.reduce((s, c) => s + c.reviews, 0);
  const rating = reviewCount ? Math.round((rated.reduce((s, c) => s + c.rating * c.reviews, 0) / reviewCount) * 10) / 10 : 0;
  const completion = learners.length ? Math.round(learners.reduce((s, l) => s + l.progress, 0) / learners.length) : 0;
  const list = [...courses].filter((c) => c.status !== "Archived").sort((a, b) => (sort === "enrolled" ? b.enrolled - a.enrolled : sort === "completion" ? b.completionRate - a.completionRate : b.rating - a.rating));
  const trend = monthlyTrend(learners.length * 1.25, 4).slice(range === "Last 3 Months" ? 3 : 0);
  return (
    <Studio>
      <StudioHero title="Performance" subtitle="How your courses are doing — enrollments, completion, ratings and grading at a glance." tagline={["Teach", "Inspire", "Empower", "a Brighter Tomorrow"]} />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard icon={<Users />} label="Total Enrollments" value={courses.reduce((s, c) => s + c.enrolled, 0)} delta="18%" />
        <StatCard icon={<CheckCircle2 />} label="Avg. Completion" value={`${completion}%`} delta="12%" />
        <StatCard icon={<Star className="fill-[#f59e0b] text-[#f59e0b]" />} label="Average Rating" value={rating.toFixed(1)} note={`${reviewCount} reviews`} />
        <StatCard icon={<ClipboardList />} label="Avg. Assignment Grade" value={`${avgGrade}%`} note={`${submissionsGraded} graded submissions`} />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card title="Enrollments vs. Completions" icon={<BarChart3 />} action={<Select value={range} onChange={setRange} options={["Last 6 Months", "Last 3 Months"]} label="Range" className="w-[140px]" />}>
          <BarChart data={trend} legend={["New Enrollments", "Course Completions"]} max={1000} step={200} />
        </Card>
        <Card title="Completion Rate by Course" icon={<TrendingUp />}>
          <ul className="space-y-2">
            {list.slice(0, 8).map((c) => (
              <li key={c.id}>
                <Link href={`/studio/courses/${c.id}?tab=analytics`} className="flex items-center gap-2 text-[12.5px] text-[#0d1b52] hover:text-[#1a5cff]">
                  <span className="w-48 truncate">{c.title}</span>
                  <ProgressBar value={c.completionRate} className="h-2.5 flex-1" />
                  <span className="w-10 text-right">{c.completionRate}%</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <Card title="Course Performance" icon={<BookOpen />} action={<Select value={sort} onChange={setSort} options={[{ value: "enrolled", label: "Sort: Enrollments" }, { value: "completion", label: "Sort: Completion" }, { value: "rating", label: "Sort: Rating" }]} label="Sort" className="w-[190px]" />}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[13px]">
            <thead>
              <tr className={cn("border-b border-[#e3e9f5] bg-[#f7f9fd] font-semibold", NAVY)}>
                <th className="px-3 py-2">Course</th>
                <th className="px-2 py-2">Status</th>
                <th className="px-2 py-2">Enrolled</th>
                <th className="px-2 py-2">Completion</th>
                <th className="px-2 py-2">Rating</th>
                <th className="px-2 py-2">Reviews</th>
                <th className="px-2 py-2 text-center">Details</th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.id} className="border-b border-[#eef2f8] text-[#0d1b52]">
                  <td className="px-3 py-2">
                    <span className="flex items-center gap-2">
                      <StudioCover art={c.cover} title={c.title} thumbnailFileId={c.thumbnailFileId} className="h-8 w-12 flex-none rounded" />
                      {c.title}
                    </span>
                  </td>
                  <td className="px-2 py-2">
                    <Badge>{c.status}</Badge>
                  </td>
                  <td className="px-2 py-2">{c.enrolled}</td>
                  <td className="px-2 py-2">
                    <span className="flex items-center gap-2">
                      <ProgressBar value={c.completionRate} className="h-2 w-20" /> {c.completionRate}%
                    </span>
                  </td>
                  <td className="px-2 py-2">{c.rating ? `${c.rating} ★` : "—"}</td>
                  <td className="px-2 py-2">{c.reviews}</td>
                  <td className="px-2 py-2 text-center">
                    <Link href={`/studio/courses/${c.id}?tab=analytics`} className="text-sm font-medium text-[#1a5cff] hover:underline">
                      Analytics
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={cn("mt-2 text-xs", MUTED)}>Based on {reviews.length} recent written reviews and live enrollment data.</p>
      </Card>
    </Studio>
  );
}

/* ------------------------------------------------------------------ messages */

type Box = "inbox" | "unread" | "starred" | "archived";

export function TrainerMessages({ conversations, learners }: { conversations: StudioConversation[]; learners: Pick<StudioLearner, "name" | "email" | "courseId">[] }) {
  const params = useSearchParams();
  const { run, upload, busy, toast, router } = useStudio();
  const [box, setBox] = useState<Box>("inbox");
  const [q, setQ] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [compose, setCompose] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const to = params.get("to");
    if (!to) return;
    const existing = conversations.find((c) => c.email === to.toLowerCase());
    if (existing) setActiveId(existing.id);
    else setCompose(to);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const list = conversations
    .filter((c) => (box === "archived" ? c.archived : !c.archived) && (box !== "unread" || c.unread > 0) && (box !== "starred" || c.starred))
    .filter((c) => !q.trim() || `${c.learnerName} ${c.courseTitle} ${c.messages.map((m) => m.body).join(" ")}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => (b.messages.at(-1)?.at ?? "").localeCompare(a.messages.at(-1)?.at ?? ""));
  const active = conversations.find((c) => c.id === activeId) ?? (compose ? null : list[0]);

  useEffect(() => {
    if (active && active.unread > 0) void run("conversation.update", { conversationId: active.id, read: true }, { quiet: true });
    endRef.current?.scrollIntoView({ block: "end" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.id]);

  async function send(attachment?: { name: string; size: number; fileId: string }) {
    if (!active && !compose) return;
    const res = await run<{ id: string }>("conversation.send", { conversationId: active?.id, email: compose ?? undefined, body: text, attachment }, { success: compose ? "Message sent." : undefined });
    if (res) {
      setText("");
      if (compose) {
        setCompose(null);
        setActiveId(res.id);
        router.replace("/studio/messages");
      }
    }
  }

  const composeLearner = compose ? learners.find((l) => l.email === compose.toLowerCase()) : null;

  return (
    <Studio>
      <StudioHero title="Messages" subtitle="Stay connected with your learners — answer questions, give feedback and share resources." tagline={["Teach", "Inspire", "Empower", "a Brighter Tomorrow"]} />
      <div className="grid min-h-[560px] grid-cols-1 gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
        <section className={cn(SCARD, "flex flex-col p-3")}>
          <div className="flex gap-2">
            <SearchBox value={q} onChange={setQ} placeholder="Search messages..." className="flex-1" />
            <button type="button" onClick={() => setCompose("")} aria-label="New message" className={cn(BTN, "h-10 w-10 px-0")}>
              <PenSquare className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3">
            <UnderlineTabs
              value={box}
              onChange={setBox}
              tabs={[
                { id: "inbox", label: "Inbox" },
                { id: "unread", label: `Unread (${conversations.filter((c) => c.unread && !c.archived).length})` },
                { id: "starred", label: "Starred" },
                { id: "archived", label: "Archived" },
              ]}
            />
          </div>
          <ul className="mt-2 flex-1 space-y-1 overflow-y-auto">
            {list.map((c) => {
              const last = c.messages.at(-1);
              return (
                <li key={c.id}>
                  <button type="button" onClick={() => { setCompose(null); setActiveId(c.id); }} className={cn("flex w-full items-start gap-2.5 rounded-lg p-2 text-left", active?.id === c.id ? "bg-[#e8f0ff]" : "hover:bg-[#f7f9fd]")}>
                    <Initials name={c.learnerName} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className={cn("truncate text-[13px]", c.unread ? "font-bold text-[#0b1433]" : "font-semibold text-[#0d1b52]")}>{c.learnerName}</span>
                        <span className="flex-none text-[11px] text-[#4b5a7a]">{last ? ago(last.at) : ""}</span>
                      </span>
                      <span className={cn("block truncate text-xs", MUTED)}>{c.courseTitle}</span>
                      <span className={cn("block truncate text-xs", c.unread ? "font-medium text-[#0d1b52]" : MUTED)}>
                        {last?.from === "me" ? "You: " : ""}
                        {last?.body || (last?.attachment ? `📎 ${last.attachment.name}` : "")}
                      </span>
                    </span>
                    {c.unread > 0 && <span className="mt-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#1a5cff] px-1 text-[10px] font-bold text-white">{c.unread}</span>}
                    {c.starred && <Star className="mt-1 h-3.5 w-3.5 flex-none fill-[#f59e0b] text-[#f59e0b]" />}
                  </button>
                </li>
              );
            })}
            {list.length === 0 && (
              <li className={cn("flex flex-col items-center py-10 text-sm", MUTED)}>
                <Inbox className="mb-2 h-8 w-8" /> No conversations here.
              </li>
            )}
          </ul>
        </section>

        <section className={cn(SCARD, "flex min-h-[560px] flex-col")}>
          {compose !== null ? (
            <div className="flex flex-1 flex-col p-4">
              <h2 className={cn("text-lg font-bold", NAVY)}>New Message</h2>
              <Field label="To" className="mt-3">
                <select value={compose} onChange={(e) => setCompose(e.target.value)} className={INPUT}>
                  <option value="">Choose a learner…</option>
                  {learners.slice(0, 300).map((l) => (
                    <option key={l.email} value={l.email}>
                      {l.name} ({l.email})
                    </option>
                  ))}
                  {composeLearner === undefined && compose && <option value={compose}>{compose}</option>}
                </select>
              </Field>
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} maxLength={2000} placeholder="Write your message…" aria-label="Message" className={cn(INPUT, "mt-3 flex-1")} />
              <div className="mt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setCompose(null)} className={cn(BTN_LIGHT, "h-10")}>
                  Cancel
                </button>
                <button type="button" disabled={!compose || !text.trim() || busy !== null} onClick={() => send()} className={cn(BTN, "h-10")}>
                  <Send className="h-4 w-4" /> Send
                </button>
              </div>
            </div>
          ) : active ? (
            <>
              <div className="flex items-center gap-3 border-b border-[#eef2f8] p-3">
                <Initials name={active.learnerName} className="h-11 w-11" />
                <span className="min-w-0 flex-1">
                  <span className={cn("block font-bold", NAVY)}>{active.learnerName}</span>
                  <span className={cn("block truncate text-xs", MUTED)}>
                    {active.email} • {active.courseTitle}
                  </span>
                </span>
                <button type="button" aria-label={active.starred ? "Unstar" : "Star"} onClick={() => run("conversation.update", { conversationId: active.id, starred: !active.starred }, { success: active.starred ? "Removed star." : "Conversation starred." })} className="p-2 text-[#f59e0b]">
                  <Star className={cn("h-5 w-5", active.starred && "fill-[#f59e0b]")} />
                </button>
                <ActionMenu
                  items={[
                    { label: "Mark as unread", onClick: () => run("conversation.update", { conversationId: active.id, read: false }, { success: "Marked as unread." }) },
                    { label: active.archived ? "Move to Inbox" : "Archive", icon: <Archive className="h-4 w-4" />, onClick: () => run("conversation.update", { conversationId: active.id, archived: !active.archived }, { success: active.archived ? "Moved to inbox." : "Conversation archived." }) },
                    { label: "Delete conversation", icon: <Trash2 className="h-4 w-4" />, danger: true, onClick: () => run("conversation.update", { conversationId: active.id, delete: true }, { success: "Conversation deleted." }).then(() => setActiveId(null)) },
                  ]}
                />
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {active.messages.map((m) => (
                  <div key={m.id} className={cn("flex", m.from === "me" ? "justify-end" : "justify-start")}>
                    <div className={cn("max-w-[75%] rounded-2xl px-4 py-2.5 text-sm", m.from === "me" ? "rounded-br-sm bg-[#1a5cff] text-white" : "rounded-bl-sm bg-[#f1f5fb] text-[#0d1b52]")}>
                      {m.body && <p className="whitespace-pre-wrap">{m.body}</p>}
                      {m.attachment && (
                        <a href={m.attachment.fileId ? studioFileHref(m.attachment.fileId) : "#"} download className={cn("mt-1 flex items-center gap-2 rounded-md px-2 py-1.5 text-xs", m.from === "me" ? "bg-white/15" : "bg-white")}>
                          <Paperclip className="h-3.5 w-3.5" /> {m.attachment.name} ({bytes(m.attachment.size)})
                        </a>
                      )}
                      <p className={cn("mt-1 text-[10px]", m.from === "me" ? "text-white/70" : MUTED)}>{fmtDateTime(m.at)}</p>
                    </div>
                  </div>
                ))}
                <div ref={endRef} />
              </div>
              <form
                className="flex items-end gap-2 border-t border-[#eef2f8] p-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (text.trim()) void send();
                }}
              >
                <button
                  type="button"
                  aria-label="Attach a file"
                  disabled={busy !== null}
                  onClick={async () => {
                    const file = await pickFile("*/*");
                    if (!file) return;
                    if (file.size > 25 * 1024 * 1024) return toast("Attachments must be 25 MB or smaller.", "error");
                    const saved = await upload(file);
                    if (saved) await send({ name: saved.name, size: saved.size, fileId: saved.id });
                  }}
                  className="flex h-10 w-10 items-center justify-center rounded-md text-[#1a5cff] hover:bg-[#eef3fd]"
                >
                  {busy === "upload" ? <Loader2 className="h-5 w-5 animate-spin" /> : <Paperclip className="h-5 w-5" />}
                </button>
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      if (text.trim()) void send();
                    }
                  }}
                  rows={1}
                  maxLength={2000}
                  placeholder={`Reply to ${active.learnerName.split(" ")[0]}…`}
                  aria-label="Reply"
                  className={inputCls("max-h-32 min-h-10 flex-1 resize-y")}
                />
                <button type="submit" disabled={!text.trim() || busy !== null} className={cn(BTN, "h-10")}>
                  <Send className="h-4 w-4" /> Send
                </button>
              </form>
            </>
          ) : (
            <div className={cn("flex flex-1 flex-col items-center justify-center text-sm", MUTED)}>
              <MessageSquare className="mb-2 h-10 w-10" /> Select a conversation or start a new one.
            </div>
          )}
        </section>
      </div>
    </Studio>
  );
}

/* ------------------------------------------------------------------ notifications */

const notifIcon: Record<StudioNotification["kind"], JSX.Element> = {
  submission: <FileText className="h-5 w-5 text-[#ea580c]" />,
  review: <Star className="h-5 w-5 text-[#f59e0b]" />,
  session: <Video className="h-5 w-5 text-[#1a5cff]" />,
  enrollment: <UserPlus className="h-5 w-5 text-[#16a34a]" />,
  message: <MessageSquare className="h-5 w-5 text-[#7c3aed]" />,
  system: <Bell className="h-5 w-5 text-[#4b5a7a]" />,
};

export function TrainerNotifications({ notifications }: { notifications: StudioNotification[] }) {
  const { run, router } = useStudio();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const list = [...notifications].sort((a, b) => b.at.localeCompare(a.at)).filter((n) => filter === "all" || !n.read);
  const unread = notifications.filter((n) => !n.read).length;
  return (
    <Studio>
      <StudioHero title="Notifications" subtitle="Submissions, reviews, sessions and messages that need your attention." tagline={["Teach", "Inspire", "Empower", "a Brighter Tomorrow"]} />
      <section className={cn(SCARD, "p-4")}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <UnderlineTabs
            value={filter}
            onChange={setFilter}
            tabs={[
              { id: "all", label: `All (${notifications.length})` },
              { id: "unread", label: `Unread (${unread})` },
            ]}
          />
          <button type="button" disabled={!unread} onClick={() => run("notification.read", { all: true }, { success: "All notifications marked as read." })} className={cn(BTN_LIGHT, "mb-1 h-9 text-sm")}>
            <CheckCheck className="h-4 w-4" /> Mark all as read
          </button>
        </div>
        <ul className="mt-3 divide-y divide-[#eef2f8]">
          {list.map((n) => (
            <li key={n.id} className={cn("flex items-start gap-3 px-2 py-3", !n.read && "bg-[#f5f8ff]")}>
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-white shadow-sm">{notifIcon[n.kind]}</span>
              <button
                type="button"
                onClick={async () => {
                  if (!n.read) await run("notification.read", { notificationId: n.id }, { quiet: true, refresh: false });
                  router.push(n.href);
                }}
                className="min-w-0 flex-1 text-left"
              >
                <span className={cn("block text-sm", n.read ? "font-medium text-[#0d1b52]" : "font-bold text-[#0b1433]")}>{n.title}</span>
                <span className={cn("block text-[13px]", MUTED)}>{n.body}</span>
                <span className="mt-0.5 block text-xs text-[#4b5a7a]">{ago(n.at)}</span>
              </button>
              {!n.read && <span className="mt-2 h-2.5 w-2.5 flex-none rounded-full bg-[#1a5cff]" aria-label="Unread" />}
              <ActionMenu
                items={[
                  n.read ? { label: "Mark as unread", onClick: () => run("notification.read", { notificationId: n.id, unread: true }, { success: "Marked as unread." }) } : { label: "Mark as read", onClick: () => run("notification.read", { notificationId: n.id }, { success: "Marked as read." }) },
                  { label: "Delete", danger: true, onClick: () => run("notification.read", { notificationId: n.id, delete: true }, { success: "Notification deleted." }) },
                ]}
              />
            </li>
          ))}
        </ul>
        {list.length === 0 && <p className={cn("py-10 text-center text-sm", MUTED)}>You&apos;re all caught up.</p>}
      </section>
    </Studio>
  );
}

/* ------------------------------------------------------------------ search */

export type SearchHit = { kind: "Course" | "Lesson" | "Learner" | "Question" | "Assignment" | "Exam" | "Session"; title: string; sub: string; href: string };

export function StudioSearch({ q, hits }: { q: string; hits: SearchHit[] }) {
  const [kind, setKind] = useState("All");
  const kinds = ["All", ...Array.from(new Set(hits.map((h) => h.kind)))];
  const shown = hits.filter((h) => kind === "All" || h.kind === kind);
  return (
    <Studio>
      <StudioHero title="Search" subtitle={q ? `Results for “${q}” across your courses, lessons, learners and assessments.` : "Search courses, learners, content, or anything."} tagline={["Teach", "Inspire", "Empower", "a Brighter Tomorrow"]} />
      <section className={cn(SCARD, "p-4")}>
        <form action="/studio/search" className="flex gap-2">
          <label className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1f3a9f]" />
            <input name="q" defaultValue={q} placeholder="Search courses, learners, content, or anything..." aria-label="Search" className={inputCls("h-11 pl-9")} />
          </label>
          <button type="submit" className={cn(BTN, "h-11")}>
            Search
          </button>
        </form>
        {q && (
          <div className="mt-3 flex flex-wrap gap-2">
            {kinds.map((k) => (
              <button key={k} type="button" onClick={() => setKind(k)} className={cn("rounded-full px-3 py-1 text-xs font-medium", kind === k ? "bg-[#1a5cff] text-white" : "bg-[#eef3fd] text-[#1a3fb8]")}>
                {k} {k === "All" ? `(${hits.length})` : `(${hits.filter((h) => h.kind === k).length})`}
              </button>
            ))}
          </div>
        )}
        <ul className="mt-3 divide-y divide-[#eef2f8]">
          {shown.slice(0, 100).map((h, i) => (
            <li key={`${h.href}-${i}`}>
              <Link href={h.href} className="flex items-center gap-3 px-2 py-2.5 hover:bg-[#f7f9fd]">
                <Badge tone="bg-[#eef3fd] text-[#1a3fb8]" className="w-24">
                  {h.kind}
                </Badge>
                <span className="min-w-0 flex-1">
                  <span className={cn("block truncate text-sm font-medium", NAVY)}>{h.title}</span>
                  <span className={cn("block truncate text-xs", MUTED)}>{h.sub}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {q && hits.length === 0 && <p className={cn("py-10 text-center text-sm", MUTED)}>Nothing matches “{q}”. Try a different word.</p>}
      </section>
    </Studio>
  );
}
