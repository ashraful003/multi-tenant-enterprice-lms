"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  MessageSquareMore,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Download,
  Flame,
  Info,
  MessageCircle,
  MonitorPlay,
  Plus,
  Radio,
  Share2,
  Smartphone,
  Star,
  TrendingUp,
  Users,
  Video,
  HelpCircle,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { fmtDate, isoDay, longDay, monthDay } from "@/lib/studio/format";
import type { LiveSession, StudioCourse } from "@/lib/studio/types";
import { VideoPlayer } from "@/components/learner/player";
import { shareLink } from "@/components/learner/kit";
import { ForestPoster } from "../art";
import { ActionMenu, BTN, BTN_LIGHT, BTN_WHITE, Badge, Card, ConfirmModal, Donut, Field, INPUT, Initials, MUTED, Modal, NAVY, SCARD, StatCard, Studio, StudioHero, Tabs, ViewAll, useStudio } from "../kit";

const to24 = (t: string) => {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(t.trim());
  if (!m) return "10:00";
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === "PM") h += 12;
  return `${String(h).padStart(2, "0")}:${m[2]}`;
};

export function SessionForm({ courses, session, defaultCourse, onClose }: { courses: Pick<StudioCourse, "id" | "title">[]; session?: LiveSession; defaultCourse?: string; onClose: () => void }) {
  const { run, busy, router } = useStudio();
  const [f, setF] = useState({
    courseId: session?.courseId ?? defaultCourse ?? courses[0]?.id ?? "",
    title: session?.title ?? "",
    description: session?.description ?? "",
    date: session ? isoDay(session.date) : isoDay(new Date(Date.now() + 7 * 86_400_000).toISOString()),
    start: session ? to24(session.start) : "10:00",
    end: session ? to24(session.end) : "11:00",
    kind: session?.kind ?? ("Live Online" as LiveSession["kind"]),
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  return (
    <Modal title={session ? "Edit Live Session" : "Schedule Live Session"} onClose={onClose} wide>
      <form
        className="grid grid-cols-1 gap-3 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const res = await run<{ id: string }>("session.save", { ...f, id: session?.id }, { success: session ? "Session updated." : "Live session scheduled. Registered learners will be notified." });
          if (res) {
            onClose();
            router.refresh();
          }
        }}
      >
        <Field label="Session title" required className="sm:col-span-2">
          <input value={f.title} onChange={(e) => set("title", e.target.value)} maxLength={120} required className={INPUT} placeholder="e.g. Q&A: CSS Grid in Practice" />
        </Field>
        <Field label="Course" required>
          <select value={f.courseId} onChange={(e) => set("courseId", e.target.value)} className={INPUT}>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Session type">
          <select value={f.kind} onChange={(e) => set("kind", e.target.value as LiveSession["kind"])} className={INPUT}>
            <option>Live Online</option>
            <option>Webinar</option>
          </select>
        </Field>
        <Field label="Date" required>
          <input type="date" value={f.date} onChange={(e) => set("date", e.target.value)} required className={INPUT} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Start" required>
            <input type="time" value={f.start} onChange={(e) => set("start", e.target.value)} required className={INPUT} />
          </Field>
          <Field label="End" required>
            <input type="time" value={f.end} onChange={(e) => set("end", e.target.value)} required className={INPUT} />
          </Field>
        </div>
        <Field label="Description" className="sm:col-span-2" hint={`${f.description.length}/500`}>
          <textarea value={f.description} onChange={(e) => set("description", e.target.value)} maxLength={500} rows={3} className={INPUT} placeholder="What will you cover in this session?" />
        </Field>
        <div className="flex justify-end gap-3 sm:col-span-2">
          <button type="button" onClick={onClose} className={cn(BTN_LIGHT, "h-10")}>
            Cancel
          </button>
          <button type="submit" disabled={busy !== null} className={cn(BTN, "h-10")}>
            {session ? "Save Session" : "Schedule Session"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ list */

export function LiveSessions({ sessions, courses }: { sessions: LiveSession[]; courses: Pick<StudioCourse, "id" | "title">[] }) {
  const params = useSearchParams();
  const { run, router, toast } = useStudio();
  const [tab, setTab] = useState<"Upcoming" | "Completed" | "Cancelled">("Upcoming");
  const [form, setForm] = useState<null | { session?: LiveSession }>(null);
  const [live, setLive] = useState<LiveSession | null>(null);
  const [confirm, setConfirm] = useState<LiveSession | null>(null);
  const highlight = params.get("session");

  useEffect(() => {
    if (params.get("new") === "1") setForm({});
  }, [params]);

  const rows = sessions.filter((s) => s.status === tab).sort((a, b) => (tab === "Upcoming" ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)));
  const courseTitle = (id: string) => courses.find((c) => c.id === id)?.title ?? "—";
  const completed = sessions.filter((s) => s.status === "Completed");
  const avgAttendance = completed.length ? Math.round(completed.reduce((s, x) => s + (x.registered ? x.attended / x.registered : 0), 0) / completed.length * 100) : 0;

  return (
    <Studio>
      <StudioHero title="Live Sessions" subtitle="Schedule, host, and review live classes and webinars for your learners." tagline={["Teach", "Inspire", "Empower", "a Brighter Tomorrow"]} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={<CalendarDays />} label="Upcoming Sessions" value={sessions.filter((s) => s.status === "Upcoming").length} onClick={() => setTab("Upcoming")} active={tab === "Upcoming"} />
        <StatCard icon={<CheckCircle2 />} label="Completed Sessions" value={completed.length} onClick={() => setTab("Completed")} active={tab === "Completed"} />
        <StatCard icon={<Users />} label="Total Registrations" value={sessions.reduce((s, x) => s + x.registered, 0)} />
        <StatCard icon={<TrendingUp />} label="Avg. Attendance Rate" value={`${avgAttendance}%`} />
      </div>

      <Card
        title="Sessions"
        icon={<Video />}
        action={
          <button type="button" onClick={() => setForm({})} className={cn(BTN, "h-9 text-sm")}>
            <Plus className="h-4 w-4" /> Schedule Session
          </button>
        }
      >
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={(["Upcoming", "Completed", "Cancelled"] as const).map((t) => ({ id: t, label: `${t} (${sessions.filter((s) => s.status === t).length})` }))}
          className="mb-3"
        />
        <ul className="space-y-2">
          {rows.map((s) => {
            const d = monthDay(s.date);
            return (
              <li key={s.id} className={cn("flex flex-wrap items-center gap-3 rounded-lg border p-3", highlight === s.id ? "border-[#1a5cff] bg-[#f3f7ff]" : "border-[#e3e9f5]")}>
                <span className="flex h-12 w-12 flex-none flex-col items-center justify-center rounded-md border border-[#dbe5f7] bg-[#f3f7ff] leading-none">
                  <span className="text-[11px] font-semibold text-[#1a3fb8]">{d.month}</span>
                  <span className="text-xl font-extrabold text-[#0b1f8f]">{d.day}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn("block font-semibold", NAVY)}>{s.title}</span>
                  <span className={cn("block text-xs", MUTED)}>
                    {longDay(s.date)} • {s.start} – {s.end} • {courseTitle(s.courseId)}
                  </span>
                </span>
                <Badge>{s.kind}</Badge>
                <span className="flex items-center gap-1 text-xs text-[#4b5a7a]">
                  <Users className="h-3.5 w-3.5 text-[#1a5cff]" /> {s.status === "Completed" ? `${s.attended}/${s.registered} attended` : `${s.registered} registered`}
                </span>
                {s.status === "Upcoming" && (
                  <>
                    <button type="button" onClick={() => setLive(s)} className={cn(BTN, "h-9 text-sm")}>
                      <Radio className="h-4 w-4" /> Start Session
                    </button>
                    <ActionMenu
                      items={[
                        { label: "Edit Session", onClick: () => setForm({ session: s }) },
                        { label: "Copy Join Link", onClick: () => shareLink(`/studio/live-sessions?session=${s.id}`, s.title, toast) },
                        { label: "Cancel Session", danger: true, onClick: () => setConfirm(s) },
                      ]}
                    />
                  </>
                )}
                {s.status === "Completed" && (
                  <Link href={`/studio/live-sessions/${s.id}`} className={cn(BTN_LIGHT, "h-9 text-sm")}>
                    <BarChart3 className="h-4 w-4" /> View Analytics
                  </Link>
                )}
                {s.status === "Cancelled" && (
                  <button type="button" onClick={() => run("session.status", { sessionId: s.id, status: "Upcoming" }, { success: "Session restored." })} className={cn(BTN_WHITE, "h-9 text-sm")}>
                    Restore
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {rows.length === 0 && <p className={cn("py-8 text-center text-sm", MUTED)}>No {tab.toLowerCase()} sessions.</p>}
      </Card>

      {form && <SessionForm courses={courses} session={form.session} defaultCourse={params.get("course") ?? undefined} onClose={() => setForm(null)} />}
      {confirm && <ConfirmModal title="Cancel session?" body={`"${confirm.title}" will be cancelled and registered learners notified.`} confirm="Cancel Session" danger onConfirm={() => run("session.status", { sessionId: confirm.id, status: "Cancelled" }, { success: "Session cancelled." })} onClose={() => setConfirm(null)} />}
      {live && (
        <Modal title={`Live now: ${live.title}`} onClose={() => setLive(null)} wide>
          <div className="overflow-hidden rounded-lg">
            <ForestPoster title={live.title} subtitle="You're live on Proshikhon Live" />
          </div>
          <p className={cn("mt-3 text-sm", MUTED)}>
            {live.registered} learners registered. Share your screen, answer questions in chat, and end the session when you&apos;re done — attendance and engagement are recorded automatically.
          </p>
          <div className="mt-4 flex justify-end gap-3">
            <button type="button" onClick={() => setLive(null)} className={cn(BTN_LIGHT, "h-10")}>
              Minimize
            </button>
            <button
              type="button"
              onClick={async () => {
                const res = await run("session.status", { sessionId: live.id, status: "Completed" }, { success: "Session ended. Analytics are ready.", refresh: false });
                if (res) {
                  setLive(null);
                  router.push(`/studio/live-sessions/${live.id}`);
                }
              }}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-rose-600 px-4 font-medium text-white hover:bg-rose-700"
            >
              <XCircle className="h-4 w-4" /> End Session
            </button>
          </div>
        </Modal>
      )}
    </Studio>
  );
}

/* ------------------------------------------------------------------ analytics */

function EngagementChart({ timeline }: { timeline: LiveSession["timeline"] }) {
  const W = 720;
  const H = 200;
  const left = 34;
  const right = 30;
  const plotH = H - 30;
  const max = 160;
  const n = Math.max(1, timeline.length - 1);
  const x = (i: number) => left + (i / n) * (W - left - right);
  const y = (v: number) => 8 + plotH - (v / max) * plotH;
  const pts = timeline.map((t, i) => [x(i), y(t.attendees)] as const);
  // Catmull-Rom -> cubic Bézier for a smooth attendee curve
  const curve = pts
    .map(([px, py], i) => {
      if (i === 0) return `M${px},${py}`;
      const [x0, y0] = pts[Math.max(0, i - 2)];
      const [x1, y1] = pts[i - 1];
      const [x3, y3] = pts[Math.min(pts.length - 1, i + 1)];
      return `C${x1 + (px - x0) / 6},${y1 + (py - y0) / 6} ${px - (x3 - x1) / 6},${py - (y3 - y1) / 6} ${px},${py}`;
    })
    .join(" ");
  const labels = timeline.filter((_, i) => i % 5 === 0);
  if (!timeline.length) return <p className={cn("py-10 text-center text-sm", MUTED)}>Engagement data appears after the session ends.</p>;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Live attendees and chat messages over time">
      {[0, 40, 80, 120, 160].map((t) => (
        <g key={t}>
          <line x1={left} x2={W} y1={y(t)} y2={y(t)} stroke="#e8edf6" />
          <text x={left - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#0d1b52">
            {t}
          </text>
        </g>
      ))}
      {timeline.map((t, i) => (
        <rect key={i} x={x(i) - 4} y={y(t.chat * 2)} width="8" height={y(0) - y(t.chat * 2)} fill="#9dbcf5" opacity="0.7">
          <title>{`${t.t}: ${t.chat} chat messages`}</title>
        </rect>
      ))}
      <defs>
        <linearGradient id="eng-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a5cff" stopOpacity="0.22" />
          <stop offset="1" stopColor="#1a5cff" stopOpacity="0.04" />
        </linearGradient>
      </defs>
      <path d={`${curve} L${x(timeline.length - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill="url(#eng-fill)" />
      <path d={curve} fill="none" stroke="#1a3fb8" strokeWidth="2.5" strokeLinejoin="round" />
      {timeline.map((t, i) => (
        <circle key={i} cx={x(i)} cy={y(t.attendees)} r="6" fill="transparent">
          <title>{`${t.t}: ${t.attendees} attendees`}</title>
        </circle>
      ))}
      {labels.map((t) => {
        const i = timeline.indexOf(t);
        return (
          <text key={t.t} x={x(i)} y={H - 6} textAnchor="middle" fontSize="11" fill="#0d1b52">
            {t.t} PM
          </text>
        );
      })}
    </svg>
  );
}

export function SessionAnalytics({ session, courses }: { session: LiveSession; courses: Pick<StudioCourse, "id" | "title">[] }) {
  const { toast, router } = useStudio();
  const [modal, setModal] = useState<null | "recording" | "details" | "feedback" | "edit">(null);
  const attendance = session.registered ? Math.round((session.attended / session.registered) * 100) : 0;
  const durationMin = useMemo(() => {
    const [a, b] = [to24(session.start), to24(session.end)].map((t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)));
    return Math.max(1, b - a);
  }, [session.start, session.end]);
  const totalRatings = session.ratingDist.reduce((s, n) => s + n, 0);
  const devices = [
    { label: "Desktop", v: session.devices.desktop, color: "#1a5cff" },
    { label: "Mobile", v: session.devices.mobile, color: "#60a5fa" },
    { label: "Tablet", v: session.devices.tablet, color: "#16a34a" },
    { label: "Others", v: session.devices.others, color: "#f59e0b" },
  ];

  async function shareSummary() {
    const text = `${session.title} — ${session.attended}/${session.registered} attended (${attendance}%), ${session.chatMessages} chat messages, ${session.questions} questions, rated ${session.rating}/5.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: session.title, text, url: window.location.href });
        return;
      }
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${window.location.href}`);
      toast("Session summary copied to clipboard.");
    } catch {
      toast("Couldn't copy the summary.", "error");
    }
  }

  return (
    <Studio>
      <StudioHero title="Session Analytics" screen="Screen 11" subtitle="Track performance, engagement, and insights from your live sessions." tagline={["Teach", "Inspire", "Empower", "a Brighter Tomorrow"]} />

      <section className={cn(SCARD, "flex flex-col gap-4 p-3.5 md:flex-row")}>
        <div className="relative flex h-[110px] w-full flex-none flex-col justify-center overflow-hidden rounded-lg bg-gradient-to-br from-[#0b1d4f] to-[#1a3fb8] px-5 text-white md:w-[230px]">
          <svg viewBox="0 0 230 110" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full opacity-60" aria-hidden="true">
            <path d="M0 80 40 60 80 72 120 48 160 66 200 52 230 60V110H0Z" fill="#1d4fb8" opacity="0.5" />
            {[...Array(16)].map((_, i) => {
              const h = 22 + ((i * 13) % 20);
              return <path key={i} d={`M${i * 15 - 2} ${110 - h} l${h * 0.22} ${h} h-${h * 0.44}Z`} fill={i % 2 ? "#071536" : "#0b1f4f"} />;
            })}
          </svg>
          <span className="absolute left-3 top-3 flex items-center gap-1 rounded bg-[#ef4444] px-1.5 py-0.5 text-[10px] font-bold">
            <Radio className="h-3 w-3" /> LIVE
          </span>
          <span className="relative text-lg font-bold leading-tight">{session.title.replace(/^Live Q&A:\s*/, "")}</span>
          <span className="relative text-sm">Live {session.kind === "Webinar" ? "Webinar" : "Q&A Session"}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="text-[20px] font-extrabold text-[#0b1f8f]">{session.title}</h2>
            <div className="flex gap-2">
              <button type="button" onClick={() => setModal("recording")} className={cn(BTN_WHITE, "h-10 text-sm")}>
                <MonitorPlay className="h-4 w-4" /> View Recording
              </button>
              <button type="button" onClick={() => setModal("details")} className={cn(BTN, "h-10 text-sm")}>
                <Info className="h-4 w-4" /> Session Details
              </button>
              <ActionMenu
                trigger={<span className="flex h-10 w-10 items-center justify-center rounded-md border border-[#d5e1f7] font-bold text-[#1a3fb8]">•••</span>}
                items={[
                  { label: "Download Report (PDF)", href: `/api/trainer/files/export-session-${session.id}`, download: true },
                  { label: "Edit Session Info", onClick: () => setModal("edit") },
                  { label: "All Live Sessions", href: "/studio/live-sessions" },
                  { label: "Schedule Follow-up", href: `/studio/live-sessions?new=1&course=${session.courseId}` },
                ]}
              />
            </div>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-[#0d1b52]">
            <span className="flex items-center gap-1.5">
              <CalendarDays className="h-4 w-4 text-[#1a5cff]" /> {fmtDate(session.date)}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock3 className="h-4 w-4 text-[#1a5cff]" /> {session.start} – {session.end}
            </span>
            <span className="flex items-center gap-1.5">
              <Video className="h-4 w-4 text-[#1a5cff]" /> {session.platform}
            </span>
            <Badge>{session.status}</Badge>
          </div>
          <p className={cn("mt-2 text-[13px]", MUTED)}>{session.description}</p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { icon: <Users className="h-6 w-6 fill-current" />, v: session.registered, l: "Total Registered", sub: "+17 from last session", d: "12%" },
          { icon: <Users className="h-6 w-6 fill-current" />, v: session.attended, l: "Attended Live", sub: `${attendance}% attendance rate`, tone: "bg-[#dcf5e6] text-[#16a34a]" },
          { icon: <Clock3 className="h-6 w-6" strokeWidth={2.6} />, v: `${session.avgWatchMin} min`, l: "Average Watch Time", sub: `${Math.round((session.avgWatchMin / durationMin) * 100)}% of total duration` },
          { icon: <MessageCircle className="h-6 w-6 fill-[#1a5cff] text-[#1a5cff] [&_path]:stroke-[#1a5cff]" />, v: session.chatMessages, l: "Total Chat Messages", sub: "+14 from last session", d: "25%" },
          { icon: <HelpCircle className="h-6 w-6 fill-[#1a5cff] text-white" />, v: session.questions, l: "Questions Asked", sub: "+6 from last session", d: "33%" },
        ].map((s) => (
          <div key={s.l} className={cn(SCARD, "flex items-start gap-3 p-3.5")}>
            <span className={cn("flex h-12 w-12 flex-none items-center justify-center rounded-xl", s.tone ?? "bg-[#eef3fd] text-[#1a5cff]")}>{s.icon}</span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between">
                <span className="text-[24px] font-extrabold text-[#0b1f8f]">{s.v}</span>
                {s.d && <span className="text-xs font-semibold text-[#16a34a]">↑ {s.d}</span>}
              </span>
              <span className={cn("block text-[13px] font-medium", NAVY)}>{s.l}</span>
              <span className={cn("block text-xs", MUTED)}>{s.sub}</span>
            </span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card
          title={
            <span className="flex items-center gap-2">
              Audience Engagement
              <span title="Live attendees over time (line) with chat activity (bars)" className="text-[#4b5a7a]">
                <Info className="h-4 w-4" />
              </span>
            </span>
          }
          icon={<TrendingUp strokeWidth={2.8} />}
          action={
            <span className="flex items-center gap-4 text-[13px] text-[#0d1b52]">
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-[#1a3fb8]" /> Live Attendees
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-[#9dbcf5]" /> Chat Messages
              </span>
            </span>
          }
        >
          <EngagementChart timeline={session.timeline} />
        </Card>
        <Card title="Device Breakdown" icon={<Smartphone className="fill-[#1a5cff] text-[#1a5cff] [&_path]:stroke-white" />}>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <Donut size={170} stroke={34} segments={devices.map((d) => ({ value: d.v, color: d.color }))}>
              <span className="text-2xl font-extrabold text-[#0b1f8f]">{session.attended}</span>
              <span className="text-sm text-[#0d1b52]">Attendees</span>
            </Donut>
            <ul className="space-y-3 text-sm">
              {devices.map((d) => (
                <li key={d.label} className="flex w-40 items-center gap-2 text-[#0d1b52]">
                  <span className="h-3.5 w-3.5 rounded-full" style={{ background: d.color }} />
                  <span className="flex-1">{d.label}</span>
                  <span className="font-medium">{d.v}%</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Top Engagement Moments" icon={<Flame className="fill-[#1a5cff] text-[#1a5cff]" />}>
          <ol className="divide-y divide-[#eef2f8] rounded-lg border border-[#eef2f8]">
            {session.moments.map((m, i) => (
              <li key={m.title} className="flex items-center gap-3 p-3">
                <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-[#eef1f7] font-bold text-[#0d1b52]">{i + 1}</span>
                <span className="flex-1">
                  <span className={cn("block text-[13px] font-semibold", NAVY)}>{m.title}</span>
                  <span className={cn("block text-xs", MUTED)}>{m.time}</span>
                </span>
                <span className="text-right">
                  <span className={cn("block font-bold", NAVY)}>{m.messages}</span>
                  <span className={cn("block text-xs", MUTED)}>chat messages</span>
                </span>
              </li>
            ))}
          </ol>
          {session.moments.length === 0 && <p className={cn("py-4 text-center text-sm", MUTED)}>No moments recorded.</p>}
        </Card>
        <Card title="Learner Feedback" icon={<Star className="fill-[#1a5cff] text-[#1a5cff]" />}>
          <div className="flex gap-6">
            <span>
              <span className="text-[26px] font-extrabold text-[#0b1f8f]">{session.rating}</span>
              <span className={MUTED}>/5</span>
              <span className={cn("block text-xs", MUTED)}>Average Rating</span>
            </span>
            <span className="border-l border-[#e3e9f5] pl-6">
              <span className="text-[26px] font-extrabold text-[#0b1f8f]">{session.responses}</span>
              <span className={cn("block text-xs", MUTED)}>Total Responses</span>
            </span>
          </div>
          <ul className="mt-3 space-y-1.5">
            {[5, 4, 3, 2, 1].map((star) => {
              const n = session.ratingDist[star - 1] ?? 0;
              const pct = totalRatings ? Math.round((n / totalRatings) * 100) : 0;
              return (
                <li key={star} className="flex items-center gap-2 text-xs text-[#0d1b52]">
                  <span className="flex w-7 items-center gap-0.5">
                    {star} <Star className="h-3 w-3 fill-[#f59e0b] text-[#f59e0b]" />
                  </span>
                  <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#e8edf6]">
                    <span className="block h-full rounded-full" style={{ width: `${pct}%`, background: star >= 4 ? "#16a34a" : star === 3 ? "#f59e0b" : "#ef4444" }} />
                  </span>
                  <span className="w-16 text-right">
                    {n} ({pct}%)
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
        <Card title="Recent Feedback" icon={<MessageSquareMore className="fill-[#1a5cff] text-white" />} action={<ViewAll onClick={() => setModal("feedback")} />}>
          <ul className="divide-y divide-[#eef2f8]">
            {session.feedback.slice(0, 3).map((f) => (
              <li key={f.name} className="flex gap-3 py-2">
                <Initials name={f.name} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className={cn("text-[13px] font-semibold", NAVY)}>
                      {f.name} <span className="ml-1 text-[#f59e0b]">{f.rating} ★</span>
                    </span>
                    <span className={cn("text-[11px]", MUTED)}>{f.ago}</span>
                  </span>
                  <span className="block text-[13px] text-[#26407f]">{f.text}</span>
                </span>
              </li>
            ))}
          </ul>
          {session.feedback.length === 0 && <p className={cn("py-4 text-center text-sm", MUTED)}>No feedback yet.</p>}
        </Card>
      </div>

      {session.status === "Completed" && (
        <section className="flex flex-wrap items-center gap-4 rounded-xl border border-[#bfe8cf] bg-gradient-to-r from-[#ecfbf2] to-[#f3f8ff] p-4">
          <CheckCircle2 className="h-10 w-10 flex-none fill-[#16a34a] text-white" />
          <div className="flex-1">
            <p className="font-bold text-[#15803d]">Session Completed Successfully!</p>
            <p className="text-sm text-[#26407f]">Your live session has been recorded and saved to your media library.</p>
          </div>
          <a href={`/api/trainer/files/export-session-${session.id}`} download className={cn(BTN_WHITE, "h-10 border-[#1a5cff]")}>
            <Download className="h-4 w-4" /> Download Report
          </a>
          <button type="button" onClick={shareSummary} className={cn(BTN_WHITE, "h-10 border-[#1a5cff]")}>
            <Share2 className="h-4 w-4" /> Share Summary
          </button>
        </section>
      )}

      {modal === "recording" && (
        <Modal title={`Recording: ${session.title}`} onClose={() => setModal(null)} wide>
          <VideoPlayer art={<ForestPoster title={session.title} subtitle={`${fmtDate(session.date)} • ${session.start} – ${session.end}`} />} durationSec={durationMin * 60} label={`${session.title} recording`} />
          <p className={cn("mt-3 text-sm", MUTED)}>Duration {durationMin} min • Saved to your Media Library.</p>
        </Modal>
      )}
      {modal === "details" && (
        <Modal title="Session Details" onClose={() => setModal(null)}>
          <dl className="space-y-2 text-sm">
            {[
              ["Title", session.title],
              ["Course", courses.find((c) => c.id === session.courseId)?.title ?? "—"],
              ["Type", session.kind],
              ["Date", longDay(session.date)],
              ["Time", `${session.start} – ${session.end} (${durationMin} min)`],
              ["Platform", session.platform],
              ["Status", session.status],
              ["Registered / Attended", `${session.registered} / ${session.attended}`],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-[#eef2f8] pb-1.5">
                <dt className={MUTED}>{k}</dt>
                <dd className={cn("text-right font-medium", NAVY)}>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 flex justify-end">
            <button type="button" onClick={() => setModal("edit")} className={cn(BTN, "h-10")}>
              Edit Details
            </button>
          </div>
        </Modal>
      )}
      {modal === "edit" && <SessionForm courses={courses} session={session} onClose={() => { setModal(null); router.refresh(); }} />}
      {modal === "feedback" && (
        <Modal title="All Feedback" onClose={() => setModal(null)} wide>
          <ul className="divide-y divide-[#eef2f8]">
            {session.feedback.map((f) => (
              <li key={f.name} className="flex gap-3 py-2.5">
                <Initials name={f.name} />
                <span>
                  <span className={cn("text-sm font-semibold", NAVY)}>{f.name}</span> <span className="text-sm text-[#f59e0b]">{"★".repeat(f.rating)}</span> <span className={cn("text-xs", MUTED)}>{f.ago}</span>
                  <span className="block text-sm text-[#26407f]">{f.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </Studio>
  );
}
