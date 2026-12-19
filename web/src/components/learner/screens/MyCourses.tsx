"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Check, CheckCircle2, ChevronDown, Clock, Filter, Headphones, Play, Search } from "lucide-react";
import { SharedShell } from "@/components/layout/SharedShell";
import { Avatar } from "@/components/common/Avatar";
import { learnerHref, registerDynamicCourses, type Course } from "@/lib/learner/catalog";
import { courseProgress, nextStep, type LearnerSnapshot } from "@/lib/learner/progress";
import { cn } from "@/lib/utils";
import { BookSolid } from "@/components/layout/learner/LearnerIcons";
import { CourseCover } from "../art";
import { CategoryGlyph } from "../categoryGlyphs";
import { BTN_PRIMARY, BTN_SOFT, CARD, Crumbs, NAVY, PageTitle } from "../kit";

type Tab = "all" | "In Progress" | "Completed" | "Not Started";

export function MyCourses({ snap, courses }: { snap: LearnerSnapshot; courses: Course[] }) {
  const [tab, setTab] = useState<Tab>("all");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All Categories");
  const [catOpen, setCatOpen] = useState(false);
  const catRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (courses?.length) {
      registerDynamicCourses(courses);
    }
  }, [courses]);

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t === "in-progress") setTab("In Progress");
    if (t === "completed") setTab("Completed");
    if (t === "not-started") setTab("Not Started");
  }, []);

  useEffect(() => {
    if (!catOpen) return;
    const close = (e: MouseEvent) => !catRef.current?.contains(e.target as Node) && setCatOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [catOpen]);

  // the categories these courses are really in
  const categories = useMemo(() => [...new Set(courses.map((c) => c.category))].sort(), [courses]);
  const rows = useMemo(() => courses.map((c) => ({ course: c, p: courseProgress(snap, c), next: nextStep(snap, c) })), [snap, courses]);
  const count = (s: Tab) => (s === "all" ? rows.length : rows.filter((r) => r.p.status === s).length);
  const q = query.trim().toLowerCase();
  const visible = rows
    .filter((r) => (tab === "all" ? true : r.p.status === tab))
    .filter((r) => (category === "All Categories" ? true : r.course.category === category))
    .filter((r) => !q || `${r.course.title} ${r.course.instructor.name} ${r.course.category}`.toLowerCase().includes(q));

  const tabs: { id: Tab; label: string }[] = [
    { id: "all", label: "All Courses" },
    { id: "In Progress", label: "In Progress" },
    { id: "Completed", label: "Completed" },
    { id: "Not Started", label: "Not Started" },
  ];

  return (
    <SharedShell>
      <div>
        <Crumbs items={[{ label: "Learner Web", href: "/learn" }, { label: "My Courses" }]} />
        <PageTitle title="My Courses" subtitle="Access your enrolled courses and continue your learning journey." className="mt-2" />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_284px]">
        <section className={cn(CARD, "min-w-0 p-3 sm:p-4")}>
          <div className="flex flex-col gap-3 border-b border-[#eef2f8] pb-0 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex overflow-x-auto" role="tablist">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={cn("whitespace-nowrap border-b-[3px] px-3 py-3 text-[15px]", tab === t.id ? "border-[#1a5cff] font-semibold text-[#1a3fb8]" : "border-transparent text-[#3d4b6b] hover:text-[#0d1b52]")}
                >
                  {t.label} ({count(t.id)})
                </button>
              ))}
            </div>
            <div className="mb-2 flex h-10 items-stretch self-start rounded-md border border-[#cfd8e8] lg:mb-0 lg:self-auto">
              <label className="relative flex items-center">
                <Search className="pointer-events-none absolute left-2.5 h-4 w-4 text-[#7a869f]" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search my courses..." aria-label="Search my courses" className="h-full w-36 rounded-l-md bg-transparent pl-8 pr-2 text-sm text-[#0d1b52] focus:outline-none" />
              </label>
              <div ref={catRef} className="relative flex border-l border-[#e3e9f5]">
                <button type="button" onClick={() => setCatOpen((o) => !o)} aria-expanded={catOpen} aria-haspopup="listbox" className="flex items-center gap-1.5 whitespace-nowrap px-2.5 text-xs text-[#1f2f5c]">
                  <Filter className="h-3.5 w-3.5 fill-[#1a5cff] text-[#1a5cff]" />
                  {category}
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                {catOpen && (
                  <ul role="listbox" className="absolute right-0 top-full z-20 mt-1 w-56 rounded-md border border-[#e3e9f5] bg-white py-1 shadow-lg">
                    {["All Categories", ...categories].map((c) => (
                      <li key={c}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={category === c}
                          onClick={() => {
                            setCategory(c);
                            setCatOpen(false);
                          }}
                          className="flex w-full items-center justify-between px-3 py-2 text-left text-sm text-[#1f2f5c] hover:bg-[#f3f7ff]"
                        >
                          {c}
                          {category === c && <Check className="h-4 w-4 text-[#1a5cff]" />}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>

          {visible.length === 0 ? (
            <p className="py-16 text-center text-sm text-[#4b5a7a]">No courses match your filters.</p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map(({ course, p, next }) => (
                <article key={course.id} className="flex flex-col overflow-hidden rounded-lg border border-[#e3e9f5]">
                  <Link href={learnerHref.course(course.id)} className="relative block">
                    <CourseCover art={course.cover} title={course.title} thumbnailFileId={course.thumbnailFileId} className="h-[140px]" />
                    <span
                      className={cn(
                        "absolute bottom-2 right-2 rounded-full px-3 py-0.5 text-xs font-medium",
                        p.status === "Not Started" ? "bg-[#5b6479] text-white" : "bg-[#16a34a] text-white",
                      )}
                    >
                      {p.status}
                    </span>
                  </Link>
                  <div className="flex flex-1 flex-col p-4">
                    <h2 className={cn("truncate text-[16px] font-bold tracking-tight", NAVY)} title={course.title}>{course.title}</h2>
                    <p className="mt-3 flex items-center gap-2 text-sm text-[#1f2f5c]">
                      <Avatar name={course.instructor.name} size="sm" />
                      {course.instructor.name}
                    </p>
                    <p className="mt-3 text-sm text-[#1f2f5c]">{p.percent}% complete</p>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#e5eaf2]">
                      <div className="h-full rounded-full bg-[#16a34a]" style={{ width: `${p.percent}%` }} />
                    </div>
                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <Link href={p.status === "Completed" ? learnerHref.path(course.id) : next.href} className={cn(BTN_PRIMARY, "h-11 whitespace-nowrap px-1 text-[14px]")}>
                        {p.status === "Completed" ? "Review Course" : p.status === "Not Started" ? "Start" : "Continue"}
                      </Link>
                      <Link href={learnerHref.course(course.id)} className={cn(BTN_SOFT, "h-11 whitespace-nowrap px-1 text-[14px]")}>
                        View Details
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <aside className="flex flex-col gap-5">
          <section className={cn(CARD, "p-4")}>
            <h2 className={cn("text-lg font-bold", NAVY)}>Course Overview</h2>
            <div className="mt-3 space-y-2">
              {[
                { id: "all" as Tab, value: count("all"), label: "Total Courses", tone: "bg-[#eef3fd]", icon: <BookSolid className="h-6 w-6 text-[#1a5cff]" /> },
                { id: "In Progress" as Tab, value: count("In Progress"), label: "In Progress", tone: "bg-[#eaf7ef]", icon: <Play className="h-6 w-6 fill-[#16a34a] text-[#16a34a]" /> },
                { id: "Completed" as Tab, value: count("Completed"), label: "Completed", tone: "bg-[#f1eefd]", icon: <CheckCircle2 className="h-7 w-7 fill-[#6d28d9] text-white" /> },
                { id: "Not Started" as Tab, value: count("Not Started"), label: "Not Started", tone: "bg-[#f1f3f7]", icon: <Clock className="h-7 w-7 fill-[#5b6479] text-white" /> },
              ].map((s) => (
                <button key={s.label} type="button" onClick={() => setTab(s.id)} aria-pressed={tab === s.id} className={cn("flex w-full items-center gap-4 rounded-lg p-3 text-left transition-shadow hover:shadow", s.tone, tab === s.id && "ring-2 ring-[#1a5cff]/40")}>
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/70">{s.icon}</span>
                  <span>
                    <span className={cn("block text-xl font-bold", NAVY)}>{s.value}</span>
                    <span className="block text-[15px] text-[#1f2f5c]">{s.label}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className={cn(CARD, "p-4")}>
            <h2 className={cn("text-xl font-bold", NAVY)}>Categories</h2>
            <ul className="mt-3 space-y-0.5">
              {["All Categories", ...categories].map((c) => {
                const n = c === "All Categories" ? rows.length : rows.filter((r) => r.course.category === c).length;
                return (
                  <li key={c}>
                    <button type="button" onClick={() => setCategory(c)} aria-pressed={category === c} className={cn("flex w-full items-center gap-3 rounded-md px-2.5 py-[7px] text-left text-[15px] font-medium text-[#16245a] transition-colors", category === c ? "bg-[#eaf1ff] text-[#0d1b52]" : "hover:bg-[#f5f8ff]")}>
                      <CategoryGlyph category={c} />
                      <span className="flex-1">{c}</span>
                      <span className="tabular-nums text-[#1f2f5c]">{n}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className={cn(CARD, "p-4")}>
            <h2 className={cn("text-xl font-bold", NAVY)}>Need Help?</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-[#3d4b6b]">If you have any questions about your courses, feel free to contact our support team.</p>
            <Link href="/help" className="mt-5 flex h-12 w-full items-center justify-center gap-2.5 rounded-lg border border-[#d6e2fb] bg-[#eef3fd] text-[15px] font-semibold text-[#1a3fb8] transition-colors hover:bg-[#e2eafc]">
              <Headphones className="h-5 w-5 text-[#1a5cff]" strokeWidth={2.4} />
              Contact Support
            </Link>
          </section>
        </aside>
      </div>
    </SharedShell>
  );
}
