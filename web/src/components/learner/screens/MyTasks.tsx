"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CalendarDays, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, Filter, List, Play, X } from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import { learnerTasks, TASKS_TODAY, type LearnerTask, type TaskStatus, type TaskType } from "@/lib/learner/content";
import { cn } from "@/lib/utils";
import { CARD, Crumbs, NAVY, PageTitle } from "../kit";

type Tab = "all" | TaskStatus;
const tabs: { id: Tab; label: string }[] = [
  { id: "all", label: "All Tasks" },
  { id: "todo", label: "To Do" },
  { id: "in_progress", label: "In Progress" },
  { id: "completed", label: "Completed" },
];
const types: ("All Types" | TaskType)[] = ["All Types", "Assignment", "Lesson", "Exam", "Reading"];

const typeStyle: Record<TaskType, { tile: string; pill: string }> = {
  Assignment: { tile: "bg-[#fde6e6] text-[#ef4444]", pill: "bg-[#e3ecfd] text-[#1a3fb8]" },
  Lesson: { tile: "bg-[#dcf5e6] text-[#16a34a]", pill: "bg-[#dcf5e6] text-[#15803d]" },
  Exam: { tile: "bg-[#e3ecfd] text-[#1a5cff]", pill: "bg-[#efe7fd] text-[#6d28d9]" },
  Reading: { tile: "bg-[#efe7fd] text-[#7c3aed]", pill: "bg-[#efe7fd] text-[#6d28d9]" },
};

