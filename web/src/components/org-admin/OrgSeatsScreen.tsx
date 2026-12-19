"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowRightLeft,
  ArrowUp,
  ArrowUpDown,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  Eye,
  FileText,
  GraduationCap,
  MoreHorizontal,
  PieChart,
  Plus,
  Power,
  Printer,
  RefreshCw,
  Search,
  ShoppingCart,
  Timer,
  User,
  UserMinus,
  UserPlus,
  Users,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import { Empty, Footer, MenuItem, ModalShell, Pages, PrimaryButton, QuoteHero, Select } from "@/components/org-admin/ui";
import { useSession } from "@/components/providers/SessionProvider";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import {
  DAY_MS,
  HOUR_MS,
  MONTH_AGO,
  PLAN_TYPES,
  SEATS_NOW,
  TREND_MONTHS,
  type PlanType,
  type Seat,
  type SeatDepartment,
  type SeatPlan,
  type SeatRequest,
  type SeatTrendPoint,
  type SeatUpdate,
  type SeatWaitlistEntry,
} from "@/lib/data/orgSeats";
import { cn } from "@/lib/utils";

const FOOTER: [string, string] = ["People develop people. Together.", "Learn · Grow · Perform"];
const ALL_DEPTS = "All Departments";
const ALL_PLANS = "All Plan Types";
const ALL_STATUSES = "All Statuses";
const STATUSES = ["Active", "Inactive", "Near capacity (90%+)", "Has free seats"];
const TREND_RANGES: Record<string, number> = { "Last 3 Months": 3, "Last 6 Months": 6, "Last 12 Months": 12 };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const EXPIRY_MS = 30 * DAY_MS;

