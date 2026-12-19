"use client";

import { useEffect, useRef, useState } from "react";
import { onLiveSync } from "@/lib/liveSync";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  Armchair,
  ArrowRight,
  ArrowUp,
  BarChart3,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Database,
  FileText,
  Globe,
  Info,
  Layers,
  MoreVertical,
  Plus,
  RefreshCw,
  Settings,
  User,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { SessionName } from "@/components/common/SessionName";
import { OrgLogo } from "@/components/common/OrgLogo";
import { cn } from "@/lib/utils";
import { HeroBackdrop } from "@/components/layout/HeroBackdrop";
import type { AlertCategory, AlertSeverity, OrgPlan, OrgStatus } from "@/lib/data/platformAdmin";

interface SeatOrgItem {
  id: string;
  code: string;
  name: string;
  assigned: number;
  total: number;
  percent: number;
}

interface RecentOrgItem {
  id: string;
  code: string;
  name: string;
  admin: string;
  plan: OrgPlan;
  activeLearners: number;
  status: OrgStatus;
  created: string;
}

interface AlertItem {
  id: string;
  category: AlertCategory;
  icon: "alert" | "info" | "doc";
  title: string;
  subtitle: string;
  meta: string;
  severity: AlertSeverity;
  details: string;
  href: string;
}

interface TranscodeItem {
  id: string;
  title: string;
  organization: string;
  progress: number;
  status: "Transcoding" | "Processing" | "Completed";
  added: string;
}

interface BackgroundJobItem {
  id: string;
  jobType: string;
  status: "Healthy";
  queue: number;
  lastRun: string;
}

const initialSeatOrgs: SeatOrgItem[] = [
  { id: "1", code: "AC", name: "Acme Corp", assigned: 860, total: 1000, percent: 86 },
  { id: "2", code: "GT", name: "GlobalTech", assigned: 650, total: 1000, percent: 65 },
  { id: "3", code: "IS", name: "InnovateSoft", assigned: 420, total: 500, percent: 84 },
  { id: "4", code: "BL", name: "BrightLearn", assigned: 310, total: 500, percent: 62 },
  { id: "5", code: "NS", name: "NextStep Ltd.", assigned: 280, total: 500, percent: 56 },
];

const initialRecentOrgs: RecentOrgItem[] = [
  { id: "1", code: "AC", name: "Acme Corp", admin: "Sarah Khan", plan: "Enterprise", activeLearners: 860, status: "Active", created: "Jun 14, 2024" },
  { id: "2", code: "GT", name: "GlobalTech", admin: "Rahul Mehta", plan: "Business", activeLearners: 650, status: "Active", created: "Jun 10, 2024" },
  { id: "3", code: "IS", name: "InnovateSoft", admin: "Amina Rahman", plan: "Business", activeLearners: 420, status: "Active", created: "Jun 05, 2024" },
  { id: "4", code: "BL", name: "BrightLearn", admin: "Daniel Kim", plan: "Growth", activeLearners: 310, status: "Active", created: "May 28, 2024" },
  { id: "5", code: "NS", name: "NextStep Ltd.", admin: "Fatima Noor", plan: "Growth", activeLearners: 280, status: "Active", created: "May 20, 2024" },
];

const initialAlerts: AlertItem[] = [
  // Support Tickets (3)
  {
    id: "sup-1",
    category: "Support Tickets",
    icon: "alert",
    title: "Video not processing",
    subtitle: "BrightLearn · #SUP-1042",
    meta: "2h ago",
    severity: "High",
    details: "Uploaded MP4 lecture video (1.4 GB) is stuck at 0% in media worker node-2. Needs worker queue retry or codec inspection.",
    href: "/platform-admin/support",
  },
  {
    id: "sup-2",
    category: "Support Tickets",
    icon: "info",
    title: "SSO configuration help",
    subtitle: "GlobalTech · #SUP-1041",
    meta: "5h ago",
    severity: "Medium",
    details: "Tenant admin Rahul Mehta requested assistance mapping Azure AD SAML group attributes to department roles.",
    href: "/platform-admin/support",
  },
  {
    id: "sup-3",
    category: "Support Tickets",
    icon: "doc",
    title: "Add more seats",
    subtitle: "Acme Corp · #SUP-1040",
    meta: "1d ago",
    severity: "Low",
    details: "Acme Corp is at 86% seat utilization (860 / 1,000) and requested a quote for 250 additional Enterprise seats.",
    href: "/platform-admin/seats",
  },
  // Infrastructure (2)
  {
    id: "inf-1",
    category: "Infrastructure",
    icon: "alert",
    title: "Transcoding worker high load",
    subtitle: "ap-south-1 · Media Cluster",
    meta: "35m ago",
    severity: "Medium",
    details: "Worker node-3 CPU utilization reached 82% while processing 4K compliance training videos.",
    href: "/platform-admin/infrastructure",
  },
  {
    id: "inf-2",
    category: "Infrastructure",
    icon: "info",
    title: "Automated DB snapshot completed",
    subtitle: "Primary PostgreSQL · 24ms latency",
    meta: "3h ago",
    severity: "Low",
    details: "Daily point-in-time snapshot verified and replicated across secondary availability zones.",
    href: "/platform-admin/infrastructure",
  },
  // Audit Logs (5)
  {
    id: "aud-1",
    category: "Audit Logs",
    icon: "doc",
    title: "Tenant created: Acme Corp",
    subtitle: "by Platform Admin · Enterprise Plan",
    meta: "1h ago",
    severity: "Low",
    details: "Provisioned tenant workspace, custom domain acme.proshikhon.com, and 1,000 initial seats.",
    href: "/platform-admin/audit-logs",
  },
  {
    id: "aud-2",
    category: "Audit Logs",
    icon: "info",
    title: "Seat limit updated: GlobalTech",
    subtitle: "by Platform Admin · +200 seats",
    meta: "4h ago",
    severity: "Low",
    details: "Increased GlobalTech seat cap from 800 to 1,000 under Business subscription.",
    href: "/platform-admin/audit-logs",
  },
  {
    id: "aud-3",
    category: "Audit Logs",
    icon: "alert",
    title: "SSO certificate rotated",
    subtitle: "InnovateSoft · SAML 2.0",
    meta: "8h ago",
    severity: "Medium",
    details: "Identity provider signing certificate updated by tenant administrator Amina Rahman.",
    href: "/platform-admin/audit-logs",
  },
  {
    id: "aud-4",
    category: "Audit Logs",
    icon: "doc",
    title: "Global compliance report exported",
    subtitle: "by Platform Admin · CSV / PDF",
    meta: "1d ago",
    severity: "Low",
    details: "Exported Q2 learner completion and seat utilization metrics across all 24 organizations.",
    href: "/platform-admin/audit-logs",
  },
  {
    id: "aud-5",
    category: "Audit Logs",
    icon: "info",
    title: "Branding theme published",
    subtitle: "BrightLearn · Custom Palette",
    meta: "2d ago",
    severity: "Low",
    details: "Updated tenant portal logo and primary accent color for BrightLearn.",
    href: "/platform-admin/audit-logs",
  },
];

