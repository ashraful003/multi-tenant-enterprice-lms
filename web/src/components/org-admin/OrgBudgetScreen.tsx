"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  BadgeCheck,
  BarChart3,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Database,
  Download,
  Eye,
  FileText,
  LayoutGrid,
  MoreHorizontal,
  PieChart,
  Play,
  Plus,
  Printer,
  Search,
  Settings,
  SquarePen,
  Trash2,
  Users,
  Video,
  Wallet,
  Wrench,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import { Detail, Empty, Footer, MenuItem, ModalShell, Pages, PersonAvatar, PrimaryButton, QuoteHero, Select, Small } from "@/components/org-admin/ui";
import { useSession } from "@/components/providers/SessionProvider";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import {
  BUDGET_CATEGORIES,
  BUDGET_DEPARTMENTS,
  BUDGET_NOW,
  BUDGET_PEOPLE,
  BUDGET_YEAR,
  DAY_MS,
  EXPENSE_STATUSES,
  EXTERNAL_BY_DEFAULT,
  FY_END,
  FY_START,
  HOUR_MS,
  LEARNER_RATE,
  MONTHLY_PLAN,
  REQUEST_STATUSES,
  TRAINER_RATE,
  type BudgetAllocation,
  type BudgetCategory,
  type BudgetRequest,
  type Expense,
  type RequestStatus,
  type VendorLogo,
  type VendorPayment,
} from "@/lib/data/orgBudget";
import { cn } from "@/lib/utils";

const FOOTER: [string, string] = ["People develop people. Together.", "Learn · Grow · Perform"];
const ALL_DEPTS = "All Departments";
const ALL_BUDGET_CATS = "All Budget Categories";
const ALL_CATS = "All Categories";
const ALL_STATUSES = "All Statuses";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const m0 = (month: number, year = BUDGET_YEAR) => new Date(year, month, 1).getTime();

interface Window { a: number; b: number; spendEnd: number }
const RANGES: Record<string, Window> = {
  "Jan 2025 – Dec 2025": { a: FY_START, b: FY_END, spendEnd: FY_END },
  "Q1 2025 (Jan – Mar)": { a: m0(0), b: m0(3), spendEnd: m0(3) },
  "Q2 2025 (Apr – Jun)": { a: m0(3), b: m0(6), spendEnd: m0(6) },
  "Q3 2025 (Jul – Sep)": { a: m0(6), b: m0(9), spendEnd: m0(9) },
  "Aug 2025": { a: m0(7), b: m0(8), spendEnd: m0(8) },
  "Last 30 days": { a: BUDGET_NOW - 30 * DAY_MS, b: BUDGET_NOW, spendEnd: Infinity },
};
const RANGE_NAMES = Object.keys(RANGES);
const REQ_RANGES: Record<string, [number, number]> = {
  "Jan 2025 – Dec 2025": [FY_START, Infinity],
  "Last 7 days": [BUDGET_NOW - 7 * DAY_MS, Infinity],
  "Last 30 days": [BUDGET_NOW - 30 * DAY_MS, Infinity],
  "Q3 2025": [m0(6), m0(9)],
  "Q2 2025": [m0(3), m0(6)],
  "Q1 2025": [m0(0), m0(3)],
};

const CAT_COLOR: Record<BudgetCategory, string> = { Courses: "#2563eb", Trainers: "#22c55e", Certifications: "#fbbf24", Events: "#a855f7", "Tools & Platforms": "#ef4444", Other: "#a3a9b5" };
const DEPT_COLOR: Record<string, string> = { "IT & Product": "#2563eb", Sales: "#22c55e", Marketing: "#fbbf24", HR: "#a855f7", Operations: "#f05a6a", Finance: "#60a5fa", "Legal & Compliance": "#2dd4bf", "Customer Success": "#a5a6f6" };
const STATUS_PILL: Record<RequestStatus, string> = {
  Pending: "border-[#fde3b0] bg-[#fff7e6] text-[#b45309]",
  Approved: "border-[#c6efd5] bg-[#eafaf0] text-[#15803d]",
  "Under Review": "border-[#cfe0fd] bg-[#eef4ff] text-[#1a5cff]",
  Rejected: "border-[#fecdd3] bg-[#fff1f2] text-[#be123c]",
};
const STATUS_DOT: Record<RequestStatus, ReactNode> = {
  Pending: <span className="h-2 w-2 rounded-full bg-[#f59e0b]" />,
  Approved: <CheckCircle2 className="h-3 w-3 fill-[#16a34a] text-white" />,
  "Under Review": <span className="h-2 w-2 rounded-full bg-[#2563eb]" />,
  Rejected: <XCircle className="h-3 w-3 fill-[#e11d48] text-white" />,
};

