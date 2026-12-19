"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  BarChart3,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Eye,
  FileText,
  Frown,
  Globe,
  Info,
  LayoutGrid,
  Lightbulb,
  Meh,
  MessageSquareMore,
  MoreHorizontal,
  Pencil,
  PieChart,
  Plus,
  Search,
  Send,
  Smile,
  Star,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import { Detail, Empty, Footer, MenuItem, ModalShell, Pages, PrimaryButton, QuoteHero, Select } from "@/components/org-admin/ui";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import {
  AUDIENCES,
  DAY_MS,
  FEEDBACK_CATEGORIES,
  FEEDBACK_NOW,
  RATE_GRACE_DAYS,
  SURVEY_STATUSES,
  SURVEY_TYPES,
  TODAY_ISO,
  TREND_MONTHS,
  type FeedbackCategory,
  type FeedbackUpdate,
  type FeedbackUpdateKind,
  type RatedItem,
  type Survey,
  type SurveyStatus,
  type SurveyType,
} from "@/lib/data/orgFeedback";
import { cn } from "@/lib/utils";

const FOOTER: [string, string] = ["People develop people. Together.", "Learn · Grow · Perform"];
const ALL_AUDIENCES = "All Audiences";
const ALL_TYPES = "All Types";
const ALL_STATUSES = "All Statuses";
const PAGE_SIZE = 8;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const AUDIENCE_SIZE: Record<string, number> = { "All Employees": 860, Managers: 82, "New Hires": 24, "Sales & Marketing": 150, Technology: 120, Operations: 110 };
const CURRENT_MONTH = TREND_MONTHS[TREND_MONTHS.length - 1].key;
const PREVIOUS_MONTH = TREND_MONTHS[TREND_MONTHS.length - 2].key;

const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const fmt = (n: number) => n.toLocaleString("en-US");
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
const dateMs = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, 12).getTime();
};
const isoOf = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const daysUntil = (iso: string) => Math.round((dateMs(iso) - dateMs(TODAY_ISO)) / DAY_MS);
const fmtDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${String(d).padStart(2, "0")}, ${y}`;
};
function fmtWhen(ms: number) {
  const age = FEEDBACK_NOW - ms;
  if (age < 60_000) return "Just now";
  if (age < 3600_000) return `${Math.floor(age / 60_000)} min ago`;
  if (age < 3.17 * 3600_000) return `${Math.floor(age / 3600_000)} hour${age >= 2 * 3600_000 ? "s" : ""} ago`;
  const d = new Date(ms);
  const h = d.getHours() % 12 || 12;
  return `${fmtDate(isoOf(ms))} ${String(h).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")} ${d.getHours() < 12 ? "AM" : "PM"}`;
}

const CATEGORY_COLOR: Record<FeedbackCategory, string> = {
  "Course Feedback": "#2f7bf6",
  "Trainer Review": "#1fae6b",
  "Program Evaluation": "#f6b23a",
  "General Feedback": "#a159f2",
  "Pulse Survey": "#f2667a",
};

const STATUS_PILL: Record<SurveyStatus, { cls: string; icon: ReactNode }> = {
  Active: { cls: "border-[#c6efd5] bg-[#eafaf0] text-[#15803d]", icon: <CheckCircle2 className="h-3.5 w-3.5 fill-[#16a34a] text-white" /> },
  "Closing Soon": { cls: "border-[#fde3b0] bg-[#fff7e6] text-[#b45309]", icon: <Clock className="h-3.5 w-3.5 fill-[#f59e0b] text-white" /> },
  Scheduled: { cls: "border-[#cfe0fd] bg-[#eef4ff] text-[#1a5cff]", icon: <Info className="h-3.5 w-3.5 fill-[#1a5cff] text-white" /> },
  Draft: { cls: "border-[#fecdd3] bg-[#fff1f2] text-[#be123c]", icon: <XCircle className="h-3.5 w-3.5 fill-[#e11d48] text-white" /> },
  Completed: { cls: "border-slate-200 bg-slate-50 text-slate-500", icon: <CheckCircle2 className="h-3.5 w-3.5 fill-slate-400 text-white" /> },
};

const UPDATE_ICON: Record<FeedbackUpdateKind, ReactNode> = {
  positive: <Smile className="h-5 w-5 fill-[#22b573] text-white" />,
  star: <Star className="h-5 w-5 fill-[#f6b23a] text-[#f6b23a]" />,
  doc: <FileText className="h-5 w-5 fill-[#1d4ed8] text-white" />,
  neutral: <Meh className="h-5 w-5 fill-[#f6b23a] text-white" />,
  negative: <Frown className="h-5 w-5 fill-[#ef4444] text-white" />,
  info: <Info className="h-5 w-5 fill-[#1d4ed8] text-white" />,
};

type Modal =
  | { kind: "create" }
  | { kind: "edit"; id: string }
  | { kind: "view"; id: string }
  | { kind: "delete"; id: string }
  | { kind: "types" }
  | { kind: "updates" }
  | { kind: "courses" }
  | { kind: "trainers" }
  | { kind: "review" }
  | { kind: "improve" }
  | { kind: "rates" }
  | null;

interface RatedRow { item: RatedItem; avg: number; count: number }