const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const fmtDate = (ms: number) => { const d = new Date(ms); return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`; };
const pct = (now: number, prev: number) => (prev ? Math.round(((now - prev) / prev) * 100) : 0);
const daysLeft = (ms: number) => Math.ceil((ms - SEATS_NOW) / DAY_MS);
const addYear = (ms: number) => { const d = new Date(ms); d.setFullYear(d.getFullYear() + 1); return d.getTime(); };
function ago(ms: number) {
  const a = Math.max(0, SEATS_NOW - ms);
  if (a < HOUR_MS) return "Just now";
  if (a < DAY_MS) return `${Math.floor(a / HOUR_MS)} hour${a >= 2 * HOUR_MS ? "s" : ""} ago`;
  const d = Math.floor(a / DAY_MS);
  return `${d} day${d > 1 ? "s" : ""} ago`;
}
const seatsWord = (n: number) => `${n} seat${n === 1 ? "" : "s"}`;

interface DeptRow { d: SeatDepartment; allocated: number; active: number; pending: number; free: number; util: number }

type Modal =
  | { kind: "assign"; dept?: string }
  | { kind: "dept"; id: string }
  | { kind: "move"; from: string }
  | { kind: "plan"; id: string }
  | { kind: "plans" }
  | { kind: "request"; id: string }
  | { kind: "requests" }
  | { kind: "newRequest" }
  | { kind: "updates" }
  | { kind: "expiring" }
  | { kind: "learners" }
  | { kind: "export" }
  | null;

export function OrgSeatsScreen() {
  const { user } = useSession();
  const actor = user.name || "HR-L&D Manager";
  const [depts, setDepts, s1, re1] = usePlatformCollection<SeatDepartment>("org.seatDepartments");
  const [seats, setSeats, s2, re2] = usePlatformCollection<Seat>("org.seats");
  const [plans, setPlans, s3, re3] = usePlatformCollection<SeatPlan>("org.seatPlans");
  const [requests, setRequests, s4, re4] = usePlatformCollection<SeatRequest>("org.seatRequests");
  const [updates, setUpdates, s5, re5] = usePlatformCollection<SeatUpdate>("org.seatUpdates");
  const [trend, , s6, re6] = usePlatformCollection<SeatTrendPoint>("org.seatTrend");
  const [waitlist, setWaitlist, s7, re7] = usePlatformCollection<SeatWaitlistEntry>("org.seatWaitlist");
  const status = combineStatus(s1, s2, s3, s4, s5, s6, s7);

  const [search, setSearch] = useState("");
  const [dept, setDept] = useState(ALL_DEPTS);
  const [plan, setPlan] = useState(ALL_PLANS);
  const [stat, setStat] = useState(ALL_STATUSES);
  const [sort, setSort] = useState<{ key: "allocated" | "util" | null; dir: 1 | -1 }>({ key: null, dir: -1 });
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [trendRange, setTrendRange] = useState("Last 6 Months");
  const [menu, setMenu] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null);

  useEffect(() => setPage(1), [search, dept, plan, stat, perPage, sort]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !(e.target as HTMLElement).closest(`[data-menu="${menu}"]`) && setMenu(null);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  /* ---------------- derived ---------------- */

  const rows = useMemo<DeptRow[]>(() => depts.map((d) => {
    const l = seats.filter((s) => s.department === d.name);
    const active = l.filter((s) => s.status === "active").length;
    return { d, allocated: l.length, active, pending: l.filter((s) => s.status === "pending").length, free: l.filter((s) => s.status === "free").length, util: l.length ? Math.round((active / l.length) * 100) : 0 };
  }), [depts, seats]);
  const hasFilters = !!search.trim() || dept !== ALL_DEPTS || plan !== ALL_PLANS || stat !== ALL_STATUSES;
  const resetFilters = () => { setSearch(""); setDept(ALL_DEPTS); setPlan(ALL_PLANS); setStat(ALL_STATUSES); };
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = rows.filter((r) => (!q || r.d.name.toLowerCase().includes(q)) && (dept === ALL_DEPTS || r.d.name === dept) && (plan === ALL_PLANS || r.d.plan === plan)
      && (stat === ALL_STATUSES || (stat === "Near capacity (90%+)" ? r.allocated > 0 && (r.active + r.pending) / r.allocated >= 0.9 : stat === "Has free seats" ? r.free > 0 : r.d.status === stat)));
    if (!sort.key) return list;
    return [...list].sort((a, b) => (a[sort.key!] - b[sort.key!]) * sort.dir);
  }, [rows, search, dept, plan, stat, sort]);
  const scope = useMemo(() => new Set(filtered.map((r) => r.d.name)), [filtered]);
  const scoped = useMemo(() => seats.filter((s) => scope.has(s.department)), [seats, scope]);

  const kpi = useMemo(() => {
    const total = scoped.length;
    const totalThen = scoped.filter((s) => !s.addedAt || s.addedAt <= MONTH_AGO).length;
    const assigned = scoped.filter((s) => s.holder).length;
    const assignedThen = scoped.filter((s) => (s.holder && (s.assignedAt ?? 0) <= MONTH_AGO) || (s.freedAt && s.freedAt > MONTH_AGO && (!s.addedAt || s.addedAt <= MONTH_AGO))).length;
    const learners = scoped.filter((s) => s.status === "active" && (s.lastActiveAt ?? 0) >= MONTH_AGO).length;
    const learnersThen = scoped.filter((s) => s.activeLastMonth).length;
    const expiring = scoped.filter((s) => s.holder && s.expiresAt && s.expiresAt - SEATS_NOW <= EXPIRY_MS).length;
    const expiringThen = scoped.filter((s) => s.expiringLastMonth).length;
    const util = total ? (assigned / total) * 100 : 0;
    const utilThen = totalThen ? (assignedThen / totalThen) * 100 : 0;
    return { total, totalThen, assigned, assignedThen, available: total - assigned, availableThen: totalThen - assignedThen, learners, learnersThen, expiring, expiringThen, util, utilDelta: Math.round(util) - Math.round(utilThen) };
  }, [scoped]);

  const months = TREND_MONTHS.slice(-TREND_RANGES[trendRange]);
  const trendRows = useMemo(() => months.map((m, i) => {
    const last = i === months.length - 1;
    // the current month is counted live, so assignments made here show up straight away
    const assigned = last ? kpi.assigned : trend.filter((t) => t.month === m && scope.has(t.department)).reduce((s, t) => s + t.assigned, 0);
    const active = last ? kpi.learners : trend.filter((t) => t.month === m && scope.has(t.department)).reduce((s, t) => s + t.active, 0);
    return { month: m, label: MONTHS[Number(m.slice(5)) - 1], assigned, active };
  }), [months, trend, scope, kpi]);

  const planRows = useMemo(() => plans.map((p) => ({ p, seats: scoped.filter((s) => depts.find((d) => d.name === s.department)?.plan === p.plan).length })).filter((r) => plan === ALL_PLANS || r.p.plan === plan), [plans, scoped, depts, plan]);
  const feed = useMemo(() => updates.filter((u) => (u.department ? scope.has(u.department) : !hasFilters)).sort((a, b) => b.at - a.at), [updates, scope, hasFilters]);
  const openRequests = useMemo(() => requests.filter((r) => (r.status === "New" || r.status === "Pending") && scope.has(r.department)).sort((a, b) => b.at - a.at), [requests, scope]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * perPage, safePage * perPage);

  /* ---------------- mutations ---------------- */

  const stamp = () => Math.max(SEATS_NOW, ...updates.map((u) => u.at), ...requests.map((r) => r.decidedAt ?? r.at)) + 60_000;
  const log = (text: string, kind: SeatUpdate["kind"], department: string | null) => setUpdates((l) => [{ id: uid("su"), text, by: actor, kind, department, at: stamp() }, ...l]);
  const deptRow = (name: string) => rows.find((r) => r.d.name === name);

  const assign = (department: string, people: SeatWaitlistEntry[]) => {
    const free = seats.filter((s) => s.department === department && s.status === "free");
    if (people.length > free.length) return setToast({ text: `${department} only has ${seatsWord(free.length)} free.`, error: true });
    const t = stamp();
    const byId = new Map(free.slice(0, people.length).map((s, i) => [s.id, people[i]]));
    setSeats((l) => l.map((s) => { const p = byId.get(s.id); return p ? { ...s, holder: p.name, email: p.email, status: "pending", assignedAt: t, lastActiveAt: null, expiresAt: null } : s; }));
    const ids = new Set(people.map((p) => p.id));
    setWaitlist((l) => l.filter((w) => !ids.has(w.id)));
    log(`${seatsWord(people.length)} assigned to ${department}`, "assigned", department);
    setToast({ text: `${seatsWord(people.length)} assigned to ${department} — awaiting activation.` });
  };
  const revoke = (seatIds: string[]) => {
    const targets = seats.filter((s) => seatIds.includes(s.id) && s.holder);
    if (!targets.length) return;
    const t = stamp();
    const ids = new Set(targets.map((s) => s.id));
    setSeats((l) => l.map((s) => (ids.has(s.id) ? { ...s, holder: null, email: null, status: "free", assignedAt: null, freedAt: t, lastActiveAt: null, expiresAt: null } : s)));
    setWaitlist((l) => [...l, ...targets.map((s) => ({ id: uid("wl"), department: s.department, name: s.holder!, email: s.email ?? "" }))]);
    const by = new Map<string, number>();
    targets.forEach((s) => by.set(s.department, (by.get(s.department) ?? 0) + 1));
    by.forEach((n, d) => log(`${seatsWord(n)} revoked from ${d}`, "revoked", d));
    setToast({ text: `${seatsWord(targets.length)} revoked.` });
  };
  const activate = (seatIds: string[]) => {
    const t = stamp();
    const ids = new Set(seatIds);
    setSeats((l) => l.map((s) => (ids.has(s.id) && s.status === "pending" ? { ...s, status: "active", lastActiveAt: t } : s)));
    setToast({ text: `${seatsWord(seatIds.length)} activated.` });
  };
  const moveSeats = (from: string, to: string, n: number) => {
    const free = seats.filter((s) => s.department === from && s.status === "free").slice(0, n);
    if (free.length < n) return setToast({ text: `${from} only has ${seatsWord(free.length)} free.`, error: true });
    const ids = new Set(free.map((s) => s.id));
    setSeats((l) => l.map((s) => (ids.has(s.id) ? { ...s, department: to, freedAt: null } : s)));
    log(`${seatsWord(n)} moved from ${from} to ${to}`, "moved", to);
    setToast({ text: `${seatsWord(n)} moved to ${to}.` });
  };
  const purchase = (department: string, n: number) => {
    const t = stamp();
    setSeats((l) => [...l, ...Array.from({ length: n }, () => ({ id: uid("seat"), department, holder: null, email: null, status: "free" as const, assignedAt: null, freedAt: null, lastActiveAt: null, activeLastMonth: false, expiresAt: null, expiringLastMonth: false, addedAt: t }))]);
    const p = depts.find((d) => d.name === department)?.plan;
    log(`${seatsWord(n)} added to the ${p} plan for ${department}`, "plan", department);
  };
  const decide = (r: SeatRequest, approve: boolean, source: "pool" | "purchase", note: string) => {
    if (approve && source === "pool") {
      const donors = rows.filter((x) => x.d.name !== r.department).sort((a, b) => b.free - a.free);
      const freeTotal = donors.reduce((s, x) => s + x.free, 0);
      if (freeTotal < r.seats) return setToast({ text: `Only ${seatsWord(freeTotal)} are free across other departments — buy new seats instead.`, error: true });
      let need = r.seats;
      const take = new Set<string>();
      for (const d of donors) { for (const s of seats.filter((x) => x.department === d.d.name && x.status === "free")) { if (!need) break; take.add(s.id); need--; } }
      setSeats((l) => l.map((s) => (take.has(s.id) ? { ...s, department: r.department, freedAt: null } : s)));
      log(`${seatsWord(r.seats)} reallocated to ${r.department} (request approved)`, "request", r.department);
    } else if (approve) purchase(r.department, r.seats);
    else log(`Request for ${seatsWord(r.seats)} from ${r.department} declined`, "request", r.department);
    setRequests((l) => l.map((x) => (x.id === r.id ? { ...x, status: approve ? "Approved" : "Declined", decidedAt: stamp(), note: note || (approve ? (source === "pool" ? "Allocated from the free pool" : "New seats purchased") : "Declined") } : x)));
    setToast({ text: approve ? `${r.department} gets ${seatsWord(r.seats)} — assign them to people next.` : `Request from ${r.department} declined.` });
  };
  const exportRows = () => [["Department", "Plan", "Allocated", "In use", "Awaiting activation", "Free", "Utilization", "Renewal", "Status"], ...filtered.map((r) => [r.d.name, r.d.plan, String(r.allocated), String(r.active), String(r.pending), String(r.free), `${r.util}%`, fmtDate(r.d.renewalDate), r.d.status])];
  const exportCsv = () => {
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const url = URL.createObjectURL(new Blob([exportRows().map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "seat-usage-report.csv";
    a.click();
    URL.revokeObjectURL(url);
    setToast({ text: `Seat usage report exported (${filtered.length} departments).` });
  };

  const shell = (children: ReactNode) => (
    <AppShell screenLabel="Screen 27" sidebarFooter={FOOTER} showHeaderTitle={false} searchPlaceholder="Search for employees, courses, trainers, or anything...">
      {children}
    </AppShell>
  );
  if (status !== "ready") return shell(<PlatformDataState status={status} onRetry={() => { void re1(); void re2(); void re3(); void re4(); void re5(); void re6(); void re7(); }} />);

  const utilAngle = kpi.total ? kpi.assigned / kpi.total : 0;

  return shell(
    <>
      <QuoteHero
        breadcrumb="Organization Admin / HR-L&D — Screen 27"
        title="Seat Allocation & License Usage"
        description="Manage employee seat assignments, plan utilization, renewals, and learning license distribution across the organization."
        tagline={"Empowered\nPeople\nStronger\nOrganizations"}
        backdrop="alpine"
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi icon={<Users className="h-8 w-8 fill-[#2563eb] text-[#2563eb]" />} label="Total Seats" value={String(kpi.total)} trend={pct(kpi.total, kpi.totalThen)} onClick={() => setModal({ kind: "plans" })} />
        <Kpi icon={<User className="h-8 w-8 fill-[#2563eb] text-[#2563eb]" />} label="Assigned Seats" value={String(kpi.assigned)} trend={pct(kpi.assigned, kpi.assignedThen)} onClick={() => setModal({ kind: "learners" })} />
        <Kpi icon={<PieChart className="h-8 w-8 fill-[#2563eb] text-white" strokeWidth={1.6} />} label="Available Seats" value={String(kpi.available)} trend={pct(kpi.available, kpi.availableThen)} redDown onClick={() => setModal({ kind: "assign" })} />
        <Kpi icon={<GraduationCap className="h-8 w-8 fill-[#1d4ed8] text-[#1d4ed8]" />} label="Active Learners" value={String(kpi.learners)} trend={pct(kpi.learners, kpi.learnersThen)} onClick={() => setModal({ kind: "learners" })} />
        <Kpi icon={<Clock className="h-8 w-8 text-[#2563eb]" strokeWidth={2.4} />} label="Expiring Soon" value={String(kpi.expiring)} trend={pct(kpi.expiring, kpi.expiringThen)} badUp onClick={() => setModal({ kind: "expiring" })} />
        <Kpi icon={<BarChart3 className="h-8 w-8 text-[#2563eb]" strokeWidth={3} />} label="Utilization Rate" value={`${Math.round(kpi.util)}%`} trend={kpi.utilDelta} onClick={() => setSort({ key: "util", dir: -1 })} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* DIRECTORY */}
        <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="flex flex-col gap-3 p-4 pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-[17px] font-bold text-[#0f2a6b]"><Users className="h-6 w-6 fill-[#2563eb] text-[#2563eb]" />Seat Allocation Directory</h2>
              <button type="button" onClick={() => setModal({ kind: "assign" })} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1a5cff] px-4 text-[12.5px] font-semibold text-white hover:bg-[#1450e6]"><Plus className="h-4 w-4" />Assign Seats</button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[180px] flex-1">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" strokeWidth={2.4} />
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search departments..." className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-2 text-[12px] placeholder:text-slate-500 focus:border-[#1a5cff] focus:outline-none" />
              </div>
              <Select value={dept} onChange={setDept} options={[ALL_DEPTS, ...depts.map((d) => d.name)]} label="Department" className="w-[132px] [&_select]:text-[11.5px]" />
              <Select value={plan} onChange={setPlan} options={[ALL_PLANS, ...PLAN_TYPES]} label="Plan type" className="w-[128px] [&_select]:text-[11.5px]" />
              <Select value={stat} onChange={setStat} options={[ALL_STATUSES, ...STATUSES]} label="Status" className="w-[138px] [&_select]:text-[11.5px]" />
              {hasFilters && <button type="button" onClick={resetFilters} className="h-9 rounded-lg bg-[#eef4ff] px-3 text-[12px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Reset</button>}
            </div>
          </div>
          <div className="mx-4 overflow-x-auto rounded-lg border border-[#e3eaf5]">
            <table className="w-full min-w-[720px] text-[12px]">
              <thead>
                <tr className="bg-[#eef4ff] text-left text-[11.5px] font-semibold text-[#0f2a6b]">
                  <th className="px-3 py-2.5">Department</th>
                  <th className="px-2 py-2.5 text-center"><button type="button" onClick={() => setSort((s) => (s.key === "allocated" ? { key: "allocated", dir: s.dir === -1 ? 1 : -1 } : { key: "allocated", dir: -1 }))} className="inline-flex items-center gap-1 hover:text-[#1a5cff]">Allocated Seats{sort.key === "allocated" ? (sort.dir === -1 ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />) : <ArrowUpDown className="h-3 w-3" />}</button></th>
                  <th className="px-2 py-2.5 text-center">Active Learners</th>
                  <th className="px-2 py-2.5 text-center">Available</th>
                  <th className="px-2 py-2.5">Utilization</th>
                  <th className="px-2 py-2.5">Plan Type</th>
                  <th className="px-2 py-2.5">Renewal Date</th>
                  <th className="px-2 py-2.5 text-center">Status</th>
                  <th className="px-2 py-2.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8eef7] text-[#1e3a6e]">
                {pageRows.map((r) => (
                  <tr key={r.d.id} className={cn("hover:bg-[#f8fbff]", r.d.status === "Inactive" && "opacity-60")}>
                    <td className="px-3 py-2.5"><button type="button" onClick={() => setModal({ kind: "dept", id: r.d.id })} className="font-medium text-[#0f2a6b] hover:text-[#1a5cff]">{r.d.name}</button></td>
                    <td className="px-2 py-2.5 text-center">{r.allocated}</td>
                    <td className="px-2 py-2.5 text-center">{r.active}</td>
                    <td className="px-2 py-2.5 text-center" title={r.pending ? `${r.free} free · ${r.pending} assigned, awaiting activation` : `${r.free} free`}>{r.allocated - r.active}{r.pending > 0 && <span className="block text-[9.5px] leading-tight text-amber-600">{r.pending} awaiting activation</span>}</td>
                    <td className="px-2 py-2.5"><span className="flex items-center gap-2"><span className="h-2.5 w-[72px] overflow-hidden rounded-full bg-[#e6eefc]"><span className="block h-full rounded-full bg-gradient-to-r from-[#3b82f6] to-[#2563eb]" style={{ width: `${r.util}%` }} /></span><span className="text-[11px]">{r.util}%</span></span></td>
                    <td className="px-2 py-2.5"><button type="button" onClick={() => setPlan((p) => (p === r.d.plan ? ALL_PLANS : r.d.plan))} className="hover:text-[#1a5cff]">{r.d.plan}</button></td>
                    <td className="whitespace-nowrap px-2 py-2.5">{fmtDate(r.d.renewalDate)}</td>
                    <td className="px-2 py-2.5 text-center"><span className={cn("rounded px-2.5 py-0.5 text-[11px] font-medium", r.d.status === "Active" ? "bg-[#e8f8ee] text-[#16a34a]" : "bg-slate-100 text-slate-500")}>{r.d.status}</span></td>
                    <td className="px-2 py-2.5 text-center">
                      <div className="relative inline-block" data-menu={r.d.id}>
                        <button type="button" aria-label={`Actions for ${r.d.name}`} onClick={() => setMenu((m) => (m === r.d.id ? null : r.d.id))} className="rounded-md p-1 text-[#1a5cff] hover:bg-[#eef4ff]"><MoreHorizontal className="h-5 w-5" strokeWidth={2.6} /></button>
                        {menu === r.d.id && (
                          <div role="menu" className="absolute right-0 top-7 z-30 w-52 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-left shadow-lg">
                            <MenuItem icon={<Eye className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "dept", id: r.d.id }); }}>View seat holders</MenuItem>
                            {r.d.status === "Active" && <MenuItem icon={<UserPlus className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "assign", dept: r.d.name }); }}>Assign seats</MenuItem>}
                            <MenuItem icon={<ArrowRightLeft className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "move", from: r.d.name }); }}>Move free seats</MenuItem>
                            <MenuItem icon={<ShoppingCart className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "newRequest" }); setDept(r.d.name); }}>Request more seats</MenuItem>
                            <MenuItem icon={<RefreshCw className="h-4 w-4" />} onClick={() => { setMenu(null); setDepts((l) => l.map((x) => (x.id === r.d.id ? { ...x, renewalDate: addYear(x.renewalDate) } : x))); log(`${r.d.name} license renewed until ${fmtDate(addYear(r.d.renewalDate))}`, "plan", r.d.name); setToast({ text: `${r.d.name} renewed until ${fmtDate(addYear(r.d.renewalDate))}.` }); }}>Renew department license</MenuItem>
                            <div className="my-1 border-t border-slate-100" />
                            <MenuItem danger={r.d.status === "Active"} icon={<Power className="h-4 w-4" />} onClick={() => { setMenu(null); setDepts((l) => l.map((x) => (x.id === r.d.id ? { ...x, status: x.status === "Active" ? "Inactive" : "Active" } : x))); log(`${r.d.name} license ${r.d.status === "Active" ? "paused" : "reactivated"}`, "plan", r.d.name); setToast({ text: `${r.d.name} ${r.d.status === "Active" ? "paused — no new assignments" : "reactivated"}.` }); }}>{r.d.status === "Active" ? "Pause department license" : "Reactivate license"}</MenuItem>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {!pageRows.length && <tr><td colSpan={9} className="px-4 py-10 text-center text-[12.5px] text-slate-500">No departments match these filters. <button type="button" onClick={resetFilters} className="font-semibold text-[#1a5cff] hover:underline">Reset filters</button></td></tr>}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[11.5px] text-[#3b5998]">
            <span>Showing {filtered.length ? (safePage - 1) * perPage + 1 : 0}–{Math.min(safePage * perPage, filtered.length)} of {filtered.length} department{filtered.length === 1 ? "" : "s"}</span>
            <Pages page={safePage} total={totalPages} onChange={setPage} />
            <span className="flex items-center gap-2">Rows per page<Select value={String(perPage)} onChange={(v) => setPerPage(Number(v))} options={["5", "10", "25"]} label="Rows per page" className="w-[68px] [&_select]:text-[11.5px]" /></span>
          </div>
        </section>

        {/* RIGHT COLUMN */}
        <div className="flex min-w-0 flex-col gap-4">
          <Card icon={<Clock className="h-5 w-5 text-[#2563eb]" strokeWidth={2.6} />} title="Seat Utilization Distribution">
            <div className="flex items-center gap-4">
              <button type="button" onClick={() => setModal({ kind: "learners" })} className="relative h-[136px] w-[136px] flex-none" aria-label="Seat utilization details">
                <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90"><circle cx="60" cy="60" r="48" fill="none" stroke="#d6dee9" strokeWidth="20" /><circle cx="60" cy="60" r="48" fill="none" stroke="#1a5cff" strokeWidth="20" strokeDasharray={`${utilAngle * 2 * Math.PI * 48} ${2 * Math.PI * 48}`} /></svg>
                <span className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-[22px] font-extrabold leading-none text-[#1d3a8a]">{Math.round(kpi.util)}%</span><span className="mt-1 text-[11.5px] font-medium text-[#1d3a8a]">Utilized</span></span>
              </button>
              <ul className="min-w-0 flex-1 space-y-3 text-[12px]">
                <li><button type="button" onClick={() => setModal({ kind: "learners" })} className="flex w-full items-center justify-between gap-2 hover:text-[#1a5cff]"><span className="flex items-center gap-2 text-[#1e3a6e]"><span className="h-3.5 w-3.5 rounded-full bg-[#1a5cff]" />Assigned ({kpi.assigned})</span><span className="font-semibold text-[#0f2a6b]">{Math.round(kpi.util)}%</span></button></li>
                <li><button type="button" onClick={() => setModal({ kind: "assign" })} className="flex w-full items-center justify-between gap-2 hover:text-[#1a5cff]"><span className="flex items-center gap-2 text-[#1e3a6e]"><span className="h-3.5 w-3.5 rounded-full bg-[#d6dee9]" />Available ({kpi.available})</span><span className="font-semibold text-[#0f2a6b]">{kpi.total ? 100 - Math.round(kpi.util) : 0}%</span></button></li>
              </ul>
            </div>
          </Card>

          <Card icon={<CalendarDays className="h-5 w-5 text-[#2563eb]" strokeWidth={2.4} />} title="Recent Allocation Updates" action="View All" onAction={() => setModal({ kind: "updates" })}>
            {feed.length ? <ul className="space-y-1">{feed.slice(0, 5).map((u) => <UpdateRow key={u.id} u={u} />)}</ul> : <Empty>No allocation changes for these departments.</Empty>}
          </Card>

          <Card icon={<Zap className="h-5 w-5 fill-[#2563eb] text-[#2563eb]" />} title="Pending Seat Requests" action="View All" onAction={() => setModal({ kind: "requests" })}>
            {openRequests.length ? (
              <ul className="space-y-1">
                {openRequests.slice(0, 3).map((r) => (
                  <li key={r.id}>
                    <button type="button" onClick={() => setModal({ kind: "request", id: r.id })} className="flex w-full items-center gap-2.5 rounded-lg px-1 py-1.5 text-left hover:bg-slate-50">
                      <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-[#fff1e6]"><Users className="h-4 w-4 fill-[#f97316] text-[#f97316]" /></span>
                      <span className="min-w-0 flex-1 leading-snug"><span className="block text-[12px] font-semibold text-[#1d3a8a]">{r.seats} seats requested</span><span className="block truncate text-[10.5px] text-[#3b5998]">{r.department}{r.department.endsWith("Success") ? "" : " Department"}</span></span>
                      <span className={cn("rounded px-2 py-0.5 text-[10.5px] font-medium", r.status === "New" ? "bg-[#e6efff] text-[#1a5cff]" : "bg-[#fff3d6] text-[#c2410c]")}>{r.status}</span>
                      <span className="w-[58px] flex-none text-right text-[10px] text-[#3b5998]">{ago(r.at)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : <Empty>No pending requests.</Empty>}
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)_360px]">
        <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#0f2a6b]"><BarChart3 className="h-5 w-5 text-[#2563eb]" strokeWidth={3} />Department Usage Trend</h2>
            <Select value={trendRange} onChange={setTrendRange} options={Object.keys(TREND_RANGES)} label="Trend range" className="w-[130px] [&_select]:h-8 [&_select]:text-[11px]" />
          </div>
          <TrendChart rows={trendRows} />
        </section>

        <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#0f2a6b]"><CalendarDays className="h-5 w-5 fill-[#2563eb] text-white" />Renewal &amp; Expiry Overview</h2>
            <button type="button" onClick={() => setModal({ kind: "plans" })} className="flex-none text-[12px] font-medium text-[#1a5cff] hover:underline">View All</button>
          </div>
          <div className="overflow-hidden rounded-lg border border-[#e3eaf5]">
            <table className="w-full text-[12px]">
              <thead><tr className="bg-[#eef4ff] text-left text-[11px] font-semibold text-[#0f2a6b]"><th className="px-3 py-2">Plan Type</th><th className="px-2 py-2 text-center">Total Seats</th><th className="px-2 py-2">Renewal Date</th><th className="px-2 py-2 text-center">Days Left</th><th className="px-2 py-2 text-center">Status</th></tr></thead>
              <tbody className="divide-y divide-[#e8eef7] text-[#1e3a6e]">
                {planRows.map(({ p, seats: n }) => { const d = daysLeft(p.renewalDate); return (
                  <tr key={p.id} onClick={() => setModal({ kind: "plan", id: p.id })} className="cursor-pointer hover:bg-[#f8fbff]">
                    <td className="px-3 py-2.5">{p.plan}</td><td className="px-2 py-2.5 text-center">{n}</td><td className="whitespace-nowrap px-2 py-2.5">{fmtDate(p.renewalDate)}</td><td className="px-2 py-2.5 text-center">{d} days</td>
                    <td className="px-2 py-2.5 text-center"><span className={cn("rounded px-2 py-0.5 text-[10.5px] font-medium", d <= 14 ? "bg-[#fff3d6] text-[#c2410c]" : "bg-[#e8f8ee] text-[#16a34a]")}>{d <= 14 ? "Renew soon" : "On Track"}</span></td>
                  </tr>
                ); })}
                <tr className="font-bold text-[#0f2a6b]"><td className="px-3 py-2.5">Total</td><td className="px-2 py-2.5 text-center">{planRows.reduce((s, r) => s + r.seats, 0)}</td><td className="px-2 py-2.5 text-slate-400">—</td><td className="px-2 py-2.5 text-center text-slate-400">—</td><td /></tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)] lg:col-span-2 xl:col-span-1">
          <h2 className="mb-3 flex items-center gap-2 text-[15px] font-bold text-[#0f2a6b]"><Zap className="h-5 w-5 fill-[#2563eb] text-[#2563eb]" />Quick Actions</h2>
          <div className="grid grid-cols-2 gap-2">
            <QuickTile primary icon={<UserPlus className="h-5 w-5" />} title="Assign Seats" sub="Allocate seats to employees" onClick={() => setModal({ kind: "assign" })} />
            <QuickTile icon={<ShoppingCart className="h-5 w-5 fill-[#2563eb] text-[#2563eb]" />} title="Request More Seats" sub="Submit a seat increase request" onClick={() => setModal({ kind: "newRequest" })} />
            <QuickTile icon={<FileText className="h-5 w-5 fill-[#2563eb] text-white" strokeWidth={1.6} />} title="Export Usage Report" sub="Download CSV or PDF" onClick={() => setModal({ kind: "export" })} />
            <QuickTile icon={<RefreshCw className="h-5 w-5 text-[#2563eb]" strokeWidth={2.6} />} title="Renew Plan" sub="View renewal options" onClick={() => setModal({ kind: "plans" })} />
          </div>
        </section>
      </div>

      {/* ---------------- modals ---------------- */}

      {modal?.kind === "assign" && <AssignModal rows={rows.filter((r) => r.d.status === "Active")} waitlist={waitlist} initial={modal.dept ?? (dept !== ALL_DEPTS ? dept : undefined)} onClose={() => setModal(null)} onAssign={(d, people) => { assign(d, people); setModal(null); }} />}

      {modal?.kind === "dept" && (() => {
        const r = rows.find((x) => x.d.id === modal.id);
        if (!r) return null;
        return <DeptModal row={r} seats={seats.filter((s) => s.department === r.d.name)} onClose={() => setModal(null)} onRevoke={revoke} onActivate={activate} onAssign={() => setModal({ kind: "assign", dept: r.d.name })}
          onPlan={(p) => { setDepts((l) => l.map((x) => (x.id === r.d.id ? { ...x, plan: p } : x))); log(`${r.d.name} moved to the ${p} plan`, "plan", r.d.name); setToast({ text: `${r.d.name} is now on the ${p} plan.` }); }}
          onExtend={(id) => { setSeats((l) => l.map((s) => (s.id === id ? { ...s, expiresAt: (s.expiresAt ?? SEATS_NOW) + 90 * DAY_MS } : s))); setToast({ text: "Seat extended by 90 days." }); }} />;
      })()}

      {modal?.kind === "move" && <MoveModal from={modal.from} rows={rows} onClose={() => setModal(null)} onMove={(to, n) => { moveSeats(modal.from, to, n); setModal(null); }} />}

      {modal?.kind === "plans" && (
        <ModalShell title="Plans & renewals" subtitle={`${kpi.total} seats in view`} onClose={() => setModal(null)}>
          <ul className="space-y-2">
            {plans.map((p) => { const n = seats.filter((s) => depts.find((d) => d.name === s.department)?.plan === p.plan).length; return (
              <li key={p.id} className="flex items-center gap-3 rounded-lg border border-slate-100 px-3 py-2.5 text-[12px]">
                <span className="min-w-0 flex-1"><span className="block font-semibold text-[#0f2a6b]">{p.plan} · {n} seats</span><span className="block text-[11px] text-slate-500">Renews {fmtDate(p.renewalDate)} ({daysLeft(p.renewalDate)} days) · ${p.pricePerSeat}/seat/year · {p.autoRenew ? "auto-renew on" : "auto-renew off"}</span></span>
                <button type="button" onClick={() => setModal({ kind: "plan", id: p.id })} className="rounded-md bg-[#eef4ff] px-2.5 py-1 text-[11px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Manage</button>
              </li>
            ); })}
          </ul>
        </ModalShell>
      )}

      {modal?.kind === "plan" && (() => {
        const p = plans.find((x) => x.id === modal.id);
        if (!p) return null;
        const n = seats.filter((s) => depts.find((d) => d.name === s.department)?.plan === p.plan).length;
        return (
          <ModalShell title={`${p.plan} plan`} subtitle={`${n} seats · ${depts.filter((d) => d.plan === p.plan).map((d) => d.name).join(", ") || "no departments"}`} onClose={() => setModal(null)}>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div><dt className="text-slate-500">Renewal date</dt><dd className="font-semibold text-[#0f1b3d]">{fmtDate(p.renewalDate)} · {daysLeft(p.renewalDate)} days</dd></div>
              <div><dt className="text-slate-500">Annual cost</dt><dd className="font-semibold text-[#0f1b3d]">${(n * p.pricePerSeat).toLocaleString("en-US")} (${p.pricePerSeat}/seat)</dd></div>
            </dl>
            <label className="mt-3 flex items-center gap-2 text-[12px] text-slate-700"><input type="checkbox" checked={p.autoRenew} onChange={() => { setPlans((l) => l.map((x) => (x.id === p.id ? { ...x, autoRenew: !x.autoRenew } : x))); setToast({ text: `Auto-renew ${p.autoRenew ? "off" : "on"} for ${p.plan}.` }); }} className="h-3.5 w-3.5 accent-[#1a5cff]" />Renew automatically</label>
            <Footer>
              <button type="button" onClick={() => setModal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Close</button>
              <PrimaryButton onClick={() => { const next = addYear(p.renewalDate); setPlans((l) => l.map((x) => (x.id === p.id ? { ...x, renewalDate: next } : x))); log(`${p.plan} plan renewed until ${fmtDate(next)}`, "plan", null); setToast({ text: `${p.plan} renewed until ${fmtDate(next)}.` }); setModal(null); }}><RefreshCw className="h-3.5 w-3.5" />Renew for 1 year</PrimaryButton>
            </Footer>
          </ModalShell>
        );
      })()}

      {modal?.kind === "request" && (() => {
        const r = requests.find((x) => x.id === modal.id);
        if (!r) return null;
        return <RequestModal r={r} donorFree={rows.filter((x) => x.d.name !== r.department).reduce((s, x) => s + x.free, 0)} ownFree={deptRow(r.department)?.free ?? 0} onClose={() => setModal(null)} onDecide={(ok, src, note) => { decide(r, ok, src, note); setModal(null); }} onMark={() => { setRequests((l) => l.map((x) => (x.id === r.id ? { ...x, status: "Pending" } : x))); setToast({ text: "Marked as under review." }); setModal(null); }} />;
      })()}

      {modal?.kind === "requests" && (
        <ModalShell title="Seat requests" subtitle={`${openRequests.length} open in this view`} onClose={() => setModal(null)}>
          <ul className="max-h-[56vh] divide-y divide-slate-100 overflow-y-auto">
            {[...requests].filter((r) => scope.has(r.department)).sort((a, b) => b.at - a.at).map((r) => (
              <li key={r.id}><button type="button" onClick={() => setModal({ kind: "request", id: r.id })} className="flex w-full items-center gap-2 py-2 text-left text-[12px] hover:bg-slate-50">
                <span className="min-w-0 flex-1"><span className="block font-semibold text-[#0f2a6b]">{r.seats} seats · {r.department}</span><span className="block truncate text-[11px] text-slate-500">{r.requestedBy} · {fmtDate(r.at)} · {r.reason}{r.note ? ` — ${r.note}` : ""}</span></span>
                <span className={cn("rounded px-2 py-0.5 text-[10.5px] font-medium", r.status === "Approved" ? "bg-[#e8f8ee] text-[#16a34a]" : r.status === "Declined" ? "bg-[#ffe4e6] text-[#e11d48]" : r.status === "New" ? "bg-[#e6efff] text-[#1a5cff]" : "bg-[#fff3d6] text-[#c2410c]")}>{r.status}</span>
              </button></li>
            ))}
          </ul>
          <Footer><PrimaryButton onClick={() => setModal({ kind: "newRequest" })}><Plus className="h-3.5 w-3.5" />New request</PrimaryButton></Footer>
        </ModalShell>
      )}

      {modal?.kind === "newRequest" && <NewRequestModal depts={depts.map((d) => d.name)} initial={dept !== ALL_DEPTS ? dept : depts[0]?.name ?? ""} onClose={() => setModal(null)} onSave={(d, n, reason) => { setRequests((l) => [{ id: uid("sr"), department: d, seats: n, requestedBy: actor, reason, status: "New", at: stamp(), decidedAt: null, note: null }, ...l]); log(`${n} seats requested for ${d}`, "request", d); setToast({ text: `Request for ${seatsWord(n)} submitted for ${d}.` }); setModal(null); }} />}

      {modal?.kind === "updates" && (
        <ModalShell title="Allocation history" subtitle={`${feed.length} changes`} onClose={() => setModal(null)}>
          <ul className="max-h-[60vh] space-y-1 overflow-y-auto">{feed.map((u) => <UpdateRow key={u.id} u={u} />)}</ul>
        </ModalShell>
      )}

      {modal?.kind === "expiring" && (() => {
        const list = scoped.filter((s) => s.holder && s.expiresAt && s.expiresAt - SEATS_NOW <= EXPIRY_MS).sort((a, b) => a.expiresAt! - b.expiresAt!);
        return (
          <ModalShell title="Seats expiring in 30 days" subtitle="Temporary and contractor seats" onClose={() => setModal(null)}>
            <ul className="max-h-[56vh] divide-y divide-slate-100 overflow-y-auto">
              {list.map((s) => (
                <li key={s.id} className="flex items-center gap-2 py-1.5 text-[12px]">
                  <span className="min-w-0 flex-1"><span className="block truncate font-medium text-[#0f2a6b]">{s.holder}</span><span className="block text-[11px] text-slate-500">{s.department} · expires {fmtDate(s.expiresAt!)} ({daysLeft(s.expiresAt!)} days)</span></span>
                  <button type="button" onClick={() => { setSeats((l) => l.map((x) => (x.id === s.id ? { ...x, expiresAt: x.expiresAt! + 90 * DAY_MS } : x))); setToast({ text: `${s.holder}'s seat extended to ${fmtDate(s.expiresAt! + 90 * DAY_MS)}.` }); }} className="rounded-md bg-[#eef4ff] px-2 py-1 text-[11px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">+90 days</button>
                  <button type="button" onClick={() => { setSeats((l) => l.map((x) => (x.id === s.id ? { ...x, expiresAt: null } : x))); setToast({ text: `${s.holder} now has a permanent seat.` }); }} className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50">Make permanent</button>
                  <button type="button" onClick={() => revoke([s.id])} aria-label={`Revoke ${s.holder}`} className="rounded p-1 text-rose-500 hover:bg-rose-50"><UserMinus className="h-4 w-4" /></button>
                </li>
              ))}
              {!list.length && <Empty>No seats expiring soon.</Empty>}
            </ul>
          </ModalShell>
        );
      })()}

      {modal?.kind === "learners" && (
        <ModalShell title="Seat usage by department" subtitle={`${kpi.assigned} assigned · ${kpi.learners} learned in the last 30 days`} onClose={() => setModal(null)}>
          <table className="w-full text-[12px]">
            <thead><tr className="text-left text-slate-500"><th className="py-1">Department</th><th className="py-1 text-right">Seats</th><th className="py-1 text-right">Assigned</th><th className="py-1 text-right">Learning (30d)</th><th className="py-1 text-right">Idle</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((r) => { const l = seats.filter((s) => s.department === r.d.name); const recent = l.filter((s) => s.status === "active" && (s.lastActiveAt ?? 0) >= MONTH_AGO).length; return (
                <tr key={r.d.id} onClick={() => setModal({ kind: "dept", id: r.d.id })} className="cursor-pointer hover:bg-slate-50"><td className="py-1.5 font-medium text-[#0f1b3d]">{r.d.name}</td><td className="py-1.5 text-right">{r.allocated}</td><td className="py-1.5 text-right">{r.active + r.pending}</td><td className="py-1.5 text-right">{recent}</td><td className="py-1.5 text-right text-amber-600">{r.active - recent}</td></tr>
              ); })}
            </tbody>
          </table>
          <p className="mt-2 text-[11px] text-slate-500">Idle = seat holders with no learning activity in 30 days — candidates to revoke and reassign.</p>
        </ModalShell>
      )}

      {modal?.kind === "export" && (
        <ModalShell title="Export usage report" subtitle={`${filtered.length} departments in this view`} onClose={() => setModal(null)}>
          <div className="grid grid-cols-1 gap-2">
            <button type="button" onClick={() => { exportCsv(); setModal(null); }} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-left text-[12.5px] hover:bg-slate-50"><Download className="h-4 w-4 text-[#1a5cff]" />Department usage (CSV)</button>
            <button type="button" onClick={() => { setModal(null); setTimeout(() => window.print(), 50); }} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-left text-[12.5px] hover:bg-slate-50"><Printer className="h-4 w-4 text-[#1a5cff]" />Print / save as PDF</button>
          </div>
        </ModalShell>
      )}

      {toast && (
        <div role="status" className={cn("fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-2.5 rounded-xl px-4 py-3 text-xs font-semibold text-white shadow-lg", toast.error ? "bg-rose-600" : "bg-[#0f1b3d]")}>
          {toast.error ? <X className="h-4 w-4 flex-none" /> : <CheckCircle2 className="h-4 w-4 flex-none text-emerald-400" />}<span>{toast.text}</span>
        </div>
      )}
    </>,
  );
}

