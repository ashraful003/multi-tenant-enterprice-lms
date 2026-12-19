"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  BarChart3,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Eye,
  Filter,
  Flame,
  Layers,
  LayoutGrid,
  MapPinned,
  MoreHorizontal,
  PlayCircle,
  Route,
  Search,
  Send,
  Star,
  Target,
  TriangleAlert,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import { Empty, Footer, MenuItem, ModalShell, PersonAvatar, PrimaryButton, QuoteHero, Select } from "@/components/org-admin/ui";
import { useSession } from "@/components/providers/SessionProvider";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import {
  DAY_MS,
  DEPARTMENT_NAMES,
  DEPT_SHORT,
  LEARNING_PATHS,
  PEOPLE_PHOTOS,
  SKILL_CATEGORIES,
  SKILL_ROLES,
  SKILLS_NOW,
  TREND_MONTHS,
  levelOf,
  type CompetencyUpdate,
  type DeptRoleRecord,
  type DevelopmentArea,
  type GapUrgency,
  type Skill,
  type SkillCategory,
  type SkillGap,
  type SkillLevel,
} from "@/lib/data/orgSkills";
import { cn } from "@/lib/utils";

const FOOTER: [string, string] = ["People develop people. Together.", "Learn · Grow · Perform"];
const ALL_DEPTS = "All Departments";
const ALL_ROLES = "All Roles";
const ALL_CATS = "All Skill Categories";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_AGO = SKILLS_NOW - 30 * DAY_MS;
const PATH_FOR: Record<SkillCategory, string> = {
  Leadership: "Strategic Leadership Program",
  Communication: "Communication Mastery",
  "Technical Skills": "Data Analytics Foundations",
  "Problem Solving": "Project Management Professional",
  "Digital Literacy": "Digital Skills Bootcamp",
};

/** skill-specific path where one exists, otherwise the category default */
const SKILL_PATH: Record<string, string> = {
  "Cloud Architecture": "Cloud Practitioner Path",
  "Cloud Security": "Cloud Practitioner Path",
  Cybersecurity: "Cybersecurity Fundamentals",
  "Digital Security Awareness": "Cybersecurity Fundamentals",
  "People Management": "People Manager Essentials",
  "Coaching & Mentoring": "People Manager Essentials",
  "Performance Management": "People Manager Essentials",
  "Project Management": "Project Management Professional",
  "Agile & Scrum": "Project Management Professional",
  "Data Analysis": "Data Analytics Foundations",
  "Strategic Planning": "Strategic Leadership Program",
};
const recommendedPath = (g: SkillGap) => SKILL_PATH[g.skill] ?? PATH_FOR[g.category];

const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const pctChange = (now: number, prev: number) => (prev ? Math.round(((now - prev) / prev) * 100) : 0);
function fmtWhen(ms: number) {
  const age = SKILLS_NOW - ms;
  if (age < 60_000) return "Just now";
  if (age < 3600_000) return `${Math.floor(age / 60_000)} min ago`;
  if (age < 6 * 3600_000) return `${Math.floor(age / 3600_000)} hour${age >= 2 * 3600_000 ? "s" : ""} ago`;
  const d = new Date(ms);
  return `${MONTHS[d.getMonth()]} ${String(d.getDate()).padStart(2, "0")}, ${d.getFullYear()}`;
}

const LEVEL_STYLE: Record<SkillLevel, { pill: string; dot: string; color: string }> = {
  Advanced: { pill: "bg-[#eafaf0] text-[#15803d]", dot: "bg-[#16a34a]", color: "#2f7bf6" },
  Intermediate: { pill: "bg-[#fff6e3] text-[#9a5b06]", dot: "bg-[#f6b23a]", color: "#1fae6b" },
  Beginner: { pill: "bg-[#ffecee] text-[#c0263b]", dot: "bg-[#ef4444]", color: "#f6b23a" },
  "Not Assessed": { pill: "bg-slate-100 text-slate-500", dot: "bg-slate-400", color: "#f2667a" },
};
const DIST_LEVELS: SkillLevel[] = ["Advanced", "Intermediate", "Beginner", "Not Assessed"];
const URGENCY_STYLE: Record<GapUrgency, string> = { High: "bg-[#ffecee] text-[#c0263b]", Medium: "bg-[#fff6e3] text-[#b45309]", Low: "bg-slate-100 text-slate-500" };

type Modal =
  | { kind: "matrix" }
  | { kind: "dept"; dept: string }
  | { kind: "assess"; dept?: string }
  | { kind: "assign"; dept?: string }
  | { kind: "map" }
  | { kind: "distribution"; level?: SkillLevel }
  | { kind: "gaps" }
  | { kind: "areas" }
  | { kind: "updates" }
  | { kind: "readiness" }
  | null;

