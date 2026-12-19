"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BarChart3,
  Bell,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  Eye,
  FileText,
  PlusCircle,
  RefreshCw,
  Repeat,
  Search,
  Users,
  Wallet,
  X,
  XCircle,
  MoreHorizontal,
  Receipt,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { cn } from "@/lib/utils";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import {
  BILLING_NOW,
  BILLING_PLANS,
  DAY_MS,
  INVOICE_TERMS_DAYS,
  PLAN_COLORS,
  monthlyValue,
  nextBillingDate,
  RETRY_AFTER_DAYS,
  type BillingOrg,
  type BillingPlan,
  type Invoice,
  type InvoiceStatus,
  type RenewalStatus,
  type Transaction,
} from "@/lib/data/platformBilling";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pad = (n: number) => String(n).padStart(2, "0");
const startOfDay = (ms: number) => { const x = new Date(ms); return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); };
const monthStart = (ms: number, offset = 0) => { const x = new Date(ms); return new Date(x.getFullYear(), x.getMonth() + offset, 1).getTime(); };
const fmtDate = (ms: number) => { const x = new Date(ms); return `${MONTHS[x.getMonth()]} ${x.getDate()}, ${x.getFullYear()}`; };
const fmtMonth = (ms: number) => MONTHS[new Date(ms).getMonth()];
function fmtDateTime(ms: number) {
  const x = new Date(ms);
  const h = x.getHours() % 12 || 12;
  return `${fmtDate(ms)} ${pad(h)}:${pad(x.getMinutes())} ${x.getHours() < 12 ? "AM" : "PM"}`;
}
const toInput = (ms: number) => { const x = new Date(ms); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; };
const fromInput = (v: string) => { const [y, m, dd] = v.split("-").map(Number); return new Date(y, m - 1, dd).getTime(); };
const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
function compactMoney(n: number) {
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(2).replace(/0$/, "")}M`;
  if (Math.abs(n) >= 10_000) return `$${Math.round(n / 1000)}K`;
  return money(n);
}
function relTime(ms: number, now: number) {
  const mins = Math.floor(Math.max(0, now - ms) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const dd = Math.floor(h / 24);
  return `${dd} day${dd === 1 ? "" : "s"} ago`;
}
function downloadFile(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
const csv = (rows: (string | number)[][]) => rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
const pct = (cur: number, prev: number) => (prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null);

const ORG_TONES = ["bg-violet-500", "bg-sky-500", "bg-emerald-500", "bg-indigo-500", "bg-rose-500", "bg-teal-500", "bg-amber-500", "bg-blue-600"];
const orgTone = (id: string) => ORG_TONES[parseInt(id.replace(/\D/g, ""), 10) % ORG_TONES.length];

const STATUS_STYLE: Record<InvoiceStatus, string> = {
  Paid: "bg-[#dcfce7] text-[#15803d]",
  Pending: "bg-[#fef3c7] text-[#b45309]",
  Failed: "bg-[#ffe4e6] text-[#e11d48]",
  Overdue: "bg-[#ffe4e6] text-[#e11d48]",
};
const RENEWAL_STYLE: Record<RenewalStatus, string> = {
  "Auto-renew": "bg-[#dcfce7] text-[#15803d]",
  Manual: "bg-slate-100 text-slate-600",
  "At risk": "bg-[#ffe4e6] text-[#e11d48]",
};
const TXN_STYLE = { Success: STATUS_STYLE.Paid, Pending: STATUS_STYLE.Pending, Failed: STATUS_STYLE.Failed };

function invoiceStatus(inv: Invoice, now: number): InvoiceStatus {
  if (inv.state === "Paid") return "Paid";
  if (inv.state === "Failed") return "Failed";
  if (inv.state === "Processing") return "Pending";
  return now > inv.due ? "Overdue" : "Pending";
}

/* ------------------------------------------------------------------ */
/* Filters                                                             */
/* ------------------------------------------------------------------ */

type RangePreset = "this-month" | "last-month" | "3m" | "6m" | "ytd" | "custom";
interface DateRange { preset: RangePreset; from: number; to: number }
const PRESET_LABEL: Record<RangePreset, string> = {
  "this-month": "This month",
  "last-month": "Last month",
  "3m": "Last 3 months",
  "6m": "Last 6 months",
  ytd: "Year to date",
  custom: "Custom range",
};
const LAST_DAY = startOfDay(BILLING_NOW);
function presetRange(p: Exclude<RangePreset, "custom">): DateRange {
  switch (p) {
    case "this-month": return { preset: p, from: monthStart(LAST_DAY), to: LAST_DAY };
    case "last-month": return { preset: p, from: monthStart(LAST_DAY, -1), to: monthStart(LAST_DAY) - DAY_MS };
    case "3m": return { preset: p, from: monthStart(LAST_DAY, -2), to: LAST_DAY };
    case "6m": return { preset: p, from: monthStart(LAST_DAY, -5), to: LAST_DAY };
    case "ytd": return { preset: p, from: new Date(new Date(LAST_DAY).getFullYear(), 0, 1).getTime(), to: LAST_DAY };
  }
}

type SortKey = "default" | "name" | "amount" | "next";

const ALL_PLANS = "All Plans";
const ALL_ORGS = "All Organizations";
const ALL_PAY = "All Payment Statuses";
const ALL_RENEW = "All Renewal Statuses";
const PLAN_PERIODS: Record<string, number> = { "This month": 1, "Last 3 months": 3, "Last 6 months": 6, "Last 12 months": 12 };


type ModalState =
  | { kind: "invoice"; orgId?: string }
  | { kind: "org"; orgId: string }
  | { kind: "invoices" }
  | { kind: "outstanding" }
  | { kind: "renewals" }
  | { kind: "transactions" }
  | null;

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */

export function PlatformBillingScreen() {
  const [orgs, setOrgs, orgsStatus] = usePlatformCollection<BillingOrg>("billing.orgs");
  const [invoices, setInvoices, invoicesStatus] = usePlatformCollection<Invoice>("billing.invoices");
  const [txns, setTxns, txnsStatus] = usePlatformCollection<Transaction>("billing.transactions");
  const [reminderList, setReminderList, remindersStatus] = usePlatformCollection<{ id: string; time: number }>("billing.reminders");
  const dataStatus = combineStatus(orgsStatus, invoicesStatus, txnsStatus, remindersStatus);
  const reminders = useMemo(() => Object.fromEntries(reminderList.map((r) => [r.id, r.time])) as Record<string, number>, [reminderList]);
  const clock = useRef(0);
  const [now, setNow] = useState(BILLING_NOW);

  const [range, setRange] = useState<DateRange>(() => presetRange("this-month"));
  const [plan, setPlan] = useState(ALL_PLANS);
  const [orgFilter, setOrgFilter] = useState(ALL_ORGS);
  const [payFilter, setPayFilter] = useState(ALL_PAY);
  const [renewFilter, setRenewFilter] = useState(ALL_RENEW);
  const [orgSearch, setOrgSearch] = useState("");
  const [txnSearch, setTxnSearch] = useState("");
  const [planPeriod, setPlanPeriod] = useState("Last 6 months");
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({ key: "default", dir: "asc" });
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());

  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>(null);
  const [toast, setToast] = useState<{ text: string; tone?: "error" } | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!openMenu) return;
    const onDown = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest("[data-menu]");
      if (!el || el.getAttribute("data-menu") !== openMenu) setOpenMenu(null);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [openMenu]);

  useEffect(() => {
    setPage(1);
    setSelected(new Set());
  }, [plan, orgFilter, payFilter, renewFilter, orgSearch, perPage, sort]);

  const tick = () => {
    clock.current += 60_000;
    const t = BILLING_NOW + clock.current;
    setNow(t);
    return t;
  };
  const notify = (text: string, tone?: "error") => setToast({ text, tone });
  const scrollToTable = () => requestAnimationFrame(() => tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));

  /* ---------------- per-org state ---------------- */

  const orgStatus = useMemo(() => {
    const map = new Map<string, InvoiceStatus>();
    const outstanding = new Map<string, { amount: number; oldestDue: number | null }>();
    for (const inv of invoices) {
      // invoices are newest-first: the first one seen is the latest
      if (!map.has(inv.orgId)) map.set(inv.orgId, invoiceStatus(inv, now));
      // a processing transfer is already on its way, so it does not count as outstanding
      if (inv.state === "Failed" || inv.state === "Unpaid") {
        const cur = outstanding.get(inv.orgId) ?? { amount: 0, oldestDue: null };
        cur.amount += inv.amount;
        cur.oldestDue = cur.oldestDue === null ? inv.due : Math.min(cur.oldestDue, inv.due);
        outstanding.set(inv.orgId, cur);
      }
    }
    return { status: (id: string) => map.get(id) ?? "Paid", outstanding };
  }, [invoices, now]);

  /* ---------------- filtering ---------------- */

  const orgMatches = useMemo(
    () => (o: BillingOrg) =>
      (plan === ALL_PLANS || o.plan === plan) &&
      (orgFilter === ALL_ORGS || o.name === orgFilter) &&
      (payFilter === ALL_PAY || orgStatus.status(o.id) === payFilter) &&
      (renewFilter === ALL_RENEW || o.renewal === renewFilter),
    [plan, orgFilter, payFilter, renewFilter, orgStatus],
  );
  const fOrgs = useMemo(() => orgs.filter(orgMatches), [orgs, orgMatches]);
  const fIds = useMemo(() => new Set(fOrgs.map((o) => o.id)), [fOrgs]);
  const orgById = useMemo(() => new Map(orgs.map((o) => [o.id, o])), [orgs]);

  const rangeEnd = range.to + DAY_MS;
  const rangeLen = rangeEnd - range.from;
  const fTxns = useMemo(() => txns.filter((t) => fIds.has(t.orgId)), [txns, fIds]);
  const fInvoices = useMemo(() => invoices.filter((i) => fIds.has(i.orgId)), [invoices, fIds]);

  /* ---------------- metrics ---------------- */

  const endMonth = monthStart(range.to);
  const mrrAt = useMemo(
    () => (mStart: number) => {
      const mEnd = Math.min(monthStart(mStart, 1), now) ;
      return fOrgs.reduce((s, o) => (o.since < mEnd ? s + monthlyValue(o) : s), 0);
    },
    [fOrgs, now],
  );
  const activeAt = (mStart: number) => fOrgs.filter((o) => o.since < Math.min(monthStart(mStart, 1), now)).length;

  const mrr = mrrAt(endMonth);
  const mrrPrev = mrrAt(monthStart(endMonth, -1));
  const arrPrev = mrrAt(monthStart(endMonth, -12)) * 12;
  const activeNow = activeAt(endMonth);
  const activePrev = activeAt(monthStart(endMonth, -1));
  const paidOrgs = fOrgs.filter((o) => o.since < rangeEnd && ["Paid", "Pending"].includes(orgStatus.status(o.id))).length;

  const inWindow = (t: number, from: number, to: number) => t >= from && t < to;
  const pendingInv = (from: number, to: number) => fInvoices.filter((i) => inWindow(i.issued, from, to) && i.state === "Unpaid").length;
  const failedPay = (from: number, to: number) => fTxns.filter((t) => inWindow(t.time, from, to) && t.status === "Failed").length;

  const trendMonths = useMemo(() => Array.from({ length: 7 }, (_, i) => monthStart(endMonth, i - 6)), [endMonth]);
  const trendSeries = trendMonths.map((m) => mrrAt(m));

  const planWindowStart = monthStart(endMonth, -(PLAN_PERIODS[planPeriod] - 1));
  const revenueByPlan = useMemo(() => {
    const totals = new Map<BillingPlan, number>();
    for (const t of fTxns) {
      if (t.status !== "Success" || t.time < planWindowStart || t.time >= rangeEnd) continue;
      const p = orgById.get(t.orgId)!.plan;
      totals.set(p, (totals.get(p) ?? 0) + t.amount);
    }
    const total = Array.from(totals.values()).reduce((a, b) => a + b, 0);
    return { total, rows: BILLING_PLANS.map((p) => ({ plan: p, value: totals.get(p) ?? 0, percent: total ? ((totals.get(p) ?? 0) / total) * 100 : 0 })) };
  }, [fTxns, planWindowStart, rangeEnd, orgById]);

  const collections = useMemo(() => {
    const rows = trendMonths.map((m) => {
      const mEnd = monthStart(m, 1);
      let collected = 0;
      let outstanding = 0;
      for (const inv of fInvoices) {
        if (inv.issued < m || inv.issued >= mEnd) continue;
        if (inv.state === "Paid") collected += inv.amount;
        else outstanding += inv.amount;
      }
      return { month: m, collected, outstanding };
    });
    const collected = rows.reduce((s, r) => s + r.collected, 0);
    const outstanding = rows.reduce((s, r) => s + r.outstanding, 0);
    return { rows, collected, outstanding };
  }, [trendMonths, fInvoices]);

  /* ---------------- lists ---------------- */

  const activity = useMemo(() => {
    type Ev = { id: string; time: number; kind: "invoice" | "paid" | "failed"; title: string; org: BillingOrg; amount: number };
    const ev: Ev[] = [];
    for (const inv of fInvoices) if (inv.issued < rangeEnd) ev.push({ id: `i-${inv.id}`, time: inv.issued, kind: "invoice", title: `Invoice #${inv.id}`, org: orgById.get(inv.orgId)!, amount: inv.amount });
    for (const t of fTxns) {
      if (t.time >= rangeEnd || t.status === "Pending") continue;
      ev.push({ id: `t-${t.id}`, time: t.time, kind: t.status === "Success" ? "paid" : "failed", title: t.status === "Success" ? "Payment received" : "Payment failed", org: orgById.get(t.orgId)!, amount: t.amount });
    }
    return ev.sort((a, b) => b.time - a.time).slice(0, 5);
  }, [fInvoices, fTxns, rangeEnd, orgById]);

  const outstandingRows = useMemo(
    () =>
      fOrgs
        .map((o) => ({ org: o, ...(orgStatus.outstanding.get(o.id) ?? { amount: 0, oldestDue: null }) }))
        .filter((r) => r.amount > 0)
        .map((r) => ({ ...r, days: Math.round(((r.oldestDue ?? now) - now) / DAY_MS) }))
        .sort((a, b) => b.amount - a.amount),
    [fOrgs, orgStatus, now],
  );

  const renewals = useMemo(
    () =>
      fOrgs
        .map((o) => {
          const s = new Date(o.since);
          let r = new Date(new Date(now).getFullYear(), s.getMonth(), s.getDate()).getTime();
          if (r <= now) r = new Date(new Date(now).getFullYear() + 1, s.getMonth(), s.getDate()).getTime();
          return { org: o, date: r, days: Math.ceil((r - now) / DAY_MS) };
        })
        .sort((a, b) => a.date - b.date),
    [fOrgs, now],
  );

  const tableRows = useMemo(() => {
    const q = orgSearch.trim().toLowerCase();
    const rows = fOrgs
      .filter((o) => !q || `${o.name} ${o.plan} ${o.email}`.toLowerCase().includes(q))
      .map((o) => {
        const status = orgStatus.status(o.id);
        // failed payments are retried shortly; everyone else is invoiced on their schedule
        const next = status === "Failed" ? startOfDay(now) + RETRY_AFTER_DAYS * DAY_MS + 9 * 3600_000 : nextBillingDate(o, now);
        return { org: o, status, next };
      });
    const dir = sort.dir === "asc" ? 1 : -1;
    if (sort.key === "default") return rows;
    rows.sort((a, b) =>
      sort.key === "name" ? a.org.name.localeCompare(b.org.name) * dir : sort.key === "amount" ? (a.org.amount - b.org.amount) * dir : (a.next - b.next) * dir,
    );
    return rows;
  }, [fOrgs, orgSearch, orgStatus, now, sort]);

  const totalPages = Math.max(1, Math.ceil(tableRows.length / perPage));
  const safePage = Math.min(page, totalPages);
  const pageRows = tableRows.slice((safePage - 1) * perPage, safePage * perPage);

  const recentTxns = useMemo(() => {
    const q = txnSearch.trim().toLowerCase();
    return fTxns.filter(
      (t) => t.time >= range.from && t.time < rangeEnd && (!q || `${t.id} ${t.invoiceId} ${orgById.get(t.orgId)!.name} ${t.description}`.toLowerCase().includes(q)),
    );
  }, [fTxns, txnSearch, range.from, rangeEnd, orgById]);

  const rangeLabel = range.from === range.to ? fmtDate(range.from) : `${fmtDate(range.from)} - ${fmtDate(range.to)}`;
  const periodHelper = range.preset === "this-month" || range.preset === "last-month" ? "vs. last month" : `vs. previous ${Math.round(rangeLen / DAY_MS)} days`;
  const hasFilters = plan !== ALL_PLANS || orgFilter !== ALL_ORGS || payFilter !== ALL_PAY || renewFilter !== ALL_RENEW || orgSearch !== "" || range.preset !== "this-month";

  /* ---------------- actions ---------------- */

  function resetFilters() {
    setPlan(ALL_PLANS);
    setOrgFilter(ALL_ORGS);
    setPayFilter(ALL_PAY);
    setRenewFilter(ALL_RENEW);
    setOrgSearch("");
    setRange(presetRange("this-month"));
  }

  function addTxn(t: Omit<Transaction, "id">) {
    setTxns((prev) => {
      const max = prev.reduce((m, x) => Math.max(m, parseInt(x.id.slice(-4), 10)), 8000);
      return [{ ...t, id: `TXN-2024-${max + 1}` }, ...prev];
    });
  }

  function recordPayment(orgId: string, retry = false) {
    const open = invoices.filter((i) => i.orgId === orgId && i.state !== "Paid");
    const org = orgById.get(orgId)!;
    if (!open.length) {
      notify(`${org.name} has no outstanding invoices.`);
      return;
    }
    const t = tick();
    setInvoices((prev) => prev.map((i) => (i.orgId === orgId && i.state !== "Paid" ? { ...i, state: "Paid", paidAt: t } : i)));
    // a transfer that was already processing clears instead of creating a second transaction
    const processing = new Set(open.filter((i) => i.state === "Processing").map((i) => i.id));
    if (processing.size) setTxns((prev) => prev.map((x) => (processing.has(x.invoiceId) && x.status === "Pending" ? { ...x, status: "Success", time: t, method: "Bank Transfer" } : x)));
    open.filter((i) => !processing.has(i.id)).forEach((inv, k) =>
      addTxn({ orgId, invoiceId: inv.id, time: t + k, amount: inv.amount, description: retry ? "Payment retry" : inv.description, status: "Success", method: org.method === "—" ? "Bank Transfer" : org.method }),
    );
    if (org.renewal === "At risk") setOrgs((prev) => prev.map((o) => (o.id === orgId ? { ...o, renewal: "Auto-renew" } : o)));
    const total = open.reduce((s, i) => s + i.amount, 0);
    notify(`${retry ? "Payment retry succeeded" : "Payment recorded"}: ${money(total)} from ${org.name}.`);
  }

  function sendReminder(orgIds: string[]) {
    const t = tick();
    setReminderList((prev) => [...prev.filter((r) => !orgIds.includes(r.id)), ...orgIds.map((id) => ({ id, time: t }))]);
    notify(orgIds.length === 1 ? `Payment reminder sent to ${orgById.get(orgIds[0])!.email}.` : `Payment reminders sent to ${orgIds.length} organizations.`);
  }

  function toggleAutoRenew(orgId: string) {
    const org = orgById.get(orgId)!;
    const next: RenewalStatus = org.renewal === "Auto-renew" ? "Manual" : "Auto-renew";
    setOrgs((prev) => prev.map((o) => (o.id === orgId ? { ...o, renewal: next } : o)));
    notify(`${org.name} set to ${next === "Auto-renew" ? "auto-renew" : "manual renewal"}.`);
  }

  function createInvoice(data: { orgId: string; description: string; amount: number; dueDays: number }) {
    const t = tick();
    const max = invoices.reduce((m, i) => Math.max(m, parseInt(i.id.slice(-4), 10)), 1000);
    const inv: Invoice = { id: `INV-2024-${max + 1}`, orgId: data.orgId, issued: t, due: t + data.dueDays * DAY_MS, amount: data.amount, description: data.description, state: "Unpaid", paidAt: null };
    setInvoices((prev) => [inv, ...prev]);
    setModal(null);
    notify(`Invoice #${inv.id} for ${money(inv.amount)} sent to ${orgById.get(data.orgId)!.name}.`);
  }

  function exportCsv() {
    if (!tableRows.length) {
      notify("Nothing to export — no organizations match the filters.", "error");
      return;
    }
    const rows = tableRows.map(({ org, status, next }) => {
      const out = orgStatus.outstanding.get(org.id)?.amount ?? 0;
      const collected = fTxns.filter((t) => t.orgId === org.id && t.status === "Success" && t.time >= range.from && t.time < rangeEnd).reduce((s, t) => s + t.amount, 0);
      return [org.name, org.plan, org.cycle, org.amount, Math.round(monthlyValue(org)), status, fmtDate(next), org.renewal, out, collected];
    });
    downloadFile(
      `billing_${toInput(range.from)}_to_${toInput(range.to)}.csv`,
      csv([["Organization", "Plan", "Billing Cycle", "Amount", "MRR", "Payment Status", "Next Invoice", "Renewal Status", "Outstanding", `Collected (${rangeLabel})`], ...rows]),
      "text/csv;charset=utf-8",
    );
    notify(`Exported ${tableRows.length} organizations to CSV.`);
  }

  function downloadInvoice(inv: Invoice) {
    const org = orgById.get(inv.orgId)!;
    downloadFile(
      `${inv.id}.txt`,
      [
        `PROSHIKHON — INVOICE ${inv.id}`,
        "",
        `Bill to:   ${org.name} <${org.email}>`,
        `Plan:      ${org.plan} (${org.cycle})`,
        `Issued:    ${fmtDate(inv.issued)}`,
        `Due:       ${fmtDate(inv.due)}`,
        `Item:      ${inv.description}`,
        `Amount:    ${money(inv.amount)}`,
        `Status:    ${invoiceStatus(inv, now)}${inv.paidAt ? ` (paid ${fmtDate(inv.paidAt)})` : ""}`,
      ].join("\n"),
      "text/plain",
    );
  }

  const selectedIds = Array.from(selected);

  /* ---------------- render ---------------- */

  if (dataStatus !== "ready") {
    return (
      <AppShell
        screenLabel="Screen 15"
        searchPlaceholder="Search organizations, users, sessions, or anything..."
        navVariant="platform"
        showHeaderTitle={false}
        sidebarFooter={["Better learning for a brighter tomorrow.", "Proshikhon powers organizations to learn, grow and perform."]}
        user={{ name: "Platform Admin", org: "Super Administrator", avatarUrl: "/images/platform-admin-avatar.png" }}
        notificationCount={8}
      >
        <PlatformDataState status={dataStatus} />
      </AppShell>
    );
  }

  return (
    <AppShell
      screenLabel="Screen 15"
      searchPlaceholder="Search organizations, users, sessions, or anything..."
      navVariant="platform"
      showHeaderTitle={false}
      sidebarFooter={["Better learning for a brighter tomorrow.", "Proshikhon powers organizations to learn, grow and perform."]}
      user={{ name: "Platform Admin", org: "Super Administrator", avatarUrl: "/images/platform-admin-avatar.png" }}
      notificationCount={8}
    >
      {/* HERO */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-stretch lg:justify-between">
        <div className="pt-1">
          <p className="text-[13px] font-medium text-[#33476b]">Platform Admin — Screen 15</p>
          <h1 className="mt-1.5 text-[30px] font-extrabold leading-tight tracking-[-0.02em] text-[#0a1636]">Billing &amp; Revenue</h1>
          <p className="mt-1 text-sm text-[#33476b]">Monitor subscriptions, invoices, collections, and platform revenue across all organizations.</p>
        </div>
        <div className="relative min-h-[96px] w-full overflow-hidden rounded-2xl border border-[#dce9fd] bg-[linear-gradient(90deg,#e6f0ff_0%,#eaf3ff_45%,#dbeafe_100%)] px-6 py-4 lg:max-w-[575px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/studio-hero-blank.jpg" alt="" aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 h-full w-[70%] select-none object-cover object-[42%_100%]"
            style={{ filter: "saturate(0.62) brightness(1.08)", WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 45%)", maskImage: "linear-gradient(to right, transparent 0%, black 45%)" }} />
          <div className="relative z-10">
            <p className="text-[17px] font-bold leading-snug text-[#1a5cff]">Smarter revenue.<br />Stronger growth.</p>
            <p className="mt-1.5 text-xs text-[#33476b]">People. Platforms. Progress. Together.</p>
          </div>
        </div>
      </section>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi label="Monthly Recurring Revenue" icon={<Database className="h-5 w-5" />} value={money(mrr)} trend={pct(mrr, mrrPrev)} helper="vs. last month"
          onClick={() => { setPayFilter(ALL_PAY); scrollToTable(); }} />
        <Kpi label="Annual Recurring Revenue" icon={<BarChart3 className="h-5 w-5" />} value={compactMoney(mrr * 12)} trend={pct(mrr * 12, arrPrev)} helper="vs. last year"
          onClick={() => setRange(presetRange("ytd"))} />
        <Kpi label="Paid Organizations" icon={<Users className="h-5 w-5" />} value={String(paidOrgs)} trend={paidOrgs ? pct(paidOrgs, activePrev) : null} helper="vs. last month" active={payFilter === "Paid"}
          onClick={() => { setPayFilter((p) => (p === "Paid" ? ALL_PAY : "Paid")); scrollToTable(); }} />
        <Kpi label="Pending Invoices" icon={<FileText className="h-5 w-5" />} value={String(pendingInv(range.from, rangeEnd))} trend={pct(pendingInv(range.from, rangeEnd), pendingInv(range.from - rangeLen, range.from))} helper={periodHelper} lowerIsBetter
          active={payFilter === "Pending"} onClick={() => { setPayFilter((p) => (p === "Pending" ? ALL_PAY : "Pending")); scrollToTable(); }} />
        <Kpi label="Failed Payments" icon={<AlertTriangle className="h-5 w-5" />} iconClass="bg-[#fff1f2] text-[#e11d48]" value={String(failedPay(range.from, rangeEnd))} trend={pct(failedPay(range.from, rangeEnd), failedPay(range.from - rangeLen, range.from))} helper={periodHelper} lowerIsBetter
          active={payFilter === "Failed"} onClick={() => { setPayFilter((p) => (p === "Failed" ? ALL_PAY : "Failed")); scrollToTable(); }} />
        <Kpi label="Average Revenue per Org" icon={<Wallet className="h-5 w-5" />} value={money(activeNow ? mrr / activeNow : 0)} trend={pct(activeNow ? mrr / activeNow : 0, activePrev ? mrrPrev / activePrev : 0)} helper="vs. last month"
          onClick={() => { setSort({ key: "amount", dir: "desc" }); scrollToTable(); }} />
      </div>

      <div className="grid grid-cols-1 gap-4 min-[1400px]:grid-cols-[minmax(0,1fr)_310px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* REVENUE ANALYTICS */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <h2 className="mb-3 text-[16px] font-bold text-[#0f1b3d]">Revenue Analytics</h2>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <DateRangePicker range={range} label={rangeLabel} open={openMenu === "date"} onToggle={() => setOpenMenu((m) => (m === "date" ? null : "date"))} onApply={(r) => { setRange(r); setOpenMenu(null); }} />
              <Select value={plan} onChange={setPlan} options={[ALL_PLANS, ...BILLING_PLANS]} ariaLabel="Plan" className="w-[118px]" />
              <Select value={orgFilter} onChange={setOrgFilter} options={[ALL_ORGS, ...orgs.map((o) => o.name).sort()]} ariaLabel="Organization" className="min-w-[120px] flex-1" />
              <button type="button" onClick={exportCsv} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-[12.5px] font-medium text-[#0f1b3d] hover:bg-slate-50"><Download className="h-4 w-4" />Export</button>
              <button type="button" onClick={() => setModal({ kind: "invoice", orgId: orgFilter !== ALL_ORGS ? orgs.find((o) => o.name === orgFilter)?.id : undefined })}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1a5cff] px-3.5 text-[12.5px] font-semibold text-white hover:bg-[#1450e6]"><PlusCircle className="h-4 w-4" />Create Invoice</button>
            </div>
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.15fr_1fr_1.1fr]">
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-[13px] font-bold text-[#0f1b3d]">Monthly Revenue Trend</p>
                <p className="mt-0.5 flex items-center gap-2 text-[12px] text-slate-600">
                  Total Revenue <span className="text-[17px] font-extrabold text-[#0f1b3d]">{money(mrr)}</span>
                  <Trend v={pct(mrr, mrrPrev)} />
                </p>
                <LineChart labels={trendMonths.map(fmtMonth)} values={trendSeries} onPick={(i) => setRange({ preset: "custom", from: trendMonths[i], to: Math.min(monthStart(trendMonths[i], 1) - DAY_MS, LAST_DAY) })} />
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13px] font-bold text-[#0f1b3d]">Revenue by Plan</p>
                  <Select value={planPeriod} onChange={setPlanPeriod} options={Object.keys(PLAN_PERIODS)} ariaLabel="Revenue by plan period" className="w-[118px]" small />
                </div>
                <PlanDonut total={revenueByPlan.total} rows={revenueByPlan.rows} active={plan === ALL_PLANS ? null : (plan as BillingPlan)} onSelect={(p) => setPlan((cur) => (cur === p ? ALL_PLANS : p))} />
              </div>
              <div className="rounded-xl border border-slate-100 p-3">
                <p className="text-[13px] font-bold text-[#0f1b3d]">Collections vs Outstanding</p>
                <div className="mt-1 flex gap-3 text-[11px] text-slate-600">
                  <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500" />Collected</span>
                  <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-sky-300" />Outstanding</span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => { setPayFilter("Paid"); scrollToTable(); }} className="rounded-lg bg-[#ecfdf3] px-2 py-1.5 text-center hover:bg-[#dcfce7]">
                    <span className="block text-[15px] font-extrabold text-[#15803d]">{compactMoney(collections.collected)}</span>
                    <span className="block text-[10.5px] text-[#15803d]">Collected ({Math.round((collections.collected / Math.max(1, collections.collected + collections.outstanding)) * 100)}%)</span>
                  </button>
                  <button type="button" onClick={() => setModal({ kind: "outstanding" })} className="rounded-lg bg-[#eff6ff] px-2 py-1.5 text-center hover:bg-[#dbeafe]">
                    <span className="block text-[15px] font-extrabold text-[#1d4ed8]">{compactMoney(collections.outstanding)}</span>
                    <span className="block text-[10.5px] text-[#1d4ed8]">Outstanding ({Math.round((collections.outstanding / Math.max(1, collections.collected + collections.outstanding)) * 100)}%)</span>
                  </button>
                </div>
                <BarChart rows={collections.rows} />
              </div>
            </div>
          </section>

          {/* ORG BILLING OVERVIEW */}
          <section ref={tableRef} className="scroll-mt-5 rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="flex flex-col gap-3 p-4 pb-3">
              <h2 className="text-[16px] font-bold text-[#0f1b3d]">Organization Billing Overview</h2>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[170px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input type="search" value={orgSearch} onChange={(e) => setOrgSearch(e.target.value)} placeholder="Search organizations..."
                    className="h-9 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-[12.5px] placeholder:text-slate-400 focus:border-[#1a5cff] focus:outline-none" />
                </div>
                <Select value={plan} onChange={setPlan} options={[ALL_PLANS, ...BILLING_PLANS]} ariaLabel="Table plan filter" className="w-[130px]" />
                <Select value={payFilter} onChange={setPayFilter} options={[ALL_PAY, "Paid", "Pending", "Failed", "Overdue"]} ariaLabel="Payment status" className="w-[168px]" />
                <Select value={renewFilter} onChange={setRenewFilter} options={[ALL_RENEW, "Auto-renew", "Manual", "At risk"]} ariaLabel="Renewal status" className="w-[168px]" />
                <button type="button" disabled={!hasFilters} onClick={() => { resetFilters(); notify("Filters reset."); }} className="h-9 rounded-lg bg-[#eef4ff] px-4 text-[12.5px] font-semibold text-[#1a5cff] hover:bg-[#e0ebff] disabled:opacity-60">Reset</button>
              </div>
              {selected.size > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[#f5f8ff] px-3 py-2 text-[12px]">
                  <span className="font-semibold text-[#0f1b3d]">{selected.size} selected</span>
                  <SmallButton icon={<Bell className="h-3.5 w-3.5" />} onClick={() => sendReminder(selectedIds)}>Send reminders</SmallButton>
                  <SmallButton icon={<Download className="h-3.5 w-3.5" />} onClick={() => {
                    const rows = tableRows.filter((r) => selected.has(r.org.id)).map(({ org, status, next }) => [org.name, org.plan, org.cycle, org.amount, status, fmtDate(next), org.renewal]);
                    downloadFile("billing_selected.csv", csv([["Organization", "Plan", "Billing Cycle", "Amount", "Payment Status", "Next Invoice", "Renewal"], ...rows]), "text/csv;charset=utf-8");
                    notify(`Exported ${rows.length} organizations.`);
                  }}>Export selected</SmallButton>
                  <button type="button" onClick={() => setSelected(new Set())} className="ml-auto text-slate-500 hover:text-slate-700">Clear</button>
                </div>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-[11.5px]">
                <thead>
                  <tr className="whitespace-nowrap border-y border-slate-100 bg-[#f8fafc] text-left font-semibold text-[#334155]">
                    <th className="w-8 py-2.5 pl-3"><input type="checkbox" aria-label="Select page" className="h-3.5 w-3.5 accent-[#1a5cff]"
                      checked={pageRows.length > 0 && pageRows.every((r) => selected.has(r.org.id))}
                      onChange={() => {
                        const all = pageRows.every((r) => selected.has(r.org.id));
                        setSelected((prev) => { const n = new Set(prev); pageRows.forEach((r) => (all ? n.delete(r.org.id) : n.add(r.org.id))); return n; });
                      }} /></th>
                    <th className="px-1.5 py-2.5"><SortHeader label="Organization" k="name" sort={sort} setSort={setSort} /></th>
                    <th className="px-1.5 py-2.5">Plan</th>
                    <th className="px-1.5 py-2.5">Billing Cycle</th>
                    <th className="px-1.5 py-2.5 text-right"><SortHeader label="Amount" k="amount" sort={sort} setSort={setSort} /></th>
                    <th className="px-1.5 py-2.5">Payment Status</th>
                    <th className="px-1.5 py-2.5"><SortHeader label="Next Invoice Date" k="next" sort={sort} setSort={setSort} /></th>
                    <th className="px-1.5 py-2.5">Renewal Status</th>
                    <th className="py-2.5 pl-1 pr-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[#334155]">
                  {pageRows.length === 0 && (
                    <tr><td colSpan={9} className="py-10 text-center text-sm text-slate-500">No organizations match the filters.
                      <button type="button" onClick={resetFilters} className="ml-1.5 font-semibold text-[#1a5cff] hover:underline">Reset filters</button></td></tr>
                  )}
                  {pageRows.map(({ org, status, next }) => (
                    <tr key={org.id} className={cn("hover:bg-slate-50/70", selected.has(org.id) && "bg-[#f5f8ff]")}>
                      <td className="py-2 pl-3"><input type="checkbox" aria-label={`Select ${org.name}`} className="h-3.5 w-3.5 accent-[#1a5cff]" checked={selected.has(org.id)}
                        onChange={() => setSelected((prev) => { const n = new Set(prev); if (n.has(org.id)) n.delete(org.id); else n.add(org.id); return n; })} /></td>
                      <td className="px-2 py-2">
                        <button type="button" onClick={() => setModal({ kind: "org", orgId: org.id })} className="flex items-center gap-2 whitespace-nowrap font-medium text-[#0f1b3d] hover:text-[#1a5cff]">
                          <OrgBadge org={org} />{org.name}
                        </button>
                      </td>
                      <td className="px-1.5 py-2">{org.plan}</td>
                      <td className="px-1.5 py-2">{org.cycle}</td>
                      <td className="px-1.5 py-2 text-right font-medium text-[#0f1b3d]">{money(org.amount)}</td>
                      <td className="px-2 py-2"><Pill cls={STATUS_STYLE[status]}>{status}</Pill></td>
                      <td className="whitespace-nowrap px-1.5 py-2">{fmtDate(next)}</td>
                      <td className="px-2 py-2"><Pill cls={RENEWAL_STYLE[org.renewal]} warn={org.renewal === "At risk"}>{org.renewal}</Pill></td>
                      <td className="py-2 pl-1 pr-3 text-center">
                        <RowMenu id={`org-${org.id}`} open={openMenu === `org-${org.id}`} onToggle={() => setOpenMenu((m) => (m === `org-${org.id}` ? null : `org-${org.id}`))} onSelect={() => setOpenMenu(null)}
                          items={[
                            { icon: <Eye className="h-4 w-4" />, label: "View billing details", run: () => setModal({ kind: "org", orgId: org.id }) },
                            { icon: <PlusCircle className="h-4 w-4" />, label: "Create invoice", run: () => setModal({ kind: "invoice", orgId: org.id }) },
                            ...(status === "Failed" ? [{ icon: <RefreshCw className="h-4 w-4" />, label: "Retry payment", run: () => recordPayment(org.id, true) }] : []),
                            ...(status !== "Paid" ? [{ icon: <CheckCircle2 className="h-4 w-4" />, label: "Record payment", run: () => recordPayment(org.id) }] : []),
                            { icon: <Bell className="h-4 w-4" />, label: "Send payment reminder", run: () => sendReminder([org.id]) },
                            { icon: <Repeat className="h-4 w-4" />, label: org.renewal === "Auto-renew" ? "Switch to manual renewal" : "Enable auto-renew", run: () => toggleAutoRenew(org.id) },
                          ]} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <PageButtons page={safePage} totalPages={totalPages} onChange={setPage} />
              <div className="flex items-center gap-3 text-[12px] text-slate-500">
                <span>Showing {tableRows.length ? (safePage - 1) * perPage + 1 : 0}–{Math.min(safePage * perPage, tableRows.length)} of {tableRows.length} organizations</span>
                <Select value={`${perPage} per page`} onChange={(v) => setPerPage(parseInt(v, 10))} options={["5 per page", "10 per page", "25 per page"]} ariaLabel="Rows per page" className="w-[116px]" />
              </div>
            </div>
          </section>

          {/* RECENT TRANSACTIONS */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <h2 className="text-[16px] font-bold text-[#0f1b3d]">Recent Transactions</h2>
              <div className="relative min-w-[200px] flex-1 sm:max-w-[320px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input type="search" value={txnSearch} onChange={(e) => setTxnSearch(e.target.value)} placeholder="Search by invoice, organization, or transaction ID..."
                  className="h-8 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-[12px] placeholder:text-slate-400 focus:border-[#1a5cff] focus:outline-none" />
              </div>
              <button type="button" onClick={() => setModal({ kind: "transactions" })} className="ml-auto text-[12.5px] font-semibold text-[#1a5cff] hover:underline">View All</button>
            </div>
            <TxnTable rows={recentTxns.slice(0, 5)} orgById={orgById} onOrg={(id) => setModal({ kind: "org", orgId: id })} />
            {recentTxns.length === 0 && <Empty>No transactions in {rangeLabel} for these filters.</Empty>}
            {recentTxns.length > 5 && <p className="mt-2 text-[11.5px] text-slate-500">Showing 5 of {recentTxns.length} transactions in this period.</p>}
          </section>
        </div>

        {/* RIGHT COLUMN */}
        <div className="grid min-w-0 grid-cols-1 items-start gap-4 md:grid-cols-3 min-[1400px]:flex min-[1400px]:flex-col">
          <Panel title="Recent Invoices / Payment Activity" onAction={() => setModal({ kind: "invoices" })}>
            <ul className="flex flex-col">
              {activity.map((ev) => (
                <li key={ev.id}>
                  <button type="button" onClick={() => setModal({ kind: "org", orgId: ev.org.id })} className="flex w-full items-center gap-3 rounded-lg px-1 py-1.5 text-left hover:bg-slate-50">
                    <span className={cn("flex h-8 w-8 flex-none items-center justify-center rounded-full",
                      ev.kind === "paid" ? "bg-[#dcfce7] text-[#16a34a]" : ev.kind === "failed" ? "bg-[#ffe4e6] text-[#e11d48]" : "bg-[#eef4ff] text-[#1a5cff]")}>
                      {ev.kind === "paid" ? <CheckCircle2 className="h-4 w-4" /> : ev.kind === "failed" ? <XCircle className="h-4 w-4" /> : <Receipt className="h-4 w-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-semibold text-[#0f1b3d]">{ev.title}</span>
                      <span className="block truncate text-[11.5px] text-slate-500">{ev.org.name}</span>
                    </span>
                    <span className="flex-none text-right">
                      <span className="block text-[12.5px] font-bold text-[#0f1b3d]">{money(ev.amount)}</span>
                      <span className="block text-[11px] text-slate-500">{relTime(ev.time, now)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {activity.length === 0 && <Empty>No billing activity for these filters.</Empty>}
          </Panel>

          <Panel title="Outstanding Balances" onAction={() => setModal({ kind: "outstanding" })}>
            <ul className="flex flex-col gap-0.5">
              {outstandingRows.slice(0, 5).map((r) => (
                <li key={r.org.id}>
                  <button type="button" onClick={() => setModal({ kind: "org", orgId: r.org.id })} className="flex w-full items-center gap-2.5 rounded-lg px-1 py-1.5 text-left hover:bg-slate-50">
                    <AlertTriangle className={cn("h-4 w-4 flex-none", r.days < 0 ? "text-[#e11d48]" : "text-amber-500")} />
                    <span className="min-w-0 flex-1 truncate text-[12.5px] text-[#0f1b3d]">{r.org.name}</span>
                    <span className="text-[12.5px] font-semibold text-[#0f1b3d]">{money(r.amount)}</span>
                    <DueBadge days={r.days} />
                  </button>
                </li>
              ))}
            </ul>
            {outstandingRows.length === 0 && <Empty>No outstanding balances.</Empty>}
          </Panel>

          <Panel title="Upcoming Renewals" onAction={() => setModal({ kind: "renewals" })}>
            <ul className="flex flex-col gap-0.5">
              {renewals.slice(0, 5).map((r) => (
                <li key={r.org.id}>
                  <button type="button" onClick={() => setModal({ kind: "org", orgId: r.org.id })} className="flex w-full items-center gap-2.5 rounded-lg px-1 py-1.5 text-left hover:bg-slate-50">
                    <OrgBadge org={r.org} />
                    <span className="min-w-0 flex-1 truncate text-[12.5px] text-[#0f1b3d]">{r.org.name}</span>
                    <span className="text-[12px] text-slate-600">{fmtDate(r.date)}</span>
                    <span className="w-[62px] rounded-md bg-[#eef4ff] py-0.5 text-center text-[11px] font-semibold text-[#1a5cff]">{r.days} days</span>
                  </button>
                </li>
              ))}
            </ul>
            {renewals.length === 0 && <Empty>No renewals for these filters.</Empty>}
          </Panel>
        </div>
      </div>

      {/* ---------------- MODALS ---------------- */}

      {modal?.kind === "invoice" && (
        <CreateInvoiceModal orgs={orgs} initialOrgId={modal.orgId} onClose={() => setModal(null)} onCreate={createInvoice} />
      )}

      {modal?.kind === "org" && (() => {
        const org = orgById.get(modal.orgId)!;
        const status = orgStatus.status(org.id);
        const out = orgStatus.outstanding.get(org.id)?.amount ?? 0;
        const orgInvoices = invoices.filter((i) => i.orgId === org.id).slice(0, 6);
        return (
          <Modal title={org.name} subtitle={`${org.plan} · ${org.cycle} · ${org.email}`} onClose={() => setModal(null)} wide>
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-4">
              <Detail label="Billing amount" value={`${money(org.amount)} / ${org.cycle === "Yearly" ? "year" : "month"}`} />
              <Detail label="MRR" value={money(monthlyValue(org))} />
              <Detail label="Outstanding" value={money(out)} />
              <Detail label="Next invoice" value={fmtDate(nextBillingDate(org, now))} />
              <Detail label="Payment status" value={status} />
              <Detail label="Renewal" value={org.renewal} />
              <Detail label="Payment method" value={org.method} />
              <Detail label="Last reminder" value={reminders[org.id] ? relTime(reminders[org.id], now) : "—"} />
            </div>
            <p className="mb-1.5 mt-4 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Recent invoices</p>
            <InvoiceList invoices={orgInvoices} now={now} orgById={orgById} onDownload={downloadInvoice} compact />
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <SecondaryButton onClick={() => sendReminder([org.id])}><Bell className="h-3.5 w-3.5" />Send reminder</SecondaryButton>
              <SecondaryButton onClick={() => toggleAutoRenew(org.id)}><Repeat className="h-3.5 w-3.5" />{org.renewal === "Auto-renew" ? "Switch to manual" : "Enable auto-renew"}</SecondaryButton>
              <SecondaryButton onClick={() => { setOrgFilter(org.name); setModal(null); }}><Eye className="h-3.5 w-3.5" />Filter dashboard</SecondaryButton>
              <SecondaryButton onClick={() => setModal({ kind: "invoice", orgId: org.id })}><PlusCircle className="h-3.5 w-3.5" />Create invoice</SecondaryButton>
              {out > 0 && <PrimaryButton onClick={() => recordPayment(org.id, status === "Failed")}>{status === "Failed" ? <RefreshCw className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}{status === "Failed" ? "Retry payment" : "Record payment"}</PrimaryButton>}
            </div>
          </Modal>
        );
      })()}

      {modal?.kind === "invoices" && (
        <InvoicesModal invoices={fInvoices} now={now} orgById={orgById} onClose={() => setModal(null)} onDownload={downloadInvoice} />
      )}

      {modal?.kind === "outstanding" && (
        <Modal title="Outstanding Balances" subtitle={`${outstandingRows.length} organizations · ${money(outstandingRows.reduce((s, r) => s + r.amount, 0))} total`} onClose={() => setModal(null)} wide>
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {outstandingRows.map((r) => (
              <li key={r.org.id} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                <OrgBadge org={r.org} />
                <span className="min-w-[140px] flex-1 text-[12.5px] font-semibold text-[#0f1b3d]">{r.org.name}<span className="block text-[11px] font-normal text-slate-500">{r.org.email}</span></span>
                <span className="text-[12.5px] font-bold text-[#0f1b3d]">{money(r.amount)}</span>
                <DueBadge days={r.days} />
                <SmallButton icon={<Bell className="h-3.5 w-3.5" />} onClick={() => sendReminder([r.org.id])}>{reminders[r.org.id] ? "Reminded" : "Remind"}</SmallButton>
                <SmallButton icon={<CheckCircle2 className="h-3.5 w-3.5" />} onClick={() => recordPayment(r.org.id, orgStatus.status(r.org.id) === "Failed")}>Record payment</SmallButton>
              </li>
            ))}
            {outstandingRows.length === 0 && <li className="px-3 py-6 text-center text-xs text-slate-500">Everything is paid up.</li>}
          </ul>
          {outstandingRows.length > 1 && (
            <div className="mt-4 flex justify-end"><PrimaryButton onClick={() => sendReminder(outstandingRows.map((r) => r.org.id))}><Bell className="h-3.5 w-3.5" />Remind all</PrimaryButton></div>
          )}
        </Modal>
      )}

      {modal?.kind === "renewals" && (
        <Modal title="Upcoming Renewals" subtitle={`${renewals.length} organizations`} onClose={() => setModal(null)} wide>
          <ul className="max-h-[60vh] divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
            {renewals.map((r) => (
              <li key={r.org.id} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                <OrgBadge org={r.org} />
                <span className="min-w-[140px] flex-1 text-[12.5px] font-semibold text-[#0f1b3d]">{r.org.name}<span className="block text-[11px] font-normal text-slate-500">{r.org.plan} · {money(r.org.amount)} / {r.org.cycle === "Yearly" ? "yr" : "mo"}</span></span>
                <span className="text-[12px] text-slate-600">{fmtDate(r.date)}</span>
                <span className="w-[62px] rounded-md bg-[#eef4ff] py-0.5 text-center text-[11px] font-semibold text-[#1a5cff]">{r.days} days</span>
                <Pill cls={RENEWAL_STYLE[r.org.renewal]}>{r.org.renewal}</Pill>
                <SmallButton icon={<Repeat className="h-3.5 w-3.5" />} onClick={() => toggleAutoRenew(r.org.id)}>{r.org.renewal === "Auto-renew" ? "Set manual" : "Auto-renew"}</SmallButton>
              </li>
            ))}
          </ul>
        </Modal>
      )}

      {modal?.kind === "transactions" && (
        <TransactionsModal txns={fTxns.filter((t) => t.time >= range.from && t.time < rangeEnd)} rangeLabel={rangeLabel} orgById={orgById} onClose={() => setModal(null)} />
      )}

      {toast && (
        <div role="status" className={cn("fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-2.5 rounded-xl px-4 py-3 text-xs font-semibold text-white shadow-lg", toast.tone === "error" ? "bg-rose-600" : "bg-[#0f1b3d]")}>
          {toast.tone === "error" ? <AlertTriangle className="h-4 w-4 flex-none" /> : <CheckCircle2 className="h-4 w-4 flex-none text-emerald-400" />}
          <span>{toast.text}</span>
        </div>
      )}
    </AppShell>
  );
}

/* ------------------------------------------------------------------ */
/* Small components                                                    */
/* ------------------------------------------------------------------ */

function Trend({ v, lowerIsBetter }: { v: number | null; lowerIsBetter?: boolean }) {
  if (v === null) return <span className="text-[11.5px] text-slate-400">—</span>;
  const up = v >= 0;
  const good = v === 0 || (lowerIsBetter ? !up : up);
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-[11.5px] font-semibold", good ? "text-emerald-600" : "text-rose-600")}>
      {up ? <ArrowUp className="h-3.5 w-3.5 stroke-[2.5]" /> : <ArrowDown className="h-3.5 w-3.5 stroke-[2.5]" />}{v > 0 ? `+${v}` : v}%
    </span>
  );
}

function Kpi({ label, icon, iconClass = "bg-[#eef4ff] text-[#1a5cff]", value, trend, helper, lowerIsBetter, active, onClick }: {
  label: string; icon: ReactNode; iconClass?: string; value: string; trend: number | null; helper: string; lowerIsBetter?: boolean; active?: boolean; onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={cn("flex items-start gap-2 rounded-2xl border bg-white px-2.5 py-3.5 text-left shadow-[0_1px_3px_rgba(15,27,61,0.04)] transition-all hover:border-[#bfd6fd] hover:shadow-md",
        active ? "border-[#1a5cff] ring-1 ring-[#1a5cff]/20" : "border-slate-200/80")}>
      <span className={cn("flex h-9 w-9 flex-none items-center justify-center rounded-full", iconClass)}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-medium leading-tight text-[#334155]">{label}</span>
        <span className="mt-1 flex flex-wrap items-baseline gap-x-2">
          <span className="text-[19px] font-extrabold leading-none text-[#0f1b3d]">{value}</span>
          <Trend v={trend} lowerIsBetter={lowerIsBetter} />
        </span>
        <span className="mt-1 block text-[11px] text-slate-500">{helper}</span>
      </span>
    </button>
  );
}

function Panel({ title, onAction, children }: { title: string; onAction: () => void; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-bold leading-tight text-[#0f1b3d]">{title}</h2>
        <button type="button" onClick={onAction} className="flex-none text-[12.5px] font-semibold text-[#1a5cff] hover:underline">View All</button>
      </div>
      {children}
    </section>
  );
}

function Select({ value, onChange, options, ariaLabel, className, small }: { value: string; onChange: (v: string) => void; options: readonly string[]; ariaLabel: string; className?: string; small?: boolean }) {
  return (
    <div className={cn("relative", className)}>
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={ariaLabel}
        className={cn("w-full appearance-none rounded-lg border border-slate-200 bg-white pl-2.5 pr-7 font-medium text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none", small ? "h-7 text-[11.5px]" : "h-9 text-[12.5px]")}>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
    </div>
  );
}

function Pill({ cls, children, warn }: { cls: string; children: ReactNode; warn?: boolean }) {
  return (
    <span className={cn("inline-flex min-w-[58px] items-center justify-center gap-1 whitespace-nowrap rounded-md px-1.5 py-[3px] text-[11px] font-semibold", cls)}>
      {warn ? <AlertTriangle className="h-3 w-3" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}{children}
    </span>
  );
}

function DueBadge({ days }: { days: number }) {
  const overdue = days < 0;
  return (
    <span className={cn("flex-none whitespace-nowrap rounded-md px-1.5 py-0.5 text-center text-[10.5px] font-semibold", overdue ? "bg-[#ffe4e6] text-[#e11d48]" : "bg-[#fef3c7] text-[#b45309]")}>
      {overdue ? `Overdue (${-days} day${days === -1 ? "" : "s"})` : days === 0 ? "Due today" : `Due in ${days} day${days === 1 ? "" : "s"}`}
    </span>
  );
}

function OrgBadge({ org }: { org: BillingOrg }) {
  return <span className={cn("flex h-6 w-6 flex-none items-center justify-center rounded-full text-[9.5px] font-bold text-white", orgTone(org.id))}>{org.code}</span>;
}

function SortHeader({ label, k, sort, setSort }: { label: string; k: Exclude<SortKey, "default">; sort: { key: string; dir: "asc" | "desc" }; setSort: (s: { key: SortKey; dir: "asc" | "desc" }) => void }) {
  const active = sort.key === k;
  return (
    <button type="button" onClick={() => setSort({ key: k, dir: active && sort.dir === "desc" ? "asc" : active ? "desc" : k === "name" ? "asc" : "desc" })}
      className={cn("inline-flex items-center gap-1 font-semibold", active ? "text-[#1a5cff]" : "hover:text-[#1a5cff]")}>
      {label}{active ? (sort.dir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />) : <ArrowUpDown className="h-3 w-3 text-slate-400" />}
    </button>
  );
}

function RowMenu({ id, open, onToggle, items, onSelect }: { id: string; open: boolean; onToggle: () => void; items: { icon: ReactNode; label: string; run: () => void }[]; onSelect: () => void }) {
  return (
    <div className="relative inline-block" data-menu={id}>
      <button type="button" onClick={onToggle} aria-label="Row actions" aria-expanded={open} className="rounded-md p-1 text-slate-500 hover:bg-slate-100"><MoreHorizontal className="h-4 w-4" /></button>
      {open && (
        <div className="absolute right-0 top-7 z-30 w-52 rounded-xl border border-slate-200 bg-white py-1.5 text-left shadow-xl">
          {items.map((it) => (
            <button key={it.label} type="button" onClick={() => { it.run(); onSelect(); }} className="flex w-full items-center gap-2.5 px-3 py-2 text-[12.5px] font-medium text-slate-700 hover:bg-slate-50 hover:text-[#1a5cff]">
              <span className="text-slate-400">{it.icon}</span>{it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function PageButtons({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) {
  const items: (number | "gap")[] = [];
  if (totalPages <= 7) for (let i = 1; i <= totalPages; i++) items.push(i);
  else {
    const start = page <= 4 ? 1 : Math.min(page - 2, totalPages - 5);
    const end = Math.min(start + 4, totalPages - 1);
    if (start > 1) items.push(1, "gap");
    for (let i = start; i <= end; i++) items.push(i);
    if (end < totalPages - 1) items.push("gap");
    items.push(totalPages);
  }
  const base = "flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-[12px] font-semibold";
  return (
    <div className="flex items-center gap-1.5">
      <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)} className={cn(base, "border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40")}><ChevronLeft className="h-4 w-4" /></button>
      {items.map((it, i) => it === "gap" ? <span key={`g${i}`} className="px-1 text-slate-400">…</span> : (
        <button key={it} type="button" onClick={() => onChange(it)} className={cn(base, it === page ? "bg-[#1a5cff] text-white" : "text-slate-700 hover:bg-slate-100")}>{it}</button>
      ))}
      <button type="button" aria-label="Next page" disabled={page >= totalPages} onClick={() => onChange(page + 1)} className={cn(base, "border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40")}><ChevronRight className="h-4 w-4" /></button>
    </div>
  );
}

function DateRangePicker({ range, label, open, onToggle, onApply }: { range: DateRange; label: string; open: boolean; onToggle: () => void; onApply: (r: DateRange) => void }) {
  const [from, setFrom] = useState(toInput(range.from));
  const [to, setTo] = useState(toInput(range.to));
  useEffect(() => { if (open) { setFrom(toInput(range.from)); setTo(toInput(range.to)); } }, [open, range.from, range.to]);
  const invalid = !from || !to || from > to;
  return (
    <div className="relative" data-menu="date">
      <button type="button" onClick={onToggle} aria-expanded={open} className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-[12.5px] font-medium text-[#0f1b3d] hover:bg-slate-50">
        <Calendar className="h-4 w-4 text-slate-600" />{label}<ChevronDown className={cn("h-4 w-4 text-slate-500 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute left-0 top-11 z-30 w-[300px] rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
          <div className="grid grid-cols-2 gap-1.5">
            {(["this-month", "last-month", "3m", "6m", "ytd"] as const).map((p) => (
              <button key={p} type="button" onClick={() => onApply(presetRange(p))}
                className={cn("rounded-lg border px-2.5 py-1.5 text-xs font-semibold", range.preset === p ? "border-[#1a5cff] bg-[#eef4ff] text-[#1a5cff]" : "border-slate-200 text-slate-700 hover:bg-slate-50")}>{PRESET_LABEL[p]}</button>
            ))}
          </div>
          <p className="mb-1.5 mt-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Custom range</p>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-500">From<input type="date" value={from} max={toInput(LAST_DAY)} onChange={(e) => setFrom(e.target.value)} className="h-8 rounded-md border border-slate-200 px-2 text-xs" /></label>
            <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-500">To<input type="date" value={to} max={toInput(LAST_DAY)} onChange={(e) => setTo(e.target.value)} className="h-8 rounded-md border border-slate-200 px-2 text-xs" /></label>
          </div>
          {invalid && from && to && <p className="mt-1.5 text-[11px] text-rose-600">Start date must be before end date.</p>}
          <div className="mt-3 flex justify-end gap-2">
            <button type="button" onClick={onToggle} className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
            <button type="button" disabled={invalid} onClick={() => onApply({ preset: "custom", from: fromInput(from), to: fromInput(to) })} className="rounded-lg bg-[#1a5cff] px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50">Apply</button>
          </div>
        </div>
      )}
    </div>
  );
}

function LineChart({ labels, values, onPick }: { labels: string[]; values: number[]; onPick: (i: number) => void }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 300, H = 150, L = 34, R = 8, T = 22, B = 20;
  const maxRaw = Math.max(1, ...values);
  const step = maxRaw > 150_000 ? 50_000 : maxRaw > 60_000 ? 25_000 : maxRaw > 20_000 ? 10_000 : 5_000;
  const max = Math.ceil(maxRaw / step) * step;
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(1, values.length - 1);
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const show = hover ?? values.length - 1;
  const ticks = Array.from({ length: max / step + 1 }, (_, i) => i * step);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mt-1 h-auto w-full" onMouseLeave={() => setHover(null)}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#eef2f7" />
          <text x={L - 4} y={y(t) + 3} textAnchor="end" fontSize="8" fill="#64748b">{t ? `${t / 1000}K` : 0}</text>
        </g>
      ))}
      <path d={`M${x(0)},${y(0)} ${values.map((v, i) => `L${x(i)},${y(v)}`).join(" ")} L${x(values.length - 1)},${y(0)} Z`} fill="#2563eb" opacity="0.06" />
      <path d={values.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join(" ")} fill="none" stroke="#2563eb" strokeWidth="2" />
      {values.map((v, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(v)} r={i === show ? 4 : 2.8} fill={i === show ? "#fff" : "#2563eb"} stroke="#2563eb" strokeWidth="2" />
          <text x={x(i)} y={H - 5} textAnchor="middle" fontSize="8.5" fill="#64748b">{labels[i]}</text>
          <rect x={x(i) - (W - L - R) / values.length / 2} y={T} width={(W - L - R) / values.length} height={H - T - B} fill="transparent" className="cursor-pointer"
            onMouseEnter={() => setHover(i)} onClick={() => onPick(i)}><title>Click to filter this month</title></rect>
        </g>
      ))}
      <g transform={`translate(${Math.min(Math.max(x(show) - 34, L), W - R - 68)}, 0)`} className="pointer-events-none">
        <rect width="68" height="20" rx="4" fill="#fff" stroke="#e2e8f0" />
        <text x="34" y="8.5" textAnchor="middle" fontSize="7" fill="#64748b">{labels[show]} 2024</text>
        <text x="34" y="17" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#0f1b3d">{money(values[show])}</text>
      </g>
    </svg>
  );
}

function PlanDonut({ total, rows, active, onSelect }: { total: number; rows: { plan: BillingPlan; value: number; percent: number }[]; active: BillingPlan | null; onSelect: (p: BillingPlan) => void }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  let off = 0;
  return (
    <div className="mt-2 flex items-center gap-3">
      <div className="relative h-[118px] w-[118px] flex-none">
        <svg viewBox="0 0 118 118" className="h-full w-full -rotate-90">
          <circle cx="59" cy="59" r={r} fill="none" stroke="#f1f5f9" strokeWidth="17" />
          {total > 0 && rows.map((row) => {
            if (!row.value) return null;
            const len = (row.value / total) * c;
            const el = (
              <circle key={row.plan} cx="59" cy="59" r={r} fill="none" stroke={PLAN_COLORS[row.plan]} strokeWidth="17" strokeDasharray={`${Math.max(len - 1.5, 0.5)} ${c}`} strokeDashoffset={-off}
                opacity={active && active !== row.plan ? 0.3 : 1} className="cursor-pointer" onClick={() => onSelect(row.plan)}><title>{`${row.plan}: ${money(row.value)}`}</title></circle>
            );
            off += len;
            return el;
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[16px] font-extrabold text-[#0f1b3d]">{compactMoney(total)}</span>
          <span className="text-[10.5px] text-slate-500">Total</span>
        </div>
      </div>
      <ul className="flex min-w-0 flex-1 flex-col gap-0.5">
        {rows.map((row) => (
          <li key={row.plan}>
            <button type="button" onClick={() => onSelect(row.plan)} className={cn("flex w-full items-center gap-1.5 rounded px-1 py-[2px] text-[11.5px] hover:bg-slate-50", active && active !== row.plan && "opacity-50", active === row.plan && "bg-[#eef4ff]")}>
              <span className="h-2 w-2 flex-none rounded-full" style={{ backgroundColor: PLAN_COLORS[row.plan] }} />
              <span className="flex-1 truncate text-left text-[#334155]">{row.plan}</span>
              <span className="font-semibold text-[#0f1b3d]">{Math.round(row.percent)}%</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function BarChart({ rows }: { rows: { month: number; collected: number; outstanding: number }[] }) {
  const W = 300, H = 112, L = 30, B = 16, T = 6;
  const maxRaw = Math.max(1, ...rows.map((r) => Math.max(r.collected, r.outstanding)));
  const step = maxRaw > 150_000 ? 50_000 : maxRaw > 60_000 ? 25_000 : 10_000;
  const max = Math.ceil(maxRaw / step) * step;
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const slot = (W - L) / rows.length;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 h-auto w-full">
      {Array.from({ length: max / step + 1 }, (_, i) => i * step).map((t) => (
        <g key={t}>
          <line x1={L} x2={W} y1={y(t)} y2={y(t)} stroke="#eef2f7" />
          <text x={L - 4} y={y(t) + 3} textAnchor="end" fontSize="7.5" fill="#64748b">{t ? `${t / 1000}K` : 0}</text>
        </g>
      ))}
      {rows.map((r, i) => {
        const cx = L + slot * i + slot / 2;
        return (
          <g key={r.month}>
            <rect x={cx - 9} y={y(r.collected)} width="8" height={Math.max(0, H - B - y(r.collected))} rx="1.5" fill="#22c55e"><title>{`${fmtMonth(r.month)} collected: ${money(r.collected)}`}</title></rect>
            <rect x={cx + 1} y={y(r.outstanding)} width="8" height={Math.max(0, H - B - y(r.outstanding))} rx="1.5" fill="#7dd3fc"><title>{`${fmtMonth(r.month)} outstanding: ${money(r.outstanding)}`}</title></rect>
            <text x={cx} y={H - 4} textAnchor="middle" fontSize="8" fill="#64748b">{fmtMonth(r.month)}</text>
          </g>
        );
      })}
    </svg>
  );
}

function TxnTable({ rows, orgById, onOrg }: { rows: Transaction[]; orgById: Map<string, BillingOrg>; onOrg?: (id: string) => void }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] text-[11.5px]">
        <thead>
          <tr className="bg-[#f8fafc] text-left font-semibold text-[#334155]">
            <th className="rounded-l-lg px-2.5 py-2">Date</th><th className="px-2 py-2">Transaction ID</th><th className="px-2 py-2">Organization</th>
            <th className="px-2 py-2">Description</th><th className="px-2 py-2 text-right">Amount</th><th className="px-2 py-2">Status</th><th className="rounded-r-lg px-2 py-2">Payment Method</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-[#334155]">
          {rows.map((t) => (
            <tr key={t.id} onClick={() => onOrg?.(t.orgId)} className={cn(onOrg && "cursor-pointer hover:bg-slate-50/70")}>
              <td className="whitespace-nowrap px-2.5 py-2">{fmtDateTime(t.time)}</td>
              <td className="whitespace-nowrap px-2 py-2 font-medium">{t.id}</td>
              <td className="whitespace-nowrap px-2 py-2">{orgById.get(t.orgId)?.name}</td>
              <td className="px-2 py-2">{t.description}</td>
              <td className="px-2 py-2 text-right font-medium text-[#0f1b3d]">{money(t.amount)}</td>
              <td className="px-2 py-2"><Pill cls={TXN_STYLE[t.status]}>{t.status}</Pill></td>
              <td className="whitespace-nowrap px-2 py-2">{t.method}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function InvoiceList({ invoices, now, orgById, onDownload, compact }: { invoices: Invoice[]; now: number; orgById: Map<string, BillingOrg>; onDownload: (i: Invoice) => void; compact?: boolean }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200">
      <table className="w-full text-[12px]">
        <thead>
          <tr className="bg-[#f8fafc] text-left font-semibold text-[#334155]">
            <th className="px-2.5 py-2">Invoice</th>{!compact && <th className="px-2 py-2">Organization</th>}<th className="px-2 py-2">Issued</th><th className="px-2 py-2">Due</th>
            <th className="px-2 py-2 text-right">Amount</th><th className="px-2 py-2">Status</th><th className="px-2 py-2" />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-[#334155]">
          {invoices.map((inv) => {
            const st = invoiceStatus(inv, now);
            return (
              <tr key={inv.id}>
                <td className="whitespace-nowrap px-2.5 py-2 font-medium">#{inv.id}</td>
                {!compact && <td className="whitespace-nowrap px-2 py-2">{orgById.get(inv.orgId)?.name}</td>}
                <td className="whitespace-nowrap px-2 py-2">{fmtDate(inv.issued)}</td>
                <td className="whitespace-nowrap px-2 py-2">{fmtDate(inv.due)}</td>
                <td className="px-2 py-2 text-right font-medium text-[#0f1b3d]">{money(inv.amount)}</td>
                <td className="px-2 py-2"><Pill cls={STATUS_STYLE[st]}>{st}</Pill></td>
                <td className="px-2 py-2 text-right"><button type="button" onClick={() => onDownload(inv)} aria-label={`Download ${inv.id}`} className="rounded p-1 text-[#1a5cff] hover:bg-[#eef4ff]"><Download className="h-3.5 w-3.5" /></button></td>
              </tr>
            );
          })}
          {invoices.length === 0 && <tr><td colSpan={7} className="py-6 text-center text-xs text-slate-500">No invoices.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function InvoicesModal({ invoices, now, orgById, onClose, onDownload }: { invoices: Invoice[]; now: number; orgById: Map<string, BillingOrg>; onClose: () => void; onDownload: (i: Invoice) => void }) {
  const [q, setQ] = useState("");
  const [st, setSt] = useState("All statuses");
  const rows = invoices.filter((i) => (st === "All statuses" || invoiceStatus(i, now) === st) && (!q.trim() || `${i.id} ${orgById.get(i.orgId)?.name}`.toLowerCase().includes(q.trim().toLowerCase())));
  return (
    <Modal title="Invoices" subtitle={`${rows.length} of ${invoices.length} invoices`} onClose={onClose} wide>
      <div className="mb-3 flex flex-wrap gap-2">
        <div className="relative min-w-[180px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search invoice # or organization..." className="h-9 w-full rounded-lg border border-slate-200 pl-8 pr-2 text-[12.5px] focus:border-[#1a5cff] focus:outline-none" />
        </div>
        <Select value={st} onChange={setSt} options={["All statuses", "Paid", "Pending", "Overdue", "Failed"]} ariaLabel="Invoice status" className="w-[140px]" />
        <SecondaryButton onClick={() => downloadFile("invoices.csv", csv([["Invoice", "Organization", "Issued", "Due", "Amount", "Status"], ...rows.map((i) => [i.id, orgById.get(i.orgId)?.name ?? "", fmtDate(i.issued), fmtDate(i.due), i.amount, invoiceStatus(i, now)])]), "text/csv;charset=utf-8")}>
          <Download className="h-3.5 w-3.5" />Export
        </SecondaryButton>
      </div>
      <div className="max-h-[55vh] overflow-y-auto"><InvoiceList invoices={rows} now={now} orgById={orgById} onDownload={onDownload} /></div>
    </Modal>
  );
}

function TransactionsModal({ txns, rangeLabel, orgById, onClose }: { txns: Transaction[]; rangeLabel: string; orgById: Map<string, BillingOrg>; onClose: () => void }) {
  const [st, setSt] = useState("All statuses");
  const [q, setQ] = useState("");
  const rows = txns.filter((t) => (st === "All statuses" || t.status === st) && (!q.trim() || `${t.id} ${t.invoiceId} ${orgById.get(t.orgId)?.name}`.toLowerCase().includes(q.trim().toLowerCase())));
  return (
    <Modal title="All Transactions" subtitle={`${rows.length} transactions · ${rangeLabel}`} onClose={onClose} wide>
      <div className="mb-3 flex flex-wrap gap-2">
        <div className="relative min-w-[180px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search transactions..." className="h-9 w-full rounded-lg border border-slate-200 pl-8 pr-2 text-[12.5px] focus:border-[#1a5cff] focus:outline-none" />
        </div>
        <Select value={st} onChange={setSt} options={["All statuses", "Success", "Pending", "Failed"]} ariaLabel="Transaction status" className="w-[140px]" />
        <SecondaryButton onClick={() => downloadFile("transactions.csv", csv([["Date", "Transaction", "Invoice", "Organization", "Description", "Amount", "Status", "Method"], ...rows.map((t) => [fmtDateTime(t.time), t.id, t.invoiceId, orgById.get(t.orgId)?.name ?? "", t.description, t.amount, t.status, t.method])]), "text/csv;charset=utf-8")}>
          <Download className="h-3.5 w-3.5" />Export
        </SecondaryButton>
      </div>
      <div className="max-h-[55vh] overflow-y-auto"><TxnTable rows={rows} orgById={orgById} /></div>
      {rows.length === 0 && <Empty>No transactions match.</Empty>}
    </Modal>
  );
}

function CreateInvoiceModal({ orgs, initialOrgId, onClose, onCreate }: { orgs: BillingOrg[]; initialOrgId?: string; onClose: () => void; onCreate: (d: { orgId: string; description: string; amount: number; dueDays: number }) => void }) {
  const sorted = [...orgs].sort((a, b) => a.name.localeCompare(b.name));
  const [orgId, setOrgId] = useState(initialOrgId ?? sorted[0].id);
  const org = orgs.find((o) => o.id === orgId)!;
  const [description, setDescription] = useState("Additional seats");
  const [amount, setAmount] = useState(String(org.amount));
  const [dueDays, setDueDays] = useState(String(INVOICE_TERMS_DAYS));
  useEffect(() => setAmount(String(orgs.find((o) => o.id === orgId)!.amount)), [orgId, orgs]);
  const amt = Number(amount);
  const ok = description.trim() && amt > 0 && Number(dueDays) >= 0;
  const input = "h-9 w-full rounded-lg border border-slate-200 px-2.5 text-[12.5px] text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none";
  return (
    <Modal title="Create Invoice" subtitle="The invoice is emailed to the organization's billing contact" onClose={onClose}>
      <div className="flex flex-col gap-3 text-xs font-medium text-slate-600">
        <label className="flex flex-col gap-1">Organization
          <Select value={org.name} onChange={(v) => setOrgId(orgs.find((o) => o.name === v)!.id)} options={sorted.map((o) => o.name)} ariaLabel="Invoice organization" />
        </label>
        <p className="-mt-1 text-[11px] font-normal text-slate-500">{org.plan} · {org.cycle} · {org.email}</p>
        <label className="flex flex-col gap-1">Description<input value={description} onChange={(e) => setDescription(e.target.value)} className={input} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">Amount (USD)<input type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} className={input} /></label>
          <label className="flex flex-col gap-1">Due in (days)<input type="number" min="0" value={dueDays} onChange={(e) => setDueDays(e.target.value)} className={input} /></label>
        </div>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <SecondaryButton onClick={onClose}>Cancel</SecondaryButton>
        <PrimaryButton disabled={!ok} onClick={() => onCreate({ orgId, description: description.trim(), amount: amt, dueDays: Number(dueDays) })}><Receipt className="h-3.5 w-3.5" />Create &amp; send</PrimaryButton>
      </div>
    </Modal>
  );
}

function SmallButton({ children, onClick, icon }: { children: ReactNode; onClick: () => void; icon: ReactNode }) {
  return <button type="button" onClick={onClick} className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11.5px] font-semibold text-slate-700 hover:bg-slate-50">{icon}{children}</button>;
}
function SecondaryButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <button type="button" onClick={onClick} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">{children}</button>;
}
function PrimaryButton({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return <button type="button" onClick={onClick} disabled={disabled} className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1450e6] disabled:opacity-50">{children}</button>;
}
function Detail({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0"><dt className="text-slate-400">{label}</dt><dd className="mt-0.5 break-words font-semibold text-[#0f1b3d]">{value}</dd></div>;
}
function Empty({ children }: { children: ReactNode }) {
  return <p className="py-5 text-center text-xs text-slate-500">{children}</p>;
}
function Modal({ title, subtitle, onClose, children, wide }: { title: string; subtitle?: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={cn("max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-slate-100 bg-white p-6 shadow-xl", wide ? "max-w-3xl" : "max-w-lg")}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div><h3 className="text-base font-bold text-[#0f1b3d]">{title}</h3>{subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}</div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