/* ------------------------------------------------------------------ */

function Kpi({ icon, label, value, trend, badUp, redDown, onClick }: { icon: ReactNode; label: string; value: string; trend: number; badUp?: boolean; redDown?: boolean; onClick: () => void }) {
  const good = badUp ? trend <= 0 : redDown ? trend >= 0 : trend >= 0;
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-3 rounded-2xl border border-[#e3ebf8] bg-white px-3 py-3 text-left shadow-[0_2px_8px_rgba(26,92,255,0.05)] transition-all hover:border-[#bfd6fd] hover:shadow-md">
      <span className="flex h-10 w-10 flex-none items-center justify-center">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11.5px] font-medium leading-tight text-[#1d3a8a]">{label}</span>
        <span className="mt-1 block whitespace-nowrap text-[22px] font-extrabold leading-none tracking-tight text-[#1d40d8]">{value}</span>
        <span className={cn("mt-1.5 flex items-center gap-1 whitespace-nowrap text-[10.5px] leading-tight", good ? "text-[#16a34a]" : "text-[#e11d48]")}>
          {trend >= 0 ? <ArrowUp className="h-3 w-3" strokeWidth={2.6} /> : <ArrowDown className="h-3 w-3" strokeWidth={2.6} />}<span className="font-semibold">{Math.abs(trend)}%<span className="font-normal text-[#3b5998]"> vs. last month</span></span>
        </span>
      </span>
    </button>
  );
}

