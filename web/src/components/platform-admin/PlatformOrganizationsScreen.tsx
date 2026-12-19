"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { onLiveSync } from "@/lib/liveSync";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  FileText,
  MinusCircle,
  MoreVertical,
  Palette,
  Plus,
  Search,
  Settings,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { OrgLogo } from "@/components/common/OrgLogo";
import { cn } from "@/lib/utils";
import { HeroBackdrop } from "@/components/layout/HeroBackdrop";
import type { LoadStatus } from "@/lib/usePlatformCollection";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";

export type OrgPlanTier = "Enterprise" | "Business" | "Growth";
export type OrgDirectoryStatus = "Active" | "Pending" | "Trial" | "Suspended";
export type OrgIndustry = "Technology" | "Healthcare" | "Manufacturing" | "Education";

export interface DirectoryOrganization {
  id: string;
  code: string;
  name: string;
  admin: string;
  adminEmail: string;
  domain: string;
  industry: OrgIndustry;
  plan: OrgPlanTier;
  activeLearners: number;
  seatsUsed: number;
  seatsTotal: number;
  seatPercent: number;
  status: OrgDirectoryStatus;
  renewalDate: string;
  renewalSortKey: string;
  addedSortOrder: number;
  tagline?: string;
  companySize?: string;
  country?: string;
  phone?: string;
  adminTitle?: string;
  adminPhone?: string;
  adminDepartment?: string;
  brandColor?: string;
}

export interface RecentlyAddedOrgItem {
  id: string;
  code: string;
  name: string;
  admin: string;
  plan: OrgPlanTier;
  addedDate: string;
  status: "Active" | "Trial";
  industry: OrgIndustry;
  seatsTotal: number;
}

export interface TenantRequestItem {
  id: string;
  orgCode: string;
  orgName: string;
  title: string;
  subtitle: string;
  meta: string;
  badgeLabel: "Pending" | "Medium" | "Low" | "High";
  badgeTone: "warning" | "success" | "danger";
  iconType: "users" | "palette" | "chart" | "doc";
  description: string;
  actionType: "seat_increase" | "branding" | "plan_upgrade" | "access_review";
}

export interface TenantActivityItem {
  id: string;
  orgName: string;
  actionText: string;
  meta: string;
  iconType: "user_green" | "doc_blue" | "users_purple" | "gear_orange" | "minus_red";
  details: string;
  actor: string;
}

const planPillStyles: Record<OrgPlanTier, string> = {
  Enterprise: "bg-[#ede9fe] text-[#6d28d9]",
  Business: "bg-[#dbeafe] text-[#1d4ed8]",
  Growth: "bg-[#e0f2fe] text-[#0369a1]",
};

const statusPillStyles: Record<OrgDirectoryStatus, string> = {
  Active: "bg-[#dcfce7] text-[#15803d]",
  Pending: "bg-[#fef3c7] text-[#b45309]",
  Trial: "bg-[#dbeafe] text-[#1d4ed8]",
  Suspended: "bg-[#fee2e2] text-[#dc2626]",
};