const initialTranscodeJobs: TranscodeItem[] = [
  { id: "1", title: "Leadership Essentials.mp4", organization: "Acme Corp", progress: 78, status: "Transcoding", added: "2h ago" },
  { id: "2", title: "Product Training Module 1.mp4", organization: "GlobalTech", progress: 42, status: "Processing", added: "3h ago" },
  { id: "3", title: "Compliance Video.mp4", organization: "InnovateSoft", progress: 100, status: "Completed", added: "6h ago" },
];

const initialBackgroundJobs: BackgroundJobItem[] = [
  { id: "1", jobType: "Video Transcoding", status: "Healthy", queue: 3, lastRun: "2m ago" },
  { id: "2", jobType: "Email Notifications", status: "Healthy", queue: 0, lastRun: "5m ago" },
  { id: "3", jobType: "Report Generation", status: "Healthy", queue: 1, lastRun: "12m ago" },
  { id: "4", jobType: "Data Sync", status: "Healthy", queue: 0, lastRun: "15m ago" },
];

const growthByPeriod: Record<string, { label: string; value: number }[]> = {
  "Last 6 months": [
    { label: "Jan", value: 12 },
    { label: "Feb", value: 14 },
    { label: "Mar", value: 17 },
    { label: "Apr", value: 20 },
    { label: "May", value: 22 },
    { label: "Jun", value: 24 },
  ],
  "Last 3 months": [
    { label: "Apr", value: 20 },
    { label: "May", value: 22 },
    { label: "Jun", value: 24 },
  ],
  "Last 12 months": [
    { label: "Jul", value: 6 },
    { label: "Aug", value: 8 },
    { label: "Sep", value: 9 },
    { label: "Oct", value: 10 },
    { label: "Nov", value: 11 },
    { label: "Dec", value: 12 },
    { label: "Jan", value: 12 },
    { label: "Feb", value: 14 },
    { label: "Mar", value: 17 },
    { label: "Apr", value: 20 },
    { label: "May", value: 22 },
    { label: "Jun", value: 24 },
  ],
};