export function OrgSkillsScreen() {
  const { user } = useSession();
  const actor = user.name || "HR-L&D Manager";
  const [deptRoles, , s1, r1] = usePlatformCollection<DeptRoleRecord>("org.skillDeptRoles");
  const [skills, , s2, r2] = usePlatformCollection<Skill>("org.skills");
  const [gaps, setGaps, s3, r3] = usePlatformCollection<SkillGap>("org.skillGaps");
  const [areas, setAreas, s4, r4] = usePlatformCollection<DevelopmentArea>("org.developmentAreas");
  const [updates, setUpdates, s5, r5] = usePlatformCollection<CompetencyUpdate>("org.competencyUpdates");
  const status = combineStatus(s1, s2, s3, s4, s5);

  const [search, setSearch] = useState("");
  const [dept, setDept] = useState<string>(ALL_DEPTS);
  const [role, setRole] = useState<string>(ALL_ROLES);
  const [category, setCategory] = useState<string>(ALL_CATS);
  const [trendRange, setTrendRange] = useState("Last 6 Months");
  const [menu, setMenu] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<string | null>(null);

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

  const hasFilters = !!search.trim() || dept !== ALL_DEPTS || role !== ALL_ROLES || category !== ALL_CATS;
  const resetFilters = () => {
    setSearch("");
    setDept(ALL_DEPTS);
    setRole(ALL_ROLES);
    setCategory(ALL_CATS);
  };
  const cats: SkillCategory[] = category === ALL_CATS ? SKILL_CATEGORIES : [category as SkillCategory];

  // the department × role records in view; search matches departments first, then roles
  const scoped = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = deptRoles.filter((r) => (dept === ALL_DEPTS || r.department === dept) && (role === ALL_ROLES || r.role === role));
    if (q) {
      const byDept = list.filter((r) => r.department.toLowerCase().includes(q) || DEPT_SHORT[r.department].toLowerCase().includes(q));
      list = byDept.length ? byDept : list.filter((r) => r.role.toLowerCase().includes(q));
    }
    return list;
  }, [deptRoles, search, dept, role]);
  const scopedDepts = useMemo(() => DEPARTMENT_NAMES.filter((d) => scoped.some((r) => r.department === d)), [scoped]);
  const scopedRoles = useMemo(() => new Set(scoped.map((r) => r.role)), [scoped]);
  const deptWeight = useMemo(() => Object.fromEntries(scopedDepts.map((d) => [d, scoped.filter((r) => r.department === d).reduce((s, r) => s + r.assessed, 0)])), [scoped, scopedDepts]);

  /** assessed-weighted score of a set of records over the categories in view */
  const scoreOf = (recs: DeptRoleRecord[], only?: SkillCategory) => {
    const a = recs.reduce((s, r) => s + r.assessed, 0);
    if (!a) return null;
    const cs = only ? [only] : cats;
    return recs.reduce((s, r) => s + r.assessed * (cs.reduce((x, c) => x + r.scores[c], 0) / cs.length), 0) / a;
  };

  const matrix = useMemo(
    () =>
      scopedDepts.map((d) => {
        const recs = scoped.filter((r) => r.department === d);
        return { dept: d, cells: cats.map((c) => ({ c, score: scoreOf(recs, c)! })), avg: scoreOf(recs)!, recs };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scoped, scopedDepts, category],
  );

  const scopedSkills = useMemo(() => skills.filter((s) => cats.includes(s.category)), [skills, category]); // eslint-disable-line react-hooks/exhaustive-deps
  /** a skill's level inside the departments in view */
  const skillScore = (s: Skill) => {
    const entries = scopedDepts.filter((d) => s.byDept[d] !== undefined);
    const w = entries.reduce((x, d) => x + deptWeight[d], 0);
    return entries.length && w ? entries.reduce((x, d) => x + s.byDept[d] * deptWeight[d], 0) / w : null;
  };

  const distribution = useMemo(() => {
    const counts = Object.fromEntries(DIST_LEVELS.map((l) => [l, 0])) as Record<SkillLevel, number>;
    for (const s of scopedSkills) counts[levelOf(skillScore(s))]++;
    return { rows: DIST_LEVELS.map((l) => ({ level: l, value: counts[l], color: LEVEL_STYLE[l].color })), total: scopedSkills.length };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopedSkills, scopedDepts, deptWeight]);

  const visibleGaps = useMemo(() => {
    return gaps
      .filter((g) => scopedDepts.includes(g.department) && scopedRoles.has(g.role) && cats.includes(g.category))
      .sort((a, b) => b.affected - a.affected);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gaps, scopedDepts, scopedRoles, category]);

  const visibleAreas = useMemo(() => areas.filter((a) => cats.includes(a.category) && a.departments.some((d) => scopedDepts.includes(d))), [areas, scopedDepts, category]); // eslint-disable-line react-hooks/exhaustive-deps
  const feed = useMemo(() => updates.filter((u) => scopedDepts.includes(u.department) && scopedRoles.has(u.role) && cats.includes(u.category)).sort((a, b) => b.at - a.at), [updates, scopedDepts, scopedRoles, category]); // eslint-disable-line react-hooks/exhaustive-deps

  const trend = useMemo(() => {
    const a = scoped.reduce((s, r) => s + r.assessed, 0);
    const score = scoreOf(scoped);
    const ready = a ? (scoped.reduce((s, r) => s + r.ready, 0) / a) * 100 : null;
    const delta = (k: "scoreDelta" | "readyDelta", m: number) => (a ? scoped.reduce((s, r) => s + r.assessed * r[k][m], 0) / a : 0);
    return TREND_MONTHS.map((label, m) => ({
      label,
      score: score === null ? null : m === 5 ? score : score + delta("scoreDelta", m),
      ready: ready === null ? null : m === 5 ? ready : Math.max(0, ready + delta("readyDelta", m)),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scoped, category]);

  const kpi = useMemo(() => {
    const assessed = scoped.reduce((s, r) => s + r.assessed, 0);
    const prevAssessed = scoped.reduce((s, r) => s + r.prevAssessed, 0);
    const now = trend[5];
    const prev = trend[4];
    const r1d = (v: number | null) => (v === null ? null : Math.round(v * 10) / 10);
    const high = visibleAreas.filter((x) => x.priority === "High").length;
    const prevHigh = visibleAreas.filter((x) => x.prevPriority === "High").length;
    const openGaps = visibleGaps.length;
    const prevGaps = visibleGaps.filter((g) => g.openedAt < MONTH_AGO).length;
    const newSkills = scopedSkills.filter((s) => s.addedAt > MONTH_AGO).length;
    return {
      skills: scopedSkills.length,
      skillsTrend: pctChange(scopedSkills.length, scopedSkills.length - newSkills),
      assessed,
      assessedTrend: pctChange(assessed, prevAssessed),
      gaps: openGaps,
      gapsTrend: pctChange(openGaps, prevGaps),
      avg: r1d(now.score),
      avgTrend: now.score !== null && prev.score !== null ? +(r1d(now.score)! - r1d(prev.score)!).toFixed(1) : 0,
      ready: now.ready === null ? null : Math.round(now.ready),
      readyTrend: now.ready !== null && prev.ready !== null ? Math.round(now.ready) - Math.round(prev.ready) : 0,
      high,
      highTrend: pctChange(high, prevHigh),
    };
  }, [scoped, trend, visibleAreas, visibleGaps, scopedSkills]);

  /* ---------------- mutations ---------------- */

  const log = (u: Omit<CompetencyUpdate, "id" | "at">) => setUpdates((list) => [{ ...u, id: uid("cu"), at: Math.max(SKILLS_NOW, ...list.map((x) => x.at)) + 60_000 }, ...list]);

  /** `path` null = the recommended path for each gap's skill category */
  const assignPath = (ids: string[], path: string | null) => {
    const targets = gaps.filter((g) => ids.includes(g.id));
    const pathOf = (g: SkillGap) => path ?? recommendedPath(g);
    setGaps((list) => list.map((g) => (ids.includes(g.id) ? { ...g, learningPath: pathOf(g) } : g)));
    targets.forEach((g) => log({ person: actor, text: `assigned ${pathOf(g)}`, detail: `to ${g.affected} ${DEPT_SHORT[g.department]} learners for ${g.skill}`, department: g.department, role: g.role, category: g.category }));
    const people = targets.reduce((s, g) => s + g.affected, 0);
    const names = new Set(targets.map(pathOf));
    setToast(`${names.size === 1 ? [...names][0] : `${names.size} learning paths`} assigned to ${people} employees across ${targets.length} gap${targets.length === 1 ? "" : "s"}.`);
  };
  const closeGap = (g: SkillGap) => {
    setGaps((list) => list.filter((x) => x.id !== g.id));
    log({ person: actor, text: `closed the ${g.skill} gap`, detail: `in ${DEPT_SHORT[g.department]}`, department: g.department, role: g.role, category: g.category });
    setToast(`${g.skill} gap in ${DEPT_SHORT[g.department]} closed.`);
  };
  const togglePriority = (a: DevelopmentArea) => {
    const next = a.priority === "High" ? "Medium" : "High";
    setAreas((list) => list.map((x) => (x.id === a.id ? { ...x, priority: next } : x)));
    setToast(`${a.name} set to ${next} priority.`);
  };
  const runAssessment = (deptName: string | null, cat: SkillCategory | null) => {
    const recs = deptRoles.filter((r) => !deptName || r.department === deptName);
    const people = recs.reduce((s, r) => s + r.headcount, 0);
    const rep = recs[0];
    log({ person: actor, text: `launched a ${cat ?? "full"} skill assessment`, detail: `for ${people} employees in ${deptName ? DEPT_SHORT[deptName] : "all departments"}`, department: deptName ?? rep.department, role: rep.role, category: cat ?? "Leadership" });
    setToast(`Skill assessment sent to ${people} employees${deptName ? ` in ${deptName}` : ""}.`);
  };
  const exportReport = () => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [
      `Skills report${hasFilters ? " (filtered)" : ""}`,
      `Skills tracked,${kpi.skills}`, `Employees assessed,${kpi.assessed}`, `Critical skill gaps,${kpi.gaps}`, `Average competency,${kpi.avg ?? "-"}`, `Role readiness,${kpi.ready ?? "-"}%`, `High priority areas,${kpi.high}`, "",
      ["Department", ...cats, "Avg"].map(esc).join(","),
      ...matrix.map((m) => [m.dept, ...m.cells.map((c) => c.score.toFixed(2)), m.avg.toFixed(2)].map(esc).join(",")),
      "", "Skill,Department,Role,Affected,Urgency,Learning path",
      ...visibleGaps.map((g) => [g.skill, g.department, g.role, g.affected, g.urgency, g.learningPath ?? ""].map(esc).join(",")),
      "", "Skill,Category,Level,Score",
      ...scopedSkills.map((s) => { const v = skillScore(s); return [s.name, s.category, levelOf(v), v === null ? "" : v.toFixed(2)].map(esc).join(","); }),
    ];
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "skills-report.csv";
    a.click();
    URL.revokeObjectURL(url);
    setToast(`Skill report downloaded (${matrix.length} departments, ${visibleGaps.length} gaps).`);
  };

  const shell = (children: ReactNode) => (
    <AppShell screenLabel="Screen 16" sidebarFooter={FOOTER} showHeaderTitle={false} searchPlaceholder="Search for employees, courses, trainers, or anything...">
      {children}
    </AppShell>
  );

  if (status !== "ready") return shell(<PlatformDataState status={status} onRetry={() => { void r1(); void r2(); void r3(); void r4(); void r5(); }} />);

  const chartRows = trendRange === "Last 3 Months" ? trend.slice(-3) : trend;
  const highAreas = visibleAreas.filter((a) => a.priority === "High").sort((a, b) => b.progress - a.progress);

  return shell(
    <>
      <QuoteHero
        breadcrumb="Organization Admin / HR-L&D — Screen 16"
        title="Skills & Competencies"
        description="Track employee skill levels, competency gaps, certifications readiness, and development priorities across the organization."
        stats={[
          { icon: <Building2 className="h-4 w-4" />, label: "Acme Corp" },
          { icon: <Users className="h-4 w-4" />, label: "860 employees", href: "/employees" },
          { icon: <LayoutGrid className="h-4 w-4" />, label: "12 departments", href: "/departments" },
          { icon: <Target className="h-4 w-4" />, label: "Skills drive people. People drive progress." },
        ]}
        tagline={"Better skills\nbuild stronger\nteams."}
        backdrop="alpine"
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi icon={<Layers className="h-6 w-6 fill-[#1d4ed8] text-[#1d4ed8]" strokeWidth={1.6} />} tone="bg-[#e9f1ff]" label="Total Skills Tracked" value={String(kpi.skills)} trend={kpi.skillsTrend} trendText="% vs. last month" onClick={() => setModal({ kind: "map" })} />
        <Kpi icon={<Users className="h-6 w-6 fill-[#1d4ed8] text-[#1d4ed8]" />} tone="bg-[#e9f1ff]" label="Employees Assessed" value={String(kpi.assessed)} trend={kpi.assessedTrend} trendText="% vs. last month" onClick={() => setModal({ kind: "assess" })} />
        <Kpi icon={<TriangleAlert className="h-7 w-7 fill-[#ef4444] text-white" />} tone="bg-[#fff1f1]" label="Critical Skill Gaps" value={String(kpi.gaps)} valueTone="text-[#1d40d8]" trend={kpi.gapsTrend} trendText="% vs. last month" badUp onClick={() => setModal({ kind: "gaps" })} />
        <Kpi icon={<Star className="h-7 w-7 fill-[#f6b23a] text-[#f6b23a]" />} tone="bg-[#fff6e5]" label="Avg Competency Score" value={kpi.avg === null ? "—" : `${kpi.avg.toFixed(1)} / 5`} trend={kpi.avgTrend} decimals trendText=" vs. last month" onClick={() => setModal({ kind: "matrix" })} />
        <Kpi icon={<Target className="h-6 w-6 text-[#16a34a]" strokeWidth={2.6} />} tone="bg-[#e2f6ee]" label="Role Readiness" value={kpi.ready === null ? "—" : `${kpi.ready}%`} trend={kpi.readyTrend} trendText="% vs. last month" onClick={() => setModal({ kind: "readiness" })} />
        <Kpi icon={<BarChart3 className="h-6 w-6 text-[#1d4ed8]" strokeWidth={3} />} tone="bg-[#e9f1ff]" label="High Priority Development Areas" value={String(kpi.high)} trend={kpi.highTrend} trendText="% vs. last month" onClick={() => setModal({ kind: "areas" })} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_370px]">
        {/* COMPETENCY MATRIX */}
        <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="flex flex-col gap-3 p-4 pb-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[17px] font-bold text-[#0f2a6b]">Competency Matrix</h2>
                <p className="text-[12px] text-[#3b5998]">Skill proficiency levels across departments and key skill areas.</p>
              </div>
              <button type="button" onClick={() => setModal({ kind: "matrix" })} className="inline-flex h-9 items-center rounded-lg bg-[#1a5cff] px-4 text-[12.5px] font-medium text-white shadow-sm hover:bg-[#1450e6]">View Full Matrix</button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[160px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" strokeWidth={2.4} />
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search departments or roles..." className="h-9 w-full rounded-lg border border-slate-200 bg-[#f8fbff] pl-9 pr-3 text-[12.5px] placeholder:text-slate-500 focus:border-[#1a5cff] focus:outline-none" />
              </div>
              <Select value={dept} onChange={setDept} options={[ALL_DEPTS, ...DEPARTMENT_NAMES]} label="Department" className="w-[150px]" />
              <Select value={role} onChange={setRole} options={[ALL_ROLES, ...SKILL_ROLES]} label="Role" className="w-[140px]" />
              <Select value={category} onChange={setCategory} options={[ALL_CATS, ...SKILL_CATEGORIES]} label="Skill category" className="w-[150px]" />
              {hasFilters && <button type="button" onClick={resetFilters} className="h-9 rounded-lg bg-[#eef4ff] px-3 text-[12.5px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Reset</button>}
            </div>
          </div>
          <div className="mx-4 mb-4 overflow-x-auto rounded-lg border border-[#e3eaf5]">
            <table className="w-full min-w-[620px] text-[11.5px]">
              <thead>
                <tr className="whitespace-nowrap bg-[#eef4ff] text-left text-[11.5px] font-semibold text-[#0f2a6b]">
                  <th className="py-2.5 pl-3 pr-2">Department / Role</th>
                  {cats.map((c) => <th key={c} className="px-2 py-2.5 text-center"><button type="button" onClick={() => setCategory((x) => (x === c ? ALL_CATS : c))} className="hover:text-[#1a5cff]" title={category === c ? "Show all categories" : `Show only ${c}`}>{c}</button></th>)}
                  <th className="px-2 py-2.5 text-center">Avg Score</th>
                  <th className="px-2 py-2.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8eef7] text-[#1e3a6e]">
                {matrix.map((m) => (
                  <tr key={m.dept} className="hover:bg-[#f8fbff]">
                    <td className="py-2 pl-3 pr-2">
                      <button type="button" onClick={() => setModal({ kind: "dept", dept: m.dept })} className="text-left leading-snug text-[#1d4ed8] hover:underline">{m.dept}</button>
                      {role !== ALL_ROLES && <span className="block text-[10px] text-slate-500">{role}</span>}
                    </td>
                    {m.cells.map(({ c, score }) => {
                      const l = levelOf(score);
                      return (
                        <td key={c} className="px-1 py-2 text-center">
                          <span title={`${c}: ${score.toFixed(2)} / 5`} className={cn("inline-flex min-w-[80px] items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-medium", LEVEL_STYLE[l].pill)}><span className={cn("h-2 w-2 flex-none rounded-full", LEVEL_STYLE[l].dot)} />{l}</span>
                        </td>
                      );
                    })}
                    <td className="px-2 py-2 text-center font-semibold text-[#0f2a6b]">{m.avg.toFixed(1)}</td>
                    <td className="px-2 py-2 text-center">
                      <div className="relative inline-block" data-menu={m.dept}>
                        <button type="button" aria-label={`Actions for ${m.dept}`} onClick={() => setMenu((x) => (x === m.dept ? null : m.dept))} className="rounded-md p-1 text-[#1a5cff] hover:bg-[#eef4ff]"><MoreHorizontal className="h-5 w-5" strokeWidth={2.6} /></button>
                        {menu === m.dept && (
                          <div role="menu" className="absolute right-0 top-7 z-30 w-52 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-left shadow-lg">
                            <MenuItem icon={<Eye className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "dept", dept: m.dept }); }}>View details</MenuItem>
                            <MenuItem icon={<Filter className="h-4 w-4" />} onClick={() => { setMenu(null); setDept(m.dept); }}>Filter to this department</MenuItem>
                            <MenuItem icon={<ClipboardCheck className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "assess", dept: m.dept }); }}>Run skill assessment</MenuItem>
                            <MenuItem icon={<Route className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "assign", dept: m.dept }); }}>Assign learning paths</MenuItem>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {!matrix.length && <tr><td colSpan={cats.length + 3} className="px-4 py-10 text-center text-[12.5px] text-slate-500">No departments or roles match these filters. <button type="button" onClick={resetFilters} className="font-semibold text-[#1a5cff] hover:underline">Reset filters</button></td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        {/* RIGHT COLUMN */}
        <div className="flex min-w-0 flex-col gap-4">
          <Card title="Skill Distribution" action="View Details" onAction={() => setModal({ kind: "distribution" })}>
            <div className="flex items-center gap-4 py-1">
              <LevelDonut rows={distribution.rows} total={distribution.total} onSelect={(l) => setModal({ kind: "distribution", level: l })} />
              <ul className="min-w-0 flex-1 space-y-2.5">
                {distribution.rows.map((r) => (
                  <li key={r.level}>
                    <button type="button" onClick={() => setModal({ kind: "distribution", level: r.level })} className="flex w-full items-start gap-2.5 rounded-md px-1 py-0.5 text-left hover:bg-slate-50">
                      <span className="mt-0.5 h-3.5 w-3.5 flex-none rounded-full" style={{ background: r.color }} />
                      <span className="leading-tight"><span className="block text-[11.5px] text-[#3b5998]">{r.level}</span><span className="block text-[12.5px] font-bold text-[#0f2a6b]">{distribution.total ? Math.round((r.value / distribution.total) * 100) : 0}% ({r.value})</span></span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </Card>
          <Card title="Recent Competency Updates" action="View All" onAction={() => setModal({ kind: "updates" })}>
            {feed.length ? <ul className="divide-y divide-slate-100">{feed.slice(0, 5).map((u) => <UpdateRow key={u.id} u={u} />)}</ul> : <Empty>No competency updates in this view.</Empty>}
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-[1.12fr_1fr_1fr_0.95fr]">
        <Card title="Top Skill Gaps" action="View All" onAction={() => setModal({ kind: "gaps" })}>
          <GapTable rows={visibleGaps.slice(0, 6)} />
        </Card>
        <Card title="Development Priority Areas" action="View All" onAction={() => setModal({ kind: "areas" })}>
          <table className="w-full text-[11.5px]">
            <thead><tr className="bg-[#eef4ff] text-left text-[11px] font-semibold text-[#0f2a6b]"><th className="rounded-l-md px-2 py-2">#</th><th className="px-1 py-2">Priority Area</th><th className="rounded-r-md px-2 py-2">Progress</th></tr></thead>
            <tbody className="divide-y divide-slate-100 text-[#1e3a6e]">
              {highAreas.slice(0, 5).map((a, i) => (
                <tr key={a.id} title={`${a.category} · ${a.departments.map((d) => DEPT_SHORT[d]).join(", ")}`}>
                  <td className="px-2 py-2">{i + 1}</td>
                  <td className="px-1 py-2 leading-snug">{a.name}</td>
                  <td className="px-2 py-2"><span className="flex items-center gap-2"><span className="h-[8px] w-[58px] overflow-hidden rounded-full bg-[#e6edf9]"><span className="block h-full rounded-full bg-[#2f6bf0]" style={{ width: `${a.progress}%` }} /></span><span className="w-8 text-right">{a.progress}%</span></span></td>
                </tr>
              ))}
              {!highAreas.length && <tr><td colSpan={3} className="px-2 py-6 text-center text-slate-500">No high-priority areas in this view.</td></tr>}
            </tbody>
          </table>
        </Card>
        <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="whitespace-nowrap text-[14.5px] font-bold text-[#0f2a6b]">Competency Trend</h2>
            <Select value={trendRange} onChange={setTrendRange} options={["Last 3 Months", "Last 6 Months"]} label="Trend range" className="w-[114px] flex-none [&_select]:pr-6 [&_select]:text-[11.5px]" />
          </div>
          <TrendChart rows={chartRows} />
        </section>
        <Card title="Quick Actions">
          <div className="flex flex-col gap-2">
            <QuickRow icon={<PlayCircle className="h-6 w-6 fill-[#1d4ed8] text-white" strokeWidth={1.8} />} title="Run Skill Assessment" sub="Assess employee skills at scale" onClick={() => setModal({ kind: "assess", dept: dept === ALL_DEPTS ? undefined : dept })} />
            <QuickRow icon={<UserPlus className="h-6 w-6 text-[#1d4ed8]" strokeWidth={2.4} />} title="Assign Learning Path" sub="Recommend courses for skill gaps" onClick={() => setModal({ kind: "assign", dept: dept === ALL_DEPTS ? undefined : dept })} />
            <QuickRow icon={<BarChart3 className="h-6 w-6 text-[#1d4ed8]" strokeWidth={3} />} title="Export Skill Report" sub="Download detailed skill analytics" onClick={exportReport} />
            <QuickRow icon={<MapPinned className="h-6 w-6 text-[#f97316]" strokeWidth={2.2} />} title="View Competency Map" sub="Explore skills across roles" onClick={() => setModal({ kind: "map" })} />
          </div>
        </Card>
      </div>

      {/* ---------------- modals ---------------- */}

      {modal?.kind === "matrix" && (
        <ModalShell title="Full competency matrix" subtitle={`Average scores (1–5) by department and role${hasFilters ? " · filtered" : ""}`} onClose={() => setModal(null)}>
          <div className="max-h-[60vh] overflow-auto rounded-lg border border-slate-100">
            <table className="w-full text-[11.5px]">
              <thead className="sticky top-0 bg-[#f5f8ff]"><tr className="text-left text-[#0f2a6b]"><th className="px-2 py-2">Department / Role</th>{cats.map((c) => <th key={c} className="px-1.5 py-2 text-center">{c.split(" ")[0]}</th>)}<th className="px-2 py-2 text-center">Ready</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {matrix.flatMap((m) => [
                  <tr key={m.dept} className="bg-white font-semibold text-[#0f2a6b]"><td className="px-2 py-1.5">{m.dept}</td>{m.cells.map(({ c, score }) => <td key={c} className="px-1.5 py-1.5 text-center"><ScoreChip v={score} /></td>)}<td className="px-2 py-1.5 text-center">{Math.round((m.recs.reduce((s, r) => s + r.ready, 0) / Math.max(1, m.recs.reduce((s, r) => s + r.assessed, 0))) * 100)}%</td></tr>,
                  ...m.recs.map((r) => <tr key={r.id} className="text-slate-600"><td className="py-1 pl-5 pr-2">{r.role} <span className="text-slate-400">({r.assessed})</span></td>{cats.map((c) => <td key={c} className="px-1.5 py-1 text-center"><ScoreChip v={r.scores[c]} small /></td>)}<td className="px-2 py-1 text-center">{Math.round((r.ready / Math.max(1, r.assessed)) * 100)}%</td></tr>),
                ])}
              </tbody>
            </table>
          </div>
        </ModalShell>
      )}

      {modal?.kind === "dept" && (() => {
        const recs = deptRoles.filter((r) => r.department === modal.dept && scopedRoles.has(r.role));
        const deptGaps = gaps.filter((g) => g.department === modal.dept).sort((a, b) => b.affected - a.affected);
        const a = recs.reduce((s, r) => s + r.assessed, 0);
        return (
          <ModalShell title={modal.dept} subtitle={`${a} of ${recs.reduce((s, r) => s + r.headcount, 0)} employees assessed · ${Math.round((recs.reduce((s, r) => s + r.ready, 0) / Math.max(1, a)) * 100)}% role-ready`} onClose={() => setModal(null)}>
            <ul className="space-y-2">
              {SKILL_CATEGORIES.map((c) => {
                const v = scoreOf(recs, c) ?? 0;
                return (
                  <li key={c}>
                    <div className="mb-0.5 flex justify-between text-[12px]"><span className="text-[#0f2a6b]">{c}</span><span className="text-slate-500">{v.toFixed(1)} / 5 · {levelOf(v)}</span></div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#2f6bf0]" style={{ width: `${(v / 5) * 100}%` }} /></div>
                  </li>
                );
              })}
            </ul>
            <p className="mb-1 mt-4 text-[12px] font-semibold text-[#0f2a6b]">Open skill gaps ({deptGaps.length})</p>
            <ul className="max-h-[22vh] divide-y divide-slate-100 overflow-y-auto">
              {deptGaps.map((g) => <li key={g.id} className="flex items-center justify-between py-1.5 text-[12px]"><span>{g.skill} <span className="text-slate-400">· {g.role}</span></span><span className={cn("rounded px-1.5 py-0.5 text-[10.5px] font-medium", URGENCY_STYLE[g.urgency])}>{g.affected} · {g.urgency}</span></li>)}
              {!deptGaps.length && <Empty>No open gaps.</Empty>}
            </ul>
            <Footer>
              <button type="button" onClick={() => setModal({ kind: "assess", dept: modal.dept })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><ClipboardCheck className="h-3.5 w-3.5" />Run assessment</button>
              <PrimaryButton onClick={() => setModal({ kind: "assign", dept: modal.dept })}><Route className="h-3.5 w-3.5" />Assign learning paths</PrimaryButton>
            </Footer>
          </ModalShell>
        );
      })()}

      {modal?.kind === "assess" && <AssessForm initialDept={modal.dept} onClose={() => setModal(null)} onRun={(d, c) => { runAssessment(d, c); setModal(null); }} headcount={(d) => deptRoles.filter((r) => !d || r.department === d).reduce((s, r) => s + r.headcount, 0)} />}

      {modal?.kind === "assign" && <AssignModal gaps={gaps.filter((g) => !g.learningPath && (!modal.dept || g.department === modal.dept)).sort((a, b) => b.affected - a.affected)} dept={modal.dept} onClose={() => setModal(null)} onAssign={(ids, path) => { assignPath(ids, path); setModal(null); }} />}

      {modal?.kind === "map" && <MapModal skills={scopedSkills} scoreOf={skillScore} onClose={() => setModal(null)} />}
      {modal?.kind === "distribution" && <MapModal skills={scopedSkills} scoreOf={skillScore} initialLevel={modal.level} onClose={() => setModal(null)} />}

      {modal?.kind === "gaps" && (
        <ModalShell title="Skill gaps" subtitle={`${visibleGaps.length} open · ${visibleGaps.filter((g) => g.urgency === "High").length} high urgency`} onClose={() => setModal(null)}>
          <ul className="max-h-[58vh] divide-y divide-slate-100 overflow-y-auto">
            {visibleGaps.map((g) => (
              <li key={g.id} className="flex items-center gap-2 py-2">
                <span className="min-w-0 flex-1 leading-snug"><span className="block text-[12.5px] font-semibold text-[#0f2a6b]">{g.skill} <span className="font-normal text-slate-500">· {DEPT_SHORT[g.department]}</span></span><span className="block text-[11px] text-slate-500">{g.affected} {g.role.toLowerCase()}s · {g.learningPath ? `on ${g.learningPath}` : "no learning path yet"}</span></span>
                <span className={cn("rounded px-1.5 py-0.5 text-[10.5px] font-medium", URGENCY_STYLE[g.urgency])}>{g.urgency}</span>
                {!g.learningPath && <button type="button" onClick={() => assignPath([g.id], null)} className="rounded-md bg-[#eef4ff] px-2 py-1 text-[11px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]" title={`Assign ${recommendedPath(g)}`}>Assign path</button>}
                <button type="button" onClick={() => closeGap(g)} className="rounded-md p-1 text-emerald-600 hover:bg-emerald-50" aria-label={`Close ${g.skill} gap`} title="Mark gap closed"><CheckCircle2 className="h-4 w-4" /></button>
              </li>
            ))}
            {!visibleGaps.length && <Empty>No open gaps in this view.</Empty>}
          </ul>
        </ModalShell>
      )}

      {modal?.kind === "areas" && (
        <ModalShell title="Development priority areas" subtitle={`${visibleAreas.filter((a) => a.priority === "High").length} high priority in this view`} onClose={() => setModal(null)}>
          <ul className="max-h-[58vh] divide-y divide-slate-100 overflow-y-auto">
            {[...visibleAreas].sort((a, b) => (a.priority === b.priority ? b.progress - a.progress : a.priority === "High" ? -1 : 1)).map((a) => (
              <li key={a.id} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1 leading-snug"><span className="block text-[12.5px] font-semibold text-[#0f2a6b]">{a.name}</span><span className="block truncate text-[11px] text-slate-500">{a.category} · {a.departments.map((d) => DEPT_SHORT[d]).join(", ")}</span></span>
                <span className="flex w-[90px] items-center gap-1.5 text-[11px] text-slate-600"><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"><span className="block h-full bg-[#2f6bf0]" style={{ width: `${a.progress}%` }} /></span>{a.progress}%</span>
                <button type="button" onClick={() => togglePriority(a)} className={cn("w-[70px] rounded-md px-2 py-1 text-[11px] font-semibold", a.priority === "High" ? "bg-[#ffecee] text-[#c0263b]" : "bg-slate-100 text-slate-600")} title="Toggle priority">{a.priority}</button>
              </li>
            ))}
          </ul>
        </ModalShell>
      )}

      {modal?.kind === "updates" && (
        <ModalShell title="Recent competency updates" subtitle={`${feed.length} updates`} onClose={() => setModal(null)}>
          <ul className="max-h-[58vh] divide-y divide-slate-100 overflow-y-auto">{feed.map((u) => <UpdateRow key={u.id} u={u} />)}</ul>
        </ModalShell>
      )}

      {modal?.kind === "readiness" && (
        <ModalShell title="Role readiness" subtitle="Assessed employees who meet the skill profile for their role" onClose={() => setModal(null)}>
          <ul className="divide-y divide-slate-100">
            {matrix.map((m) => {
              const a = m.recs.reduce((s, r) => s + r.assessed, 0);
              const ready = m.recs.reduce((s, r) => s + r.ready, 0);
              const p = Math.round((ready / Math.max(1, a)) * 100);
              return (
                <li key={m.dept} className="flex items-center gap-3 py-2 text-[12.5px]">
                  <button type="button" onClick={() => { setDept(m.dept); setModal(null); }} className="w-[170px] text-left font-medium text-[#0f2a6b] hover:text-[#1a5cff]">{m.dept}</button>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-[#16a34a]" style={{ width: `${p}%` }} /></span>
                  <span className="w-[86px] text-right text-slate-600">{ready}/{a} · <b className="text-[#0f2a6b]">{p}%</b></span>
                </li>
              );
            })}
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

function Kpi({ icon, tone, label, value, valueTone, trend, trendText, decimals, badUp, onClick }: { icon: ReactNode; tone: string; label: string; value: string; valueTone?: string; trend: number; trendText: string; decimals?: boolean; badUp?: boolean; onClick: () => void }) {
  const good = badUp ? trend <= 0 : trend >= 0;
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-2.5 rounded-2xl border border-[#e3ebf8] bg-white px-3 py-3 text-left shadow-[0_2px_8px_rgba(26,92,255,0.05)] transition-all hover:border-[#bfd6fd] hover:shadow-md">
      <span className={cn("flex h-10 w-10 flex-none items-center justify-center rounded-xl", tone)}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[10.5px] font-medium leading-tight text-[#1d3a8a]">{label}</span>
        <span className={cn("mt-1 block whitespace-nowrap text-[24px] font-extrabold leading-none tracking-tight text-[#1d40d8]", valueTone)}>{value}</span>
        <span className={cn("mt-1.5 flex items-center gap-1 whitespace-nowrap text-[10px] leading-tight", good ? "text-[#16a34a]" : "text-[#e11d48]")}>
          <svg viewBox="0 0 12 12" className={cn("h-3 w-3", trend < 0 && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 10.5V1.8M2.5 5.2 6 1.6l3.5 3.6" /></svg>
          <span>{decimals ? Math.abs(trend).toFixed(1) : Math.abs(trend)}<span className="text-[#3b5998]">{trendText}</span></span>
        </span>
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

function ScoreChip({ v, small }: { v: number; small?: boolean }) {
  const l = levelOf(v);
  return <span className={cn("inline-block rounded px-1.5", small ? "text-[10.5px]" : "py-0.5 text-[11px] font-semibold", LEVEL_STYLE[l].pill)}>{v.toFixed(1)}</span>;
}

/** the ring always renders; an empty view shows the bare track */
function LevelDonut({ rows, total, onSelect }: { rows: { level: SkillLevel; value: number; color: string }[]; total: number; onSelect: (l: SkillLevel) => void }) {
  const r = 53;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative h-[150px] w-[150px] flex-none">
      <svg viewBox="0 0 130 130" className="h-full w-full -rotate-90">
        <circle cx="65" cy="65" r={r} fill="none" stroke="#eef2f8" strokeWidth="20" />
        {rows.map((x) => {
          if (!x.value || !total) return null;
          const len = (x.value / total) * c;
          const el = <circle key={x.level} cx="65" cy="65" r={r} fill="none" stroke={x.color} strokeWidth="20" strokeDasharray={`${Math.max(len - 1.4, 0.5)} ${c}`} strokeDashoffset={-offset} className="cursor-pointer" onClick={() => onSelect(x.level)}><title>{`${x.level}: ${x.value}`}</title></circle>;
          offset += len;
          return el;
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[28px] font-extrabold leading-none text-[#1d3a8a]">{total}</span>
        <span className="mt-1 text-[12.5px] font-semibold text-[#1d3a8a]">Skills Tracked</span>
      </div>
    </div>
  );
}

function UpdateRow({ u }: { u: CompetencyUpdate }) {
  return (
    <li className="flex items-center gap-2.5 py-2">
      <PersonAvatar name={u.person} url={PEOPLE_PHOTOS[u.person]} size={34} />
      <span className="min-w-0 flex-1 text-[11.5px] leading-snug text-[#1e3a6e]">
        <b className="font-semibold text-[#0f2a6b]">{u.person}</b> {u.text}
        <span className="block text-[11px] text-[#3b5998]">{u.detail}</span>
      </span>
      <span className="flex-none whitespace-nowrap text-[10.5px] text-[#3b5998]">{fmtWhen(u.at)}</span>
    </li>
  );
}

function GapTable({ rows }: { rows: SkillGap[] }) {
  return (
    <table className="w-full text-[10.5px]">
      <thead><tr className="bg-[#eef4ff] text-left text-[10px] font-semibold text-[#0f2a6b]"><th className="rounded-l-md px-1 py-2">#</th><th className="px-1 py-2">Skill</th><th className="px-1 py-2">Department</th><th className="px-1 py-2 text-right">Affected</th><th className="rounded-r-md px-1 py-2">Urgency</th></tr></thead>
      <tbody className="divide-y divide-slate-100 text-[#1e3a6e]">
        {rows.map((g, i) => (
          <tr key={g.id} title={g.learningPath ? `Learning path: ${g.learningPath}` : `${g.role} · no learning path yet`}>
            <td className="px-1 py-2">{i + 1}</td>
            <td className="px-1 py-2 leading-snug">{g.skill}{g.learningPath && <Route className="ml-1 inline h-3 w-3 text-emerald-600" />}</td>
            <td className="px-1 py-2 leading-snug">{DEPT_SHORT[g.department]}</td>
            <td className="px-1 py-2 text-right">{g.affected}</td>
            <td className="px-1 py-2"><span className={cn("inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[9.5px] font-medium", URGENCY_STYLE[g.urgency])}><Flame className="h-2.5 w-2.5 fill-current" />{g.urgency}</span></td>
          </tr>
        ))}
        {!rows.length && <tr><td colSpan={5} className="px-2 py-6 text-center text-slate-500">No skill gaps in this view.</td></tr>}
      </tbody>
    </table>
  );
}

/** average competency (left axis, 2.0–5.0) with role readiness drawn on the same band (0–100% → 2.0–5.0) */
function TrendChart({ rows }: { rows: { label: string; score: number | null; ready: number | null }[] }) {
  const W = 300;
  const H = 200;
  const L = 30;
  const R = 34;
  const T = 14;
  const B = 24;
  const plotH = H - T - B;
  const step = rows.length > 1 ? (W - L - R) / (rows.length - 1) : 0;
  const x = (i: number) => L + 8 + step * i * ((W - L - R - 16) / (W - L - R));
  const y = (v: number) => T + plotH - ((Math.min(5, Math.max(2, v)) - 2) / 3) * plotH;
  const ticks = [2, 2.5, 3, 3.5, 4, 4.5, 5];
  const line = (key: "score" | "ready") => rows.map((r, i) => (r[key] === null ? null : { x: x(i), y: y(key === "ready" ? 2 + (r[key]! / 100) * 3 : r[key]!), v: r[key]! })).filter((p): p is { x: number; y: number; v: number } => p !== null);
  const score = line("score");
  const ready = line("ready");
  const last = (pts: typeof score) => pts[pts.length - 1];
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Competency trend">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R + 6} y1={y(t)} y2={y(t)} stroke="#edf2fa" />
            <text x={L - 6} y={y(t) + 3.5} textAnchor="end" fontSize="9.5" fill="#2f4fa8">{t.toFixed(1)}</text>
          </g>
        ))}
        {rows.map((r, i) => <text key={r.label} x={x(i)} y={H - 7} textAnchor="middle" fontSize="10" fill="#2f4fa8">{r.label}</text>)}
        {[{ pts: ready, color: "#16a37a", label: (v: number) => `${Math.round(v)}%` }, { pts: score, color: "#2563eb", label: (v: number) => v.toFixed(1) }].map(({ pts, color, label }) => pts.length > 0 && (
          <g key={color}>
            <path d={pts.map((p, k) => `${k ? "L" : "M"}${p.x},${p.y}`).join(" ")} fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" />
            {pts.map((p) => <circle key={p.x} cx={p.x} cy={p.y} r="3.4" fill={color}><title>{label(p.v)}</title></circle>)}
            <text x={last(pts).x + 7} y={last(pts).y + 3.5} fontSize="10.5" fontWeight="700" fill={color}>{label(last(pts).v)}</text>
          </g>
        ))}
        {!score.length && <text x={(L + W - R) / 2} y={T + plotH / 2} textAnchor="middle" fontSize="11" fill="#94a3b8">No assessments in this view</text>}
      </svg>
      <div className="mt-1 flex items-center justify-center gap-3 whitespace-nowrap text-[9.5px] text-[#2f4fa8]">
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-[#2563eb]" />Avg Competency Score</span>
        <span className="flex items-center gap-1.5"><span className="relative h-[3px] w-5 rounded bg-[#16a37a]"><span className="absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#16a37a]" /></span>Role Readiness (%)</span>
      </div>
    </div>
  );
}

function QuickRow({ icon, title, sub, onClick }: { icon: ReactNode; title: string; sub: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-3 rounded-xl border border-[#dbe6fb] bg-white px-3 py-2.5 text-left transition hover:border-[#bfd6fd] hover:bg-[#f5f8ff]">
      <span className="flex w-7 flex-none justify-center">{icon}</span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block text-[12px] font-semibold text-[#0f2a6b]">{title}</span>
        <span className="mt-0.5 block text-[10.5px] text-[#3b5998]">{sub}</span>
      </span>
      <ChevronRight className="h-4 w-4 flex-none text-[#1d4ed8]" />
    </button>
  );
}

function AssessForm({ initialDept, onClose, onRun, headcount }: { initialDept?: string; onClose: () => void; onRun: (dept: string | null, cat: SkillCategory | null) => void; headcount: (dept: string | null) => number }) {
  const [d, setD] = useState(initialDept ?? ALL_DEPTS);
  const [c, setC] = useState(ALL_CATS);
  const input = "h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none";
  const deptName = d === ALL_DEPTS ? null : d;
  return (
    <ModalShell title="Run skill assessment" subtitle="Employees get a self-assessment plus a manager review" onClose={onClose}>
      <div className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600">
        <label className="flex flex-col gap-1">Department<span className="relative"><select value={d} onChange={(e) => setD(e.target.value)} className={input}>{[ALL_DEPTS, ...DEPARTMENT_NAMES].map((x) => <option key={x}>{x}</option>)}</select><ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /></span></label>
        <label className="flex flex-col gap-1">Skill category<span className="relative"><select value={c} onChange={(e) => setC(e.target.value)} className={input}>{[ALL_CATS, ...SKILL_CATEGORIES].map((x) => <option key={x}>{x}</option>)}</select><ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /></span></label>
        <p className="col-span-2 text-[11.5px] text-slate-500">Goes to {headcount(deptName)} employees. Results update the matrix as people complete it.</p>
      </div>
      <Footer>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <PrimaryButton onClick={() => onRun(deptName, c === ALL_CATS ? null : (c as SkillCategory))}><Send className="h-3.5 w-3.5" />Send assessment</PrimaryButton>
      </Footer>
    </ModalShell>
  );
}

function AssignModal({ gaps, dept, onClose, onAssign }: { gaps: SkillGap[]; dept?: string; onClose: () => void; onAssign: (ids: string[], path: string | null) => void }) {
  const [picked, setPicked] = useState<Set<string>>(new Set(gaps.slice(0, 3).map((g) => g.id)));
  const RECOMMENDED = "Recommended path for each skill";
  const [path, setPath] = useState(RECOMMENDED);
  const people = gaps.filter((g) => picked.has(g.id)).reduce((s, g) => s + g.affected, 0);
  return (
    <ModalShell title="Assign learning path" subtitle={`${gaps.length} open gaps without a path${dept ? ` in ${dept}` : ""}`} onClose={onClose}>
      <label className="mb-3 flex flex-col gap-1 text-xs font-medium text-slate-600">Learning path
        <span className="relative"><select value={path} onChange={(e) => setPath(e.target.value)} className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none">{[RECOMMENDED, ...LEARNING_PATHS].map((p) => <option key={p}>{p}</option>)}</select><ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /></span>
      </label>
      <ul className="max-h-[40vh] divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-100">
        {gaps.map((g) => (
          <li key={g.id}>
            <label className="flex cursor-pointer items-center gap-2.5 px-2.5 py-2 text-[12px] hover:bg-slate-50">
              <input type="checkbox" className="h-3.5 w-3.5 accent-[#1a5cff]" checked={picked.has(g.id)} onChange={() => setPicked((s) => { const n = new Set(s); if (n.has(g.id)) n.delete(g.id); else n.add(g.id); return n; })} />
              <span className="min-w-0 flex-1"><span className="font-medium text-[#0f2a6b]">{g.skill}</span> <span className="text-slate-500">· {DEPT_SHORT[g.department]} · {g.role}</span></span>
              <span className="text-slate-500">{g.affected}</span>
              <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-medium", URGENCY_STYLE[g.urgency])}>{g.urgency}</span>
            </label>
          </li>
        ))}
        {!gaps.length && <Empty>Every gap already has a learning path.</Empty>}
      </ul>
      <Footer>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <PrimaryButton disabled={!picked.size} onClick={() => onAssign([...picked], path === RECOMMENDED ? null : path)}><Route className="h-3.5 w-3.5" />Assign to {people} employees</PrimaryButton>
      </Footer>
    </ModalShell>
  );
}

function MapModal({ skills, scoreOf, initialLevel, onClose }: { skills: Skill[]; scoreOf: (s: Skill) => number | null; initialLevel?: SkillLevel; onClose: () => void }) {
  const [level, setLevel] = useState<string>(initialLevel ?? "All levels");
  const [q, setQ] = useState("");
  const rows = skills
    .map((s) => ({ s, v: scoreOf(s) }))
    .filter(({ v }) => level === "All levels" || levelOf(v) === level)
    .filter(({ s }) => !q.trim() || s.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <ModalShell title="Competency map" subtitle={`${rows.length} of ${skills.length} skills`} onClose={onClose}>
      <div className="mb-3 flex flex-wrap gap-2">
        <div className="relative min-w-[150px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search skills..." className="h-9 w-full rounded-lg border border-slate-200 pl-8 pr-2 text-[12.5px] focus:border-[#1a5cff] focus:outline-none" />
        </div>
        <Select value={level} onChange={setLevel} options={["All levels", ...DIST_LEVELS]} label="Level" className="w-[130px]" />
      </div>
      <div className="max-h-[52vh] space-y-3 overflow-y-auto">
        {SKILL_CATEGORIES.map((c) => {
          const list = rows.filter(({ s }) => s.category === c);
          if (!list.length) return null;
          return (
            <div key={c}>
              <p className="mb-1.5 text-[12px] font-semibold text-[#0f2a6b]">{c} <span className="font-normal text-slate-400">({list.length})</span></p>
              <div className="flex flex-wrap gap-1.5">
                {list.map(({ s, v }) => {
                  const l = levelOf(v);
                  return <span key={s.id} title={v === null ? "Not assessed yet" : `${v.toFixed(2)} / 5`} className={cn("inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px]", LEVEL_STYLE[l].pill)}>{l === "Not Assessed" ? <XCircle className="h-3 w-3" /> : <span className={cn("h-1.5 w-1.5 rounded-full", LEVEL_STYLE[l].dot)} />}{s.name}{v !== null && <b className="font-semibold">{v.toFixed(1)}</b>}</span>;
                })}
              </div>
            </div>
          );
        })}
        {!rows.length && <Empty>No skills match.</Empty>}
      </div>
    </ModalShell>
  );
}
