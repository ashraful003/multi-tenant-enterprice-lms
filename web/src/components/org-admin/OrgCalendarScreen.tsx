"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Bell,
  Building2,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  LayoutGrid,
  Pencil,
  Plus,
  Printer,
  Send,
  Trash2,
  UserPlus,
  Users,
  Video,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import { Detail, Empty, Footer, ModalShell, PrimaryButton, QuoteHero, Select } from "@/components/org-admin/ui";
import { usePlatformCollection } from "@/lib/usePlatformCollection";
import {
  EVENT_DEPARTMENTS,
  EVENT_FORMATS,
  EVENT_TYPES,
  ROOM_CAPACITY_HOURS,
  ROOMS,
  TODAY_ISO,
  UTILIZATION_ROOMS,
  type CalendarEvent,
  type EventFormat,
  type EventType,
} from "@/lib/data/orgCalendar";
import { cn } from "@/lib/utils";

const FOOTER: [string, string] = ["People develop people. Together.", "Learn · Grow · Perform"];
const ALL_DEPTS = "All Departments";
const ALL_TYPES = "All Event Types";
const ALL_TRAINERS = "All Trainers";
const ALL_FORMATS = "All Formats";
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_OPTIONS = [[2024, 11], [2024, 12], [2025, 1], [2025, 2], [2025, 3]] as const;

