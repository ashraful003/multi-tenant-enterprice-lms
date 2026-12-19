"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import {
  Users2,
  ShieldCheck,
  GraduationCap,
  UserX,
  Download,
  Plus,
  Search,
  MoreHorizontal,
  ChevronDown,
  X,
  CheckCircle2,
  AlertCircle,
  UserPlus,
  UserCheck,
  BarChart2,
  Mail,
  Sliders,
  Check,
  Trash2,
  RefreshCw,
  Eye,
} from "lucide-react";
import type { UserProfile } from "@/lib/profile";
import { AppShell } from "@/components/layout/AppShell";
import { PageHero } from "@/components/layout/PageHero";
import { cn } from "@/lib/utils";
import { requestPasswordReset } from "@/lib/accounts";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import { CreateLoginModal, LoginCreatedModal, type LoginDone } from "@/components/org-admin/CreateLoginModal";
import {
  DAILY_NEW_USERS,
  INITIAL_USERS,
  ORGANIZATIONS_LIST,
  type UserRole,
  type UserStatus,
  type PlatformUserItem,
  type AccessRequest,
  type RecentlyActiveItem,
} from "@/lib/data/platform/users";

export function PlatformUserOverviewScreen() {
  // State
  const [users, setUsers, usersStatus] = usePlatformCollection<PlatformUserItem>("users.list");
  const [accessRequests, setAccessRequests, accessRequestsStatus] = usePlatformCollection<AccessRequest>("users.requests");
  const [recentActiveList, , recentActiveListStatus] = usePlatformCollection<RecentlyActiveItem>("users.recentActive");
  const dataStatus = combineStatus(usersStatus, accessRequestsStatus, recentActiveListStatus);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("All Roles");
  const [orgFilter, setOrgFilter] = useState("All Organizations");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [sortOption, setSortOption] = useState("Sort by Last Active");
  const [currentPage, setCurrentPage] = useState(1);

  // Modals
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [loginDone, setLoginDone] = useState<(LoginDone & { roleLabel: string }) | null>(null);
  const [editUserModal, setEditUserModal] = useState<PlatformUserItem | null>(null);
  const [viewProfileUser, setViewProfileUser] = useState<PlatformUserItem | null>(null);
  const [fullProfileData, setFullProfileData] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [distributionModalOpen, setDistributionModalOpen] = useState(false);
  const [requestsModalOpen, setRequestsModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [activeSessionsModalOpen, setActiveSessionsModalOpen] = useState(false);

  useEffect(() => {
    if (!viewProfileUser) {
      setFullProfileData(null);
      return;
    }
    setLoadingProfile(true);
    fetch(`/api/account/profile?email=${encodeURIComponent(viewProfileUser.email)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        setFullProfileData(data);
      })
      .catch(() => {})
      .finally(() => setLoadingProfile(false));
  }, [viewProfileUser]);

  // Row Action Dropdowns
  const [openActionRowId, setOpenActionRowId] = useState<string | null>(null);
  const actionMenuRef = useRef<HTMLDivElement | null>(null);

  // Toast
  const [toast, setToast] = useState<{ message: string; type: "success" | "info" | "warning" } | null>(null);

  const showToast = (message: string, type: "success" | "info" | "warning" = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3800);
  };

  // Close menus on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target as Node)) {
        setOpenActionRowId(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filtered and Sorted Users
  const filteredUsers = useMemo(() => {
    let result = [...users];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.organization.toLowerCase().includes(q)
      );
    }

    if (roleFilter !== "All Roles") {
      result = result.filter((u) => u.role === roleFilter);
    }

    if (orgFilter !== "All Organizations") {
      result = result.filter((u) => u.organization === orgFilter);
    }

    if (statusFilter !== "All Status") {
      result = result.filter((u) => u.status === statusFilter);
    }

    if (sortOption === "Name (A-Z)") {
      result.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortOption === "Joined Date") {
      result.sort((a, b) => b.joinedDate.localeCompare(a.joinedDate));
    } else if (sortOption === "Courses") {
      result.sort((a, b) => {
        const numA = parseInt(a.coursesActivity) || 0;
        const numB = parseInt(b.coursesActivity) || 0;
        return numB - numA;
      });
    }

    return result;
  }, [users, searchQuery, roleFilter, orgFilter, statusFilter, sortOption]);

  // Platform totals include users outside this list: baseline + changes since the seed
  const userDelta = users.length - INITIAL_USERS.length;
  const totalUsersDisplay = (28460 + userDelta).toLocaleString();
  const activeLearnersCount = 26780 + userDelta;
  const activeLearnersDisplay = activeLearnersCount.toLocaleString();
  const suspendedCount = users.filter((u) => u.status === "Suspended" || u.status === "Inactive").length;
  const suspendedDisplay = (1150 + (suspendedCount - 2)).toLocaleString();

  // Export CSV Action
  const handleExportCSV = () => {
    const headers = ["User Name", "Email", "Role", "Organization", "Status", "Last Active", "Courses/Activity", "Joined Date"];
    const rows = filteredUsers.map((u) => [
      `"${u.name}"`,
      `"${u.email}"`,
      `"${u.role}"`,
      `"${u.organization}"`,
      `"${u.status}"`,
      `"${u.lastActive}"`,
      `"${u.coursesActivity}"`,
      `"${u.joinedDate}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `platform_users_overview_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast("Users list successfully exported as CSV!", "success");
  };

  // Toggle user status
  const handleToggleStatus = (userId: string) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === userId) {
          const nextStatus: UserStatus = u.status === "Active" ? "Suspended" : "Active";
          showToast(`${u.name}'s status changed to ${nextStatus}`, nextStatus === "Active" ? "success" : "warning");
          return { ...u, status: nextStatus };
        }
        return u;
      })
    );
    setOpenActionRowId(null);
  };

  // Delete user
  const handleDeleteUser = (userId: string, userName: string) => {
    if (window.confirm(`Are you sure you want to remove ${userName} from the platform?`)) {
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      setOpenActionRowId(null);
      showToast(`${userName} was removed successfully.`, "info");
    }
  };

  // Approve an access request
  const handleApproveRequest = (reqId: string, name: string, email: string, org?: string, role?: UserRole) => {
    setAccessRequests((prev) =>
      prev.map((r) => (r.id === reqId ? { ...r, status: "Approved" } : r))
    );

    const initials = name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    const newUser: PlatformUserItem = {
      id: `usr-${Date.now()}`,
      initials,
      avatarBg: "bg-blue-100 text-blue-700",
      name,
      email,
      role: role || "Learner",
      organization: org || "Acme Corp",
      status: "Active",
      lastActive: "Just now",
      coursesActivity: "0 courses",
      joinedDate: "Today",
    };

    setUsers((prev) => [newUser, ...prev]);
    showToast(`Access approved for ${name} (${email}). Account activated!`, "success");
  };

  // Revoke an access request
  const handleRevokeRequest = (reqId: string, name: string) => {
    setAccessRequests((prev) => prev.filter((r) => r.id !== reqId));
    showToast(`Access request for ${name} has been revoked.`, "info");
  };

  if (dataStatus !== "ready") {
    return (
      <AppShell
        screenLabel="Screen 7"
        searchPlaceholder="Search organizations, users, courses, or anything..."
        navVariant="platform"
        showHeaderTitle={false}
        sidebarFooter={["Empowering People Building Brighter Tomorrows", "Learn · Grow · Perform"]}
        user={{ name: "Platform Admin", org: "Super Administrator" }}
        showFooter={false}
      >
        <PlatformDataState status={dataStatus} />
      </AppShell>
    );
  }

  return (
    <AppShell
      screenLabel="Screen 7"
      searchPlaceholder="Search organizations, users, courses, or anything..."
      navVariant="platform"
      showHeaderTitle={false}
      sidebarFooter={["Empowering People Building Brighter Tomorrows", "Learn · Grow · Perform"]}
      user={{ name: "Platform Admin", org: "Super Administrator" }}
      showFooter={false}
    >
      {/* Toast Alert Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xl animate-in fade-in slide-in-from-bottom-3 duration-200">
          {toast.type === "success" && <CheckCircle2 className="h-5 w-5 text-emerald-600 flex-none" />}
          {toast.type === "warning" && <AlertCircle className="h-5 w-5 text-amber-500 flex-none" />}
          {toast.type === "info" && <CheckCircle2 className="h-5 w-5 text-blue-600 flex-none" />}
          <span className="text-xs font-semibold text-slate-800">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-2 text-slate-400 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Hero Banner matching Screen 7 */}
      <PageHero
        breadcrumb="Platform Admin — Screen 7"
        heading="User Overview"
        description="Monitor learners, admins, and tenant users across all organizations."
        sideTone="light"
        sideLines={["More Learners.", "A Brighter Tomorrow."]}
        sideLinesAccentFrom={1}
        sideDescription="Transforming organizations through continuous learning."
      />

      {/* 5 Top Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {/* Card 1: Total Users */}
        <div className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-sm">
          <div className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Users2 className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500">Total Users</p>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="text-[22px] font-bold tracking-tight text-slate-900">{totalUsersDisplay}</span>
              <span className="whitespace-nowrap text-xs font-semibold text-emerald-600">↑ +12%</span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">Across 7 organizations</p>
          </div>
        </div>

        {/* Card 2: Active This Month */}
        <div className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-sm">
          <div className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <BarChart2 className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500">Active This Month</p>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="text-[22px] font-bold tracking-tight text-slate-900">22,310</span>
              <span className="whitespace-nowrap text-xs font-semibold text-emerald-600">↑ +8%</span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">78.4% active rate</p>
          </div>
        </div>

        {/* Card 3: Organization Admins */}
        <div className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-sm">
          <div className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500">Organization Admins</p>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="text-[22px] font-bold tracking-tight text-slate-900">320</span>
              <span className="whitespace-nowrap text-xs font-semibold text-emerald-600">↑ +5%</span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">1.1% of all users</p>
          </div>
        </div>

        {/* Card 4: Learners */}
        <div className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-sm">
          <div className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500">Learners</p>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="text-[22px] font-bold tracking-tight text-slate-900">{activeLearnersDisplay}</span>
              <span className="whitespace-nowrap text-xs font-semibold text-emerald-600">↑ +13%</span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">94.1% of all users</p>
          </div>
        </div>

        {/* Card 5: Suspended / Inactive */}
        <div className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-sm">
          <div className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-rose-50 text-rose-500">
            <UserX className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500">Suspended / Inactive</p>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="text-[22px] font-bold tracking-tight text-slate-900">{suspendedDisplay}</span>
              <span className="whitespace-nowrap text-xs font-semibold text-rose-600">↓ -23%</span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">4.0% of all users</p>
          </div>
        </div>
      </div>

      {/* Middle Grid: Users Table (Left ~67%) & Right Column Widgets (~33%) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left Column: Users Table Card (8 cols) */}
        <div className="xl:col-span-8">
          <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
            {/* Table Header with Export & Invite Buttons */}
            <div className="p-5 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Users</h3>
                  <p className="text-xs text-slate-500">Search, filter, and manage users across all organizations.</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportCSV}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors"
                  >
                    <Download className="h-3.5 w-3.5 text-slate-500" />
                    Export
                  </button>
                  <button
                    type="button"
                    onClick={() => setInviteModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3.5 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-blue-700 transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add User
                  </button>
                </div>
              </div>

              {/* Single-Row Filter Toolbar */}
              <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1 text-xs">
                {/* Search Input */}
                <div className="relative min-w-[170px] flex-1">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search users by name or email..."
                    className="h-8 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#1a5cff] focus:outline-none focus:ring-1 focus:ring-[#1a5cff]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>

                {/* Role Filter */}
                <div className="relative flex-none">
                  <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    aria-label="Filter by user role"
                    className="h-8 appearance-none rounded-lg border border-slate-200 bg-white pl-2.5 pr-7 text-xs font-medium text-slate-700 focus:border-[#1a5cff] focus:outline-none focus:ring-1 focus:ring-[#1a5cff]"
                  >
                    <option value="All Roles">All Roles</option>
                    <option value="Org Admin">Org Admin</option>
                    <option value="Learner">Learner</option>
                    <option value="Instructor">Instructor</option>
                    <option value="Manager">Manager</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                </div>

                {/* Organization Filter */}
                <div className="relative flex-none">
                  <select
                    value={orgFilter}
                    onChange={(e) => setOrgFilter(e.target.value)}
                    aria-label="Filter by organization"
                    className="h-8 appearance-none rounded-lg border border-slate-200 bg-white pl-2.5 pr-7 text-xs font-medium text-slate-700 focus:border-[#1a5cff] focus:outline-none focus:ring-1 focus:ring-[#1a5cff]"
                  >
                    <option value="All Organizations">All Organizations</option>
                    {ORGANIZATIONS_LIST.map((org) => (
                      <option key={org} value={org}>
                        {org}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                </div>

                {/* Status Filter */}
                <div className="relative flex-none">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    aria-label="Filter by status"
                    className="h-8 appearance-none rounded-lg border border-slate-200 bg-white pl-2.5 pr-7 text-xs font-medium text-slate-700 focus:border-[#1a5cff] focus:outline-none focus:ring-1 focus:ring-[#1a5cff]"
                  >
                    <option value="All Status">All Status</option>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                </div>

                {/* Sort Filter */}
                <div className="relative flex-none">
                  <select
                    value={sortOption}
                    onChange={(e) => setSortOption(e.target.value)}
                    aria-label="Sort users"
                    className="h-8 appearance-none rounded-lg border border-slate-200 bg-white pl-2.5 pr-7 text-xs font-medium text-slate-700 focus:border-[#1a5cff] focus:outline-none focus:ring-1 focus:ring-[#1a5cff]"
                  >
                    <option value="Sort by Last Active">Sort by Last Active</option>
                    <option value="Name (A-Z)">Name (A-Z)</option>
                    <option value="Joined Date">Joined Date</option>
                    <option value="Courses">Courses / Activity</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                </div>
              </div>
            </div>

            {/* Table */}
            <div className="w-full">
              <table className="w-full table-fixed border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-t border-slate-100 bg-[#fbfcfe] text-[11px] font-semibold text-slate-500">
                    <th className="w-[22%] py-2.5 pl-4 pr-1.5 whitespace-nowrap">User</th>
                    <th className="w-[11%] py-2.5 px-1.5 whitespace-nowrap">Role</th>
                    <th className="w-[14%] py-2.5 px-1.5 whitespace-nowrap">Organization</th>
                    <th className="w-[11%] py-2.5 px-1.5 whitespace-nowrap">Status</th>
                    <th className="w-[11%] py-2.5 px-1.5 whitespace-nowrap">Last Active</th>
                    <th className="w-[14%] py-2.5 px-2 whitespace-nowrap">Courses / Activity</th>
                    <th className="w-[11%] py-2.5 px-2 whitespace-nowrap">Joined Date</th>
                    <th className="w-[6%] py-2.5 pr-3 pl-1 text-center whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        <UserX className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                        <p className="font-semibold text-slate-700">No users match your criteria</p>
                        <p className="text-xs text-slate-400">Try adjusting your filters or search query.</p>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery("");
                            setRoleFilter("All Roles");
                            setOrgFilter("All Organizations");
                            setStatusFilter("All Status");
                          }}
                          className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Clear all filters
                        </button>
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((user) => {
                      return (
                        <tr key={user.id} className="hover:bg-slate-50/70 transition-colors">
                          {/* User Avatar + Name + Email */}
                          <td className="py-2.5 pl-4 pr-1.5">
                            <div className="flex items-center gap-2 min-w-0">
                              {user.avatarUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={user.avatarUrl}
                                  alt={user.name}
                                  className="h-7 w-7 flex-none rounded-full object-cover"
                                />
                              ) : (
                                <div
                                  className={cn(
                                    "flex h-7 w-7 flex-none items-center justify-center rounded-full text-[11px] font-bold",
                                    user.avatarBg
                                  )}
                                >
                                  {user.initials}
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[12px] font-semibold text-slate-900 leading-tight">
                                  {user.name}
                                </p>
                                <p className="truncate text-[10.5px] text-slate-400 leading-tight">
                                  {user.email}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Role Badge */}
                          <td className="py-2.5 px-1.5 whitespace-nowrap">
                            {user.role === "Org Admin" && (
                              <span className="inline-block whitespace-nowrap rounded-full bg-[#f3e8ff] px-2 py-0.5 text-[10.5px] font-semibold text-[#7e22ce]">
                                Org Admin
                              </span>
                            )}
                            {user.role === "Learner" && (
                              <span className="inline-block whitespace-nowrap rounded-full bg-[#dbeafe] px-2 py-0.5 text-[10.5px] font-semibold text-[#1d4ed8]">
                                Learner
                              </span>
                            )}
                            {user.role === "Instructor" && (
                              <span className="inline-block whitespace-nowrap rounded-full bg-[#fef3c7] px-2 py-0.5 text-[10.5px] font-semibold text-[#b45309]">
                                Instructor
                              </span>
                            )}
                            {user.role === "Manager" && (
                              <span className="inline-block whitespace-nowrap rounded-full bg-[#d1fae5] px-2 py-0.5 text-[10.5px] font-semibold text-[#047857]">
                                Manager
                              </span>
                            )}
                          </td>

                          {/* Organization */}
                          <td className="py-2.5 px-1.5 truncate text-slate-700 text-[11.5px]">
                            {user.organization}
                          </td>

                          {/* Status Pill */}
                          <td className="py-2.5 px-1.5 whitespace-nowrap">
                            {user.status === "Active" && (
                              <span className="inline-flex whitespace-nowrap items-center gap-1 rounded-full bg-[#ecfdf5] border border-[#d1fae5] px-2 py-0.5 text-[10.5px] font-medium text-[#047857]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#10b981]" />
                                Active
                              </span>
                            )}
                            {user.status === "Inactive" && (
                              <span className="inline-flex whitespace-nowrap items-center gap-1 rounded-full bg-[#fff1f2] border border-[#ffe4e6] px-2 py-0.5 text-[10.5px] font-medium text-[#e11d48]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#f43f5e]" />
                                Inactive
                              </span>
                            )}
                            {user.status === "Suspended" && (
                              <span className="inline-flex whitespace-nowrap items-center gap-1 rounded-full bg-[#fef2f2] border border-[#fee2e2] px-2 py-0.5 text-[10.5px] font-medium text-[#b91c1c]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#ef4444]" />
                                Suspended
                              </span>
                            )}
                          </td>

                          {/* Last Active */}
                          <td className="py-2.5 px-1.5 whitespace-nowrap text-slate-500 text-[11px]">
                            {user.lastActive}
                          </td>

                          {/* Courses / Activity */}
                          <td className="py-2.5 px-1.5 whitespace-nowrap text-slate-600 text-[11px]">
                            {user.coursesActivity}
                          </td>

                          {/* Joined Date */}
                          <td className="py-2.5 px-1.5 whitespace-nowrap text-slate-500 text-[11px]">
                            {user.joinedDate}
                          </td>

                          {/* Actions */}
                          <td className="py-2.5 pr-3 pl-1 text-center relative whitespace-nowrap">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenActionRowId(openActionRowId === user.id ? null : user.id);
                              }}
                              className="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 shadow-2xs transition-colors"
                              aria-label={`Actions for ${user.name}`}
                            >
                              <MoreHorizontal className="h-3.5 w-3.5" />
                            </button>

                            {/* Dropdown Action Menu */}
                            {openActionRowId === user.id && (
                              <div
                                ref={actionMenuRef}
                                className="absolute right-4 top-9 z-30 w-48 rounded-xl border border-slate-100 bg-white p-1 text-left shadow-xl animate-in fade-in-50 zoom-in-95 duration-100"
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setViewProfileUser(user);
                                    setOpenActionRowId(null);
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50 font-medium"
                                >
                                  <Eye className="h-3.5 w-3.5 text-slate-400" />
                                  View Full Profile
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditUserModal(user);
                                    setOpenActionRowId(null);
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50 font-medium"
                                >
                                  <Sliders className="h-3.5 w-3.5 text-slate-400" />
                                  Edit User Details
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleStatus(user.id)}
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50 font-medium"
                                >
                                  <RefreshCw className="h-3.5 w-3.5 text-slate-400" />
                                  {user.status === "Active" ? "Suspend Account" : "Activate Account"}
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    setOpenActionRowId(null);
                                    try {
                                      // the same one-time reset link as "Forgot password" (only sent if the account exists)
                                      await requestPasswordReset(user.email);
                                      showToast(`Password reset link sent to ${user.email}`, "info");
                                    } catch {
                                      showToast(`Couldn't send a reset link to ${user.email}`, "warning");
                                    }
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50 font-medium"
                                >
                                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                                  Resend Invitation / Reset
                                </button>
                                <div className="my-1 border-t border-slate-100" />
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUser(user.id, user.name)}
                                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 font-medium"
                                >
                                  <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                                  Delete User
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="flex flex-wrap items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
              <span>
                Showing 1 - {filteredUsers.length} of {totalUsersDisplay} users
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                  aria-label="Previous page"
                >
                  &lt;
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage(1)}
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-lg text-xs font-semibold",
                    currentPage === 1 ? "bg-[#1a5cff] text-white" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  )}
                >
                  1
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage(2)}
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-lg text-xs font-semibold",
                    currentPage === 2 ? "bg-[#1a5cff] text-white" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  )}
                >
                  2
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage(3)}
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-lg text-xs font-semibold",
                    currentPage === 3 ? "bg-[#1a5cff] text-white" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  )}
                >
                  3
                </button>
                <span className="px-1 text-slate-400">...</span>
                <button
                  type="button"
                  onClick={() => setCurrentPage(3558)}
                  className={cn(
                    "flex h-7 px-2 items-center justify-center rounded-lg text-xs font-semibold",
                    currentPage === 3558 ? "bg-[#1a5cff] text-white" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  )}
                >
                  3,558
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(3558, p + 1))}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                  aria-label="Next page"
                >
                  &gt;
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: User Distribution & Access Requests (4 cols) */}
        <div className="flex flex-col gap-5 xl:col-span-4">
          {/* Card 1: User Distribution */}
          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">User Distribution</h3>
              <button
                type="button"
                onClick={() => setDistributionModalOpen(true)}
                className="whitespace-nowrap text-xs font-medium text-[#1a5cff] hover:underline inline-flex items-center gap-1"
              >
                View Details →
              </button>
            </div>

            <div className="mt-4 flex flex-col sm:flex-row items-center gap-5">
              {/* Donut Chart SVG */}
              <div className="relative flex h-36 w-36 flex-none items-center justify-center">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
                  {/* Background track */}
                  <circle cx="50" cy="50" r="38" fill="transparent" stroke="#f1f5f9" strokeWidth="14" />
                  {/* Learners: 94.1% -> 224 circumference */}
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="transparent"
                    stroke="#2563eb"
                    strokeWidth="14"
                    strokeDasharray="224.5 238.7"
                    strokeDashoffset="0"
                  />
                  {/* Org Admins: 1.1% */}
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="transparent"
                    stroke="#16a34a"
                    strokeWidth="14"
                    strokeDasharray="2.6 238.7"
                    strokeDashoffset="-224.5"
                  />
                  {/* Managers: 2.4% */}
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="transparent"
                    stroke="#9333ea"
                    strokeWidth="14"
                    strokeDasharray="5.7 238.7"
                    strokeDashoffset="-227.1"
                  />
                  {/* Instructors: 1.5% */}
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="transparent"
                    stroke="#ea580c"
                    strokeWidth="14"
                    strokeDasharray="3.5 238.7"
                    strokeDashoffset="-232.8"
                  />
                  {/* Suspended/Inactive: 4.0% remainder */}
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="transparent"
                    stroke="#ef4444"
                    strokeWidth="14"
                    strokeDasharray="9.5 238.7"
                    strokeDashoffset="-236.3"
                  />
                </svg>
                {/* Center text */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-xl font-bold tracking-tight text-slate-900 leading-none">
                    28,460
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium mt-0.5">Total Users</span>
                </div>
              </div>

              {/* Legend matching Screen 7 */}
              <div className="flex flex-1 flex-col gap-2 w-full text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#2563eb]" />
                    <span className="text-slate-700">Learners</span>
                  </div>
                  <span className="font-semibold text-slate-900">
                    26,780 <span className="font-normal text-slate-400">(94.1%)</span>
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#16a34a]" />
                    <span className="text-slate-700">Organization Admins</span>
                  </div>
                  <span className="font-semibold text-slate-900">
                    320 <span className="font-normal text-slate-400">(1.1%)</span>
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#9333ea]" />
                    <span className="text-slate-700">Managers</span>
                  </div>
                  <span className="font-semibold text-slate-900">
                    680 <span className="font-normal text-slate-400">(2.4%)</span>
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#ea580c]" />
                    <span className="text-slate-700">Instructors</span>
                  </div>
                  <span className="font-semibold text-slate-900">
                    420 <span className="font-normal text-slate-400">(1.5%)</span>
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#ef4444]" />
                    <span className="text-slate-700">Suspended / Inactive</span>
                  </div>
                  <span className="font-semibold text-slate-900">
                    1,150 <span className="font-normal text-slate-400">(4.0%)</span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Recent Invitations / Access Requests */}
          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Recent Invitations / Access Requests</h3>
              <button
                type="button"
                onClick={() => setRequestsModalOpen(true)}
                className="whitespace-nowrap text-xs font-medium text-[#1a5cff] hover:underline inline-flex items-center gap-1"
              >
                View All →
              </button>
            </div>

            <ul className="mt-4 divide-y divide-slate-100">
              {accessRequests.map((req) => (
                <li key={req.id} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    <div
                      className={cn(
                        "flex h-7 w-7 flex-none items-center justify-center rounded-full text-[11px] font-bold",
                        req.avatarBg
                      )}
                    >
                      {req.initials}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900">{req.name}</p>
                      <p className="truncate text-[11px] text-slate-400">{req.email}</p>
                    </div>
                  </div>

                  <div className="flex flex-none items-center gap-2.5">
                    {req.status === "Pending" ? (
                      <button
                        type="button"
                        onClick={() => handleApproveRequest(req.id, req.name, req.email, req.organization, req.role)}
                        title="Click to approve access immediately"
                        className="rounded-full bg-[#fffbeb] border border-[#fef3c7] px-2 py-0.5 text-[10px] font-semibold text-[#b45309] hover:bg-amber-100 transition-colors"
                      >
                        Pending
                      </button>
                    ) : (
                      <span className="rounded-full bg-[#ecfdf5] border border-[#d1fae5] px-2 py-0.5 text-[10px] font-semibold text-[#059669]">
                        Approved
                      </span>
                    )}
                    <span className="text-[11px] text-slate-400 whitespace-nowrap">{req.meta}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Grid: New Users This Month (Left) & Recently Active Users (Right) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Bottom Left: New Users This Month (8 cols) */}
        <div className="xl:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">New Users This Month</h3>
                <p className="text-xs text-slate-500">Track new user sign-ups and invitations over time.</p>
              </div>
              <button
                type="button"
                onClick={() => setReportModalOpen(true)}
                className="whitespace-nowrap text-xs font-medium text-[#1a5cff] hover:underline inline-flex items-center gap-1"
              >
                View Full Report →
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left Bar Chart (8 cols) */}
              <div className="lg:col-span-8 flex flex-col justify-end">
                {/* SVG/Bar container */}
                <div className="relative h-44 w-full">
                  {/* Grid Lines */}
                  <div className="absolute inset-0 flex flex-col justify-between pointer-events-none text-[10px] text-slate-400">
                    <div className="flex items-center gap-2 border-b border-dashed border-slate-100 pb-1">
                      <span className="w-8 text-right">1,200</span>
                      <div className="flex-1" />
                    </div>
                    <div className="flex items-center gap-2 border-b border-dashed border-slate-100 pb-1">
                      <span className="w-8 text-right">900</span>
                      <div className="flex-1" />
                    </div>
                    <div className="flex items-center gap-2 border-b border-dashed border-slate-100 pb-1">
                      <span className="w-8 text-right">600</span>
                      <div className="flex-1" />
                    </div>
                    <div className="flex items-center gap-2 border-b border-dashed border-slate-100 pb-1">
                      <span className="w-8 text-right">300</span>
                      <div className="flex-1" />
                    </div>
                    <div className="flex items-center gap-2 border-b border-slate-200 pb-1">
                      <span className="w-8 text-right">0</span>
                      <div className="flex-1" />
                    </div>
                  </div>

                  {/* 31 Daily Bars */}
                  <div className="absolute inset-x-0 bottom-0 top-0 ml-10 flex items-end justify-between gap-[2px] pr-2">
                    {DAILY_NEW_USERS.map((val, idx) => {
                      const heightPercent = Math.min(100, Math.round((val / 1200) * 100));
                      return (
                        <div
                          key={idx}
                          className="group relative flex-1 flex flex-col items-center justify-end h-full"
                        >
                          {/* Tooltip on hover */}
                          <div className="pointer-events-none absolute -top-8 z-20 hidden rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold text-white shadow group-hover:block whitespace-nowrap">
                            Oct {idx + 1}: {val} users
                          </div>
                          <div
                            style={{ height: `${heightPercent}%` }}
                            className="w-full rounded-t-[3px] bg-[#3b82f6] hover:bg-blue-700 transition-colors"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* X-Axis Dates */}
                <div className="mt-2 ml-10 flex justify-between pr-2 text-[10px] text-slate-400">
                  <span>Oct 1</span>
                  <span>Oct 5</span>
                  <span>Oct 10</span>
                  <span>Oct 15</span>
                  <span>Oct 20</span>
                  <span>Oct 25</span>
                  <span>Oct 31</span>
                </div>
              </div>

              {/* Right 3 Stat Summary Blocks (4 cols) */}
              <div className="lg:col-span-4 flex flex-col justify-center gap-3.5 rounded-xl border border-slate-100 bg-[#fbfcfe] p-4">
                {/* 1: New Users This Month */}
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <UserPlus className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-lg font-bold text-slate-900">3,420</span>
                      <span className="text-xs font-semibold text-emerald-600">↑ +18%</span>
                    </div>
                    <p className="text-xs font-medium text-slate-600">New Users This Month</p>
                    <p className="text-[10px] text-slate-400">vs. last month</p>
                  </div>
                </div>

                {/* 2: Invited by Admins */}
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Users2 className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-lg font-bold text-slate-900">1,120</span>
                    <p className="text-xs font-medium text-slate-600">Invited by Admins</p>
                  </div>
                </div>

                {/* 3: Self Registrations */}
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <UserCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-lg font-bold text-slate-900">2,300</span>
                    <p className="text-xs font-medium text-slate-600">Self Registrations</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Right: Recently Active Users (4 cols) */}
        <div className="xl:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Recently Active Users</h3>
              <button
                type="button"
                onClick={() => setActiveSessionsModalOpen(true)}
                className="whitespace-nowrap text-xs font-medium text-[#1a5cff] hover:underline inline-flex items-center gap-1"
              >
                View All →
              </button>
            </div>

            <ul className="mt-4 divide-y divide-slate-100">
              {recentActiveList.map((item) => (
                <li key={item.id} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    <div
                      className={cn(
                        "flex h-7 w-7 flex-none items-center justify-center rounded-full text-[11px] font-bold",
                        item.avatarBg
                      )}
                    >
                      {item.initials}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900">{item.name}</p>
                      <p className="truncate text-[11px] text-slate-400">{item.organization}</p>
                    </div>
                  </div>

                  <div className="flex flex-none items-center gap-1.5 text-xs text-slate-400 whitespace-nowrap">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#10b981]" />
                    <span>{item.meta}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: Add New User — creates the sign-in account (+ Add User button) */}
      {/* ========================================================================= */}
      {inviteModalOpen && (
        <CreateLoginModal
          title="Add New User"
          subtitle="Creates the sign-in account inside an organization — the user logs in with this email and password"
          roles={[
            { role: "learner", label: "Learner" },
            { role: "learner", label: "Manager" },
            { role: "trainer", label: "Instructor" },
            { role: "org_admin", label: "Org Admin" },
          ]}
          tenants={ORGANIZATIONS_LIST}
          submitLabel="Create account"
          onClose={() => setInviteModalOpen(false)}
          onDone={(d) => {
            const role = d.roleLabel as UserRole;
            const organization = d.tenant ?? ORGANIZATIONS_LIST[0];
            const initials = d.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
            if (d.created) {
              const newUser: PlatformUserItem = { id: `usr-${Date.now()}`, initials, avatarBg: "bg-blue-100 text-blue-700", name: d.name, email: d.email, role, organization, status: "Active", lastActive: "Account created", coursesActivity: "0 courses", joinedDate: "Today" };
              setUsers((prev) => [newUser, ...prev.filter((u) => u.email.toLowerCase() !== d.email)]);
              const newReq: AccessRequest = { id: `req-${Date.now()}`, initials, avatarBg: "bg-blue-100 text-blue-700", name: d.name, email: d.email, status: "Approved", meta: "Just now", organization, role };
              setAccessRequests((prev) => [newReq, ...prev.slice(0, 4)]);
            }
            setInviteModalOpen(false);
            setLoginDone(d);
          }}
        />
      )}

      {loginDone && <LoginCreatedModal done={loginDone} onClose={() => setLoginDone(null)} />}

      {/* ========================================================================= */}
      {/* MODAL 2: Edit User Details */}
      {/* ========================================================================= */}
      {editUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Edit User Details</h3>
                <p className="text-xs text-slate-500">Update account profile, role, or organization assignment.</p>
              </div>
              <button
                type="button"
                onClick={() => setEditUserModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const name = formData.get("name") as string;
                const email = formData.get("email") as string;
                const organization = formData.get("organization") as string;
                const role = formData.get("role") as UserRole;
                const status = formData.get("status") as UserStatus;

                setUsers((prev) =>
                  prev.map((u) =>
                    u.id === editUserModal.id
                      ? {
                          ...u,
                          name,
                          email,
                          organization,
                          role,
                          status,
                        }
                      : u
                  )
                );

                setEditUserModal(null);
                showToast(`User ${name} updated successfully!`, "success");
              }}
              className="mt-4 space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700">Full Name</label>
                <input
                  type="text"
                  name="name"
                  defaultValue={editUserModal.name}
                  required
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-900 focus:border-[#1a5cff] focus:outline-none focus:ring-1 focus:ring-[#1a5cff]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Email Address</label>
                <input
                  type="email"
                  name="email"
                  defaultValue={editUserModal.email}
                  required
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs text-slate-900 focus:border-[#1a5cff] focus:outline-none focus:ring-1 focus:ring-[#1a5cff]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Organization</label>
                <select
                  name="organization"
                  defaultValue={editUserModal.organization}
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs text-slate-900 focus:border-[#1a5cff] focus:outline-none focus:ring-1 focus:ring-[#1a5cff]"
                >
                  {ORGANIZATIONS_LIST.map((org) => (
                    <option key={org} value={org}>
                      {org}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Role</label>
                  <select
                    name="role"
                    defaultValue={editUserModal.role}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs text-slate-900 focus:border-[#1a5cff] focus:outline-none focus:ring-1 focus:ring-[#1a5cff]"
                  >
                    <option value="Learner">Learner</option>
                    <option value="Org Admin">Org Admin</option>
                    <option value="Instructor">Instructor</option>
                    <option value="Manager">Manager</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Status</label>
                  <select
                    name="status"
                    defaultValue={editUserModal.status}
                    className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs text-slate-900 focus:border-[#1a5cff] focus:outline-none focus:ring-1 focus:ring-[#1a5cff]"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setEditUserModal(null)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 shadow-sm"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: View Full Profile */}
      {/* ========================================================================= */}
      {viewProfileUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                {fullProfileData?.avatarUrl || viewProfileUser.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={fullProfileData?.avatarUrl || viewProfileUser.avatarUrl || ""}
                    alt={viewProfileUser.name}
                    className="h-12 w-12 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <div className={cn("flex h-12 w-12 items-center justify-center rounded-full text-base font-bold", viewProfileUser.avatarBg)}>
                    {viewProfileUser.initials}
                  </div>
                )}
                <div>
                  <h3 className="text-base font-bold text-slate-900">{fullProfileData?.fullName || viewProfileUser.name}</h3>
                  <p className="text-xs text-slate-500">{viewProfileUser.email} · {viewProfileUser.role} · {fullProfileData?.tenant || viewProfileUser.organization}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewProfileUser(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {loadingProfile ? (
              <div className="flex items-center justify-center py-12 text-slate-400 text-xs">
                Loading profile details…
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="rounded-xl bg-slate-50 p-4 border border-slate-100">
                  <h4 className="text-xs font-semibold text-slate-700 mb-2">About & Bio</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {fullProfileData?.bio || "No biography provided yet."}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-slate-100 p-2.5">
                    <span className="text-slate-400 block text-[11px]">Phone</span>
                    <span className="font-semibold text-slate-800">{fullProfileData?.phone || "—"}</span>
                  </div>
                  <div className="rounded-lg border border-slate-100 p-2.5">
                    <span className="text-slate-400 block text-[11px]">Location</span>
                    <span className="font-semibold text-slate-800">{fullProfileData?.location || "—"}</span>
                  </div>
                  <div className="rounded-lg border border-slate-100 p-2.5">
                    <span className="text-slate-400 block text-[11px]">Department</span>
                    <span className="font-semibold text-slate-800">{fullProfileData?.department || "—"}</span>
                  </div>
                  <div className="rounded-lg border border-slate-100 p-2.5">
                    <span className="text-slate-400 block text-[11px]">Date of Birth</span>
                    <span className="font-semibold text-slate-800">{fullProfileData?.dateOfBirth || "—"}</span>
                  </div>
                </div>

                {fullProfileData?.skills && fullProfileData.skills.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-slate-700 mb-1.5">Skills & Expertise</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {fullProfileData.skills.map((s) => (
                        <span key={s.name} className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 border border-blue-100">
                          {s.name} {s.level ? `(${s.level})` : ""}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {fullProfileData?.education && fullProfileData.education.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-slate-700 mb-1.5">Education</h4>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {fullProfileData.education.map((e, idx) => (
                        <li key={idx} className="rounded-lg border border-slate-100 p-2 bg-white">
                          <span className="font-semibold block">{e.degree}</span>
                          <span className="text-slate-500 text-[11px]">{e.institution} {e.startYear ? `(${e.startYear}${e.endYear ? ` - ${e.endYear}` : " - Present"})` : ""}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 flex justify-end border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setViewProfileUser(null)}
                className="rounded-lg bg-slate-100 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: User Distribution Details (View Details →) */}
      {/* ========================================================================= */}
      {distributionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">User Distribution & Role Breakdown</h3>
                <p className="text-xs text-slate-500">
                  Comprehensive audit of roles, permissions, and active statuses across all 7 organizations.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDistributionModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-slate-100 bg-blue-50/50 p-3">
                  <span className="text-[11px] font-semibold text-blue-700">Learners</span>
                  <p className="text-xl font-bold text-blue-900">26,780</p>
                  <p className="text-[10px] text-blue-600">94.1% of global pool</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-emerald-50/50 p-3">
                  <span className="text-[11px] font-semibold text-emerald-700">Admins</span>
                  <p className="text-xl font-bold text-emerald-900">320</p>
                  <p className="text-[10px] text-emerald-600">1.1% of global pool</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-purple-50/50 p-3">
                  <span className="text-[11px] font-semibold text-purple-700">Managers</span>
                  <p className="text-xl font-bold text-purple-900">680</p>
                  <p className="text-[10px] text-purple-600">2.4% of global pool</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-amber-50/50 p-3">
                  <span className="text-[11px] font-semibold text-amber-700">Instructors</span>
                  <p className="text-xl font-bold text-amber-900">420</p>
                  <p className="text-[10px] text-amber-600">1.5% of global pool</p>
                </div>
              </div>

              {/* Organization breakdown table */}
              <div className="rounded-xl border border-slate-100 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#fbfcfe] border-b border-slate-100 font-semibold text-slate-500">
                    <tr>
                      <th className="py-2.5 px-3">Organization</th>
                      <th className="py-2.5 px-3">Learners</th>
                      <th className="py-2.5 px-3">Admins</th>
                      <th className="py-2.5 px-3">Managers</th>
                      <th className="py-2.5 px-3">Total Seats</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    <tr>
                      <td className="py-2 px-3 font-medium text-slate-900">Acme Corp</td>
                      <td className="py-2 px-3">7,850</td>
                      <td className="py-2 px-3">95</td>
                      <td className="py-2 px-3">180</td>
                      <td className="py-2 px-3 font-semibold text-slate-900">8,125</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-medium text-slate-900">GlobalTech</td>
                      <td className="py-2 px-3">6,120</td>
                      <td className="py-2 px-3">70</td>
                      <td className="py-2 px-3">150</td>
                      <td className="py-2 px-3 font-semibold text-slate-900">6,340</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-medium text-slate-900">InnovateSoft</td>
                      <td className="py-2 px-3">4,200</td>
                      <td className="py-2 px-3">45</td>
                      <td className="py-2 px-3">90</td>
                      <td className="py-2 px-3 font-semibold text-slate-900">4,335</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-medium text-slate-900">CareWell Health</td>
                      <td className="py-2 px-3">3,500</td>
                      <td className="py-2 px-3">40</td>
                      <td className="py-2 px-3">80</td>
                      <td className="py-2 px-3 font-semibold text-slate-900">3,620</td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-medium text-slate-900">Others (3 Orgs)</td>
                      <td className="py-2 px-3">5,110</td>
                      <td className="py-2 px-3">70</td>
                      <td className="py-2 px-3">180</td>
                      <td className="py-2 px-3 font-semibold text-slate-900">6,040</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
              <span className="text-xs text-slate-400">Total counted: 28,460 accounts</span>
              <button
                type="button"
                onClick={() => {
                  showToast("Distribution report exported.", "info");
                  setDistributionModalOpen(false);
                }}
                className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                Close & Export Breakdown
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: Recent Invitations & Access Requests (View All →) */}
      {/* ========================================================================= */}
      {requestsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Access Requests & Invitations</h3>
                <p className="text-xs text-slate-500">
                  Review incoming invitation approvals and manual tenant signup requests.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRequestsModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 max-h-[420px] overflow-y-auto space-y-3">
              {accessRequests.map((req) => (
                <div
                  key={req.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 p-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        "flex h-9 w-9 flex-none items-center justify-center rounded-full text-xs font-bold",
                        req.avatarBg
                      )}
                    >
                      {req.initials}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">{req.name}</p>
                      <p className="text-[11px] text-slate-400">{req.email}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        {req.organization || "Acme Corp"} · Role: {req.role || "Learner"} · {req.meta}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {req.status === "Pending" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleRevokeRequest(req.id, req.name)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                        >
                          Revoke
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApproveRequest(req.id, req.name, req.email, req.organization, req.role)}
                          className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-700 shadow-xs"
                        >
                          Approve
                        </button>
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                        <Check className="h-3 w-3" />
                        Approved
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => {
                  setRequestsModalOpen(false);
                  setInviteModalOpen(true);
                }}
                className="text-xs font-medium text-[#1a5cff] hover:underline"
              >
                + Add Another User
              </button>
              <button
                type="button"
                onClick={() => setRequestsModalOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: Growth Report (View Full Report →) */}
      {/* ========================================================================= */}
      {reportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">New Users Growth & Acquisition Report</h3>
                <p className="text-xs text-slate-500">
                  Monthly trend overview, acquisition velocity, and registration methods.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <span className="text-slate-500 font-medium">Monthly Signups</span>
                  <p className="text-xl font-bold text-slate-900">3,420</p>
                  <span className="text-[11px] font-semibold text-emerald-600">↑ +18% vs last month</span>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <span className="text-slate-500 font-medium">Invited by Admins</span>
                  <p className="text-xl font-bold text-slate-900">1,120</p>
                  <span className="text-[11px] text-slate-400">32.7% of monthly total</span>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <span className="text-slate-500 font-medium">Self Registrations</span>
                  <p className="text-xl font-bold text-slate-900">2,300</p>
                  <span className="text-[11px] text-slate-400">67.3% of monthly total</span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-100 p-4 bg-[#fbfcfe]">
                <h4 className="font-bold text-slate-800">Peak Registration Days</h4>
                <ul className="mt-2 space-y-1.5 text-slate-600">
                  <li className="flex justify-between">
                    <span>Oct 26, 2024</span>
                    <span className="font-semibold text-slate-900">1,200 new accounts (Highest single day)</span>
                  </li>
                  <li className="flex justify-between">
                    <span>Oct 23, 2024</span>
                    <span className="font-semibold text-slate-900">1,150 new accounts</span>
                  </li>
                  <li className="flex justify-between">
                    <span>Oct 19, 2024</span>
                    <span className="font-semibold text-slate-900">1,100 new accounts</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
              <span className="text-xs text-slate-400">Reporting Period: Oct 1 - Oct 31, 2024</span>
              <button
                type="button"
                onClick={() => {
                  showToast("Growth report downloaded.", "success");
                  setReportModalOpen(false);
                }}
                className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                Download Growth PDF/CSV
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 6: Active User Sessions (View All → Recently Active) */}
      {/* ========================================================================= */}
      {activeSessionsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Active User Sessions & Activity Log</h3>
                <p className="text-xs text-slate-500">Live learner activity and recent enterprise portal sessions.</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSessionsModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 max-h-[420px] overflow-y-auto space-y-3">
              {recentActiveList.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 p-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        "flex h-8 w-8 flex-none items-center justify-center rounded-full text-xs font-bold",
                        item.avatarBg
                      )}
                    >
                      {item.initials}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">{item.name}</p>
                      <p className="text-[11px] text-slate-500">{item.organization}</p>
                      <p className="text-[10px] text-blue-600 mt-0.5">{item.action || "Active session on Web portal"}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>{item.meta}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 flex items-center justify-end border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setActiveSessionsModalOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
