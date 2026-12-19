"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronsUpDown,
  Download,
  Eye,
  FileText,
  GraduationCap,
  Handshake,
  LayoutGrid,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
  Printer,
  RefreshCw,
  Search,
  Star,
  Timer,
  Trash2,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import { Detail, Empty, Footer, MenuItem, ModalShell, Pages, PrimaryButton, QuoteHero, Select, Small } from "@/components/org-admin/ui";
import { useSession } from "@/components/providers/SessionProvider";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import {
  DAY_MS,
  HOUR_MS,
  RENEWAL_DUE_DAYS,
  RENEWAL_WINDOW_DAYS,
  SERVICE_TYPE,
  SPEND_MONTHS,
  VENDOR_CATEGORIES,
  VENDOR_LAST_YEAR,
  VENDOR_NOW,
  VENDOR_STATUSES,
  type UpdateKind,
  type Vendor,
  type VendorCategory,
  type VendorContract,
  type VendorProgram,
  type VendorReview,
  type VendorSpend,
  type VendorStatus,
  type VendorUpdate,
} from "@/lib/data/orgVendors";
import { cn } from "@/lib/utils";

const FOOTER: [string, string] = ["People develop people. Together.", "Learn · Grow · Perform"];
const ALL_CATS = "All Categories";
const ALL_STATUSES = "All Statuses";
const ALL_SPECS = "All Specializations";
const PERIODS = ["Contract Period", "Ending in 30 days", "Ending in 90 days", "Ending in 6 months", "Ends in 2025", "Ends in 2026", "No active contract"] as const;
const SPEND_RANGES: Record<string, { cur: [number, number]; prev: [number, number]; prevLabel: string }> = {
  "Last 12 months": { cur: [12, 23], prev: [0, 11], prevLabel: "previous period" },
  "Last 6 months": { cur: [18, 23], prev: [12, 17], prevLabel: "previous period" },
  "Last 3 months": { cur: [21, 23], prev: [18, 20], prevLabel: "previous period" },
  "Year to date": { cur: [16, 23], prev: [4, 11], prevLabel: "same period last year" },
};
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const CAT_COLOR: Record<VendorCategory, string> = { "Online Learning": "#2563eb", "Training Provider": "#2bb673", Certification: "#fbbf24", "LMS & Content": "#a855f7", Consulting: "#f05a6a", Other: "#a3a9b5" };
const CAT_LABEL: Record<VendorCategory, string> = { "Online Learning": "Online Learning", "Training Provider": "Training Provider", Certification: "Certification", "LMS & Content": "LMS & Content", Consulting: "Consulting", Other: "Other" };
const STATUS_PILL: Record<VendorStatus, string> = {
  Active: "bg-[#e8f8ee] text-[#16a34a]",
  "Renewal Due": "bg-[#fff3d6] text-[#c2410c]",
  Onboarding: "bg-[#eef4ff] text-[#1a5cff]",
  Inactive: "bg-slate-100 text-slate-500",
};
const WINDOW = RENEWAL_WINDOW_DAYS * DAY_MS;