export function PlatformOrganizationsScreen() {
  const [orgs, setOrgs] = useState<DirectoryOrganization[]>([]);
  const [requests, setRequests] = useState<TenantRequestItem[]>([]);
  const [activities, setActivities] = useState<TenantActivityItem[]>([]);
  const [dataStatus, setDataStatus] = useState<LoadStatus>("loading");

  // Derive recently added dynamically from the organizations list
  const recentAdded: RecentlyAddedOrgItem[] = useMemo(() => {
    {
      return orgs.slice(0, 4).map((o) => ({
        id: o.id,
        code: o.code,
        name: o.name,
        admin: o.admin,
        plan: o.plan,
        addedDate: o.renewalDate,
        status: o.status === "Trial" ? "Trial" : "Active",
        industry: o.industry,
        seatsTotal: o.seatsTotal,
      }));
    }
  }, [orgs]);

  const tenantHealth = useMemo(
    () =>
      (["Active", "Trial", "Pending", "Suspended"] as const).map((label) => ({
        label,
        count: orgs.filter((o) => o.status === label).length,
        stroke: label === "Active" ? "#10b981" : label === "Trial" ? "#2563eb" : label === "Pending" ? "#f59e0b" : "#ef4444",
      })),
    [orgs],
  );

  // Fetch live organizations from local SQLite server database
  useEffect(() => {
    let mounted = true;
    async function loadServerData() {
      try {
        const res = await fetch("/api/platform/organizations", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.error ?? "load failed");
        if (!mounted) return;
        setOrgs(Array.isArray(data.organizations) ? data.organizations : []);
        setActivities(Array.isArray(data.activities) ? data.activities : []);
        setRequests(Array.isArray(data.requests) ? data.requests : []);
        setDataStatus("ready");
      } catch (err) {
        console.error("Failed to load organizations from server:", err);
        if (mounted) setDataStatus("error");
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

  // Search & Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [planFilter, setPlanFilter] = useState<string>("All Plans");
  const [statusFilter, setStatusFilter] = useState<string>("All Statuses");
  const [industryFilter, setIndustryFilter] = useState<string>("All Industries");
  const [sortBy, setSortBy] = useState<string>("Recently Added");
  const [expiringOnly, setExpiringOnly] = useState<boolean>(false);

  // Selection & Row Action states
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Modals & Notification Toast
  const [viewingOrg, setViewingOrg] = useState<DirectoryOrganization | null>(null);
  const [editingOrg, setEditingOrg] = useState<DirectoryOrganization | null>(null);
  const [selectedRequest, setSelectedRequest] = useState<TenantRequestItem | null>(null);
  const [selectedActivity, setSelectedActivity] = useState<TenantActivityItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const directoryRef = useRef<HTMLDivElement>(null);

  function notify(msg: string) {
    setToastMessage(msg);
  }

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3400);
    return () => clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-org-row-menu]")) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const filteredOrgs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = orgs.filter((org) => {
      if (q) {
        const matches =
          org.name.toLowerCase().includes(q) ||
          org.admin.toLowerCase().includes(q) ||
          org.plan.toLowerCase().includes(q) ||
          org.code.toLowerCase().includes(q) ||
          org.industry.toLowerCase().includes(q);
        if (!matches) return false;
      }
      if (planFilter !== "All Plans" && org.plan !== planFilter) return false;
      if (statusFilter !== "All Statuses" && org.status !== statusFilter) return false;
      if (industryFilter !== "All Industries" && org.industry !== industryFilter) return false;
      if (expiringOnly && !org.renewalDate.startsWith("Jun")) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "Name (A-Z)") return a.name.localeCompare(b.name);
      if (sortBy === "Seat Usage") return b.seatPercent - a.seatPercent;
      if (sortBy === "Active Learners") return b.activeLearners - a.activeLearners;
      if (sortBy === "Renewal Date") return a.renewalSortKey.localeCompare(b.renewalSortKey);
      return a.addedSortOrder - b.addedSortOrder;
    });
  }, [orgs, searchQuery, planFilter, statusFilter, industryFilter, sortBy, expiringOnly]);

  const allSelected = filteredOrgs.length > 0 && filteredOrgs.every((o) => selectedIds.has(o.id));

  function toggleSelectAll() {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredOrgs.map((o) => o.id)));
    }
  }

  function toggleSelectOne(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function resetAllFilters() {
    setSearchQuery("");
    setPlanFilter("All Plans");
    setStatusFilter("All Statuses");
    setIndustryFilter("All Industries");
    setSortBy("Recently Added");
    setExpiringOnly(false);
  }

  function exportOrganizationsCsv() {
    const targetRows =
      selectedIds.size > 0 ? filteredOrgs.filter((o) => selectedIds.has(o.id)) : filteredOrgs;
    const header = [
      "Organization Name",
      "Code",
      "Admin",
      "Plan",
      "Industry",
      "Active Learners",
      "Seats Used",
      "Seats Total",
      "Seat Usage %",
      "Status",
      "Renewal Date",
    ];
    const csvLines = [
      header.join(","),
      ...targetRows.map((o) =>
        [
          `"${o.name}"`,
          o.code,
          `"${o.admin}"`,
          o.plan,
          o.industry,
          o.activeLearners,
          o.seatsUsed,
          o.seatsTotal,
          `${o.seatPercent}%`,
          o.status,
          `"${o.renewalDate}"`,
        ].join(","),
      ),
    ];
    const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "proshikhon-organizations.csv";
    a.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${targetRows.length} organization(s) to CSV.`);
  }

  async function updateOrgStatus(id: string, nextStatus: OrgDirectoryStatus) {
    const target = orgs.find((o) => o.id === id);
    setOrgs((prev) => prev.map((o) => (o.id === id ? { ...o, status: nextStatus } : o)));
    setOpenMenuId(null);
    if (target) {
      notify(`${target.name} status updated to ${nextStatus}.`);
      setActivities((prev) => [
        {
          id: `act-${Date.now()}`,
          orgName: target.name,
          actionText: `status changed to ${nextStatus}`,
          meta: "Just now",
          iconType: nextStatus === "Suspended" ? "minus_red" : "user_green",
          actor: "Platform Admin",
          details: `${target.name} status was manually updated to ${nextStatus} by Platform Admin.`,
        },
        ...prev.slice(0, 4),
      ]);
    }

    try {
      await fetch("/api/platform/organizations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, patch: { status: nextStatus } }),
      });
      window.dispatchEvent(new CustomEvent("proshikhon-organizations-changed"));
    } catch (err) {
      console.error("Failed to update status on server:", err);
    }
  }

  async function bulkUpdateStatus(nextStatus: OrgDirectoryStatus) {
    if (selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);
    setOrgs((prev) => prev.map((o) => (selectedIds.has(o.id) ? { ...o, status: nextStatus } : o)));
    setSelectedIds(new Set());
    notify(`Updated ${ids.length} selected organization(s) to ${nextStatus}.`);

    try {
      await Promise.all(
        ids.map((id) =>
          fetch("/api/platform/organizations", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id, patch: { status: nextStatus } }),
          }),
        ),
      );
      window.dispatchEvent(new CustomEvent("proshikhon-organizations-changed"));
    } catch (err) {
      console.error("Failed to bulk update on server:", err);
    }
  }

  async function saveOrgEdits(
    orgId: string,
    nextPlan: OrgPlanTier,
    nextSeatsTotal: number,
    nextStatus: OrgDirectoryStatus,
  ) {
    const clampedTotal = Math.max(100, nextSeatsTotal);
    const target = orgs.find((o) => o.id === orgId);
    const seatsUsed = target ? Math.min(target.seatsUsed, clampedTotal) : 0;
    const seatPercent = Math.round((seatsUsed / clampedTotal) * 100);
    const patch = {
      plan: nextPlan,
      seatsTotal: clampedTotal,
      seatsUsed,
      seatPercent,
      status: nextStatus,
    };

    setOrgs((prev) =>
      prev.map((o) => (o.id === orgId ? { ...o, ...patch } : o)),
    );
    setEditingOrg(null);
    notify("Organization subscription and seat allocation saved.");

    try {
      await fetch("/api/platform/organizations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: orgId, patch }),
      });
      window.dispatchEvent(new CustomEvent("proshikhon-organizations-changed"));
    } catch (err) {
      console.error("Failed to save org edits on server:", err);
    }
  }

  function approveRequest(req: TenantRequestItem) {
    if (req.actionType === "seat_increase") {
      setOrgs((prev) =>
        prev.map((o) => {
          if (o.code !== req.orgCode) return o;
          const seatsTotal = o.seatsTotal + 200;
          const seatPercent = Math.round((o.seatsUsed / seatsTotal) * 100);
          return { ...o, seatsTotal, seatPercent };
        }),
      );
    } else if (req.actionType === "branding") {
      setOrgs((prev) => prev.map((o) => (o.code === req.orgCode ? { ...o, status: "Active" } : o)));
    } else if (req.actionType === "plan_upgrade") {
      setOrgs((prev) => prev.map((o) => (o.code === req.orgCode ? { ...o, plan: "Enterprise" } : o)));
    } else if (req.actionType === "access_review") {
      setOrgs((prev) => prev.map((o) => (o.code === req.orgCode ? { ...o, status: "Active" } : o)));
    }

    setRequests((prev) => prev.filter((r) => r.id !== req.id));
    setSelectedRequest(null);
    notify(`Approved "${req.title}" for ${req.orgName}.`);
  }

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    planFilter !== "All Plans" ||
    statusFilter !== "All Statuses" ||
    industryFilter !== "All Industries" ||
    expiringOnly;

  if (dataStatus !== "ready") {
    return (
      <AppShell
        screenLabel="Screen 2"
        searchPlaceholder="Search organizations, users, courses, or anything..."
        navVariant="platform"
        sidebarFooter={["Building a smarter workforce together.", "Learn · Grow · Perform"]}
        headerTitle="Platform Admin"
        headerBadge="Platform Admin — Screen 2"
        user={{ name: "Platform Admin", org: "Proshikhon" }}
      >
        <PlatformDataState status={dataStatus} />
      </AppShell>
    );
  }

  return (
    <AppShell
      screenLabel="Screen 2"
      searchPlaceholder="Search organizations, users, courses, or anything..."
      navVariant="platform"
      sidebarFooter={["Building a smarter workforce together.", "Learn · Grow · Perform"]}
      headerTitle="Platform Admin"
      headerBadge="Platform Admin — Screen 2"
      user={{ name: "Platform Admin", org: "Proshikhon" }}
    >
      <div className="flex flex-col gap-5">
        {/* HERO BANNER — Matches Screen 2 Reference Image */}
        <section className="relative overflow-hidden rounded-2xl border border-[#dce9fd] bg-[linear-gradient(90deg,#e8f2ff_0%,#ecf4ff_45%,#e3effe_100%)] px-6 py-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)] sm:px-8 sm:py-6">
          <HeroBackdrop />

          <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <h1 className="text-2xl font-extrabold tracking-[-0.02em] text-[#0a1636] sm:text-[28px]">
                Organizations
              </h1>
              <p className="mt-1.5 text-sm text-[#33476b] sm:text-[15px]">
                Manage tenant organizations, subscriptions, seats, and platform access.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-6 lg:gap-8">
              {/* Export & + Add Organization Buttons */}
              <div className="flex flex-wrap items-center gap-2.5 lg:self-end">
                <button
                  type="button"
                  onClick={exportOrganizationsCsv}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#cfdcf2] bg-white px-4 text-[13.5px] font-semibold text-[#0f1b3d] shadow-2xs transition-colors hover:bg-[#f8fbff]"
                >
                  <Download className="h-4 w-4 text-[#1e293b]" />
                  Export
                </button>
                <Link
                  href="/platform-admin/organizations/new"
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#1a5cff] px-4 text-[13.5px] font-semibold text-white shadow-sm transition-colors hover:bg-[#1450e6]"
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                  Add Organization
                </Link>
              </div>

              {/* Right Tagline */}
              <div className="max-w-[190px] flex-none text-left lg:mr-2">
                <p className="text-[14px] font-medium leading-[1.4] text-[#2c4370]">
                  Stronger
                  <br />
                  organizations build
                  <br />a brighter tomorrow.
                </p>
                <span className="mt-2.5 block h-[2.5px] w-7 rounded-full bg-[#3b66c4]" />
              </div>
            </div>
          </div>
        </section>

        {/* ROW 1: 4 KPI STAT CARDS */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {/* KPI 1: Total Organizations */}
          <button
            type="button"
            onClick={() => {
              resetAllFilters();
              notify(`Showing all ${orgs.length} organizations.`);
            }}
            className={cn(
              "group flex items-start gap-3.5 rounded-xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(15,27,61,0.04)] transition-all hover:border-[#bfd6fd] hover:shadow-md",
              !hasActiveFilters ? "border-slate-200/80" : "border-slate-200/80",
            )}
          >
            <span className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-[#eef4ff] text-[#1a5cff]">
              <Building2 className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1 text-xs font-medium text-slate-500">
                <span>Total Organizations</span>
                <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#1a5cff]" />
              </div>
              <p className="mt-1 text-[28px] font-extrabold leading-none tracking-tight text-[#0f1b3d]">{orgs.length}</p>
              <p className="mt-2 flex items-center gap-1 text-xs">
                <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-600">
                  <ArrowUp className="h-3.5 w-3.5 stroke-[2.5]" />
                  +3
                </span>
                <span className="font-medium text-emerald-600">from last month</span>
              </p>
            </div>
          </button>

          {/* KPI 2: Active Tenants */}
          <button
            type="button"
            onClick={() => {
              setExpiringOnly(false);
              setStatusFilter((prev) => (prev === "Active" ? "All Statuses" : "Active"));
            }}
            className={cn(
              "group flex items-start gap-3.5 rounded-xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(15,27,61,0.04)] transition-all hover:border-[#bfd6fd] hover:shadow-md",
              statusFilter === "Active" ? "border-[#1a5cff] ring-1 ring-[#1a5cff]/20" : "border-slate-200/80",
            )}
          >
            <span className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-[#eef4ff] text-[#1a5cff]">
              <Users className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1 text-xs font-medium text-slate-500">
                <span>Active Tenants</span>
                <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#1a5cff]" />
              </div>
              <p className="mt-1 text-[28px] font-extrabold leading-none tracking-tight text-[#0f1b3d]">
                {orgs.filter((o) => o.status === "Active").length}
              </p>
              <p className="mt-2 flex items-center gap-1 text-xs">
                <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-600">
                  <ArrowUp className="h-3.5 w-3.5 stroke-[2.5]" />
                  +1
                </span>
                <span className="font-medium text-emerald-600">from last month</span>
              </p>
            </div>
          </button>

          {/* KPI 3: Pending Approvals */}
          <button
            type="button"
            onClick={() => {
              setExpiringOnly(false);
              setStatusFilter((prev) => (prev === "Pending" ? "All Statuses" : "Pending"));
            }}
            className={cn(
              "group flex items-start gap-3.5 rounded-xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(15,27,61,0.04)] transition-all hover:border-[#bfd6fd] hover:shadow-md",
              statusFilter === "Pending" ? "border-amber-500 ring-1 ring-amber-500/20" : "border-slate-200/80",
            )}
          >
            <span className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-[#fff7ed] text-[#ea580c]">
              <Clock className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1 text-xs font-medium text-slate-500">
                <span>Pending Approvals</span>
                <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#1a5cff]" />
              </div>
              <p className="mt-1 text-[28px] font-extrabold leading-none tracking-tight text-[#0f1b3d]">
                {requests.length}
              </p>
              <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-[#ea580c]">
                <ArrowDown className="h-3.5 w-3.5 stroke-[2.5]" />
                Needs review
              </p>
            </div>
          </button>

          {/* KPI 4: Expiring This Month */}
          <button
            type="button"
            onClick={() => {
              setStatusFilter("All Statuses");
              setExpiringOnly((prev) => !prev);
              setSortBy("Renewal Date");
            }}
            className={cn(
              "group flex items-start gap-3.5 rounded-xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(15,27,61,0.04)] transition-all hover:border-[#bfd6fd] hover:shadow-md",
              expiringOnly ? "border-rose-500 ring-1 ring-rose-500/20" : "border-slate-200/80",
            )}
          >
            <span className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-[#eef4ff] text-[#1a5cff]">
              <Calendar className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1 text-xs font-medium text-slate-500">
                <span>Expiring This Month</span>
                <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#1a5cff]" />
              </div>
              <p className="mt-1 text-[28px] font-extrabold leading-none tracking-tight text-[#0f1b3d]">
                {orgs.filter((o) => o.renewalDate.startsWith("Jun")).length}
              </p>
              <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-rose-600">
                <AlertCircle className="h-3.5 w-3.5 fill-rose-600 text-white" />
                Renewal required
              </p>
            </div>
          </button>
        </div>

        {/* ROW 2: SEPARATE FULL-WIDTH SEARCH & FILTER BAR CARD */}
        <div
          ref={directoryRef}
          className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-[0_1px_3px_rgba(15,27,61,0.04)] sm:px-5 lg:flex-row lg:items-end lg:justify-between"
        >
          <div className="relative min-w-[240px] flex-1 lg:max-w-[460px]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search organizations, admins, or plans..."
              className="h-10 w-full rounded-lg border border-slate-200/90 bg-[#f8fafc] pl-10 pr-4 text-[13.5px] text-slate-700 placeholder:text-slate-400 focus:border-[#1a5cff] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:flex lg:items-end">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium text-slate-500">Plan</label>
              <div className="relative">
                <select
                  value={planFilter}
                  onChange={(e) => setPlanFilter(e.target.value)}
                  aria-label="Filter by plan"
                  className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-xs font-medium text-slate-700 focus:border-[#1a5cff] focus:outline-none lg:w-36"
                >
                  <option value="All Plans">All Plans</option>
                  <option value="Enterprise">Enterprise</option>
                  <option value="Business">Business</option>
                  <option value="Growth">Growth</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium text-slate-500">Status</label>
              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter by status"
                  className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-xs font-medium text-slate-700 focus:border-[#1a5cff] focus:outline-none lg:w-36"
                >
                  <option value="All Statuses">All Statuses</option>
                  <option value="Active">Active</option>
                  <option value="Pending">Pending</option>
                  <option value="Trial">Trial</option>
                  <option value="Suspended">Suspended</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium text-slate-500">Industry</label>
              <div className="relative">
                <select
                  value={industryFilter}
                  onChange={(e) => setIndustryFilter(e.target.value)}
                  aria-label="Filter by industry"
                  className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-xs font-medium text-slate-700 focus:border-[#1a5cff] focus:outline-none lg:w-40"
                >
                  <option value="All Industries">All Industries</option>
                  <option value="Technology">Technology</option>
                  <option value="Healthcare">Healthcare</option>
                  <option value="Manufacturing">Manufacturing</option>
                  <option value="Education">Education</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-medium text-slate-500">Sort by</label>
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort organizations"
                  className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-8 text-xs font-medium text-slate-700 focus:border-[#1a5cff] focus:outline-none lg:w-40"
                >
                  <option value="Recently Added">Recently Added</option>
                  <option value="Name (A-Z)">Name (A-Z)</option>
                  <option value="Seat Usage">Seat Usage</option>
                  <option value="Active Learners">Active Learners</option>
                  <option value="Renewal Date">Renewal Date</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              </div>
            </div>
          </div>
        </div>

        {/* ROW 3: MAIN 2-COLUMN GRID (Left 8 cols: Directory + Recently Added | Right 4 cols: Health + Requests + Activity) */}
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12 xl:grid-cols-[minmax(0,1fr)_340px] xl:gap-4">
          {/* LEFT COLUMN (8 cols) */}
          <div className="flex flex-col gap-5 lg:col-span-8 xl:col-span-1">
            {/* Card: Organizations (24) */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <h2 className="text-base font-bold text-[#0f1b3d]">
                    Organizations ({hasActiveFilters ? filteredOrgs.length : orgs.length})
                  </h2>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-200"
                    >
                      Clear filters
                    </button>
                  )}
                </div>

                {selectedIds.size > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-[#1a5cff]">{selectedIds.size} selected</span>
                    <button
                      type="button"
                      onClick={exportOrganizationsCsv}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Export Selected
                    </button>
                    <button
                      type="button"
                      onClick={() => bulkUpdateStatus("Active")}
                      className="rounded-lg bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      Activate
                    </button>
                    <button
                      type="button"
                      onClick={() => bulkUpdateStatus("Suspended")}
                      className="rounded-lg bg-rose-50 px-2.5 py-1 font-semibold text-rose-600 hover:bg-rose-100"
                    >
                      Suspend
                    </button>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[690px] border-collapse text-sm">
                  <thead>
                    <tr className="whitespace-nowrap border-b border-slate-100 text-left text-[11px] font-medium text-slate-500">
                      <th className="w-9 py-3 pr-2">
                        <input
                          type="checkbox"
                          checked={allSelected}
                          onChange={toggleSelectAll}
                          aria-label="Select all organizations"
                          className="h-4 w-4 rounded border-slate-300 text-[#1a5cff] focus:ring-[#1a5cff]"
                        />
                      </th>
                      <th className="py-2.5 pr-1.5 font-medium">Organization Name</th>
                      <th className="py-2.5 pr-1.5 font-medium">Admin</th>
                      <th className="py-2.5 pr-1.5 font-medium">Plan</th>
                      <th className="py-2.5 pr-1.5 font-medium">Active Learners</th>
                      <th className="py-2.5 pr-1.5 font-medium">Seat Usage</th>
                      <th className="py-2.5 pr-1.5 font-medium">Status</th>
                      <th className="py-2.5 pr-1.5 font-medium">Renewal Date</th>
                      <th className="w-10 py-2.5 text-center font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100/90 whitespace-nowrap text-[12px]">
                    {filteredOrgs.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-10 text-center text-sm text-slate-400">
                          No organizations match the current filters.
                        </td>
                      </tr>
                    ) : (
                      filteredOrgs.map((org) => (
                        <tr key={org.id} className="transition-colors hover:bg-slate-50/70">
                          <td className="py-2.5 pr-1.5">
                            <input
                              type="checkbox"
                              checked={selectedIds.has(org.id)}
                              onChange={() => toggleSelectOne(org.id)}
                              aria-label={`Select ${org.name}`}
                              className="h-4 w-4 rounded border-slate-300 text-[#1a5cff] focus:ring-[#1a5cff]"
                            />
                          </td>
                          <td className="py-2.5 pr-1.5">
                            <Link
                              href={`/platform-admin/organizations/${org.id}`}
                              className="flex items-center gap-2.5 text-left font-semibold text-[#0f1b3d] hover:text-[#1a5cff]"
                            >
                              <OrgLogo code={org.code} name={org.name} size="sm" />
                              <span className="max-w-[118px] truncate" title={org.name}>{org.name}</span>
                            </Link>
                          </td>
                          <td className="max-w-[100px] truncate py-2.5 pr-1.5 text-slate-600" title={org.admin}>{org.admin}</td>
                          <td className="py-2.5 pr-1.5">
                            <span
                              className={cn(
                                "inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-semibold",
                                planPillStyles[org.plan],
                              )}
                            >
                              {org.plan}
                            </span>
                          </td>
                          <td className="py-2.5 pr-1.5 font-medium text-slate-700">{org.activeLearners}</td>
                          <td className="py-2.5 pr-1.5">
                            <div className="flex items-center gap-2.5">
                              <div className="w-[60px]">
                                <p className="mb-1 text-xs font-medium text-slate-600">
                                  {org.seatsUsed.toLocaleString()} / {org.seatsTotal.toLocaleString()}
                                </p>
                                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                  <div
                                    className="h-full rounded-full bg-[#1a5cff]"
                                    style={{ width: `${org.seatPercent}%` }}
                                  />
                                </div>
                              </div>
                              <span className="mt-3.5 text-xs font-medium text-slate-600">{org.seatPercent}%</span>
                            </div>
                          </td>
                          <td className="py-2.5 pr-1.5">
                            <span
                              className={cn(
                                "inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-semibold",
                                statusPillStyles[org.status],
                              )}
                            >
                              {org.status}
                            </span>
                          </td>
                          <td className="py-2.5 pr-1.5 whitespace-nowrap text-slate-600">{org.renewalDate}</td>
                          <td className="relative py-2.5 text-center" data-org-row-menu>
                            <button
                              type="button"
                              onClick={() => setOpenMenuId(openMenuId === org.id ? null : org.id)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                              aria-label={`Actions for ${org.name}`}
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>

                            {openMenuId === org.id && (
                              <div className="absolute right-2 top-full z-30 mt-1 w-48 rounded-xl border border-slate-100 bg-white py-1.5 text-left text-xs shadow-popover">
                                <Link
                                  href={`/platform-admin/organizations/${org.id}`}
                                  className="block w-full px-3.5 py-2 font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  View Organization Details
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingOrg(org);
                                    setOpenMenuId(null);
                                  }}
                                  className="block w-full px-3.5 py-2 font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  Edit Plan &amp; Seats
                                </button>
                                {org.status !== "Active" && (
                                  <button
                                    type="button"
                                    onClick={() => updateOrgStatus(org.id, "Active")}
                                    className="block w-full px-3.5 py-2 font-semibold text-emerald-600 hover:bg-slate-50"
                                  >
                                    Approve / Activate Tenant
                                  </button>
                                )}
                                {org.status !== "Suspended" && (
                                  <button
                                    type="button"
                                    onClick={() => updateOrgStatus(org.id, "Suspended")}
                                    className="block w-full px-3.5 py-2 font-semibold text-rose-600 hover:bg-slate-50"
                                  >
                                    Suspend Tenant
                                  </button>
                                )}
                                <Link
                                  href={`/platform-admin/branding?orgId=${org.id}`}
                                  className="block w-full px-3.5 py-2 font-medium text-[#1a5cff] hover:bg-slate-50"
                                >
                                  Tenant Branding (Screen 5)
                                </Link>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Card: Recently Added Organizations */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#0f1b3d]">Recently Added Organizations</h2>
                <button
                  type="button"
                  onClick={() => {
                    resetAllFilters();
                    setSortBy("Recently Added");
                    directoryRef.current?.scrollIntoView({ behavior: "smooth" });
                    notify("Sorted directory by Recently Added.");
                  }}
                  className="text-xs font-semibold text-[#1a5cff] hover:underline"
                >
                  View all
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-left text-xs font-medium text-slate-500">
                      <th className="py-2.5 pr-3 font-medium">Organization Name</th>
                      <th className="py-2.5 pr-3 font-medium">Admin</th>
                      <th className="py-2.5 pr-3 font-medium">Plan</th>
                      <th className="py-2.5 pr-3 font-medium">Added Date</th>
                      <th className="py-2.5 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100/90 text-[13px]">
                    {recentAdded.map((item) => {
                      const targetId = item.id.startsWith("ra-") ? "1" : item.id;
                      return (
                        <tr
                          key={item.id}
                          className="transition-colors hover:bg-slate-50/80"
                        >
                          <td className="py-3 pr-3">
                            <Link
                              href={`/platform-admin/organizations/${targetId}`}
                              className="flex items-center gap-2.5 font-semibold text-[#0f1b3d] hover:text-[#1a5cff]"
                            >
                              <OrgLogo code={item.code} name={item.name} size="sm" />
                              <span>{item.name}</span>
                            </Link>
                          </td>
                        <td className="py-3 pr-3 text-slate-600">{item.admin}</td>
                        <td className="py-3 pr-3">
                          <span
                            className={cn(
                              "inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-semibold",
                              planPillStyles[item.plan],
                            )}
                          >
                            {item.plan}
                          </span>
                        </td>
                        <td className="py-3 pr-3 whitespace-nowrap text-slate-600">{item.addedDate}</td>
                        <td className="py-3">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5 font-semibold",
                              item.status === "Active" ? "text-emerald-600" : "text-[#1a5cff]",
                            )}
                          >
                            <span
                              className={cn(
                                "h-2 w-2 rounded-full",
                                item.status === "Active" ? "bg-emerald-500" : "bg-[#1a5cff]",
                              )}
                            />
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN (4 cols) */}
          <div className="flex flex-col gap-5 lg:col-span-4 xl:col-span-1">
            {/* Card: Tenant Health Overview */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#0f1b3d]">Tenant Health Overview</h2>
                <button
                  type="button"
                  onClick={() => {
                    resetAllFilters();
                    notify("Showing all tenant health categories.");
                  }}
                  className="text-xs font-semibold text-[#1a5cff] hover:underline"
                >
                  View all
                </button>
              </div>

              <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
                {/* Donut Chart */}
                <div className="relative h-[138px] w-[138px] flex-none">
                  <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
                    <defs>
                      <linearGradient id="th-active-grad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#10b981" />
                        <stop offset="55%" stopColor="#0ea5e9" />
                        <stop offset="100%" stopColor="#1a5cff" />
                      </linearGradient>
                    </defs>
                    <circle cx="70" cy="70" r="54" fill="none" stroke="#f1f5f9" strokeWidth="18" />
                    {(() => {
                      const C = 2 * Math.PI * 54;
                      let offset = 0;
                      return tenantHealth.map((row) => {
                        if (!row.count) return null;
                        const len = (row.count / Math.max(1, orgs.length)) * C;
                        const el = (
                          <circle
                            key={row.label}
                            cx="70"
                            cy="70"
                            r="54"
                            fill="none"
                            stroke={row.stroke}
                            strokeWidth="18"
                            strokeDasharray={`${Math.max(len - 1.5, 0.5)} ${C}`}
                            strokeDashoffset={-offset}
                            className="cursor-pointer"
                            opacity={statusFilter !== "All Statuses" && statusFilter !== row.label ? 0.35 : 1}
                            onClick={() => setStatusFilter((prev) => (prev === row.label ? "All Statuses" : row.label))}
                          >
                            <title>{`${row.label}: ${row.count}`}</title>
                          </circle>
                        );
                        offset += len;
                        return el;
                      });
                    })()}
                  </svg>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-[26px] font-extrabold leading-none text-[#0f1b3d]">{orgs.length}</span>
                    <span className="mt-1 text-xs font-medium text-slate-500">Tenants</span>
                  </div>
                </div>

                {/* Vertical Legend List */}
                <ul className="w-full min-w-0 flex-1 space-y-2.5 text-[12.5px]">
                  {tenantHealth.map((row) => {
                    const isSelected = statusFilter === row.label;
                    return (
                      <li key={row.label}>
                        <button
                          type="button"
                          onClick={() =>
                            setStatusFilter((prev) => (prev === row.label ? "All Statuses" : row.label))
                          }
                          className={cn(
                            "flex w-full items-center justify-between rounded-lg px-2 py-1 text-left transition-colors hover:bg-slate-50",
                            isSelected && "bg-[#eef4ff] ring-1 ring-[#1a5cff]/30",
                          )}
                        >
                          <span className="flex items-center gap-2.5 text-slate-700">
                            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: row.stroke }} />
                            <span className="font-medium">{row.label}</span>
                          </span>
                          <span className="flex items-center gap-3">
                            <span className="font-extrabold text-[#0f1b3d]">{row.count}</span>
                            <span className="w-9 text-right text-xs font-medium text-slate-400">{orgs.length ? Math.round((row.count / orgs.length) * 100) : 0}%</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>

            {/* Card: Recent Requests */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
              <div className="mb-3.5 flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#0f1b3d]">Recent Requests</h2>
                <Link href="/platform-admin/support" className="text-xs font-semibold text-[#1a5cff] hover:underline">
                  View all
                </Link>
              </div>

              {requests.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">All tenant requests have been processed.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {requests.map((req) => (
                    <li key={req.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedRequest(req)}
                        className="group flex w-full items-center gap-3 py-3 text-left transition-colors first:pt-1 last:pb-1 hover:bg-slate-50/70"
                      >
                        {req.iconType === "users" && (
                          <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-[#e0edff] text-[#1d4ed8]">
                            <Users className="h-4 w-4" />
                          </span>
                        )}
                        {req.iconType === "palette" && (
                          <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-[#ede9fe] text-[#7c3aed]">
                            <Palette className="h-4 w-4" />
                          </span>
                        )}
                        {req.iconType === "chart" && (
                          <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-[#e0edff] text-[#1d4ed8]">
                            <BarChart3 className="h-4 w-4" />
                          </span>
                        )}
                        {req.iconType === "doc" && (
                          <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-[#ede9fe] text-[#7c3aed]">
                            <FileText className="h-4 w-4" />
                          </span>
                        )}

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13.5px] font-bold text-[#0f1b3d] group-hover:text-[#1a5cff]">
                            {req.title}
                          </p>
                          <p className="truncate text-xs text-slate-500">{req.subtitle}</p>
                        </div>

                        <div className="flex flex-none items-center gap-2.5">
                          <span className="text-xs text-slate-400">{req.meta}</span>
                          <span
                            className={cn(
                              "rounded-md px-2.5 py-0.5 text-xs font-semibold",
                              req.badgeTone === "warning"
                                ? "bg-[#fef3c7] text-[#b45309]"
                                : req.badgeTone === "success"
                                  ? "bg-[#dcfce7] text-[#15803d]"
                                  : "bg-[#fee2e2] text-[#dc2626]",
                            )}
                          >
                            {req.badgeLabel}
                          </span>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Card: Recent Tenant Activity */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
              <div className="mb-3.5 flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#0f1b3d]">Recent Tenant Activity</h2>
                <Link href="/platform-admin/audit-logs" className="text-xs font-semibold text-[#1a5cff] hover:underline">
                  View all
                </Link>
              </div>

              <ul className="divide-y divide-slate-100">
                {activities.map((act) => (
                  <li key={act.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedActivity(act)}
                      className="group flex w-full items-center gap-3 py-2.5 text-left transition-colors first:pt-1 last:pb-1 hover:bg-slate-50/70"
                    >
                      {act.iconType === "user_green" && (
                        <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-[#dcfce7] text-[#16a34a]">
                          <UserCheck className="h-3.5 w-3.5" />
                        </span>
                      )}
                      {act.iconType === "doc_blue" && (
                        <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-[#dbeafe] text-[#2563eb]">
                          <FileText className="h-3.5 w-3.5" />
                        </span>
                      )}
                      {act.iconType === "users_purple" && (
                        <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-[#ede9fe] text-[#7c3aed]">
                          <Users className="h-3.5 w-3.5" />
                        </span>
                      )}
                      {act.iconType === "gear_orange" && (
                        <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-[#ffedd5] text-[#ea580c]">
                          <Settings className="h-3.5 w-3.5" />
                        </span>
                      )}
                      {act.iconType === "minus_red" && (
                        <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-[#fee2e2] text-[#ef4444]">
                          <MinusCircle className="h-3.5 w-3.5" />
                        </span>
                      )}

                      <p className="min-w-0 flex-1 truncate text-[13px] text-slate-600">
                        <strong className="font-bold text-[#0f1b3d] group-hover:text-[#1a5cff]">{act.orgName}</strong>{" "}
                        {act.actionText}
                      </p>

                      <span className="flex-none text-xs text-slate-400">{act.meta}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL 1: Organization Overview Details */}
      {viewingOrg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <OrgLogo code={viewingOrg.code} name={viewingOrg.name} size="md" />
                <div>
                  <h3 className="text-lg font-bold text-[#0f1b3d]">{viewingOrg.name}</h3>
                  <p className="text-xs text-slate-500">{viewingOrg.domain}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingOrg(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs">
              <div>
                <dt className="text-slate-400">Organization Admin</dt>
                <dd className="mt-0.5 font-semibold text-[#0f1b3d]">{viewingOrg.admin}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Subscription Plan</dt>
                <dd className="mt-0.5 font-semibold text-[#1a5cff]">{viewingOrg.plan}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Industry</dt>
                <dd className="mt-0.5 font-semibold text-[#0f1b3d]">{viewingOrg.industry}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Status</dt>
                <dd className="mt-0.5 font-semibold text-[#0f1b3d]">{viewingOrg.status}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Seat Usage</dt>
                <dd className="mt-0.5 font-semibold text-[#0f1b3d]">
                  {viewingOrg.seatsUsed} / {viewingOrg.seatsTotal} ({viewingOrg.seatPercent}%)
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Renewal Date</dt>
                <dd className="mt-0.5 font-semibold text-[#0f1b3d]">{viewingOrg.renewalDate}</dd>
              </div>
            </dl>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
              <Link
                href={`/platform-admin/branding?orgId=${viewingOrg.id.startsWith("ra-") ? "1" : viewingOrg.id}`}
                className="rounded-lg border border-[#bfd6fd] bg-[#f0f6ff] px-3.5 py-2 text-xs font-semibold text-[#1a5cff] hover:bg-[#e4efff]"
              >
                Tenant Branding (Screen 5)
              </Link>
              <Link
                href={`/platform-admin/organizations/${viewingOrg.id.startsWith("ra-") ? "1" : viewingOrg.id}`}
                className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1450e6]"
              >
                Open Details (Screen 4)
              </Link>
              <button
                type="button"
                onClick={() => {
                  const target = viewingOrg;
                  setViewingOrg(null);
                  setEditingOrg(target);
                }}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Edit Plan &amp; Seats
              </button>
              <button
                type="button"
                onClick={() => setViewingOrg(null)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Edit Plan & Seat Allocation */}
      {editingOrg && (
        <EditOrgSubscriptionModal
          org={editingOrg}
          onClose={() => setEditingOrg(null)}
          onSave={saveOrgEdits}
        />
      )}

      {/* MODAL 3: Tenant Request Review & Approval */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block rounded-md bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                  {selectedRequest.badgeLabel} · {selectedRequest.meta}
                </span>
                <h3 className="mt-2 text-lg font-bold text-[#0f1b3d]">{selectedRequest.title}</h3>
                <p className="text-xs text-slate-500">{selectedRequest.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-4 rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600">
              {selectedRequest.description}
            </p>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setRequests((prev) => prev.filter((r) => r.id !== selectedRequest.id));
                  setSelectedRequest(null);
                  notify(`Declined request "${selectedRequest.title}".`);
                }}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
              >
                Decline
              </button>
              <button
                type="button"
                onClick={() => approveRequest(selectedRequest)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1450e6]"
              >
                <CheckCircle2 className="h-4 w-4" />
                Approve &amp; Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Recent Tenant Activity Detail */}
      {selectedActivity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-[#1a5cff]">{selectedActivity.meta}</span>
                <h3 className="mt-1 text-base font-bold text-[#0f1b3d]">
                  {selectedActivity.orgName} {selectedActivity.actionText}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">Actor: {selectedActivity.actor}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedActivity(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-4 rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600">
              {selectedActivity.details}
            </p>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <Link
                href="/platform-admin/audit-logs"
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Open Audit Logs
              </Link>
              <button
                type="button"
                onClick={() => setSelectedActivity(null)}
                className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1450e6]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl bg-[#0f1b3d] px-4 py-3 text-xs font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </AppShell>
  );
}

function EditOrgSubscriptionModal({
  org,
  onClose,
  onSave,
}: {
  org: DirectoryOrganization;
  onClose: () => void;
  onSave: (orgId: string, plan: OrgPlanTier, seatsTotal: number, status: OrgDirectoryStatus) => void;
}) {
  const [plan, setPlan] = useState<OrgPlanTier>(org.plan);
  const [seatsTotal, setSeatsTotal] = useState<number>(org.seatsTotal);
  const [status, setStatus] = useState<OrgDirectoryStatus>(org.status);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <OrgLogo code={org.code} name={org.name} size="md" />
            <div>
              <h3 className="text-base font-bold text-[#0f1b3d]">Edit {org.name}</h3>
              <p className="text-xs text-slate-500">Manage subscription plan, seat limit, and status</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-xs">
          <div>
            <label className="mb-1 block font-semibold text-slate-700">Subscription Plan</label>
            <select
              value={plan}
              onChange={(e) => setPlan(e.target.value as OrgPlanTier)}
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-medium text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none"
            >
              <option value="Enterprise">Enterprise</option>
              <option value="Business">Business</option>
              <option value="Growth">Growth</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block font-semibold text-slate-700">Allocated Seats Limit</label>
            <input
              type="number"
              min={org.seatsUsed}
              step={50}
              value={seatsTotal}
              onChange={(e) => setSeatsTotal(Number(e.target.value))}
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-semibold text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block font-semibold text-slate-700">Tenant Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as OrgDirectoryStatus)}
              className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-medium text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none"
            >
              <option value="Active">Active</option>
              <option value="Pending">Pending</option>
              <option value="Trial">Trial</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onSave(org.id, plan, seatsTotal, status)}
            className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1450e6]"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