export function OrgFeedbackScreen() {
  const [surveys, setSurveys, s1, r1] = usePlatformCollection<Survey>("org.feedbackSurveys");
  const [courses, setCourses, s2, r2] = usePlatformCollection<RatedItem>("org.feedbackCourses");
  const [trainers, , s3, r3] = usePlatformCollection<RatedItem>("org.feedbackTrainers");
  const [updates, setUpdates, s4, r4] = usePlatformCollection<FeedbackUpdate>("org.feedbackUpdates");
  const status = combineStatus(s1, s2, s3, s4);

  const [search, setSearch] = useState("");
  const [audience, setAudience] = useState<string>(ALL_AUDIENCES);
  const [type, setType] = useState<string>(ALL_TYPES);
  const [statusFilter, setStatusFilter] = useState<string>(ALL_STATUSES);
  const [category, setCategory] = useState<FeedbackCategory | null>(null);
  const [trendRange, setTrendRange] = useState("Last 6 Months");
  const [page, setPage] = useState(1);
  const [menu, setMenu] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => setPage(1), [search, audience, type, statusFilter, category]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !(e.target as HTMLElement).closest(`[data-menu="${menu}"]`) && setMenu(null);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  const hasFilters = !!search.trim() || audience !== ALL_AUDIENCES || type !== ALL_TYPES || statusFilter !== ALL_STATUSES || category !== null;
  const resetFilters = () => {
    setSearch("");
    setAudience(ALL_AUDIENCES);
    setType(ALL_TYPES);
    setStatusFilter(ALL_STATUSES);
    setCategory(null);
  };

  // every widget is built from these surveys
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return surveys.filter((s) => {
      if (audience !== ALL_AUDIENCES && s.audience !== audience) return false;
      if (type !== ALL_TYPES && s.type !== type) return false;
      if (statusFilter !== ALL_STATUSES && s.status !== statusFilter) return false;
      if (category && !s.byCategory[category]) return false;
      return !q || `${s.name} ${s.type} ${s.audience}`.toLowerCase().includes(q);
    });
  }, [surveys, search, audience, type, statusFilter, category]);
  const visibleIds = useMemo(() => new Set(visible.map((s) => s.id)), [visible]);

  const rate = (items: RatedItem[]): RatedRow[] =>
    items
      .map((item) => {
        const src = Object.entries(item.sources).filter(([sid]) => visibleIds.has(sid)).map(([, v]) => v);
        const count = src.reduce((s, v) => s + v.count, 0);
        return { item, count, avg: count ? src.reduce((s, v) => s + v.sum, 0) / count : 0 };
      })
      .filter((r) => r.count > 0)
      .sort((a, b) => b.avg - a.avg || b.count - a.count);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const courseRows = useMemo(() => rate(courses), [courses, visibleIds]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const trainerRows = useMemo(() => rate(trainers), [trainers, visibleIds]);

  const months = useMemo(
    () =>
      TREND_MONTHS.map(({ key, label }) => {
        const r = visible.reduce((s, x) => s + (x.monthly[key]?.[0] ?? 0), 0);
        const inv = visible.reduce((s, x) => s + (x.monthly[key]?.[1] ?? 0), 0);
        return { key, label, responses: r, rate: inv ? (r / inv) * 100 : null };
      }),
    [visible],
  );

  const kpi = useMemo(() => {
    const ratingOf = (items: RatedItem[], prev: boolean) => {
      let c = 0;
      let s = 0;
      for (const it of items) for (const [sid, v] of Object.entries(it.sources)) if (visibleIds.has(sid)) { c += prev ? v.prevCount : v.count; s += prev ? v.prevSum : v.sum; }
      return c ? s / c : null;
    };
    const responses = visible.reduce((s, x) => s + x.responses, 0);
    const rateBase = visible.filter((x) => daysUntil(x.launchedOn) <= -RATE_GRACE_DAYS);
    const invited = rateBase.reduce((s, x) => s + x.invited, 0);
    const now = months.find((m) => m.key === CURRENT_MONTH);
    const prev = months.find((m) => m.key === PREVIOUS_MONTH);
    const active = visible.filter((x) => x.status === "Active" || x.status === "Closing Soon");
    const pending = visible.reduce((s, x) => s + x.pendingReview, 0);
    const prevPending = visible.reduce((s, x) => s + x.prevPendingReview, 0);
    const course = ratingOf(courses, false);
    const coursePrev = ratingOf(courses, true);
    const trainer = ratingOf(trainers, false);
    const trainerPrev = ratingOf(trainers, true);
    const r1d = (v: number | null) => (v === null ? null : Math.round(v * 10) / 10);
    return {
      responses,
      responsesTrend: prev?.responses ? Math.round(((now!.responses - prev.responses) / prev.responses) * 100) : 0,
      active: active.length,
      closing: active.filter((x) => daysUntil(x.dueDate) >= 0 && daysUntil(x.dueDate) <= 30).length,
      course: r1d(course),
      courseTrend: course !== null && coursePrev !== null ? +(r1d(course)! - r1d(coursePrev)!).toFixed(1) : 0,
      trainer: r1d(trainer),
      trainerTrend: trainer !== null && trainerPrev !== null ? +(r1d(trainer)! - r1d(trainerPrev)!).toFixed(1) : 0,
      pending,
      pendingTrend: prevPending ? Math.round(((pending - prevPending) / prevPending) * 100) : 0,
      rate: invited ? Math.round((rateBase.reduce((s, x) => s + x.responses, 0) / invited) * 100) : null,
      rateTrend: now?.rate !== null && now?.rate !== undefined && prev?.rate !== null && prev?.rate !== undefined ? Math.round(now.rate) - Math.round(prev.rate) : 0,
    };
  }, [visible, visibleIds, months, courses, trainers]);

  const distribution = useMemo(() => {
    const rows = FEEDBACK_CATEGORIES.map((c) => ({ key: c, color: CATEGORY_COLOR[c], value: visible.reduce((s, x) => s + (x.byCategory[c] ?? 0), 0) }));
    return { rows, total: rows.reduce((s, r) => s + r.value, 0) };
  }, [visible]);

  const feed = useMemo(() => updates.filter((u) => (u.surveyId ? visibleIds.has(u.surveyId) : !hasFilters)).sort((a, b) => b.at - a.at), [updates, visibleIds, hasFilters]);

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = visible.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  /* ---------------- mutations ---------------- */

  const log = (text: string, kind: FeedbackUpdateKind, surveyId: string | null) =>
    setUpdates((list) => [{ id: uid("fu"), text, kind, surveyId, at: Math.max(FEEDBACK_NOW, ...list.map((u) => u.at)) + 60_000 }, ...list]);
  const patch = (id: string, p: Partial<Survey>) => setSurveys((list) => list.map((s) => (s.id === id ? { ...s, ...p } : s)));

  const publish = (s: Survey) => {
    patch(s.id, { status: "Active", launchedOn: s.launchedOn > TODAY_ISO || s.status === "Draft" ? TODAY_ISO : s.launchedOn, invited: s.invited || AUDIENCE_SIZE[s.audience] || 0 });
    log(`${s.name} launched to ${fmt(AUDIENCE_SIZE[s.audience] ?? 0)} ${s.audience === "All Employees" ? "employees" : s.audience.toLowerCase()}`, "info", s.id);
    setToast(`${s.name} is live.`);
  };
  const close = (s: Survey) => {
    patch(s.id, { status: "Completed", dueDate: s.dueDate > TODAY_ISO ? TODAY_ISO : s.dueDate });
    log(`${s.name} closed with ${fmt(s.responses)} responses`, "doc", s.id);
    setToast(`${s.name} closed.`);
  };
  const remind = (s: Survey) => {
    const outstanding = Math.max(0, s.invited - s.responses);
    if (!outstanding) return setToast("Everyone invited has already responded.");
    log(`Reminder sent to ${fmt(outstanding)} people for ${s.name}`, "info", s.id);
    setToast(`Reminder sent to ${fmt(outstanding)} people who haven't responded.`);
  };
  const duplicate = (s: Survey) => {
    let name = `${s.name} (Copy)`;
    for (let n = 2; surveys.some((x) => x.name === name); n++) name = `${s.name} (Copy ${n})`;
    const copy: Survey = { ...s, id: uid("sv"), name, status: "Draft", launchedOn: isoOf(dateMs(TODAY_ISO) + 7 * DAY_MS), dueDate: isoOf(dateMs(TODAY_ISO) + 37 * DAY_MS), responses: 0, invited: 0, scoreSum: 0, byCategory: {}, monthly: {}, pendingReview: 0, prevPendingReview: 0 };
    setSurveys((list) => [copy, ...list]);
    log(`${name} created as a draft`, "doc", copy.id);
    setToast(`${name} saved as a draft.`);
  };
  const markReviewed = (s: Survey) => {
    if (!s.pendingReview) return;
    patch(s.id, { pendingReview: 0 });
    log(`${s.pendingReview} responses reviewed for ${s.name}`, "positive", s.id);
    setToast(`${s.pendingReview} responses marked as reviewed.`);
  };
  const requestImprovement = (row: RatedRow) => {
    setCourses((list) => list.map((c) => (c.id === row.item.id ? { ...c, flaggedAt: FEEDBACK_NOW } : c)));
    log(`Improvement requested for ${row.item.name} (rated ${row.avg.toFixed(1)})`, "negative", null);
    setToast(`Course owner notified to improve ${row.item.name}.`);
  };
  const exportReport = () => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [
      `Feedback report (${fmtDate(TODAY_ISO)})${hasFilters ? " — filtered" : ""}`,
      `Total responses,${kpi.responses}`, `Active surveys,${kpi.active}`, `Average course rating,${kpi.course ?? "-"}`, `Trainer satisfaction,${kpi.trainer ?? "-"}`, `Pending reviews,${kpi.pending}`, `Response rate,${kpi.rate ?? "-"}%`, "",
      "Survey,Audience,Type,Status,Responses,Invited,Avg score,Pending review,Due date",
      ...visible.map((s) => [s.name, s.audience, s.type, s.status, s.responses, s.invited, s.responses ? (s.scoreSum / s.responses).toFixed(1) : "", s.pendingReview, s.dueDate].map(esc).join(",")),
      "", "Course,Avg rating,Ratings", ...courseRows.map((r) => [r.item.name, r.avg.toFixed(1), r.count].map(esc).join(",")),
      "", "Trainer,Avg rating,Ratings", ...trainerRows.map((r) => [r.item.name, r.avg.toFixed(1), r.count].map(esc).join(",")),
    ];
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "feedback-report.csv";
    a.click();
    URL.revokeObjectURL(url);
    setToast(`Feedback report downloaded (${visible.length} surveys).`);
  };

  const shell = (children: ReactNode) => (
    <AppShell screenLabel="Screen 15" sidebarFooter={FOOTER} showHeaderTitle={false} searchPlaceholder="Search for employees, courses, trainers, or anything...">
      {children}
    </AppShell>
  );

  if (status !== "ready") return shell(<PlatformDataState status={status} onRetry={() => { void r1(); void r2(); void r3(); void r4(); }} />);

  const viewing = modal?.kind === "view" ? surveys.find((s) => s.id === modal.id) : undefined;
  const chartMonths = trendRange === "Last 3 Months" ? months.slice(-3) : months;
  const toggleStatus = (v: string) => setStatusFilter((s) => (s === v ? ALL_STATUSES : v));

  return shell(
    <>
      <QuoteHero
        breadcrumb="Organization Admin / HR-L&D — Screen 15"
        title="Feedback & Surveys"
        description="Manage learner feedback, post-training surveys, course ratings, trainer reviews, and improvement insights across the organization."
        stats={[
          { icon: <Building2 className="h-4 w-4" />, label: "Acme Corp" },
          { icon: <Users className="h-4 w-4" />, label: "860 employees", href: "/employees" },
          { icon: <LayoutGrid className="h-4 w-4" />, label: "12 departments", href: "/departments" },
          { icon: <Globe className="h-4 w-4" />, label: "A feedback-driven culture builds better learning experiences" },
        ]}
        tagline={"Listen\nLearn\nImprove\nStronger People\nBrighter Tomorrow"}
        backdrop="alpine"
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi icon={<MessageSquareMore className="h-6 w-6 fill-[#1d4ed8] text-white" strokeWidth={1.6} />} tone="bg-[#e9f1ff]" label="Total Feedback Responses" value={fmt(kpi.responses)} trend={kpi.responsesTrend} trendText="% vs. last month" onClick={() => document.getElementById("survey-directory")?.scrollIntoView({ behavior: "smooth", block: "start" })} />
        <Kpi icon={<FileText className="h-6 w-6 fill-[#16a34a] text-white" strokeWidth={1.6} />} tone="bg-[#e2f6ee]" label="Active Surveys" value={String(kpi.active)} sub={`${kpi.closing} closing within 30 days`} onClick={() => toggleStatus("Active")} />
        <Kpi icon={<Star className="h-7 w-7 fill-[#f6b23a] text-[#f6b23a]" />} tone="bg-[#fff6e5]" label="Average Course Rating" value={kpi.course === null ? "—" : `${kpi.course.toFixed(1)} / 5`} trend={kpi.courseTrend} decimals trendText=" vs. last month" onClick={() => setModal({ kind: "courses" })} />
        <Kpi icon={<Users className="h-6 w-6 fill-[#1d4ed8] text-[#1d4ed8]" />} tone="bg-[#e9f1ff]" label="Trainer Satisfaction" value={kpi.trainer === null ? "—" : `${kpi.trainer.toFixed(1)} / 5`} trend={kpi.trainerTrend} decimals trendText=" vs. last month" onClick={() => setModal({ kind: "trainers" })} />
        <Kpi icon={<Clock className="h-6 w-6 fill-[#ef4444] text-white" strokeWidth={2.2} />} tone="bg-[#fff1f1]" label="Pending Reviews" value={fmt(kpi.pending)} trend={kpi.pendingTrend} trendText="% vs. last month" badUp onClick={() => setModal({ kind: "review" })} />
        <Kpi icon={<PieChart className="h-6 w-6 fill-[#22b573] text-white" strokeWidth={1.6} />} tone="bg-[#e2f6ee]" label="Response Rate" value={kpi.rate === null ? "—" : `${kpi.rate}%`} trend={kpi.rateTrend} trendText="% vs. last month" onClick={() => setModal({ kind: "rates" })} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* DIRECTORY */}
        <section id="survey-directory" className="min-w-0 scroll-mt-20 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="flex flex-col gap-3 p-4 pb-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[17px] font-bold text-[#0f2a6b]">Survey &amp; Feedback Directory</h2>
                <p className="text-[12px] text-[#3b5998]">View and manage all surveys and feedback initiatives across the organization.</p>
              </div>
              <button type="button" onClick={() => setModal({ kind: "create" })} className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1a5cff] px-4 text-[12.5px] font-medium text-white shadow-sm hover:bg-[#1450e6]"><Plus className="h-[18px] w-[18px]" strokeWidth={2.4} />Create Survey</button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[160px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" strokeWidth={2.4} />
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search survey name..." className="h-9 w-full rounded-lg border border-slate-200 bg-[#f8fbff] pl-9 pr-3 text-[12.5px] placeholder:text-slate-500 focus:border-[#1a5cff] focus:outline-none" />
              </div>
              <Select value={audience} onChange={setAudience} options={[ALL_AUDIENCES, ...AUDIENCES]} label="Audience" className="w-[140px]" />
              <Select value={type} onChange={setType} options={[ALL_TYPES, ...SURVEY_TYPES]} label="Type" className="w-[140px]" />
              <Select value={statusFilter} onChange={setStatusFilter} options={[ALL_STATUSES, ...SURVEY_STATUSES]} label="Status" className="w-[130px]" />
              {hasFilters && <button type="button" onClick={resetFilters} className="h-9 rounded-lg bg-[#eef4ff] px-3 text-[12.5px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Reset</button>}
            </div>
            {category && (
              <div className="text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef4ff] py-1 pl-2.5 pr-2 font-semibold text-[#1a5cff]">
                  Collecting {category}
                  <button type="button" aria-label="Remove feedback type filter" onClick={() => setCategory(null)} className="rounded-full px-1 hover:bg-[#dbe7ff]">×</button>
                </span>
              </div>
            )}
          </div>

          <div className="mx-4 overflow-x-auto rounded-lg border border-[#e3eaf5]">
            <table className="w-full min-w-[720px] text-[11.5px]">
              <thead>
                <tr className="whitespace-nowrap bg-[#eef4ff] text-left text-[11.5px] font-semibold text-[#0f2a6b]">
                  <th className="min-w-[165px] py-2.5 pl-3 pr-2">Survey Name</th>
                  <th className="px-2 py-2.5">Audience</th>
                  <th className="px-2 py-2.5">Type</th>
                  <th className="px-2 py-2.5">Responses</th>
                  <th className="px-2 py-2.5">Avg Score</th>
                  <th className="px-2 py-2.5">Status</th>
                  <th className="px-2 py-2.5">Due Date</th>
                  <th className="px-2 py-2.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8eef7] text-[#1e3a6e]">
                {pageRows.map((s) => {
                  const pill = STATUS_PILL[s.status];
                  return (
                    <tr key={s.id} className="hover:bg-[#f8fbff]">
                      <td className="py-2.5 pl-3 pr-2"><button type="button" onClick={() => setModal({ kind: "view", id: s.id })} className="text-left leading-snug hover:text-[#1a5cff]">{s.name}</button></td>
                      <td className="whitespace-nowrap px-2 py-2.5"><button type="button" onClick={() => setAudience(s.audience)} className="text-left hover:text-[#1a5cff]">{s.audience}</button></td>
                      <td className="px-2 py-2.5"><button type="button" onClick={() => setType(s.type)} className="text-left leading-snug hover:text-[#1a5cff]">{s.type}</button></td>
                      <td className="px-2 py-2.5">{fmt(s.responses)}</td>
                      <td className="px-2 py-2.5">{s.responses ? <span className="inline-flex items-center gap-1.5"><Star className="h-3.5 w-3.5 fill-[#f6b23a] text-[#f6b23a]" />{(s.scoreSum / s.responses).toFixed(1)}</span> : <span className="text-slate-400">—</span>}</td>
                      <td className="px-2 py-2.5"><button type="button" onClick={() => toggleStatus(s.status)} className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-1 text-[11px] font-medium", pill.cls)}>{pill.icon}{s.status}</button></td>
                      <td className="whitespace-nowrap px-2 py-2.5">{fmtDate(s.dueDate)}</td>
                      <td className="px-2 py-2.5 text-center">
                        <div className="relative inline-block" data-menu={s.id}>
                          <button type="button" aria-label={`Actions for ${s.name}`} onClick={() => setMenu((m) => (m === s.id ? null : s.id))} className="rounded-md p-1 text-[#1a5cff] hover:bg-[#eef4ff]"><MoreHorizontal className="h-5 w-5" strokeWidth={2.6} /></button>
                          {menu === s.id && (
                            <div role="menu" className="absolute right-0 top-7 z-30 w-48 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-left shadow-lg">
                              <MenuItem icon={<Eye className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "view", id: s.id }); }}>View results</MenuItem>
                              {(s.status === "Draft" || s.status === "Scheduled") && <MenuItem icon={<Send className="h-4 w-4" />} onClick={() => { setMenu(null); publish(s); }}>Launch now</MenuItem>}
                              {(s.status === "Active" || s.status === "Closing Soon") && <MenuItem icon={<Send className="h-4 w-4" />} onClick={() => { setMenu(null); remind(s); }}>Send reminder</MenuItem>}
                              {(s.status === "Active" || s.status === "Closing Soon") && <MenuItem icon={<CheckCircle2 className="h-4 w-4" />} onClick={() => { setMenu(null); close(s); }}>Close survey</MenuItem>}
                              <MenuItem icon={<Pencil className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "edit", id: s.id }); }}>Edit</MenuItem>
                              <MenuItem icon={<Copy className="h-4 w-4" />} onClick={() => { setMenu(null); duplicate(s); }}>Duplicate</MenuItem>
                              <div className="my-1 border-t border-slate-100" />
                              <MenuItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "delete", id: s.id }); }}>Delete</MenuItem>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!pageRows.length && <tr><td colSpan={8} className="px-4 py-10 text-center text-[12.5px] text-slate-500">No surveys match these filters. <button type="button" onClick={resetFilters} className="font-semibold text-[#1a5cff] hover:underline">Reset filters</button></td></tr>}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[12px] text-[#3b5998]">
            <span>Showing {visible.length ? (safePage - 1) * PAGE_SIZE + 1 : 0}–{Math.min(safePage * PAGE_SIZE, visible.length)} of {visible.length} survey{visible.length === 1 ? "" : "s"}</span>
            <Pages page={safePage} total={totalPages} onChange={setPage} />
          </div>
        </section>

        {/* RIGHT COLUMN */}
        <div className="flex min-w-0 flex-col gap-4">
          <Card title="Feedback Type Distribution" action="View Details" onAction={() => setModal({ kind: "types" })}>
            {/* the ring always renders; with nothing in view it is an empty track showing 0 */}
            <div className="flex items-center gap-4 py-1">
                <TypeDonut rows={distribution.rows} total={distribution.total} active={category} onSelect={(c) => setCategory((x) => (x === c ? null : c))} />
                <ul className="min-w-0 flex-1 space-y-2">
                  {distribution.rows.map((r) => (
                    <li key={r.key}>
                      <button type="button" onClick={() => setCategory((x) => (x === r.key ? null : r.key))} className={cn("flex w-full items-start gap-2.5 rounded-md px-1 py-0.5 text-left hover:bg-slate-50", category === r.key && "bg-[#eef4ff]", category && category !== r.key && "opacity-50")}>
                        <span className="mt-0.5 h-3.5 w-3.5 flex-none rounded-full" style={{ background: r.color }} />
                        <span className="leading-tight"><span className="block text-[11.5px] text-[#3b5998]">{r.key}</span><span className="block text-[12px] font-bold text-[#0f2a6b]">{pct(r.value, distribution.total)}% ({fmt(r.value)})</span></span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            {!distribution.total && <p className="mt-1 text-center text-[11px] text-slate-500">No responses match the current filters.</p>}
          </Card>

          <Card title="Recent Feedback Updates" action="View All" onAction={() => setModal({ kind: "updates" })}>
            {feed.length ? <ul className="divide-y divide-slate-100">{feed.slice(0, 5).map((u) => <UpdateRow key={u.id} u={u} onClick={() => u.surveyId && surveys.some((s) => s.id === u.surveyId) && setModal({ kind: "view", id: u.surveyId })} />)}</ul> : <Empty>No updates for these surveys.</Empty>}
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card title="Top Rated Courses" action="View All" onAction={() => setModal({ kind: "courses" })}>
          <RatedTable rows={courseRows.slice(0, 5)} nameLabel="Course Name" empty="No course ratings in this view." />
        </Card>
        <Card title="Trainer Feedback Summary" action="View All" onAction={() => setModal({ kind: "trainers" })}>
          <RatedTable rows={trainerRows.slice(0, 5)} nameLabel="Trainer Name" empty="No trainer ratings in this view." />
        </Card>
        <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="whitespace-nowrap text-[16px] font-extrabold tracking-tight text-[#1d3fd6]">Response Trend</h2>
            <Select value={trendRange} onChange={setTrendRange} options={["Last 3 Months", "Last 6 Months"]} label="Trend range" className="w-[114px] flex-none [&_select]:pr-6 [&_select]:text-[11.5px]" />
          </div>
          <TrendChart rows={chartMonths} />
        </section>
        <Card title="Quick Actions">
          <div className="flex flex-col gap-2">
            <QuickRow icon={<Plus className="h-6 w-6 text-[#1d4ed8]" strokeWidth={2.6} />} title="Create Survey" sub="Build and launch a new survey" onClick={() => setModal({ kind: "create" })} />
            <QuickRow icon={<FileText className="h-6 w-6 fill-[#1d4ed8] text-white" strokeWidth={1.6} />} title="Review Responses" sub="Analyze feedback and insights" onClick={() => setModal({ kind: "review" })} badge={kpi.pending} />
            <QuickRow icon={<BarChart3 className="h-6 w-6 text-[#1d4ed8]" strokeWidth={3} />} title="Export Feedback Report" sub="Download detailed report" onClick={exportReport} />
            <QuickRow icon={<Lightbulb className="h-6 w-6 fill-[#f6b23a] text-[#d97706]" strokeWidth={1.6} />} title="Improve Course Content" sub="Act on feedback and make changes" onClick={() => setModal({ kind: "improve" })} />
          </div>
        </Card>
      </div>

      {/* ---------------- modals ---------------- */}

      {viewing && (
        <ModalShell title={viewing.name} subtitle={`${viewing.type} · ${viewing.audience} · ${viewing.status}`} onClose={() => setModal(null)}>
          <p className="mb-3 text-[12.5px] text-slate-600">{viewing.description}</p>
          <dl className="mb-4 grid grid-cols-3 gap-3 text-xs">
            <Detail label="Responses" value={`${fmt(viewing.responses)} of ${fmt(viewing.invited)}`} />
            <Detail label="Response rate" value={viewing.invited ? `${pct(viewing.responses, viewing.invited)}%` : "—"} />
            <Detail label="Avg score" value={viewing.responses ? `${(viewing.scoreSum / viewing.responses).toFixed(1)} / 5` : "—"} />
            <Detail label="Launched" value={fmtDate(viewing.launchedOn)} />
            <Detail label="Due" value={fmtDate(viewing.dueDate)} />
            <Detail label="Pending review" value={String(viewing.pendingReview)} />
          </dl>
          {viewing.responses > 0 && (
            <ul className="space-y-2">
              {FEEDBACK_CATEGORIES.filter((c) => viewing.byCategory[c]).map((c) => (
                <li key={c}>
                  <div className="mb-0.5 flex justify-between text-[12px]"><span className="text-[#0f2a6b]">{c}</span><span className="text-slate-500">{fmt(viewing.byCategory[c]!)} ({pct(viewing.byCategory[c]!, viewing.responses)}%)</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${pct(viewing.byCategory[c]!, viewing.responses)}%`, background: CATEGORY_COLOR[c] }} /></div>
                </li>
              ))}
            </ul>
          )}
          <Footer>
            {viewing.pendingReview > 0 && <button type="button" onClick={() => markReviewed(viewing)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><CheckCircle2 className="h-3.5 w-3.5" />Mark {viewing.pendingReview} reviewed</button>}
            {(viewing.status === "Active" || viewing.status === "Closing Soon") ? <PrimaryButton onClick={() => remind(viewing)}><Send className="h-3.5 w-3.5" />Send reminder</PrimaryButton> : <PrimaryButton onClick={() => setModal(null)}>Done</PrimaryButton>}
          </Footer>
        </ModalShell>
      )}

      {(modal?.kind === "create" || modal?.kind === "edit") && (
        <SurveyForm
          existing={modal.kind === "edit" ? surveys.find((s) => s.id === modal.id) : undefined}
          names={surveys.map((s) => s.name)}
          onClose={() => setModal(null)}
          onSave={(draft, id) => {
            if (id) {
              patch(id, draft);
              log(`${draft.name} updated`, "doc", id);
              setToast(`${draft.name} updated.`);
            } else {
              const live = draft.status === "Active";
              const s: Survey = { id: uid("sv"), name: draft.name!, audience: draft.audience!, type: draft.type!, status: draft.status!, launchedOn: draft.launchedOn!, dueDate: draft.dueDate!, description: draft.description ?? "", responses: 0, invited: live ? AUDIENCE_SIZE[draft.audience!] ?? 0 : 0, scoreSum: 0, byCategory: {}, monthly: {}, pendingReview: 0, prevPendingReview: 0 };
              setSurveys((list) => [s, ...list]);
              log(live ? `${s.name} launched to ${fmt(s.invited)} people` : s.status === "Scheduled" ? `${s.name} scheduled for ${fmtDate(s.launchedOn)}` : `${s.name} saved as a draft`, live ? "info" : "doc", s.id);
              setToast(live ? `${s.name} sent to ${fmt(s.invited)} people.` : s.status === "Scheduled" ? `${s.name} will launch on ${fmtDate(s.launchedOn)}.` : `${s.name} saved as a draft.`);
            }
            setModal(null);
          }}
        />
      )}

      {modal?.kind === "delete" && (() => {
        const s = surveys.find((x) => x.id === modal.id);
        if (!s) return null;
        return (
          <ModalShell title={`Delete ${s.name}?`} onClose={() => setModal(null)}>
            <p className="text-sm text-slate-600">{s.responses ? `Its ${fmt(s.responses)} responses and the ratings they gave courses and trainers are removed from every report.` : "The survey has no responses yet."} Close it instead to keep the results.</p>
            <Footer>
              <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
              <button type="button" onClick={() => { setSurveys((list) => list.filter((x) => x.id !== s.id)); setToast(`${s.name} deleted.`); setModal(null); }} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"><Trash2 className="h-3.5 w-3.5" />Delete</button>
            </Footer>
          </ModalShell>
        );
      })()}

      {modal?.kind === "types" && (
        <ModalShell title="Feedback by type" subtitle={`${fmt(distribution.total)} responses`} onClose={() => setModal(null)}>
          <ul className="space-y-3">
            {distribution.rows.map((r) => (
              <li key={r.key}>
                <button type="button" onClick={() => { setCategory(r.key); setModal(null); }} className="w-full text-left">
                  <div className="mb-1 flex justify-between text-[12.5px]"><span className="font-medium text-[#0f1b3d]">{r.key}</span><span className="text-slate-500">{fmt(r.value)} · {pct(r.value, distribution.total)}%</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${pct(r.value, distribution.total)}%`, background: r.color }} /></div>
                  <p className="mt-1 text-[11px] text-slate-500">From {visible.filter((s) => s.byCategory[r.key]).map((s) => s.name).join(", ") || "no surveys"}</p>
                </button>
              </li>
            ))}
          </ul>
        </ModalShell>
      )}

      {modal?.kind === "updates" && (
        <ModalShell title="Recent feedback updates" subtitle={`${feed.length} updates`} onClose={() => setModal(null)}>
          <ul className="max-h-[55vh] divide-y divide-slate-100 overflow-y-auto">{feed.map((u) => <UpdateRow key={u.id} u={u} onClick={() => u.surveyId && surveys.some((s) => s.id === u.surveyId) && setModal({ kind: "view", id: u.surveyId })} />)}</ul>
        </ModalShell>
      )}

      {modal?.kind === "courses" && (
        <ModalShell title="Course ratings" subtitle={`Average ${kpi.course?.toFixed(1) ?? "—"} / 5 across ${fmt(courseRows.reduce((s, r) => s + r.count, 0))} ratings`} onClose={() => setModal(null)}>
          <div className="max-h-[55vh] overflow-y-auto"><RatedTable rows={courseRows} nameLabel="Course Name" /></div>
        </ModalShell>
      )}
      {modal?.kind === "trainers" && (
        <ModalShell title="Trainer feedback" subtitle={`Average ${kpi.trainer?.toFixed(1) ?? "—"} / 5 across ${fmt(trainerRows.reduce((s, r) => s + r.count, 0))} ratings`} onClose={() => setModal(null)}>
          <div className="max-h-[55vh] overflow-y-auto"><RatedTable rows={trainerRows} nameLabel="Trainer Name" /></div>
        </ModalShell>
      )}

      {modal?.kind === "review" && (
        <ModalShell title="Review responses" subtitle={`${kpi.pending} responses waiting for HR review`} onClose={() => setModal(null)}>
          <ul className="divide-y divide-slate-100">
            {visible.filter((s) => s.pendingReview > 0).sort((a, b) => b.pendingReview - a.pendingReview).map((s) => (
              <li key={s.id} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1 leading-snug"><span className="block text-[12.5px] font-semibold text-[#0f2a6b]">{s.name}</span><span className="block text-[11px] text-slate-500">{s.pendingReview} comments to review · avg {(s.scoreSum / s.responses).toFixed(1)}</span></span>
                <button type="button" onClick={() => setModal({ kind: "view", id: s.id })} className="rounded-md p-1.5 text-[#1a5cff] hover:bg-[#eef4ff]" aria-label={`Open ${s.name}`}><Eye className="h-4 w-4" /></button>
                <button type="button" onClick={() => markReviewed(s)} className="rounded-md bg-[#eef4ff] px-2.5 py-1 text-[11px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Mark reviewed</button>
              </li>
            ))}
            {!kpi.pending && <Empty>Nothing waiting for review.</Empty>}
          </ul>
        </ModalShell>
      )}

      {modal?.kind === "improve" && (
        <ModalShell title="Improve course content" subtitle="Lowest-rated courses first — send the feedback to the course owner" onClose={() => setModal(null)}>
          <ul className="max-h-[55vh] divide-y divide-slate-100 overflow-y-auto">
            {[...courseRows].reverse().map((r) => (
              <li key={r.item.id} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1 leading-snug"><span className="block text-[12.5px] font-semibold text-[#0f2a6b]">{r.item.name}</span><span className="block text-[11px] text-slate-500">{fmt(r.count)} ratings</span></span>
                <span className={cn("inline-flex items-center gap-1 text-[12px] font-semibold", r.avg < 4 ? "text-rose-600" : r.avg < 4.3 ? "text-amber-600" : "text-emerald-600")}><Star className="h-3.5 w-3.5 fill-current" />{r.avg.toFixed(1)}</span>
                {r.item.flaggedAt ? <span className="w-[120px] text-right text-[11px] text-emerald-600">Owner notified</span> : <button type="button" onClick={() => requestImprovement(r)} className="w-[120px] rounded-md bg-[#eef4ff] px-2 py-1 text-[11px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Request improvement</button>}
              </li>
            ))}
            {!courseRows.length && <Empty>No course ratings in this view.</Empty>}
          </ul>
        </ModalShell>
      )}

      {modal?.kind === "rates" && (
        <ModalShell title="Response rates" subtitle={`${kpi.rate ?? "—"}% overall · surveys launched in the last ${RATE_GRACE_DAYS} days are not counted yet`} onClose={() => setModal(null)}>
          <ul className="max-h-[55vh] divide-y divide-slate-100 overflow-y-auto">
            {visible.filter((s) => s.invited > 0).sort((a, b) => pct(b.responses, b.invited) - pct(a.responses, a.invited)).map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2 text-[12.5px]">
                <span className="text-[#0f2a6b]">{s.name}</span>
                <span className="text-slate-500">{fmt(s.responses)} / {fmt(s.invited)} · <b className="text-[#0f2a6b]">{pct(s.responses, s.invited)}%</b></span>
              </li>
            ))}
          </ul>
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

function Kpi({ icon, tone, label, value, sub, trend, trendText, decimals, badUp, onClick }: { icon: ReactNode; tone: string; label: string; value: string; sub?: string; trend?: number; trendText?: string; decimals?: boolean; badUp?: boolean; onClick: () => void }) {
  const good = trend === undefined ? true : badUp ? trend <= 0 : trend >= 0;
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-2.5 rounded-2xl border border-[#e3ebf8] bg-white px-3 py-3 text-left shadow-[0_2px_8px_rgba(26,92,255,0.05)] transition-all hover:border-[#bfd6fd] hover:shadow-md">
      <span className={cn("flex h-10 w-10 flex-none items-center justify-center rounded-xl", tone)}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[10.5px] font-medium leading-tight text-[#1d3a8a]">{label}</span>
        <span className="mt-1 block whitespace-nowrap text-[24px] font-extrabold leading-none tracking-tight text-[#1d40d8]">{value}</span>
        {trend !== undefined ? (
          <span className={cn("mt-1.5 flex items-center gap-1 whitespace-nowrap text-[10px] leading-tight", good ? "text-[#16a34a]" : "text-[#e11d48]")}>
            <svg viewBox="0 0 12 12" className={cn("h-3 w-3", trend < 0 && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 10.5V1.8M2.5 5.2 6 1.6l3.5 3.6" /></svg>
            <span>{decimals ? Math.abs(trend).toFixed(1) : Math.abs(trend)}<span className="text-[#3b5998]">{trendText}</span></span>
          </span>
        ) : <span className="mt-1.5 block text-[10px] leading-tight text-[#3b5998]">{sub}</span>}
      </span>
    </button>
  );
}

function Card({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="whitespace-nowrap text-[14.5px] font-bold text-[#0f2a6b]">{title}</h2>
        {action && <button type="button" onClick={onAction} className="flex-none text-[12px] font-medium text-[#1a5cff] hover:underline">{action}</button>}
      </div>
      {children}
    </section>
  );
}

function TypeDonut({ rows, total, active, onSelect }: { rows: { key: FeedbackCategory; color: string; value: number }[]; total: number; active: FeedbackCategory | null; onSelect: (k: FeedbackCategory) => void }) {
  const r = 53;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative h-[150px] w-[150px] flex-none">
      <svg viewBox="0 0 130 130" className="h-full w-full -rotate-90">
        <circle cx="65" cy="65" r={r} fill="none" stroke="#eef2f8" strokeWidth="20" />
        {rows.map((x) => {
          if (!x.value) return null;
          const len = (x.value / total) * c;
          const el = (
            <circle key={x.key} cx="65" cy="65" r={r} fill="none" stroke={x.color} strokeWidth="20" strokeDasharray={`${Math.max(len - 1.4, 0.5)} ${c}`} strokeDashoffset={-offset}
              opacity={active && active !== x.key ? 0.3 : 1} className="cursor-pointer" onClick={() => onSelect(x.key)}>
              <title>{`${x.key}: ${x.value}`}</title>
            </circle>
          );
          offset += len;
          return el;
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[25px] font-extrabold leading-none text-[#1d3a8a]">{total.toLocaleString("en-US")}</span>
        <span className="mt-1 text-[13px] font-semibold text-[#1d3a8a]">Responses</span>
      </div>
    </div>
  );
}

function UpdateRow({ u, onClick }: { u: FeedbackUpdate; onClick: () => void }) {
  return (
    <li>
      <button type="button" onClick={onClick} className="flex w-full items-center gap-2.5 py-2 text-left hover:bg-slate-50">
        <span className="flex w-5 flex-none justify-center">{UPDATE_ICON[u.kind]}</span>
        <span className="min-w-0 flex-1 text-[11.5px] leading-snug text-[#1e3a6e]">{u.text}</span>
        <span className="flex-none whitespace-nowrap text-[10.5px] text-[#3b5998]">{fmtWhen(u.at)}</span>
      </button>
    </li>
  );
}

function RatedTable({ rows, nameLabel, empty = "No ratings in this view." }: { rows: RatedRow[]; nameLabel: string; empty?: string }) {
  return (
    <table className="w-full text-[11.5px]">
      <thead><tr className="bg-[#eef4ff] text-left text-[11px] font-semibold text-[#0f2a6b]"><th className="rounded-l-md px-2 py-2">#</th><th className="px-1 py-2">{nameLabel}</th><th className="whitespace-nowrap px-1 py-2">Avg Rating</th><th className="rounded-r-md px-2 py-2 text-right">Responses</th></tr></thead>
      <tbody className="divide-y divide-slate-100 text-[#1e3a6e]">
        {rows.map((r, i) => (
          <tr key={r.item.id}>
            <td className="px-2 py-2">{i + 1}</td>
            <td className="px-1 py-2 leading-snug">{r.item.name}</td>
            <td className="px-1 py-2"><span className="inline-flex items-center gap-1.5"><Star className="h-3.5 w-3.5 fill-[#f6b23a] text-[#f6b23a]" />{r.avg.toFixed(1)}</span></td>
            <td className="px-2 py-2 text-right">{r.count.toLocaleString("en-US")}</td>
          </tr>
        ))}
        {!rows.length && <tr><td colSpan={4} className="px-2 py-6 text-center text-[11.5px] text-slate-500">{empty}</td></tr>}
      </tbody>
    </table>
  );
}

/**
 * Monthly responses (bars, on the labelled axis) with the monthly response rate (line). The axis ends at the
 * last tick but the plot keeps headroom above it, where the rate line runs (0–92%+ spans the full height).
 */
function TrendChart({ rows }: { rows: { label: string; responses: number; rate: number | null }[] }) {
  const W = 300;
  const H = 232;
  const L = 32;
  const R = 6;
  const T = 22;
  const B = 28;
  const axisMax = Math.max(100, Math.ceil(Math.max(...rows.map((r) => r.responses)) / 100) * 100);
  const top = axisMax * 1.4;
  const plotH = H - T - B;
  const step = (W - L - R) / rows.length;
  const cx = (i: number) => L + step * i + step / 2;
  const yR = (v: number) => T + plotH - (v / top) * plotH;
  const yP = (rate: number) => T + plotH - (Math.min(rate, 92) / 92) * plotH;
  const ticks = Array.from({ length: 6 }, (_, i) => Math.round((axisMax / 5) * i));
  const pts = rows.map((r, i) => (r.rate === null ? null : { x: cx(i), y: yP(r.rate), v: r.rate })).filter((p): p is { x: number; y: number; v: number } => p !== null);
  const bw = Math.min(30, step * 0.56);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Response trend">
        <defs>
          <linearGradient id="fb-bar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4d94f7" />
            <stop offset="100%" stopColor="#3b7ff2" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={yR(t)} y2={yR(t)} stroke="#edf2fa" />
            <text x={L - 7} y={yR(t) + 4} textAnchor="end" fontSize="11" fill="#2f4fa8">{t}</text>
          </g>
        ))}
        {rows.map((r, i) => {
          const y = yR(r.responses);
          return (
            <g key={r.label}>
              {r.responses > 0 && <path d={`M${cx(i) - bw / 2},${T + plotH} V${y + 4} q0,-4 4,-4 h${bw - 8} q4,0 4,4 V${T + plotH} Z`} fill="url(#fb-bar)"><title>{`${r.label}: ${r.responses} responses`}</title></path>}
              {r.responses > 0 && <text x={cx(i)} y={y - 7} textAnchor="middle" fontSize="12" fontWeight="800" fill="#13235e">{r.responses}</text>}
              <text x={cx(i)} y={H - 8} textAnchor="middle" fontSize="11.5" fill="#2f4fa8">{r.label}</text>
            </g>
          );
        })}
        {rows.every((r) => !r.responses) && <text x={(L + W - R) / 2} y={T + plotH / 2} textAnchor="middle" fontSize="11" fill="#94a3b8">No responses in this view</text>}
        <path d={pts.map((p, k) => `${k ? "L" : "M"}${p.x},${p.y}`).join(" ")} fill="none" stroke="#14935f" strokeWidth="2.6" strokeLinejoin="round" />
        {pts.map((p) => (
          <g key={p.x}>
            <circle cx={p.x} cy={p.y} r="4.6" fill="#14935f" />
            <text x={p.x} y={p.y - 10} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#14935f">{Math.round(p.v)}%</text>
            <title>{`Response rate ${Math.round(p.v)}%`}</title>
          </g>
        ))}
      </svg>
      <div className="mt-2 flex items-center justify-center gap-6 text-[12px] text-[#2f4fa8]">
        <span className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded-full bg-[#3b82f6]" />Responses</span>
        <span className="flex items-center gap-2"><span className="relative h-[3px] w-6 rounded bg-[#14935f]"><span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#14935f]" /></span>Response Rate</span>
      </div>
    </div>
  );
}

function QuickRow({ icon, title, sub, onClick, badge }: { icon: ReactNode; title: string; sub: string; onClick: () => void; badge?: number }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-3 rounded-xl border border-[#dbe6fb] bg-white px-3 py-2.5 text-left transition hover:border-[#bfd6fd] hover:bg-[#f5f8ff]">
      <span className="flex w-7 flex-none justify-center">{icon}</span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block text-[12px] font-semibold text-[#0f2a6b]">{title}</span>
        <span className="mt-0.5 block text-[10.5px] text-[#3b5998]">{sub}</span>
      </span>
      {!!badge && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{badge}</span>}
      <ChevronRight className="h-4 w-4 flex-none text-[#1d4ed8]" />
    </button>
  );
}

function SurveyForm({ existing, names, onClose, onSave }: { existing?: Survey; names: string[]; onClose: () => void; onSave: (draft: Partial<Survey>, id: string | null) => void }) {
  const [name, setName] = useState(existing?.name ?? "");
  const [audience, setAudience] = useState(existing?.audience ?? "All Employees");
  const [type, setType] = useState<SurveyType>(existing?.type ?? "Training Feedback");
  const [launch, setLaunch] = useState<"now" | "schedule" | "draft">("now");
  const [launchOn, setLaunchOn] = useState(isoOf(dateMs(TODAY_ISO) + 7 * DAY_MS));
  const [due, setDue] = useState(existing?.dueDate ?? isoOf(dateMs(TODAY_ISO) + 30 * DAY_MS));
  const [description, setDescription] = useState(existing?.description ?? "");
  const [error, setError] = useState<string | null>(null);
  const input = "h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none";
  const selectWrap = (el: ReactNode) => <span className="relative block">{el}<ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /></span>;
  return (
    <ModalShell title={existing ? "Edit survey" : "Create survey"} subtitle={existing ? `${existing.status} · ${existing.responses} responses so far` : "Launch now, schedule it, or keep it as a draft"} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const n = name.trim();
          if (!n) return setError("Give the survey a name.");
          if (names.some((x) => x.toLowerCase() === n.toLowerCase() && x !== existing?.name)) return setError("A survey with this name already exists.");
          const start = existing ? existing.launchedOn : launch === "schedule" ? launchOn : launch === "now" ? TODAY_ISO : launchOn;
          if (!existing && launch === "schedule" && launchOn <= TODAY_ISO) return setError("Pick a launch date after today.");
          if (due <= (existing ? TODAY_ISO : start)) return setError("The due date must come after the launch date.");
          onSave(existing ? { name: n, audience, type, dueDate: due, description: description.trim() } : { name: n, audience, type, dueDate: due, description: description.trim(), launchedOn: start, status: launch === "now" ? "Active" : launch === "schedule" ? "Scheduled" : "Draft" }, existing?.id ?? null);
        }}
        className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600"
      >
        <label className="col-span-2 flex flex-col gap-1">Survey name<input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Q1 Manager Effectiveness Survey" className={input} /></label>
        <label className="flex flex-col gap-1">Audience{selectWrap(<select value={audience} onChange={(e) => setAudience(e.target.value)} className={input}>{AUDIENCES.map((a) => <option key={a} value={a}>{a} ({AUDIENCE_SIZE[a]})</option>)}</select>)}</label>
        <label className="flex flex-col gap-1">Type{selectWrap(<select value={type} onChange={(e) => setType(e.target.value as SurveyType)} className={input}>{SURVEY_TYPES.map((t) => <option key={t}>{t}</option>)}</select>)}</label>
        {!existing && <label className="flex flex-col gap-1">Launch{selectWrap(<select value={launch} onChange={(e) => setLaunch(e.target.value as typeof launch)} className={input}><option value="now">Launch now</option><option value="schedule">Schedule</option><option value="draft">Save as draft</option></select>)}</label>}
        {!existing && launch === "schedule" && <label className="flex flex-col gap-1">Launch date<input type="date" value={launchOn} min={isoOf(dateMs(TODAY_ISO) + DAY_MS)} onChange={(e) => setLaunchOn(e.target.value)} className={input} /></label>}
        <label className="flex flex-col gap-1">Due date<input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={input} /></label>
        <label className="col-span-2 flex flex-col gap-1">Description<textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder="What do you want to learn from this survey?" className="rounded-lg border border-slate-200 px-2.5 py-2 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none" /></label>
        {error && <p className="col-span-2 text-[11.5px] text-rose-600">{error}</p>}
        <div className="col-span-2 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1450e6]">{existing ? <Pencil className="h-3.5 w-3.5" /> : <Send className="h-3.5 w-3.5" />}{existing ? "Save" : launch === "now" ? "Launch survey" : launch === "schedule" ? "Schedule" : "Save draft"}</button>
        </div>
      </form>
    </ModalShell>
  );
}