const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const money = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;
const fmtDate = (ms: number) => { const d = new Date(ms); return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`; };
const toInput = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const fromInput = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d, 0).getTime(); };
const daysLeft = (end: number) => Math.ceil((end - VENDOR_NOW) / DAY_MS);
const addYear = (ms: number) => { const d = new Date(ms); d.setFullYear(d.getFullYear() + 1); return d.getTime(); };
function ago(ms: number) {
  const a = Math.max(0, VENDOR_NOW - ms);
  if (a < HOUR_MS) return "Just now";
  if (a < DAY_MS) return `${Math.floor(a / HOUR_MS)} hour${a >= 2 * HOUR_MS ? "s" : ""} ago`;
  const d = Math.floor(a / DAY_MS);
  return `${d} day${d > 1 ? "s" : ""} ago`;
}
const mean = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null);
const pct = (now: number, prev: number) => (prev ? Math.round(((now - prev) / prev) * 100) : 0);
const r1 = (v: number) => Math.round(v * 10) / 10;

interface Row {
  v: Vendor;
  status: VendorStatus;
  rating: number | null;
  lyRating: number | null;
  programs: number;
  learners: number;
  contract: VendorContract | null; // the contract running today
  endDate: number | null; // latest end across current and signed future terms
  spend12: number;
}

type Modal =
  | { kind: "vendor"; id: string }
  | { kind: "vendorForm"; id?: string }
  | { kind: "contractForm"; vendorId?: string }
  | { kind: "contract"; id: string }
  | { kind: "renewals" }
  | { kind: "updates" }
  | { kind: "ranking" }
  | { kind: "categories" }
  | { kind: "spend" }
  | { kind: "review"; vendorId?: string }
  | { kind: "program"; vendorId?: string }
  | { kind: "logSpend"; vendorId?: string }
  | { kind: "report" }
  | { kind: "actions" }
  | { kind: "kpi"; which: "vendors" | "partners" | "contracts" | "programs" }
  | null;

export function OrgVendorsScreen() {
  const { user } = useSession();
  const actor = user.name || "HR-L&D Manager";
  const [vendors, setVendors, s1, re1] = usePlatformCollection<Vendor>("org.vendors");
  const [contracts, setContracts, s2, re2] = usePlatformCollection<VendorContract>("org.vendorContracts");
  const [programs, setPrograms, s3, re3] = usePlatformCollection<VendorProgram>("org.vendorPrograms");
  const [reviews, setReviews, s4, re4] = usePlatformCollection<VendorReview>("org.vendorReviews");
  const [spend, setSpend, s5, re5] = usePlatformCollection<VendorSpend>("org.vendorSpend");
  const [updates, setUpdates, s6, re6] = usePlatformCollection<VendorUpdate>("org.vendorUpdates");
  const status = combineStatus(s1, s2, s3, s4, s5, s6);

  const [search, setSearch] = useState("");
  const [cat, setCat] = useState(ALL_CATS);
  const [stat, setStat] = useState(ALL_STATUSES);
  const [spec, setSpec] = useState(ALL_SPECS);
  const [period, setPeriod] = useState<string>(PERIODS[0]);
  const [sort, setSort] = useState<{ key: "name" | "programs" | "end" | "rating" | null; dir: 1 | -1 }>({ key: null, dir: 1 });
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [menu, setMenu] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [spendRange, setSpendRange] = useState("Last 12 months");

  useEffect(() => setPage(1), [search, cat, stat, spec, period, perPage, sort]);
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

  /* ---------------- derived ---------------- */

  const live = (c: VendorContract) => !c.terminatedAt;
  const ongoingAt = (c: VendorContract, t: number) => c.start <= t && c.end > t && (c.terminatedAt ?? Infinity) > t;
  /** a later agreement signed by time t replaces this one at its end */
  const renewedBy = (c: VendorContract, t: number) => contracts.some((x) => x.id !== c.id && x.vendorId === c.vendorId && live(x) && x.start >= c.end - DAY_MS && x.signedAt <= t);

  const rows = useMemo<Row[]>(() => vendors.map((v) => {
    const mine = contracts.filter((c) => c.vendorId === v.id);
    const cur = mine.filter((c) => live(c) && c.start <= VENDOR_NOW && c.end > VENDOR_NOW).sort((a, b) => a.end - b.end)[0] ?? null;
    const future = mine.filter((c) => live(c) && c.end > VENDOR_NOW).map((c) => c.end);
    const rv = reviews.filter((r) => r.vendorId === v.id);
    const now = rv.filter((r) => r.at > VENDOR_LAST_YEAR).map((r) => r.rating);
    const ly = rv.filter((r) => r.at > VENDOR_LAST_YEAR - 365 * DAY_MS && r.at <= VENDOR_LAST_YEAR).map((r) => r.rating);
    const active = programs.filter((p) => p.vendorId === v.id && !p.endedAt);
    const endDate = future.length ? Math.max(...future) : null;
    const status: VendorStatus = v.state === "inactive" ? "Inactive" : v.state === "onboarding" ? "Onboarding" : endDate !== null && endDate - VENDOR_NOW <= RENEWAL_DUE_DAYS * DAY_MS ? "Renewal Due" : "Active";
    return {
      v, status, rating: mean(now), lyRating: mean(ly), programs: active.length, learners: active.reduce((s, p) => s + p.learners, 0), contract: cur, endDate,
      spend12: spend.filter((x) => x.vendorId === v.id && x.date >= SPEND_MONTHS[12]).reduce((s, x) => s + x.amount, 0),
    };
  }),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [vendors, contracts, programs, reviews, spend]);

  const specs = useMemo(() => [...new Set(vendors.map((v) => v.specialization))].sort(), [vendors]);
  const matches = (r: Row, ignoreCat = false) => {
    const q = search.trim().toLowerCase();
    if (q && !`${r.v.name} ${r.v.specialization} ${r.v.category} ${SERVICE_TYPE[r.v.category]}`.toLowerCase().includes(q)) return false;
    if (!ignoreCat && cat !== ALL_CATS && r.v.category !== cat) return false;
    if (stat !== ALL_STATUSES && r.status !== stat) return false;
    if (spec !== ALL_SPECS && r.v.specialization !== spec) return false;
    const end = r.endDate;
    switch (period) {
      case "Ending in 30 days": return end !== null && end - VENDOR_NOW <= 30 * DAY_MS;
      case "Ending in 90 days": return end !== null && end - VENDOR_NOW <= 90 * DAY_MS;
      case "Ending in 6 months": return end !== null && end - VENDOR_NOW <= 182 * DAY_MS;
      case "Ends in 2025": return end !== null && new Date(end).getFullYear() === 2025;
      case "Ends in 2026": return end !== null && new Date(end).getFullYear() === 2026;
      case "No active contract": return end === null;
      default: return true;
    }
  };
  const filtered = useMemo(() => {
    const list = rows.filter((r) => matches(r));
    if (!sort.key) return list;
    const val = (r: Row) => (sort.key === "name" ? r.v.name.toLowerCase() : sort.key === "programs" ? r.programs : sort.key === "end" ? r.endDate ?? Infinity : r.rating ?? -1);
    return [...list].sort((a, b) => (val(a) < val(b) ? -sort.dir : val(a) > val(b) ? sort.dir : 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, search, cat, stat, spec, period, sort]);
  const ids = useMemo(() => new Set(filtered.map((r) => r.v.id)), [filtered]);
  const hasFilters = !!search.trim() || cat !== ALL_CATS || stat !== ALL_STATUSES || spec !== ALL_SPECS || period !== PERIODS[0];
  const resetFilters = () => { setSearch(""); setCat(ALL_CATS); setStat(ALL_STATUSES); setSpec(ALL_SPECS); setPeriod(PERIODS[0]); };

  const kpi = useMemo(() => {
    const vs = filtered.map((r) => r.v);
    const T = VENDOR_LAST_YEAR;
    const mine = contracts.filter((c) => ids.has(c.vendorId));
    const ongoingNow = mine.filter((c) => live(c) && c.start <= VENDOR_NOW && c.end > VENDOR_NOW);
    const ongoingThen = mine.filter((c) => ongoingAt(c, T));
    const rated = filtered.filter((r) => r.rating !== null).map((r) => r.rating!);
    const ratedLy = filtered.filter((r) => r.lyRating !== null).map((r) => r.lyRating!);
    const rating = mean(rated);
    const lyRating = mean(ratedLy);
    const progNow = programs.filter((p) => ids.has(p.vendorId) && !p.endedAt).length;
    const progThen = programs.filter((p) => ids.has(p.vendorId) && p.startedAt <= T && (p.endedAt ?? Infinity) > T).length;
    const due = ongoingNow.filter((c) => c.end - VENDOR_NOW <= WINDOW && !renewedBy(c, Infinity));
    const dueThen = ongoingThen.filter((c) => c.end - T <= WINDOW && !renewedBy(c, T));
    return {
      total: vs.length, totalThen: vs.filter((v) => v.onboardedAt <= T).length,
      partners: vs.filter((v) => v.state === "active").length, partnersThen: vs.filter((v) => v.partnerSince !== null && v.partnerSince <= T && (v.inactiveSince ?? Infinity) > T).length,
      contracts: ongoingNow.length, contractsThen: ongoingThen.length,
      rating, ratingDelta: rating !== null && lyRating !== null ? r1(r1(rating) - r1(lyRating)) : 0,
      programs: progNow, programsThen: progThen,
      due: due.length, dueThen: dueThen.length,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered, ids, contracts, programs]);

  const catRows = useMemo(() => {
    const base = rows.filter((r) => matches(r, true));
    return VENDOR_CATEGORIES.map((c) => ({ key: c, value: base.filter((r) => r.v.category === c).length }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, search, stat, spec, period]);
  const catTotal = catRows.reduce((s, c) => s + c.value, 0);

  const feed = useMemo(() => updates.filter((u) => ids.has(u.vendorId)).sort((a, b) => b.at - a.at), [updates, ids]);
  const renewals = useMemo(() => contracts.filter((c) => ids.has(c.vendorId) && live(c) && c.start <= VENDOR_NOW && c.end > VENDOR_NOW && !renewedBy(c, Infinity)).sort((a, b) => a.end - b.end),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [contracts, ids]);
  const ranking = useMemo(() => filtered.filter((r) => r.rating !== null).sort((a, b) => b.rating! - a.rating! || b.learners - a.learners), [filtered]);
  const spendView = useMemo(() => {
    const cfg = SPEND_RANGES[spendRange];
    const monthEnd = (k: number) => (k >= 23 ? Infinity : SPEND_MONTHS[k + 1]);
    const sumRange = (a: number, b: number) => spend.filter((x) => ids.has(x.vendorId) && x.date >= SPEND_MONTHS[a] && x.date < monthEnd(b)).reduce((s, x) => s + x.amount, 0);
    const bars = Array.from({ length: cfg.cur[1] - cfg.cur[0] + 1 }, (_, i) => { const k = cfg.cur[0] + i; return { label: MONTHS[new Date(SPEND_MONTHS[k]).getMonth()], k, value: sumRange(k, k) }; });
    const total = sumRange(cfg.cur[0], cfg.cur[1]);
    const prev = sumRange(cfg.prev[0], cfg.prev[1]);
    return { bars, total, prev, trend: pct(total, prev), prevLabel: cfg.prevLabel };
  }, [spend, ids, spendRange]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * perPage, safePage * perPage);

  /* ---------------- mutations ---------------- */

  const stamp = () => Math.max(VENDOR_NOW, ...updates.map((u) => u.at), ...reviews.map((r) => r.at)) + 60_000;
  const log = (vendorId: string, text: string, kind: UpdateKind, t: number) => setUpdates((l) => [{ id: uid("vu"), vendorId, text, kind, at: t }, ...l]);
  const nameOf = (id: string) => vendors.find((v) => v.id === id)?.name ?? "Vendor";

  const saveVendor = (data: Pick<Vendor, "name" | "category" | "specialization" | "contactName" | "contactEmail" | "website">, id?: string) => {
    const t = stamp();
    if (id) {
      setVendors((l) => l.map((v) => (v.id === id ? { ...v, ...data } : v)));
      log(id, "Vendor profile updated", "vendor", t);
      setToast(`${data.name} updated.`);
    } else {
      const nid = uid("vn");
      setVendors((l) => [...l, { id: nid, ...data, logo: "", state: "onboarding", onboardedAt: t, partnerSince: null, inactiveSince: null }]);
      log(nid, "Registered as a new vendor", "vendor", t);
      setToast(`${data.name} added — onboarding until a contract or program starts.`);
    }
  };
  const activate = (v: Vendor, since: number) => {
    if (v.state === "active") return;
    setVendors((l) => l.map((x) => (x.id === v.id ? { ...x, state: "active", partnerSince: x.partnerSince ?? since, inactiveSince: null } : x)));
  };
  const deactivate = (ids: string[]) => {
    const targets = vendors.filter((v) => ids.includes(v.id) && v.state !== "inactive");
    if (!targets.length) return setToast("Those vendors are already inactive.");
    const t = stamp();
    const set = new Set(targets.map((v) => v.id));
    setVendors((l) => l.map((v) => (set.has(v.id) ? { ...v, state: "inactive", inactiveSince: t } : v)));
    setContracts((l) => l.map((c) => (set.has(c.vendorId) && !c.terminatedAt && c.end > VENDOR_NOW ? { ...c, terminatedAt: t } : c)));
    setPrograms((l) => l.map((p) => (set.has(p.vendorId) && !p.endedAt ? { ...p, endedAt: t } : p)));
    targets.forEach((v) => log(v.id, "Partnership deactivated", "vendor", t));
    setSelected(new Set());
    setToast(`${targets.length} vendor${targets.length > 1 ? "s" : ""} deactivated — contracts ended and programs closed.`);
  };
  const reactivate = (v: Vendor) => {
    const t = stamp();
    setVendors((l) => l.map((x) => (x.id === v.id ? { ...x, state: "active", inactiveSince: null, partnerSince: x.partnerSince ?? t } : x)));
    log(v.id, "Partnership reactivated", "vendor", t);
    setToast(`${v.name} reactivated.`);
  };
  const removeVendor = (v: Vendor) => {
    setVendors((l) => l.filter((x) => x.id !== v.id));
    setUpdates((l) => l.filter((u) => u.vendorId !== v.id));
    setModal(null);
    setToast(`${v.name} removed.`);
  };
  const saveContract = (c: Omit<VendorContract, "id" | "signedAt" | "terminatedAt">) => {
    const t = stamp();
    setContracts((l) => [...l, { ...c, id: uid("vc"), signedAt: t, terminatedAt: null }]);
    const v = vendors.find((x) => x.id === c.vendorId);
    if (v) activate(v, Math.min(c.start, t));
    log(c.vendorId, `${c.title} signed (${fmtDate(c.start)} – ${fmtDate(c.end)})`, "contract", t);
    setToast(`Contract for ${nameOf(c.vendorId)} created.`);
  };
  const renew = (c: VendorContract) => {
    const t = stamp();
    const start = c.end + DAY_MS;
    const end = addYear(c.end);
    setContracts((l) => [...l, { id: uid("vc"), vendorId: c.vendorId, title: `${nameOf(c.vendorId)} ${new Date(start).getFullYear()}–${String(new Date(end).getFullYear()).slice(2)} renewal`, start, end, value: c.value, autoRenew: c.autoRenew, signedAt: t, terminatedAt: null }]);
    log(c.vendorId, "Contract renewed for 1 year", "contract", t);
    setToast(`${nameOf(c.vendorId)} renewed until ${fmtDate(end)}.`);
  };
  const endContract = (c: VendorContract) => {
    const t = stamp();
    setContracts((l) => l.map((x) => (x.id === c.id ? { ...x, terminatedAt: t } : x)));
    log(c.vendorId, `${c.title} ended early`, "contract", t);
    setToast(`${c.title} ended.`);
  };
  const addProgram = (vendorId: string, title: string, learners: number) => {
    const t = stamp();
    setPrograms((l) => [...l, { id: uid("vp"), vendorId, title, startedAt: t, endedAt: null, learners }]);
    const v = vendors.find((x) => x.id === vendorId);
    if (v) activate(v, t);
    log(vendorId, `${title} launched`, "program", t);
    setToast(`${title} added for ${nameOf(vendorId)}.`);
  };
  const endProgram = (p: VendorProgram) => {
    const t = stamp();
    setPrograms((l) => l.map((x) => (x.id === p.id ? { ...x, endedAt: t } : x)));
    log(p.vendorId, `${p.title} completed`, "program", t);
    setToast(`${p.title} marked complete.`);
  };
  const addReview = (vendorId: string, rating: number, comment: string) => {
    const t = stamp();
    setReviews((l) => [...l, { id: uid("vr"), vendorId, rating, comment, reviewer: actor, at: t }]);
    log(vendorId, `Performance review completed (${rating}/5)`, "review", t);
    setToast(`Review saved for ${nameOf(vendorId)}.`);
  };
  const logSpend = (vendorId: string, amount: number, description: string) => {
    const t = stamp();
    setSpend((l) => [...l, { id: uid("vs"), vendorId, amount, date: t, description }]);
    setToast(`${money(amount)} recorded for ${nameOf(vendorId)}.`);
  };
  const exportCsv = (data: string[][], name: string) => {
    if (data.length < 2) return setToast("Nothing to export.");
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const url = URL.createObjectURL(new Blob([data.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setToast(`Exported ${data.length - 1} row${data.length > 2 ? "s" : ""}.`);
  };
  const vendorCsv = (l: Row[]) => [["Vendor", "Service type", "Category", "Specialization", "Status", "Active programs", "Learners", "Contract end", "Rating", "Spend (12 months)", "Contact", "Email"], ...l.map((r) => [r.v.name, SERVICE_TYPE[r.v.category], r.v.category, r.v.specialization, r.status, String(r.programs), String(r.learners), r.endDate ? fmtDate(r.endDate) : "", r.rating !== null ? r.rating.toFixed(1) : "", String(r.spend12), r.v.contactName, r.v.contactEmail])];

  const shell = (children: ReactNode) => (
    <AppShell screenLabel="Screen 22" sidebarFooter={FOOTER} showHeaderTitle={false} searchPlaceholder="Search for employees, courses, trainers, or anything...">
      {children}
    </AppShell>
  );
  if (status !== "ready") return shell(<PlatformDataState status={status} onRetry={() => { void re1(); void re2(); void re3(); void re4(); void re5(); void re6(); }} />);

  const selectedIds = [...selected].filter((id) => vendors.some((v) => v.id === id));
  const rowOf = (id: string) => rows.find((r) => r.v.id === id);
  const sortHead = (label: ReactNode, key: NonNullable<typeof sort.key>, cls = "") => (
    <th className={cn("px-1 py-2", cls)}>
      <button type="button" onClick={() => setSort((s) => (s.key === key ? (s.dir === 1 ? { key, dir: -1 } : { key: null, dir: 1 }) : { key, dir: 1 }))} className="inline-flex items-center gap-0.5 text-left leading-tight hover:text-[#1a5cff]">
        {label}{sort.key === key ? (sort.dir === 1 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />) : <ChevronsUpDown className="h-3 w-3 opacity-30" />}
      </button>
    </th>
  );

  return shell(
    <>
      <QuoteHero
        breadcrumb="Organization Admin / HR-L&D — Screen 22"
        title="Vendor & Training Partners"
        description="Manage external training vendors, partner organizations, contracts, programs, and performance across the organization."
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
        <Kpi icon={<Users className="h-8 w-8 fill-[#16a34a] text-[#16a34a]" />} label="Total Vendors" value={String(kpi.total)} trend={`${Math.abs(pct(kpi.total, kpi.totalThen))}%`} up={kpi.total >= kpi.totalThen} good={kpi.total >= kpi.totalThen} onClick={() => setModal({ kind: "kpi", which: "vendors" })} />
        <Kpi icon={<Handshake className="h-8 w-8 fill-[#bfdbfe] text-[#1d4ed8]" />} label="Active Partners" value={String(kpi.partners)} trend={`${Math.abs(pct(kpi.partners, kpi.partnersThen))}%`} up={kpi.partners >= kpi.partnersThen} good={kpi.partners >= kpi.partnersThen} onClick={() => setModal({ kind: "kpi", which: "partners" })} />
        <Kpi icon={<FileText className="h-8 w-8 fill-[#16a34a] text-white" strokeWidth={1.6} />} label="Ongoing Contracts" value={String(kpi.contracts)} trend={`${Math.abs(pct(kpi.contracts, kpi.contractsThen))}%`} up={kpi.contracts >= kpi.contractsThen} good={kpi.contracts >= kpi.contractsThen} onClick={() => setModal({ kind: "kpi", which: "contracts" })} />
        <Kpi icon={<Star className="h-8 w-8 fill-[#fbbf24] text-[#f59e0b]" />} label="Avg Vendor Rating" value={kpi.rating === null ? "—" : `${kpi.rating.toFixed(1)} / 5`} trend={Math.abs(kpi.ratingDelta).toFixed(1)} up={kpi.ratingDelta >= 0} good={kpi.ratingDelta >= 0} onClick={() => setModal({ kind: "ranking" })} />
        <Kpi icon={<GraduationCap className="h-8 w-8 fill-[#1d4ed8] text-[#1d4ed8]" />} label="Programs Delivered" value={String(kpi.programs)} trend={`${Math.abs(pct(kpi.programs, kpi.programsThen))}%`} up={kpi.programs >= kpi.programsThen} good={kpi.programs >= kpi.programsThen} onClick={() => setModal({ kind: "kpi", which: "programs" })} />
        <Kpi icon={<Timer className="h-8 w-8 text-[#ef4444]" strokeWidth={2.4} />} label="Renewal Due Soon" value={String(kpi.due)} trend={`${Math.abs(pct(kpi.due, kpi.dueThen))}%`} up={kpi.due >= kpi.dueThen} good={kpi.due <= kpi.dueThen} onClick={() => setModal({ kind: "renewals" })} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* DIRECTORY */}
        <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="flex flex-col gap-3 p-4 pb-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[17px] font-bold text-[#0f2a6b]">Vendor Directory</h2>
                <p className="text-[12px] text-[#3b5998]">Search, filter, and manage all training vendors and partner organizations.</p>
              </div>
              <button type="button" onClick={() => setModal({ kind: "vendorForm" })} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1a5cff] px-4 text-[12.5px] font-semibold text-white hover:bg-[#1450e6]"><Plus className="h-4 w-4" />Add Vendor</button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[140px] flex-1">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" strokeWidth={2.4} />
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search vendors..." className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-2 text-[12px] placeholder:text-slate-500 focus:border-[#1a5cff] focus:outline-none" />
              </div>
              <Select value={cat} onChange={setCat} options={[ALL_CATS, ...VENDOR_CATEGORIES]} label="Category" className="w-[124px] [&_select]:text-[11.5px]" />
              <Select value={stat} onChange={setStat} options={[ALL_STATUSES, ...VENDOR_STATUSES]} label="Status" className="w-[112px] [&_select]:text-[11.5px]" />
              <Select value={spec} onChange={setSpec} options={[ALL_SPECS, ...specs]} label="Specialization" className="w-[150px] [&_select]:text-[11.5px]" />
              <div className="relative w-[150px]">
                <CalendarDays className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1a5cff]" />
                <select value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Contract period" className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-7 pr-6 text-[11.5px] font-medium text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none">{PERIODS.map((p) => <option key={p}>{p}</option>)}</select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              </div>
              {hasFilters && <button type="button" onClick={resetFilters} className="h-9 rounded-lg bg-[#eef4ff] px-3 text-[12px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff]">Reset</button>}
            </div>
            {selectedIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[#f5f8ff] px-3 py-2 text-[12px]">
                <span className="font-semibold text-[#0f1b3d]">{selectedIds.length} selected</span>
                <Small onClick={() => exportCsv(vendorCsv(rows.filter((r) => selected.has(r.v.id))), "selected-vendors")} icon={<Download className="h-3.5 w-3.5" />}>Export</Small>
                <Small onClick={() => deactivate(selectedIds)} icon={<Power className="h-3.5 w-3.5" />}>Deactivate</Small>
                <button type="button" onClick={() => setSelected(new Set())} className="ml-auto text-slate-500 hover:text-slate-700">Clear</button>
              </div>
            )}
          </div>
          <div className="mx-4 overflow-x-auto rounded-lg border border-[#e3eaf5]">
            <table className="w-full min-w-[720px] text-[11px]">
              <thead>
                <tr className="bg-[#eef4ff] text-left text-[11px] font-semibold text-[#0f2a6b]">
                  <th className="w-7 py-2 pl-3"><input type="checkbox" aria-label="Select page" className="h-3.5 w-3.5 accent-[#1a5cff]" checked={pageRows.length > 0 && pageRows.every((r) => selected.has(r.v.id))} onChange={() => { const all = pageRows.every((r) => selected.has(r.v.id)); setSelected((prev) => { const n = new Set(prev); pageRows.forEach((r) => (all ? n.delete(r.v.id) : n.add(r.v.id))); return n; }); }} /></th>
                  {sortHead("Vendor Name", "name", "pl-2")}
                  <th className="px-1 py-2">Service Type</th>
                  <th className="px-1 py-2">Specialization</th>
                  {sortHead(<span className="text-center">Active<br />Programs</span>, "programs", "text-center")}
                  {sortHead(<span>Contract End<br />Date</span>, "end")}
                  {sortHead("Rating", "rating")}
                  <th className="px-1 py-2">Status</th>
                  <th className="px-1 py-2 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8eef7] text-[#1e3a6e]">
                {pageRows.map((r) => (
                  <tr key={r.v.id} className={cn("hover:bg-[#f8fbff]", selected.has(r.v.id) && "bg-[#f5f8ff]")}>
                    <td className="py-1.5 pl-3"><input type="checkbox" aria-label={`Select ${r.v.name}`} className="h-3.5 w-3.5 accent-[#1a5cff]" checked={selected.has(r.v.id)} onChange={() => setSelected((prev) => { const n = new Set(prev); if (n.has(r.v.id)) n.delete(r.v.id); else n.add(r.v.id); return n; })} /></td>
                    <td className="px-2 py-1.5"><button type="button" onClick={() => setModal({ kind: "vendor", id: r.v.id })} className="flex items-center gap-2 text-left leading-tight text-[#1d4ed8] hover:underline"><VendorLogo v={r.v} />{r.v.name}</button></td>
                    <td className="px-1 py-1.5"><button type="button" onClick={() => setCat(r.v.category)} className="text-left hover:text-[#1a5cff]">{SERVICE_TYPE[r.v.category]}</button></td>
                    <td className="px-1 py-1.5"><button type="button" onClick={() => setSpec(r.v.specialization)} className="text-left leading-tight hover:text-[#1a5cff]">{r.v.specialization}</button></td>
                    <td className="px-1 py-1.5 text-center font-medium">{r.programs}</td>
                    <td className="whitespace-nowrap px-1 py-1.5">{r.endDate ? fmtDate(r.endDate) : <span className="text-slate-400">{r.v.state === "active" ? "PO basis" : "—"}</span>}</td>
                    <td className="whitespace-nowrap px-1 py-1.5">{r.rating !== null ? <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-[#f59e0b] text-[#f59e0b]" />{r.rating.toFixed(1)}</span> : <span className="text-slate-400">—</span>}</td>
                    <td className="px-1 py-1.5"><button type="button" onClick={() => setStat((s) => (s === r.status ? ALL_STATUSES : r.status))} className={cn("whitespace-nowrap rounded px-2 py-0.5 text-[10.5px] font-medium", STATUS_PILL[r.status])}>{r.status}</button></td>
                    <td className="px-1 py-1.5 text-center">
                      <div className="relative inline-block" data-menu={r.v.id}>
                        <button type="button" aria-label={`Actions for ${r.v.name}`} onClick={() => setMenu((x) => (x === r.v.id ? null : r.v.id))} className="rounded-md p-1 text-[#1a5cff] hover:bg-[#eef4ff]"><MoreHorizontal className="h-5 w-5" strokeWidth={2.6} /></button>
                        {menu === r.v.id && (
                          <div role="menu" className="absolute right-0 top-7 z-30 w-48 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 text-left shadow-lg">
                            <MenuItem icon={<Eye className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "vendor", id: r.v.id }); }}>View details</MenuItem>
                            <MenuItem icon={<Pencil className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "vendorForm", id: r.v.id }); }}>Edit vendor</MenuItem>
                            {r.contract && !renewedBy(r.contract, Infinity) && <MenuItem icon={<RefreshCw className="h-4 w-4" />} onClick={() => { setMenu(null); renew(r.contract!); }}>Renew contract (1 yr)</MenuItem>}
                            {r.v.state !== "inactive" && <MenuItem icon={<FileText className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "contractForm", vendorId: r.v.id }); }}>New contract</MenuItem>}
                            {r.v.state !== "inactive" && <MenuItem icon={<GraduationCap className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "program", vendorId: r.v.id }); }}>Add program</MenuItem>}
                            {r.v.state === "active" && <MenuItem icon={<Star className="h-4 w-4" />} onClick={() => { setMenu(null); setModal({ kind: "review", vendorId: r.v.id }); }}>Rate vendor</MenuItem>}
                            <div className="my-1 border-t border-slate-100" />
                            {r.v.state === "inactive" ? <MenuItem icon={<Power className="h-4 w-4" />} onClick={() => { setMenu(null); reactivate(r.v); }}>Reactivate</MenuItem>
                              : r.v.state === "onboarding" ? <MenuItem danger icon={<Trash2 className="h-4 w-4" />} onClick={() => { setMenu(null); removeVendor(r.v); }}>Remove vendor</MenuItem>
                                : <MenuItem danger icon={<Power className="h-4 w-4" />} onClick={() => { setMenu(null); deactivate([r.v.id]); }}>Deactivate</MenuItem>}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {!pageRows.length && <tr><td colSpan={9} className="px-4 py-10 text-center text-[12.5px] text-slate-500">No vendors match these filters. <button type="button" onClick={resetFilters} className="font-semibold text-[#1a5cff] hover:underline">Reset filters</button></td></tr>}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[11.5px] text-[#3b5998]">
            <span>Showing {filtered.length ? (safePage - 1) * perPage + 1 : 0} - {Math.min(safePage * perPage, filtered.length)} of {filtered.length} vendor{filtered.length === 1 ? "" : "s"}</span>
            <Pages page={safePage} total={totalPages} onChange={setPage} edges />
            <Select value={`${perPage} per page`} onChange={(v) => setPerPage(Number(v.split(" ")[0]))} options={["10 per page", "20 per page", "50 per page"]} label="Rows per page" className="w-[110px] [&_select]:text-[11.5px]" />
          </div>
        </section>

        {/* RIGHT COLUMN */}
        <div className="flex min-w-0 flex-col gap-4">
          <Card title="Vendor Category Distribution" action="View Details" onAction={() => setModal({ kind: "categories" })}>
            <div className="flex items-center gap-3">
              <CategoryDonut rows={catRows} total={catTotal} active={cat === ALL_CATS ? null : cat} onSelect={(c) => setCat((x) => (x === c ? ALL_CATS : c))} />
              <ul className="min-w-0 flex-1 space-y-1">
                {catRows.map((c) => (
                  <li key={c.key}>
                    <button type="button" onClick={() => setCat((x) => (x === c.key ? ALL_CATS : c.key))} className={cn("flex w-full items-center justify-between gap-1 rounded px-1 py-[3px] text-[11.5px] hover:bg-slate-50", cat === c.key && "bg-[#eef4ff]", cat !== ALL_CATS && cat !== c.key && "opacity-45")}>
                      <span className="flex min-w-0 items-center gap-2 truncate text-[#1e3a6e]"><span className="h-3 w-3 flex-none rounded-full" style={{ background: CAT_COLOR[c.key] }} />{CAT_LABEL[c.key]}</span>
                      <span className="whitespace-nowrap font-bold text-[#1d40d8]">{catTotal ? Math.round((c.value / catTotal) * 100) : 0}% ({c.value})</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          <Card title="Recent Vendor Updates" action="View All" onAction={() => setModal({ kind: "updates" })}>
            {feed.length ? <ul className="divide-y divide-slate-100">{feed.slice(0, 6).map((u) => <UpdateRow key={u.id} u={u} v={vendors.find((x) => x.id === u.vendorId)} onClick={() => setModal({ kind: "vendor", id: u.vendorId })} />)}</ul> : <Empty>No updates for these vendors.</Empty>}
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_380px]">
        <Card title="Upcoming Renewals" action="View All" onAction={() => setModal({ kind: "renewals" })}>
          <MiniTable head={["Vendor Name", "Contract End Date", "Days Left", "Status"]} empty="No contracts up for renewal.">
            {renewals.slice(0, 5).map((c) => {
              const v = vendors.find((x) => x.id === c.vendorId)!;
              const d = daysLeft(c.end);
              return (
                <tr key={c.id} onClick={() => setModal({ kind: "contract", id: c.id })} className="cursor-pointer hover:bg-[#f8fbff]">
                  <td className="py-1.5 pl-2"><span className="flex items-center gap-1.5"><VendorLogo v={v} small /><span className="truncate">{v.name}</span></span></td>
                  <td className="whitespace-nowrap px-1 py-1.5">{fmtDate(c.end)}</td>
                  <td className="px-1 py-1.5 text-center">{d}</td>
                  <td className="px-1 py-1.5 text-center"><span className={cn("whitespace-nowrap rounded px-2 py-0.5 text-[10.5px] font-medium", d <= RENEWAL_DUE_DAYS ? "bg-[#fff3d6] text-[#c2410c]" : "bg-[#e6efff] text-[#1a5cff]")}>{d <= RENEWAL_DUE_DAYS ? "Due Soon" : "Upcoming"}</span></td>
                </tr>
              );
            })}
          </MiniTable>
        </Card>
        <Card title="Top Performing Vendors" action="View All" onAction={() => setModal({ kind: "ranking" })}>
          <MiniTable head={["Vendor Name", "Avg Rating", "Programs", "Learners"]} empty="No rated vendors in this view.">
            {ranking.slice(0, 5).map((r) => (
              <tr key={r.v.id} onClick={() => setModal({ kind: "vendor", id: r.v.id })} className="cursor-pointer hover:bg-[#f8fbff]">
                <td className="py-1.5 pl-2"><span className="flex items-center gap-1.5"><VendorLogo v={r.v} small /><span className="truncate">{r.v.name}</span></span></td>
                <td className="px-1 py-1.5 text-center"><span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-[#f59e0b] text-[#f59e0b]" />{r.rating!.toFixed(1)}</span></td>
                <td className="px-1 py-1.5 text-center">{r.programs}</td>
                <td className="px-1 py-1.5 text-center">{r.learners.toLocaleString("en-US")}</td>
              </tr>
            ))}
          </MiniTable>
        </Card>
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-2 xl:col-span-1">
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="mb-1 flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-bold text-[#0f2a6b]">Vendor Spend Snapshot</h2>
              <Select value={spendRange} onChange={setSpendRange} options={Object.keys(SPEND_RANGES)} label="Spend period" className="w-[124px] [&_select]:h-8 [&_select]:text-[11px]" />
            </div>
            <div className="flex items-end gap-3">
              <button type="button" onClick={() => setModal({ kind: "spend" })} className="flex-none text-left">
                <span className="block text-[26px] font-extrabold leading-none text-[#1d40d8]">{money(spendView.total)}</span>
                <span className="mt-1 block text-[11px] text-[#3b5998]">Total Spend on External Training</span>
                <span className={cn("mt-1.5 flex items-center gap-1 text-[10.5px]", "text-[#16a34a]")}>
                  {spendView.trend >= 0 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}{Math.abs(spendView.trend)}%<span className="text-[#3b5998]"> vs. {spendView.prevLabel}</span>
                </span>
              </button>
              <SpendBars bars={spendView.bars} />
            </div>
          </section>
          <Card title="Quick Actions" action="View All" onAction={() => setModal({ kind: "actions" })}>
            <div className="grid grid-cols-4 gap-2">
              <QuickTile icon={<Plus className="h-4 w-4 rounded-full bg-[#16a34a] p-0.5 text-white" strokeWidth={3} />} title="Add Vendor" sub="Register new vendor" onClick={() => setModal({ kind: "vendorForm" })} />
              <QuickTile icon={<FileText className="h-5 w-5 fill-[#2563eb] text-white" strokeWidth={1.6} />} title="Create Contract" sub="Set up agreement" onClick={() => setModal({ kind: "contractForm" })} />
              <QuickTile icon={<BarChart3 className="h-5 w-5 text-[#9333ea]" strokeWidth={3} />} title="Review Performance" sub="View vendor analytics" onClick={() => setModal({ kind: "ranking" })} />
              <QuickTile icon={<Download className="h-5 w-5 text-[#2563eb]" strokeWidth={2.6} />} title="Download Report" sub="Export vendor data" onClick={() => setModal({ kind: "report" })} />
            </div>
          </Card>
        </div>
      </div>

      {/* ---------------- modals ---------------- */}

      {modal?.kind === "vendor" && (() => {
        const r = rowOf(modal.id);
        if (!r) return null;
        const vc = contracts.filter((c) => c.vendorId === r.v.id).sort((a, b) => b.start - a.start);
        const vp = programs.filter((p) => p.vendorId === r.v.id && !p.endedAt).sort((a, b) => b.startedAt - a.startedAt);
        const vr = reviews.filter((x) => x.vendorId === r.v.id).sort((a, b) => b.at - a.at).slice(0, 3);
        return (
          <ModalShell title={r.v.name} subtitle={`${SERVICE_TYPE[r.v.category]} · ${r.v.specialization}`} onClose={() => setModal(null)}>
            <div className="mb-3 flex items-center gap-2"><VendorLogo v={r.v} /><span className={cn("rounded px-2 py-0.5 text-[11px] font-medium", STATUS_PILL[r.status])}>{r.status}</span></div>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <Detail label="Contact" value={`${r.v.contactName} · ${r.v.contactEmail}`} />
              <Detail label="Website" value={r.v.website.replace(/^https?:\/\//, "")} />
              <Detail label="Partner since" value={r.v.partnerSince ? fmtDate(r.v.partnerSince) : "Not yet"} />
              <Detail label="Rating (12 months)" value={r.rating !== null ? `${r.rating.toFixed(1)} / 5${r.lyRating !== null ? ` (last year ${r.lyRating.toFixed(1)})` : ""}` : "No reviews yet"} />
              <Detail label="Active programs" value={`${r.programs} · ${r.learners.toLocaleString("en-US")} learners`} />
              <Detail label="Spend (12 months)" value={money(r.spend12)} />
            </dl>
            <p className="mb-1 mt-4 text-[12px] font-semibold text-[#0f2a6b]">Contracts</p>
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-100 text-[12px]">
              {vc.map((c) => (
                <li key={c.id}><button type="button" onClick={() => setModal({ kind: "contract", id: c.id })} className="flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left hover:bg-slate-50"><span className="truncate">{c.title}</span><span className="whitespace-nowrap text-slate-500">{c.terminatedAt ? "Ended early" : c.end <= VENDOR_NOW ? "Expired" : c.start > VENDOR_NOW ? `Starts ${fmtDate(c.start)}` : `Ends ${fmtDate(c.end)}`}</span></button></li>
              ))}
              {!vc.length && <li className="px-2.5 py-2 text-slate-500">No contracts — {r.v.state === "active" ? "billed on purchase orders" : "none signed yet"}.</li>}
            </ul>
            <p className="mb-1 mt-3 text-[12px] font-semibold text-[#0f2a6b]">Active programs</p>
            <ul className="max-h-40 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-100 text-[12px]">
              {vp.map((p) => <li key={p.id} className="flex items-center justify-between gap-2 px-2.5 py-1.5"><span className="truncate">{p.title} <span className="text-slate-400">· {p.learners} learners</span></span><button type="button" onClick={() => endProgram(p)} className="whitespace-nowrap text-[11px] font-semibold text-[#1a5cff] hover:underline">Mark complete</button></li>)}
              {!vp.length && <li className="px-2.5 py-2 text-slate-500">No active programs.</li>}
            </ul>
            {vr.length > 0 && <><p className="mb-1 mt-3 text-[12px] font-semibold text-[#0f2a6b]">Latest reviews</p><ul className="space-y-1 text-[12px]">{vr.map((x) => <li key={x.id} className="flex items-start gap-2"><span className="inline-flex flex-none items-center gap-0.5 text-[#b45309]"><Star className="h-3 w-3 fill-[#f59e0b] text-[#f59e0b]" />{x.rating}</span><span className="text-slate-600">{x.comment} <span className="text-slate-400">— {x.reviewer}, {fmtDate(x.at)}</span></span></li>)}</ul></>}
            <Footer>
              {r.v.state !== "inactive" && <Small onClick={() => setModal({ kind: "logSpend", vendorId: r.v.id })} icon={<Wallet className="h-3.5 w-3.5" />}>Log spend</Small>}
              {r.v.state !== "inactive" && <Small onClick={() => setModal({ kind: "program", vendorId: r.v.id })} icon={<GraduationCap className="h-3.5 w-3.5" />}>Add program</Small>}
              {r.v.state === "active" && <Small onClick={() => setModal({ kind: "review", vendorId: r.v.id })} icon={<Star className="h-3.5 w-3.5" />}>Rate</Small>}
              <Small onClick={() => setModal({ kind: "vendorForm", id: r.v.id })} icon={<Pencil className="h-3.5 w-3.5" />}>Edit</Small>
              {r.v.state === "inactive" ? <PrimaryButton onClick={() => reactivate(r.v)}>Reactivate</PrimaryButton> : <PrimaryButton onClick={() => setModal({ kind: "contractForm", vendorId: r.v.id })}><FileText className="h-3.5 w-3.5" />New contract</PrimaryButton>}
            </Footer>
          </ModalShell>
        );
      })()}

      {modal?.kind === "vendorForm" && <VendorForm vendor={vendors.find((v) => v.id === modal.id)} names={vendors.filter((v) => v.id !== modal.id).map((v) => v.name.toLowerCase())} specs={specs} onClose={() => setModal(null)} onSave={(d) => { saveVendor(d, modal.id); setModal(modal.id ? { kind: "vendor", id: modal.id } : null); }} />}
      {modal?.kind === "contractForm" && <ContractForm vendors={vendors.filter((v) => v.state !== "inactive")} vendorId={modal.vendorId} onClose={() => setModal(null)} onSave={(c) => { saveContract(c); setModal(null); }} />}
      {modal?.kind === "program" && <ProgramForm vendors={vendors.filter((v) => v.state !== "inactive")} vendorId={modal.vendorId} onClose={() => setModal(null)} onSave={(id, t, n) => { addProgram(id, t, n); setModal(null); }} />}
      {modal?.kind === "review" && <ReviewForm vendors={vendors.filter((v) => v.state === "active")} vendorId={modal.vendorId} onClose={() => setModal(null)} onSave={(id, r, c) => { addReview(id, r, c); setModal(null); }} />}
      {modal?.kind === "logSpend" && <SpendForm vendors={vendors.filter((v) => v.state !== "inactive")} vendorId={modal.vendorId} onClose={() => setModal(null)} onSave={(id, a, d) => { logSpend(id, a, d); setModal(null); }} />}

      {modal?.kind === "contract" && (() => {
        const c = contracts.find((x) => x.id === modal.id);
        if (!c) return null;
        const running = live(c) && c.start <= VENDOR_NOW && c.end > VENDOR_NOW;
        const renewed = renewedBy(c, Infinity);
        return (
          <ModalShell title={c.title} subtitle={nameOf(c.vendorId)} onClose={() => setModal(null)}>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <Detail label="Term" value={`${fmtDate(c.start)} – ${fmtDate(c.end)}`} />
              <Detail label="Value" value={money(c.value)} />
              <Detail label="Signed" value={fmtDate(c.signedAt)} />
              <Detail label="Status" value={c.terminatedAt ? `Ended early ${fmtDate(c.terminatedAt)}` : c.end <= VENDOR_NOW ? "Expired" : c.start > VENDOR_NOW ? "Signed — not started" : renewed ? "Running · renewal signed" : `Running · ${daysLeft(c.end)} days left`} />
              <Detail label="Auto-renew" value={c.autoRenew ? "On" : "Off"} />
            </dl>
            <Footer>
              <Small onClick={() => setModal({ kind: "vendor", id: c.vendorId })} icon={<Eye className="h-3.5 w-3.5" />}>Vendor</Small>
              {live(c) && c.end > VENDOR_NOW && <button type="button" onClick={() => setContracts((l) => l.map((x) => (x.id === c.id ? { ...x, autoRenew: !x.autoRenew } : x)))} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Turn auto-renew {c.autoRenew ? "off" : "on"}</button>}
              {live(c) && c.end > VENDOR_NOW && <button type="button" onClick={() => { endContract(c); setModal(null); }} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"><XCircle className="h-3.5 w-3.5" />End contract</button>}
              {running && !renewed && <PrimaryButton onClick={() => { renew(c); setModal(null); }}><RefreshCw className="h-3.5 w-3.5" />Renew 1 year</PrimaryButton>}
            </Footer>
          </ModalShell>
        );
      })()}

      {modal?.kind === "renewals" && (
        <ModalShell title="Contract renewals" subtitle={`${renewals.length} running contracts without a signed renewal · ${kpi.due} due within ${RENEWAL_WINDOW_DAYS} days`} onClose={() => setModal(null)}>
          <ul className="max-h-[58vh] divide-y divide-slate-100 overflow-y-auto">
            {renewals.map((c) => { const v = vendors.find((x) => x.id === c.vendorId)!; const d = daysLeft(c.end); return (
              <li key={c.id} className="flex items-center gap-2 py-2">
                <VendorLogo v={v} />
                <button type="button" onClick={() => setModal({ kind: "contract", id: c.id })} className="min-w-0 flex-1 text-left leading-snug"><span className="block truncate text-[12.5px] font-semibold text-[#0f2a6b]">{v.name}</span><span className="block text-[11px] text-slate-500">Ends {fmtDate(c.end)} · {money(c.value)}{c.autoRenew ? " · auto-renew" : ""}</span></button>
                <span className={cn("w-[74px] rounded px-1.5 py-0.5 text-center text-[10.5px] font-medium", d <= RENEWAL_DUE_DAYS ? "bg-[#fff3d6] text-[#c2410c]" : d * DAY_MS <= WINDOW ? "bg-[#e6efff] text-[#1a5cff]" : "bg-slate-50 text-slate-500")}>{d} days</span>
                <button type="button" onClick={() => renew(c)} className="rounded-md bg-[#1a5cff] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#1450e6]">Renew</button>
              </li>
            ); })}
            {!renewals.length && <Empty>No running contracts in this view.</Empty>}
          </ul>
        </ModalShell>
      )}

      {modal?.kind === "updates" && (
        <ModalShell title="Vendor updates" subtitle={`${feed.length} updates`} onClose={() => setModal(null)}>
          <ul className="max-h-[58vh] divide-y divide-slate-100 overflow-y-auto">{feed.map((u) => <UpdateRow key={u.id} u={u} v={vendors.find((x) => x.id === u.vendorId)} onClick={() => setModal({ kind: "vendor", id: u.vendorId })} />)}</ul>
        </ModalShell>
      )}

      {modal?.kind === "ranking" && (
        <ModalShell title="Vendor performance" subtitle="Ratings from the last 12 months" onClose={() => setModal(null)}>
          <table className="w-full text-[12px]">
            <thead><tr className="text-left text-slate-500"><th className="py-1">Vendor</th><th className="py-1 text-right">Rating</th><th className="py-1 text-right">vs LY</th><th className="py-1 text-right">Programs</th><th className="py-1 text-right">Learners</th><th className="py-1 text-right">Spend (12 mo)</th><th /></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {ranking.map((r) => (
                <tr key={r.v.id} className="hover:bg-slate-50">
                  <td className="py-1.5"><button type="button" onClick={() => setModal({ kind: "vendor", id: r.v.id })} className="text-left font-medium text-[#0f1b3d] hover:text-[#1a5cff]">{r.v.name}</button></td>
                  <td className="py-1.5 text-right">{r.rating!.toFixed(1)}</td>
                  <td className={cn("py-1.5 text-right", r.lyRating !== null && r.rating! >= r.lyRating ? "text-emerald-600" : "text-rose-600")}>{r.lyRating !== null ? `${r.rating! >= r.lyRating ? "+" : ""}${r1(r.rating! - r.lyRating).toFixed(1)}` : "new"}</td>
                  <td className="py-1.5 text-right">{r.programs}</td>
                  <td className="py-1.5 text-right">{r.learners.toLocaleString("en-US")}</td>
                  <td className="py-1.5 text-right">{money(r.spend12)}</td>
                  <td className="py-1.5 text-right"><button type="button" onClick={() => setModal({ kind: "review", vendorId: r.v.id })} className="text-[11px] font-semibold text-[#1a5cff] hover:underline">Rate</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!ranking.length && <Empty>No rated vendors in this view.</Empty>}
        </ModalShell>
      )}

      {modal?.kind === "categories" && (
        <ModalShell title="Vendors by category" onClose={() => setModal(null)}>
          <table className="w-full text-[12px]">
            <thead><tr className="text-left text-slate-500"><th className="py-1">Category</th><th className="py-1 text-right">Vendors</th><th className="py-1 text-right">Active</th><th className="py-1 text-right">Programs</th><th className="py-1 text-right">Spend (12 mo)</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {VENDOR_CATEGORIES.map((c) => { const l = rows.filter((r) => matches(r, true) && r.v.category === c); return (
                <tr key={c} onClick={() => { setCat(c); setModal(null); }} className="cursor-pointer hover:bg-slate-50"><td className="py-1.5 font-medium text-[#0f1b3d]">{c}</td><td className="py-1.5 text-right">{l.length}</td><td className="py-1.5 text-right">{l.filter((r) => r.v.state === "active").length}</td><td className="py-1.5 text-right">{l.reduce((s, r) => s + r.programs, 0)}</td><td className="py-1.5 text-right">{money(l.reduce((s, r) => s + r.spend12, 0))}</td></tr>
              ); })}
            </tbody>
          </table>
        </ModalShell>
      )}

      {modal?.kind === "spend" && (
        <ModalShell title="Vendor spend" subtitle={`${spendRange} · ${money(spendView.total)} (previous ${money(spendView.prev)})`} onClose={() => setModal(null)}>
          <table className="w-full text-[12px]">
            <thead><tr className="text-left text-slate-500"><th className="py-1">Vendor</th><th className="py-1 text-right">Spend</th><th className="py-1 text-right">Share</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {(() => {
                const cfg = SPEND_RANGES[spendRange];
                const from = SPEND_MONTHS[cfg.cur[0]];
                const list = filtered.map((r) => ({ r, s: spend.filter((x) => x.vendorId === r.v.id && x.date >= from).reduce((a, x) => a + x.amount, 0) })).filter((x) => x.s).sort((a, b) => b.s - a.s);
                return list.map(({ r, s }) => <tr key={r.v.id}><td className="py-1.5 font-medium text-[#0f1b3d]">{r.v.name}</td><td className="py-1.5 text-right">{money(s)}</td><td className="py-1.5 text-right">{spendView.total ? Math.round((s / spendView.total) * 100) : 0}%</td></tr>);
              })()}
            </tbody>
          </table>
          <Footer><PrimaryButton onClick={() => setModal({ kind: "logSpend" })}><Plus className="h-3.5 w-3.5" />Log spend</PrimaryButton></Footer>
        </ModalShell>
      )}

      {modal?.kind === "kpi" && (() => {
        const titles = { vendors: "All vendors", partners: "Active partners", contracts: "Ongoing contracts", programs: "Active programs" };
        if (modal.which === "contracts") {
          const list = contracts.filter((c) => ids.has(c.vendorId) && live(c) && c.start <= VENDOR_NOW && c.end > VENDOR_NOW).sort((a, b) => a.end - b.end);
          return <ModalShell title={titles.contracts} subtitle={`${list.length} contracts · ${money(list.reduce((s, c) => s + c.value, 0))} total value`} onClose={() => setModal(null)}><ul className="max-h-[58vh] divide-y divide-slate-100 overflow-y-auto">{list.map((c) => <li key={c.id}><button type="button" onClick={() => setModal({ kind: "contract", id: c.id })} className="flex w-full items-center justify-between gap-2 py-2 text-left text-[12px] hover:bg-slate-50"><span className="truncate font-medium text-[#0f2a6b]">{c.title}</span><span className="whitespace-nowrap text-slate-500">ends {fmtDate(c.end)}</span></button></li>)}</ul></ModalShell>;
        }
        if (modal.which === "programs") {
          const list = programs.filter((p) => ids.has(p.vendorId) && !p.endedAt).sort((a, b) => b.startedAt - a.startedAt);
          return <ModalShell title={titles.programs} subtitle={`${list.length} programs · ${list.reduce((s, p) => s + p.learners, 0).toLocaleString("en-US")} learners`} onClose={() => setModal(null)}><ul className="max-h-[58vh] divide-y divide-slate-100 overflow-y-auto">{list.map((p) => <li key={p.id} className="flex items-center justify-between gap-2 py-1.5 text-[12px]"><span className="min-w-0 truncate"><b className="font-medium text-[#0f2a6b]">{p.title}</b> <span className="text-slate-500">· {nameOf(p.vendorId)} · {p.learners} learners</span></span><button type="button" onClick={() => endProgram(p)} className="whitespace-nowrap text-[11px] font-semibold text-[#1a5cff] hover:underline">Complete</button></li>)}</ul><Footer><PrimaryButton onClick={() => setModal({ kind: "program" })}><Plus className="h-3.5 w-3.5" />Add program</PrimaryButton></Footer></ModalShell>;
        }
        const list = modal.which === "partners" ? filtered.filter((r) => r.v.state === "active") : filtered;
        return <ModalShell title={titles[modal.which]} subtitle={`${list.length} vendors`} onClose={() => setModal(null)}><ul className="max-h-[58vh] divide-y divide-slate-100 overflow-y-auto">{list.map((r) => <li key={r.v.id}><button type="button" onClick={() => setModal({ kind: "vendor", id: r.v.id })} className="flex w-full items-center gap-2 py-1.5 text-left text-[12px] hover:bg-slate-50"><VendorLogo v={r.v} /><span className="min-w-0 flex-1 truncate font-medium text-[#0f2a6b]">{r.v.name}</span><span className={cn("rounded px-2 py-0.5 text-[10.5px] font-medium", STATUS_PILL[r.status])}>{r.status}</span></button></li>)}</ul></ModalShell>;
      })()}

      {modal?.kind === "report" && (
        <ModalShell title="Download vendor report" subtitle={`${filtered.length} vendors in this view`} onClose={() => setModal(null)}>
          <div className="grid grid-cols-1 gap-2">
            <ReportButton onClick={() => exportCsv(vendorCsv(filtered), "vendor-directory")}>Vendor directory (CSV)</ReportButton>
            <ReportButton onClick={() => exportCsv([["Vendor", "Contract", "Start", "End", "Value", "Auto-renew", "Status"], ...contracts.filter((c) => ids.has(c.vendorId)).map((c) => [nameOf(c.vendorId), c.title, fmtDate(c.start), fmtDate(c.end), String(c.value), c.autoRenew ? "Yes" : "No", c.terminatedAt ? "Ended early" : c.end <= VENDOR_NOW ? "Expired" : "Running"])], "vendor-contracts")}>Contracts (CSV)</ReportButton>
            <ReportButton onClick={() => exportCsv([["Vendor", "Date", "Amount", "Description"], ...spend.filter((x) => ids.has(x.vendorId)).sort((a, b) => b.date - a.date).map((x) => [nameOf(x.vendorId), fmtDate(x.date), String(x.amount), x.description])], "vendor-spend")}>Spend ledger (CSV)</ReportButton>
            <ReportButton print onClick={() => { setModal(null); setTimeout(() => window.print(), 50); }}>Print / save as PDF</ReportButton>
          </div>
        </ModalShell>
      )}

      {modal?.kind === "actions" && (
        <ModalShell title="Quick actions" onClose={() => setModal(null)}>
          <div className="grid grid-cols-2 gap-2">
            {([["Add Vendor", { kind: "vendorForm" }], ["Create Contract", { kind: "contractForm" }], ["Add Program", { kind: "program" }], ["Rate a Vendor", { kind: "review" }], ["Log Vendor Spend", { kind: "logSpend" }], ["Review Renewals", { kind: "renewals" }], ["Review Performance", { kind: "ranking" }], ["Download Report", { kind: "report" }]] as [string, Modal][]).map(([label, m]) => (
              <button key={label} type="button" onClick={() => setModal(m)} className="rounded-lg border border-slate-200 px-3 py-3 text-left text-[12.5px] font-semibold text-[#0f2a6b] hover:bg-[#f5f8ff]">{label}</button>
            ))}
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

function Kpi({ icon, label, value, trend, up, good, onClick }: { icon: ReactNode; label: string; value: string; trend: string; up: boolean; good: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-3 rounded-2xl border border-[#e3ebf8] bg-white px-3 py-3 text-left shadow-[0_2px_8px_rgba(26,92,255,0.05)] transition-all hover:border-[#bfd6fd] hover:shadow-md">
      <span className="flex h-10 w-10 flex-none items-center justify-center">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[11.5px] font-medium leading-tight text-[#1d3a8a]">{label}</span>
        <span className="mt-1 block whitespace-nowrap text-[22px] font-extrabold leading-none tracking-tight text-[#1d40d8]">{value}</span>
        <span className={cn("mt-1.5 flex items-center gap-1 whitespace-nowrap text-[10.5px] leading-tight", good ? "text-[#16a34a]" : "text-[#e11d48]")}>
          {up ? <ArrowUp className="h-3 w-3" strokeWidth={2.6} /> : <ArrowDown className="h-3 w-3" strokeWidth={2.6} />}
          <span className="font-semibold">{trend}<span className="font-normal text-[#3b5998]"> vs. last year</span></span>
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

function MiniTable({ head, empty, children }: { head: string[]; empty: string; children: ReactNode[] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-[#e3eaf5]">
      <table className="w-full table-fixed text-[11px] text-[#1e3a6e]">
        <colgroup><col className="w-[38%]" /><col className="w-[24%]" /><col className="w-[17%]" /><col className="w-[21%]" /></colgroup>
        <thead><tr className="bg-[#eef4ff] text-[10.5px] font-semibold text-[#0f2a6b]">{head.map((h, i) => <th key={h} className={cn("py-2", i === 0 ? "pl-2 text-left" : i === 1 ? "px-1 text-left" : "px-1 text-center")}>{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-[#e8eef7]">{children.length ? children : <tr><td colSpan={4} className="px-2 py-6 text-center text-slate-500">{empty}</td></tr>}</tbody>
      </table>
    </div>
  );
}

function UpdateRow({ u, v, onClick }: { u: VendorUpdate; v?: Vendor; onClick: () => void }) {
  return (
    <li>
      <button type="button" onClick={onClick} className="flex w-full items-center gap-2.5 py-1.5 text-left hover:bg-slate-50">
        {v ? <VendorLogo v={v} /> : <span className="h-7 w-7" />}
        <span className="min-w-0 flex-1 leading-snug"><span className="block truncate text-[11.5px] font-semibold text-[#1d3a8a]">{v?.name ?? "Vendor"}</span><span className="block truncate text-[10.5px] text-[#3b5998]">{u.text}</span></span>
        <span className="flex-none whitespace-nowrap text-[10px] text-[#3b5998]">{ago(u.at)}</span>
      </button>
    </li>
  );
}

function CategoryDonut({ rows, total, active, onSelect }: { rows: { key: VendorCategory; value: number }[]; total: number; active: string | null; onSelect: (c: VendorCategory) => void }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative h-[140px] w-[140px] flex-none">
      <svg viewBox="0 0 130 130" className="h-full w-full -rotate-90">
        <circle cx="65" cy="65" r={r} fill="none" stroke="#eef2f8" strokeWidth="18" />
        {rows.map((x) => {
          if (!x.value || !total) return null;
          const len = (x.value / total) * c;
          const el = <circle key={x.key} cx="65" cy="65" r={r} fill="none" stroke={CAT_COLOR[x.key]} strokeWidth={active === x.key ? 22 : 18} strokeDasharray={`${Math.max(len - 1.5, 0.5)} ${c}`} strokeDashoffset={-offset} opacity={active && active !== x.key ? 0.3 : 1} className="cursor-pointer" onClick={() => onSelect(x.key)}><title>{`${x.key}: ${x.value}`}</title></circle>;
          offset += len;
          return el;
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[26px] font-extrabold leading-none text-[#1d3a8a]">{active ? rows.find((x) => x.key === active)?.value ?? 0 : total}</span>
        <span className="mt-1 text-[12px] font-semibold text-[#1d3a8a]">Vendors</span>
      </div>
    </div>
  );
}

function SpendBars({ bars }: { bars: { label: string; k: number; value: number }[] }) {
  const max = Math.max(1, ...bars.map((b) => b.value));
  return (
    <div className="flex h-[78px] min-w-0 flex-1 items-end gap-[3px]">
      {bars.map((b) => (
        <div key={b.k} className="flex min-w-0 flex-1 flex-col items-center gap-1" title={`${b.label}: ${money(b.value)}`}>
          <div className="w-full rounded-t-[2px] bg-gradient-to-t from-[#60a5fa] to-[#3b82f6]" style={{ height: `${Math.max(2, (b.value / max) * 58)}px` }} />
          <span className="text-[7.5px] text-[#3b5998]">{b.label}</span>
        </div>
      ))}
    </div>
  );
}

function QuickTile({ icon, title, sub, onClick }: { icon: ReactNode; title: string; sub: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex flex-col items-start gap-1 rounded-xl border border-[#dbe6fb] bg-white px-2 py-2 text-left transition hover:border-[#bfd6fd] hover:bg-[#f5f8ff]">
      <span className="flex h-6 items-center">{icon}</span>
      <span className="text-[10.5px] font-semibold leading-tight text-[#1d4ed8]">{title}</span>
      <span className="text-[8.5px] leading-tight text-[#3b5998]">{sub}</span>
    </button>
  );
}

function ReportButton({ children, onClick, print }: { children: ReactNode; onClick: () => void; print?: boolean }) {
  return <button type="button" onClick={onClick} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-left text-[12.5px] hover:bg-slate-50">{print ? <Printer className="h-4 w-4 text-[#1a5cff]" /> : <Download className="h-4 w-4 text-[#1a5cff]" />}{children}</button>;
}

const FALLBACK_COLORS = ["#2563eb", "#0d9488", "#9333ea", "#ea580c", "#0891b2", "#db2777", "#4f46e5", "#65a30d"];
function VendorLogo({ v, small }: { v: Vendor; small?: boolean }) {
  const s = small ? "h-5 w-5" : "h-6 w-6";
  const box = cn("flex flex-none items-center justify-center", s);
  switch (v.logo) {
    case "linkedin": return <span className={cn(box, "rounded-[4px] bg-[#0a66c2] font-extrabold text-white", small ? "text-[10px]" : "text-[11.5px]")}>in</span>;
    case "coursera": return <span className={cn(box, "rounded-full bg-[#0056d2]")}><span className={cn("rounded-full border-white border-r-transparent", small ? "h-2.5 w-2.5 border-2" : "h-3 w-3 border-[2.5px]")} /></span>;
    case "aws": return <span className={cn(box, "flex-col leading-none")}><span className={cn("font-bold text-[#232f3e]", small ? "text-[8.5px]" : "text-[10px]")}>aws</span><svg viewBox="0 0 20 5" className="h-1 w-4"><path d="M1 1c5 3.5 13 3.5 18 0" fill="none" stroke="#ff9900" strokeWidth="2" strokeLinecap="round" /></svg></span>;
    case "microsoft": return <span className={cn(box, "grid grid-cols-2 gap-[1.5px] p-[2px]")}>{["#f25022", "#7fba00", "#00a4ef", "#ffb900"].map((c) => <span key={c} className="h-full w-full" style={{ background: c }} />)}</span>;
    case "franklincovey": return <svg viewBox="0 0 24 24" className={s}><circle cx="12" cy="12" r="8" fill="none" stroke="#1d72d8" strokeWidth="3.2" strokeDasharray="10 2.6" /></svg>;
    case "skillsoft": return <svg viewBox="0 0 24 24" className={s}><path d="M3 4l9 8-9 8zM12 4l9 8-9 8z" fill="#111827" /></svg>;
    case "hbr": return <svg viewBox="0 0 24 24" className={s}><path d="M4 3h16v9c0 5-4 8-8 9-4-1-8-4-8-9z" fill="#a51c30" /><text x="12" y="15" textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff">H</text></svg>;
    case "udemy": return <span className={cn(box, "font-extrabold text-[#a435f0]", small ? "text-[14px]" : "text-[16px]")}>Ʊ</span>;
    case "dalecarnegie": return <svg viewBox="0 0 24 24" className={s}><path d="M5 4l6 8-6 8h4l3-4.4 3 4.4h4l-6-8 6-8h-4l-3 4.4L9 4z" fill="#111827" /></svg>;
    case "cornerstone": return <svg viewBox="0 0 24 24" className={s}>{Array.from({ length: 8 }, (_, i) => <path key={i} d="M12 2.5l1.6 5h-3.2z" fill="#f26b21" transform={`rotate(${i * 45} 12 12)`} />)}<circle cx="12" cy="12" r="4" fill="#f26b21" /></svg>;
    case "pluralsight": return <span className={cn(box, "rounded-full bg-gradient-to-br from-[#f15b2a] to-[#e80a89]")}><span className="ml-[2px] h-0 w-0 border-y-[4px] border-l-[6px] border-y-transparent border-l-white" /></span>;
    default: {
      const initials = v.name.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
      const color = FALLBACK_COLORS[[...v.name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % FALLBACK_COLORS.length];
      return <span className={cn(box, "rounded-md font-bold text-white", small ? "text-[8.5px]" : "text-[9.5px]")} style={{ background: color }}>{initials}</span>;
    }
  }
}

/* ---------------- forms ---------------- */

const inputCls = "h-9 rounded-lg border border-slate-200 px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none";
function Field({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return <label className={cn("flex flex-col gap-1", wide && "col-span-2")}>{label}{children}</label>;
}
function NativeSelect({ value, onChange, options, labels }: { value: string; onChange: (v: string) => void; options: readonly string[]; labels?: Record<string, string> }) {
  return (
    <span className="relative block">
      <select value={value} onChange={(e) => onChange(e.target.value)} className={cn(inputCls, "w-full appearance-none bg-white pr-7")}>{options.map((o) => <option key={o} value={o}>{labels?.[o] ?? o}</option>)}</select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
    </span>
  );
}
function FormFooter({ onClose, disabled, onSave, label }: { onClose: () => void; disabled: boolean; onSave: () => void; label: string }) {
  return (
    <Footer>
      <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
      <PrimaryButton disabled={disabled} onClick={onSave}>{label}</PrimaryButton>
    </Footer>
  );
}
const vendorLabels = (vs: Vendor[]) => Object.fromEntries(vs.map((v) => [v.id, v.name]));

function VendorForm({ vendor, names, specs, onClose, onSave }: { vendor?: Vendor; names: string[]; specs: string[]; onClose: () => void; onSave: (d: Pick<Vendor, "name" | "category" | "specialization" | "contactName" | "contactEmail" | "website">) => void }) {
  const [f, setF] = useState({ name: vendor?.name ?? "", category: vendor?.category ?? ("Online Learning" as VendorCategory), specialization: vendor?.specialization ?? "", contactName: vendor?.contactName ?? "", contactEmail: vendor?.contactEmail ?? "", website: vendor?.website ?? "https://" });
  const dup = names.includes(f.name.trim().toLowerCase());
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.contactEmail.trim());
  const webOk = /^https?:\/\/[^\s.]+\.[^\s]+$/.test(f.website.trim());
  const ok = f.name.trim().length >= 2 && !dup && f.specialization.trim() && f.contactName.trim() && emailOk && webOk;
  return (
    <ModalShell title={vendor ? `Edit ${vendor.name}` : "Add vendor"} subtitle={vendor ? undefined : "New vendors start in onboarding until a contract or program begins"} onClose={onClose}>
      <datalist id="vendor-specs">{specs.map((s) => <option key={s} value={s} />)}</datalist>
      <div className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600">
        <Field label="Vendor name" wide><input value={f.name} maxLength={60} onChange={(e) => setF({ ...f, name: e.target.value })} className={inputCls} />{dup && <span className="text-[11px] text-rose-600">A vendor with this name already exists.</span>}</Field>
        <Field label="Category"><NativeSelect value={f.category} onChange={(v) => setF({ ...f, category: v as VendorCategory })} options={VENDOR_CATEGORIES} /></Field>
        <Field label="Specialization"><input list="vendor-specs" value={f.specialization} maxLength={50} onChange={(e) => setF({ ...f, specialization: e.target.value })} className={inputCls} /></Field>
        <Field label="Contact name"><input value={f.contactName} maxLength={50} onChange={(e) => setF({ ...f, contactName: e.target.value })} className={inputCls} /></Field>
        <Field label="Contact email"><input type="email" value={f.contactEmail} maxLength={80} onChange={(e) => setF({ ...f, contactEmail: e.target.value })} className={inputCls} /></Field>
        <Field label="Website" wide><input value={f.website} maxLength={100} onChange={(e) => setF({ ...f, website: e.target.value })} className={inputCls} /></Field>
      </div>
      <FormFooter onClose={onClose} disabled={!ok} label={vendor ? "Save changes" : "Add vendor"} onSave={() => onSave({ name: f.name.trim(), category: f.category, specialization: f.specialization.trim(), contactName: f.contactName.trim(), contactEmail: f.contactEmail.trim(), website: f.website.trim() })} />
    </ModalShell>
  );
}

function ContractForm({ vendors, vendorId, onClose, onSave }: { vendors: Vendor[]; vendorId?: string; onClose: () => void; onSave: (c: Omit<VendorContract, "id" | "signedAt" | "terminatedAt">) => void }) {
  const first = vendorId ?? vendors[0]?.id ?? "";
  const [f, setF] = useState({ vendorId: first, title: "", start: toInput(VENDOR_NOW), end: toInput(addYear(VENDOR_NOW) - DAY_MS), value: "", autoRenew: true });
  const name = vendors.find((v) => v.id === f.vendorId)?.name ?? "";
  const start = f.start ? fromInput(f.start) : NaN;
  const end = f.end ? fromInput(f.end) : NaN;
  const n = Number(f.value);
  const ok = f.vendorId && end > start && end > VENDOR_NOW && n > 0 && n <= 10_000_000;
  return (
    <ModalShell title="Create contract" subtitle="Signing a contract activates an onboarding vendor" onClose={onClose}>
      <div className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600">
        <Field label="Vendor" wide><NativeSelect value={f.vendorId} onChange={(v) => setF({ ...f, vendorId: v })} options={vendors.map((v) => v.id)} labels={vendorLabels(vendors)} /></Field>
        <Field label="Title (optional)" wide><input value={f.title} maxLength={80} placeholder={`${name} ${f.start.slice(0, 4)} agreement`} onChange={(e) => setF({ ...f, title: e.target.value })} className={inputCls} /></Field>
        <Field label="Start date"><input type="date" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} className={inputCls} /></Field>
        <Field label="End date"><input type="date" value={f.end} min={f.start} onChange={(e) => setF({ ...f, end: e.target.value })} className={inputCls} /></Field>
        <Field label="Contract value ($)"><input type="number" min={1} value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} className={inputCls} /></Field>
        <label className="flex items-center gap-2 self-end pb-2"><input type="checkbox" checked={f.autoRenew} onChange={(e) => setF({ ...f, autoRenew: e.target.checked })} className="h-3.5 w-3.5 accent-[#1a5cff]" />Auto-renew</label>
      </div>
      {f.end && f.start && !(end > start) && <p className="mt-2 text-[11.5px] text-rose-600">End date must be after the start date.</p>}
      <FormFooter onClose={onClose} disabled={!ok} label="Create contract" onSave={() => onSave({ vendorId: f.vendorId, title: f.title.trim() || `${name} ${f.start.slice(0, 4)} agreement`, start, end, value: Math.round(n), autoRenew: f.autoRenew })} />
    </ModalShell>
  );
}

function ProgramForm({ vendors, vendorId, onClose, onSave }: { vendors: Vendor[]; vendorId?: string; onClose: () => void; onSave: (vendorId: string, title: string, learners: number) => void }) {
  const [v, setV] = useState(vendorId ?? vendors[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [learners, setLearners] = useState("");
  const n = Number(learners);
  return (
    <ModalShell title="Add program" subtitle="Starts today and counts toward Programs Delivered" onClose={onClose}>
      <div className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600">
        <Field label="Vendor" wide><NativeSelect value={v} onChange={setV} options={vendors.map((x) => x.id)} labels={vendorLabels(vendors)} /></Field>
        <Field label="Program title"><input value={title} maxLength={70} onChange={(e) => setTitle(e.target.value)} className={inputCls} /></Field>
        <Field label="Enrolled learners"><input type="number" min={1} max={5000} value={learners} onChange={(e) => setLearners(e.target.value)} className={inputCls} /></Field>
      </div>
      <FormFooter onClose={onClose} disabled={!v || title.trim().length < 3 || !(n >= 1 && n <= 5000 && Number.isInteger(n))} label="Add program" onSave={() => onSave(v, title.trim(), n)} />
    </ModalShell>
  );
}

function ReviewForm({ vendors, vendorId, onClose, onSave }: { vendors: Vendor[]; vendorId?: string; onClose: () => void; onSave: (vendorId: string, rating: number, comment: string) => void }) {
  const [v, setV] = useState(vendorId ?? vendors[0]?.id ?? "");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  return (
    <ModalShell title="Rate vendor performance" subtitle="Feeds the vendor's 12-month rating" onClose={onClose}>
      <div className="flex flex-col gap-3 text-xs font-medium text-slate-600">
        <Field label="Vendor"><NativeSelect value={v} onChange={setV} options={vendors.map((x) => x.id)} labels={vendorLabels(vendors)} /></Field>
        <div className="flex flex-col gap-1">Rating<div className="flex gap-1">{[1, 2, 3, 4, 5].map((k) => <button key={k} type="button" aria-label={`${k} star${k > 1 ? "s" : ""}`} onClick={() => setRating(k)}><Star className={cn("h-7 w-7", k <= rating ? "fill-[#f59e0b] text-[#f59e0b]" : "text-slate-300")} /></button>)}</div></div>
        <Field label="Comment"><textarea value={comment} maxLength={300} rows={3} onChange={(e) => setComment(e.target.value)} className="rounded-lg border border-slate-200 px-2.5 py-2 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none" /></Field>
      </div>
      <FormFooter onClose={onClose} disabled={!v || !rating || comment.trim().length < 3} label="Save review" onSave={() => onSave(v, rating, comment.trim())} />
    </ModalShell>
  );
}

function SpendForm({ vendors, vendorId, onClose, onSave }: { vendors: Vendor[]; vendorId?: string; onClose: () => void; onSave: (vendorId: string, amount: number, description: string) => void }) {
  const [v, setV] = useState(vendorId ?? vendors[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [desc, setDesc] = useState("Invoice — program delivery");
  const n = Number(amount);
  return (
    <ModalShell title="Log vendor spend" subtitle="Recorded today in the spend snapshot" onClose={onClose}>
      <div className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-600">
        <Field label="Vendor" wide><NativeSelect value={v} onChange={setV} options={vendors.map((x) => x.id)} labels={vendorLabels(vendors)} /></Field>
        <Field label="Amount ($)"><input type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} className={inputCls} /></Field>
        <Field label="Description"><input value={desc} maxLength={80} onChange={(e) => setDesc(e.target.value)} className={inputCls} /></Field>
      </div>
      <FormFooter onClose={onClose} disabled={!v || !(n > 0 && n <= 1_000_000) || !desc.trim()} label="Log spend" onSave={() => onSave(v, Math.round(n), desc.trim())} />
    </ModalShell>
  );
}
