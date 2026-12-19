"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  Building,
  Building2,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  FileDown,
  FileSpreadsheet,
  FileText,
  Globe,
  GraduationCap,
  History,
  LayoutGrid,
  Lightbulb,
  Pause,
  Play,
  Plus,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Trophy,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import { BigDonut, Empty, Footer, FormModal, ModalShell, PillKpi, PrimaryButton, Quick, QuoteHero, Select } from "@/components/org-admin/ui";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import {
  CHART_MONTHS,
  DEPARTMENT_HEADCOUNT,
  MONTH_LABEL,
  REPORT_COURSES,
  REPORT_DEPARTMENTS,
  REPORT_MONTHS,
  REPORT_TYPES,
  REPORTS_NOW,
  type OrgCourseStat,
  type OrgReport,
  type OrgReportFact,
  type OrgReportSchedule,
  type ReportType,
} from "@/lib/data/orgReports";
import { SectionTabs } from "@/components/org-admin/SectionTabs";
import { cn } from "@/lib/utils";

const ALL_DEPTS = "All Departments";
const ALL_COURSES = "All Courses";
const ALL_TYPES = "All Report Types";
const FOOTER: [string, string] = ["People develop people. Together.", "Learn · Grow · Perform"];
const ORG_HEADCOUNT = Object.values(DEPARTMENT_HEADCOUNT).reduce((a, b) => a + b, 0);

/** date range options; each covers whole months of the data */
const RANGES: { label: string; months: string[] }[] = [
  { label: "Jan 01, 2025 - Jan 31, 2025", months: ["2025-01"] },
  { label: "Dec 01, 2024 - Dec 31, 2024", months: ["2024-12"] },
  { label: "Nov 01, 2024 - Jan 31, 2025", months: ["2024-11", "2024-12", "2025-01"] },
  { label: "Aug 01, 2024 - Jan 31, 2025", months: CHART_MONTHS },
];

const TYPE_COLOR: Record<ReportType, string> = {
  "Learning Performance": "#1ec27f",
  "Compliance & Risk": "#3a86f7",
  Participation: "#fbbf3a",
  "Course Performance": "#f97316",
  "Department Overview": "#c026d3",
  Other: "#94a3b8",
};
const TYPE_TONE: Record<ReportType, string> = {
  "Learning Performance": "bg-blue-50 text-blue-600",
  "Compliance & Risk": "bg-emerald-50 text-emerald-600",
  Participation: "bg-amber-50 text-amber-600",
  "Course Performance": "bg-emerald-50 text-emerald-600",
  "Department Overview": "bg-violet-50 text-violet-600",
  Other: "bg-blue-50 text-blue-600",
};

const fmt = (n: number) => n.toLocaleString("en-US");
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const monthOf = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
const change = (now: number, prev: number) => (prev ? Math.round(((now - prev) / prev) * 100) : now ? 100 : 0);
/** the same number of months right before `months` */
const previousOf = (months: string[]) => {
  const first = REPORT_MONTHS.indexOf(months[0]);
  return REPORT_MONTHS.slice(Math.max(0, first - months.length), first);
};

function ago(ms: number) {
  const h = Math.floor(Math.max(0, REPORTS_NOW - ms) / 3600_000);
  if (h < 1) return "Just now";
  if (h < 24) return `${h} hour${h > 1 ? "s" : ""} ago`;
  const d = Math.floor(h / 24);
  return d < 7 ? `${d} day${d > 1 ? "s" : ""} ago` : d < 60 ? `${Math.floor(d / 7)} week${d >= 14 ? "s" : ""} ago` : `${Math.floor(d / 30)} months ago`;
}

function courseStatus(rate: number) {
  if (rate >= 90) return { label: "Excellent", cls: "bg-[#dcfce7] text-[#15803d]" };
  if (rate >= 70) return { label: "Good", cls: "bg-[#dcfce7] text-[#15803d]" };
  if (rate >= 60) return { label: "Fair", cls: "bg-[#fef3c7] text-[#b45309]" };
  return { label: "Needs Attention", cls: "bg-[#ffe4e6] text-[#be123c]" };
}

/** aggregate the monthly facts for the given months / department / course */
function aggregate(facts: OrgReportFact[], months: string[], dept: string, course: string) {
  const rows = facts.filter((f) => months.includes(f.month) && (dept === ALL_DEPTS || f.department === dept));
  let enrollments = 0;
  let completions = 0;
  let hours = 0;
  let certificates = 0;
  const activeDepts = new Set<string>();
  for (const r of rows) {
    for (const [name, c] of Object.entries(r.courses)) {
      if (course !== ALL_COURSES && name !== course) continue;
      enrollments += c.enrollments;
      completions += c.completions;
      hours += c.hours;
      certificates += c.certificates;
      if (c.enrollments > 0) activeDepts.add(r.department);
    }
  }
  const headcount = dept === ALL_DEPTS ? ORG_HEADCOUNT : DEPARTMENT_HEADCOUNT[dept];
  const perMonth = months.map((m) => rows.filter((r) => r.month === m).reduce((s, r) => s + r.participants, 0) / headcount);
  const req = rows.reduce((s, r) => s + r.complianceRequired, 0);
  const done = rows.reduce((s, r) => s + r.complianceDone, 0);
  return {
    enrollments,
    completions,
    hours,
    certificates,
    rate: enrollments ? (completions / enrollments) * 100 : 0,
    compliance: req ? (done / req) * 100 : 0,
    participation: perMonth.length ? (perMonth.reduce((a, b) => a + b, 0) / perMonth.length) * 100 : 0,
    coverage: (activeDepts.size / (dept === ALL_DEPTS ? REPORT_DEPARTMENTS.length : 1)) * 100,
    activeDepts,
  };
}

type Modal = "performance" | "departments" | "distribution" | "hours" | "courses" | "history" | "insights" | "custom" | "schedule" | "templates" | "compliance" | "participation" | "coverage" | null;