const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const pad = (n: number) => String(n).padStart(2, "0");
const isoOf = (y: number, m: number, d: number) => { const t = new Date(y, m - 1, d, 12); return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`; };
const parse = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return { y, m, d }; };
const addDays = (iso: string, n: number) => { const { y, m, d } = parse(iso); return isoOf(y, m, d + n); };
const monthKey = (y: number, m: number) => `${y}-${pad(m)}`;
const pctChange = (now: number, prev: number) => (prev ? Math.round(((now - prev) / prev) * 100) : now ? 100 : 0);
const shortDate = (iso: string) => { const { m, d } = parse(iso); return `${MONTHS[m - 1].slice(0, 3)} ${d}`; };
const time12 = (t: string | null) => { if (!t) return "All Day"; const [h, mi] = t.split(":").map(Number); return `${pad(h % 12 || 12)}:${pad(mi)} ${h < 12 ? "AM" : "PM"}`; };
const endOf = (e: CalendarEvent) => { if (!e.start) return null; const [h, mi] = e.start.split(":").map(Number); const t = h * 60 + mi + e.hours * 60; return `${pad(Math.floor(t / 60))}:${pad(Math.round(t % 60))}`; };
const order = (a: CalendarEvent, b: CalendarEvent) => (a.start === null ? 1 : 0) - (b.start === null ? 1 : 0) || (a.start ?? "").localeCompare(b.start ?? "") || a.title.localeCompare(b.title);
const isDeadline = (e: CalendarEvent) => e.type === "Compliance" && e.start === null;

const TYPE_STYLE: Record<EventType, { chip: string; color: string; label: string }> = {
  Workshop: { chip: "bg-[#fff1df] text-[#b45309]", color: "#f59e0b", label: "Workshops" },
  Webinar: { chip: "bg-[#e7f8ec] text-[#15803d]", color: "#22c55e", label: "Webinars" },
  Compliance: { chip: "bg-[#ffe9ea] text-[#c0263b]", color: "#ef4444", label: "Compliance" },
  Assessment: { chip: "bg-[#e3f8f5] text-[#0f766e]", color: "#14b8a6", label: "Assessments" },
  Leadership: { chip: "bg-[#e6efff] text-[#1d4ed8]", color: "#3b82f6", label: "Leadership" },
  Onboarding: { chip: "bg-[#f3eaff] text-[#7e22ce]", color: "#a855f7", label: "Onboarding" },
  "Town Hall": { chip: "bg-[#ffe4ec] text-[#be123c]", color: "#f43f5e", label: "Town Hall" },
  "Product Training": { chip: "bg-[#e8eaff] text-[#4338ca]", color: "#6366f1", label: "Product Training" },
};

function FormatGlyph({ e }: { e: CalendarEvent }) {
  const c = TYPE_STYLE[e.type].color;
  if (e.format === "Virtual" && !isDeadline(e)) return <svg viewBox="0 0 10 10" className="h-2.5 w-2.5 flex-none"><path d="M2 1.2v7.6L8.6 5Z" fill={c} /></svg>;
  if (e.format === "Hybrid") return <span className="h-2 w-2 flex-none rounded-[2px]" style={{ background: c }} />;
  return <span className="h-2 w-2 flex-none rounded-full" style={{ background: c }} />;
}

type View = "Month" | "Week" | "Agenda";
type Modal =
  | { kind: "event"; id: string }
  | { kind: "form"; id: string | null; date?: string; session?: boolean }
  | { kind: "day"; date: string }
  | { kind: "deadlines" }
  | { kind: "upcoming" }
  | { kind: "rooms" }
  | { kind: "types" }
  | { kind: "remind" }
  | { kind: "export" }
  | { kind: "actions" }
  | null;

export function OrgCalendarScreen() {
  const [events, setEvents, status, reload] = usePlatformCollection<CalendarEvent>("org.calendarEvents");

  const [view, setView] = useState<View>("Month");
  const [ym, setYm] = useState<{ y: number; m: number }>({ y: 2025, m: 1 });
  const [weekStart, setWeekStart] = useState(() => addDays(TODAY_ISO, -new Date(2025, 0, 1).getDay()));
  const [dept, setDept] = useState<string>(ALL_DEPTS);
  const [type, setType] = useState<string>(ALL_TYPES);
  const [trainer, setTrainer] = useState<string>(ALL_TRAINERS);
  const [format, setFormat] = useState<string>(ALL_FORMATS);
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(t);
  }, [toast]);

  const hasFilters = dept !== ALL_DEPTS || type !== ALL_TYPES || trainer !== ALL_TRAINERS || format !== ALL_FORMATS;
  const resetFilters = () => { setDept(ALL_DEPTS); setType(ALL_TYPES); setTrainer(ALL_TRAINERS); setFormat(ALL_FORMATS); };
  const trainers = useMemo(() => [...new Set(events.map((e) => e.trainer).filter((t): t is string => !!t))].sort(), [events]);

  // every widget is built from these events
  const filtered = useMemo(
    () => events.filter((e) => (dept === ALL_DEPTS || e.department === dept || e.department === "All Employees") && (type === ALL_TYPES || e.type === type) && (trainer === ALL_TRAINERS || e.trainer === trainer) && (format === ALL_FORMATS || e.format === format)),
    [events, dept, type, trainer, format],
  );
  const key = monthKey(ym.y, ym.m);
  const prevKey = ym.m === 1 ? monthKey(ym.y - 1, 12) : monthKey(ym.y, ym.m - 1);
  const monthEvents = useMemo(() => filtered.filter((e) => e.date.startsWith(key)), [filtered, key]);
  const prevEvents = useMemo(() => filtered.filter((e) => e.date.startsWith(prevKey)), [filtered, prevKey]);
  const byDate = useMemo(() => {
    const m = new Map<string, CalendarEvent[]>();
    filtered.forEach((e) => m.set(e.date, [...(m.get(e.date) ?? []), e]));
    m.forEach((l) => l.sort(order));
    return m;
  }, [filtered]);

  const kpi = useMemo(() => {
    const virtual = (l: CalendarEvent[]) => l.filter((e) => e.format === "Virtual" && !isDeadline(e)).length;
    const deadlines = (l: CalendarEvent[]) => l.filter(isDeadline).length;
    const trainerCount = (l: CalendarEvent[]) => new Set(l.map((e) => e.trainer).filter(Boolean)).size;
    const rooms = (l: CalendarEvent[]) => new Set(l.map((e) => e.room).filter(Boolean)).size;
    const week = filtered.filter((e) => e.date >= TODAY_ISO && e.date <= addDays(TODAY_ISO, 6)).length;
    const lastWeek = filtered.filter((e) => e.date >= addDays(TODAY_ISO, -7) && e.date < TODAY_ISO).length;
    return {
      total: monthEvents.length, totalTrend: pctChange(monthEvents.length, prevEvents.length),
      week, weekTrend: pctChange(week, lastWeek),
      virtual: virtual(monthEvents), virtualTrend: pctChange(virtual(monthEvents), virtual(prevEvents)),
      deadlines: deadlines(monthEvents), deadlinesTrend: pctChange(deadlines(monthEvents), deadlines(prevEvents)),
      trainers: trainerCount(monthEvents), trainersTrend: pctChange(trainerCount(monthEvents), trainerCount(prevEvents)),
      rooms: rooms(monthEvents), roomsTrend: pctChange(rooms(monthEvents), rooms(prevEvents)),
    };
  }, [filtered, monthEvents, prevEvents]);

  const today = useMemo(() => (byDate.get(TODAY_ISO) ?? []).filter((e) => !isDeadline(e)), [byDate]);
  const deadlines = useMemo(() => filtered.filter((e) => isDeadline(e) && e.date >= TODAY_ISO).sort((a, b) => a.date.localeCompare(b.date)), [filtered]);
  const upcoming = useMemo(() => filtered.filter((e) => e.enrollable && e.date >= TODAY_ISO).sort((a, b) => a.date.localeCompare(b.date) || order(a, b)), [filtered]);
  const distribution = useMemo(() => EVENT_TYPES.map((t) => ({ type: t, value: monthEvents.filter((e) => e.type === t).length })), [monthEvents]);
  const utilization = useMemo(() => {
    const hours = (r: string) => monthEvents.filter((e) => (r === "Virtual" ? e.format === "Virtual" && !isDeadline(e) : e.room === r)).reduce((s, e) => s + e.hours, 0);
    return [...ROOMS, "Virtual"].map((r) => ({ room: r, hours: hours(r), bookings: monthEvents.filter((e) => (r === "Virtual" ? e.format === "Virtual" && !isDeadline(e) : e.room === r)).length, pct: Math.round((hours(r) / ROOM_CAPACITY_HOURS[r]) * 100) }));
  }, [monthEvents]);

  /* ---------------- navigation ---------------- */

  const goMonth = (delta: number) => setYm(({ y, m }) => { const t = new Date(y, m - 1 + delta, 1); return { y: t.getFullYear(), m: t.getMonth() + 1 }; });
  const step = (delta: number) => {
    if (view === "Week") {
      const next = addDays(weekStart, delta * 7);
      setWeekStart(next);
      const { y, m } = parse(addDays(next, 3));
      setYm({ y, m });
    } else goMonth(delta);
  };
  const goToday = () => { const { y, m } = parse(TODAY_ISO); setYm({ y, m }); setWeekStart(addDays(TODAY_ISO, -new Date(y, m - 1, parse(TODAY_ISO).d).getDay())); };
  const pickMonth = (label: string) => { const [mn, y] = label.split(" "); const m = MONTHS.indexOf(mn) + 1; setYm({ y: Number(y), m }); const first = isoOf(Number(y), m, 1); setWeekStart(addDays(first, -new Date(Number(y), m - 1, 1).getDay())); };

  /* ---------------- mutations ---------------- */

  const remind = (ids: string[]) => {
    const targets = events.filter((e) => ids.includes(e.id));
    if (!targets.length) return;
    setEvents((list) => list.map((e) => (ids.includes(e.id) ? { ...e, remindersSent: e.remindersSent + 1 } : e)));
    const people = targets.reduce((s, e) => s + (isDeadline(e) ? 0 : e.enrolled), 0);
    setToast(targets.length === 1 ? `Reminder sent for ${targets[0].title}${people ? ` to ${people} participants` : ` to ${targets[0].audience}`}.` : `Reminders sent for ${targets.length} events (${people} participants).`);
  };
  const remove = (id: string) => {
    const e = events.find((x) => x.id === id);
    setEvents((list) => list.filter((x) => x.id !== id));
    setModal(null);
    setToast(`${e?.title ?? "Event"} deleted.`);
  };
  const duplicate = (e: CalendarEvent) => {
    const copy = { ...e, id: uid("ev"), date: addDays(e.date, 7), enrolled: 0, remindersSent: 0 };
    const clash = conflict(copy);
    if (clash) return setToast(`Can't duplicate: ${clash}`);
    setEvents((list) => [...list, copy]);
    setToast(`${e.title} copied to ${shortDate(copy.date)}.`);
  };
  const extend = (e: CalendarEvent) => {
    setEvents((list) => list.map((x) => (x.id === e.id ? { ...x, date: addDays(x.date, 7) } : x)));
    setToast(`${e.title} moved to ${shortDate(addDays(e.date, 7))}.`);
  };
  /** room / trainer double-booking for a draft event, ignoring the event itself */
  const conflict = (d: CalendarEvent) => {
    if (!d.start) return null;
    const end = endOf(d)!;
    const overlap = events.find((e) => e.id !== d.id && e.date === d.date && e.start && e.start < end && d.start! < endOf(e)! && ((d.room && e.room === d.room) || (d.trainer && e.trainer === d.trainer)));
    if (!overlap) return null;
    return overlap.room && overlap.room === d.room ? `${d.room} is booked for "${overlap.title}" ${time12(overlap.start)}–${time12(endOf(overlap))}.` : `${d.trainer} is already running "${overlap.title}" at ${time12(overlap.start)}.`;
  };
  const exportIcs = () => {
    const stamp = (e: CalendarEvent, t: string | null) => `${e.date.replace(/-/g, "")}${t ? `T${t.replace(":", "")}00` : ""}`;
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Proshikhon//Learning Calendar//EN",
      ...monthEvents.flatMap((e) => ["BEGIN:VEVENT", `UID:${e.id}@proshikhon`, e.start ? `DTSTART:${stamp(e, e.start)}` : `DTSTART;VALUE=DATE:${stamp(e, null)}`, e.start ? `DTEND:${stamp(e, endOf(e))}` : `DTEND;VALUE=DATE:${addDays(e.date, 1).replace(/-/g, "")}`, `SUMMARY:${e.title.replace(/[,;]/g, " ")}`, `LOCATION:${e.room ?? e.format}`, `DESCRIPTION:${e.type}${e.trainer ? ` with ${e.trainer}` : ""}`, "END:VEVENT"]),
      "END:VCALENDAR"];
    save(lines.join("\r\n"), `learning-calendar-${key}.ics`, "text/calendar");
    setToast(`${monthEvents.length} events exported to an .ics file.`);
  };
  const exportCsv = () => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    save(["Date,Start,Hours,Title,Type,Format,Room,Trainer,Audience,Enrolled,Capacity", ...monthEvents.sort((a, b) => a.date.localeCompare(b.date) || order(a, b)).map((e) => [e.date, e.start ?? "All day", e.hours, e.title, e.type, e.format, e.room ?? "", e.trainer ?? "", e.audience, e.enrolled, e.capacity].map(esc).join(","))].join("\n"), `learning-calendar-${key}.csv`, "text/csv");
    setToast(`${monthEvents.length} events exported to CSV.`);
  };
  const save = (body: string, name: string, mime: string) => {
    const url = URL.createObjectURL(new Blob([body], { type: `${mime};charset=utf-8` }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const shell = (children: ReactNode) => (
    <AppShell screenLabel="Screen 19" sidebarFooter={FOOTER} showHeaderTitle={false} searchPlaceholder="Search for employees, courses, trainers, or anything...">
      {children}
    </AppShell>
  );

  if (status !== "ready") return shell(<PlatformDataState status={status} onRetry={() => void reload()} />);

  const viewing = modal?.kind === "event" ? events.find((e) => e.id === modal.id) : undefined;
  const monthLabel = `${MONTHS[ym.m - 1]} ${ym.y}`;
  const maxUtil = Math.max(100, ...utilization.filter((u) => UTILIZATION_ROOMS.includes(u.room)).map((u) => u.pct));

  return shell(
    <>
      <QuoteHero
        breadcrumb="Organization Admin / HR-L&D — Screen 19"
        title="Learning Calendar & Events"
        description="Plan, track, and manage training schedules, learning events, sessions, deadlines, and departmental activities across the organization."
        stats={[
          { icon: <Building2 className="h-4 w-4" />, label: "Acme Corp" },
          { icon: <Users className="h-4 w-4" />, label: "860 employees", href: "/employees" },
          { icon: <LayoutGrid className="h-4 w-4" />, label: "12 departments", href: "/departments" },
          { icon: <CalendarDays className="h-4 w-4" />, label: "A more skilled tomorrow, together." },
        ]}
        tagline={"Plan today\nBuild skills tomorrow\nStronger together"}
        backdrop="alpine"
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi icon={<CalendarDays className="h-6 w-6 text-[#1d4ed8]" strokeWidth={2.4} />} tone="bg-[#e9f1ff]" label="Total Events" value={kpi.total} trend={kpi.totalTrend} period="last month" onClick={() => setView("Agenda")} />
        <Kpi icon={<CalendarDays className="h-6 w-6 text-[#16a34a]" strokeWidth={2.4} />} tone="bg-[#e2f6ee]" label="Upcoming This Week" value={kpi.week} trend={kpi.weekTrend} period="last week" onClick={() => { goToday(); setView("Week"); }} />
        <Kpi icon={<Video className="h-6 w-6 fill-[#1d4ed8] text-[#1d4ed8]" />} tone="bg-[#e9f1ff]" label="Virtual Sessions" value={kpi.virtual} trend={kpi.virtualTrend} period="last month" onClick={() => setFormat("Virtual")} />
        <Kpi icon={<Clock className="h-6 w-6 text-[#e11d48]" strokeWidth={2.6} />} tone="bg-[#fff1f1]" label="Deadlines This Month" value={kpi.deadlines} trend={kpi.deadlinesTrend} period="last month" badUp onClick={() => setModal({ kind: "deadlines" })} />
        <Kpi icon={<Users className="h-6 w-6 fill-[#1d4ed8] text-[#1d4ed8]" />} tone="bg-[#e9f1ff]" label="Trainers Scheduled" value={kpi.trainers} trend={kpi.trainersTrend} period="last month" onClick={() => setView("Agenda")} />
        <Kpi icon={<Building2 className="h-6 w-6 fill-[#1d4ed8] text-white" strokeWidth={1.6} />} tone="bg-[#e9f1ff]" label="Rooms Booked" value={kpi.rooms} trend={kpi.roomsTrend} period="last month" onClick={() => setModal({ kind: "rooms" })} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* CALENDAR */}
          <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[17px] font-bold text-[#0f2a6b]">Training Calendar</h2>
                <p className="text-[12px] text-[#3b5998]">View and manage all learning events, sessions, and deadlines across the organization.</p>
              </div>
              <div className="flex overflow-hidden rounded-lg border border-[#dbe6fb] text-[12px] font-medium">
                {(["Month", "Week", "Agenda"] as View[]).map((v) => <button key={v} type="button" onClick={() => setView(v)} className={cn("px-3.5 py-1.5", view === v ? "bg-[#1a5cff] text-white" : "bg-white text-[#1e3a6e] hover:bg-[#f5f8ff]")}>{v}</button>)}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" onClick={goToday} className="h-9 rounded-lg border border-slate-200 px-2.5 text-[12px] font-medium text-[#1e3a6e] hover:bg-slate-50">Today</button>
              <button type="button" onClick={() => step(-1)} aria-label="Previous" className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-[#1e3a6e] hover:bg-slate-50"><ChevronLeft className="h-4 w-4" /></button>
              <button type="button" onClick={() => step(1)} aria-label="Next" className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-[#1e3a6e] hover:bg-slate-50"><ChevronRight className="h-4 w-4" /></button>
              <Select value={monthLabel} onChange={pickMonth} options={MONTH_OPTIONS.map(([y, m]) => `${MONTHS[m - 1]} ${y}`).concat(MONTH_OPTIONS.some(([y, m]) => y === ym.y && m === ym.m) ? [] : [monthLabel])} label="Month" className="w-[118px] [&_select]:pl-2 [&_select]:pr-6 [&_select]:text-[11.5px]" />
              <Select value={dept} onChange={setDept} options={[ALL_DEPTS, ...EVENT_DEPARTMENTS.filter((d) => d !== "All Employees")]} label="Department" className="w-[124px] [&_select]:pl-2 [&_select]:pr-6 [&_select]:text-[11.5px]" />
              <Select value={type} onChange={setType} options={[ALL_TYPES, ...EVENT_TYPES]} label="Event type" className="w-[114px] [&_select]:pl-2 [&_select]:pr-6 [&_select]:text-[11.5px]" />
              <Select value={trainer} onChange={setTrainer} options={[ALL_TRAINERS, ...trainers]} label="Trainer" className="w-[100px] [&_select]:pl-2 [&_select]:pr-6 [&_select]:text-[11.5px]" />
              <Select value={format} onChange={setFormat} options={[ALL_FORMATS, ...EVENT_FORMATS]} label="Format" className="w-[96px] [&_select]:pl-2 [&_select]:pr-6 [&_select]:text-[11.5px]" />
              {hasFilters && <button type="button" onClick={resetFilters} className="h-9 rounded-lg bg-[#eef4ff] px-3 text-[12.5px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Reset</button>}
            </div>
            <div className="mt-3">
              {view === "Month" && <MonthGrid y={ym.y} m={ym.m} byDate={byDate} onEvent={(id) => setModal({ kind: "event", id })} onDay={(date) => setModal({ kind: "day", date })} />}
              {view === "Week" && <WeekGrid start={weekStart} byDate={byDate} onEvent={(id) => setModal({ kind: "event", id })} onDay={(date) => setModal({ kind: "form", id: null, date })} />}
              {view === "Agenda" && <Agenda events={[...monthEvents].sort((a, b) => a.date.localeCompare(b.date) || order(a, b))} onEvent={(id) => setModal({ kind: "event", id })} />}
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            {/* UPCOMING EVENTS */}
            <Card title="Upcoming Events" action="View All" onAction={() => setModal({ kind: "upcoming" })}>
              <UpcomingTable rows={upcoming.slice(0, 5)} onEvent={(id) => setModal({ kind: "event", id })} />
            </Card>
            {/* ROOM UTILIZATION */}
            <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="whitespace-nowrap text-[15px] font-bold text-[#0f2a6b]">Room Utilization <span className="text-[12px] font-medium text-[#3b5998]">({ym.y === 2025 && ym.m === 1 ? "This Month" : monthLabel})</span></h2>
                <button type="button" onClick={() => setModal({ kind: "rooms" })} className="flex-none text-[12px] font-medium text-[#1a5cff] hover:underline">View Details</button>
              </div>
              <RoomChart rows={utilization.filter((u) => UTILIZATION_ROOMS.includes(u.room))} max={maxUtil} />
            </section>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="flex min-w-0 flex-col gap-4">
          <Card title="Today's Schedule" action="View All" onAction={() => setModal({ kind: "day", date: TODAY_ISO })}>
            {today.length ? (
              <ul className="divide-y divide-slate-100 rounded-lg border border-slate-100">
                {today.slice(0, 3).map((e) => (
                  <li key={e.id}>
                    <button type="button" onClick={() => setModal({ kind: "event", id: e.id })} className="flex w-full items-center gap-2.5 px-2.5 py-2 text-left hover:bg-slate-50">
                      <span className="w-[62px] flex-none border-r border-slate-100 text-[11px] text-[#1e3a6e]">{time12(e.start)}</span>
                      <span className="flex-none text-[#1d4ed8]">{e.room ? <Building2 className="h-5 w-5" /> : <Video className="h-5 w-5 fill-current" />}</span>
                      <span className="min-w-0 flex-1 leading-snug"><span className="block truncate text-[11.5px] font-semibold text-[#0f2a6b]">{e.title}</span><span className="block truncate text-[10.5px] text-[#3b5998]">{e.trainer} • {e.room ?? e.format}</span></span>
                      <ChevronRight className="h-4 w-4 flex-none text-[#1d4ed8]" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : <Empty>Nothing scheduled today{hasFilters ? " for these filters" : ""}.</Empty>}
          </Card>

          <Card title="Upcoming Deadlines" action="View All" onAction={() => setModal({ kind: "deadlines" })}>
            {deadlines.length ? (
              <ul className="divide-y divide-slate-100 rounded-lg border border-slate-100">
                {deadlines.slice(0, 3).map((e) => (
                  <li key={e.id}>
                    <button type="button" onClick={() => setModal({ kind: "event", id: e.id })} className="flex w-full items-center gap-2.5 px-2.5 py-2 text-left hover:bg-slate-50">
                      <span className="w-[46px] flex-none border-r border-slate-100 text-[11.5px] font-medium text-[#e11d48]">{shortDate(e.date)}</span>
                      <Clock className="h-5 w-5 flex-none text-[#e11d48]" strokeWidth={2.2} />
                      <span className="min-w-0 flex-1 leading-snug"><span className="block truncate text-[11.5px] font-semibold text-[#0f2a6b]">{e.title}</span><span className="block truncate text-[10.5px] text-[#3b5998]">{e.audience}</span></span>
                      <ChevronRight className="h-4 w-4 flex-none text-[#1d4ed8]" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : <Empty>No upcoming deadlines.</Empty>}
          </Card>

          <Card title="Event Type Distribution" action="View Details" onAction={() => setModal({ kind: "types" })}>
            <div className="flex items-center gap-3">
              <TypeDonut rows={distribution} total={monthEvents.length} onSelect={(t) => setType((x) => (x === t ? ALL_TYPES : t))} />
              <ul className="min-w-0 flex-1 space-y-0.5">
                {distribution.filter((r) => r.value || r.type !== "Product Training").map((r) => (
                  <li key={r.type}>
                    <button type="button" onClick={() => setType((x) => (x === r.type ? ALL_TYPES : r.type))} className={cn("flex w-full items-center justify-between gap-1 rounded px-1 py-0.5 text-[11px] hover:bg-slate-50", type === r.type && "bg-[#eef4ff]")}>
                      <span className="flex min-w-0 items-center gap-2 text-[#1e3a6e]"><span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: TYPE_STYLE[r.type].color }} /><span className="truncate">{TYPE_STYLE[r.type].label}</span></span>
                      <span className="whitespace-nowrap font-bold text-[#1d40d8]">{monthEvents.length ? Math.round((r.value / monthEvents.length) * 100) : 0}% ({r.value})</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          <Card title="Quick Actions" action="View All" onAction={() => setModal({ kind: "actions" })}>
            <div className="grid grid-cols-2 gap-2">
              <QuickTile icon={<Plus className="h-5 w-5 text-white" strokeWidth={2.8} />} tone="bg-[#1a5cff] rounded-full" title="Create Event" sub="Add a new learning event" onClick={() => setModal({ kind: "form", id: null })} />
              <QuickTile icon={<UserPlus className="h-6 w-6 text-[#1d4ed8]" strokeWidth={2.4} />} title="Schedule Session" sub="Assign trainers & time" onClick={() => setModal({ kind: "form", id: null, session: true })} />
              <QuickTile icon={<Send className="h-6 w-6 fill-[#1d4ed8] text-[#1d4ed8]" strokeWidth={1.4} />} title="Send Reminder" sub="Notify participants" onClick={() => setModal({ kind: "remind" })} />
              <QuickTile icon={<Download className="h-6 w-6 text-[#1d4ed8]" strokeWidth={2.6} />} title="Export Calendar" sub="Download or sync" onClick={() => setModal({ kind: "export" })} />
            </div>
          </Card>
        </div>
      </div>

      {/* ---------------- modals ---------------- */}

      {viewing && (
        <ModalShell title={viewing.title} subtitle={`${viewing.type} · ${shortDate(viewing.date)}, ${viewing.date.slice(0, 4)} · ${viewing.start ? `${time12(viewing.start)} – ${time12(endOf(viewing))}` : "All day"}`} onClose={() => setModal(null)}>
          <span className={cn("mb-3 inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium", TYPE_STYLE[viewing.type].chip)}><FormatGlyph e={viewing} />{viewing.type}</span>
          <dl className="grid grid-cols-2 gap-3 text-xs">
            {viewing.trainer && <Detail label="Trainer" value={viewing.trainer} />}
            <Detail label="Audience" value={viewing.audience} />
            {!isDeadline(viewing) && <Detail label="Format" value={`${viewing.format}${viewing.room ? ` · ${viewing.room}` : ""}`} />}
            {!isDeadline(viewing) && <Detail label="Enrolled" value={`${viewing.enrolled} / ${viewing.capacity}`} />}
            <Detail label="Reminders sent" value={String(viewing.remindersSent)} />
            {!isDeadline(viewing) && <Detail label="Open enrollment" value={viewing.enrollable ? "Yes" : "No"} />}
          </dl>
          <Footer>
            <button type="button" onClick={() => remove(viewing.id)} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" />Delete</button>
            <button type="button" onClick={() => duplicate(viewing)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Copy className="h-3.5 w-3.5" />Copy to next week</button>
            <button type="button" onClick={() => setModal({ kind: "form", id: viewing.id })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Pencil className="h-3.5 w-3.5" />Edit</button>
            <PrimaryButton onClick={() => remind([viewing.id])}><Bell className="h-3.5 w-3.5" />Send reminder</PrimaryButton>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "form" && (
        <EventForm existing={modal.id ? events.find((e) => e.id === modal.id) : undefined} date={modal.date ?? (ym.y === 2025 && ym.m === 1 ? TODAY_ISO : isoOf(ym.y, ym.m, 1))} session={modal.session} trainers={trainers} conflict={conflict} onClose={() => setModal(null)} onSave={(e, isNew) => {
          setEvents((list) => (isNew ? [...list, e] : list.map((x) => (x.id === e.id ? e : x))));
          const { y, m } = parse(e.date);
          setYm({ y, m });
          setToast(isNew ? `${e.title} added on ${shortDate(e.date)}.` : `${e.title} updated.`);
          setModal(null);
        }} />
      )}

      {modal?.kind === "day" && (() => {
        const list = byDate.get(modal.date) ?? [];
        const { y, m, d } = parse(modal.date);
        return (
          <ModalShell title={`${DOW[new Date(y, m - 1, d).getDay()]}, ${MONTHS[m - 1]} ${d}, ${y}`} subtitle={`${list.length} event${list.length === 1 ? "" : "s"}${hasFilters ? " (filtered)" : ""}`} onClose={() => setModal(null)}>
            <ul className="max-h-[50vh] divide-y divide-slate-100 overflow-y-auto">
              {list.map((e) => (
                <li key={e.id}>
                  <button type="button" onClick={() => setModal({ kind: "event", id: e.id })} className="flex w-full items-center gap-3 py-2 text-left hover:bg-slate-50">
                    <span className="w-[64px] flex-none text-[11.5px] text-[#1e3a6e]">{time12(e.start)}</span>
                    <span className={cn("inline-flex flex-none items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] font-medium", TYPE_STYLE[e.type].chip)}><FormatGlyph e={e} />{e.type}</span>
                    <span className="min-w-0 flex-1 truncate text-[12.5px] text-[#0f2a6b]">{e.title}</span>
                  </button>
                </li>
              ))}
              {!list.length && <Empty>Nothing on this day.</Empty>}
            </ul>
            <Footer><PrimaryButton onClick={() => setModal({ kind: "form", id: null, date: modal.date })}><CalendarPlus className="h-3.5 w-3.5" />Add event on this day</PrimaryButton></Footer>
          </ModalShell>
        );
      })()}

      {modal?.kind === "deadlines" && (
        <ModalShell title="Upcoming deadlines" subtitle={`${deadlines.length} from today`} onClose={() => setModal(null)}>
          <ul className="max-h-[55vh] divide-y divide-slate-100 overflow-y-auto">
            {deadlines.map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-2">
                <span className="w-[50px] flex-none text-[12px] font-semibold text-[#e11d48]">{shortDate(e.date)}</span>
                <span className="min-w-0 flex-1 leading-snug"><span className="block text-[12.5px] font-semibold text-[#0f2a6b]">{e.title}</span><span className="block text-[11px] text-slate-500">{e.audience}{e.remindersSent ? ` · ${e.remindersSent} reminder${e.remindersSent > 1 ? "s" : ""} sent` : ""}</span></span>
                <button type="button" onClick={() => remind([e.id])} className="rounded-md p-1.5 text-[#1a5cff] hover:bg-[#eef4ff]" aria-label={`Remind about ${e.title}`}><Bell className="h-4 w-4" /></button>
                <button type="button" onClick={() => extend(e)} className="rounded-md bg-[#eef4ff] px-2 py-1 text-[11px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Extend 7 days</button>
              </li>
            ))}
            {!deadlines.length && <Empty>No upcoming deadlines.</Empty>}
          </ul>
        </ModalShell>
      )}

      {modal?.kind === "upcoming" && (
        <ModalShell title="Upcoming events" subtitle={`${upcoming.length} open for enrollment`} onClose={() => setModal(null)}>
          <div className="max-h-[58vh] overflow-y-auto"><UpcomingTable rows={upcoming} onEvent={(id) => setModal({ kind: "event", id })} /></div>
        </ModalShell>
      )}

      {modal?.kind === "rooms" && (
        <ModalShell title={`Room utilization — ${monthLabel}`} subtitle={`${kpi.rooms} rooms booked · ${monthEvents.filter((e) => e.room).length} in-person bookings`} onClose={() => setModal(null)}>
          <table className="w-full text-[12px]">
            <thead><tr className="text-left text-slate-500"><th className="py-1">Room</th><th className="py-1 text-right">Bookings</th><th className="py-1 text-right">Hours</th><th className="py-1 text-right">Capacity</th><th className="py-1 text-right">Utilization</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {utilization.map((u) => <tr key={u.room}><td className="py-1.5 font-medium text-[#0f1b3d]">{u.room}</td><td className="py-1.5 text-right">{u.bookings}</td><td className="py-1.5 text-right">{u.hours}</td><td className="py-1.5 text-right">{ROOM_CAPACITY_HOURS[u.room]}h</td><td className="py-1.5 text-right font-semibold text-[#1d40d8]">{u.pct}%</td></tr>)}
            </tbody>
          </table>
        </ModalShell>
      )}

      {modal?.kind === "types" && (
        <ModalShell title={`Event types — ${monthLabel}`} subtitle={`${monthEvents.length} events`} onClose={() => setModal(null)}>
          <ul className="space-y-2.5">
            {distribution.map((r) => (
              <li key={r.type}>
                <button type="button" onClick={() => { setType(r.type); setModal(null); }} className="w-full text-left">
                  <div className="mb-1 flex justify-between text-[12.5px]"><span className="font-medium text-[#0f1b3d]">{TYPE_STYLE[r.type].label}</span><span className="text-slate-500">{r.value}</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${monthEvents.length ? (r.value / monthEvents.length) * 100 : 0}%`, background: TYPE_STYLE[r.type].color }} /></div>
                </button>
              </li>
            ))}
          </ul>
        </ModalShell>
      )}

      {modal?.kind === "remind" && (() => {
        const soon = filtered.filter((e) => e.date >= TODAY_ISO && e.date <= addDays(TODAY_ISO, 13)).sort((a, b) => a.date.localeCompare(b.date) || order(a, b));
        return (
          <ModalShell title="Send reminders" subtitle={`${soon.length} events in the next two weeks`} onClose={() => setModal(null)}>
            <ul className="max-h-[50vh] divide-y divide-slate-100 overflow-y-auto">
              {soon.map((e) => (
                <li key={e.id} className="flex items-center gap-3 py-2">
                  <span className="w-[50px] flex-none text-[11.5px] text-[#1e3a6e]">{shortDate(e.date)}</span>
                  <span className="min-w-0 flex-1 leading-snug"><span className="block truncate text-[12.5px] text-[#0f2a6b]">{e.title}</span><span className="block text-[10.5px] text-slate-500">{isDeadline(e) ? e.audience : `${e.enrolled} participants`}{e.remindersSent ? ` · ${e.remindersSent} sent` : ""}</span></span>
                  <button type="button" onClick={() => remind([e.id])} className="rounded-md bg-[#eef4ff] px-2 py-1 text-[11px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Send</button>
                </li>
              ))}
              {!soon.length && <Empty>Nothing coming up.</Empty>}
            </ul>
            {soon.length > 1 && <Footer><PrimaryButton onClick={() => { remind(soon.map((e) => e.id)); setModal(null); }}><Send className="h-3.5 w-3.5" />Send all {soon.length}</PrimaryButton></Footer>}
          </ModalShell>
        );
      })()}

      {modal?.kind === "export" && (
        <ModalShell title={`Export ${monthLabel}`} subtitle={`${monthEvents.length} events${hasFilters ? " matching the filters" : ""}`} onClose={() => setModal(null)}>
          <p className="text-[12.5px] text-slate-600">Download an .ics file to import into Outlook or Google Calendar, or a CSV for reporting.</p>
          <Footer>
            <button type="button" onClick={() => { exportCsv(); setModal(null); }} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download className="h-3.5 w-3.5" />CSV</button>
            <PrimaryButton onClick={() => { exportIcs(); setModal(null); }}><CalendarDays className="h-3.5 w-3.5" />Calendar (.ics)</PrimaryButton>
          </Footer>
        </ModalShell>
      )}

      {modal?.kind === "actions" && (
        <ModalShell title="All calendar actions" onClose={() => setModal(null)}>
          <div className="grid grid-cols-2 gap-2">
            <QuickTile icon={<Plus className="h-5 w-5 text-white" strokeWidth={2.8} />} tone="bg-[#1a5cff] rounded-full" title="Create Event" sub="Add a new learning event" onClick={() => setModal({ kind: "form", id: null })} />
            <QuickTile icon={<UserPlus className="h-6 w-6 text-[#1d4ed8]" />} title="Schedule Session" sub="Assign trainers & time" onClick={() => setModal({ kind: "form", id: null, session: true })} />
            <QuickTile icon={<Send className="h-6 w-6 text-[#1d4ed8]" />} title="Send Reminder" sub="Notify participants" onClick={() => setModal({ kind: "remind" })} />
            <QuickTile icon={<Download className="h-6 w-6 text-[#1d4ed8]" />} title="Export Calendar" sub="Download or sync" onClick={() => setModal({ kind: "export" })} />
            <QuickTile icon={<Clock className="h-6 w-6 text-[#e11d48]" />} title="Manage Deadlines" sub="Remind or extend" onClick={() => setModal({ kind: "deadlines" })} />
            <QuickTile icon={<Printer className="h-6 w-6 text-[#1d4ed8]" />} title="Print Calendar" sub="Print this view" onClick={() => { setModal(null); setTimeout(() => window.print(), 50); }} />
          </div>
        </ModalShell>
      )}

      {toast && (
        <div role="status" className="fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-2.5 rounded-xl bg-[#0f1b3d] px-4 py-3 text-xs font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 flex-none text-emerald-400" /><span>{toast}</span>
        </div>
      )}
    </>,
  );
}

/* ------------------------------------------------------------------ */

function Kpi({ icon, tone, label, value, trend, period, badUp, onClick }: { icon: ReactNode; tone: string; label: string; value: number; trend: number; period: string; badUp?: boolean; onClick: () => void }) {
  const good = badUp ? trend <= 0 : trend >= 0;
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-2.5 rounded-2xl border border-[#e3ebf8] bg-white px-3 py-3 text-left shadow-[0_2px_8px_rgba(26,92,255,0.05)] transition-all hover:border-[#bfd6fd] hover:shadow-md">
      <span className={cn("flex h-10 w-10 flex-none items-center justify-center rounded-xl", tone)}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[10.5px] font-medium leading-tight text-[#1d3a8a]">{label}</span>
        <span className="mt-1 block text-[24px] font-extrabold leading-none tracking-tight text-[#1d40d8]">{value}</span>
        <span className={cn("mt-1.5 flex items-center gap-1 whitespace-nowrap text-[10px] leading-tight", good ? "text-[#16a34a]" : "text-[#e11d48]")}>
          <svg viewBox="0 0 12 12" className={cn("h-3 w-3", trend < 0 && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 10.5V1.8M2.5 5.2 6 1.6l3.5 3.6" /></svg>
          <span>{Math.abs(trend)}%<span className="text-[#3b5998]"> vs. {period}</span></span>
        </span>
      </span>
    </button>
  );
}

function Card({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="whitespace-nowrap text-[15px] font-bold text-[#0f2a6b]">{title}</h2>
        {action && <button type="button" onClick={onAction} className="flex-none text-[12px] font-medium text-[#1a5cff] hover:underline">{action}</button>}
      </div>
      {children}
    </section>
  );
}

function Chip({ e, onClick }: { e: CalendarEvent; onClick: () => void }) {
  return (
    <button type="button" onClick={(ev) => { ev.stopPropagation(); onClick(); }} title={`${e.title} · ${time12(e.start)}`} className={cn("flex w-full items-center gap-1.5 truncate rounded-md px-1.5 py-1 text-left text-[10.5px] font-medium", TYPE_STYLE[e.type].chip)}>
      <FormatGlyph e={e} /><span className="truncate">{e.type}</span>
    </button>
  );
}

function MonthGrid({ y, m, byDate, onEvent, onDay }: { y: number; m: number; byDate: Map<string, CalendarEvent[]>; onEvent: (id: string) => void; onDay: (date: string) => void }) {
  const first = new Date(y, m - 1, 1).getDay();
  const days = new Date(y, m, 0).getDate();
  const cells = Math.ceil((first + days) / 7) * 7;
  return (
    <div className="overflow-hidden rounded-lg border border-[#e3eaf5]">
      <div className="grid grid-cols-7 bg-[#eef4ff] text-center text-[11px] font-semibold text-[#0f2a6b]">{DOW.map((d) => <div key={d} className="py-2">{d}</div>)}</div>
      <div className="grid grid-cols-7">
        {Array.from({ length: cells }, (_, i) => {
          const date = isoOf(y, m, i - first + 1);
          const inMonth = i >= first && i < first + days;
          const list = inMonth ? byDate.get(date) ?? [] : [];
          const lead = list[0];
          return (
            <div key={i} role="button" tabIndex={0} onClick={() => inMonth && onDay(date)} onKeyDown={(ev) => ev.key === "Enter" && inMonth && onDay(date)} className={cn("min-h-[74px] border-r border-t border-[#eef2f8] p-1.5 text-left [&:nth-child(7n)]:border-r-0", inMonth ? "cursor-pointer hover:bg-[#f8fbff]" : "bg-[#fafbfd]")}>
              <span className={cn("inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px]", !inMonth ? "text-slate-400" : date === TODAY_ISO ? "bg-[#1a5cff] font-bold text-white" : "font-medium text-[#0f2a6b]")}>{parse(date).d}</span>
              {lead && (
                <div className="mt-1 space-y-0.5">
                  <Chip e={lead} onClick={() => onEvent(lead.id)} />
                  <div className="flex items-center justify-between px-0.5 text-[9.5px] text-[#3b5998]">
                    <span>{time12(lead.start)}</span>
                    {list.length > 1 ? <span className="font-semibold text-[#1a5cff]">+{list.length - 1} more</span> : lead.enrolled > 0 && <Users className="h-3 w-3 fill-[#1e3a6e] text-[#1e3a6e]" />}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function WeekGrid({ start, byDate, onEvent, onDay }: { start: string; byDate: Map<string, CalendarEvent[]>; onEvent: (id: string) => void; onDay: (date: string) => void }) {
  return (
    <div className="grid grid-cols-7 overflow-hidden rounded-lg border border-[#e3eaf5]">
      {Array.from({ length: 7 }, (_, i) => {
        const date = addDays(start, i);
        const list = byDate.get(date) ?? [];
        return (
          <div key={date} className="min-h-[300px] border-r border-[#eef2f8] last:border-r-0">
            <div className={cn("border-b border-[#eef2f8] px-1.5 py-2 text-center text-[11px] font-semibold", date === TODAY_ISO ? "bg-[#1a5cff] text-white" : "bg-[#eef4ff] text-[#0f2a6b]")}>{DOW[i]} {parse(date).d}</div>
            <div className="space-y-1.5 p-1.5">
              {list.map((e) => (
                <button key={e.id} type="button" onClick={() => onEvent(e.id)} className={cn("w-full rounded-md px-1.5 py-1 text-left", TYPE_STYLE[e.type].chip)}>
                  <span className="flex items-center gap-1 text-[9.5px] font-semibold"><FormatGlyph e={e} />{time12(e.start)}</span>
                  <span className="block text-[10.5px] leading-tight">{e.title}</span>
                </button>
              ))}
              <button type="button" onClick={() => onDay(date)} className="w-full rounded-md border border-dashed border-slate-200 py-1 text-[10px] text-slate-400 hover:border-[#bfd6fd] hover:text-[#1a5cff]">+ Add</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Agenda({ events, onEvent }: { events: CalendarEvent[]; onEvent: (id: string) => void }) {
  const dates = [...new Set(events.map((e) => e.date))];
  if (!dates.length) return <Empty>No events this month.</Empty>;
  return (
    <div className="max-h-[520px] space-y-3 overflow-y-auto pr-1">
      {dates.map((d) => {
        const { y, m, d: day } = parse(d);
        return (
          <div key={d}>
            <p className={cn("mb-1 text-[12px] font-semibold", d === TODAY_ISO ? "text-[#1a5cff]" : "text-[#0f2a6b]")}>{DOW[new Date(y, m - 1, day).getDay()]}, {MONTHS[m - 1]} {day}{d === TODAY_ISO ? " · Today" : ""}</p>
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-100">
              {events.filter((e) => e.date === d).map((e) => (
                <li key={e.id}>
                  <button type="button" onClick={() => onEvent(e.id)} className="flex w-full items-center gap-3 px-2.5 py-1.5 text-left hover:bg-slate-50">
                    <span className="w-[60px] flex-none text-[11px] text-[#1e3a6e]">{time12(e.start)}</span>
                    <span className={cn("inline-flex w-[118px] flex-none items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] font-medium", TYPE_STYLE[e.type].chip)}><FormatGlyph e={e} />{e.type}</span>
                    <span className="min-w-0 flex-1 truncate text-[12px] text-[#0f2a6b]">{e.title}</span>
                    <span className="hidden w-[140px] flex-none truncate text-[11px] text-slate-500 md:block">{e.trainer ?? e.audience}</span>
                    <span className="w-[86px] flex-none truncate text-right text-[11px] text-slate-500">{e.room ?? (isDeadline(e) ? "Deadline" : e.format)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

function UpcomingTable({ rows, onEvent }: { rows: CalendarEvent[]; onEvent: (id: string) => void }) {
  return (
    <table className="w-full text-[11px]">
      <thead><tr className="bg-[#eef4ff] text-left text-[10.5px] font-semibold text-[#0f2a6b]"><th className="rounded-l-md px-2 py-2">Event Title</th><th className="px-1 py-2">Trainer</th><th className="px-1 py-2">Date &amp; Time</th><th className="px-1 py-2">Format</th><th className="rounded-r-md px-2 py-2 text-right">Enrolled</th></tr></thead>
      <tbody className="divide-y divide-slate-100 text-[#1e3a6e]">
        {rows.map((e) => (
          <tr key={e.id} onClick={() => onEvent(e.id)} className="cursor-pointer hover:bg-slate-50">
            <td className="px-2 py-2 leading-snug text-[#1d4ed8]">{e.title}</td>
            <td className="px-1 py-2 leading-snug">{e.trainer}</td>
            <td className="whitespace-nowrap px-1 py-2">{shortDate(e.date)}, {time12(e.start).replace(/^0/, "")}</td>
            <td className="whitespace-nowrap px-1 py-2"><span className="inline-flex items-center gap-1.5">{e.format === "Virtual" ? <Video className="h-3 w-3 fill-[#1d4ed8] text-[#1d4ed8]" /> : <span className="h-2 w-2 rounded-full bg-[#22c55e]" />}{e.format}</span></td>
            <td className="px-2 py-2 text-right">{e.enrolled}</td>
          </tr>
        ))}
        {!rows.length && <tr><td colSpan={5} className="px-2 py-6 text-center text-slate-500">No upcoming events open for enrollment.</td></tr>}
      </tbody>
    </table>
  );
}

function RoomChart({ rows, max }: { rows: { room: string; pct: number; hours: number }[]; max: number }) {
  const W = 300;
  const H = 180;
  const L = 26;
  const T = 16;
  const B = 22;
  const plotH = H - T - B;
  const step = (W - L - 6) / rows.length;
  const y = (v: number) => T + plotH - (v / max) * plotH;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Room utilization">
      {[0, 20, 40, 60, 80, 100].map((t) => <g key={t}><line x1={L} x2={W - 4} y1={y(t)} y2={y(t)} stroke="#edf2fa" /><text x={L - 6} y={y(t) + 3.5} textAnchor="end" fontSize="9.5" fill="#2f4fa8">{t}</text></g>)}
      {rows.map((r, i) => {
        const x = L + step * i + step * 0.18;
        const w = step * 0.64;
        return (
          <g key={r.room}>
            <defs><linearGradient id={`room-${i}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3b82f6" /><stop offset="100%" stopColor="#60a5fa" /></linearGradient></defs>
            {r.pct > 0 && <rect x={x} y={y(r.pct)} width={w} height={T + plotH - y(r.pct)} rx="2" fill={`url(#room-${i})`}><title>{`${r.room}: ${r.hours}h booked (${r.pct}%)`}</title></rect>}
            <text x={x + w / 2} y={y(r.pct) - 4} textAnchor="middle" fontSize="10" fontWeight="700" fill="#13235e">{r.pct}%</text>
            <text x={x + w / 2} y={H - 7} textAnchor="middle" fontSize="9.5" fill="#2f4fa8">{r.room}</text>
          </g>
        );
      })}
    </svg>
  );
}

function TypeDonut({ rows, total, onSelect }: { rows: { type: EventType; value: number }[]; total: number; onSelect: (t: EventType) => void }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative h-[132px] w-[132px] flex-none">
      <svg viewBox="0 0 130 130" className="h-full w-full -rotate-90">
        <circle cx="65" cy="65" r={r} fill="none" stroke="#eef2f8" strokeWidth="18" />
        {rows.map((x) => {
          if (!x.value || !total) return null;
          const len = (x.value / total) * c;
          const el = <circle key={x.type} cx="65" cy="65" r={r} fill="none" stroke={TYPE_STYLE[x.type].color} strokeWidth="18" strokeDasharray={`${Math.max(len - 1.2, 0.5)} ${c}`} strokeDashoffset={-offset} className="cursor-pointer" onClick={() => onSelect(x.type)}><title>{`${x.type}: ${x.value}`}</title></circle>;
          offset += len;
          return el;
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[28px] font-extrabold leading-none text-[#1d3a8a]">{total}</span>
        <span className="mt-1 text-[12px] font-semibold text-[#1d3a8a]">Events</span>
      </div>
    </div>
  );
}

function QuickTile({ icon, title, sub, onClick, tone }: { icon: ReactNode; title: string; sub: string; onClick: () => void; tone?: string }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-2 rounded-xl border border-[#dbe6fb] bg-white px-2 py-2.5 text-left transition hover:border-[#bfd6fd] hover:bg-[#f5f8ff]">
      <span className={cn("flex h-8 w-8 flex-none items-center justify-center rounded-lg", tone)}>{icon}</span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block text-[11.5px] font-semibold text-[#0f2a6b]">{title}</span>
        <span className="mt-0.5 block text-[9.5px] text-[#3b5998]">{sub}</span>
      </span>
    </button>
  );
}

const inputCls = "h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none";
function SelectField({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: readonly string[] }) {
  return <span className="relative block"><select value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>{options.map((o) => <option key={o}>{o}</option>)}</select><ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /></span>;
}

function EventForm({ existing, date, session, trainers, conflict, onClose, onSave }: { existing?: CalendarEvent; date: string; session?: boolean; trainers: string[]; conflict: (e: CalendarEvent) => string | null; onClose: () => void; onSave: (e: CalendarEvent, isNew: boolean) => void }) {
  const [title, setTitle] = useState(existing?.title ?? "");
  const [type, setType] = useState<EventType>(existing?.type ?? (session ? "Workshop" : "Webinar"));
  const [day, setDay] = useState(existing?.date ?? date);
  const [allDay, setAllDay] = useState(existing ? existing.start === null : false);
  const [start, setStart] = useState(existing?.start ?? "10:00");
  const [hours, setHours] = useState(String(existing?.hours || 2));
  const [format, setFormat] = useState<EventFormat>(existing?.format ?? (session ? "In-Person" : "Virtual"));
  const [room, setRoom] = useState(existing?.room ?? ROOMS[0]);
  const [trainer, setTrainer] = useState(existing?.trainer ?? "");
  const [department, setDepartment] = useState(existing?.department ?? "All Employees");
  const [capacity, setCapacity] = useState(String(existing?.capacity || 30));
  const [enrollable, setEnrollable] = useState(existing?.enrollable ?? true);
  const [error, setError] = useState<string | null>(null);
  const deadline = allDay;
  return (
    <ModalShell title={existing ? "Edit event" : session ? "Schedule session" : "Create event"} subtitle={session ? "Book a trainer, a time and a room" : "Sessions, webinars, town halls or all-day deadlines"} onClose={onClose}>
      <form onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) return setError("Give the event a title.");
        if (!day) return setError("Pick a date.");
        const h = Number(hours);
        if (!deadline && !(h > 0 && h <= 10)) return setError("Duration must be between 0.5 and 10 hours.");
        if (!deadline && (session || type !== "Town Hall") && !trainer.trim()) return setError("Choose who runs the session.");
        const cap = Number(capacity);
        if (!deadline && !(cap > 0)) return setError("Capacity must be at least 1.");
        const draft: CalendarEvent = {
          id: existing?.id ?? uid("ev"), title: title.trim(), type: deadline ? "Compliance" : type, date: day, start: deadline ? null : start, hours: deadline ? 0 : h,
          trainer: deadline ? null : trainer.trim() || null, department, audience: department === "All Employees" ? "All Employees" : department, format: deadline ? "Virtual" : format,
          room: !deadline && format !== "Virtual" ? room : null, enrolled: existing?.enrolled ?? 0, capacity: deadline ? 0 : cap, enrollable: !deadline && enrollable, remindersSent: existing?.remindersSent ?? 0,
        };
        const clash = conflict(draft);
        if (clash) return setError(clash);
        onSave(draft, !existing);
      }} className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600">
        <label className="col-span-2 flex flex-col gap-1">Title<input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Advanced Excel Workshop" className={inputCls} /></label>
        <label className="col-span-2 flex items-center gap-2 text-[12px]"><input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} className="h-3.5 w-3.5 accent-[#1a5cff]" />All-day compliance deadline</label>
        {!deadline && <label className="flex flex-col gap-1">Type<SelectField value={type} onChange={(v) => setType(v as EventType)} options={EVENT_TYPES.filter((t) => t !== "Compliance")} /></label>}
        <label className="flex flex-col gap-1">Date<input type="date" value={day} onChange={(e) => setDay(e.target.value)} className={inputCls} /></label>
        {!deadline && <label className="flex flex-col gap-1">Start time<input type="time" value={start} onChange={(e) => setStart(e.target.value)} className={inputCls} /></label>}
        {!deadline && <label className="flex flex-col gap-1">Duration (hours)<input type="number" step="0.5" min="0.5" max="10" value={hours} onChange={(e) => setHours(e.target.value)} className={inputCls} /></label>}
        {!deadline && <label className="flex flex-col gap-1">Format<SelectField value={format} onChange={(v) => setFormat(v as EventFormat)} options={EVENT_FORMATS} /></label>}
        {!deadline && format !== "Virtual" && <label className="flex flex-col gap-1">Room<SelectField value={room} onChange={setRoom} options={ROOMS} /></label>}
        {!deadline && <label className="flex flex-col gap-1">Trainer<input list="calendar-trainers" value={trainer} onChange={(e) => setTrainer(e.target.value)} placeholder="Name" className={inputCls} /><datalist id="calendar-trainers">{trainers.map((t) => <option key={t} value={t} />)}</datalist></label>}
        <label className="flex flex-col gap-1">Department<SelectField value={department} onChange={setDepartment} options={EVENT_DEPARTMENTS} /></label>
        {!deadline && <label className="flex flex-col gap-1">Capacity<input type="number" min="1" value={capacity} onChange={(e) => setCapacity(e.target.value)} className={inputCls} /></label>}
        {!deadline && <label className="col-span-2 flex items-center gap-2 text-[12px]"><input type="checkbox" checked={enrollable} onChange={(e) => setEnrollable(e.target.checked)} className="h-3.5 w-3.5 accent-[#1a5cff]" />Open for self-enrollment (shows under Upcoming Events)</label>}
        {error && <p className="col-span-2 text-[11.5px] text-rose-600">{error}</p>}
        <div className="col-span-2 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1450e6]"><CalendarPlus className="h-3.5 w-3.5" />{existing ? "Save" : session ? "Schedule" : "Create"}</button>
        </div>
      </form>
    </ModalShell>
  );
}