function Card({ icon, title, action, onAction, children }: { icon: ReactNode; title: string; action?: string; onAction?: () => void; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
      <div className="mb-3 flex items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-[15px] font-bold text-[#0f2a6b]">{icon}{title}</h2>{action && <button type="button" onClick={onAction} className="flex-none text-[12px] font-medium text-[#1a5cff] hover:underline">{action}</button>}</div>
      {children}
    </section>
  );
}

const UPDATE_ICON: Record<SeatUpdate["kind"], { icon: ReactNode; bg: string }> = {
  assigned: { icon: <UserPlus className="h-4 w-4 text-white" />, bg: "bg-[#2563eb]" },
  revoked: { icon: <UserMinus className="h-4 w-4 text-white" />, bg: "bg-[#f05a6a]" },
  moved: { icon: <ArrowRightLeft className="h-4 w-4 text-white" />, bg: "bg-[#14b8a6]" },
  plan: { icon: <RefreshCw className="h-4 w-4 text-white" />, bg: "bg-[#0ea5e9]" },
  request: { icon: <Plus className="h-4 w-4 text-white" strokeWidth={3} />, bg: "bg-[#0ea5e9]" },
};
function UpdateRow({ u }: { u: SeatUpdate }) {
  const i = UPDATE_ICON[u.kind];
  return (
    <li className="flex items-start gap-2.5 py-1.5">
      <span className={cn("flex h-8 w-8 flex-none items-center justify-center rounded-full", i.bg)}>{i.icon}</span>
      <span className="min-w-0 flex-1 leading-snug"><span className="block text-[12px] text-[#1d3a8a]">{u.text}</span><span className="block text-[10.5px] text-[#3b5998]">by {u.by}</span></span>
      <span className="flex-none whitespace-nowrap text-[10px] text-[#3b5998]">{ago(u.at)}</span>
    </li>
  );
}