function TypeIcon({ type }: { type: TaskType }) {
  if (type === "Lesson") return <Play className="h-6 w-6 fill-current" />;
  if (type === "Exam") {
    return (
      <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
        <rect x="4" y="3" width="16" height="18" rx="2.5" fill="currentColor" />
        <path d="m8 9 1.5 1.5L12 8M8 15l1.5 1.5L12 14M14 9.5h3M14 15.5h3" stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
      <path d="M6 2.5h8l5 5V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V4A1.5 1.5 0 0 1 6.5 2.5Z" fill="currentColor" />
      <rect x="8" y="11" width="8" height="1.6" rx="0.8" fill="#fff" />
      <rect x="8" y="14.2" width="8" height="1.6" rx="0.8" fill="#fff" />
    </svg>
  );
}

function StatusPill({ status }: { status: TaskStatus }) {
  if (status === "completed")
    return (
      <span className="inline-flex w-[104px] items-center justify-center gap-1.5 rounded-md bg-[#dcf5e6] py-1.5 text-sm text-[#15803d]">
        <CheckCircle2 className="h-4 w-4 fill-[#16a34a] text-white" /> Completed
      </span>
    );
  if (status === "in_progress") return <span className="inline-flex w-[104px] justify-center rounded-md bg-[#fff4d6] py-1.5 text-sm text-[#d97706]">In Progress</span>;
  return <span className="inline-flex w-[104px] justify-center rounded-md bg-[#fde6e6] py-1.5 text-sm text-[#dc2626]">To Do</span>;
}

const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const toKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function MyTasks() {
  const [tab, setTab] = useState<Tab>("all");
  const [type, setType] = useState<(typeof types)[number]>("All Types");
  const [typeOpen, setTypeOpen] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  const [month, setMonth] = useState(() => new Date(`${TASKS_TODAY}T00:00:00`));
  const typeMenu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("tab");
    if (t === "todo" || t === "in_progress" || t === "completed") setTab(t);
    const ty = params.get("type");
    if (ty && (types as string[]).includes(ty)) setType(ty as TaskType);
  }, []);

  useEffect(() => {
    if (!typeOpen) return;
    const close = (e: MouseEvent) => !typeMenu.current?.contains(e.target as Node) && setTypeOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [typeOpen]);

  const counts = useMemo(
    () => ({
      all: learnerTasks.length,
      todo: learnerTasks.filter((t) => t.status === "todo").length,
      in_progress: learnerTasks.filter((t) => t.status === "in_progress").length,
      completed: learnerTasks.filter((t) => t.status === "completed").length,
    }),
    [],
  );

  const visible = learnerTasks
    .filter((t) => (tab === "all" ? true : t.status === tab))
    .filter((t) => (type === "All Types" ? true : t.type === type))
    .filter((t) => (day ? t.due === day : true))
    .sort((a, b) => Number(a.status === "completed") - Number(b.status === "completed") || (a.status === "completed" ? b.due.localeCompare(a.due) : a.due.localeCompare(b.due)));

  const upcoming = learnerTasks.filter((t) => t.status !== "completed").sort((a, b) => a.due.localeCompare(b.due)).slice(0, 3);

  const cells = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const start = new Date(first);
    start.setDate(1 - first.getDay());
    return [...Array(42)].map((_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [month]);
  const rows = cells.slice(35).every((d) => d.getMonth() !== month.getMonth()) ? cells.slice(0, 35) : cells;

  function dotsFor(key: string) {
    const list = learnerTasks.filter((t) => t.due === key);
    const dots: string[] = [];
    if (list.some((t) => t.status === "todo" && t.type !== "Exam")) dots.push("bg-[#ef4444]");
    if (list.some((t) => t.type === "Exam" && t.status !== "completed")) dots.push("bg-[#1a5cff]");
    if (list.some((t) => t.status === "completed")) dots.push("bg-[#16a34a]");
    if (list.some((t) => t.status === "in_progress")) dots.push("bg-[#f59e0b]");
    return dots;
  }

  return (
    <SharedShell>
      <div>
        <Crumbs items={[{ label: "Learner Web", href: "/learn" }, { label: "My Tasks" }]} />
        <PageTitle title="My Tasks" subtitle={<span className="text-[#3d4b6b]">Stay on track with your learning activities.</span>} className="mt-2" />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_372px]">
        <section className={cn(CARD, "min-w-0 p-3 sm:p-4")}>
          <div className="flex flex-col gap-3 border-b border-[#eef2f8] sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-1 overflow-x-auto" role="tablist">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={cn("whitespace-nowrap border-b-[3px] px-4 py-3 text-[15px]", tab === t.id ? "border-[#1a5cff] font-semibold text-[#1a3fb8]" : "border-transparent text-[#3d4b6b] hover:text-[#0d1b52]")}
                >
                  {t.label} ({counts[t.id]})
                </button>
              ))}
            </div>
            <div ref={typeMenu} className="relative mb-2 sm:mb-0">
              <button
                type="button"
                onClick={() => setTypeOpen((o) => !o)}
                aria-expanded={typeOpen}
                aria-haspopup="listbox"
                className="flex h-10 items-center gap-2 rounded-md border border-[#cfd8e8] px-3 text-[15px] text-[#0d1b52] hover:border-[#1a5cff]"
              >
                <Filter className="h-4 w-4 fill-[#1a5cff] text-[#1a5cff]" />
                {type}
                <ChevronDown className="ml-4 h-4 w-4 text-[#3d4b6b]" />
              </button>
              {typeOpen && (
                <ul role="listbox" className="absolute right-0 z-20 mt-1 w-44 rounded-md border border-[#e3e9f5] bg-white py-1 shadow-lg">
                  {types.map((t) => (
                    <li key={t}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={type === t}
                        onClick={() => {
                          setType(t);
                          setTypeOpen(false);
                        }}
                        className="flex w-full items-center justify-between px-3 py-2 text-left text-sm text-[#1f2f5c] hover:bg-[#f3f7ff]"
                      >
                        {t}
                        {type === t && <Check className="h-4 w-4 text-[#1a5cff]" />}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {day && (
            <div className="mt-3 flex items-center gap-2 text-sm text-[#3d4b6b]">
              Showing tasks due {new Date(`${day}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
              <button type="button" onClick={() => setDay(null)} className="flex items-center gap-1 rounded-full bg-[#eef3fd] px-2.5 py-0.5 text-xs font-medium text-[#1a3fb8]">
                Clear <X className="h-3 w-3" />
              </button>
            </div>
          )}

          {visible.length === 0 ? (
            <p className="py-14 text-center text-sm text-[#4b5a7a]">No tasks match these filters.</p>
          ) : (
            <ul className="divide-y divide-[#eef2f8]">
              {visible.map((t) => (
                <TaskRow key={t.id} task={t} />
              ))}
            </ul>
          )}
        </section>

        <aside className="flex flex-col gap-5">
          <section className={cn(CARD, "p-5")}>
            <div className="flex items-center justify-between">
              <h2 className={cn("text-xl font-bold", NAVY)}>{month.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h2>
              <div className="flex overflow-hidden rounded-md border border-[#dbe5f7]">
                <button type="button" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="px-2.5 py-1.5 text-[#1a3fb8] hover:bg-[#eef3fd]">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button type="button" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="px-2.5 py-1.5 text-[#1a3fb8] hover:bg-[#eef3fd]">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-7 gap-y-1 text-center text-sm">
              {dayNames.map((d) => (
                <span key={d} className="py-1 text-[#3d4b6b]">
                  {d}
                </span>
              ))}
              {rows.map((d) => {
                const key = toKey(d);
                const inMonth = d.getMonth() === month.getMonth();
                const isToday = key === TASKS_TODAY;
                const selected = key === day;
                const dots = dotsFor(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setDay(selected ? null : key)}
                    aria-pressed={selected}
                    aria-label={`${d.toDateString()}${dots.length ? `, ${learnerTasks.filter((t) => t.due === key).length} task(s)` : ""}`}
                    className="flex flex-col items-center py-0.5"
                  >
                    <span
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-full",
                        isToday ? "bg-[#1a5cff] font-semibold text-white" : selected ? "bg-[#dbe5f7] font-semibold text-[#0d1b52]" : inMonth ? "text-[#0d1b52] hover:bg-[#eef3fd]" : "text-[#9aa6bd]",
                      )}
                    >
                      {d.getDate()}
                    </span>
                    <span className="flex h-1.5 gap-0.5">
                      {dots.map((c) => (
                        <span key={c} className={cn("h-1.5 w-1.5 rounded-full", c)} />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#3d4b6b]">
              {[
                ["bg-[#ef4444]", "Due date"],
                ["bg-[#1a5cff]", "Exam"],
                ["bg-[#16a34a]", "Completed"],
                ["bg-[#f59e0b]", "Other"],
              ].map(([c, l]) => (
                <span key={l} className="flex items-center gap-1.5">
                  <span className={cn("h-2 w-2 rounded-full", c)} />
                  {l}
                </span>
              ))}
            </div>
          </section>

          <section className={cn(CARD, "p-5")}>
            <h2 className={cn("text-xl font-bold", NAVY)}>Task Overview</h2>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <OverviewTile onClick={() => setTab("todo")} value={counts.todo} label="To Do" tone="bg-[#fdecec]" icon={<span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#fde0e0] text-[#ef4444]"><TypeIcon type="Assignment" /></span>} />
              <OverviewTile onClick={() => setTab("in_progress")} value={counts.in_progress} label="In Progress" tone="bg-[#fff6e0]" icon={<span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#fde9b8] text-[#f59e0b]"><Play className="h-5 w-5 fill-current" /></span>} />
              <OverviewTile onClick={() => setTab("completed")} value={counts.completed} label="Completed" tone="bg-[#e7f7ee]" icon={<CheckCircle2 className="h-10 w-10 fill-[#16a34a] text-white" />} />
              <OverviewTile onClick={() => setTab("all")} value={counts.all} label="Total Tasks" tone="bg-[#eaf1fd]" icon={<span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#dbe5f7] text-[#1a5cff]"><List className="h-5 w-5" strokeWidth={3} /></span>} />
            </div>
          </section>

          <section className={cn(CARD, "p-5")}>
            <div className="flex items-center justify-between">
              <h2 className={cn("text-xl font-bold", NAVY)}>Upcoming Deadlines</h2>
              <button type="button" onClick={() => { setTab("todo"); setDay(null); }} className="text-sm font-medium text-[#1a3fb8] underline">
                View All
              </button>
            </div>
            <ul className="mt-2 divide-y divide-[#eef2f8]">
              {upcoming.map((t) => (
                <li key={t.id}>
                  <Link href={t.href} className="flex items-center gap-3 py-2.5 hover:bg-[#f8faff]">
                    <span className={cn("flex h-10 w-10 flex-none items-center justify-center rounded-full", typeStyle[t.type].tile)}>
                      <TypeIcon type={t.type} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block truncate text-[15px] font-semibold", NAVY)}>{t.title}</span>
                      <span className="flex items-center justify-between gap-2 text-sm text-[#dc2626]">
                        <span className="flex items-center gap-1">
                          <CalendarDays className="h-3.5 w-3.5" />
                          {t.dueLabel}
                        </span>
                        <span>{t.daysLeft}</span>
                      </span>
                    </span>
                    <ChevronRight className="h-5 w-5 flex-none text-[#3d4b6b]" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </SharedShell>
  );
}

function TaskRow({ task: t }: { task: LearnerTask }) {
  const urgent = t.daysLeft && parseInt(t.daysLeft) <= 5;
  return (
    <li>
      <Link href={t.href} className="grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-1 py-3 hover:bg-[#f8faff] md:grid-cols-[48px_minmax(0,1fr)_110px_130px_110px_20px]">
        <span className={cn("flex h-12 w-12 items-center justify-center rounded-full", typeStyle[t.type].tile)}>
          <TypeIcon type={t.type} />
        </span>
        <span className="min-w-0">
          <span className={cn("block truncate text-[16px] font-semibold", NAVY)}>{t.title}</span>
          <span className="block truncate text-[15px] text-[#3d4b6b]">{t.course}</span>
        </span>
        <span className={cn("hidden justify-self-start rounded-md px-3 py-1 text-sm md:inline-flex", typeStyle[t.type].pill)}>{t.type}</span>
        <span className="hidden items-start gap-2 text-[15px] text-[#3d4b6b] md:flex">
          <CalendarDays className="mt-0.5 h-4 w-4 flex-none" />
          <span>
            {t.dueLabel}
            {t.daysLeft && <span className={cn("block text-sm", urgent ? "text-[#dc2626]" : "text-[#3d4b6b]")}>{t.daysLeft}</span>}
          </span>
        </span>
        <span className="justify-self-end md:justify-self-start">
          <StatusPill status={t.status} />
        </span>
        <ChevronRight className="hidden h-5 w-5 text-[#1a5cff] md:block" />
      </Link>
    </li>
  );
}

function OverviewTile({ value, label, tone, icon, onClick }: { value: number; label: string; tone: string; icon: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={cn("flex items-center gap-3 rounded-lg p-3 text-left transition-shadow hover:shadow", tone)}>
      {icon}
      <span>
        <span className={cn("block text-xl font-bold", NAVY)}>{value}</span>
        <span className="block text-sm text-[#3d4b6b]">{label}</span>
      </span>
    </button>
  );
}
