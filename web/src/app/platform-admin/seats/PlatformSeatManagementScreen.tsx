"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import {
  Users2,
  User,
  Armchair,
  Clock,
  Coins,
  Download,
  Plus,
  Search,
  MoreHorizontal,
  X,
  CheckCircle2,
  AlertCircle,
  Calendar,
  ChevronDown,
  Building2,
  RefreshCw,
  Sliders,
  Info,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHero } from "@/components/layout/PageHero";
import { Card } from "@/components/common/Card";
import { OrgLogo } from "@/components/common/OrgLogo";
import { PlanBadge, type PlanTier } from "@/components/common/PlanBadge";
import { Toggle } from "@/components/common/Toggle";
import { cn } from "@/lib/utils";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import {
  adjustmentActionTone,
  orgSeatAllocations as seedOrgs,
  type OrgSeatAllocation,
  type SeatAdjustment,
  type UpgradeRequest,
  type RenewalAlert,
} from "@/lib/data/seatManagement";

// Baseline reference constants from official screen 6
const BASE_TOTAL_SEATS = 12500;
const BASE_ACTIVE_USERS = 9230;
const BASE_REVENUE = 24500;

export function PlatformSeatManagementScreen() {
  const [organizations, setOrganizations, organizationsStatus] = usePlatformCollection<OrgSeatAllocation>("seats.orgs");
  const [historyItems, setHistoryItems, historyItemsStatus] = usePlatformCollection<SeatAdjustment>("seats.history");
  const [upgradeList, setUpgradeList, upgradeListStatus] = usePlatformCollection<UpgradeRequest>("seats.upgrades");
  const [renewalList, setRenewalList, renewalListStatus] = usePlatformCollection<RenewalAlert>("seats.renewals");
  const dataStatus = combineStatus(organizationsStatus, historyItemsStatus, upgradeListStatus, renewalListStatus);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [planFilter, setPlanFilter] = useState("All Plans");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [sortOption, setSortOption] = useState("Default");
  const [currentPage, setCurrentPage] = useState(1);

  // Row Action Dropdowns
  const [openActionRowId, setOpenActionRowId] = useState<string | null>(null);
  const actionMenuRef = useRef<HTMLDivElement | null>(null);

  // Modals
  const [allocateModalOpen, setAllocateModalOpen] = useState(false);
  const [bulkUpdateModalOpen, setBulkUpdateModalOpen] = useState(false);
  const [adjustModalOrg, setAdjustModalOrg] = useState<OrgSeatAllocation | null>(null);
  const [changePlanOrg, setChangePlanOrg] = useState<OrgSeatAllocation | null>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [upgradesModalOpen, setUpgradesModalOpen] = useState(false);
  const [renewalsModalOpen, setRenewalsModalOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);

  // Toast
  const [toast, setToast] = useState<{ message: string; type: "success" | "info" | "warning" } | null>(null);

  const showToast = (message: string, type: "success" | "info" | "warning" = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3800);
  };

  // Close row actions when clicked outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target as Node)) {
        setOpenActionRowId(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Totals include organizations outside this list: the baseline is the seeded list plus every change made since
  const initialOrgTotal = useMemo(() => seedOrgs.reduce((a, b) => a + b.purchasedSeats, 0), []);
  const initialActiveTotal = useMemo(() => seedOrgs.reduce((a, b) => a + b.activeUsers, 0), []);

  const currentOrgPurchasedTotal = useMemo(
    () => organizations.reduce((a, b) => a + b.purchasedSeats, 0),
    [organizations]
  );
  const currentOrgActiveTotal = useMemo(
    () => organizations.reduce((a, b) => a + b.activeUsers, 0),
    [organizations]
  );

  const orgSeatsDelta = currentOrgPurchasedTotal - initialOrgTotal;
  const orgActiveDelta = currentOrgActiveTotal - initialActiveTotal;

  const totalAllocated = BASE_TOTAL_SEATS + orgSeatsDelta;
  const totalActive = BASE_ACTIVE_USERS + orgActiveDelta;
  const totalAvailable = totalAllocated - totalActive;

  const overallUtilization = useMemo(() => {
    return totalAllocated > 0 ? ((totalActive / totalAllocated) * 100).toFixed(1) : "73.8";
  }, [totalAllocated, totalActive]);

  const availablePct = useMemo(() => {
    return totalAllocated > 0 ? ((totalAvailable / totalAllocated) * 100).toFixed(1) : "26.2";
  }, [totalAllocated, totalAvailable]);

  const monthlyRev = useMemo(() => {
    return BASE_REVENUE + orgSeatsDelta * 2.0;
  }, [orgSeatsDelta]);

  // Filtering & Sorting
  const filteredOrganizations = useMemo(() => {
    return organizations
      .filter((org) => {
        const matchesSearch =
          org.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          org.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
          org.plan.toLowerCase().includes(searchQuery.toLowerCase());

        const matchesPlan =
          planFilter === "All Plans" || org.plan.toLowerCase() === planFilter.toLowerCase();

        let matchesStatus = true;
        if (statusFilter === "Active") {
          matchesStatus = org.autoRenew;
        } else if (statusFilter === "Expiring Soon") {
          matchesStatus = org.renewalDate.includes("2025");
        } else if (statusFilter === "Auto-Renew Enabled") {
          matchesStatus = org.autoRenew;
        } else if (statusFilter === "Auto-Renew Disabled") {
          matchesStatus = !org.autoRenew;
        }

        return matchesSearch && matchesPlan && matchesStatus;
      })
      .sort((a, b) => {
        if (sortOption === "Name") return a.name.localeCompare(b.name);
        if (sortOption === "Utilization") return b.utilization - a.utilization;
        if (sortOption === "Purchased Seats") return b.purchasedSeats - a.purchasedSeats;
        if (sortOption === "Renewal Date") return a.renewalDate.localeCompare(b.renewalDate);
        return 0; // Default keeps exact sequence of reference image
      });
  }, [organizations, searchQuery, planFilter, statusFilter, sortOption]);

  // Pagination of the allocation table
  const PAGE_SIZE = 10;
  const pageCount = Math.max(1, Math.ceil(filteredOrganizations.length / PAGE_SIZE));
  const page = Math.min(currentPage, pageCount);
  const pagedOrganizations = filteredOrganizations.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  // a new search, filter or sort starts again from the first page
  useEffect(() => setCurrentPage(1), [searchQuery, planFilter, statusFilter, sortOption]);

  // Handlers
  const handleToggleAutoRenew = (orgId: string) => {
    setOrganizations((prev) =>
      prev.map((org) => {
        if (org.id === orgId) {
          const next = !org.autoRenew;
          showToast(
            `Auto-renew ${next ? "enabled" : "disabled"} for ${org.name}.`,
            next ? "success" : "info"
          );
          return { ...org, autoRenew: next };
        }
        return org;
      })
    );
  };

  const handleExportCSV = () => {
    const headers = [
      "Organization ID",
      "Organization Code",
      "Organization Name",
      "Plan Tier",
      "Purchased Seats",
      "Active Users",
      "Available Seats",
      "Utilization (%)",
      "Renewal Date",
      "Auto-Renew",
    ];
    const rows = organizations.map((o) => [
      o.id,
      o.code,
      `"${o.name}"`,
      o.plan,
      o.purchasedSeats,
      o.activeUsers,
      o.availableSeats,
      `${o.utilization}%`,
      `"${o.renewalDate}"`,
      o.autoRenew ? "Yes" : "No",
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `organization_seat_allocations_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast("License seat allocations exported successfully to CSV.", "success");
  };

  // Add Seats / Allocate
  const handleAllocateSeatsSubmit = (data: {
    orgId: string;
    orgName: string;
    plan: PlanTier;
    seatsToAdd: number;
    reason: string;
    autoRenew: boolean;
  }) => {
    const targetOrg = organizations.find((o) => o.id === data.orgId);
    if (targetOrg) {
      const prevPurchased = targetOrg.purchasedSeats;
      const newPurchased = prevPurchased + data.seatsToAdd;
      const newAvailable = targetOrg.availableSeats + data.seatsToAdd;
      const newUtilization = Math.round((targetOrg.activeUsers / newPurchased) * 100);

      setOrganizations((prev) =>
        prev.map((o) =>
          o.id === data.orgId
            ? {
                ...o,
                plan: data.plan,
                purchasedSeats: newPurchased,
                availableSeats: newAvailable,
                utilization: newUtilization,
                autoRenew: data.autoRenew,
              }
            : o
        )
      );

      const newHistory: SeatAdjustment = {
        id: String(Date.now()),
        dateTime: new Intl.DateTimeFormat("en-US", {
          month: "short",
          day: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(new Date()),
        organization: targetOrg.name,
        action: "Added Seats",
        details: `+${data.seatsToAdd.toLocaleString()} seats (${prevPurchased.toLocaleString()} → ${newPurchased.toLocaleString()})`,
        changedBy: "Platform Admin",
        reason: data.reason || "Manual capacity allocation",
      };

      setHistoryItems((prev) => [newHistory, ...prev]);
      showToast(`Allocated +${data.seatsToAdd.toLocaleString()} seats to ${targetOrg.name}.`, "success");
    } else {
      const initials =
        data.orgName
          .split(" ")
          .map((s) => s[0])
          .join("")
          .slice(0, 2)
          .toUpperCase() || "OR";

      const newOrg: OrgSeatAllocation = {
        id: String(Date.now()),
        code: initials,
        name: data.orgName,
        plan: data.plan,
        purchasedSeats: data.seatsToAdd,
        activeUsers: 0,
        availableSeats: data.seatsToAdd,
        utilization: 0,
        renewalDate: "Dec 31, 2026",
        autoRenew: data.autoRenew,
      };

      setOrganizations((prev) => [...prev, newOrg]);
      const newHistory: SeatAdjustment = {
        id: String(Date.now()),
        dateTime: new Intl.DateTimeFormat("en-US", {
          month: "short",
          day: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(new Date()),
        organization: data.orgName,
        action: "Added Seats",
        details: `Initial license: +${data.seatsToAdd.toLocaleString()} seats`,
        changedBy: "Platform Admin",
        reason: data.reason || "New customer onboarding",
      };
      setHistoryItems((prev) => [newHistory, ...prev]);
      showToast(`New organization ${data.orgName} allocated with ${data.seatsToAdd} seats.`, "success");
    }
    setAllocateModalOpen(false);
  };

  // Adjust seats for specific org
  const handleAdjustSeatsSubmit = (orgId: string, delta: number, reason: string) => {
    const targetOrg = organizations.find((o) => o.id === orgId);
    if (!targetOrg) return;

    const prevPurchased = targetOrg.purchasedSeats;
    const newPurchased = Math.max(targetOrg.activeUsers, prevPurchased + delta);
    const newAvailable = Math.max(0, newPurchased - targetOrg.activeUsers);
    const newUtilization = Math.round((targetOrg.activeUsers / newPurchased) * 100);
    const actionType = delta >= 0 ? "Added Seats" : "Reduced Seats";

    setOrganizations((prev) =>
      prev.map((o) =>
        o.id === orgId
          ? {
              ...o,
              purchasedSeats: newPurchased,
              availableSeats: newAvailable,
              utilization: newUtilization,
            }
          : o
      )
    );

    const newHistory: SeatAdjustment = {
      id: String(Date.now()),
      dateTime: new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(new Date()),
      organization: targetOrg.name,
      action: actionType,
      details: `${delta >= 0 ? "+" : ""}${delta} seats (${prevPurchased.toLocaleString()} → ${newPurchased.toLocaleString()})`,
      changedBy: "Platform Admin",
      reason: reason || "Quota adjustment",
    };

    setHistoryItems((prev) => [newHistory, ...prev]);
    showToast(
      `Adjusted seats for ${targetOrg.name}: ${prevPurchased.toLocaleString()} → ${newPurchased.toLocaleString()}`,
      "success"
    );
    setAdjustModalOrg(null);
  };

  // Change Plan for specific org
  const handleChangePlanSubmit = (orgId: string, newPlan: PlanTier, reason: string) => {
    const targetOrg = organizations.find((o) => o.id === orgId);
    if (!targetOrg) return;

    const oldPlan = targetOrg.plan;
    setOrganizations((prev) =>
      prev.map((o) => (o.id === orgId ? { ...o, plan: newPlan } : o))
    );

    const newHistory: SeatAdjustment = {
      id: String(Date.now()),
      dateTime: new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(new Date()),
      organization: targetOrg.name,
      action: "Plan Upgrade",
      details: `${oldPlan} → ${newPlan}`,
      changedBy: "Platform Admin",
      reason: reason || "Plan tier upgraded",
    };

    setHistoryItems((prev) => [newHistory, ...prev]);
    showToast(`Updated plan tier for ${targetOrg.name} to ${newPlan}.`, "success");
    setChangePlanOrg(null);
  };

  // Renew License +1 Year
  // Record a renewal reminder on the alert (one per organization per day)
  const handleSendReminder = (alertId: string) => {
    const today = new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
    const alert = renewalList.find((a) => a.id === alertId);
    if (!alert) return;
    setRenewalList((prev) => prev.map((a) => (a.id === alertId ? { ...a, lastReminder: today } : a)));
    showToast(`Renewal reminder sent to ${alert.name} billing contact.`, "info");
  };

  const handleRenewOneYear = (orgId: string) => {
    const targetOrg = organizations.find((o) => o.id === orgId);
    if (!targetOrg) return;

    const currentYear = parseInt(targetOrg.renewalDate.split(", ")[1] || "2025", 10);
    const monthDay = targetOrg.renewalDate.split(", ")[0];
    const newDate = `${monthDay}, ${currentYear + 1}`;

    setOrganizations((prev) =>
      prev.map((o) => (o.id === orgId ? { ...o, renewalDate: newDate, autoRenew: true } : o))
    );

    setRenewalList((prev) => prev.filter((r) => r.name !== targetOrg.name));
    showToast(`License renewed for ${targetOrg.name} until ${newDate}.`, "success");
    setOpenActionRowId(null);
  };

  // Approve upgrade request
  const handleApproveUpgrade = (req: UpgradeRequest) => {
    const targetOrg = organizations.find((o) => o.name === req.name);
    if (targetOrg) {
      if (req.detail.includes("+")) {
        const match = req.detail.match(/\+(\d+)/);
        const seats = match ? parseInt(match[1], 10) : 500;
        const prev = targetOrg.purchasedSeats;
        const newPurchased = prev + seats;
        setOrganizations((prevOrgs) =>
          prevOrgs.map((o) =>
            o.id === targetOrg.id
              ? {
                  ...o,
                  purchasedSeats: newPurchased,
                  availableSeats: o.availableSeats + seats,
                  utilization: Math.round((o.activeUsers / newPurchased) * 100),
                }
              : o
          )
        );
        const newHistory: SeatAdjustment = {
          id: String(Date.now()),
          dateTime: "Just now",
          organization: targetOrg.name,
          action: "Added Seats",
          details: `+${seats} seats (${prev} → ${newPurchased})`,
          changedBy: "Platform Admin",
          reason: "Upgrade request approved",
        };
        setHistoryItems((prev) => [newHistory, ...prev]);
      } else if (req.detail.toLowerCase().includes("enterprise")) {
        setOrganizations((prevOrgs) =>
          prevOrgs.map((o) => (o.id === targetOrg.id ? { ...o, plan: "Enterprise" } : o))
        );
        const newHistory: SeatAdjustment = {
          id: String(Date.now()),
          dateTime: "Just now",
          organization: targetOrg.name,
          action: "Plan Upgrade",
          details: `${targetOrg.plan} → Enterprise`,
          changedBy: "Platform Admin",
          reason: "Upgrade request approved",
        };
        setHistoryItems((prev) => [newHistory, ...prev]);
      }
    }

    setUpgradeList((prev) => prev.filter((u) => u.id !== req.id));
    showToast(`Approved upgrade request for ${req.name}: ${req.detail}.`, "success");
  };

  const handleRejectUpgrade = (reqId: string, orgName: string) => {
    setUpgradeList((prev) => prev.filter((u) => u.id !== reqId));
    showToast(`Upgrade request for ${orgName} rejected.`, "info");
  };

  // Bulk update handler
  const handleBulkUpdateSubmit = (selectedOrgIds: string[], actionType: string, seatVal: number) => {
    if (selectedOrgIds.length === 0) {
      showToast("Please select at least one organization.", "warning");
      return;
    }

    setOrganizations((prev) =>
      prev.map((org) => {
        if (!selectedOrgIds.includes(org.id)) return org;

        if (actionType === "add_seats") {
          const newSeats = org.purchasedSeats + seatVal;
          return {
            ...org,
            purchasedSeats: newSeats,
            availableSeats: org.availableSeats + seatVal,
            utilization: Math.round((org.activeUsers / newSeats) * 100),
          };
        } else if (actionType === "reduce_seats") {
          const newSeats = Math.max(org.activeUsers, org.purchasedSeats - seatVal);
          return {
            ...org,
            purchasedSeats: newSeats,
            availableSeats: Math.max(0, newSeats - org.activeUsers),
            utilization: Math.round((org.activeUsers / newSeats) * 100),
          };
        } else if (actionType === "enable_autorenew") {
          return { ...org, autoRenew: true };
        } else if (actionType === "disable_autorenew") {
          return { ...org, autoRenew: false };
        } else if (actionType === "upgrade_enterprise") {
          return { ...org, plan: "Enterprise" };
        }
        return org;
      })
    );

    const newHistory: SeatAdjustment = {
      id: String(Date.now()),
      dateTime: "Just now",
      organization: `${selectedOrgIds.length} Organizations`,
      action: actionType.includes("reduce") ? "Reduced Seats" : "Added Seats",
      details: `Bulk update applied (${actionType.replace("_", " ")})`,
      changedBy: "Platform Admin",
      reason: "Batch administrative update",
    };
    setHistoryItems((prev) => [newHistory, ...prev]);

    showToast(`Bulk update applied to ${selectedOrgIds.length} organizations.`, "success");
    setBulkUpdateModalOpen(false);
  };

  if (dataStatus !== "ready") {
    return (
      <AppShell
        screenLabel="Screen 6"
        searchPlaceholder="Search organizations, users, courses, or anything..."
        navVariant="platform"
        showHeaderTitle={false}
        showFooter={false}
        sidebarFooter={["Empowering People Building Brighter Tomorrows", "Learn · Grow · Perform"]}
        user={{ name: "Platform Admin", org: "Super Administrator", avatarUrl: null }}
      >
        <PlatformDataState status={dataStatus} />
      </AppShell>
    );
  }

  return (
    <AppShell
      screenLabel="Screen 6"
      searchPlaceholder="Search organizations, users, courses, or anything..."
      navVariant="platform"
      showHeaderTitle={false}
      showFooter={false}
      sidebarFooter={["Empowering People Building Brighter Tomorrows", "Learn · Grow · Perform"]}
      user={{ name: "Platform Admin", org: "Super Administrator", avatarUrl: null }}
    >
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-xl border border-slate-200 bg-[#0f1b3d] px-4 py-3 text-sm text-white shadow-2xl transition-all">
          {toast.type === "success" && <CheckCircle2 className="h-5 w-5 text-emerald-400" />}
          {toast.type === "info" && <Info className="h-5 w-5 text-blue-400" />}
          {toast.type === "warning" && <AlertCircle className="h-5 w-5 text-amber-400" />}
          <span className="font-medium">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-2 rounded-lg p-1 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Page Hero */}
      <PageHero
        badge="Platform Admin — Screen 6"
        badgeAbove
        heading="License / Seat Management"
        description="Allocate and monitor organization seat licenses, track usage, and ensure smooth learning experiences for all your organizations."
        sideTone="light"
        sideLines={["More Learners.", "A Brighter Tomorrow."]}
        sideLinesAccentFrom={1}
        sideDescription="Transforming organizations through continuous learning."
      />

      {/* 5 Top KPI Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {/* Card 1: Total Allocated Seats */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-card">
          <div className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-[#e0f2fe] text-[#0284c7]">
            <Users2 className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500">Total Allocated Seats</p>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="text-[22px] font-extrabold leading-tight text-[#0f1b3d]">
                {totalAllocated.toLocaleString()}
              </span>
              <span className="inline-flex items-center whitespace-nowrap text-xs font-bold text-emerald-600">
                ↑ +12%
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">Across {organizations.length} organizations</p>
          </div>
        </div>

        {/* Card 2: Active Learners */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-card">
          <div className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-[#dcfce7] text-[#15803d]">
            <User className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500">Active Learners</p>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="text-[22px] font-extrabold leading-tight text-[#0f1b3d]">
                {totalActive.toLocaleString()}
              </span>
              <span className="inline-flex items-center whitespace-nowrap text-xs font-bold text-emerald-600">
                ↑ +8%
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">{overallUtilization}% utilization rate</p>
          </div>
        </div>

        {/* Card 3: Available Seats */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-card">
          <div className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-[#e0f2fe] text-[#0284c7]">
            <Armchair className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500">Available Seats</p>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="text-[22px] font-extrabold leading-tight text-[#0f1b3d]">
                {totalAvailable.toLocaleString()}
              </span>
              <span className="inline-flex items-center whitespace-nowrap text-xs font-bold text-slate-400">
                -
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">{availablePct}% remaining</p>
          </div>
        </div>

        {/* Card 4: Expiring Plans */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-card">
          <div className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-[#fef3c7] text-[#d97706]">
            <Clock className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500">Expiring Plans</p>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="text-[22px] font-extrabold leading-tight text-[#0f1b3d]">
                2
              </span>
              <span className="inline-flex items-center whitespace-nowrap text-xs font-bold text-rose-600">
                ↑ +1
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">Within 30 days</p>
          </div>
        </div>

        {/* Card 5: Monthly Recurring License Revenue */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-card">
          <div className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-[#dcfce7] text-[#15803d]">
            <Coins className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500">Monthly Recurring License Revenue</p>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="text-[22px] font-extrabold leading-tight text-[#0f1b3d]">
                ${monthlyRev.toLocaleString()}
              </span>
              <span className="inline-flex items-center whitespace-nowrap text-xs font-bold text-emerald-600">
                ↑ +6%
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">From active contracts</p>
          </div>
        </div>
      </div>

      {/* Main Grid: Left Table + Right Cards */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left Column: Organization Seat Allocation Directory Card */}
        <div className="xl:col-span-8">
          <Card noPadding className="overflow-visible">
            <div className="p-5 pb-3">
              {/* Header with Title and 3 Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-bold text-[#0f1b3d]">Organization Seat Allocation</h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Manage seat licenses for each organization. Search, filter or update allocations.
                  </p>
                </div>
                <div className="flex flex-none items-center gap-2">
                  {/* Export Button */}
                  <button
                    type="button"
                    onClick={handleExportCSV}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 active:bg-slate-100"
                  >
                    <Download className="h-3.5 w-3.5 text-slate-500" />
                    Export
                  </button>

                  {/* Bulk Update Button */}
                  <button
                    type="button"
                    onClick={() => setBulkUpdateModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 active:bg-slate-100"
                  >
                    <Users2 className="h-3.5 w-3.5 text-slate-500" />
                    Bulk Update
                  </button>

                  {/* Allocate Seats Button */}
                  <button
                    type="button"
                    onClick={() => setAllocateModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#154cdb] active:bg-[#103eb8]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Allocate Seats
                  </button>
                </div>
              </div>

              {/* Filters Toolbar */}
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <div className="relative min-w-[200px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search organizations..."
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs text-[#0f1b3d] placeholder:text-slate-400 focus:border-[#1a5cff] focus:outline-none focus:ring-1 focus:ring-[#1a5cff]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Plan Dropdown */}
                <div className="relative w-32">
                  <select
                    value={planFilter}
                    onChange={(e) => setPlanFilter(e.target.value)}
                    className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 pr-8 text-xs font-medium text-slate-700 hover:bg-slate-50 focus:border-[#1a5cff] focus:outline-none"
                  >
                    <option value="All Plans">All Plans</option>
                    <option value="Enterprise">Enterprise</option>
                    <option value="Business">Business</option>
                    <option value="Professional">Professional</option>
                    <option value="Starter">Starter</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                </div>

                {/* Status Dropdown */}
                <div className="relative w-32">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 pr-8 text-xs font-medium text-slate-700 hover:bg-slate-50 focus:border-[#1a5cff] focus:outline-none"
                  >
                    <option value="All Status">All Status</option>
                    <option value="Active">Active</option>
                    <option value="Expiring Soon">Expiring Soon</option>
                    <option value="Auto-Renew Enabled">Auto-Renew Enabled</option>
                    <option value="Auto-Renew Disabled">Auto-Renew Disabled</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                </div>

                {/* Sort Dropdown */}
                <div className="relative w-36">
                  <select
                    value={sortOption}
                    onChange={(e) => setSortOption(e.target.value)}
                    className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 pr-8 text-xs font-medium text-slate-700 hover:bg-slate-50 focus:border-[#1a5cff] focus:outline-none"
                  >
                    <option value="Default">Sort by Name</option>
                    <option value="Name">Name (A-Z)</option>
                    <option value="Utilization">Utilization</option>
                    <option value="Purchased Seats">Purchased Seats</option>
                    <option value="Renewal Date">Renewal Date</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                </div>
              </div>
            </div>

            {/* Organizations Table with All 9 Columns */}
            <div className="overflow-x-auto px-4 sm:px-5">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[10.5px] font-medium uppercase tracking-wider text-slate-400">
                    <th className="py-2.5 pr-2 font-medium">Organization</th>
                    <th className="py-2.5 pr-2 font-medium">Plan</th>
                    <th className="py-2.5 pr-2 font-medium leading-tight">
                      Purchased<br />Seats
                    </th>
                    <th className="py-2.5 pr-2 font-medium leading-tight">
                      Active<br />Users
                    </th>
                    <th className="py-2.5 pr-2 font-medium leading-tight">
                      Available<br />Seats
                    </th>
                    <th className="py-2.5 pr-2 font-medium">Utilization</th>
                    <th className="py-2.5 pr-2 font-medium">Renewal Date</th>
                    <th className="py-2.5 pr-2 font-medium">Auto-Renew</th>
                    <th className="py-2.5 text-center font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100/70">
                  {filteredOrganizations.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-10 text-center text-xs text-slate-400">
                        No organizations found matching the criteria.
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery("");
                            setPlanFilter("All Plans");
                            setStatusFilter("All Status");
                            setSortOption("Default");
                          }}
                          className="ml-2 font-semibold text-[#1a5cff] underline"
                        >
                          Clear filters
                        </button>
                      </td>
                    </tr>
                  ) : (
                    pagedOrganizations.map((org) => (
                      <tr key={org.id} className="transition-colors hover:bg-slate-50/70">
                        {/* 1. Organization */}
                        <td className="py-3 pr-2">
                          <div className="flex items-center gap-2">
                            <OrgLogo code={org.code} name={org.name} size="sm" />
                            <span className="font-semibold text-[#0f1b3d] whitespace-nowrap">{org.name}</span>
                          </div>
                        </td>

                        {/* 2. Plan */}
                        <td className="py-3 pr-2">
                          <PlanBadge plan={org.plan} />
                        </td>

                        {/* 3. Purchased Seats */}
                        <td className="py-3 pr-2 font-medium text-slate-700 whitespace-nowrap">
                          {org.purchasedSeats.toLocaleString()}
                        </td>

                        {/* 4. Active Users */}
                        <td className="py-3 pr-2 font-medium text-slate-700 whitespace-nowrap">
                          {org.activeUsers.toLocaleString()}
                        </td>

                        {/* 5. Available Seats */}
                        <td className="py-3 pr-2 font-medium text-slate-700 whitespace-nowrap">
                          {org.availableSeats.toLocaleString()}
                        </td>

                        {/* 6. Utilization Bar */}
                        <td className="py-3 pr-2">
                          <div className="flex items-center gap-1.5">
                            <div className="h-1.5 w-12 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-[#1a5cff]"
                                style={{ width: `${Math.min(100, org.utilization)}%` }}
                              />
                            </div>
                            <span className="w-6 font-semibold text-[#0f1b3d] text-[11px]">{org.utilization}%</span>
                          </div>
                        </td>

                        {/* 7. Renewal Date */}
                        <td className="py-3 pr-2 whitespace-nowrap text-slate-600 text-[11px]">
                          {org.renewalDate}
                        </td>

                        {/* 8. Auto-Renew Switch */}
                        <td className="py-3 pr-2">
                          <Toggle
                            checked={org.autoRenew}
                            label={`Auto-renew for ${org.name}`}
                            onChange={() => handleToggleAutoRenew(org.id)}
                          />
                        </td>

                        {/* 9. Actions ... button */}
                        <td className="relative py-3 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenActionRowId(openActionRowId === org.id ? null : org.id)
                            }
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                            aria-label={`Action menu for ${org.name}`}
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>

                          {/* Row Action Popover */}
                          {openActionRowId === org.id && (
                            <div
                              ref={actionMenuRef}
                              className="absolute right-0 top-10 z-40 w-48 rounded-xl border border-slate-100 bg-white py-1.5 text-left text-xs shadow-xl ring-1 ring-slate-900/5"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setAdjustModalOrg(org);
                                  setOpenActionRowId(null);
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50"
                              >
                                <Sliders className="h-3.5 w-3.5 text-slate-400" />
                                Adjust Seats Count
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setChangePlanOrg(org);
                                  setOpenActionRowId(null);
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50"
                              >
                                <Building2 className="h-3.5 w-3.5 text-slate-400" />
                                Change Plan Tier
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  handleToggleAutoRenew(org.id);
                                  setOpenActionRowId(null);
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50"
                              >
                                <RefreshCw className="h-3.5 w-3.5 text-slate-400" />
                                Toggle Auto-Renew
                              </button>
                              <div className="my-1 border-t border-slate-100" />
                              <button
                                type="button"
                                onClick={() => handleRenewOneYear(org.id)}
                                className="flex w-full items-center gap-2 px-3 py-2 font-medium text-[#1a5cff] hover:bg-blue-50"
                              >
                                <Calendar className="h-3.5 w-3.5 text-[#1a5cff]" />
                                Renew License (+1 Year)
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Table Footer with Showing info and Pagination */}
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
              <span>
                Showing {filteredOrganizations.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1} - {Math.min(page * PAGE_SIZE, filteredOrganizations.length)} of {filteredOrganizations.length} organizations
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCurrentPage(Math.max(1, page - 1))}
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40"
                  disabled={page <= 1}
                  aria-label="Previous page"
                >
                  &lt;
                </button>
                {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setCurrentPage(n)}
                    aria-current={n === page ? "page" : undefined}
                    className={
                      n === page
                        ? "flex h-7 w-7 items-center justify-center rounded-md bg-[#e8f0fe] font-semibold text-[#1a5cff]"
                        : "flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:bg-slate-50"
                    }
                  >
                    {n}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(pageCount, p + 1))}
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40"
                  disabled={page >= pageCount}
                  aria-label="Next page"
                >
                  &gt;
                </button>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column: 3 Cards */}
        <div className="flex flex-col gap-5 xl:col-span-4">
          {/* Card 1: Seat Allocation Overview (Donut Chart) */}
          <Card>
            <div className="flex items-center justify-between pb-3">
              <h3 className="text-sm font-bold text-[#0f1b3d]">Seat Allocation Overview</h3>
              <button
                type="button"
                onClick={() => setDetailsModalOpen(true)}
                className="flex items-center gap-1 text-xs font-semibold text-[#1a5cff] hover:underline"
              >
                View Details →
              </button>
            </div>

            <div className="flex items-center gap-6 pt-1">
              {/* Donut Chart SVG */}
              <div className="relative h-32 w-32 flex-none">
                <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                  <circle
                    cx="60"
                    cy="60"
                    r="46"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="16"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="46"
                    fill="none"
                    stroke="#1a5cff"
                    strokeWidth="16"
                    strokeDasharray={`${(parseFloat(overallUtilization) / 100) * 289} 289`}
                    strokeLinecap="butt"
                  />
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-base font-extrabold text-[#0f1b3d]">
                    {totalAllocated.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-slate-400">Total Seats</span>
                </div>
              </div>

              {/* Legend with exact labels and values */}
              <div className="flex flex-col gap-3 text-xs">
                <div>
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="h-2 w-2 rounded-full bg-[#1a5cff]" />
                    <span className="font-medium text-slate-600">Active Learners</span>
                  </div>
                  <p className="pl-3.5 font-bold text-[#0f1b3d]">
                    {totalActive.toLocaleString()}{" "}
                    <span className="text-xs font-normal text-slate-400">({overallUtilization}%)</span>
                  </p>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <span className="h-2 w-2 rounded-full bg-[#38bdf8]" />
                    <span className="font-medium text-slate-600">Available Seats</span>
                  </div>
                  <p className="pl-3.5 font-bold text-[#0f1b3d]">
                    {totalAvailable.toLocaleString()}{" "}
                    <span className="text-xs font-normal text-slate-400">({availablePct}%)</span>
                  </p>
                </div>
              </div>
            </div>
          </Card>

          {/* Card 2: Upgrade Requests */}
          <Card>
            <div className="flex items-center justify-between pb-3">
              <h3 className="text-sm font-bold text-[#0f1b3d]">Upgrade Requests</h3>
              <button
                type="button"
                onClick={() => setUpgradesModalOpen(true)}
                className="flex items-center gap-1 text-xs font-semibold text-[#1a5cff] hover:underline"
              >
                View All →
              </button>
            </div>

            <ul className="space-y-3.5">
              {upgradeList.map((req) => (
                <li key={req.id} className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <OrgLogo code={req.code} name={req.name} size="sm" />
                    <div>
                      <p className="font-bold text-[#0f1b3d]">{req.name}</p>
                      <p className="text-[11px] text-slate-400">{req.detail}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold",
                        req.status === "Pending"
                          ? "bg-[#fef3c7] text-[#b45309]"
                          : "bg-[#e0f2fe] text-[#0284c7]"
                      )}
                    >
                      {req.status}
                    </span>
                    <span className="text-[10px] text-slate-400">{req.meta}</span>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          {/* Card 3: Renewal Alerts */}
          <Card>
            <div className="flex items-center justify-between pb-3">
              <h3 className="text-sm font-bold text-[#0f1b3d]">Renewal Alerts</h3>
              <button
                type="button"
                onClick={() => setRenewalsModalOpen(true)}
                className="flex items-center gap-1 text-xs font-semibold text-[#1a5cff] hover:underline"
              >
                View All →
              </button>
            </div>

            <ul className="space-y-3.5">
              {renewalList.map((alert) => (
                <li key={alert.id} className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <OrgLogo code={alert.code} name={alert.name} size="sm" />
                    <div>
                      <p className="font-bold text-[#0f1b3d]">{alert.name}</p>
                      <p className="text-[11px] text-slate-400">{alert.detail}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold",
                        alert.urgency === "Urgent" && "bg-[#fee2e2] text-[#b91c1c]",
                        alert.urgency === "Upcoming" && "bg-[#fef3c7] text-[#b45309]",
                        alert.urgency === "Scheduled" && "bg-[#e0f2fe] text-[#0284c7]"
                      )}
                    >
                      {alert.urgency}
                    </span>
                    <span className="text-[10px] text-slate-400">{alert.date}</span>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      {/* Bottom Card: Seat Adjustment History */}
      <Card noPadding>
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 pb-3">
          <div>
            <h3 className="text-base font-bold text-[#0f1b3d]">Seat Adjustment History</h3>
            <p className="text-xs text-slate-500">
              Recent seat allocation changes, upgrades, and other license activities.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setHistoryModalOpen(true)}
            className="flex items-center gap-1 text-xs font-semibold text-[#1a5cff] hover:underline"
          >
            View All History →
          </button>
        </div>

        <div className="overflow-x-auto px-5 pb-5">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                <th className="py-2.5 pr-4 font-medium">Date &amp; Time</th>
                <th className="py-2.5 pr-4 font-medium">Organization</th>
                <th className="py-2.5 pr-4 font-medium">Action</th>
                <th className="py-2.5 pr-4 font-medium">Details</th>
                <th className="py-2.5 pr-4 font-medium">Changed By</th>
                <th className="py-2.5 font-medium">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100/70">
              {historyItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="py-3 pr-4 whitespace-nowrap text-slate-500">{item.dateTime}</td>
                  <td className="py-3 pr-4 font-semibold text-[#0f1b3d]">{item.organization}</td>
                  <td className="py-3 pr-4">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          adjustmentActionTone[item.action] || "bg-blue-500"
                        )}
                      />
                      {item.action}
                    </span>
                  </td>
                  <td className="py-3 pr-4 font-medium text-slate-600">{item.details}</td>
                  <td className="py-3 pr-4 text-slate-500">{item.changedBy}</td>
                  <td className="py-3 text-slate-500">{item.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ================= MODALS SECTION ================= */}

      {/* 1. Modal: Allocate Seats */}
      {allocateModalOpen && (
        <AllocateSeatsModal
          organizations={organizations}
          onClose={() => setAllocateModalOpen(false)}
          onSubmit={handleAllocateSeatsSubmit}
        />
      )}

      {/* 2. Modal: Bulk Update */}
      {bulkUpdateModalOpen && (
        <BulkUpdateModal
          organizations={organizations}
          onClose={() => setBulkUpdateModalOpen(false)}
          onSubmit={handleBulkUpdateSubmit}
        />
      )}

      {/* 3. Modal: Adjust Seats for Specific Org */}
      {adjustModalOrg && (
        <AdjustSeatsModal
          org={adjustModalOrg}
          onClose={() => setAdjustModalOrg(null)}
          onSubmit={handleAdjustSeatsSubmit}
        />
      )}

      {/* 4. Modal: Change Plan for Specific Org */}
      {changePlanOrg && (
        <ChangePlanModal
          org={changePlanOrg}
          onClose={() => setChangePlanOrg(null)}
          onSubmit={handleChangePlanSubmit}
        />
      )}

      {/* 5. Modal: Seat Allocation Detailed Breakdown */}
      {detailsModalOpen && (
        <SeatDetailsModal
          organizations={organizations}
          totalAllocated={totalAllocated}
          totalActive={totalActive}
          totalAvailable={totalAvailable}
          overallUtilization={overallUtilization}
          onClose={() => setDetailsModalOpen(false)}
        />
      )}

      {/* 6. Modal: All Upgrade Requests */}
      {upgradesModalOpen && (
        <UpgradeRequestsModal
          requests={upgradeList}
          onApprove={handleApproveUpgrade}
          onReject={handleRejectUpgrade}
          onClose={() => setUpgradesModalOpen(false)}
        />
      )}

      {/* 7. Modal: Renewal Alerts Management */}
      {renewalsModalOpen && (
        <RenewalAlertsModal
          alerts={renewalList}
          onRenew={handleRenewOneYear}
          onRemind={handleSendReminder}
          onClose={() => setRenewalsModalOpen(false)}
        />
      )}

      {/* 8. Modal: Full Seat Adjustment History */}
      {historyModalOpen && (
        <HistoryModal
          items={historyItems}
          onClose={() => setHistoryModalOpen(false)}
          onExportCSV={handleExportCSV}
        />
      )}
    </AppShell>
  );
}

// ----------------- SUB-COMPONENTS & MODALS -----------------

// Modal 1: Allocate Seats
function AllocateSeatsModal({
  organizations,
  onClose,
  onSubmit,
}: {
  organizations: OrgSeatAllocation[];
  onClose: () => void;
  onSubmit: (data: {
    orgId: string;
    orgName: string;
    plan: PlanTier;
    seatsToAdd: number;
    reason: string;
    autoRenew: boolean;
  }) => void;
}) {
  const [selectedOrgId, setSelectedOrgId] = useState(organizations[0]?.id || "new");
  const [customOrgName, setCustomOrgName] = useState("");
  const [plan, setPlan] = useState<PlanTier>("Enterprise");
  const [seats, setSeats] = useState(500);
  const [reason, setReason] = useState("Contract expansion");
  const [autoRenew, setAutoRenew] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = organizations.find((o) => o.id === selectedOrgId);
    onSubmit({
      orgId: selectedOrgId,
      orgName: target ? target.name : customOrgName,
      plan,
      seatsToAdd: Number(seats),
      reason,
      autoRenew,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#1a5cff]">
              <Plus className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0f1b3d]">Allocate Seats</h3>
              <p className="text-xs text-slate-500">Assign seat licenses to an organization</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700">Target Organization</label>
            <select
              value={selectedOrgId}
              onChange={(e) => setSelectedOrgId(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:border-[#1a5cff] focus:outline-none"
            >
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name} ({org.purchasedSeats.toLocaleString()} seats currently)
                </option>
              ))}
              <option value="new">+ Add New Organization</option>
            </select>
          </div>

          {selectedOrgId === "new" && (
            <div>
              <label className="block font-semibold text-slate-700">New Organization Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Acme Innovations"
                value={customOrgName}
                onChange={(e) => setCustomOrgName(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:border-[#1a5cff] focus:outline-none"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700">Plan Tier</label>
              <select
                value={plan}
                onChange={(e) => setPlan(e.target.value as PlanTier)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:border-[#1a5cff] focus:outline-none"
              >
                <option value="Enterprise">Enterprise</option>
                <option value="Business">Business</option>
                <option value="Professional">Professional</option>
                <option value="Starter">Starter</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700">Seats Count to Add</label>
              <input
                type="number"
                min="10"
                step="50"
                value={seats}
                onChange={(e) => setSeats(Number(e.target.value))}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:border-[#1a5cff] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700">Allocation Reason / Notes</label>
            <input
              type="text"
              placeholder="e.g. Annual contract renewal, department onboarding"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:border-[#1a5cff] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
            <div>
              <span className="font-semibold text-slate-700">Enable Auto-Renew</span>
              <p className="text-[11px] text-slate-500">Automatically renew licenses upon expiration</p>
            </div>
            <Toggle checked={autoRenew} onChange={setAutoRenew} label="Auto-renew allocation" />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-semibold text-white hover:bg-[#154cdb]"
            >
              Confirm Allocation
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Modal 2: Bulk Update
function BulkUpdateModal({
  organizations,
  onClose,
  onSubmit,
}: {
  organizations: OrgSeatAllocation[];
  onClose: () => void;
  onSubmit: (selectedOrgIds: string[], action: string, seatVal: number) => void;
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>(organizations.map((o) => o.id));
  const [action, setAction] = useState("add_seats");
  const [seatCount, setSeatCount] = useState(250);

  const toggleSelectAll = () => {
    if (selectedIds.length === organizations.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(organizations.map((o) => o.id));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#1a5cff]">
              <Users2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0f1b3d]">Bulk Update Seats</h3>
              <p className="text-xs text-slate-500">Apply seat adjustments to multiple organizations</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs">
          <div>
            <div className="flex items-center justify-between">
              <label className="font-semibold text-slate-700">
                Select Organizations ({selectedIds.length}/{organizations.length})
              </label>
              <button
                type="button"
                onClick={toggleSelectAll}
                className="text-[11px] font-semibold text-[#1a5cff] hover:underline"
              >
                {selectedIds.length === organizations.length ? "Deselect All" : "Select All"}
              </button>
            </div>

            <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto rounded-xl border border-slate-200 p-2">
              {organizations.map((org) => (
                <label
                  key={org.id}
                  className="flex cursor-pointer items-center justify-between rounded-lg p-1.5 hover:bg-slate-50"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(org.id)}
                      onChange={() => toggleSelect(org.id)}
                      className="rounded border-slate-300 text-[#1a5cff] focus:ring-[#1a5cff]"
                    />
                    <span className="font-medium text-slate-800">{org.name}</span>
                  </div>
                  <span className="text-slate-400">
                    {org.purchasedSeats.toLocaleString()} seats · {org.plan}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700">Bulk Action to Apply</label>
            <select
              value={action}
              onChange={(e) => setAction(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:border-[#1a5cff] focus:outline-none"
            >
              <option value="add_seats">Add Seats (+ Seats to All Selected)</option>
              <option value="reduce_seats">Reduce Seats (- Seats from All Selected)</option>
              <option value="enable_autorenew">Enable Auto-Renew for Selected</option>
              <option value="disable_autorenew">Disable Auto-Renew for Selected</option>
              <option value="upgrade_enterprise">Upgrade Selected to Enterprise</option>
            </select>
          </div>

          {(action === "add_seats" || action === "reduce_seats") && (
            <div>
              <label className="block font-semibold text-slate-700">
                Number of Seats to {action === "add_seats" ? "Add" : "Reduce"}
              </label>
              <div className="mt-1 flex gap-2">
                {[100, 250, 500, 1000].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setSeatCount(num)}
                    className={cn(
                      "flex-1 rounded-lg border py-1.5 font-semibold transition-all",
                      seatCount === num
                        ? "border-[#1a5cff] bg-[#e8f0fe] text-[#1a5cff]"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    {action === "add_seats" ? `+${num}` : `-${num}`}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onSubmit(selectedIds, action, seatCount)}
              className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-semibold text-white hover:bg-[#154cdb]"
            >
              Apply to {selectedIds.length} Organizations
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Modal 3: Adjust Seats for specific org
function AdjustSeatsModal({
  org,
  onClose,
  onSubmit,
}: {
  org: OrgSeatAllocation;
  onClose: () => void;
  onSubmit: (orgId: string, delta: number, reason: string) => void;
}) {
  const [delta, setDelta] = useState(200);
  const [reason, setReason] = useState("Administrative adjustment");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <OrgLogo code={org.code} name={org.name} size="sm" />
            <div>
              <h3 className="text-base font-bold text-[#0f1b3d]">Adjust Seats: {org.name}</h3>
              <p className="text-xs text-slate-500">Current: {org.purchasedSeats.toLocaleString()} seats</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700">Seat Adjustment (+ or -)</label>
            <div className="mt-1 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDelta((d) => d - 100)}
                className="h-9 w-9 rounded-lg border border-slate-200 font-bold text-slate-600 hover:bg-slate-100"
              >
                -
              </button>
              <input
                type="number"
                step="50"
                value={delta}
                onChange={(e) => setDelta(Number(e.target.value))}
                className="h-9 flex-1 rounded-lg border border-slate-200 px-3 text-center text-sm font-bold text-[#0f1b3d]"
              />
              <button
                type="button"
                onClick={() => setDelta((d) => d + 100)}
                className="h-9 w-9 rounded-lg border border-slate-200 font-bold text-slate-600 hover:bg-slate-100"
              >
                +
              </button>
            </div>
            <p className="mt-1.5 text-center text-slate-500">
              New Total:{" "}
              <strong className="text-[#0f1b3d]">
                {Math.max(org.activeUsers, org.purchasedSeats + delta).toLocaleString()}
              </strong>{" "}
              seats
            </p>
          </div>

          <div>
            <label className="block font-semibold text-slate-700">Adjustment Justification</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-700 focus:border-[#1a5cff] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onSubmit(org.id, delta, reason)}
              className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-semibold text-white hover:bg-[#154cdb]"
            >
              Save Adjustment
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Modal 4: Change Plan for specific org
function ChangePlanModal({
  org,
  onClose,
  onSubmit,
}: {
  org: OrgSeatAllocation;
  onClose: () => void;
  onSubmit: (orgId: string, newPlan: PlanTier, reason: string) => void;
}) {
  const [selectedPlan, setSelectedPlan] = useState<PlanTier>(org.plan);
  const [reason, setReason] = useState("Contract tier upgraded");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <OrgLogo code={org.code} name={org.name} size="sm" />
            <div>
              <h3 className="text-base font-bold text-[#0f1b3d]">Change Plan: {org.name}</h3>
              <p className="text-xs text-slate-500">Current Plan: {org.plan}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700">Select New Plan Tier</label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(["Enterprise", "Business", "Professional", "Starter"] as PlanTier[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setSelectedPlan(p)}
                  className={cn(
                    "flex flex-col items-start rounded-xl border p-3 text-left transition-all",
                    selectedPlan === p
                      ? "border-[#1a5cff] bg-[#e8f0fe] ring-1 ring-[#1a5cff]"
                      : "border-slate-200 hover:bg-slate-50"
                  )}
                >
                  <span className="font-bold text-[#0f1b3d]">{p}</span>
                  <span className="text-[10px] text-slate-500">Standard Tier</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700">Reason for Plan Change</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-700 focus:border-[#1a5cff] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onSubmit(org.id, selectedPlan, reason)}
              className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-semibold text-white hover:bg-[#154cdb]"
            >
              Confirm Plan Tier
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Modal 5: Seat Allocation Breakdown Details
function SeatDetailsModal({
  organizations,
  totalAllocated,
  totalActive,
  totalAvailable,
  overallUtilization,
  onClose,
}: {
  organizations: OrgSeatAllocation[];
  totalAllocated: number;
  totalActive: number;
  totalAvailable: number;
  overallUtilization: string;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-[#0f1b3d]">Seat Allocation Detailed Breakdown</h3>
            <p className="text-xs text-slate-500">Full usage analysis across all active organizations</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3 text-center text-xs">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-slate-500">Total Capacity</p>
            <p className="mt-1 text-lg font-extrabold text-[#0f1b3d]">
              {totalAllocated.toLocaleString()}
            </p>
          </div>
          <div className="rounded-xl bg-blue-50 p-3">
            <p className="text-[#1a5cff]">Active Learners</p>
            <p className="mt-1 text-lg font-extrabold text-[#1a5cff]">
              {totalActive.toLocaleString()} ({overallUtilization}%)
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50 p-3">
            <p className="text-emerald-700">Available Seats</p>
            <p className="mt-1 text-lg font-extrabold text-emerald-700">
              {totalAvailable.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="mt-4 max-h-72 overflow-y-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                <th className="py-2">Organization</th>
                <th className="py-2">Plan</th>
                <th className="py-2">Purchased</th>
                <th className="py-2">Active</th>
                <th className="py-2">Utilization</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {organizations.map((org) => (
                <tr key={org.id}>
                  <td className="py-2.5 font-semibold text-[#0f1b3d]">{org.name}</td>
                  <td className="py-2.5">
                    <PlanBadge plan={org.plan} />
                  </td>
                  <td className="py-2.5 text-slate-700">{org.purchasedSeats.toLocaleString()}</td>
                  <td className="py-2.5 text-slate-700">{org.activeUsers.toLocaleString()}</td>
                  <td className="py-2.5">
                    <span className="font-semibold text-slate-800">{org.utilization}%</span>
                  </td>
                  <td className="py-2.5">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                        org.utilization > 75
                          ? "bg-emerald-50 text-emerald-700"
                          : org.utilization > 50
                          ? "bg-blue-50 text-blue-700"
                          : "bg-amber-50 text-amber-700"
                      )}
                    >
                      {org.utilization > 75 ? "Optimal" : org.utilization > 50 ? "Healthy" : "Low Usage"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Close Breakdown
          </button>
        </div>
      </div>
    </div>
  );
}

// Modal 6: All Upgrade Requests
function UpgradeRequestsModal({
  requests,
  onApprove,
  onReject,
  onClose,
}: {
  requests: UpgradeRequest[];
  onApprove: (req: UpgradeRequest) => void;
  onReject: (id: string, name: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-[#0f1b3d]">Pending Upgrade Requests</h3>
            <p className="text-xs text-slate-500">
              Manage organization requests to expand seats or upgrade tier
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {requests.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              No pending upgrade requests at this time.
            </p>
          ) : (
            requests.map((req) => (
              <div
                key={req.id}
                className="flex items-center justify-between rounded-xl border border-slate-200/80 p-3.5"
              >
                <div className="flex items-center gap-3">
                  <OrgLogo code={req.code} name={req.name} size="sm" />
                  <div>
                    <h4 className="font-bold text-[#0f1b3d] text-xs">{req.name}</h4>
                    <p className="text-xs font-medium text-[#1a5cff]">{req.detail}</p>
                    <span className="text-[10px] text-slate-400">Requested {req.meta}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onReject(req.id, req.name)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => onApprove(req)}
                    className="rounded-lg bg-[#1a5cff] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#154cdb]"
                  >
                    Approve
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// Modal 7: Renewal Alerts Management
function RenewalAlertsModal({
  alerts,
  onRenew,
  onRemind,
  onClose,
}: {
  alerts: RenewalAlert[];
  onRenew: (orgId: string) => void;
  onRemind: (alertId: string) => void;
  onClose: () => void;
}) {
  const today = new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-[#0f1b3d]">Upcoming License Renewals</h3>
            <p className="text-xs text-slate-500">
              Review and expedite license contract renewals
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {alerts.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              No imminent license expirations.
            </p>
          ) : (
            alerts.map((alert) => (
              <div
                key={alert.id}
                className="flex items-center justify-between rounded-xl border border-slate-200/80 p-3.5"
              >
                <div className="flex items-center gap-3">
                  <OrgLogo code={alert.code} name={alert.name} size="sm" />
                  <div>
                    <h4 className="font-bold text-[#0f1b3d] text-xs">{alert.name}</h4>
                    <p className="text-xs text-slate-600">{alert.detail}</p>
                    <span className="text-[10px] text-slate-400">Due: {alert.date}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onRemind(alert.id)}
                    disabled={alert.lastReminder === today}
                    title={alert.lastReminder ? `Last reminder: ${alert.lastReminder}` : undefined}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {alert.lastReminder === today ? "Reminder Sent" : "Send Reminder"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onRenew(alert.id);
                    }}
                    className="rounded-lg bg-[#1a5cff] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#154cdb]"
                  >
                    Renew Now (+1Y)
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// Modal 8: Full Seat Adjustment History
function HistoryModal({
  items,
  onClose,
  onExportCSV,
}: {
  items: SeatAdjustment[];
  onClose: () => void;
  onExportCSV: () => void;
}) {
  const [filterQuery, setFilterQuery] = useState("");

  const filteredHistory = items.filter(
    (item) =>
      item.organization.toLowerCase().includes(filterQuery.toLowerCase()) ||
      item.action.toLowerCase().includes(filterQuery.toLowerCase()) ||
      item.reason.toLowerCase().includes(filterQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-3xl rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-[#0f1b3d]">Full Seat Adjustment Audit Trail</h3>
            <p className="text-xs text-slate-500">Historical records of all license changes and upgrades</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Search history by organization, action, or reason..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-700 focus:border-[#1a5cff] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={onExportCSV}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export Log
          </button>
        </div>

        <div className="mt-4 max-h-80 overflow-y-auto rounded-xl border border-slate-100">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                <th className="p-3 font-medium">Date &amp; Time</th>
                <th className="p-3 font-medium">Organization</th>
                <th className="p-3 font-medium">Action</th>
                <th className="p-3 font-medium">Details</th>
                <th className="p-3 font-medium">Changed By</th>
                <th className="p-3 font-medium">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredHistory.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/50">
                  <td className="p-3 whitespace-nowrap text-slate-500">{item.dateTime}</td>
                  <td className="p-3 font-semibold text-[#0f1b3d]">{item.organization}</td>
                  <td className="p-3">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          adjustmentActionTone[item.action] || "bg-blue-500"
                        )}
                      />
                      {item.action}
                    </span>
                  </td>
                  <td className="p-3 font-medium text-slate-600">{item.details}</td>
                  <td className="p-3 text-slate-500">{item.changedBy}</td>
                  <td className="p-3 text-slate-500">{item.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Close History
          </button>
        </div>
      </div>
    </div>
  );
}