function QuickTile({ icon, title, sub, onClick, primary }: { icon: ReactNode; title: string; sub: string; onClick: () => void; primary?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={cn("flex items-start gap-2 rounded-xl px-2.5 py-2.5 text-left transition", primary ? "bg-[#1a5cff] text-white hover:bg-[#1450e6]" : "border border-[#dbe6fb] bg-white hover:border-[#bfd6fd] hover:bg-[#f5f8ff]")}>
      <span className="flex-none pt-0.5">{icon}</span>
      <span className="min-w-0 leading-tight"><span className={cn("block text-[11.5px] font-semibold", primary ? "text-white" : "text-[#1d4ed8]")}>{title}</span><span className={cn("mt-0.5 block text-[9.5px]", primary ? "text-white/85" : "text-[#3b5998]")}>{sub}</span></span>
    </button>
  );
}

function TrendChart({ rows }: { rows: { month: string; label: string; assigned: number; active: number }[] }) {
  const W = 340;
  const H = 200;
  const L = 34;
  const T = 10;
  const B = 22;
  const peak = Math.max(1, ...rows.map((r) => Math.max(r.assigned, r.active)));
  const step = peak > 500 ? 200 : peak > 200 ? 100 : peak > 50 ? 20 : 5;
  const max = Math.max(step * 5, Math.ceil(peak / step) * step);
  const slot = (W - L - 4) / rows.length;
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const bw = Math.min(16, slot * 0.3);
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Department usage trend">
        {Array.from({ length: max / step + 1 }, (_, i) => i * step).map((v) => <g key={v}><line x1={L} x2={W - 4} y1={y(v)} y2={y(v)} stroke="#edf2fa" /><text x={L - 5} y={y(v) + 3} textAnchor="end" fontSize="9" fill="#2f4fa8">{v.toLocaleString("en-US")}</text></g>)}
        {rows.map((r, i) => {
          const cx = L + slot * i + slot / 2;
          return (
            <g key={r.month}>
              <rect x={cx - bw - 1} y={y(r.assigned)} width={bw} height={y(0) - y(r.assigned)} rx="2" fill="#1a5cff"><title>{`${r.label}: ${r.assigned} assigned`}</title></rect>
              <rect x={cx + 1} y={y(r.active)} width={bw} height={y(0) - y(r.active)} rx="2" fill="#93c5fd"><title>{`${r.label}: ${r.active} active learners`}</title></rect>
              <text x={cx} y={H - 6} textAnchor="middle" fontSize="9.5" fill="#2f4fa8">{r.label}</text>
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex justify-center gap-5 text-[11px] text-[#2f4fa8]"><span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-[#1a5cff]" />Assigned Seats</span><span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-[#93c5fd]" />Active Learners</span></div>
    </div>
  );
}

/* ---------------- modals ---------------- */

const inputCls = "h-9 rounded-lg border border-slate-200 px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none";
function Native({ value, onChange, options, labels }: { value: string; onChange: (v: string) => void; options: readonly string[]; labels?: Record<string, string> }) {
  return (
    <span className="relative block">
      <select value={value} onChange={(e) => onChange(e.target.value)} className={cn(inputCls, "w-full appearance-none bg-white pr-7")}>{options.map((o) => <option key={o} value={o}>{labels?.[o] ?? o}</option>)}</select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
    </span>
  );
}

function AssignModal({ rows, waitlist, initial, onClose, onAssign }: { rows: DeptRow[]; waitlist: SeatWaitlistEntry[]; initial?: string; onClose: () => void; onAssign: (dept: string, people: SeatWaitlistEntry[]) => void }) {
  const withFree = rows.filter((r) => r.free > 0);
  const [dept, setDept] = useState(initial && rows.some((r) => r.d.name === initial) ? initial : withFree[0]?.d.name ?? rows[0]?.d.name ?? "");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");
  const row = rows.find((r) => r.d.name === dept);
  const free = row?.free ?? 0;
  const people = waitlist.filter((w) => w.department === dept && (!q.trim() || `${w.name} ${w.email}`.toLowerCase().includes(q.trim().toLowerCase())));
  return (
    <ModalShell title="Assign seats" subtitle="Give learning licenses to people waiting for a seat" onClose={onClose}>
      <div className="grid grid-cols-2 gap-2 text-xs font-medium text-slate-600">
        <label className="flex flex-col gap-1">Department<Native value={dept} onChange={(v) => { setDept(v); setPicked(new Set()); }} options={rows.map((r) => r.d.name)} labels={Object.fromEntries(rows.map((r) => [r.d.name, `${r.d.name} (${r.free} free)`]))} /></label>
        <label className="flex flex-col gap-1">Search<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or email" className={inputCls} /></label>
      </div>
      <div className="mt-2 flex items-center justify-between text-[11.5px] text-slate-500">
        <span>{picked.size} of {free} free seat{free === 1 ? "" : "s"} selected</span>
        <button type="button" disabled={!free} onClick={() => setPicked(new Set(people.slice(0, free).map((p) => p.id)))} className="font-semibold text-[#1a5cff] hover:underline disabled:opacity-40">Select first {Math.min(free, people.length)}</button>
      </div>
      <ul className="mt-1 max-h-[40vh] divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-100">
        {people.map((w) => {
          const on = picked.has(w.id);
          const full = !on && picked.size >= free;
          return (
            <li key={w.id}><label className={cn("flex items-center gap-2.5 px-2.5 py-1.5 text-[12px]", full ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:bg-slate-50")}>
              <input type="checkbox" disabled={full} checked={on} onChange={() => setPicked((s) => { const n = new Set(s); if (n.has(w.id)) n.delete(w.id); else n.add(w.id); return n; })} className="h-3.5 w-3.5 accent-[#1a5cff]" />
              <span className="min-w-0 flex-1 truncate text-[#0f2a6b]">{w.name}</span><span className="truncate text-[11px] text-slate-500">{w.email}</span>
            </label></li>
          );
        })}
        {!people.length && <Empty>Nobody in {dept} is waiting for a seat.</Empty>}
      </ul>
      {!free && <p className="mt-2 text-[11.5px] text-amber-600">{dept} has no free seats — move seats from another department or request more.</p>}
      <Footer>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <PrimaryButton disabled={!picked.size} onClick={() => onAssign(dept, waitlist.filter((w) => picked.has(w.id)))}><UserPlus className="h-3.5 w-3.5" />Assign {picked.size || ""}</PrimaryButton>
      </Footer>
    </ModalShell>
  );
}

function DeptModal({ row, seats, onClose, onRevoke, onActivate, onAssign, onPlan, onExtend }: { row: DeptRow; seats: Seat[]; onClose: () => void; onRevoke: (ids: string[]) => void; onActivate: (ids: string[]) => void; onAssign: () => void; onPlan: (p: PlanType) => void; onExtend: (id: string) => void }) {
  const [tab, setTab] = useState<"active" | "pending" | "idle">("active");
  const [q, setQ] = useState("");
  const idle = (s: Seat) => s.status === "active" && (s.lastActiveAt ?? 0) < MONTH_AGO;
  const list = seats.filter((s) => (tab === "pending" ? s.status === "pending" : tab === "idle" ? idle(s) : s.status === "active")).filter((s) => !q.trim() || `${s.holder} ${s.email}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <ModalShell title={row.d.name} subtitle={`${row.allocated} seats · ${row.active} in use · ${row.pending} awaiting activation · ${row.free} free`} onClose={onClose}>
      <div className="mb-2 flex items-center gap-2 text-[12px] text-slate-600">Plan<span className="w-[150px]"><Native value={row.d.plan} onChange={(v) => onPlan(v as PlanType)} options={PLAN_TYPES} /></span><span className="ml-auto">Renews {fmtDate(row.d.renewalDate)}</span></div>
      <div className="mb-2 flex gap-1 rounded-lg bg-slate-100 p-1 text-[12px] font-semibold">
        {([["active", `In use (${row.active})`], ["pending", `Awaiting activation (${row.pending})`], ["idle", `Idle 30d (${seats.filter(idle).length})`]] as const).map(([k, l]) => <button key={k} type="button" onClick={() => setTab(k)} className={cn("flex-1 rounded-md py-1.5", tab === k ? "bg-white text-[#1a5cff] shadow-sm" : "text-slate-500")}>{l}</button>)}
      </div>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search seat holders..." className={cn(inputCls, "mb-2 w-full")} />
      <ul className="max-h-[38vh] divide-y divide-slate-100 overflow-y-auto">
        {list.slice(0, 200).map((s) => (
          <li key={s.id} className="flex items-center gap-2 py-1.5 text-[12px]">
            <span className="min-w-0 flex-1"><span className="block truncate font-medium text-[#0f2a6b]">{s.holder}</span><span className="block truncate text-[11px] text-slate-500">{s.email} · since {s.assignedAt ? fmtDate(s.assignedAt) : "—"}{s.lastActiveAt ? ` · last active ${fmtDate(s.lastActiveAt)}` : ""}{s.expiresAt ? ` · expires ${fmtDate(s.expiresAt)}` : ""}</span></span>
            {s.status === "pending" && <button type="button" onClick={() => onActivate([s.id])} className="rounded-md bg-[#eef4ff] px-2 py-1 text-[11px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Activate</button>}
            {s.expiresAt && <button type="button" onClick={() => onExtend(s.id)} title="Extend by 90 days" className="rounded-md p-1 text-[#1a5cff] hover:bg-[#eef4ff]"><Timer className="h-4 w-4" /></button>}
            <button type="button" onClick={() => onRevoke([s.id])} aria-label={`Revoke ${s.holder}`} className="rounded-md p-1 text-rose-500 hover:bg-rose-50"><UserMinus className="h-4 w-4" /></button>
          </li>
        ))}
        {!list.length && <Empty>No seats here.</Empty>}
      </ul>
      <Footer>
        {tab === "idle" && list.length > 0 && <button type="button" onClick={() => onRevoke(list.map((s) => s.id))} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"><UserMinus className="h-3.5 w-3.5" />Revoke all idle ({list.length})</button>}
        {tab === "pending" && list.length > 1 && <button type="button" onClick={() => onActivate(list.map((s) => s.id))} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><CheckCircle2 className="h-3.5 w-3.5" />Activate all</button>}
        <PrimaryButton disabled={!row.free || row.d.status !== "Active"} onClick={onAssign}><UserPlus className="h-3.5 w-3.5" />Assign seats</PrimaryButton>
      </Footer>
    </ModalShell>
  );
}

function MoveModal({ from, rows, onClose, onMove }: { from: string; rows: DeptRow[]; onClose: () => void; onMove: (to: string, n: number) => void }) {
  const src = rows.find((r) => r.d.name === from);
  const others = rows.filter((r) => r.d.name !== from);
  const [to, setTo] = useState(others[0]?.d.name ?? "");
  const [n, setN] = useState("1");
  const num = Number(n);
  const ok = Number.isInteger(num) && num >= 1 && num <= (src?.free ?? 0) && !!to;
  return (
    <ModalShell title={`Move free seats from ${from}`} subtitle={`${src?.free ?? 0} free seat${src?.free === 1 ? "" : "s"} can move`} onClose={onClose}>
      <div className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600">
        <label className="flex flex-col gap-1">To department<Native value={to} onChange={setTo} options={others.map((r) => r.d.name)} labels={Object.fromEntries(others.map((r) => [r.d.name, `${r.d.name} (${r.util}% used)`]))} /></label>
        <label className="flex flex-col gap-1">Seats<input type="number" min={1} max={src?.free ?? 0} value={n} onChange={(e) => setN(e.target.value)} className={inputCls} /></label>
      </div>
      {!src?.free && <p className="mt-2 text-[11.5px] text-amber-600">{from} has no free seats to move. Revoke idle seats first.</p>}
      <Footer>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <PrimaryButton disabled={!ok} onClick={() => onMove(to, num)}><ArrowRightLeft className="h-3.5 w-3.5" />Move {ok ? num : ""}</PrimaryButton>
      </Footer>
    </ModalShell>
  );
}

function RequestModal({ r, donorFree, ownFree, onClose, onDecide, onMark }: { r: SeatRequest; donorFree: number; ownFree: number; onClose: () => void; onDecide: (approve: boolean, source: "pool" | "purchase", note: string) => void; onMark: () => void }) {
  const [source, setSource] = useState<"pool" | "purchase">(donorFree >= r.seats ? "pool" : "purchase");
  const [note, setNote] = useState("");
  const open = r.status === "New" || r.status === "Pending";
  return (
    <ModalShell title={`${r.seats} seats for ${r.department}`} subtitle={`Requested by ${r.requestedBy} · ${fmtDate(r.at)} · ${r.status}`} onClose={onClose}>
      <p className="text-[12.5px] text-slate-600">{r.reason}</p>
      {ownFree > 0 && open && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[11.5px] text-amber-700">{r.department} already has {seatsWord(ownFree)} free.</p>}
      {r.note && <p className="mt-2 text-[11.5px] text-slate-500">Note: {r.note}</p>}
      {open && (
        <div className="mt-3 space-y-2 text-[12px] text-slate-700">
          <label className="flex items-start gap-2"><input type="radio" checked={source === "pool"} disabled={donorFree < r.seats} onChange={() => setSource("pool")} className="mt-0.5 accent-[#1a5cff]" /><span>Reallocate free seats from other departments <span className="text-slate-400">({donorFree} free)</span></span></label>
          <label className="flex items-start gap-2"><input type="radio" checked={source === "purchase"} onChange={() => setSource("purchase")} className="mt-0.5 accent-[#1a5cff]" /><span>Buy {r.seats} new seats on the department&apos;s plan</span></label>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} placeholder="Note to the requester (optional)" className={cn(inputCls, "w-full")} />
        </div>
      )}
      {open && (
        <Footer>
          {r.status === "New" && <button type="button" onClick={onMark} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Mark under review</button>}
          <button type="button" onClick={() => onDecide(false, source, note.trim())} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"><XCircle className="h-3.5 w-3.5" />Decline</button>
          <PrimaryButton onClick={() => onDecide(true, source, note.trim())}><CheckCircle2 className="h-3.5 w-3.5" />Approve</PrimaryButton>
        </Footer>
      )}
    </ModalShell>
  );
}

function NewRequestModal({ depts, initial, onClose, onSave }: { depts: string[]; initial: string; onClose: () => void; onSave: (dept: string, n: number, reason: string) => void }) {
  const [d, setD] = useState(initial);
  const [n, setN] = useState("5");
  const [reason, setReason] = useState("");
  const num = Number(n);
  const ok = Number.isInteger(num) && num >= 1 && num <= 500 && reason.trim().length >= 5;
  return (
    <ModalShell title="Request more seats" subtitle="Submit a seat increase for approval" onClose={onClose}>
      <div className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600">
        <label className="flex flex-col gap-1">Department<Native value={d} onChange={setD} options={depts} /></label>
        <label className="flex flex-col gap-1">Seats<input type="number" min={1} max={500} value={n} onChange={(e) => setN(e.target.value)} className={inputCls} /></label>
        <label className="col-span-2 flex flex-col gap-1">Reason<input value={reason} maxLength={120} onChange={(e) => setReason(e.target.value)} placeholder="e.g. New hires starting next month" className={inputCls} /></label>
      </div>
      <Footer>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <PrimaryButton disabled={!ok} onClick={() => onSave(d, num, reason.trim())}><ShoppingCart className="h-3.5 w-3.5" />Submit request</PrimaryButton>
      </Footer>
    </ModalShell>
  );
}