const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const money = (v: number) => `${v < 0 ? "-" : ""}$${Math.round(Math.abs(v)).toLocaleString("en-US")}`;
const short = (v: number) => (Math.abs(v) >= 1000 ? `${Math.round(v / 1000)}K` : String(Math.round(v)));
const pct = (now: number, prev: number) => (prev ? Math.round(((now - prev) / Math.abs(prev)) * 100) : 0);
const fmtDate = (ms: number) => { const d = new Date(ms); return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`; };
const toInput = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const fromInput = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d, 12).getTime(); };
function lastYear(ms: number) {
  if (!Number.isFinite(ms)) return ms;
  const d = new Date(ms);
  d.setFullYear(d.getFullYear() - 1);
  return d.getTime();
}
function ago(ms: number) {
  const a = Math.max(0, BUDGET_NOW - ms);
  if (a < HOUR_MS) return "Just now";
  if (a < DAY_MS) return `${Math.floor(a / HOUR_MS)} hour${a >= 2 * HOUR_MS ? "s" : ""} ago`;
  const d = Math.floor(a / DAY_MS);
  return `${d} day${d > 1 ? "s" : ""} ago`;
}
const dueIn = (ms: number) => { const d = Math.ceil((ms - BUDGET_NOW) / DAY_MS); return d > 0 ? `In ${d} day${d > 1 ? "s" : ""}` : d === 0 ? "Due today" : `${-d} day${d < -1 ? "s" : ""} overdue`; };
/** share of a year's budget that falls inside [a, b) */
function planFraction(a: number, b: number, year: number) {
  let f = 0;
  for (let m = 0; m < 12; m++) {
    const s = new Date(year, m, 1).getTime();
    const e = new Date(year, m + 1, 1).getTime();
    const o = Math.max(0, Math.min(b, e) - Math.max(a, s));
    f += (MONTHLY_PLAN[m] * o) / (e - s);
  }
  return f;
}
const sum = <T,>(l: T[], f: (x: T) => number) => l.reduce((s, x) => s + f(x), 0);
const amt = (l: { amount: number }[]) => sum(l, (x) => x.amount);

type Modal =
  | { kind: "expense"; id: string }
  | { kind: "expenses"; title: string; external?: boolean }
  | { kind: "request"; id: string }
  | { kind: "reject"; ids: string[] }
  | { kind: "payment"; id: string }
  | { kind: "payments" }
  | { kind: "allocations" }
  | { kind: "learners" }
  | { kind: "departments" }
  | { kind: "monthly" }
  | { kind: "distribution" }
  | { kind: "insight"; which: 0 | 1 | 2 | 3 }
  | { kind: "createBudget" }
  | { kind: "queue" }
  | { kind: "addExpense" }
  | { kind: "schedulePayment" }
  | { kind: "report" }
  | { kind: "actions" }
  | null;

export function OrgBudgetScreen() {
  const { user } = useSession();
  const actor = user.name || "HR-L&D Manager";
  const [allocs, setAllocs, s1, r1] = usePlatformCollection<BudgetAllocation>("org.budgetAllocations");
  const [expenses, setExpenses, s2, r2] = usePlatformCollection<Expense>("org.budgetExpenses");
  const [requests, setRequests, s3, r3] = usePlatformCollection<BudgetRequest>("org.budgetRequests");
  const [payments, setPayments, s4, r4] = usePlatformCollection<VendorPayment>("org.vendorPayments");
  const status = combineStatus(s1, s2, s3, s4);

  // overview filters — drive every figure except the request directory
  const [range, setRange] = useState(RANGE_NAMES[0]);
  const [dept, setDept] = useState(ALL_DEPTS);
  const [cat, setCat] = useState(ALL_BUDGET_CATS);
  const [expStatus, setExpStatus] = useState(ALL_STATUSES);
  // directory filters
  const [rDept, setRDept] = useState(ALL_DEPTS);
  const [rCat, setRCat] = useState(ALL_CATS);
  const [rStatus, setRStatus] = useState(ALL_STATUSES);
  const [rRange, setRRange] = useState(Object.keys(REQ_RANGES)[0]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(6);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [menu, setMenu] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [hoverMonth, setHoverMonth] = useState<number | null>(null);

  useEffect(() => setPage(1), [rDept, rCat, rStatus, rRange, search, perPage]);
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

  const win = RANGES[range];
  const overviewFiltered = dept !== ALL_DEPTS || cat !== ALL_BUDGET_CATS || expStatus !== ALL_STATUSES || range !== RANGE_NAMES[0];
  const resetOverview = () => { setRange(RANGE_NAMES[0]); setDept(ALL_DEPTS); setCat(ALL_BUDGET_CATS); setExpStatus(ALL_STATUSES); };
  const matchDept = (d: string) => dept === ALL_DEPTS || d === dept;
  const matchCat = (c: string) => cat === ALL_BUDGET_CATS || c === cat;
  const matchExp = (e: Expense, ignore?: "dept" | "cat") => (ignore === "dept" || matchDept(e.department)) && (ignore === "cat" || matchCat(e.category)) && (expStatus === ALL_STATUSES || e.status === expStatus);
  const inWin = (e: Expense) => e.date >= win.a && e.date < win.spendEnd;
  const inLyWin = (e: Expense) => e.date >= lastYear(win.a) && e.date < lastYear(Math.min(win.spendEnd, BUDGET_NOW));

  const m = useMemo(() => {
    const budgetOf = (year: number, a: number, b: number, ignore?: "dept" | "cat") => sum(allocs.filter((x) => x.year === year && (ignore === "dept" || matchDept(x.department)) && (ignore === "cat" || matchCat(x.category))), (x) => x.amount) * planFraction(a, b, year);
    const cur = expenses.filter((e) => matchExp(e) && inWin(e));
    const ly = expenses.filter((e) => matchExp(e) && inLyWin(e));
    const budget = budgetOf(BUDGET_YEAR, win.a, win.b);
    const lyBudget = budgetOf(BUDGET_YEAR - 1, lastYear(win.a), lastYear(win.b));
    const spent = amt(cur);
    const lySpent = amt(ly);
    const learners = sum(cur, (e) => e.learners);
    const lyLearners = sum(ly, (e) => e.learners);
    const avg = learners ? spent / learners : 0;
    const lyAvg = lyLearners ? lySpent / lyLearners : 0;
    const ext = amt(cur.filter((e) => e.external));
    const lyExt = amt(ly.filter((e) => e.external));
    const reqScope = requests.filter((r) => matchDept(r.department) && matchCat(r.category));
    const pending = amt(reqScope.filter((r) => r.status === "Pending"));
    const cut = BUDGET_NOW - 30 * DAY_MS;
    const pendingThen = amt(reqScope.filter((r) => r.submittedAt <= cut && (r.reviewStartedAt ?? r.decidedAt ?? Infinity) > cut));
    // breakdowns: each ignores its own dimension so the selection can be highlighted
    const byDept = BUDGET_DEPARTMENTS.map((d) => ({ key: d, spent: amt(expenses.filter((e) => e.department === d && matchExp(e, "dept") && inWin(e))), budget: sum(allocs.filter((x) => x.year === BUDGET_YEAR && x.department === d && matchCat(x.category)), (x) => x.amount) * planFraction(win.a, win.b, BUDGET_YEAR) }));
    const byCat = BUDGET_CATEGORIES.map((c) => ({ key: c, spent: amt(expenses.filter((e) => e.category === c && matchExp(e, "cat") && inWin(e))) }));
    const annualBudget = budgetOf(BUDGET_YEAR, FY_START, FY_END);
    const monthly = MONTHS.map((label, i) => {
      const s = m0(i);
      const e = m0(i + 1);
      const actual = s <= BUDGET_NOW ? amt(expenses.filter((x) => matchExp(x) && x.date >= s && (i === 11 ? true : x.date < e) && x.date >= FY_START)) : null;
      return { label, budgeted: annualBudget * MONTHLY_PLAN[i], actual, inRange: s < win.b && e > win.a };
    });
    // cost-saving insights
    const trainers = cur.filter((e) => e.category === "Trainers" && e.hours);
    const rate = (l: Expense[]) => { const h = sum(l, (e) => e.hours ?? 0); return h ? amt(l) / h : 0; };
    const intRate = rate(trainers.filter((e) => !e.external));
    const extRate = rate(trainers.filter((e) => e.external));
    const groupSavings = sum(cur.filter((e) => e.group), (e) => e.listAmount - e.amount);
    const annual = payments.filter((p) => p.kind === "annual" && matchDept(p.department) && matchCat(p.category));
    const annualSavings = sum(annual, (p) => p.monthlyList * 12 - p.amount);
    return {
      cur, budget, lyBudget, spent, lySpent, learners, avg, lyAvg, ext, lyExt, pending, pendingThen, byDept, byCat, monthly,
      intRate, extRate, trainerSavings: extRate && intRate ? Math.round((1 - intRate / extRate) * 100) : 0, groupSavings, annual, annualSavings,
      groupCount: cur.filter((e) => e.group).length,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allocs, expenses, requests, payments, range, dept, cat, expStatus]);

  const remaining = m.budget - m.spent;
  const lyRemaining = m.lyBudget - m.lySpent;
  const usedPct = m.budget ? Math.round((m.spent / m.budget) * 100) : 0;
  const recent = useMemo(() => [...m.cur].sort((a, b) => b.date - a.date), [m.cur]);
  const upcoming = useMemo(() => payments.filter((p) => p.status === "Scheduled" && matchDept(p.department) && matchCat(p.category)).sort((a, b) => a.dueDate - b.dueDate),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [payments, dept, cat]);

  const dirRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const [a, b] = REQ_RANGES[rRange];
    return requests
      .filter((r) => (rDept === ALL_DEPTS || r.department === rDept) && (rCat === ALL_CATS || r.category === rCat) && (rStatus === ALL_STATUSES || r.status === rStatus) && r.submittedAt >= a && r.submittedAt < b && (!q || `${r.title} ${r.requester} ${r.department} ${r.category}`.toLowerCase().includes(q)))
      .sort((x, y) => y.submittedAt - x.submittedAt);
  }, [requests, rDept, rCat, rStatus, rRange, search]);
  const dirFiltered = rDept !== ALL_DEPTS || rCat !== ALL_CATS || rStatus !== ALL_STATUSES || rRange !== Object.keys(REQ_RANGES)[0] || !!search.trim();
  const resetDir = () => { setRDept(ALL_DEPTS); setRCat(ALL_CATS); setRStatus(ALL_STATUSES); setRRange(Object.keys(REQ_RANGES)[0]); setSearch(""); };
  const totalPages = Math.max(1, Math.ceil(dirRows.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pageRows = dirRows.slice((safePage - 1) * perPage, safePage * perPage);

  /* ---------------- mutations ---------------- */

  const stamp = () => Math.max(BUDGET_NOW, ...expenses.filter((e) => e.date < FY_END).map((e) => e.date), ...requests.map((r) => r.decidedAt ?? r.reviewStartedAt ?? 0)) + 60_000;
  const newExpense = (p: Pick<Expense, "title" | "vendor" | "department" | "category" | "amount" | "date" | "status" | "external"> & Partial<Expense>): Expense => ({
    id: uid("ex"), learners: Math.max(1, Math.round(p.amount / LEARNER_RATE[p.category])), group: false, listAmount: p.amount,
    hours: p.category === "Trainers" ? Math.max(2, Math.round(p.amount / (p.external ? TRAINER_RATE.external : TRAINER_RATE.internal))) : null,
    logo: p.category === "Trainers" ? "person" : p.category === "Certifications" ? "badge" : p.category === "Events" ? "event" : p.category === "Tools & Platforms" ? "tool" : "doc",
    person: p.category === "Trainers" ? p.vendor : null, requestId: null, ...p,
  });
  const approve = (ids: string[]) => {
    const targets = requests.filter((r) => ids.includes(r.id) && (r.status === "Pending" || r.status === "Under Review"));
    if (!targets.length) return setToast("Only pending or in-review requests can be approved.");
    const t = stamp();
    setRequests((list) => list.map((r) => (targets.some((x) => x.id === r.id) ? { ...r, status: "Approved", reviewStartedAt: r.reviewStartedAt ?? t, decidedAt: t, decidedBy: actor, reason: null } : r)));
    setExpenses((list) => [...targets.map((r, i) => newExpense({ title: r.title, vendor: r.requester, department: r.department, category: r.category, amount: r.amount, date: t + i, status: "Invoiced", external: EXTERNAL_BY_DEFAULT[r.category], requestId: r.id, logo: "doc", person: null })), ...list]);
    setSelected(new Set());
    setToast(`${targets.length} request${targets.length > 1 ? "s" : ""} approved — ${money(amt(targets))} committed to the budget.`);
  };
  const reject = (ids: string[], reason: string) => {
    const targets = requests.filter((r) => ids.includes(r.id) && (r.status === "Pending" || r.status === "Under Review"));
    if (!targets.length) return setToast("Only pending or in-review requests can be rejected.");
    const t = stamp();
    setRequests((list) => list.map((r) => (targets.some((x) => x.id === r.id) ? { ...r, status: "Rejected", reviewStartedAt: r.reviewStartedAt ?? t, decidedAt: t, decidedBy: actor, reason } : r)));
    setSelected(new Set());
    setToast(`${targets.length} request${targets.length > 1 ? "s" : ""} rejected.`);
  };
  const startReview = (ids: string[]) => {
    const targets = requests.filter((r) => ids.includes(r.id) && r.status === "Pending");
    if (!targets.length) return setToast("Only pending requests can move to review.");
    const t = stamp();
    setRequests((list) => list.map((r) => (targets.some((x) => x.id === r.id) ? { ...r, status: "Under Review", reviewStartedAt: t } : r)));
    setToast(`${targets.length} request${targets.length > 1 ? "s" : ""} moved to review.`);
  };
  const withdraw = (r: BudgetRequest) => { setRequests((list) => list.filter((x) => x.id !== r.id)); setToast(`${r.title} withdrawn.`); };
  const payNow = (p: VendorPayment) => {
    const t = stamp();
    setPayments((list) => list.map((x) => (x.id === p.id ? { ...x, status: "Paid", paidAt: t } : x)));
    setExpenses((list) => [newExpense({ title: `Payment to ${p.vendor}`, vendor: p.vendor, department: p.department, category: p.category, amount: p.amount, date: t, status: "Paid", external: true, logo: p.logo }), ...list]);
    setToast(`${p.title} paid — ${money(p.amount)} added to spend.`);
  };
  const exportCsv = (rows: string[][], name: string) => {
    if (rows.length < 2) return setToast("Nothing to export.");
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const url = URL.createObjectURL(new Blob([rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setToast(`Exported ${rows.length - 1} row${rows.length > 2 ? "s" : ""}.`);
  };
  const expenseRows = (l: Expense[]) => [["Date", "Title", "Vendor", "Department", "Category", "Amount", "Status", "External", "Learners", "Group discount"], ...l.map((e) => [fmtDate(e.date), e.title, e.vendor, e.department, e.category, String(e.amount), e.status, e.external ? "Yes" : "No", String(e.learners), e.group ? String(e.listAmount - e.amount) : ""])];
  const requestRows = (l: BudgetRequest[]) => [["Request", "Department", "Requested by", "Category", "Amount", "Submitted", "Status", "Decided", "Reason"], ...l.map((r) => [r.title, r.department, r.requester, r.category, String(r.amount), fmtDate(r.submittedAt), r.status, r.decidedAt ? fmtDate(r.decidedAt) : "", r.reason ?? ""])];

  const shell = (children: ReactNode) => (
    <AppShell screenLabel="Screen 21" sidebarFooter={FOOTER} showHeaderTitle={false} searchPlaceholder="Search for employees, courses, trainers, or anything...">
      {children}
    </AppShell>
  );
  if (status !== "ready") return shell(<PlatformDataState status={status} onRetry={() => { void r1(); void r2(); void r3(); void r4(); }} />);

  const selectedIds = [...selected].filter((id) => requests.some((r) => r.id === id));
  const deptMax = Math.max(1, ...m.byDept.map((d) => Math.max(d.spent, d.budget)));
  const catTotal = sum(m.byCat, (c) => c.spent);
  const shownDepts = [...m.byDept].sort((a, b) => b.spent - a.spent);

  return shell(
    <>
      <QuoteHero
        breadcrumb="Organization Admin / HR-L&D — Screen 21"
        title="Budget & Training Spend"
        description="Track learning budgets, training expenses, vendor payments, and cost efficiency across the organization."
        stats={[
          { icon: <Building2 className="h-4 w-4" />, label: "Acme Corp" },
          { icon: <Users className="h-4 w-4" />, label: "860 employees", href: "/employees" },
          { icon: <LayoutGrid className="h-4 w-4" />, label: "12 departments", href: "/departments" },
          { icon: <CalendarDays className="h-4 w-4" />, label: "A more skilled tomorrow, together." },
        ]}
        tagline={"Invest in\nPeople Today\nBuild a Stronger\nTomorrow"}
        backdrop="alpine"
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi icon={<Coins />} tone="bg-[#fff6e0]" label="Total Budget" value={money(m.budget)} trend={pct(m.budget, m.lyBudget)} period="last year" onClick={() => setModal({ kind: "allocations" })} />
        <Kpi icon={<PieChart className="h-7 w-7 fill-[#2563eb] text-white" strokeWidth={1.6} />} tone="bg-[#e9f1ff]" label="Budget Utilized" value={money(m.spent)} trend={pct(m.spent, m.lySpent)} period="last year" onClick={() => setModal({ kind: "expenses", title: "Spend in this view" })} />
        <Kpi icon={<Wallet className="h-7 w-7 fill-[#16a34a] text-white" strokeWidth={1.6} />} tone="bg-[#e2f6ee]" label="Remaining Budget" value={money(remaining)} trend={pct(remaining, lyRemaining)} period="last year" onClick={() => setModal({ kind: "allocations" })} />
        <Kpi icon={<FileText className="h-7 w-7 fill-[#ef4444] text-white" strokeWidth={1.6} />} tone="bg-[#fff1f1]" label="Pending Requests" value={money(m.pending)} trend={pct(m.pending, m.pendingThen)} period="last month" badUp onClick={() => { setRStatus("Pending"); setRDept(dept === ALL_DEPTS ? ALL_DEPTS : dept); setRCat(cat === ALL_BUDGET_CATS ? ALL_CATS : cat); document.getElementById("budget-requests")?.scrollIntoView({ behavior: "smooth" }); }} />
        <Kpi icon={<Users className="h-7 w-7 fill-[#2563eb] text-[#2563eb]" />} tone="bg-[#e9f1ff]" label="Avg. Cost per Learner" value={money(m.avg)} trend={pct(m.avg, m.lyAvg)} period="last year" badUp onClick={() => setModal({ kind: "learners" })} />
        <Kpi icon={<Database className="h-7 w-7 fill-[#2563eb] text-white" strokeWidth={1.8} />} tone="bg-[#e9f1ff]" label="External Vendor Spend" value={money(m.ext)} trend={pct(m.ext, m.lyExt)} period="last year" onClick={() => setModal({ kind: "expenses", title: "External vendor spend", external: true })} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_390px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* OVERVIEW */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <h2 className="text-[17px] font-bold text-[#0f2a6b]">Budget Overview</h2>
            <p className="text-[12px] text-[#3b5998]">View budget allocation, spending and remaining balance across the organization.</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <div className="relative w-[170px]">
                <CalendarDays className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" />
                <select value={range} onChange={(e) => setRange(e.target.value)} aria-label="Budget period" className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-7 pr-6 text-[11.5px] font-medium text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none">{RANGE_NAMES.map((r) => <option key={r}>{r}</option>)}</select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              </div>
              <Select value={dept} onChange={setDept} options={[ALL_DEPTS, ...BUDGET_DEPARTMENTS]} label="Overview department" className="w-[140px] [&_select]:text-[11.5px]" />
              <Select value={cat} onChange={setCat} options={[ALL_BUDGET_CATS, ...BUDGET_CATEGORIES]} label="Overview category" className="w-[156px] [&_select]:text-[11.5px]" />
              <Select value={expStatus} onChange={setExpStatus} options={[ALL_STATUSES, ...EXPENSE_STATUSES]} label="Expense status" className="w-[130px] [&_select]:text-[11.5px]" />
              {overviewFiltered && <button type="button" onClick={resetOverview} className="h-9 rounded-lg bg-[#eef4ff] px-3 text-[12px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Reset</button>}
              <button type="button" onClick={() => exportCsv(expenseRows(recent), "budget-spend")} className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1a5cff] px-4 text-[12.5px] font-semibold text-white hover:bg-[#1450e6]"><Download className="h-4 w-4" />Export</button>
            </div>
            <div className="mt-4 flex items-center gap-4">
              <div className="w-[96px] flex-none leading-tight"><p className="text-[16px] font-bold text-[#0f1b3d]">{money(m.spent)}</p><p className="text-[11px] text-[#3b5998]">Spent ({usedPct}%)</p></div>
              <button type="button" onClick={() => setModal({ kind: "allocations" })} aria-label="Budget used" className="h-4 min-w-0 flex-1 overflow-hidden rounded-full bg-[#e8edf5]">
                <span className={cn("block h-full rounded-full", usedPct > 100 ? "bg-rose-500" : "bg-gradient-to-r from-[#3b82f6] to-[#2563eb]")} style={{ width: `${Math.min(100, usedPct)}%` }} />
              </button>
              <div className="w-[110px] flex-none text-right leading-tight"><p className={cn("text-[16px] font-bold", remaining < 0 ? "text-rose-600" : "text-[#0f1b3d]")}>{money(remaining)}</p><p className="text-[11px] text-[#3b5998]">{remaining < 0 ? "Over budget" : `Remaining (${Math.max(0, 100 - usedPct)}%)`}</p></div>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <Card title="Training Spend by Department" action="View Details" onAction={() => setModal({ kind: "departments" })}>
              <ul className="space-y-[7px]">
                {shownDepts.map((d) => (
                  <li key={d.key}>
                    <button type="button" onClick={() => setDept((x) => (x === d.key ? ALL_DEPTS : d.key))} title={`${money(d.spent)} of ${money(d.budget)} budget`} className={cn("grid w-full grid-cols-[104px_minmax(0,1fr)_58px] items-center gap-2 text-left text-[11px] transition-opacity", dept !== ALL_DEPTS && dept !== d.key && "opacity-35")}>
                      <span className="truncate text-[#1e3a6e]">{d.key}</span>
                      <span className="relative h-3 overflow-hidden rounded-full bg-[#eef1f6]">
                        <span className="absolute inset-y-0 left-0 rounded-full bg-[#dfe6f1]" style={{ width: `${(d.budget / deptMax) * 100}%` }} />
                        <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${(d.spent / deptMax) * 100}%`, background: DEPT_COLOR[d.key] }} />
                      </span>
                      <span className="text-right font-bold text-[#0f2a6b]">{money(d.spent)}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[10px] text-slate-400">Bar = spend · grey track = period budget</p>
            </Card>
            <Card title="Monthly Spend Trend" action="View Details" onAction={() => setModal({ kind: "monthly" })}>
              <MonthlyChart rows={m.monthly} hover={hoverMonth} setHover={setHoverMonth} />
            </Card>
          </div>

          {/* DIRECTORY */}
          <section id="budget-requests" className="min-w-0 scroll-mt-4 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="flex flex-col gap-3 p-4 pb-3">
              <div>
                <h2 className="text-[17px] font-bold text-[#0f2a6b]">Budget Request Directory</h2>
                <p className="text-[12px] text-[#3b5998]">View, filter, and manage all training budget requests.</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Select value={rDept} onChange={setRDept} options={[ALL_DEPTS, ...BUDGET_DEPARTMENTS]} label="Request department" className="w-[132px] [&_select]:text-[11.5px]" />
                <Select value={rCat} onChange={setRCat} options={[ALL_CATS, ...BUDGET_CATEGORIES]} label="Request category" className="w-[124px] [&_select]:text-[11.5px]" />
                <Select value={rStatus} onChange={setRStatus} options={[ALL_STATUSES, ...REQUEST_STATUSES]} label="Request status" className="w-[118px] [&_select]:text-[11.5px]" />
                <div className="relative w-[156px]">
                  <CalendarDays className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" />
                  <select value={rRange} onChange={(e) => setRRange(e.target.value)} aria-label="Request date range" className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-7 pr-6 text-[11.5px] font-medium text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none">{Object.keys(REQ_RANGES).map((r) => <option key={r}>{r}</option>)}</select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                </div>
                <div className="relative min-w-[130px] flex-1">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" strokeWidth={2.4} />
                  <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search requests..." className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-2 text-[12px] placeholder:text-slate-500 focus:border-[#1a5cff] focus:outline-none" />
                </div>
                {dirFiltered && <button type="button" onClick={resetDir} className="h-9 rounded-lg bg-[#eef4ff] px-3 text-[12px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Reset</button>}
              </div>
              {selectedIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[#f5f8ff] px-3 py-2 text-[12px]">
                  <span className="font-semibold text-[#0f1b3d]">{selectedIds.length} selected</span>
                  <Small onClick={() => approve(selectedIds)} icon={<CheckCircle2 className="h-3.5 w-3.5" />}>Approve</Small>
                  <Small onClick={() => setModal({ kind: "reject", ids: selectedIds })} icon={<XCircle className="h-3.5 w-3.5" />}>Reject</Small>
                  <Small onClick={() => startReview(selectedIds)} icon={<Eye className="h-3.5 w-3.5" />}>Start review</Small>
                  <Small onClick={() => exportCsv(requestRows(requests.filter((r) => selected.has(r.id))), "selected-budget-requests")} icon={<Download className="h-3.5 w-3.5" />}>Export</Small>
                  <button type="button" onClick={() => setSelected(new Set())} className="ml-auto text-slate-500 hover:text-slate-700">Clear</button>
                </div>
              )}
            </div>
            <div className="mx-4 overflow-x-auto rounded-lg border border-[#e3eaf5]">
              <table className="w-full min-w-[700px] text-[11px]">
                <thead>
                  <tr className="whitespace-nowrap bg-[#eef4ff] text-left text-[11px] font-semibold text-[#0f2a6b]">
                    <th className="w-7 py-2.5 pl-3"><input type="checkbox" aria-label="Select page" className="h-3.5 w-3.5 accent-[#1a5cff]" checked={pageRows.length > 0 && pageRows.every((r) => selected.has(r.id))} onChange={() => { const all = pageRows.every((r) => selected.has(r.id)); setSelected((prev) => { const n = new Set(prev); pageRows.forEach((r) => (all ? n.delete(r.id) : n.add(r.id))); return n; }); }} /></th>
                    <th className="px-2 py-2.5">Request Title</th>
                    <th className="px-1 py-2.5">Department</th>
                    <th className="px-1 py-2.5">Requested By</th>
                    <th className="px-1 py-2.5">Category</th>
                    <th className="px-1 py-2.5">Amount</th>
                    <th className="px-1 py-2.5">Submitted Date</th>
                    <th className="px-1 py-2.5">Status</th>
                    <th className="px-1 py-2.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8eef7] text-[#1e3a6e]">
                  {pageRows.map((r) => {
                    const open = r.status === "Pending" || r.status === "Under Review";
                    return (
                      <tr key={r.id} className={cn("hover:bg-[#f8fbff]", selected.has(r.id) && "bg-[#f5f8ff]")}>
                        <td className="py-2 pl-3"><input type="checkbox" aria-label={`Select ${r.title}`} className="h-3.5 w-3.5 accent-[#1a5cff]" checked={selected.has(r.id)} onChange={() => setSelected((prev) => { const n = new Set(prev); if (n.has(r.id)) n.delete(r.id); else n.add(r.id); return n; })} /></td>
                        <td className="max-w-[170px] px-2 py-2"><button type="button" onClick={() => setModal({ kind: "request", id: r.id })} className="text-left leading-snug text-[#1d4ed8] hover:underline">{r.title}</button></td>
                        <td className="px-1 py-2 leading-tight"><button type="button" onClick={() => setRDept(r.department)} className="text-left hover:text-[#1a5cff]">{r.department}</button></td>
                        <td className="px-1 py-2"><span className="flex items-center gap-1.5 whitespace-nowrap"><PersonAvatar name={r.requester} url={BUDGET_PEOPLE[r.requester]} size={22} />{r.requester}</span></td>
                        <td className="px-1 py-2"><button type="button" onClick={() => setRCat(r.category)} className="text-left leading-tight hover:text-[#1a5cff]">{r.category}</button></td>
                        <td className="whitespace-nowrap px-1 py-2 font-medium text-[#0f2a6b]">{money(r.amount)}</td>
                        <td className="whitespace-nowrap px-1 py-2">{fmtDate(r.submittedAt)}</td>
                        <td className="px-1 py-2"><button type="button" onClick={() => setRStatus((s) => (s === r.status ? ALL_STATUSES : r.status))} className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[10.5px] font-medium", STATUS_PILL[r.status])}>{STATUS_DOT[r.status]}{r.status}</button></td>
                        <td className="px-1 py-2 text-center">
                          <div className="relative inline-block" data-menu={r.id}>
                            <button type="button" aria-label={`Actions for ${r.title}`} onClick={() => setMenu((x) => (x === r.id ? null : r.id))} className="rounded-md p-1 text-[#1a5cff] hover:bg-[#eef4ff]"><MoreHorizontal className="h-5 w-5" strokeWidth={2.6} /></button>
                            {menu === r.id && (
                              <div role="menu" className="absolute right-0 top-7 z-30 w-44 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-left shadow-lg">
                                <MenuItem icon={<Eye className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "request", id: r.id }); }}>View details</MenuItem>
                                {open && <MenuItem icon={<CheckCircle2 className="h-4 w-4" />} onClick={() => { setMenu(null); approve([r.id]); }}>Approve</MenuItem>}
                                {open && <MenuItem icon={<XCircle className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "reject", ids: [r.id] }); }}>Reject</MenuItem>}
                                {r.status === "Pending" && <MenuItem icon={<Play className="h-4 w-4" />} onClick={() => { setMenu(null); startReview([r.id]); }}>Start review</MenuItem>}
                                {r.status === "Pending" && <><div className="my-1 border-t border-slate-100" /><MenuItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { setMenu(null); withdraw(r); }}>Withdraw request</MenuItem></>}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {!pageRows.length && <tr><td colSpan={9} className="px-4 py-10 text-center text-[12.5px] text-slate-500">No requests match these filters. <button type="button" onClick={resetDir} className="font-semibold text-[#1a5cff] hover:underline">Reset filters</button></td></tr>}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[11.5px] text-[#3b5998]">
              <span>Showing {dirRows.length ? (safePage - 1) * perPage + 1 : 0} - {Math.min(safePage * perPage, dirRows.length)} of {dirRows.length} request{dirRows.length === 1 ? "" : "s"}</span>
              <Pages page={safePage} total={totalPages} onChange={setPage} />
              <Select value={`${perPage} per page`} onChange={(v) => setPerPage(Number(v.split(" ")[0]))} options={["6 per page", "10 per page", "25 per page"]} label="Rows per page" className="w-[110px] [&_select]:text-[11.5px]" />
            </div>
          </section>

          {/* INSIGHTS */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <h2 className="mb-3 text-[17px] font-bold text-[#0f2a6b]">Top Cost-Saving Insights</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Insight icon={<BarChart3 className="h-8 w-8 text-[#16a34a]" strokeWidth={3} />} value={`${Math.abs(pct(m.avg, m.lyAvg))}%`} text={`${m.avg <= m.lyAvg ? "Lower" : "Higher"} cost per learner vs. last year`} onClick={() => setModal({ kind: "insight", which: 0 })} />
              <Insight icon={<Users className="h-8 w-8 fill-[#16a34a] text-[#16a34a]" />} value={money(m.groupSavings)} text="Saved through group enrollments" onClick={() => setModal({ kind: "insight", which: 1 })} />
              <Insight icon={<FileText className="h-8 w-8 fill-[#16a34a] text-white" strokeWidth={1.6} />} value={`${m.trainerSavings}%`} text="Savings from internal trainers vs. external" onClick={() => setModal({ kind: "insight", which: 2 })} />
              <Insight icon={<Settings className="h-8 w-8 fill-[#16a34a] text-white" strokeWidth={1.8} />} value={money(m.annualSavings)} text="Projected savings with annual contracts" onClick={() => setModal({ kind: "insight", which: 3 })} />
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN */}
        <div className="flex min-w-0 flex-col gap-4">
          <Card title="Budget Distribution" action="View Details" onAction={() => setModal({ kind: "distribution" })}>
            <div className="flex items-center gap-3">
              <CategoryDonut rows={m.byCat} total={catTotal} active={cat === ALL_BUDGET_CATS ? null : cat} center={m.spent} onSelect={(c) => setCat((x) => (x === c ? ALL_BUDGET_CATS : c))} />
              <ul className="min-w-0 flex-1 space-y-1">
                {m.byCat.map((c) => (
                  <li key={c.key}>
                    <button type="button" onClick={() => setCat((x) => (x === c.key ? ALL_BUDGET_CATS : c.key))} className={cn("flex w-full items-center justify-between gap-1 rounded px-1 py-[3px] text-[11.5px] hover:bg-slate-50", cat === c.key && "bg-[#eef4ff]", cat !== ALL_BUDGET_CATS && cat !== c.key && "opacity-45")}>
                      <span className="flex min-w-0 items-center gap-2 truncate text-[#1e3a6e]"><span className="h-3 w-3 flex-none rounded-full" style={{ background: CAT_COLOR[c.key] }} />{c.key}</span>
                      <span className="whitespace-nowrap font-bold text-[#1d40d8]">{catTotal ? Math.round((c.spent / catTotal) * 100) : 0}% ({money(c.spent)})</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          <Card title="Recent Expense Activity" action="View All" onAction={() => setModal({ kind: "expenses", title: "Expense activity" })}>
            {recent.length ? (
              <ul className="divide-y divide-slate-100">
                {recent.slice(0, 6).map((e) => (
                  <li key={e.id}>
                    <button type="button" onClick={() => setModal({ kind: "expense", id: e.id })} className="flex w-full items-center gap-2.5 py-1.5 text-left hover:bg-slate-50">
                      <VendorMark logo={e.logo} person={e.person} />
                      <span className="min-w-0 flex-1 leading-snug"><span className="block truncate text-[11.5px] text-[#1d3a8a]">{e.title}</span><span className="block truncate text-[10.5px] text-[#3b5998]">{e.category}</span></span>
                      <span className="flex-none text-right leading-snug"><span className="block text-[11.5px] font-bold text-[#0f2a6b]">{money(e.amount)}</span><span className="block text-[10px] text-[#3b5998]">{ago(e.date)}</span></span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : <Empty>No expenses in this view.</Empty>}
          </Card>

          <Card title="Upcoming Payments / Renewals" action="View All" onAction={() => setModal({ kind: "payments" })}>
            {upcoming.length ? (
              <ul className="divide-y divide-slate-100">
                {upcoming.slice(0, 4).map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => setModal({ kind: "payment", id: p.id })} className="grid w-full grid-cols-[28px_minmax(0,1fr)_64px_74px] items-center gap-2 py-1.5 text-left hover:bg-slate-50">
                      <VendorMark logo={p.logo} person={null} />
                      <span className="min-w-0 leading-snug"><span className="block truncate text-[11.5px] text-[#1d3a8a]">{p.title}</span><span className="block text-[10.5px] text-[#3b5998]">{fmtDate(p.dueDate)}</span></span>
                      <span className="text-right text-[11.5px] font-bold text-[#0f2a6b]">{money(p.amount)}</span>
                      <span className={cn("justify-self-end rounded px-1.5 py-0.5 text-[10px] font-medium", p.dueDate - BUDGET_NOW < 14 * DAY_MS ? "bg-[#fff6e3] text-[#b45309]" : "bg-[#eef4ff] text-[#1a5cff]")}>{dueIn(p.dueDate)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : <Empty>No scheduled payments for this selection.</Empty>}
          </Card>

          <Card title="Quick Actions" action="View All" onAction={() => setModal({ kind: "actions" })}>
            <div className="grid grid-cols-4 gap-2">
              <QuickTile icon={<Plus className="h-4 w-4 rounded-full bg-[#16a34a] p-0.5 text-white" strokeWidth={3} />} title="Create Budget" sub="Set up new budget" onClick={() => setModal({ kind: "createBudget" })} />
              <QuickTile icon={<BadgeCheck className="h-5 w-5 fill-[#2563eb] text-white" />} title="Approve Request" sub="Review and approve" onClick={() => setModal({ kind: "queue" })} badge={requests.filter((r) => r.status === "Pending" || r.status === "Under Review").length} />
              <QuickTile icon={<SquarePen className="h-5 w-5 text-[#9333ea]" strokeWidth={2.4} />} title="Add Expense" sub="Record training expense" onClick={() => setModal({ kind: "addExpense" })} />
              <QuickTile icon={<Download className="h-5 w-5 text-[#2563eb]" strokeWidth={2.6} />} title="Download Report" sub="Export spend report" onClick={() => setModal({ kind: "report" })} />
            </div>
          </Card>
        </div>
      </div>

      {/* ---------------- modals ---------------- */}
      <Modals
        modal={modal} setModal={setModal} m={m} win={win} range={range} allocs={allocs} expenses={expenses} requests={requests} payments={payments} recent={recent}
        dept={dept} cat={cat} setDept={setDept} setCat={setCat} matchExp={matchExp} inWin={inWin}
        approve={approve} reject={reject} startReview={startReview} payNow={payNow} exportCsv={exportCsv} expenseRows={expenseRows} requestRows={requestRows} setToast={setToast}
        setAllocs={setAllocs} setExpenses={setExpenses} setPayments={setPayments} newExpense={newExpense} stamp={stamp}
      />

      {toast && (
        <div role="status" className="fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-2.5 rounded-xl bg-[#0f1b3d] px-4 py-3 text-xs font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 flex-none text-emerald-400" /><span>{toast}</span>
        </div>
      )}
    </>,
  );
}

/* ------------------------------------------------------------------ */

type Metrics = {
  cur: Expense[]; budget: number; lyBudget: number; spent: number; lySpent: number; learners: number; avg: number; lyAvg: number; ext: number; lyExt: number;
  pending: number; pendingThen: number; byDept: { key: string; spent: number; budget: number }[]; byCat: { key: BudgetCategory; spent: number }[];
  monthly: { label: string; budgeted: number; actual: number | null; inRange: boolean }[]; intRate: number; extRate: number; trainerSavings: number;
  groupSavings: number; annual: VendorPayment[]; annualSavings: number; groupCount: number;
};
type Setter<T> = (fn: (list: T[]) => T[]) => void;

function Modals(p: {
  modal: Modal; setModal: (m: Modal) => void; m: Metrics; win: Window; range: string; allocs: BudgetAllocation[]; expenses: Expense[]; requests: BudgetRequest[]; payments: VendorPayment[]; recent: Expense[];
  dept: string; cat: string; setDept: (v: string) => void; setCat: (v: string) => void; matchExp: (e: Expense, ignore?: "dept" | "cat") => boolean; inWin: (e: Expense) => boolean;
  approve: (ids: string[]) => void; reject: (ids: string[], reason: string) => void; startReview: (ids: string[]) => void; payNow: (pm: VendorPayment) => void;
  exportCsv: (rows: string[][], name: string) => void; expenseRows: (l: Expense[]) => string[][]; requestRows: (l: BudgetRequest[]) => string[][]; setToast: (t: string) => void;
  setAllocs: Setter<BudgetAllocation>; setExpenses: Setter<Expense>; setPayments: Setter<VendorPayment>; newExpense: (x: Pick<Expense, "title" | "vendor" | "department" | "category" | "amount" | "date" | "status" | "external"> & Partial<Expense>) => Expense; stamp: () => number;
}) {
  const { modal, setModal, m } = p;
  const close = () => setModal(null);
  if (!modal) return null;
  const frac = planFraction(p.win.a, p.win.b, BUDGET_YEAR);

  switch (modal.kind) {
    case "expense": {
      const e = p.expenses.find((x) => x.id === modal.id);
      if (!e) return null;
      return (
        <ModalShell title={e.title} subtitle={`${e.vendor} · ${e.department}`} onClose={close}>
          <dl className="grid grid-cols-2 gap-3 text-xs">
            <Detail label="Amount" value={money(e.amount)} />
            <Detail label="Date" value={fmtDate(e.date)} />
            <Detail label="Category" value={e.category} />
            <Detail label="Status" value={e.status} />
            <Detail label="Vendor type" value={e.external ? "External vendor" : "Internal"} />
            <Detail label="Learners reached" value={String(e.learners)} />
            {e.group && <Detail label="Group discount" value={`${money(e.listAmount - e.amount)} off ${money(e.listAmount)}`} />}
            {e.hours && <Detail label="Trainer hours" value={`${e.hours} h · ${money(e.amount / e.hours)}/h`} />}
          </dl>
          <Footer>
            <button type="button" onClick={() => { p.setExpenses((l) => l.filter((x) => x.id !== e.id)); p.setToast(`${e.title} removed from spend.`); close(); }} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" />Delete</button>
            {e.status === "Invoiced" && <PrimaryButton onClick={() => { p.setExpenses((l) => l.map((x) => (x.id === e.id ? { ...x, status: "Paid" } : x))); p.setToast(`${e.title} marked paid.`); close(); }}><CheckCircle2 className="h-3.5 w-3.5" />Mark paid</PrimaryButton>}
          </Footer>
        </ModalShell>
      );
    }
    case "expenses":
      return <ExpenseList title={modal.title} rows={p.recent.filter((e) => !modal.external || e.external)} onOpen={(id) => setModal({ kind: "expense", id })} onExport={(l) => p.exportCsv(p.expenseRows(l), "expenses")} onClose={close} />;
    case "request": {
      const r = p.requests.find((x) => x.id === modal.id);
      if (!r) return null;
      const open = r.status === "Pending" || r.status === "Under Review";
      return (
        <ModalShell title={r.title} subtitle={`${r.category} · ${r.department}`} onClose={close}>
          <dl className="grid grid-cols-2 gap-3 text-xs">
            <Detail label="Amount" value={money(r.amount)} />
            <Detail label="Status" value={r.status} />
            <Detail label="Requested by" value={r.requester} />
            <Detail label="Submitted" value={fmtDate(r.submittedAt)} />
            {r.decidedAt && <Detail label={r.status} value={`${fmtDate(r.decidedAt)} by ${r.decidedBy}`} />}
            {r.reason && <Detail label="Reason" value={r.reason} />}
          </dl>
          {open && (
            <Footer>
              {r.status === "Pending" && <button type="button" onClick={() => p.startReview([r.id])} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Play className="h-3.5 w-3.5" />Start review</button>}
              <button type="button" onClick={() => setModal({ kind: "reject", ids: [r.id] })} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"><XCircle className="h-3.5 w-3.5" />Reject</button>
              <PrimaryButton onClick={() => { p.approve([r.id]); close(); }}><CheckCircle2 className="h-3.5 w-3.5" />Approve</PrimaryButton>
            </Footer>
          )}
        </ModalShell>
      );
    }
    case "reject":
      return <RejectModal count={modal.ids.length} onClose={close} onReject={(reason) => { p.reject(modal.ids, reason); close(); }} />;
    case "queue": {
      const open = p.requests.filter((r) => r.status === "Pending" || r.status === "Under Review").sort((a, b) => a.submittedAt - b.submittedAt);
      return (
        <ModalShell title="Approve requests" subtitle={`${open.length} open · ${money(amt(open))}`} onClose={close}>
          <ul className="max-h-[58vh] divide-y divide-slate-100 overflow-y-auto">
            {open.map((r) => (
              <li key={r.id} className="flex items-center gap-2 py-2">
                <button type="button" onClick={() => setModal({ kind: "request", id: r.id })} className="min-w-0 flex-1 text-left leading-snug"><span className="block truncate text-[12.5px] font-semibold text-[#0f2a6b]">{r.title}</span><span className="block text-[11px] text-slate-500">{r.department} · {r.status} · {fmtDate(r.submittedAt)}</span></button>
                <span className="w-[70px] text-right text-[12px] font-bold text-[#0f2a6b]">{money(r.amount)}</span>
                <button type="button" onClick={() => setModal({ kind: "reject", ids: [r.id] })} aria-label={`Reject ${r.title}`} className="rounded-md p-1 text-rose-500 hover:bg-rose-50"><XCircle className="h-4 w-4" /></button>
                <button type="button" onClick={() => p.approve([r.id])} className="rounded-md bg-[#22b573] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#1a9d62]">Approve</button>
              </li>
            ))}
            {!open.length && <Empty>No requests waiting for approval.</Empty>}
          </ul>
          {open.length > 1 && <Footer><PrimaryButton onClick={() => { p.approve(open.map((r) => r.id)); close(); }}>Approve all ({money(amt(open))})</PrimaryButton></Footer>}
        </ModalShell>
      );
    }
    case "payment": {
      const pm = p.payments.find((x) => x.id === modal.id);
      if (!pm) return null;
      return <PaymentModal pm={pm} onClose={close} onPay={() => { p.payNow(pm); close(); }} onReschedule={(d) => { p.setPayments((l) => l.map((x) => (x.id === pm.id ? { ...x, dueDate: d } : x))); p.setToast(`${pm.title} moved to ${fmtDate(d)}.`); close(); }} onCancel={() => { p.setPayments((l) => l.filter((x) => x.id !== pm.id)); p.setToast(`${pm.title} cancelled.`); close(); }} />;
    }
    case "payments": {
      const list = [...p.payments].filter((x) => (p.dept === ALL_DEPTS || x.department === p.dept) && (p.cat === ALL_BUDGET_CATS || x.category === p.cat)).sort((a, b) => a.dueDate - b.dueDate);
      return (
        <ModalShell title="Payments & renewals" subtitle={`${list.filter((x) => x.status === "Scheduled").length} scheduled · ${money(amt(list.filter((x) => x.status === "Scheduled")))}`} onClose={close}>
          <ul className="max-h-[58vh] divide-y divide-slate-100 overflow-y-auto">
            {list.map((x) => (
              <li key={x.id}>
                <button type="button" onClick={() => setModal({ kind: "payment", id: x.id })} className="flex w-full items-center gap-2.5 py-2 text-left hover:bg-slate-50">
                  <VendorMark logo={x.logo} person={null} />
                  <span className="min-w-0 flex-1 leading-snug"><span className="block truncate text-[12.5px] font-semibold text-[#0f2a6b]">{x.title}</span><span className="block text-[11px] text-slate-500">{x.department} · {x.kind === "annual" ? "Annual contract" : "One-time"} · due {fmtDate(x.dueDate)}</span></span>
                  <span className="text-[12px] font-bold text-[#0f2a6b]">{money(x.amount)}</span>
                  <span className={cn("w-[84px] rounded px-1.5 py-0.5 text-center text-[10.5px] font-medium", x.status === "Paid" ? "bg-emerald-50 text-emerald-700" : "bg-[#eef4ff] text-[#1a5cff]")}>{x.status === "Paid" ? "Paid" : dueIn(x.dueDate)}</span>
                </button>
              </li>
            ))}
            {!list.length && <Empty>No payments for this selection.</Empty>}
          </ul>
          <Footer><PrimaryButton onClick={() => setModal({ kind: "schedulePayment" })}><Plus className="h-3.5 w-3.5" />Schedule payment</PrimaryButton></Footer>
        </ModalShell>
      );
    }
    case "allocations":
    case "departments": {
      const rows = m.byDept.map((d) => ({ ...d, remaining: d.budget - d.spent })).sort((a, b) => b.budget - a.budget);
      return (
        <ModalShell title={modal.kind === "allocations" ? "Budget by department" : "Training spend by department"} subtitle={`${p.range}${p.cat !== ALL_BUDGET_CATS ? ` · ${p.cat}` : ""}`} onClose={close}>
          <table className="w-full text-[12px]">
            <thead><tr className="text-left text-slate-500"><th className="py-1">Department</th><th className="py-1 text-right">Budget</th><th className="py-1 text-right">Spent</th><th className="py-1 text-right">Remaining</th><th className="py-1 text-right">Used</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((d) => (
                <tr key={d.key} onClick={() => { p.setDept(d.key); close(); }} className={cn("cursor-pointer hover:bg-slate-50", p.dept === d.key && "bg-[#eef4ff]")}>
                  <td className="py-1.5 font-medium text-[#0f1b3d]">{d.key}</td><td className="py-1.5 text-right">{money(d.budget)}</td><td className="py-1.5 text-right">{money(d.spent)}</td>
                  <td className={cn("py-1.5 text-right", d.remaining < 0 && "text-rose-600")}>{money(d.remaining)}</td><td className="py-1.5 text-right">{d.budget ? Math.round((d.spent / d.budget) * 100) : 0}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[11px] text-slate-500">Period budget = annual allocation × the share planned for {p.range.toLowerCase()} ({Math.round(frac * 100)}%). Click a department to filter.</p>
          <Footer><PrimaryButton onClick={() => setModal({ kind: "createBudget" })}><Plus className="h-3.5 w-3.5" />Adjust budget</PrimaryButton></Footer>
        </ModalShell>
      );
    }
    case "learners": {
      const rows = BUDGET_CATEGORIES.map((c) => { const l = m.cur.filter((e) => e.category === c); const n = sum(l, (e) => e.learners); return { c, spent: amt(l), n }; }).filter((r) => r.spent);
      return (
        <ModalShell title="Cost per learner" subtitle={`${m.learners} learners reached · ${money(m.avg)} each (last year ${money(m.lyAvg)})`} onClose={close}>
          <table className="w-full text-[12px]">
            <thead><tr className="text-left text-slate-500"><th className="py-1">Category</th><th className="py-1 text-right">Spend</th><th className="py-1 text-right">Learners</th><th className="py-1 text-right">Per learner</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{rows.map((r) => <tr key={r.c}><td className="py-1.5 font-medium text-[#0f1b3d]">{r.c}</td><td className="py-1.5 text-right">{money(r.spent)}</td><td className="py-1.5 text-right">{r.n}</td><td className="py-1.5 text-right">{money(r.n ? r.spent / r.n : 0)}</td></tr>)}</tbody>
          </table>
        </ModalShell>
      );
    }
    case "monthly":
      return (
        <ModalShell title="Monthly spend" subtitle="Planned budget vs. actual spend, FY2025" onClose={close}>
          <table className="w-full text-[12px]">
            <thead><tr className="text-left text-slate-500"><th className="py-1">Month</th><th className="py-1 text-right">Budgeted</th><th className="py-1 text-right">Actual</th><th className="py-1 text-right">Variance</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {m.monthly.map((r) => <tr key={r.label} className={cn(!r.inRange && "text-slate-400")}><td className="py-1.5 font-medium">{r.label} 2025</td><td className="py-1.5 text-right">{money(r.budgeted)}</td><td className="py-1.5 text-right">{r.actual === null ? "—" : money(r.actual)}</td><td className={cn("py-1.5 text-right", r.actual !== null && r.actual > r.budgeted ? "text-rose-600" : "text-emerald-600")}>{r.actual === null ? "—" : money(r.budgeted - r.actual)}</td></tr>)}
            </tbody>
          </table>
        </ModalShell>
      );
    case "distribution": {
      const total = sum(m.byCat, (c) => c.spent);
      const budgetFor = (c: BudgetCategory) => sum(p.allocs.filter((a) => a.year === BUDGET_YEAR && a.category === c && (p.dept === ALL_DEPTS || a.department === p.dept)), (a) => a.amount) * frac;
      return (
        <ModalShell title="Budget distribution" subtitle="Spend by category against its period budget" onClose={close}>
          <ul className="space-y-2.5">
            {m.byCat.map((c) => { const b = budgetFor(c.key); return (
              <li key={c.key}>
                <button type="button" onClick={() => { p.setCat(c.key); close(); }} className="w-full text-left">
                  <div className="mb-1 flex justify-between text-[12.5px]"><span className="font-medium text-[#0f1b3d]">{c.key} <span className="text-slate-400">· {total ? Math.round((c.spent / total) * 100) : 0}% of spend</span></span><span className="text-slate-500">{money(c.spent)} / {money(b)}</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${b ? Math.min(100, (c.spent / b) * 100) : 0}%`, background: CAT_COLOR[c.key] }} /></div>
                </button>
              </li>
            ); })}
          </ul>
        </ModalShell>
      );
    }
    case "insight": {
      const body = [
        <p key={0}>Average cost per learner is <b>{money(m.avg)}</b> ({m.learners} learners) against <b>{money(m.lyAvg)}</b> for the same period last year.</p>,
        <p key={1}><b>{m.groupCount}</b> purchases were bought as group enrollments, saving <b>{money(m.groupSavings)}</b> off list price.</p>,
        <p key={2}>Internal trainers cost <b>{money(m.intRate)}/hour</b> against <b>{money(m.extRate)}/hour</b> for external trainers — a {m.trainerSavings}% saving per training hour.</p>,
        <div key={3}><p className="mb-2">Annual contracts compared with paying month-to-month:</p><ul className="divide-y divide-slate-100">{m.annual.map((a) => <li key={a.id} className="flex justify-between py-1.5"><span>{a.title}</span><span className="text-emerald-700">{money(a.monthlyList * 12 - a.amount)}</span></li>)}</ul></div>,
      ][modal.which];
      const titles = ["Cost per learner", "Group enrollments", "Internal vs. external trainers", "Annual contracts"];
      return <ModalShell title={titles[modal.which]} subtitle={p.range} onClose={close}><div className="text-[12.5px] leading-relaxed text-slate-600">{body}</div></ModalShell>;
    }
    case "createBudget":
      return <CreateBudgetModal allocs={p.allocs} onClose={close} onSave={(d, c, amount) => { const cur = p.allocs.find((a) => a.year === BUDGET_YEAR && a.department === d && a.category === c); p.setAllocs((l) => (cur ? l.map((a) => (a.id === cur.id ? { ...a, amount } : a)) : [...l, { id: uid("ba"), year: BUDGET_YEAR, department: d, category: c, amount }])); p.setToast(`${d} · ${c} budget set to ${money(amount)}.`); close(); }} />;
    case "addExpense":
      return <ExpenseForm onClose={close} onSave={(x) => { p.setExpenses((l) => [p.newExpense(x), ...l]); p.setToast(`${x.title} (${money(x.amount)}) recorded.`); close(); }} />;
    case "schedulePayment":
      return <ScheduleForm onClose={close} onSave={(x) => { p.setPayments((l) => [...l, x]); p.setToast(`${x.title} scheduled for ${fmtDate(x.dueDate)}.`); close(); }} />;
    case "report":
      return (
        <ModalShell title="Download spend report" subtitle={`${p.range} · ${m.cur.length} expenses · ${p.requests.length} requests`} onClose={close}>
          <div className="grid grid-cols-1 gap-2">
            <button type="button" onClick={() => p.exportCsv(p.expenseRows(p.recent), "spend-report")} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-left text-[12.5px] hover:bg-slate-50"><Download className="h-4 w-4 text-[#1a5cff]" />Expenses in this view (CSV)</button>
            <button type="button" onClick={() => p.exportCsv([["Department", "Budget", "Spent", "Remaining"], ...m.byDept.map((d) => [d.key, String(Math.round(d.budget)), String(d.spent), String(Math.round(d.budget - d.spent))])], "budget-by-department")} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-left text-[12.5px] hover:bg-slate-50"><Download className="h-4 w-4 text-[#1a5cff]" />Budget vs. spend by department (CSV)</button>
            <button type="button" onClick={() => p.exportCsv(p.requestRows(p.requests), "budget-requests")} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-left text-[12.5px] hover:bg-slate-50"><Download className="h-4 w-4 text-[#1a5cff]" />All budget requests (CSV)</button>
            <button type="button" onClick={() => { close(); setTimeout(() => window.print(), 50); }} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-left text-[12.5px] hover:bg-slate-50"><Printer className="h-4 w-4 text-[#1a5cff]" />Print / save as PDF</button>
          </div>
        </ModalShell>
      );
    case "actions":
      return (
        <ModalShell title="Quick actions" onClose={close}>
          <div className="grid grid-cols-2 gap-2">
            {([["Create Budget", "createBudget"], ["Approve Request", "queue"], ["Add Expense", "addExpense"], ["Download Report", "report"], ["Schedule Payment", "schedulePayment"], ["Budget by Department", "allocations"]] as const).map(([label, kind]) => (
              <button key={kind} type="button" onClick={() => setModal({ kind } as Modal)} className="rounded-lg border border-slate-200 px-3 py-3 text-left text-[12.5px] font-semibold text-[#0f2a6b] hover:bg-[#f5f8ff]">{label}</button>
            ))}
          </div>
        </ModalShell>
      );
  }
}

function ExpenseList({ title, rows, onOpen, onExport, onClose }: { title: string; rows: Expense[]; onOpen: (id: string) => void; onExport: (l: Expense[]) => void; onClose: () => void }) {
  const [q, setQ] = useState("");
  const list = rows.filter((e) => `${e.title} ${e.vendor} ${e.department} ${e.category}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <ModalShell title={title} subtitle={`${list.length} expenses · ${money(amt(list))}`} onClose={onClose}>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search expenses..." className="mb-2 h-9 w-full rounded-lg border border-slate-200 px-3 text-[12.5px] focus:border-[#1a5cff] focus:outline-none" />
      <ul className="max-h-[52vh] divide-y divide-slate-100 overflow-y-auto">
        {list.slice(0, 200).map((e) => (
          <li key={e.id}>
            <button type="button" onClick={() => onOpen(e.id)} className="flex w-full items-center gap-2.5 py-1.5 text-left hover:bg-slate-50">
              <VendorMark logo={e.logo} person={e.person} />
              <span className="min-w-0 flex-1 leading-snug"><span className="block truncate text-[12px] text-[#0f2a6b]">{e.title}</span><span className="block truncate text-[10.5px] text-slate-500">{e.department} · {e.category} · {fmtDate(e.date)}{e.status === "Invoiced" ? " · invoiced" : ""}</span></span>
              <span className="text-[12px] font-bold text-[#0f2a6b]">{money(e.amount)}</span>
            </button>
          </li>
        ))}
        {!list.length && <Empty>No expenses.</Empty>}
      </ul>
      {list.length > 200 && <p className="mt-1 text-[11px] text-slate-400">Showing the latest 200 — export for the full list.</p>}
      <Footer><PrimaryButton onClick={() => onExport(list)}><Download className="h-3.5 w-3.5" />Export CSV</PrimaryButton></Footer>
    </ModalShell>
  );
}

function PaymentModal({ pm, onClose, onPay, onReschedule, onCancel }: { pm: VendorPayment; onClose: () => void; onPay: () => void; onReschedule: (d: number) => void; onCancel: () => void }) {
  const [date, setDate] = useState(toInput(pm.dueDate));
  return (
    <ModalShell title={pm.title} subtitle={`${pm.vendor} · ${pm.department}`} onClose={onClose}>
      <dl className="grid grid-cols-2 gap-3 text-xs">
        <Detail label="Amount" value={money(pm.amount)} />
        <Detail label="Due" value={`${fmtDate(pm.dueDate)}${pm.status === "Scheduled" ? ` · ${dueIn(pm.dueDate)}` : ""}`} />
        <Detail label="Category" value={pm.category} />
        <Detail label="Status" value={pm.status === "Paid" && pm.paidAt ? `Paid ${fmtDate(pm.paidAt)}` : "Scheduled"} />
        {pm.kind === "annual" && <Detail label="Annual saving" value={`${money(pm.monthlyList * 12 - pm.amount)} vs. ${money(pm.monthlyList)}/month`} />}
      </dl>
      {pm.status === "Scheduled" && (
        <label className="mt-3 flex items-end gap-2 text-xs font-medium text-slate-600">
          <span className="flex flex-1 flex-col gap-1">Reschedule to<input type="date" value={date} min={toInput(BUDGET_NOW)} onChange={(e) => setDate(e.target.value)} className="h-9 rounded-lg border border-slate-200 px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none" /></span>
          <button type="button" disabled={!date || date === toInput(pm.dueDate)} onClick={() => onReschedule(fromInput(date))} className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40">Save date</button>
        </label>
      )}
      {pm.status === "Scheduled" && (
        <Footer>
          <button type="button" onClick={onCancel} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"><XCircle className="h-3.5 w-3.5" />Cancel renewal</button>
          <PrimaryButton onClick={onPay}><CheckCircle2 className="h-3.5 w-3.5" />Pay now</PrimaryButton>
        </Footer>
      )}
    </ModalShell>
  );
}

function RejectModal({ count, onClose, onReject }: { count: number; onClose: () => void; onReject: (reason: string) => void }) {
  const REASONS = ["Budget limit reached", "Outside policy", "Covered by an existing contract", "Needs a cheaper alternative", "Other"];
  const [reason, setReason] = useState(REASONS[0]);
  const [note, setNote] = useState("");
  return (
    <ModalShell title={count > 1 ? `Reject ${count} requests` : "Reject request"} subtitle="The requester sees this reason" onClose={onClose}>
      <div className="flex flex-col gap-3 text-xs font-medium text-slate-600">
        <Field label="Reason"><NativeSelect value={reason} onChange={setReason} options={REASONS} /></Field>
        <Field label="Note (optional)"><textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="rounded-lg border border-slate-200 px-2.5 py-2 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none" /></Field>
      </div>
      <Footer>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <button type="button" disabled={reason === "Other" && !note.trim()} onClick={() => onReject(note.trim() ? `${reason === "Other" ? "" : `${reason}: `}${note.trim()}` : reason)} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-40"><XCircle className="h-3.5 w-3.5" />Reject</button>
      </Footer>
    </ModalShell>
  );
}

function CreateBudgetModal({ allocs, onClose, onSave }: { allocs: BudgetAllocation[]; onClose: () => void; onSave: (d: string, c: BudgetCategory, amount: number) => void }) {
  const [d, setD] = useState(BUDGET_DEPARTMENTS[0]);
  const [c, setC] = useState<BudgetCategory>(BUDGET_CATEGORIES[0]);
  const current = allocs.find((a) => a.year === BUDGET_YEAR && a.department === d && a.category === c)?.amount ?? 0;
  const [value, setValue] = useState("");
  const n = Number(value);
  const total = sum(allocs.filter((a) => a.year === BUDGET_YEAR), (a) => a.amount);
  return (
    <ModalShell title="Create / adjust budget" subtitle={`FY2025 annual allocation · organization total ${money(total)}`} onClose={onClose}>
      <div className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600">
        <Field label="Department"><NativeSelect value={d} onChange={setD} options={BUDGET_DEPARTMENTS} /></Field>
        <Field label="Category"><NativeSelect value={c} onChange={(v) => setC(v as BudgetCategory)} options={BUDGET_CATEGORIES} /></Field>
        <Field label={`Annual budget (current ${money(current)})`}><input type="number" min={0} step={100} value={value} onChange={(e) => setValue(e.target.value)} placeholder={String(current)} className="h-9 rounded-lg border border-slate-200 px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none" /></Field>
        <div className="flex flex-col justify-end text-[11.5px] text-slate-500">{value !== "" && n >= 0 && <>New organization total: <b className="text-[#0f1b3d]">{money(total - current + n)}</b></>}</div>
      </div>
      <Footer>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <PrimaryButton disabled={value === "" || !(n >= 0) || n === current} onClick={() => onSave(d, c, Math.round(n))}>Save budget</PrimaryButton>
      </Footer>
    </ModalShell>
  );
}

function ExpenseForm({ onClose, onSave }: { onClose: () => void; onSave: (x: Pick<Expense, "title" | "vendor" | "department" | "category" | "amount" | "date" | "status" | "external">) => void }) {
  const [f, setF] = useState({ title: "", vendor: "", department: BUDGET_DEPARTMENTS[0], category: BUDGET_CATEGORIES[0] as BudgetCategory, amount: "", date: toInput(BUDGET_NOW), status: "Paid" as Expense["status"], external: true });
  const n = Number(f.amount);
  const ok = f.title.trim() && f.vendor.trim() && n > 0 && n <= 1_000_000 && f.date && fromInput(f.date) <= BUDGET_NOW + DAY_MS && fromInput(f.date) >= FY_START;
  return (
    <ModalShell title="Add expense" subtitle="Recorded against the FY2025 training budget" onClose={onClose}>
      <div className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600">
        <Field label="Title" wide><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={80} className="h-9 rounded-lg border border-slate-200 px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none" /></Field>
        <Field label="Vendor / trainer"><input value={f.vendor} onChange={(e) => setF({ ...f, vendor: e.target.value })} maxLength={60} className="h-9 rounded-lg border border-slate-200 px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none" /></Field>
        <Field label="Amount ($)"><input type="number" min={1} value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} className="h-9 rounded-lg border border-slate-200 px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none" /></Field>
        <Field label="Department"><NativeSelect value={f.department} onChange={(v) => setF({ ...f, department: v })} options={BUDGET_DEPARTMENTS} /></Field>
        <Field label="Category"><NativeSelect value={f.category} onChange={(v) => setF({ ...f, category: v as BudgetCategory, external: EXTERNAL_BY_DEFAULT[v as BudgetCategory] })} options={BUDGET_CATEGORIES} /></Field>
        <Field label="Date"><input type="date" value={f.date} min={toInput(FY_START)} max={toInput(BUDGET_NOW)} onChange={(e) => setF({ ...f, date: e.target.value })} className="h-9 rounded-lg border border-slate-200 px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none" /></Field>
        <Field label="Status"><NativeSelect value={f.status} onChange={(v) => setF({ ...f, status: v as Expense["status"] })} options={EXPENSE_STATUSES} /></Field>
        <label className="col-span-2 flex items-center gap-2"><input type="checkbox" checked={f.external} onChange={(e) => setF({ ...f, external: e.target.checked })} className="h-3.5 w-3.5 accent-[#1a5cff]" />Paid to an external vendor</label>
      </div>
      <Footer>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <PrimaryButton disabled={!ok} onClick={() => { const d = fromInput(f.date); onSave({ title: f.title.trim(), vendor: f.vendor.trim(), department: f.department, category: f.category, amount: Math.round(n), date: Math.min(d, BUDGET_NOW - 60_000), status: f.status, external: f.external }); }}>Add expense</PrimaryButton>
      </Footer>
    </ModalShell>
  );
}

function ScheduleForm({ onClose, onSave }: { onClose: () => void; onSave: (x: VendorPayment) => void }) {
  const [f, setF] = useState({ vendor: "", title: "", amount: "", due: toInput(BUDGET_NOW + 30 * DAY_MS), department: BUDGET_DEPARTMENTS[0], category: "Tools & Platforms" as BudgetCategory, annual: true, monthly: "" });
  const n = Number(f.amount);
  const mo = Number(f.monthly);
  const ok = f.vendor.trim() && f.title.trim() && n > 0 && f.due && fromInput(f.due) > BUDGET_NOW && (!f.annual || mo > 0);
  return (
    <ModalShell title="Schedule payment" subtitle="Upcoming vendor payment or renewal" onClose={onClose}>
      <div className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600">
        <Field label="Vendor"><input value={f.vendor} onChange={(e) => setF({ ...f, vendor: e.target.value })} maxLength={50} className="h-9 rounded-lg border border-slate-200 px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none" /></Field>
        <Field label="Title"><input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={60} className="h-9 rounded-lg border border-slate-200 px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none" /></Field>
        <Field label="Amount ($)"><input type="number" min={1} value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} className="h-9 rounded-lg border border-slate-200 px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none" /></Field>
        <Field label="Due date"><input type="date" value={f.due} min={toInput(BUDGET_NOW + DAY_MS)} onChange={(e) => setF({ ...f, due: e.target.value })} className="h-9 rounded-lg border border-slate-200 px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none" /></Field>
        <Field label="Department"><NativeSelect value={f.department} onChange={(v) => setF({ ...f, department: v })} options={BUDGET_DEPARTMENTS} /></Field>
        <Field label="Category"><NativeSelect value={f.category} onChange={(v) => setF({ ...f, category: v as BudgetCategory })} options={BUDGET_CATEGORIES} /></Field>
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.annual} onChange={(e) => setF({ ...f, annual: e.target.checked })} className="h-3.5 w-3.5 accent-[#1a5cff]" />Annual contract</label>
        {f.annual && <Field label="Month-to-month price ($)"><input type="number" min={1} value={f.monthly} onChange={(e) => setF({ ...f, monthly: e.target.value })} className="h-9 rounded-lg border border-slate-200 px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none" /></Field>}
      </div>
      <Footer>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
        <PrimaryButton disabled={!ok} onClick={() => onSave({ id: uid("vp"), vendor: f.vendor.trim(), title: f.title.trim(), amount: Math.round(n), dueDate: fromInput(f.due), department: f.department, category: f.category, kind: f.annual ? "annual" : "one-time", monthlyList: f.annual ? Math.round(mo) : 0, status: "Scheduled", paidAt: null, logo: "tool" })}>Schedule</PrimaryButton>
      </Footer>
    </ModalShell>
  );
}

function Field({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return <label className={cn("flex flex-col gap-1", wide && "col-span-2")}>{label}{children}</label>;
}
function NativeSelect({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: readonly string[] }) {
  return (
    <span className="relative block">
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white px-2.5 pr-7 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none">{options.map((o) => <option key={o}>{o}</option>)}</select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
    </span>
  );
}

function Coins() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
      {[22, 17, 12].map((y, i) => <g key={y}><ellipse cx="13" cy={y + 3} rx="9" ry="3.4" fill="#e59a0b" /><rect x="4" y={y} width="18" height="3" fill="#e59a0b" /><ellipse cx="13" cy={y} rx="9" ry="3.4" fill={i === 2 ? "#fcd34d" : "#fbbf24"} /></g>)}
      <ellipse cx="24" cy="25" rx="6" ry="2.4" fill="#e59a0b" /><rect x="18" y="20" width="12" height="5" fill="#e59a0b" /><ellipse cx="24" cy="20" rx="6" ry="2.4" fill="#fcd34d" />
    </svg>
  );
}

function Kpi({ icon, tone, label, value, trend, period, badUp, onClick }: { icon: ReactNode; tone: string; label: string; value: string; trend: number; period: string; badUp?: boolean; onClick: () => void }) {
  const good = badUp ? trend <= 0 : trend >= 0;
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-2.5 rounded-2xl border border-[#e3ebf8] bg-white px-3 py-3 text-left shadow-[0_2px_8px_rgba(26,92,255,0.05)] transition-all hover:border-[#bfd6fd] hover:shadow-md">
      <span className={cn("flex h-11 w-11 flex-none items-center justify-center rounded-xl", tone)}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[11px] font-medium leading-tight text-[#1d3a8a]">{label}</span>
        <span className="mt-1 block whitespace-nowrap text-[21px] font-extrabold leading-none tracking-tight text-[#1d40d8]">{value}</span>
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

function Insight({ icon, value, text, onClick }: { icon: ReactNode; value: string; text: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-3 rounded-xl bg-[#eefaf3] px-3 py-3 text-left transition hover:bg-[#e2f6ea]">
      <span className="flex-none">{icon}</span>
      <span className="min-w-0 leading-tight"><span className="block text-[18px] font-extrabold text-[#15803d]">{value}</span><span className="mt-0.5 block text-[11px] text-[#3b5998]">{text}</span></span>
    </button>
  );
}

function QuickTile({ icon, title, sub, onClick, badge }: { icon: ReactNode; title: string; sub: string; onClick: () => void; badge?: number }) {
  return (
    <button type="button" onClick={onClick} className="relative flex flex-col items-start gap-1 rounded-xl border border-[#dbe6fb] bg-white px-2 py-2 text-left transition hover:border-[#bfd6fd] hover:bg-[#f5f8ff]">
      <span className="flex h-6 items-center">{icon}</span>
      <span className="text-[10.5px] font-semibold leading-tight text-[#1d4ed8]">{title}</span>
      <span className="text-[8.5px] leading-tight text-[#3b5998]">{sub}</span>
      {!!badge && <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">{badge}</span>}
    </button>
  );
}

function VendorMark({ logo, person }: { logo: VendorLogo; person: string | null }) {
  const box = "flex h-7 w-7 flex-none items-center justify-center";
  switch (logo) {
    case "linkedin": return <span className={cn(box, "rounded-md bg-[#0a66c2] text-[13px] font-extrabold text-white")}>in</span>;
    case "aws": return <span className={cn(box, "flex-col leading-none")}><span className="text-[11px] font-bold text-[#232f3e]">aws</span><svg viewBox="0 0 20 5" className="h-1.5 w-5"><path d="M1 1c5 3.5 13 3.5 18 0" fill="none" stroke="#ff9900" strokeWidth="1.8" strokeLinecap="round" /></svg></span>;
    case "coursera": return <span className={cn(box, "rounded-full bg-[#0056d2]")}><span className="h-3.5 w-3.5 rounded-full border-[3px] border-white border-r-transparent" /></span>;
    case "zoom": return <span className={cn(box, "rounded-lg bg-[#2d8cff]")}><Video className="h-4 w-4 fill-white text-white" /></span>;
    case "udemy": return <span className={cn(box, "rounded-md bg-[#a435f0] text-[13px] font-extrabold text-white")}>U</span>;
    case "pluralsight": return <span className={cn(box, "rounded-full bg-gradient-to-br from-[#f15b2a] to-[#e80a89]")}><Play className="h-3 w-3 fill-white text-white" /></span>;
    case "badge": return <span className={box}><BadgeCheck className="h-7 w-7 fill-[#2563eb] text-white" /></span>;
    case "person": return <PersonAvatar name={person ?? "?"} url={person ? BUDGET_PEOPLE[person] : undefined} size={28} />;
    case "event": return <span className={cn(box, "rounded-full bg-[#f3e8ff]")}><CalendarDays className="h-4 w-4 text-[#9333ea]" /></span>;
    case "tool": return <span className={cn(box, "rounded-full bg-[#fee2e2]")}><Wrench className="h-4 w-4 text-[#dc2626]" /></span>;
    default: return <span className={cn(box, "rounded-full bg-[#e9f1ff]")}><FileText className="h-4 w-4 text-[#2563eb]" /></span>;
  }
}

function CategoryDonut({ rows, total, active, center, onSelect }: { rows: { key: BudgetCategory; spent: number }[]; total: number; active: string | null; center: number; onSelect: (c: BudgetCategory) => void }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative h-[146px] w-[146px] flex-none">
      <svg viewBox="0 0 130 130" className="h-full w-full -rotate-90">
        <circle cx="65" cy="65" r={r} fill="none" stroke="#eef2f8" strokeWidth="18" />
        {rows.map((x) => {
          if (!x.spent || !total) return null;
          const len = (x.spent / total) * c;
          const el = <circle key={x.key} cx="65" cy="65" r={r} fill="none" stroke={CAT_COLOR[x.key]} strokeWidth={active === x.key ? 22 : 18} strokeDasharray={`${Math.max(len - 1.5, 0.5)} ${c}`} strokeDashoffset={-offset} opacity={active && active !== x.key ? 0.3 : 1} className="cursor-pointer" onClick={() => onSelect(x.key)}><title>{`${x.key}: ${money(x.spent)}`}</title></circle>;
          offset += len;
          return el;
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[19px] font-extrabold leading-none text-[#1d3a8a]">{money(center)}</span>
        <span className="mt-1 text-[11px] font-semibold text-[#1d3a8a]">Total Spent</span>
      </div>
    </div>
  );
}

/** budgeted bars with the actual-spend line on top */
function MonthlyChart({ rows, hover, setHover }: { rows: Metrics["monthly"]; hover: number | null; setHover: (i: number | null) => void }) {
  const W = 360;
  const H = 180;
  const L = 28;
  const T = 12;
  const B = 20;
  const plotH = H - T - B;
  const peak = Math.max(1, ...rows.map((r) => Math.max(r.budgeted, r.actual ?? 0)));
  const stepV = peak > 40_000 ? 20_000 : peak > 20_000 ? 10_000 : peak > 8_000 ? 5_000 : peak > 4_000 ? 2_000 : 1_000;
  const max = Math.ceil(peak / stepV) * stepV;
  const step = (W - L - 4) / rows.length;
  const x = (i: number) => L + step * i + step / 2;
  const y = (v: number) => T + plotH - (v / max) * plotH;
  const pts = rows.map((r, i) => (r.actual === null ? null : [x(i), y(r.actual)] as const)).filter((p): p is readonly [number, number] => !!p);
  const lastActual = rows.reduce((a, r, i) => (r.actual !== null ? i : a), 0);
  const tip = hover ?? lastActual;
  const tr = rows[tip];
  return (
    <div>
      <div className="mb-1 flex items-center justify-center gap-4 text-[10.5px] text-[#2f4fa8]"><span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#93c5fd]" />Budgeted</span><span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#1d4ed8]" />Actual Spend</span></div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Monthly spend trend" onMouseLeave={() => setHover(null)}>
        {Array.from({ length: max / stepV + 1 }, (_, i) => i * stepV).map((t) => <g key={t}><line x1={L} x2={W - 4} y1={y(t)} y2={y(t)} stroke="#edf2fa" /><text x={L - 5} y={y(t) + 3} textAnchor="end" fontSize="8.5" fill="#2f4fa8">{short(t)}</text></g>)}
        {rows.map((r, i) => (
          <g key={r.label} opacity={r.inRange ? 1 : 0.35} onMouseEnter={() => setHover(i)}>
            <rect x={L + step * i} y={T} width={step} height={plotH} fill="transparent" />
            <rect x={x(i) - step * 0.28} y={y(r.budgeted)} width={step * 0.56} height={T + plotH - y(r.budgeted)} rx="2" fill="#93c5fd" opacity={0.85} />
            <text x={x(i)} y={H - 6} textAnchor="middle" fontSize="8.5" fill="#2f4fa8">{r.label}</text>
          </g>
        ))}
        {pts.length > 1 && <path d={pts.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join(" ")} fill="none" stroke="#1d4ed8" strokeWidth="1.8" strokeLinejoin="round" />}
        {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={i === tip ? 3.6 : 2.6} fill="#1d4ed8" stroke="#fff" strokeWidth="1" />)}
        {tr && (
          <g pointerEvents="none">
            {(() => {
              const tx = Math.min(W - 70, Math.max(L, x(tip) - 33));
              const ty = Math.max(0, y(Math.max(tr.actual ?? 0, tr.budgeted)) - 38);
              return <><rect x={tx} y={ty} width="66" height="32" rx="5" fill="#fff" stroke="#dbe6fb" /><text x={tx + 33} y={ty + 13} textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#0f2a6b">{tr.label} 2025</text><text x={tx + 33} y={ty + 25} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0f2a6b">{tr.actual === null ? `Plan ${money(tr.budgeted)}` : money(tr.actual)}</text></>;
            })()}
          </g>
        )}
      </svg>
    </div>
  );
}