export function OrgReportsScreen() {
  const [facts, , s1, r1] = usePlatformCollection<OrgReportFact>("org.reportFacts");
  const [courseStats, , s2, r2] = usePlatformCollection<OrgCourseStat>("org.courseStats");
  const [reports, setReports, s3, r3] = usePlatformCollection<OrgReport>("org.reports");
  const [schedules, setSchedules, s4, r4] = usePlatformCollection<OrgReportSchedule>("org.reportSchedules");
  const status = combineStatus(s1, s2, s3, s4);

  const [rangeLabel, setRangeLabel] = useState(RANGES[0].label);
  const [dept, setDept] = useState<string>(ALL_DEPTS);
  const [course, setCourse] = useState<string>(ALL_COURSES);
  const [reportType, setReportType] = useState<string>(ALL_TYPES);
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(t);
  }, [toast]);

  const range = RANGES.find((r) => r.label === rangeLabel) ?? RANGES[0];
  const prevMonths = previousOf(range.months);
  const hasFilters = rangeLabel !== RANGES[0].label || dept !== ALL_DEPTS || course !== ALL_COURSES || reportType !== ALL_TYPES;
  const resetFilters = () => {
    setRangeLabel(RANGES[0].label);
    setDept(ALL_DEPTS);
    setCourse(ALL_COURSES);
    setReportType(ALL_TYPES);
  };

  const now = useMemo(() => aggregate(facts, range.months, dept, course), [facts, range, dept, course]);
  const prev = useMemo(() => (prevMonths.length ? aggregate(facts, prevMonths, dept, course) : null), [facts, prevMonths, dept, course]);

  /** reports matching department, course and type (any period) */
  const scopedReports = useMemo(
    () =>
      reports.filter(
        (r) =>
          (dept === ALL_DEPTS || r.department === dept) &&
          (course === ALL_COURSES || r.course === course) &&
          (reportType === ALL_TYPES || r.type === reportType),
      ),
    [reports, dept, course, reportType],
  );
  const reportsNow = useMemo(() => scopedReports.filter((r) => range.months.includes(monthOf(r.generatedAt))), [scopedReports, range]);
  const reportsPrev = useMemo(() => scopedReports.filter((r) => prevMonths.includes(monthOf(r.generatedAt))), [scopedReports, prevMonths]);
  // the distribution always shows every type (the Report Type filter highlights one)
  const distribution = useMemo(() => {
    const inScope = reports.filter((r) => range.months.includes(monthOf(r.generatedAt)) && (dept === ALL_DEPTS || r.department === dept) && (course === ALL_COURSES || r.course === course));
    return { total: inScope.length, rows: REPORT_TYPES.map((t) => ({ key: t, label: t, color: TYPE_COLOR[t], value: inScope.filter((r) => r.type === t).length })) };
  }, [reports, range, dept, course]);

  const monthly = useMemo(
    () =>
      CHART_MONTHS.map((m) => {
        const a = aggregate(facts, [m], dept, course);
        return { month: m, label: MONTH_LABEL[m], enrollments: a.enrollments, completions: a.completions, rate: a.rate, hours: a.hours, selected: range.months.includes(m) };
      }),
    [facts, dept, course, range],
  );

  const deptRows = useMemo(
    () =>
      REPORT_DEPARTMENTS.filter((d) => dept === ALL_DEPTS || d === dept)
        .map((d) => {
          const a = aggregate(facts, range.months, d, course);
          return { name: d, rate: Math.round(a.rate), enrollments: a.enrollments, compliance: Math.round(a.compliance), participation: Math.round(a.participation) };
        })
        .sort((a, b) => b.rate - a.rate),
    [facts, range, dept, course],
  );

  const courseRows = useMemo(
    () =>
      REPORT_COURSES.filter((c) => course === ALL_COURSES || c === course)
        .map((c) => {
          const rows = courseStats.filter((s) => s.course === c && (dept === ALL_DEPTS || s.department === dept));
          const enrollments = rows.reduce((s, r) => s + r.enrollments, 0);
          const completed = rows.reduce((s, r) => s + r.completed, 0);
          const score = enrollments ? rows.reduce((s, r) => s + r.avgScore * r.enrollments, 0) / enrollments : 0;
          return { course: c, enrollments, completion: Math.round(pct(completed, enrollments)), score: Math.round(score) };
        })
        .sort((a, b) => b.enrollments - a.enrollments),
    [courseStats, dept, course],
  );

  const insights = useMemo(() => {
    const lastIdx = REPORT_MONTHS.indexOf(range.months[range.months.length - 1]);
    const quarter = REPORT_MONTHS.slice(Math.max(0, lastIdx - 2), lastIdx + 1);
    const lastQuarter = REPORT_MONTHS.slice(Math.max(0, lastIdx - 5), Math.max(0, lastIdx - 2));
    const q = aggregate(facts, quarter, dept, course);
    const lq = aggregate(facts, lastQuarter, dept, course);
    const lastMonth = REPORT_MONTHS[lastIdx];
    const prevMonth = REPORT_MONTHS[lastIdx - 1];
    const h1 = aggregate(facts, [lastMonth], dept, course).hours;
    const h0 = prevMonth ? aggregate(facts, [prevMonth], dept, course).hours : 0;
    const strong = deptRows.filter((d) => d.rate >= 75);
    const best = [...courseRows].sort((a, b) => b.completion - a.completion)[0];
    const weakest = deptRows[deptRows.length - 1];
    const worstCourse = [...courseRows].sort((a, b) => a.completion - b.completion)[0];
    return [
      { key: "rate", icon: <TrendingUp className="h-5 w-5" />, tone: "bg-emerald-50 text-emerald-600", value: `${change(q.rate, lq.rate) >= 0 ? "+" : ""}${change(q.rate, lq.rate)}%`, text: "Higher completion rate compared to last quarter", go: "performance" as Modal },
      { key: "depts", icon: <Users className="h-5 w-5" />, tone: "bg-blue-50 text-blue-600", value: `${strong.length} department${strong.length === 1 ? "" : "s"}`, text: "achieved 75%+ completion rate", go: "departments" as Modal },
      { key: "hours", icon: <Clock className="h-5 w-5" />, tone: "bg-rose-50 text-rose-500", value: `${change(h1, h0) >= 0 ? "+" : ""}${change(h1, h0)}%`, text: `${change(h1, h0) >= 0 ? "increase" : "change"} in training hours in ${MONTH_LABEL[lastMonth]}`, go: "hours" as Modal },
      { key: "course", icon: <Trophy className="h-5 w-5" />, tone: "bg-amber-50 text-amber-500", value: best?.course ?? "—", text: best ? `highest completion rate (${best.completion}%)` : "no course data", go: "courses" as Modal },
      ...(weakest ? [{ key: "weak", icon: <Building className="h-5 w-5" />, tone: "bg-violet-50 text-violet-600", value: weakest.name, text: `lowest completion rate (${weakest.rate}%) — consider a reminder campaign`, go: "departments" as Modal }] : []),
      ...(worstCourse ? [{ key: "worst", icon: <GraduationCap className="h-5 w-5" />, tone: "bg-orange-50 text-orange-500", value: worstCourse.course, text: `needs attention (${worstCourse.completion}% completion)`, go: "courses" as Modal }] : []),
    ];
  }, [facts, range, dept, course, deptRows, courseRows]);

  /* ---------------- actions ---------------- */

  const logReport = (title: string, type: ReportType, format: OrgReport["format"]) =>
    setReports((list) => [{ id: uid("rep"), title, type, department: dept === ALL_DEPTS ? null : dept, course: course === ALL_COURSES ? null : course, generatedBy: "HR-L&D Manager", format, generatedAt: REPORTS_NOW }, ...list]); // the data's "now", so it counts in the current period

  const download = (name: string, lines: (string | number)[][]) => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = lines.map((l) => l.map(esc).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  /** builds the report for the current filters (or the chosen type) */
  const reportLines = (type: string): (string | number)[][] => {
    const head: (string | number)[][] = [
      ["Proshikhon report", type === ALL_TYPES ? "All report types" : type],
      ["Period", range.label],
      ["Department", dept],
      ["Course / category", course],
      [],
      ["Metric", "Value"],
      ["Course completion rate", `${Math.round(now.rate)}%`],
      ["Compliance score", `${Math.round(now.compliance)}%`],
      ["Employee participation", `${Math.round(now.participation)}%`],
      ["Certificates issued", now.certificates],
      ["Department coverage", `${Math.round(now.coverage)}%`],
      ["Training hours", now.hours],
      [],
    ];
    const months = [["Month", "Enrollments", "Completions", "Completion rate", "Training hours"], ...monthly.map((m) => [m.label, m.enrollments, m.completions, `${Math.round(m.rate)}%`, m.hours])];
    const depts = [["Department", "Completion rate", "Compliance", "Participation"], ...deptRows.map((d) => [d.name, `${d.rate}%`, `${d.compliance}%`, `${d.participation}%`])];
    const courses = [["Course", "Enrollments", "Completion", "Avg. score", "Status"], ...courseRows.map((c) => [c.course, c.enrollments, `${c.completion}%`, `${c.score}%`, courseStatus(c.completion).label])];
    const t = type as ReportType;
    if (t === "Learning Performance" || t === "Participation") return [...head, ...months];
    if (t === "Department Overview" || t === "Compliance & Risk") return [...head, ...depts];
    if (t === "Course Performance") return [...head, ...courses];
    return [...head, ...months, [], ...depts, [], ...courses];
  };

  const exportReport = () => {
    const all = reportType === ALL_TYPES;
    const type: ReportType = all ? "Other" : (reportType as ReportType);
    const title = all ? "Full Analytics Report" : `${type} Report`;
    download(`proshikhon-${title.toLowerCase().replace(/\W+/g, "-")}.csv`, reportLines(reportType));
    logReport(title, type, "CSV");
    setToast(`${title} exported for ${range.label}`);
  };

  const shell = (children: ReactNode) => (
    <AppShell screenLabel="Screen 11" sidebarFooter={FOOTER} showHeaderTitle={false} searchPlaceholder="Search for employees, courses, trainers, or anything...">
      {children}
    </AppShell>
  );

  if (status !== "ready") return shell(<PlatformDataState status={status} onRetry={() => { void r1(); void r2(); void r3(); void r4(); }} />);

  const kpiPrevNote = prev ? "vs. previous period" : "no earlier data";
  const selectedType = reportType === ALL_TYPES ? null : (reportType as ReportType);

  return shell(
    <>
      <QuoteHero
        breadcrumb="Organization Admin / HR-L&D — Screen 11"
        title="Reports"
        description="Analyze learning, compliance, participation, course performance, and departmental training outcomes across the organization."
        stats={[
          { icon: <Building2 className="h-4 w-4" />, label: "Acme Corp" },
          { icon: <Users className="h-4 w-4" />, label: "860 employees", href: "/employees" },
          { icon: <LayoutGrid className="h-4 w-4" />, label: "12 departments", href: "/departments" },
          { icon: <Globe className="h-4 w-4" />, label: "Stronger teams, brighter tomorrow" },
        ]}
        tagline="Insights today for a brighter tomorrow."
      />
      <SectionTabs group="reports" />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <PillKpi onClick={() => setModal("history")} icon={<FileText className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Total Reports Generated" value={fmt(reportsNow.length)} trend={change(reportsNow.length, reportsPrev.length)} suffix="%" sub={prev ? "from last period" : "no earlier data"} />
        <PillKpi onClick={() => setModal("performance")} icon={<GraduationCap className="h-5 w-5" />} tone="bg-[#dcfce7] text-[#16a34a]" label="Course Completion Rate" value={`${Math.round(now.rate)}%`} trend={prev ? change(now.rate, prev.rate) : 0} suffix="%" sub={kpiPrevNote} />
        <PillKpi onClick={() => setModal("compliance")} icon={<ShieldCheck className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Compliance Score" value={`${Math.round(now.compliance)}%`} trend={prev ? change(now.compliance, prev.compliance) : 0} suffix="%" sub={kpiPrevNote} />
        <PillKpi onClick={() => setModal("participation")} icon={<Users className="h-5 w-5" />} tone="bg-[#f3eaff] text-[#7c3aed]" label="Employee Participation" value={`${Math.round(now.participation)}%`} trend={prev ? change(now.participation, prev.participation) : 0} suffix="%" sub={dept === ALL_DEPTS ? "of total employees" : `of ${dept} employees`} />
        <PillKpi onClick={() => router.push("/certificates")} icon={<Award className="h-5 w-5" />} tone="bg-[#f3eaff] text-[#9333ea]" label="Certificates Issued" value={fmt(now.certificates)} trend={prev ? change(now.certificates, prev.certificates) : 0} suffix="%" sub="in selected period" />
        <PillKpi onClick={() => setModal("coverage")} icon={<Building className="h-5 w-5" />} tone="bg-[#e8f0ff] text-[#1a5cff]" label="Department Coverage" value={`${Math.round(now.coverage)}%`} trend={prev ? change(now.coverage, prev.coverage) : 0} suffix="%" sub="departments active" />
      </div>

      {/* FILTERS */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
          <div className="min-w-0 flex-1">
            <div className="mb-3 flex items-center gap-3">
              <h2 className="text-[17px] font-bold text-[#0f1b3d]">Report Filters</h2>
              {hasFilters && <button type="button" onClick={resetFilters} className="rounded-full bg-[#eef4ff] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Reset filters</button>}
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <span className="mb-0.5 hidden h-9 w-9 flex-none items-center justify-center rounded-lg bg-[#eef4ff] text-[#1a5cff] sm:flex"><CalendarDays className="h-4 w-4" /></span>
              <Field label="Date Range"><Select value={rangeLabel} onChange={setRangeLabel} options={RANGES.map((r) => r.label)} label="Date range" className="w-[214px]" /></Field>
              <Field label="Department"><Select value={dept} onChange={setDept} options={[ALL_DEPTS, ...REPORT_DEPARTMENTS]} label="Department" className="w-[170px]" /></Field>
              <Field label="Course / Category"><Select value={course} onChange={setCourse} options={[ALL_COURSES, ...REPORT_COURSES]} label="Course" className="w-[170px]" /></Field>
              <Field label="Report Type"><Select value={reportType} onChange={setReportType} options={[ALL_TYPES, ...REPORT_TYPES]} label="Report type" className="w-[170px]" /></Field>
            </div>
          </div>
          <div className="flex flex-none gap-2">
            <button type="button" onClick={exportReport} className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#1a5cff] bg-white px-4 text-[13px] font-semibold text-[#1a5cff] hover:bg-[#f5f8ff]"><FileDown className="h-4 w-4" />Export Report</button>
            <button type="button" onClick={() => setModal("schedule")} className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#1a5cff] px-4 text-[13px] font-semibold text-white hover:bg-[#1450e6]"><CalendarClock className="h-4 w-4" />Schedule Report</button>
          </div>
        </div>
      </section>

      {/* ROW 1 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_340px]">
        <Card title="Learning Performance Overview" action="View Details" onAction={() => setModal("performance")}>
          <ComboChart rows={monthly} onPick={(m) => setRangeLabel(RANGES.find((r) => r.months.length === 1 && r.months[0] === m)?.label ?? rangeLabel)} />
        </Card>
        <Card title="Department Completion Comparison" action="View Details" onAction={() => setModal("departments")}>
          {deptRows.length ? <HBarChart rows={deptRows.slice(0, 8)} active={dept} onPick={(d) => setDept((v) => (v === d ? ALL_DEPTS : d))} /> : <Empty>No departments in this view.</Empty>}
        </Card>
        <Card title="Report Distribution" action="View Details" onAction={() => setModal("distribution")}>
          {distribution.total ? (
            <div className="flex items-center gap-3 py-1">
              <BigDonut rows={distribution.rows} total={distribution.total} active={selectedType} centerLabel="Reports" size={128} stroke={19} gap={0} large onSelect={(k) => setReportType((v) => (v === k ? ALL_TYPES : k))} />
              <ul className="min-w-0 flex-1 space-y-2">
                {distribution.rows.map((r) => (
                  <li key={r.key}>
                    <button type="button" onClick={() => setReportType((v) => (v === r.key ? ALL_TYPES : r.key))} className={cn("flex w-full items-center justify-between gap-1 rounded px-1 py-0.5 text-[11px] hover:bg-slate-50", selectedType === r.key && "bg-[#eef4ff]")}>
                      <span className="flex min-w-0 items-center gap-1.5 text-[#334155]"><span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: r.color }} /><span className="truncate">{r.label}</span></span>
                      <span className="font-semibold text-[#0f1b3d]" title={`${r.value} reports`}>{pct(r.value, distribution.total)}%</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : <Empty>No reports generated in this view.</Empty>}
        </Card>
      </div>

      {/* ROW 2 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,0.72fr)_minmax(0,1.33fr)_340px]">
        <Card title="Training Hours by Month" action="View Details" onAction={() => setModal("hours")}>
          <HoursChart rows={monthly} />
        </Card>
        <Card title="Course Performance" action="View All" onAction={() => setModal("courses")}>
          {courseRows.length ? <CourseTable rows={courseRows} onPick={(c) => setCourse((v) => (v === c ? ALL_COURSES : c))} /> : <Empty>No courses in this view.</Empty>}
        </Card>
        <Card title="Recent Report Activity" action="View All" onAction={() => setModal("history")}>
          {reportsNow.length ? (
            <ul className="space-y-1">{[...reportsNow].sort((a, b) => b.generatedAt - a.generatedAt).slice(0, 5).map((r) => <ActivityRow key={r.id} r={r} onDownload={() => { download(`${r.title.toLowerCase().replace(/\W+/g, "-")}.csv`, reportLines(r.type)); setToast(`Downloaded "${r.title}"`); }} />)}</ul>
          ) : <Empty>No reports generated in this view.</Empty>}
        </Card>
      </div>

      {/* ROW 3 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-[16px] font-bold text-[#0f1b3d]"><Lightbulb className="h-5 w-5 fill-[#1a5cff] text-[#1a5cff]" />Top Insights</h2>
            <button type="button" onClick={() => setModal("insights")} className="text-[12.5px] font-semibold text-[#1a5cff] hover:underline">View All</button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {insights.slice(0, 4).map((i) => <InsightCard key={i.key} insight={i} onClick={() => setModal(i.go)} />)}
          </div>
        </section>
        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <h2 className="mb-3 text-[16px] font-bold text-[#0f1b3d]">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-2.5">
            <Quick icon={<span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1a5cff] text-white"><Plus className="h-4 w-4" /></span>} tone="bg-[#eef4ff]" title="Generate Custom Report" sub="Create a new report" onClick={() => setModal("custom")} />
            <Quick icon={<CalendarClock className="h-7 w-7 text-[#16a34a]" />} tone="bg-[#ecfdf3]" title="Schedule Report" sub="Automate report delivery" onClick={() => setModal("schedule")} />
            <Quick icon={<Download className="h-7 w-7 text-[#16a34a]" />} tone="bg-[#f0fdf4]" title="Download Templates" sub="Use predefined templates" onClick={() => setModal("templates")} />
            <Quick icon={<History className="h-7 w-7 text-[#1a5cff]" />} tone="bg-[#eef4ff]" title="View Report History" sub="Access past reports" onClick={() => setModal("history")} />
          </div>
        </section>
      </div>

      {/* ---------------- modals ---------------- */}

      {modal === "performance" && (
        <ModalShell title="Learning performance" subtitle={`Monthly enrollments, completions and completion rate${dept !== ALL_DEPTS ? ` · ${dept}` : ""}${course !== ALL_COURSES ? ` · ${course}` : ""}`} onClose={() => setModal(null)}>
          <SimpleTable head={["Month", "Enrollments", "Completions", "Completion rate"]} rows={monthly.map((m) => [`${m.label}${m.selected ? " •" : ""}`, fmt(m.enrollments), fmt(m.completions), `${Math.round(m.rate)}%`])} />
          <p className="mt-2 text-[11px] text-slate-500">• months in the selected date range. Click a month in the chart to report on it.</p>
        </ModalShell>
      )}
      {modal === "departments" && (
        <ModalShell title="Department comparison" subtitle={range.label} onClose={() => setModal(null)}>
          <SimpleTable head={["Department", "Completion", "Compliance", "Participation", "Enrollments"]} rows={deptRows.map((d) => [d.name, `${d.rate}%`, `${d.compliance}%`, `${d.participation}%`, fmt(d.enrollments)])} onRow={(i) => { setDept(deptRows[i].name); setModal(null); }} />
        </ModalShell>
      )}
      {modal === "compliance" && (
        <ModalShell title="Compliance score by department" subtitle={range.label} onClose={() => setModal(null)}>
          <SimpleTable head={["Department", "Compliance"]} rows={[...deptRows].sort((a, b) => b.compliance - a.compliance).map((d) => [d.name, `${d.compliance}%`])} />
        </ModalShell>
      )}
      {modal === "participation" && (
        <ModalShell title="Participation by department" subtitle={`${range.label} · share of employees taking part in learning`} onClose={() => setModal(null)}>
          <SimpleTable head={["Department", "Employees", "Participation"]} rows={[...deptRows].sort((a, b) => b.participation - a.participation).map((d) => [d.name, fmt(DEPARTMENT_HEADCOUNT[d.name]), `${d.participation}%`])} />
        </ModalShell>
      )}
      {modal === "coverage" && (
        <ModalShell title="Department coverage" subtitle={`${now.activeDepts.size} of ${dept === ALL_DEPTS ? REPORT_DEPARTMENTS.length : 1} departments had learning activity`} onClose={() => setModal(null)}>
          <SimpleTable head={["Department", "Status"]} rows={REPORT_DEPARTMENTS.filter((d) => dept === ALL_DEPTS || d === dept).map((d) => [d, now.activeDepts.has(d) ? "Active" : "No activity"])} />
        </ModalShell>
      )}
      {modal === "distribution" && (
        <ModalShell title="Report distribution" subtitle={`${distribution.total} reports · ${range.label}`} onClose={() => setModal(null)}>
          <SimpleTable head={["Report type", "Reports", "Share"]} rows={distribution.rows.map((r) => [r.label, String(r.value), `${pct(r.value, distribution.total)}%`])} onRow={(i) => { setReportType(distribution.rows[i].key); setModal(null); }} />
        </ModalShell>
      )}
      {modal === "hours" && (
        <ModalShell title="Training hours" subtitle="Hours of learning completed per month" onClose={() => setModal(null)}>
          <SimpleTable head={["Month", "Training hours", "Change"]} rows={monthly.map((m, i) => [m.label, fmt(m.hours), i ? `${change(m.hours, monthly[i - 1].hours) >= 0 ? "+" : ""}${change(m.hours, monthly[i - 1].hours)}%` : "—"])} />
        </ModalShell>
      )}
      {modal === "courses" && (
        <ModalShell title="Course performance" subtitle={`All-time results${dept !== ALL_DEPTS ? ` · ${dept}` : ""}`} onClose={() => setModal(null)}>
          <SimpleTable head={["Course", "Enrollments", "Completion", "Avg. score", "Status"]} rows={courseRows.map((c) => [c.course, fmt(c.enrollments), `${c.completion}%`, `${c.score}%`, courseStatus(c.completion).label])} onRow={(i) => { setCourse(courseRows[i].course); setModal(null); }} />
        </ModalShell>
      )}
      {modal === "insights" && (
        <ModalShell title="Insights" subtitle={range.label} onClose={() => setModal(null)}>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">{insights.map((i) => <InsightCard key={i.key} insight={i} onClick={() => setModal(i.go)} />)}</div>
        </ModalShell>
      )}
      {modal === "history" && (
        <HistoryModal
          reports={scopedReports}
          onClose={() => setModal(null)}
          onDownload={(r) => { download(`${r.title.toLowerCase().replace(/\W+/g, "-")}.csv`, reportLines(r.type)); setToast(`Downloaded "${r.title}"`); }}
        />
      )}
      {modal === "custom" && (
        <FormModal
          title="Generate custom report"
          subtitle="Uses the current date range, department and course filters"
          submitLabel="Generate"
          onClose={() => setModal(null)}
          fields={[
            { name: "name", label: "Report name", placeholder: "e.g. Q1 Leadership Review" },
            { name: "type", label: "Report type", options: REPORT_TYPES, initial: selectedType ?? "Learning Performance" },
            { name: "format", label: "Format", options: ["CSV", "XLSX", "PDF"], initial: "CSV" },
          ]}
          onSubmit={(v) => {
            const name = v.name.trim();
            if (!name) return "Give the report a name.";
            download(`${name.toLowerCase().replace(/\W+/g, "-")}.csv`, reportLines(v.type));
            logReport(name, v.type as ReportType, v.format as OrgReport["format"]);
            setToast(`"${name}" generated${v.format !== "CSV" ? " (downloaded as CSV)" : ""}`);
            setModal(null);
            return null;
          }}
        />
      )}
      {modal === "schedule" && (
        <ScheduleModal
          schedules={schedules}
          defaultType={selectedType ?? "Learning Performance"}
          dept={dept}
          onClose={() => setModal(null)}
          onAdd={(s) => { setSchedules((list) => [...list, s]); setToast(`${s.frequency} ${s.type} report scheduled for ${s.recipients}`); }}
          onToggle={(id) => setSchedules((list) => list.map((s) => (s.id === id ? { ...s, active: !s.active } : s)))}
          onRemove={(id) => setSchedules((list) => list.filter((s) => s.id !== id))}
        />
      )}
      {modal === "templates" && (
        <ModalShell title="Report templates" subtitle="Download a predefined template to start a report" onClose={() => setModal(null)}>
          <ul className="space-y-1.5">
            {REPORT_TYPES.filter((t) => t !== "Other").map((t) => (
              <li key={t}>
                <button type="button" onClick={() => { download(`template-${t.toLowerCase().replace(/\W+/g, "-")}.csv`, reportLines(t).map((row, i) => (i === 0 || !row.length ? row : [row[0], ...row.slice(1).map(() => "")]))); setToast(`${t} template downloaded`); }}
                  className="flex w-full items-center gap-3 rounded-lg border border-slate-100 px-3 py-2 text-left hover:border-[#bfd6fd] hover:bg-[#f8fbff]">
                  <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", TYPE_TONE[t])}><FileSpreadsheet className="h-4 w-4" /></span>
                  <span className="flex-1 text-[12.5px] font-semibold text-[#0f1b3d]">{t} template</span>
                  <Download className="h-4 w-4 text-slate-400" />
                </button>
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

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-[12px] font-medium text-[#334155]">
      {label}
      {children}
    </label>
  );
}

function Card({ title, action, onAction, children }: { title: string; action: string; onAction: () => void; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="text-[16px] font-bold text-[#0f1b3d]">{title}</h2>
        <button type="button" onClick={onAction} className="flex-none text-[12px] font-semibold text-[#1a5cff] hover:underline">{action}</button>
      </div>
      {children}
    </section>
  );
}

function niceMax(v: number, steps = [100, 250, 500, 1000, 2000, 2500, 5000]) {
  return steps.find((s) => s >= v) ?? Math.ceil(v / 1000) * 1000;
}

/** grouped bars (enrollments, completions) with the completion rate as a line on the same scale (100% = top) */
function ComboChart({ rows, onPick }: { rows: { month: string; label: string; enrollments: number; completions: number; rate: number; selected: boolean }[]; onPick: (month: string) => void }) {
  const W = 400;
  const H = 200;
  const L = 34;
  const R = 12;
  const T = 30;
  const B = 22;
  const max = niceMax(Math.max(100, ...rows.map((r) => r.enrollments)));
  const slot = (W - L - R) / rows.length;
  const y = (v: number) => T + ((max - v) * (H - T - B)) / max;
  const cx = (i: number) => L + slot * i + slot / 2;
  const line = rows.map((r, i) => `${i ? "L" : "M"}${cx(i)},${y((r.rate / 100) * max)}`).join(" ");
  const last = [...rows].reverse().find((r) => r.selected) ?? rows[rows.length - 1];
  const li = rows.indexOf(last);
  const bx = Math.min(Math.max(cx(li) - 22, L), W - R - 44);
  return (
    <div>
      <div className="mb-1 flex flex-wrap items-center gap-4 text-[11.5px] text-[#1e3a6e]">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#2563eb]" />Enrollments</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#34d399]" />Completions</span>
        <span className="flex items-center gap-1.5"><svg width="22" height="8" aria-hidden="true"><path d="M1 4h20" stroke="#2563eb" strokeWidth="1.6" /><circle cx="11" cy="4" r="3" fill="#fff" stroke="#2563eb" strokeWidth="1.6" /></svg>Completion Rate</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Learning performance overview">
        {[0, 0.2, 0.4, 0.6, 0.8, 1].map((f) => Math.round(max * f)).map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#f1f5f9" />
            <text x={L - 6} y={y(v) + 3.5} textAnchor="end" fontSize="9.5" fill="#1e3a6e">{v}</text>
          </g>
        ))}
        {rows.map((r, i) => {
          const bw = Math.min(16, slot * 0.28);
          return (
            <g key={r.month} className="cursor-pointer" onClick={() => onPick(r.month)}>
              <rect x={cx(i) - slot / 2} y={T} width={slot} height={H - T - B} fill="transparent" />
              <rect x={cx(i) - bw - 1} y={y(r.enrollments)} width={bw} height={Math.max(0, y(0) - y(r.enrollments))} rx="2" fill="#2563eb" />
              <rect x={cx(i) + 1} y={y(r.completions)} width={bw} height={Math.max(0, y(0) - y(r.completions))} rx="2" fill="#34d399" />
              <text x={cx(i)} y={H - 6} textAnchor="middle" fontSize="10" fill={r.selected ? "#1a5cff" : "#1e3a6e"} fontWeight={r.selected ? 700 : 400}>{r.label}</text>
              <title>{`${r.label}: ${r.enrollments} enrollments, ${r.completions} completions (${Math.round(r.rate)}%)`}</title>
            </g>
          );
        })}
        <path d={line} fill="none" stroke="#2563eb" strokeWidth="2" pointerEvents="none" />
        {rows.map((r, i) => <circle key={`p${r.month}`} cx={cx(i)} cy={y((r.rate / 100) * max)} r="3.8" fill="#fff" stroke="#2563eb" strokeWidth="2" pointerEvents="none" />)}
        <g pointerEvents="none">
          <rect x={bx} y={y((last.rate / 100) * max) - 30} width="44" height="20" rx="5" fill="#1a5cff" />
          <text x={bx + 22} y={y((last.rate / 100) * max) - 16} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#fff">{Math.round(last.rate)}%</text>
        </g>
      </svg>
    </div>
  );
}

function HBarChart({ rows, active, onPick }: { rows: { name: string; rate: number }[]; active: string; onPick: (d: string) => void }) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-1.5 text-[11.5px] text-[#1e3a6e]"><span className="h-2.5 w-2.5 rounded-full bg-[#2563eb]" />Completion Rate</div>
      <ul className="space-y-1">
        {rows.map((r) => (
          <li key={r.name}>
            <button type="button" onClick={() => onPick(r.name)} title={`Show ${r.name}`} className={cn("grid w-full grid-cols-[104px_1fr_32px] items-center gap-2 rounded px-1 py-[3px] text-left text-[11px] hover:bg-slate-50", active === r.name && "bg-[#eef4ff]")}>
              <span className="truncate text-[#1e3a6e]">{r.name}</span>
              <span className="h-3 rounded-sm bg-slate-50"><span className="block h-full rounded-sm bg-[#3b82f6]" style={{ width: `${r.rate}%` }} /></span>
              <span className="text-right text-[#334155]">{r.rate}%</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="ml-[112px] mr-[40px] mt-1 flex justify-between text-[9.5px] text-[#1e3a6e]">{[0, 20, 40, 60, 80, 100].map((v) => <span key={v}>{v}</span>)}</div>
    </div>
  );
}

function HoursChart({ rows }: { rows: { month: string; label: string; hours: number; selected: boolean }[] }) {
  const W = 300;
  const H = 190;
  const L = 36;
  const R = 8;
  const T = 22;
  const B = 22;
  const max = niceMax(Math.max(500, ...rows.map((r) => r.hours)));
  const slot = (W - L - R) / rows.length;
  const y = (v: number) => T + ((max - v) * (H - T - B)) / max;
  return (
    <div>
      <div className="mb-1 flex items-center gap-1.5 text-[11.5px] text-[#1e3a6e]"><span className="h-2.5 w-2.5 rounded-full bg-[#2563eb]" />Training Hours</div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Training hours by month">
        {[0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f)).map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#f1f5f9" />
            <text x={L - 6} y={y(v) + 3.5} textAnchor="end" fontSize="9.5" fill="#1e3a6e">{fmt(v)}</text>
          </g>
        ))}
        {rows.map((r, i) => {
          const bw = slot * 0.56;
          const x = L + slot * i + (slot - bw) / 2;
          return (
            <g key={r.month}>
              <rect x={x} y={y(r.hours)} width={bw} height={Math.max(0, y(0) - y(r.hours))} rx="2" fill="#2563eb" />
              <text x={x + bw / 2} y={y(r.hours) - 4} textAnchor="middle" fontSize="9.5" fill="#1e3a6e">{fmt(r.hours)}</text>
              <text x={x + bw / 2} y={H - 6} textAnchor="middle" fontSize="10" fill={r.selected ? "#1a5cff" : "#1e3a6e"} fontWeight={r.selected ? 700 : 400}>{r.label}</text>
              <title>{`${r.label}: ${fmt(r.hours)} training hours`}</title>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function CourseTable({ rows, onPick }: { rows: { course: string; enrollments: number; completion: number; score: number }[]; onPick: (c: string) => void }) {
  return (
    <table className="w-full whitespace-nowrap text-[11.5px]">
      <thead>
        <tr className="bg-[#f8fafc] text-left text-[11px] font-medium text-[#334155]">
          <th className="rounded-l-md px-2 py-1.5">#</th>
          <th className="px-1 py-1.5">Course Name</th>
          <th className="px-1 py-1.5 text-center">Enrollments</th>
          <th className="px-1 py-1.5 text-center">Completion</th>
          <th className="px-1 py-1.5 text-center">Avg. Score</th>
          <th className="rounded-r-md px-1 py-1.5">Status</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {rows.map((c, i) => {
          const s = courseStatus(c.completion);
          return (
            <tr key={c.course} onClick={() => onPick(c.course)} className="cursor-pointer hover:bg-slate-50" title={`Filter the screen by ${c.course}`}>
              <td className="px-2 py-1.5 text-slate-600">{i + 1}</td>
              <td className="px-1 py-1.5 text-[#0f1b3d]">{c.course}</td>
              <td className="px-1 py-1.5 text-center">{fmt(c.enrollments)}</td>
              <td className="px-1 py-1.5 text-center">{c.completion}%</td>
              <td className="px-1 py-1.5 text-center">{c.score}%</td>
              <td className="px-1 py-1.5"><span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold", s.cls)}><span className="h-1.5 w-1.5 rounded-full bg-current" />{s.label}</span></td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function ActivityRow({ r, onDownload }: { r: OrgReport; onDownload: () => void }) {
  return (
    <li>
      <button type="button" onClick={onDownload} title="Download this report" className="flex w-full items-start gap-3 rounded-lg px-1 py-1.5 text-left hover:bg-slate-50">
        <span className={cn("flex h-8 w-8 flex-none items-center justify-center rounded-lg", TYPE_TONE[r.type])}><FileText className="h-4 w-4" /></span>
        <span className="min-w-0 flex-1 leading-snug">
          <span className="block truncate text-[12px] font-semibold text-[#0f1b3d]">{r.title}</span>
          <span className="block truncate text-[11px] text-slate-500">Generated by {r.generatedBy}</span>
        </span>
        <span className="flex-none text-[10.5px] text-slate-400">{ago(r.generatedAt)}</span>
      </button>
    </li>
  );
}

function InsightCard({ insight, onClick }: { insight: { icon: ReactNode; tone: string; value: string; text: string }; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex items-start gap-3 rounded-xl border border-slate-100 p-3 text-left transition hover:border-[#bfd6fd] hover:shadow-sm">
      <span className={cn("flex h-10 w-10 flex-none items-center justify-center rounded-xl", insight.tone)}>{insight.icon}</span>
      <span className="min-w-0">
        <span className="block truncate text-[14px] font-extrabold text-[#0f1b3d]">{insight.value}</span>
        <span className="block text-[11.5px] leading-snug text-slate-500">{insight.text}</span>
      </span>
    </button>
  );
}

function SimpleTable({ head, rows, onRow }: { head: string[]; rows: string[][]; onRow?: (i: number) => void }) {
  return (
    <div className="max-h-[60vh] overflow-y-auto">
      <table className="w-full text-[12px]">
        <thead><tr className="text-left text-slate-500">{head.map((h, i) => <th key={h} className={cn("py-1.5", i && "text-right")}>{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((r, i) => (
            <tr key={r[0] + i} onClick={onRow ? () => onRow(i) : undefined} className={onRow ? "cursor-pointer hover:bg-slate-50" : undefined}>
              {r.map((c, k) => <td key={k} className={cn("py-1.5", k ? "text-right text-slate-600" : "font-medium text-[#0f1b3d]")}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function HistoryModal({ reports, onClose, onDownload }: { reports: OrgReport[]; onClose: () => void; onDownload: (r: OrgReport) => void }) {
  const [q, setQ] = useState("");
  const list = [...reports]
    .filter((r) => !q.trim() || [r.title, r.type, r.generatedBy, r.department ?? "organization"].some((v) => v.toLowerCase().includes(q.trim().toLowerCase())))
    .sort((a, b) => b.generatedAt - a.generatedAt);
  return (
    <ModalShell title="Report history" subtitle={`${list.length} reports for the current department / course / type filters`} onClose={onClose}>
      <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title, type or person…" className="mb-3 h-9 w-full rounded-lg border border-slate-200 px-3 text-[12.5px] focus:border-[#1a5cff] focus:outline-none" />
      <ul className="max-h-[55vh] space-y-1 overflow-y-auto">
        {list.slice(0, 200).map((r) => (
          <li key={r.id} className="flex items-center gap-3 rounded-lg px-1 py-1.5 hover:bg-slate-50">
            <span className={cn("flex h-8 w-8 flex-none items-center justify-center rounded-lg", TYPE_TONE[r.type])}><FileText className="h-4 w-4" /></span>
            <span className="min-w-0 flex-1 leading-snug">
              <span className="block truncate text-[12px] font-semibold text-[#0f1b3d]">{r.title}</span>
              <span className="block truncate text-[11px] text-slate-500">{r.type} · {r.department ?? "Organization-wide"} · {r.generatedBy} · {ago(r.generatedAt)}</span>
            </span>
            <span className="flex-none rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">{r.format}</span>
            <button type="button" onClick={() => onDownload(r)} aria-label={`Download ${r.title}`} className="flex-none rounded-md p-1.5 text-slate-500 hover:bg-[#eef4ff] hover:text-[#1a5cff]"><Download className="h-4 w-4" /></button>
          </li>
        ))}
        {!list.length && <Empty>No reports match.</Empty>}
      </ul>
    </ModalShell>
  );
}

function ScheduleModal({ schedules, defaultType, dept, onClose, onAdd, onToggle, onRemove }: {
  schedules: OrgReportSchedule[];
  defaultType: ReportType;
  dept: string;
  onClose: () => void;
  onAdd: (s: OrgReportSchedule) => void;
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const [type, setType] = useState<ReportType>(defaultType);
  const [frequency, setFrequency] = useState<OrgReportSchedule["frequency"]>("Monthly");
  const [recipients, setRecipients] = useState("");
  const [start, setStart] = useState("2025-02-01");
  const [error, setError] = useState<string | null>(null);
  const input = "h-9 w-full rounded-lg border border-slate-200 px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none";
  return (
    <ModalShell title="Schedule report" subtitle="Deliver a report automatically by email" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const emails = recipients.split(/[,;\s]+/).filter(Boolean);
          if (!emails.length) return setError("Add at least one recipient email.");
          if (emails.some((m) => !/^\S+@\S+\.\S+$/.test(m))) return setError("One of the recipient emails isn't valid.");
          if (!start || start < "2025-01-31") return setError("Pick a start date from today onwards.");
          if (schedules.some((s) => s.type === type && s.frequency === frequency && s.recipients === emails.join(", ") && s.department === (dept === ALL_DEPTS ? null : dept))) return setError("This schedule already exists.");
          onAdd({ id: uid("sch"), type, frequency, recipients: emails.join(", "), department: dept === ALL_DEPTS ? null : dept, nextRun: start, active: true });
          setRecipients("");
          setError(null);
        }}
        className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600"
      >
        <label className="flex flex-col gap-1">Report type<select value={type} onChange={(e) => setType(e.target.value as ReportType)} className={input}>{REPORT_TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label className="flex flex-col gap-1">Frequency<select value={frequency} onChange={(e) => setFrequency(e.target.value as OrgReportSchedule["frequency"])} className={input}>{["Weekly", "Monthly", "Quarterly"].map((f) => <option key={f}>{f}</option>)}</select></label>
        <label className="col-span-2 flex flex-col gap-1">Recipients<input value={recipients} onChange={(e) => setRecipients(e.target.value)} placeholder="name@company.com, team@company.com" className={input} /></label>
        <label className="flex flex-col gap-1">First delivery<input type="date" value={start} min="2025-01-31" onChange={(e) => setStart(e.target.value)} className={input} /></label>
        <span className="flex flex-col justify-end text-[11px] text-slate-500">Scope: {dept === ALL_DEPTS ? "whole organization" : dept}</span>
        {error && <p className="col-span-2 text-[11.5px] text-rose-600">{error}</p>}
        <div className="col-span-2 flex justify-end"><button type="submit" className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1450e6]"><CalendarClock className="h-3.5 w-3.5" />Add schedule</button></div>
      </form>
      <p className="mb-1.5 mt-5 text-xs font-semibold text-[#0f1b3d]">Scheduled reports ({schedules.length})</p>
      <ul className="space-y-1">
        {schedules.map((s) => (
          <li key={s.id} className="flex items-center gap-3 rounded-lg border border-slate-100 px-2.5 py-1.5">
            <span className="min-w-0 flex-1 leading-snug">
              <span className={cn("block truncate text-[12px] font-semibold", s.active ? "text-[#0f1b3d]" : "text-slate-400")}>{s.frequency} · {s.type}</span>
              <span className="block truncate text-[11px] text-slate-500">{s.recipients} · {s.department ?? "Organization-wide"} · next {s.nextRun}</span>
            </span>
            <button type="button" onClick={() => onToggle(s.id)} aria-label={s.active ? "Pause schedule" : "Resume schedule"} title={s.active ? "Pause" : "Resume"} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100">{s.active ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}</button>
            <button type="button" onClick={() => onRemove(s.id)} aria-label="Delete schedule" className="rounded-md p-1.5 text-rose-500 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /></button>
          </li>
        ))}
        {!schedules.length && <Empty>No scheduled reports.</Empty>}
      </ul>
      <Footer><PrimaryButton onClick={onClose}>Done</PrimaryButton></Footer>
    </ModalShell>
  );
}