export function PlatformAdminDashboard() {
  const [growthPeriod, setGrowthPeriod] = useState<string>("Last 6 months");
  const [totalOrgs, setTotalOrgs] = useState<number>(24);
  const [seatOrgs, setSeatOrgs] = useState<SeatOrgItem[]>(initialSeatOrgs);
  const [recentOrgs, setRecentOrgs] = useState<RecentOrgItem[]>(initialRecentOrgs);
  const [alerts, setAlerts] = useState<AlertItem[]>(initialAlerts);
  const [alertTab, setAlertTab] = useState<AlertCategory>("Support Tickets");
  const [transcodeJobs, setTranscodeJobs] = useState<TranscodeItem[]>(initialTranscodeJobs);
  const [bgJobs, setBgJobs] = useState<BackgroundJobItem[]>(initialBackgroundJobs);

  // Fetch live organizations and activities from SQLite server database
  useEffect(() => {
    let mounted = true;
    async function loadServerData() {
      try {
        const res = await fetch("/api/platform/organizations");
        if (!res.ok) return;
        const data = await res.json();
        if (data.ok && mounted) {
          if (typeof data.totalCount === "number") {
            setTotalOrgs(data.totalCount);
          }
          if (Array.isArray(data.organizations) && data.organizations.length > 0) {
            const recentList: RecentOrgItem[] = data.organizations.slice(0, 5).map((o: any) => ({
              id: o.id,
              code: o.code,
              name: o.name,
              admin: o.admin,
              plan: (o.plan === "Growth" ? "Starter" : o.plan) as OrgPlan,
              activeLearners: o.activeLearners,
              status: (o.status === "Suspended" ? "Suspended" : "Active") as OrgStatus,
              created: o.renewalDate || "Jun 14, 2024",
            }));
            setRecentOrgs(recentList);

            const seatList: SeatOrgItem[] = data.organizations.slice(0, 5).map((o: any) => ({
              id: o.id,
              code: o.code,
              name: o.name,
              assigned: o.seatsUsed,
              total: o.seatsTotal,
              percent: o.seatPercent,
            }));
            setSeatOrgs(seatList);
          }

          if (Array.isArray(data.activities) && data.activities.length > 0) {
            const auditItems: AlertItem[] = data.activities.slice(0, 5).map((act: any) => ({
              id: act.id,
              category: "Audit Logs",
              icon: act.iconType === "minus_red" ? "alert" : act.iconType === "gear_orange" ? "info" : "doc",
              title: `${act.orgName}: ${act.actionText}`,
              subtitle: `by ${act.actor}`,
              meta: act.meta,
              severity: act.iconType === "minus_red" ? "High" : "Low",
              details: act.details,
              href: "/platform-admin/audit-logs",
            }));
            setAlerts((prev) => [
              ...prev.filter((a) => a.category !== "Audit Logs"),
              ...auditItems,
            ]);
          }
        }
      } catch (err) {
        console.error("Failed to load platform data in dashboard:", err);
      }
    }

    loadServerData();

    const onOrgChanged = () => {
      loadServerData();
    };
    window.addEventListener("proshikhon-organizations-changed", onOrgChanged);
    // organizations update their own details too: keep the open screen current
    const stopLive = onLiveSync(loadServerData);
    return () => {
      mounted = false;
      stopLive();
      window.removeEventListener("proshikhon-organizations-changed", onOrgChanged);
    };
  }, []);

  // Interactive menus & modals
  const [openOrgMenuId, setOpenOrgMenuId] = useState<string | null>(null);
  const [openJobMenuId, setOpenJobMenuId] = useState<string | null>(null);
  const [selectedOrg, setSelectedOrg] = useState<RecentOrgItem | null>(null);
  const [editingSeatOrg, setEditingSeatOrg] = useState<SeatOrgItem | null>(null);
  const [selectedAlert, setSelectedAlert] = useState<AlertItem | null>(null);
  const [selectedHealthTile, setSelectedHealthTile] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const menuContainerRef = useRef<HTMLDivElement>(null);

  function notify(msg: string) {
    setToastMessage(msg);
  }

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-row-menu]")) {
        setOpenOrgMenuId(null);
        setOpenJobMenuId(null);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const growthData = growthByPeriod[growthPeriod] ?? growthByPeriod["Last 6 months"];

  const filteredAlerts = alerts.filter((a) => a.category === alertTab);
  const categoryCounts: Record<AlertCategory, number> = {
    "Support Tickets": alerts.filter((a) => a.category === "Support Tickets").length,
    Infrastructure: alerts.filter((a) => a.category === "Infrastructure").length,
    "Audit Logs": alerts.filter((a) => a.category === "Audit Logs").length,
  };

  const alertsViewAllHref =
    alertTab === "Support Tickets"
      ? "/platform-admin/support"
      : alertTab === "Infrastructure"
        ? "/platform-admin/infrastructure"
        : "/platform-admin/audit-logs";

  async function toggleOrgStatus(orgId: string) {
    const current = recentOrgs.find((o) => o.id === orgId);
    const nextStatus: OrgStatus = current?.status === "Active" ? "Suspended" : "Active";
    setRecentOrgs((prev) =>
      prev.map((o) => {
        if (o.id !== orgId) return o;
        notify(`${o.name} status changed to ${nextStatus}.`);
        return { ...o, status: nextStatus };
      }),
    );
    setOpenOrgMenuId(null);

    try {
      await fetch("/api/platform/organizations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: orgId, patch: { status: nextStatus } }),
      });
      window.dispatchEvent(new CustomEvent("proshikhon-organizations-changed"));
    } catch (err) {
      console.error("Failed to update status on server:", err);
    }
  }

  async function updateSeatAllocation(orgId: string, newTotal: number, newAssigned: number) {
    const clampedTotal = Math.max(100, newTotal);
    const clampedAssigned = Math.min(clampedTotal, Math.max(0, newAssigned));
    const percent = Math.round((clampedAssigned / clampedTotal) * 100);
    setSeatOrgs((prev) =>
      prev.map((item) => (item.id === orgId ? { ...item, total: clampedTotal, assigned: clampedAssigned, percent } : item)),
    );
    setEditingSeatOrg(null);
    notify("Seat allocation updated successfully.");

    try {
      await fetch("/api/platform/organizations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: orgId,
          patch: {
            seatsTotal: clampedTotal,
            seatsUsed: clampedAssigned,
            seatPercent: percent,
          },
        }),
      });
      window.dispatchEvent(new CustomEvent("proshikhon-organizations-changed"));
    } catch (err) {
      console.error("Failed to update seats on server:", err);
    }
  }

  function completeTranscodeJob(jobId: string) {
    setTranscodeJobs((prev) =>
      prev.map((j) => {
        if (j.id !== jobId) return j;
        notify(`"${j.title}" marked as Completed (100%).`);
        return { ...j, progress: 100, status: "Completed", added: "Just now" };
      }),
    );
    setOpenJobMenuId(null);
  }

  function restartTranscodeJob(jobId: string) {
    setTranscodeJobs((prev) =>
      prev.map((j) => {
        if (j.id !== jobId) return j;
        notify(`Restarted transcoding for "${j.title}".`);
        return { ...j, progress: 15, status: "Transcoding", added: "Just now" };
      }),
    );
    setOpenJobMenuId(null);
  }

  function triggerBackgroundJob(jobId: string) {
    setBgJobs((prev) =>
      prev.map((job) => {
        if (job.id !== jobId) return job;
        notify(`Triggered "${job.jobType}" worker — queue processed.`);
        return { ...job, queue: 0, lastRun: "Just now" };
      }),
    );
  }

  function resolveAlertItem(alertId: string) {
    const target = alerts.find((a) => a.id === alertId);
    setAlerts((prev) => prev.filter((a) => a.id !== alertId));
    setSelectedAlert(null);
    if (target) notify(`Resolved "${target.title}".`);
  }

  return (
    <AppShell
      screenLabel="Screen 1"
      searchPlaceholder="Search organizations, users, courses, or anything..."
      navVariant="platform"
      sidebarFooter={["Building a smarter workforce together.", "Learn · Grow · Perform"]}
      headerTitle="Platform Dashboard"
      headerBadge="Platform Admin — Screen 1"
      user={{ name: "Platform Admin", org: "Proshikhon" }}
    >
      <div ref={menuContainerRef} className="flex flex-col gap-5">
        {/* HERO BANNER */}
        <section className="relative overflow-hidden rounded-2xl border border-[#dce9fd] bg-[linear-gradient(90deg,#e8f2ff_0%,#ecf4ff_45%,#e3effe_100%)] px-6 py-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)] sm:px-8 sm:py-6">
          <HeroBackdrop />

          <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="flex items-center gap-2.5 text-2xl font-extrabold tracking-[-0.02em] text-[#0a1636] sm:text-[27px]">
                  <span>Welcome back, <SessionName /></span>
                  <svg
                    viewBox="0 0 36 36"
                    className="h-7 w-7 flex-none"
                    role="img"
                    aria-label="Waving hand"
                  >
                    <defs>
                      <linearGradient id="wave-hand-grad" x1="0" y1="0" x2="0.8" y2="1">
                        <stop offset="0%" stopColor="#ffe066" />
                        <stop offset="55%" stopColor="#ffc107" />
                        <stop offset="100%" stopColor="#f59e0b" />
                      </linearGradient>
                    </defs>
                    {/* Bottom-left & top-right blue motion marks */}
                    <path
                      d="M5.8 20.5c-.9 2.1-.4 4.4 1.2 6"
                      stroke="#7e9fd4"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <path
                      d="M24.2 5.5c2.2.8 3.8 2.6 4.3 4.9"
                      stroke="#7e9fd4"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      fill="none"
                    />
                    {/* Palm & fingers */}
                    <g transform="rotate(-14 18 19)">
                      <rect x="11.2" y="7.5" width="3.3" height="11.5" rx="1.65" fill="url(#wave-hand-grad)" stroke="#e09100" strokeWidth="0.4" />
                      <rect x="14.9" y="5.5" width="3.4" height="13" rx="1.7" fill="url(#wave-hand-grad)" stroke="#e09100" strokeWidth="0.4" />
                      <rect x="18.7" y="6.8" width="3.3" height="12" rx="1.65" fill="url(#wave-hand-grad)" stroke="#e09100" strokeWidth="0.4" />
                      <rect x="22.2" y="9.5" width="3.1" height="10.5" rx="1.55" fill="url(#wave-hand-grad)" stroke="#e09100" strokeWidth="0.4" />
                      <path
                        d="M11.2 15.5H25.3V22c0 4.6-3.3 8.2-7.5 8.2-4.1 0-7.4-3.3-7.5-7.6l-.1-3.2 -2.2-1.8c-1.1-.9-1.3-2.4-.4-3.4.8-.9 2.2-1 3.2-.1l.4.4Z"
                        fill="url(#wave-hand-grad)"
                      />
                      <path
                        d="M13.5 20.5c1.5 2.2 4.5 3.2 7.5 2.4"
                        stroke="#d97706"
                        strokeWidth="0.9"
                        strokeLinecap="round"
                        fill="none"
                        opacity="0.55"
                      />
                    </g>
                  </svg>
                </h2>
                <span className="rounded-full bg-[#d5e5ff] px-4 py-1 text-[13px] font-semibold text-[#1860ff]">
                  Platform Admin — Screen 1
                </span>
              </div>
              <p className="mt-1.5 text-sm text-[#33476b] sm:text-[15px]">
                You&apos;re monitoring the Proshikhon ecosystem across all organizations.
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-x-7 gap-y-2 text-[13px] font-medium text-[#3b4e72]">
                <Link href="/platform-admin/infrastructure" className="flex items-center gap-2 hover:text-[#1a5cff]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#16a34a]" />
                  All systems operational
                </Link>
                <Link href="/platform-admin/organizations" className="flex items-center gap-1.5 hover:text-[#1a5cff]">
                  <Users className="h-4 w-4 text-[#475b82]" />
                  {totalOrgs} organizations
                </Link>
                <Link href="/platform-admin/users" className="flex items-center gap-1.5 hover:text-[#1a5cff]">
                  <User className="h-4 w-4 text-[#475b82]" />
                  12,482 learners
                </Link>
                <Link href="/platform-admin/reports" className="flex items-center gap-1.5 hover:text-[#1a5cff]">
                  <Globe className="h-4 w-4 text-[#475b82]" />
                  Growing together
                </Link>
              </div>
            </div>

            <div className="max-w-[215px] flex-none text-left lg:mr-4">
              <p className="text-[14.5px] font-medium leading-[1.4] text-[#2c4370]">
                Empowering
                <br />
                organizations through
                <br />
                continuous learning.
              </p>
              <span className="mt-2.5 block h-[2.5px] w-7 rounded-full bg-[#3b66c4]" />
            </div>
          </div>
        </section>

        {/* ROW 1: 4 TOP KPI CARDS */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {/* Card 1: Total Organizations */}
          <Link
            href="/platform-admin/organizations"
            className="group flex items-start gap-3.5 rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)] transition-all hover:border-[#bfd6fd] hover:shadow-md"
          >
            <span className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-[#eef4ff] text-[#1a5cff]">
              <Building2 className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1 text-xs font-medium text-slate-500">
                <span>Total Organizations</span>
                <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#1a5cff]" />
              </div>
              <p className="mt-1 text-[28px] font-extrabold leading-none tracking-tight text-[#0f1b3d]">{totalOrgs}</p>
              <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-emerald-600">
                <ArrowUp className="h-3.5 w-3.5 stroke-[2.5]" />
                +3 this month
              </p>
            </div>
          </Link>

          {/* Card 2: Active Learners */}
          <Link
            href="/platform-admin/users"
            className="group flex items-start gap-3.5 rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)] transition-all hover:border-[#bfd6fd] hover:shadow-md"
          >
            <span className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-[#eef4ff] text-[#1a5cff]">
              <Users className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1 text-xs font-medium text-slate-500">
                <span>Active Learners</span>
                <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#1a5cff]" />
              </div>
              <p className="mt-1 text-[28px] font-extrabold leading-none tracking-tight text-[#0f1b3d]">12,482</p>
              <p className="mt-2 flex items-center gap-1 text-xs">
                <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-600">
                  <ArrowUp className="h-3.5 w-3.5 stroke-[2.5]" />
                  +12%
                </span>
                <span className="text-slate-500">from last month</span>
              </p>
            </div>
          </Link>

          {/* Card 3: Allocated Seats */}
          <Link
            href="/platform-admin/seats"
            className="group flex items-start gap-3.5 rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)] transition-all hover:border-[#bfd6fd] hover:shadow-md"
          >
            <span className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-[#eef4ff] text-[#1a5cff]">
              <Armchair className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1 text-xs font-medium text-slate-500">
                <span>Allocated Seats</span>
                <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#1a5cff]" />
              </div>
              <p className="mt-1 text-[28px] font-extrabold leading-none tracking-tight text-[#0f1b3d]">15,000</p>
              <p className="mt-1.5 text-xs font-semibold text-[#1a5cff]">72% utilization</p>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-[#1a5cff]" style={{ width: "72%" }} />
              </div>
            </div>
          </Link>

          {/* Card 4: Monthly Growth */}
          <Link
            href="/platform-admin/reports"
            className="group flex items-start gap-3.5 rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)] transition-all hover:border-[#bfd6fd] hover:shadow-md"
          >
            <span className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-[#eef4ff] text-[#1a5cff]">
              <BarChart3 className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1 text-xs font-medium text-slate-500">
                <span>Monthly Growth</span>
                <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#1a5cff]" />
              </div>
              <p className="mt-1 text-[28px] font-extrabold leading-none tracking-tight text-[#0f1b3d]">+18%</p>
              <p className="mt-2 text-xs text-slate-500">Learners, MoM</p>
            </div>
          </Link>
        </div>

        {/* ROW 2: SYSTEM HEALTH | ORGANIZATION GROWTH | SEAT ALLOCATION */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* Card 2A: System Health */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#0f1b3d]">System Health</h3>
              <Link
                href="/platform-admin/infrastructure"
                className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 hover:underline"
              >
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                All systems operational
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setSelectedHealthTile("API Uptime")}
                className="flex items-start gap-2 rounded-xl border border-slate-100 bg-[#fbfcfe] px-2.5 py-3 text-left transition-colors hover:border-[#bfd6fd] hover:bg-[#f5f9ff]"
              >
                <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <Activity className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="whitespace-nowrap text-[11px] tracking-tight text-slate-500">API Uptime</p>
                  <p className="mt-0.5 text-lg font-extrabold leading-tight text-[#0f1b3d]">99.98%</p>
                  <p className="mt-0.5 text-xs font-medium text-emerald-600">Operational</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedHealthTile("Database Health")}
                className="flex items-start gap-2 rounded-xl border border-slate-100 bg-[#fbfcfe] px-2.5 py-3 text-left transition-colors hover:border-[#bfd6fd] hover:bg-[#f5f9ff]"
              >
                <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <Database className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="whitespace-nowrap text-[11px] tracking-tight text-slate-500">Database Health</p>
                  <p className="mt-0.5 text-lg font-extrabold leading-tight text-[#0f1b3d]">Healthy</p>
                  <p className="mt-0.5 text-xs text-slate-500">Response time 24ms</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedHealthTile("Storage Usage")}
                className="flex items-start gap-2 rounded-xl border border-slate-100 bg-[#fbfcfe] px-2.5 py-3 text-left transition-colors hover:border-[#bfd6fd] hover:bg-[#f5f9ff]"
              >
                <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-violet-50 text-violet-600">
                  <Layers className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="whitespace-nowrap text-[11px] tracking-tight text-slate-500">Storage Usage</p>
                  <p className="mt-0.5 text-lg font-extrabold leading-tight text-[#0f1b3d]">68%</p>
                  <p className="mt-0.5 text-xs text-slate-500">1.36 TB of 2 TB</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedHealthTile("Worker Queue Health")}
                className="flex items-start gap-2 rounded-xl border border-slate-100 bg-[#fbfcfe] px-2.5 py-3 text-left transition-colors hover:border-[#bfd6fd] hover:bg-[#f5f9ff]"
              >
                <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <Settings className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="whitespace-nowrap text-[11px] tracking-tight text-slate-500">Worker Queue Health</p>
                  <p className="mt-0.5 text-lg font-extrabold leading-tight text-[#0f1b3d]">Healthy</p>
                  <p className="mt-0.5 text-xs text-slate-500">3 of 3 workers online</p>
                </div>
              </button>
            </div>
          </div>

          {/* Card 2B: Organization Growth */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#0f1b3d]">Organization Growth</h3>
              <div className="relative">
                <select
                  value={growthPeriod}
                  onChange={(e) => setGrowthPeriod(e.target.value)}
                  aria-label="Select organization growth period"
                  className="h-8 appearance-none rounded-lg border border-slate-200 bg-slate-50/70 pl-3 pr-7 text-xs font-medium text-slate-600 focus:border-[#1a5cff] focus:outline-none"
                >
                  <option value="Last 6 months">Last 6 months</option>
                  <option value="Last 3 months">Last 3 months</option>
                  <option value="Last 12 months">Last 12 months</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            <div className="mb-2 flex items-center justify-center gap-1.5 text-xs font-medium text-slate-600">
              <span className="h-3 w-3 rounded-xs bg-[#93c5fd]" />
              Total Organizations
            </div>

            <OrganizationGrowthChart
              data={growthData}
              onBarClick={(item) => notify(`${item.label}: ${item.value} total organizations active`)}
            />
          </div>

          {/* Card 2C: Seat Allocation (Top Organizations) */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#0f1b3d]">Seat Allocation (Top Organizations)</h3>
              <Link href="/platform-admin/seats" className="text-xs font-semibold text-[#1a5cff] hover:underline">
                View all
              </Link>
            </div>

            <ul className="space-y-3.5">
              {seatOrgs.map((item) => (
                <li key={item.id}>
                  <div className="group flex w-full items-center gap-3 rounded-lg p-1 text-left transition-colors hover:bg-slate-50">
                    <Link href={`/platform-admin/organizations/${item.id}`} className="flex-none">
                      <OrgLogo code={item.code} name={item.name} size="sm" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <Link
                          href={`/platform-admin/organizations/${item.id}`}
                          className="truncate text-sm font-semibold text-[#0f1b3d] hover:text-[#1a5cff]"
                        >
                          {item.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => setEditingSeatOrg(item)}
                          className="flex-none text-xs font-medium text-slate-500 hover:text-[#1a5cff]"
                        >
                          {item.assigned.toLocaleString()} / {item.total.toLocaleString()}
                        </button>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-[#2563eb] transition-all"
                          style={{ width: `${item.percent}%` }}
                        />
                      </div>
                    </div>
                    <span className="w-10 flex-none text-right text-xs font-bold text-[#0f1b3d]">{item.percent}%</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* ROW 3: RECENT ORGANIZATIONS (7 cols) | ALERTS & SUPPORT (5 cols) */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Card 3A: Recent Organizations */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)] lg:col-span-7">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#0f1b3d]">Recent Organizations</h3>
              <Link href="/platform-admin/organizations" className="text-xs font-semibold text-[#1a5cff] hover:underline">
                View all
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-sm">
                <thead>
                  <tr className="whitespace-nowrap border-b border-slate-100 text-left text-xs font-medium text-slate-500">
                    <th className="py-2.5 pr-2.5 font-medium">Organization Name</th>
                    <th className="py-2.5 pr-2.5 font-medium">Admin</th>
                    <th className="py-2.5 pr-2.5 font-medium">Plan</th>
                    <th className="py-2.5 pr-2.5 font-medium">Active Learners</th>
                    <th className="py-2.5 pr-2.5 font-medium">Status</th>
                    <th className="py-2.5 pr-2.5 font-medium">Created</th>
                    <th className="w-8 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100/80 whitespace-nowrap text-[12.5px]">
                  {recentOrgs.map((org) => (
                    <tr key={org.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-2.5">
                        <Link
                          href={`/platform-admin/organizations/${org.id}`}
                          className="flex items-center gap-2.5 text-left font-semibold text-[#0f1b3d] hover:text-[#1a5cff]"
                        >
                          <OrgLogo code={org.code} name={org.name} size="sm" />
                          <span>{org.name}</span>
                        </Link>
                      </td>
                      <td className="py-2.5 pr-2.5 text-slate-600">{org.admin}</td>
                      <td className="py-2.5 pr-2.5 text-slate-600">{org.plan}</td>
                      <td className="py-2.5 pr-2.5 font-medium text-slate-700">{org.activeLearners}</td>
                      <td className="py-2.5 pr-2.5">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 font-medium",
                            org.status === "Active" ? "text-emerald-600" : "text-rose-600",
                          )}
                        >
                          <span
                            className={cn(
                              "h-2 w-2 rounded-full",
                              org.status === "Active" ? "bg-emerald-500" : "bg-rose-500",
                            )}
                          />
                          {org.status}
                        </span>
                      </td>
                      <td className="py-2.5 pr-2.5 whitespace-nowrap text-slate-500">{org.created}</td>
                      <td className="relative py-2.5 text-right" data-row-menu>
                        <button
                          type="button"
                          onClick={() => setOpenOrgMenuId(openOrgMenuId === org.id ? null : org.id)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                          aria-label={`Actions for ${org.name}`}
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>
                        {openOrgMenuId === org.id && (
                          <div className="absolute right-0 top-full z-30 mt-1 w-48 rounded-xl border border-slate-100 bg-white py-1.5 text-left text-xs shadow-popover">
                            <Link
                              href={`/platform-admin/organizations/${org.id}`}
                              className="block w-full px-3.5 py-2 font-medium text-slate-700 hover:bg-slate-50"
                            >
                              View Organization Details
                            </Link>
                            <button
                              type="button"
                              onClick={() => {
                                const match = seatOrgs.find((s) => s.code === org.code);
                                if (match) setEditingSeatOrg(match);
                                setOpenOrgMenuId(null);
                              }}
                              className="block w-full px-3.5 py-2 font-medium text-slate-700 hover:bg-slate-50"
                            >
                              Manage Seat Allocation
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleOrgStatus(org.id)}
                              className="block w-full px-3.5 py-2 font-medium text-amber-700 hover:bg-slate-50"
                            >
                              {org.status === "Active" ? "Suspend Organization" : "Activate Organization"}
                            </button>
                            <Link
                              href="/platform-admin/organizations"
                              className="block w-full px-3.5 py-2 font-medium text-[#1a5cff] hover:bg-slate-50"
                            >
                              Open in Directory
                            </Link>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Card 3B: Alerts & Support */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)] lg:col-span-5">
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#0f1b3d]">Alerts &amp; Support</h3>
              <Link href={alertsViewAllHref} className="text-xs font-semibold text-[#1a5cff] hover:underline">
                View all
              </Link>
            </div>

            <div className="mb-4 flex flex-wrap gap-2">
              {(["Support Tickets", "Infrastructure", "Audit Logs"] as AlertCategory[]).map((category) => {
                const isActive = alertTab === category;
                const count = categoryCounts[category];
                const badgeClass = isActive
                  ? "bg-[#1a5cff] text-white"
                  : category === "Infrastructure"
                    ? "bg-rose-100 text-rose-600"
                    : "bg-slate-200 text-slate-700";

                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setAlertTab(category)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                      isActive
                        ? "bg-[#eef4ff] text-[#1a5cff]"
                        : "bg-slate-50 text-slate-600 hover:bg-slate-100",
                    )}
                  >
                    {category}
                    <span className={cn("flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold", badgeClass)}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {filteredAlerts.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-400">All items in {alertTab} have been resolved.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {filteredAlerts.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedAlert(item)}
                      className="group flex w-full items-center gap-3 py-3 text-left transition-colors first:pt-1 last:pb-1 hover:bg-slate-50/70"
                    >
                      {item.icon === "alert" ? (
                        <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-rose-50 text-rose-500">
                          <AlertCircle className="h-5 w-5" />
                        </span>
                      ) : item.icon === "info" ? (
                        <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-blue-50 text-[#1a5cff]">
                          <Info className="h-5 w-5" />
                        </span>
                      ) : (
                        <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-violet-50 text-violet-600">
                          <FileText className="h-5 w-5" />
                        </span>
                      )}

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-bold text-[#0f1b3d] group-hover:text-[#1a5cff]">
                          {item.title}
                        </p>
                        <p className="truncate text-xs text-slate-500">{item.subtitle}</p>
                      </div>

                      <div className="flex flex-none items-center gap-2.5">
                        <span className="text-xs text-slate-400">{item.meta}</span>
                        <span
                          className={cn(
                            "rounded-md px-2.5 py-0.5 text-xs font-semibold",
                            item.severity === "High"
                              ? "bg-rose-100/90 text-rose-600"
                              : item.severity === "Medium"
                                ? "bg-amber-100/90 text-amber-700"
                                : "bg-emerald-100/90 text-emerald-700",
                          )}
                        >
                          {item.severity}
                        </span>
                        <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* ROW 4: TRANSCODING QUEUE (5 cols) | BACKGROUND JOBS (4 cols) | INSIGHTS PROMO (3 cols) */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Card 4A: Transcoding Queue */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)] lg:col-span-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#0f1b3d]">Transcoding Queue</h3>
              <Link href="/platform-admin/transcoding" className="text-xs font-semibold text-[#1a5cff] hover:underline">
                View all
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="whitespace-nowrap border-b border-slate-100 text-left font-medium text-slate-500">
                    <th className="py-2.5 pr-2 font-medium">Title</th>
                    <th className="py-2.5 pr-2 font-medium">Organization</th>
                    <th className="py-2.5 pr-2 font-medium">Progress</th>
                    <th className="py-2.5 pr-2 font-medium">Status</th>
                    <th className="py-2.5 pr-2 font-medium">Added</th>
                    <th className="w-7 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100/80 text-[11.5px]">
                  {transcodeJobs.map((job) => {
                    const isCompleted = job.status === "Completed";
                    return (
                      <tr key={job.id} className="hover:bg-slate-50/70">
                        <td className="max-w-[105px] truncate whitespace-nowrap py-3 pr-2 font-semibold text-[#0f1b3d]" title={job.title}>{job.title}</td>
                        <td className="py-3 pr-2 text-slate-600">{job.organization}</td>
                        <td className="py-3 pr-2">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-10 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-[#2563eb] transition-all"
                                style={{ width: `${job.progress}%` }}
                              />
                            </div>
                            <span className="w-7 font-medium text-slate-700">{job.progress}%</span>
                          </div>
                        </td>
                        <td className="py-3 pr-2">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5 whitespace-nowrap font-medium",
                              isCompleted ? "text-emerald-600" : "text-[#1a5cff]",
                            )}
                          >
                            <span
                              className={cn(
                                "h-2 w-2 rounded-full",
                                isCompleted ? "bg-emerald-500" : "bg-[#1a5cff]",
                              )}
                            />
                            {job.status}
                          </span>
                        </td>
                        <td className="py-3 pr-2 whitespace-nowrap text-slate-500">{job.added}</td>
                        <td className="relative py-3 text-right" data-row-menu>
                          <button
                            type="button"
                            onClick={() => setOpenJobMenuId(openJobMenuId === job.id ? null : job.id)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                            aria-label={`Actions for ${job.title}`}
                          >
                            <MoreVertical className="h-4 w-4" />
                          </button>
                          {openJobMenuId === job.id && (
                            <div className="absolute right-0 top-full z-30 mt-1 w-44 rounded-xl border border-slate-100 bg-white py-1.5 text-left text-xs shadow-popover">
                              {!isCompleted && (
                                <button
                                  type="button"
                                  onClick={() => completeTranscodeJob(job.id)}
                                  className="block w-full px-3.5 py-2 font-medium text-emerald-700 hover:bg-slate-50"
                                >
                                  Mark Completed (100%)
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => restartTranscodeJob(job.id)}
                                className="block w-full px-3.5 py-2 font-medium text-slate-700 hover:bg-slate-50"
                              >
                                Restart Transcoding
                              </button>
                              <Link
                                href="/platform-admin/transcoding"
                                className="block w-full px-3.5 py-2 font-medium text-[#1a5cff] hover:bg-slate-50"
                              >
                                Open Transcoding Queue
                              </Link>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Card 4B: Background Jobs */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)] lg:col-span-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#0f1b3d]">Background Jobs</h3>
              <Link href="/platform-admin/infrastructure" className="text-xs font-semibold text-[#1a5cff] hover:underline">
                View all
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[320px] border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-left font-medium text-slate-500">
                    <th className="py-2.5 pr-2 font-medium">Job Type</th>
                    <th className="py-2.5 pr-2 font-medium">Status</th>
                    <th className="py-2.5 pr-2 font-medium">Queue</th>
                    <th className="py-2.5 font-medium">Last Run</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100/80 text-[11.5px]">
                  {bgJobs.map((job) => (
                    <tr
                      key={job.id}
                      onClick={() => triggerBackgroundJob(job.id)}
                      title="Click to run job now"
                      className="cursor-pointer hover:bg-slate-50/80"
                    >
                      <td className="py-2.5 pr-2 font-semibold text-[#0f1b3d]">{job.jobType}</td>
                      <td className="py-2.5 pr-2">
                        <span className="inline-flex items-center gap-1.5 font-medium text-emerald-600">
                          <span className="h-2 w-2 rounded-full bg-emerald-500" />
                          {job.status}
                        </span>
                      </td>
                      <td className="py-2.5 pr-2 font-medium text-slate-700">{job.queue}</td>
                      <td className="py-2.5 whitespace-nowrap text-slate-500">{job.lastRun}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Card 4C: Dive deeper into platform insights */}
          <div className="flex flex-col justify-between rounded-xl border border-[#d8e6fc] bg-gradient-to-br from-[#f1f6ff] via-[#ebf3ff] to-[#e2edff] p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)] lg:col-span-3">
            <div className="flex items-start gap-3.5">
              <span className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-white text-[#1a5cff] shadow-xs">
                <BarChart3 className="h-6 w-6" />
              </span>
              <div className="min-w-0">
                <h3 className="text-[15px] font-extrabold leading-snug text-[#0f1b3d]">
                  Dive deeper into platform insights
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  View detailed analytics, usage reports, and organization performance.
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2.5">
              <Link
                href="/platform-admin/reports"
                className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#1a5cff] px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#1450e6] sm:text-[13px]"
              >
                View Global Reports
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/platform-admin/organizations/new"
                className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-[#c5dafb] bg-white px-4 text-xs font-semibold text-[#1a5cff] transition-colors hover:bg-[#f8fbff] sm:text-[13px]"
              >
                <Plus className="h-4 w-4" />
                Add Organization
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL 1: Organization Details */}
      {selectedOrg && (
        <DialogModal title={selectedOrg.name} onClose={() => setSelectedOrg(null)}>
          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3.5">
              <OrgLogo code={selectedOrg.code} name={selectedOrg.name} size="md" />
              <div>
                <p className="font-bold text-[#0f1b3d]">{selectedOrg.name}</p>
                <p className="text-xs text-slate-500">
                  Admin: {selectedOrg.admin} · Created {selectedOrg.created}
                </p>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-slate-100 p-3">
                <dt className="text-slate-400">Subscription Plan</dt>
                <dd className="mt-1 text-sm font-bold text-[#0f1b3d]">{selectedOrg.plan}</dd>
              </div>
              <div className="rounded-lg border border-slate-100 p-3">
                <dt className="text-slate-400">Active Learners</dt>
                <dd className="mt-1 text-sm font-bold text-[#0f1b3d]">{selectedOrg.activeLearners.toLocaleString()}</dd>
              </div>
            </dl>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  toggleOrgStatus(selectedOrg.id);
                  setSelectedOrg(null);
                }}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {selectedOrg.status === "Active" ? "Suspend Tenant" : "Activate Tenant"}
              </button>
              <Link
                href={`/platform-admin/organizations/${selectedOrg.id}`}
                className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1450e6]"
              >
                View Full Details (Screen 4)
              </Link>
            </div>
          </div>
        </DialogModal>
      )}

      {/* MODAL 2: Seat Allocation Editor */}
      {editingSeatOrg && (
        <SeatEditorModal
          org={editingSeatOrg}
          onClose={() => setEditingSeatOrg(null)}
          onSave={(total, assigned) => updateSeatAllocation(editingSeatOrg.id, total, assigned)}
        />
      )}

      {/* MODAL 3: Alert / Support Ticket Inspector */}
      {selectedAlert && (
        <DialogModal title={selectedAlert.title} onClose={() => setSelectedAlert(null)}>
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs">
              <span className="font-semibold text-slate-700">{selectedAlert.subtitle}</span>
              <span className="text-slate-400">{selectedAlert.meta}</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">{selectedAlert.details}</p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => resolveAlertItem(selectedAlert.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
              >
                <CheckCircle2 className="h-4 w-4" />
                Mark Resolved
              </button>
              <Link
                href={selectedAlert.href}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1450e6]"
              >
                Open in {selectedAlert.category}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </DialogModal>
      )}

      {/* MODAL 4: System Health Diagnostic */}
      {selectedHealthTile && (
        <DialogModal title={`System Health — ${selectedHealthTile}`} onClose={() => setSelectedHealthTile(null)}>
          <div className="space-y-4 text-xs text-slate-600">
            <p className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3.5 py-2.5 font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              {selectedHealthTile} is operating normally with zero active alerts.
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  notify(`Diagnostic ping completed for ${selectedHealthTile} (22ms).`);
                  setSelectedHealthTile(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Run Health Check
              </button>
              <Link
                href="/platform-admin/infrastructure"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-4 py-2 font-semibold text-white hover:bg-[#1450e6]"
              >
                Infrastructure Dashboard
              </Link>
            </div>
          </div>
        </DialogModal>
      )}

      {/* TOAST NOTIFICATION */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl bg-[#0f1b3d] px-4 py-3 text-xs font-semibold text-white shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </AppShell>
  );
}

function OrganizationGrowthChart({
  data,
  onBarClick,
}: {
  data: { label: string; value: number }[];
  onBarClick: (item: { label: string; value: number }) => void;
}) {
  const width = 440;
  const height = 175;
  const padLeft = 28;
  const padRight = 12;
  const padTop = 22;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const maxVal = 30;
  const ticks = [0, 10, 20, 30];

  const slotW = plotW / data.length;
  const barW = Math.min(36, slotW * 0.56);
  const yFor = (v: number) => padTop + plotH - (v / maxVal) * plotH;

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full select-none">
        <defs>
          <linearGradient id="org-growth-bar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#93c5fd" />
            <stop offset="100%" stopColor="#7dd3fc" />
          </linearGradient>
        </defs>
        {ticks.map((t) => {
          const y = yFor(t);
          return (
            <g key={t}>
              <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#f1f5f9" strokeWidth={1} />
              <text x={padLeft - 8} y={y + 4} fontSize={11} fill="#64748b" textAnchor="end">
                {t}
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const x = padLeft + i * slotW + (slotW - barW) / 2;
          const y = yFor(d.value);
          const h = Math.max(4, padTop + plotH - y);
          return (
            <g
              key={d.label}
              onClick={() => onBarClick(d)}
              className="cursor-pointer transition-opacity hover:opacity-85"
            >
              <text
                x={x + barW / 2}
                y={y - 6}
                fontSize={11.5}
                fontWeight={700}
                fill="#0f1b3d"
                textAnchor="middle"
              >
                {d.value}
              </text>
              <rect x={x} y={y} width={barW} height={h} rx={5} fill="url(#org-growth-bar)" />
              <text x={x + barW / 2} y={height - 7} fontSize={11} fill="#475569" textAnchor="middle">
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function DialogModal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f1b3d]/40 p-4 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h4 className="text-base font-bold text-[#0f1b3d]">{title}</h4>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function SeatEditorModal({
  org,
  onClose,
  onSave,
}: {
  org: SeatOrgItem;
  onClose: () => void;
  onSave: (total: number, assigned: number) => void;
}) {
  const [total, setTotal] = useState(org.total);
  const [assigned, setAssigned] = useState(org.assigned);

  return (
    <DialogModal title={`Seat Allocation — ${org.name}`} onClose={onClose}>
      <div className="space-y-4 text-xs">
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="font-semibold text-slate-600">Assigned Seats</span>
            <input
              type="number"
              value={assigned}
              onChange={(e) => setAssigned(Number(e.target.value))}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-sm font-semibold text-[#0f1b3d]"
            />
          </label>
          <label className="block">
            <span className="font-semibold text-slate-600">Total Seat Limit</span>
            <input
              type="number"
              value={total}
              onChange={(e) => setTotal(Number(e.target.value))}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-sm font-semibold text-[#0f1b3d]"
            />
          </label>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-3.5 py-2 font-semibold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onSave(total, assigned)}
            className="rounded-lg bg-[#1a5cff] px-4 py-2 font-semibold text-white hover:bg-[#1450e6]"
          >
            Save Changes
          </button>
        </div>
      </div>
    </DialogModal>
  );
}
