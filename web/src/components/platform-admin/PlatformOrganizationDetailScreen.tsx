"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { onLiveSync } from "@/lib/liveSync";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  Armchair,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BarChart3,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  ClipboardList,
  Download,
  Edit2,
  FileText,
  Globe,
  Info,
  Lock,
  Mail,
  MoreVertical,
  Palette,
  Phone,
  Power,
  Settings,
  ShieldCheck,
  UserPlus2,
  Users,
  Users2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { cn } from "@/lib/utils";
import { HeroBackdrop } from "@/components/layout/HeroBackdrop";
import { usePlatformCollection } from "@/lib/usePlatformCollection";
import { getOrganizationDetail, type OrganizationDetail, type TeamMember, type SupportTicket } from "@/lib/data/organizationDetail";

interface PlatformOrganizationDetailScreenProps {
  orgId: string;
}

const analyticsPeriodData: Record<string, {
  growthTotal: number;
  growthTrend: string;
  growthValues: number[];
  activityTotal: number;
  activityTrend: string;
  activityValues: number[];
  labels: string[];
}> = {
  "Last 6 months": {
    growthTotal: 860,
    growthTrend: "+18% from last month",
    growthValues: [520, 610, 690, 750, 810, 860],
    activityTotal: 1842,
    activityTrend: "+25% from last month",
    activityValues: [820, 1100, 1300, 1500, 1600, 1842],
    labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
  },
  "Last 3 months": {
    growthTotal: 860,
    growthTrend: "+11% this quarter",
    growthValues: [750, 810, 860],
    activityTotal: 1842,
    activityTrend: "+16% this quarter",
    activityValues: [1500, 1600, 1842],
    labels: ["Apr", "May", "Jun"],
  },
  "Last 30 days": {
    growthTotal: 860,
    growthTrend: "+4% this month",
    growthValues: [825, 840, 852, 860],
    activityTotal: 1842,
    activityTrend: "+7% this month",
    activityValues: [1680, 1720, 1780, 1842],
    labels: ["W1", "W2", "W3", "W4"],
  },
  "Last year": {
    growthTotal: 860,
    growthTrend: "+68% year-over-year",
    growthValues: [310, 390, 450, 520, 610, 690, 750, 810, 860],
    activityTotal: 1842,
    activityTrend: "+94% year-over-year",
    activityValues: [450, 620, 780, 820, 1100, 1300, 1500, 1600, 1842],
    labels: ["Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun"],
  },
};

export function PlatformOrganizationDetailScreen({ orgId }: PlatformOrganizationDetailScreenProps) {
  const initialData = useMemo(() => getOrganizationDetail(orgId), [orgId]);

  // Main Organization State
  const [org, setOrg] = useState<OrganizationDetail>(initialData);
  const [analyticsPeriod, setAnalyticsPeriod] = useState<string>("Last 6 months");
  const [periodDropdownOpen, setPeriodDropdownOpen] = useState(false);

  // Row menus & modals
  const [openUserMenuId, setOpenUserMenuId] = useState<string | null>(null);
  const [openTicketMenuId, setOpenTicketMenuId] = useState<string | null>(null);

  // Modals
  const [editOrgModalOpen, setEditOrgModalOpen] = useState(false);
  const [editAdminModalOpen, setEditAdminModalOpen] = useState(false);
  const [brandingModalOpen, setBrandingModalOpen] = useState(false);
  const [allocateSeatsModalOpen, setAllocateSeatsModalOpen] = useState(false);
  const [suspendModalOpen, setSuspendModalOpen] = useState(false);
  const [billingModalOpen, setBillingModalOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);

  // Edit form states
  const [editName, setEditName] = useState(initialData.name);
  const [editIndustry, setEditIndustry] = useState("Technology");
  const [editCompanySize, setEditCompanySize] = useState("1,000 - 5,000 employees");
  const [editCountry, setEditCountry] = useState("United States");
  const [editDomain, setEditDomain] = useState(initialData.code.toLowerCase());
  const [editContactEmail, setEditContactEmail] = useState(initialData.admin.email);
  const [editPhone, setEditPhone] = useState("+1 (201) 555-0123");
  const [editTagline, setEditTagline] = useState(initialData.tagline);

  // Admin edit form states
  const [adminName, setAdminName] = useState(initialData.admin.name);
  const [adminTitle, setAdminTitle] = useState(initialData.admin.title);
  const [adminEmail, setAdminEmail] = useState(initialData.admin.email);
  const [adminPhone, setAdminPhone] = useState(initialData.admin.phone);
  const [adminDepartment, setAdminDepartment] = useState(initialData.admin.department);

  // Branding states
  const [brandColor, setBrandColor] = useState("#1a5cff");
  const [brandSubdomain, setBrandSubdomain] = useState(initialData.code.toLowerCase());

  // Seats allocation state
  const [allocSeats, setAllocSeats] = useState<number>(initialData.seatsTotal);
  // a reload also refills the edit forms, so it waits while one is open
  const editingRef = useRef(false);
  editingRef.current = editOrgModalOpen || editAdminModalOpen || brandingModalOpen || allocateSeatsModalOpen || suspendModalOpen || billingModalOpen;

  // Team members & tickets interactive state
  // members live on the local server (one collection for all organizations)
  const [allMembers, setAllMembers] = usePlatformCollection<TeamMember & { orgId: string }>("organizations.members");
  const members = useMemo<TeamMember[]>(() => {
    const mine = allMembers.filter((m) => m.orgId === orgId);
    if (mine.length) return mine;
    // organizations without stored members show their primary admin
    return [
      { id: `${orgId}-admin`, name: adminName, email: adminEmail, role: "Org Admin", department: adminDepartment || "Administration", status: "Active", lastActive: "Today" },
    ];
  }, [allMembers, orgId, adminName, adminEmail, adminDepartment]);
  const setMembers = (update: (prev: TeamMember[]) => TeamMember[]) =>
    setAllMembers((prev) => [
      ...prev.filter((m) => m.orgId !== orgId),
      ...update(members).map((m) => ({ ...m, orgId })),
    ]);
  const [tickets, setTickets] = useState<SupportTicket[]>(initialData.supportTickets);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<"success" | "info" | "warning">("success");

  function notify(msg: string, type: "success" | "info" | "warning" = "success") {
    setToastMessage(msg);
    setToastType(type);
  }

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3400);
    return () => clearTimeout(t);
  }, [toastMessage]);

  // Close menus on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-row-menu]")) {
        setOpenUserMenuId(null);
        setOpenTicketMenuId(null);
      }
      if (!target.closest("[data-period-dropdown]")) {
        setPeriodDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  // Fetch live organization details from local server database
  useEffect(() => {
    let mounted = true;
    async function loadServerOrg() {
      try {
        const res = await fetch("/api/platform/organizations");
        if (!res.ok) return;
        const data = await res.json();
        if (data.ok && mounted && Array.isArray(data.organizations)) {
          const match = data.organizations.find((o: any) => o.id === orgId || o.code === orgId);
          if (match) {
            setOrg((prev) => ({
              ...prev,
              id: match.id,
              name: match.name,
              code: match.code,
              status: match.status === "Suspended" ? "Suspended" : "Active",
              planType: match.plan || prev.planType,
              seatsTotal: match.seatsTotal || prev.seatsTotal,
              seatsUsed: match.seatsUsed || prev.seatsUsed,
              seatPercent: match.seatPercent || prev.seatPercent,
              activeLearners: match.activeLearners || prev.activeLearners,
              renewalDate: match.renewalDate || prev.renewalDate,
              tagline: match.tagline || prev.tagline,
              admin: {
                ...prev.admin,
                name: match.admin || prev.admin.name,
                email: match.adminEmail || prev.admin.email,
                phone: match.adminPhone || prev.admin.phone,
                title: match.adminTitle || prev.admin.title,
                department: match.adminDepartment || prev.admin.department,
              },
              profileFields: [
                { label: "Organization Name", value: match.name },
                { label: "Industry", value: match.industry || "Technology" },
                { label: "Company Size", value: match.companySize || "1,000 - 5,000 employees" },
                { label: "Country / Region", value: match.country || "United States" },
                { label: "Custom Domain", value: match.domain || `${match.code.toLowerCase()}.proshikhon.com` },
                { label: "Contact Email", value: match.adminEmail || "learning@acme.com", href: `mailto:${match.adminEmail}` },
                { label: "Phone Number", value: match.phone || "+1 (201) 555-0123" },
                { label: "Organization ID", value: match.id === "1" ? "org_01H8F7K9Z3" : `org_${match.id}H8F7K9Z3` },
                { label: "Created Date", value: "Jan 15, 2024" },
                { label: "Plan Status", value: match.status, dotTone: match.status === "Active" ? "success" : "danger" },
              ],
            }));
            setEditName(match.name);
            setEditIndustry(match.industry || "Technology");
            if (match.companySize) setEditCompanySize(match.companySize);
            if (match.country) setEditCountry(match.country);
            if (match.phone) setEditPhone(match.phone);
            if (match.adminEmail) setEditContactEmail(match.adminEmail);
            if (match.tagline) setEditTagline(match.tagline);
            if (match.domain) {
              const sub = match.domain.replace(".proshikhon.com", "");
              setEditDomain(sub);
              setBrandSubdomain(sub);
            }
            if (match.brandColor) {
              setBrandColor(match.brandColor);
            }
            if (match.admin) setAdminName(match.admin);
            if (match.adminEmail) setAdminEmail(match.adminEmail);
            if (match.adminPhone) setAdminPhone(match.adminPhone);
            if (match.adminTitle) setAdminTitle(match.adminTitle);
            if (match.adminDepartment) setAdminDepartment(match.adminDepartment);
            setAllocSeats(match.seatsTotal || 1000);
          }
        }
      } catch (err) {
        console.error("Failed to fetch organization from server:", err);
      }
    }
    loadServerOrg();
    // the organization updates its own details too: keep the open screen current
    const stopLive = onLiveSync(() => {
      if (!editingRef.current) loadServerOrg();
    });
    return () => {
      mounted = false;
      stopLive();
    };
  }, [orgId]);

  // Chart data computed based on selected time period
  const activeAnalytics = analyticsPeriodData[analyticsPeriod] ?? analyticsPeriodData["Last 6 months"];

  // Action: Save Organization Profile edits
  async function handleSaveOrgProfile() {
    if (!editName.trim()) {
      notify("Please enter an organization name.", "warning");
      return;
    }

    const updatedProfileFields = org.profileFields.map((f) => {
      if (f.label === "Organization Name") return { ...f, value: editName.trim() };
      if (f.label === "Industry") return { ...f, value: editIndustry };
      if (f.label === "Company Size") return { ...f, value: editCompanySize };
      if (f.label === "Country / Region") return { ...f, value: editCountry };
      if (f.label === "Custom Domain") return { ...f, value: `${editDomain}.proshikhon.com` };
      if (f.label === "Contact Email") return { ...f, value: editContactEmail, href: `mailto:${editContactEmail}` };
      if (f.label === "Phone Number") return { ...f, value: editPhone };
      return f;
    });

    setOrg((prev) => ({
      ...prev,
      name: editName.trim(),
      tagline: editTagline.trim() || prev.tagline,
      profileFields: updatedProfileFields,
    }));

    setEditOrgModalOpen(false);
    notify("Organization profile updated successfully!", "success");

    // Persist to local server database
    try {
      await fetch("/api/platform/organizations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: org.id,
          patch: {
            name: editName.trim(),
            industry: editIndustry,
            domain: `${editDomain}.proshikhon.com`,
            adminEmail: editContactEmail,
            phone: editPhone,
            companySize: editCompanySize,
            country: editCountry,
            tagline: editTagline.trim(),
          },
        }),
      });
      window.dispatchEvent(new CustomEvent("proshikhon-organizations-changed"));
    } catch (err) {
      console.error("Failed to update org on server:", err);
    }
  }

  // Action: Save Primary Admin edits
  async function handleSaveAdmin() {
    if (!adminName.trim() || !adminEmail.trim()) {
      notify("Name and email are required.", "warning");
      return;
    }

    setOrg((prev) => ({
      ...prev,
      admin: {
        ...prev.admin,
        name: adminName.trim(),
        title: adminTitle.trim(),
        email: adminEmail.trim(),
        phone: adminPhone.trim(),
        workEmail: adminEmail.trim(),
        department: adminDepartment.trim(),
      },
    }));

    setEditAdminModalOpen(false);
    notify("Primary admin contact details saved!", "success");

    // Persist to local server database
    try {
      await fetch("/api/platform/organizations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: org.id,
          patch: {
            admin: adminName.trim(),
            adminEmail: adminEmail.trim(),
            adminPhone: adminPhone.trim(),
            adminTitle: adminTitle.trim(),
            adminDepartment: adminDepartment.trim(),
          },
        }),
      });
      window.dispatchEvent(new CustomEvent("proshikhon-organizations-changed"));
    } catch (err) {
      console.error("Failed to update admin on server:", err);
    }
  }

  // Action: Save Branding
  async function handleSaveBranding() {
    setOrg((prev) => ({
      ...prev,
      profileFields: prev.profileFields.map((f) =>
        f.label === "Custom Domain"
          ? { ...f, value: `${brandSubdomain}.proshikhon.com` }
          : f,
      ),
    }));
    setEditDomain(brandSubdomain);
    setBrandingModalOpen(false);
    notify(`Branding theme and custom subdomain "${brandSubdomain}.proshikhon.com" updated!`, "success");

    // Persist to local server database
    try {
      await fetch("/api/platform/organizations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: org.id,
          patch: {
            domain: `${brandSubdomain}.proshikhon.com`,
            brandColor,
          },
        }),
      });
      window.dispatchEvent(new CustomEvent("proshikhon-organizations-changed"));
    } catch (err) {
      console.error("Failed to update branding on server:", err);
    }
  }

  // Action: Allocate Seats
  async function handleSaveSeatAllocation() {
    const clampedTotal = Math.max(100, allocSeats);
    const clampedUsed = Math.min(clampedTotal, org.seatsUsed);
    const percent = Math.round((clampedUsed / clampedTotal) * 100);
    const available = Math.max(0, clampedTotal - clampedUsed);

    setOrg((prev) => ({
      ...prev,
      seatsTotal: clampedTotal,
      seatsUsed: clampedUsed,
      seatPercent: percent,
      seatBreakdown: [
        { label: "Active Learners", value: clampedUsed, percent, color: "#2563eb" },
        { label: "Available Seats", value: available, percent: 100 - percent, color: "#cbd5e1" },
        { label: "Pending Invitations", value: prev.pendingInvitations, color: "#f59e0b" },
      ],
    }));

    setAllocateSeatsModalOpen(false);
    notify(`Seat capacity successfully updated to ${clampedTotal.toLocaleString()} seats!`, "success");

    // Persist to local server database
    try {
      await fetch("/api/platform/organizations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: org.id,
          patch: {
            seatsTotal: clampedTotal,
            seatsUsed: clampedUsed,
            seatPercent: percent,
          },
        }),
      });
      window.dispatchEvent(new CustomEvent("proshikhon-organizations-changed"));
    } catch (err) {
      console.error("Failed to update seats on server:", err);
    }
  }

  // Action: Toggle Suspend / Activate Organization
  async function handleToggleSuspend() {
    const nextStatus = org.status === "Active" ? "Suspended" : "Active";
    setOrg((prev) => ({
      ...prev,
      status: nextStatus,
      profileFields: prev.profileFields.map((f) =>
        f.label === "Plan Status"
          ? { ...f, value: nextStatus, dotTone: nextStatus === "Active" ? "success" : "danger" }
          : f,
      ),
    }));

    setSuspendModalOpen(false);
    notify(
      nextStatus === "Suspended"
        ? `Organization "${org.name}" has been suspended.`
        : `Organization "${org.name}" is now active!`,
      nextStatus === "Suspended" ? "warning" : "success",
    );

    // Persist to local server database
    try {
      await fetch("/api/platform/organizations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: org.id,
          patch: { status: nextStatus },
        }),
      });
      window.dispatchEvent(new CustomEvent("proshikhon-organizations-changed"));
    } catch (err) {
      console.error("Failed to update status on server:", err);
    }
  }

  // User Row Actions
  function handleDeactivateMember(id: string) {
    setMembers((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, status: m.status === "Active" ? ("Suspended" as any) : "Active" } : m,
      ),
    );
    setOpenUserMenuId(null);
    notify("Member status updated.", "info");
  }

  function handleResetPassword(email: string) {
    setOpenUserMenuId(null);
    notify(`Password reset link sent to ${email}.`, "info");
  }

  // Ticket Row Actions
  function handleResolveTicket(id: string) {
    setTickets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: "Resolved" } : t)),
    );
    setOpenTicketMenuId(null);
    notify(`Ticket ${id} marked as Resolved.`, "success");
  }

  return (
    <AppShell
      screenLabel="Screen 4"
      searchPlaceholder="Search organizations, users, courses, or anything..."
      navVariant="platform"
      sidebarFooter={["Building a smarter workforce together.", "Learn · Grow · Perform"]}
      headerTitle="Platform Admin"
      headerBadge="Platform Admin — Screen 4"
      user={{ name: "Platform Admin", org: "Proshikhon" }}
    >
      <div className="flex flex-col gap-5">
        {/* HERO BANNER — Matching Screen 4 Reference Image */}
        <section className="relative overflow-hidden rounded-2xl border border-[#dce9fd] bg-[linear-gradient(90deg,#e8f2ff_0%,#ecf4ff_45%,#e3effe_100%)] px-6 py-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)] sm:px-8 sm:py-6">
          <HeroBackdrop />

          <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              {/* Breadcrumb Navigation */}
              <nav className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Link href="/platform-admin" className="hover:text-[#1a5cff] transition-colors">
                  Platform Admin
                </Link>
                <span>/</span>
                <Link href="/platform-admin/organizations" className="hover:text-[#1a5cff] transition-colors">
                  Organizations
                </Link>
                <span>/</span>
                <span className="text-[#0a1636] font-bold">{org.name}</span>
              </nav>

              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold tracking-[-0.02em] text-[#0a1636] sm:text-[28px]">
                  Organization Details
                </h1>
                <span className="inline-flex items-center rounded-full bg-[#dbeafe] px-2.5 py-0.5 text-[11.5px] font-bold text-[#1d4ed8]">
                  Platform Admin — Screen 4
                </span>
              </div>
              <p className="mt-1.5 text-sm text-[#33476b] sm:text-[15px]">
                View and manage organization details, subscription, usage, and activity.
              </p>
            </div>

            {/* Right Tagline */}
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

        {/* ORGANIZATION HEADER BAR */}
        <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            {/* Left: Avatar, Name, Status, Tagline */}
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 flex-none items-center justify-center rounded-full bg-[#e0edff] text-xl font-extrabold text-[#1a5cff] shadow-inner">
                {org.code || org.name.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-xl font-bold tracking-tight text-[#0f1b3d] sm:text-2xl">
                    {org.name}
                  </h2>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                      org.status === "Active"
                        ? "bg-[#dcfce7] text-[#15803d]"
                        : "bg-[#fee2e2] text-[#dc2626]",
                    )}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        org.status === "Active" ? "bg-emerald-500" : "bg-rose-500",
                      )}
                    />
                    {org.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">{org.tagline}</p>
              </div>
            </div>

            {/* Right: 4 Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Button 1: Edit Organization */}
              <button
                type="button"
                onClick={() => setEditOrgModalOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 hover:border-slate-300"
              >
                <Edit2 className="h-3.5 w-3.5 text-slate-500" />
                Edit Organization
              </button>

              {/* Button 2: Manage Branding */}
              <button
                type="button"
                onClick={() => setBrandingModalOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 hover:border-slate-300"
              >
                <Palette className="h-3.5 w-3.5 text-slate-500" />
                Manage Branding
              </button>

              {/* Button 3: Allocate Seats */}
              <button
                type="button"
                onClick={() => setAllocateSeatsModalOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#bfd6fd] bg-[#f0f6ff]/70 px-3.5 text-xs font-semibold text-[#1a5cff] shadow-2xs transition-colors hover:bg-[#e4efff]"
              >
                <Users2 className="h-3.5 w-3.5 text-[#1a5cff]" />
                Allocate Seats
              </button>

              {/* Button 4: Suspend / Deactivate */}
              <button
                type="button"
                onClick={() => setSuspendModalOpen(true)}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold shadow-2xs transition-colors",
                  org.status === "Active"
                    ? "border-rose-200 bg-rose-50/60 text-rose-600 hover:bg-rose-100"
                    : "border-emerald-200 bg-emerald-50/60 text-emerald-600 hover:bg-emerald-100",
                )}
              >
                <Power className="h-3.5 w-3.5" />
                {org.status === "Active" ? "Suspend / Deactivate" : "Activate Organization"}
              </button>
            </div>
          </div>
        </section>

        {/* TOP ROW: 6 KPI METRIC CARDS */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {/* KPI 1: Plan Type */}
          <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-white p-3 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-[#edf5ff] text-[#1a5cff]">
              <ClipboardList className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <span className="block text-[11.5px] font-medium leading-tight text-slate-500">Plan Type</span>
              <p className="mt-0.5 whitespace-nowrap text-[17px] font-extrabold leading-tight text-[#0f1b3d]">
                {org.planType}
              </p>
              <p className="mt-1 text-[11.5px] font-medium text-slate-400">{org.planNote}</p>
            </div>
          </div>

          {/* KPI 2: Active Learners */}
          <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-white p-3 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-[#edf5ff] text-[#1a5cff]">
              <Users className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <span className="block text-[11.5px] font-medium leading-tight text-slate-500">Active Learners</span>
              <p className="mt-0.5 whitespace-nowrap text-[17px] font-extrabold leading-tight text-[#0f1b3d]">
                {org.activeLearners.toLocaleString()}
              </p>
              <p className="mt-1 flex items-center gap-1 text-[11.5px] font-semibold text-emerald-600">
                <ArrowUp className="h-3 w-3 stroke-[2.5]" />
                {org.activeLearnersTrend}
              </p>
            </div>
          </div>

          {/* KPI 3: Seats (Used / Allocated) */}
          <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-white p-3 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-[#edf5ff] text-[#1a5cff]">
              <Armchair className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <span className="block text-[11.5px] font-medium leading-tight text-slate-500">Seats (Used / Allocated)</span>
              <p className="mt-0.5 whitespace-nowrap text-[17px] font-extrabold leading-tight text-[#0f1b3d]">
                {org.seatsUsed.toLocaleString()} / {org.seatsTotal.toLocaleString()}
              </p>
              <p className="mt-1 text-xs font-semibold text-[#1a5cff]">
                {org.seatPercent}% utilization
              </p>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#e2e8f0]">
                <div
                  className="h-full rounded-full bg-[#1a5cff] transition-all"
                  style={{ width: `${Math.min(100, org.seatPercent)}%` }}
                />
              </div>
            </div>
          </div>

          {/* KPI 4: Renewal Date */}
          <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-white p-3 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-[#edf5ff] text-[#1a5cff]">
              <Calendar className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <span className="block text-[11.5px] font-medium leading-tight text-slate-500">Renewal Date</span>
              <p className="mt-0.5 whitespace-nowrap text-[17px] font-extrabold leading-tight text-[#0f1b3d]">
                {org.renewalDate}
              </p>
              <p className="mt-1 flex items-center gap-1 text-[11.5px] font-semibold text-amber-600">
                <ArrowDown className="h-3 w-3 stroke-[2.5]" />
                {org.renewalNote}
              </p>
            </div>
          </div>

          {/* KPI 5: Organization Status */}
          <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-white p-3 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-[#edf5ff]">
              {org.status === "Active" ? (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#16a34a] text-white">
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                </span>
              ) : (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-600 text-white">
                  <Power className="h-3.5 w-3.5 stroke-[2.5]" />
                </span>
              )}
            </span>
            <div className="min-w-0 flex-1">
              <span className="block text-[11.5px] font-medium leading-tight text-slate-500">Organization Status</span>
              <p className="mt-0.5 whitespace-nowrap text-[17px] font-extrabold leading-tight text-[#0f1b3d]">
                {org.status}
              </p>
              <p
                className={cn(
                  "mt-1 flex items-center gap-1.5 text-[11.5px] font-medium",
                  org.status === "Active" ? "text-emerald-600" : "text-rose-600",
                )}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    org.status === "Active" ? "bg-emerald-500" : "bg-rose-500",
                  )}
                />
                {org.status === "Active" ? "All systems operational" : "Organization suspended"}
              </p>
            </div>
          </div>

          {/* KPI 6: Monthly Revenue */}
          <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-white p-3 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-[#edf5ff] text-[#1a5cff]">
              <BarChart3 className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <span className="block text-[11.5px] font-medium leading-tight text-slate-500">Monthly Revenue</span>
              <p className="mt-0.5 whitespace-nowrap text-[17px] font-extrabold leading-tight text-[#0f1b3d]">
                {org.monthlyRevenue}
              </p>
              <p className="mt-1 text-[11.5px] font-medium text-slate-400">{org.revenueNote}</p>
            </div>
          </div>
        </div>

        {/* MIDDLE SECTION - ROW 1: 4 DETAILED CARDS */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          {/* Card 1: Organization Profile */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#0f1b3d]">Organization Profile</h3>
              <button
                type="button"
                onClick={() => setEditOrgModalOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1a5cff] hover:underline"
              >
                <Edit2 className="h-3 w-3" />
                Edit
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Organization Name</span>
                <span className="font-semibold text-[#0f1b3d] text-right">{org.name}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Industry</span>
                <span className="font-medium text-slate-700 text-right">{editIndustry}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Company Size</span>
                <span className="font-medium text-slate-700 text-right">{editCompanySize}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Country / Region</span>
                <span className="flex items-center gap-1.5 font-medium text-slate-700 text-right">
                  <span role="img" aria-label="United States flag">🇺🇸</span>
                  {editCountry}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Custom Domain</span>
                <span className="inline-flex items-center gap-1 text-xs">
                  <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-semibold text-slate-800">
                    {editDomain}
                  </span>
                  <span className="rounded bg-[#f0f6ff] px-1.5 py-0.5 font-medium text-slate-500 text-[11px]">
                    .proshikhon.com
                  </span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Contact Email</span>
                <a
                  href={`mailto:${editContactEmail}`}
                  className="font-medium text-[#1a5cff] hover:underline text-right"
                >
                  {editContactEmail}
                </a>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Phone Number</span>
                <span className="font-medium text-slate-700 text-right">{editPhone}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Organization ID</span>
                <span className="font-mono text-[11px] text-slate-600 text-right">
                  {org.id === "1" ? "org_01H8F7K9Z3" : `org_${org.id}H8F7K9Z3`}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Created Date</span>
                <span className="font-medium text-slate-700 text-right">Jan 15, 2024</span>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                <span className="text-slate-500">Plan Status</span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 font-semibold",
                    org.status === "Active" ? "text-emerald-600" : "text-rose-600",
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      org.status === "Active" ? "bg-emerald-500" : "bg-rose-500",
                    )}
                  />
                  {org.status}
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Primary Admin / Contact */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#0f1b3d]">Primary Admin / Contact</h3>
              <button
                type="button"
                onClick={() => setEditAdminModalOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1a5cff] hover:underline"
              >
                <Edit2 className="h-3 w-3" />
                Edit
              </button>
            </div>

            {/* Profile Block with circular avatar */}
            <div className="flex items-center gap-3 pb-3">
              <div className="relative h-12 w-12 flex-none overflow-hidden rounded-full border border-slate-200 bg-[#e0edff] shadow-inner">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=256&auto=format&fit=crop"
                  alt={adminName}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    // Fallback to initials if image fails
                    (e.target as HTMLElement).style.display = "none";
                  }}
                />
                <span className="absolute inset-0 flex items-center justify-center font-bold text-[#1a5cff] text-sm pointer-events-none">
                  SK
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-bold text-[#0f1b3d] truncate">{adminName}</h4>
                <p className="text-xs text-slate-500 truncate">{adminTitle}</p>
                <div className="mt-1 flex flex-col gap-0.5 text-[11px] text-slate-500">
                  <a href={`mailto:${adminEmail}`} className="flex items-center gap-1 hover:text-[#1a5cff]">
                    <Mail className="h-3 w-3 text-slate-400" />
                    <span className="truncate">{adminEmail}</span>
                  </a>
                  <p className="flex items-center gap-1">
                    <Phone className="h-3 w-3 text-slate-400" />
                    <span>{adminPhone}</span>
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3 text-xs pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Work Email</span>
                <span className="font-medium text-[#1a5cff] truncate text-right">{adminEmail}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Department</span>
                <span className="font-medium text-slate-700 text-right">{adminDepartment}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Role</span>
                <span className="font-semibold text-slate-800 text-right">Organization Admin</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Last Active</span>
                <span className="flex items-center gap-1.5 font-medium text-emerald-600 text-right">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  2 hours ago
                </span>
              </div>
            </div>
          </div>

          {/* Card 3: Seat Utilization */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#0f1b3d]">Seat Utilization</h3>
              <Link href="/platform-admin/seats" className="text-xs font-semibold text-[#1a5cff] hover:underline">
                View all
              </Link>
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xl font-extrabold text-[#0f1b3d]">
                {org.seatsUsed.toLocaleString()} / {org.seatsTotal.toLocaleString()}
              </p>
              <span className="text-xs font-semibold text-slate-500">{org.seatPercent}% utilized</span>
            </div>

            {/* Thick Progress Bar */}
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#1a5cff] transition-all"
                style={{ width: `${Math.min(100, org.seatPercent)}%` }}
              />
            </div>

            {/* Legend Breakdown */}
            <div className="mt-4 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="h-2 w-2 rounded-full bg-[#2563eb]" />
                  Active Learners
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#0f1b3d]">{org.seatsUsed}</span>
                  <span className="text-slate-400">86%</span>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="h-2 w-2 rounded-full bg-[#cbd5e1]" />
                  Available Seats
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#0f1b3d]">
                    {Math.max(0, org.seatsTotal - org.seatsUsed)}
                  </span>
                  <span className="text-slate-400">14%</span>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="h-2 w-2 rounded-full bg-[#f59e0b]" />
                  Pending Invitations
                </span>
                <span className="font-semibold text-[#0f1b3d]">24</span>
              </div>
            </div>

            {/* Bottom link: Manage Seats → */}
            <div className="mt-5 border-t border-slate-100 pt-3 text-center">
              <button
                type="button"
                onClick={() => setAllocateSeatsModalOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1a5cff] hover:underline"
              >
                <span>Manage Seats</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Card 4: Subscription & Billing */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#0f1b3d]">Subscription &amp; Billing</h3>
              <Link href="/platform-admin/billing" className="text-xs font-semibold text-[#1a5cff] hover:underline">
                View all
              </Link>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Plan Type</span>
                <span className="font-bold text-[#1a5cff]">{org.planType}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Billing Cycle</span>
                <span className="font-medium text-slate-700">Monthly</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Next Invoice Date</span>
                <span className="font-medium text-slate-700">{org.renewalDate}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Estimated Monthly Cost</span>
                <span className="font-bold text-[#0f1b3d]">{org.monthlyRevenue}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Renewal Status</span>
                <span className="flex items-center gap-1.5 font-semibold text-emerald-600">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Auto-renew
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Payment Status</span>
                <span className="flex items-center gap-1.5 font-semibold text-emerald-600">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Current
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                <span className="text-slate-500">Payment Method</span>
                <span className="flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-800">
                  <span className="rounded bg-[#1a1f71] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                    VISA
                  </span>
                  **** 4242
                </span>
              </div>
            </div>

            {/* Bottom link: View Billing Details → */}
            <div className="mt-5 border-t border-slate-100 pt-3 text-center">
              <button
                type="button"
                onClick={() => setBillingModalOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1a5cff] hover:underline"
              >
                <span>View Billing Details</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Card 5: Usage Analytics (Spans columns 1 and 2 directly under Profile and Admin) */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)] md:col-span-2 xl:col-span-2">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#0f1b3d]">Usage Analytics</h3>

              {/* Time Period Selector Dropdown */}
              <div className="relative" data-period-dropdown>
                <button
                  type="button"
                  onClick={() => setPeriodDropdownOpen((prev) => !prev)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50"
                >
                  <span>{analyticsPeriod}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>

                {periodDropdownOpen && (
                  <div className="absolute right-0 top-full z-20 mt-1 w-36 rounded-xl border border-slate-100 bg-white py-1 shadow-popover text-xs">
                    {["Last 30 days", "Last 3 months", "Last 6 months", "Last year"].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          setAnalyticsPeriod(p);
                          setPeriodDropdownOpen(false);
                          notify(`Switched analytics to ${p}.`);
                        }}
                        className={cn(
                          "block w-full px-3 py-1.5 text-left font-medium transition-colors hover:bg-slate-50",
                          analyticsPeriod === p ? "text-[#1a5cff] font-bold" : "text-slate-700",
                        )}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Two Sub-charts side-by-side */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {/* Chart 1: Learner Growth */}
              <div className="rounded-xl border border-slate-100 bg-[#fafcff] p-4">
                <div className="flex items-center gap-2.5 mb-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#eef4ff] text-[#1a5cff]">
                    <Users className="h-4 w-4" />
                  </span>
                  <div>
                    <span className="text-[11px] font-medium text-slate-500">Learner Growth</span>
                    <div className="flex items-baseline gap-2">
                      <p className="text-xl font-extrabold text-[#0f1b3d]">
                        {activeAnalytics.growthTotal.toLocaleString()}
                      </p>
                      <span className="text-xs font-semibold text-emerald-600 flex items-center gap-0.5">
                        <ArrowUp className="h-3 w-3 stroke-[2.5]" />
                        {activeAnalytics.growthTrend}
                      </span>
                    </div>
                  </div>
                </div>

                {/* SVG/CSS Bar Chart with Y-axis */}
                <div className="flex items-end gap-2 pt-4">
                  {/* Y-axis labels */}
                  <div className="flex flex-col justify-between text-[10px] text-slate-400 h-36 pb-6 text-right w-6 flex-none font-mono">
                    <span>1K</span>
                    <span>750</span>
                    <span>500</span>
                    <span>250</span>
                    <span>0</span>
                  </div>

                  {/* Bars container */}
                  <div className="flex-1 flex items-end justify-between gap-2 h-36 pb-6 border-b border-slate-200">
                    {activeAnalytics.labels.map((lbl, idx) => {
                      const val = activeAnalytics.growthValues[idx] || 0;
                      const maxVal = 1000;
                      const heightPercent = Math.min(100, Math.max(15, (val / maxVal) * 100));
                      return (
                        <div key={lbl} className="flex-1 flex flex-col items-center gap-1 group relative">
                          {/* Tooltip on hover */}
                          <div className="absolute -top-7 hidden group-hover:block z-10 bg-slate-900 text-white text-[10px] font-semibold px-2 py-0.5 rounded shadow pointer-events-none whitespace-nowrap">
                            {val} learners
                          </div>
                          <div className="w-full max-w-[28px] h-32 flex items-end">
                            <div
                              className="w-full rounded-t-md bg-[#8ec5fc] group-hover:bg-[#1a5cff] transition-all"
                              style={{ height: `${heightPercent}%` }}
                            />
                          </div>
                          <span className="absolute -bottom-5 text-[10.5px] font-medium text-slate-500">
                            {lbl}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Chart 2: Course Activity */}
              <div className="rounded-xl border border-slate-100 bg-[#fafcff] p-4">
                <div className="flex items-center gap-2.5 mb-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#eef4ff] text-[#1a5cff]">
                    <BookOpen className="h-4 w-4" />
                  </span>
                  <div>
                    <span className="text-[11px] font-medium text-slate-500">Course Activity</span>
                    <div className="flex items-baseline gap-2">
                      <p className="text-xl font-extrabold text-[#0f1b3d]">
                        {activeAnalytics.activityTotal.toLocaleString()}
                      </p>
                      <span className="text-xs font-semibold text-emerald-600 flex items-center gap-0.5">
                        <ArrowUp className="h-3 w-3 stroke-[2.5]" />
                        {activeAnalytics.activityTrend}
                      </span>
                    </div>
                  </div>
                </div>

                {/* SVG/CSS Bar Chart with Y-axis */}
                <div className="flex items-end gap-2 pt-4">
                  {/* Y-axis labels */}
                  <div className="flex flex-col justify-between text-[10px] text-slate-400 h-36 pb-6 text-right w-6 flex-none font-mono">
                    <span>2K</span>
                    <span>1.5K</span>
                    <span>1K</span>
                    <span>500</span>
                    <span>0</span>
                  </div>

                  {/* Bars container */}
                  <div className="flex-1 flex items-end justify-between gap-2 h-36 pb-6 border-b border-slate-200">
                    {activeAnalytics.labels.map((lbl, idx) => {
                      const val = activeAnalytics.activityValues[idx] || 0;
                      const maxVal = 2000;
                      const heightPercent = Math.min(100, Math.max(15, (val / maxVal) * 100));
                      return (
                        <div key={lbl} className="flex-1 flex flex-col items-center gap-1 group relative">
                          {/* Tooltip on hover */}
                          <div className="absolute -top-7 hidden group-hover:block z-10 bg-slate-900 text-white text-[10px] font-semibold px-2 py-0.5 rounded shadow pointer-events-none whitespace-nowrap">
                            {val} activities
                          </div>
                          <div className="w-full max-w-[28px] h-32 flex items-end">
                            <div
                              className="w-full rounded-t-md bg-[#8ec5fc] group-hover:bg-[#1a5cff] transition-all"
                              style={{ height: `${heightPercent}%` }}
                            />
                          </div>
                          <span className="absolute -bottom-5 text-[10.5px] font-medium text-slate-500">
                            {lbl}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 6: Tenant Health & Compliance (Col 3, directly below Seat Utilization) */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
              <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-[#0f1b3d]">Tenant Health &amp; Compliance</h3>
                <Link
                  href="/platform-admin/infrastructure"
                  className="text-xs font-semibold text-[#1a5cff] hover:underline"
                >
                  View all
                </Link>
              </div>

              <div className="space-y-3 text-xs">
                {/* 1. Security Posture */}
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-slate-600">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    Security Posture
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#dcfce7] px-2 py-0.5 text-[11px] font-bold text-[#15803d]">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Good
                  </span>
                </div>

                {/* 2. SSO (Single Sign-On) */}
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-slate-600">
                    <Lock className="h-4 w-4 text-emerald-600" />
                    SSO (Single Sign-On)
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#dcfce7] px-2 py-0.5 text-[11px] font-bold text-[#15803d]">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Enabled
                  </span>
                </div>

                {/* 3. Data Residency */}
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-slate-600">
                    <Globe className="h-4 w-4 text-[#1a5cff]" />
                    Data Residency
                  </span>
                  <span className="font-semibold text-slate-700">US (North America)</span>
                </div>

                {/* 4. Audit Log Status */}
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-slate-600">
                    <FileText className="h-4 w-4 text-emerald-600" />
                    Audit Log Status
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#dcfce7] px-2 py-0.5 text-[11px] font-bold text-[#15803d]">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Active
                  </span>
                </div>

                {/* 5. System Uptime (Last 30 days) */}
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-slate-600">
                    <Activity className="h-4 w-4 text-emerald-600" />
                    System Uptime (Last 30 days)
                  </span>
                  <span className="flex items-center gap-1 font-bold text-emerald-600">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    99.98%
                  </span>
                </div>
              </div>
            </div>

            {/* Card B: Recent Activity */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
              <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-[#0f1b3d]">Recent Activity</h3>
                <Link
                  href="/platform-admin/audit-logs"
                  className="text-xs font-semibold text-[#1a5cff] hover:underline"
                >
                  View all
                </Link>
              </div>

              <div className="space-y-3.5 text-xs">
                {/* Item 1 */}
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 flex-none items-center justify-center rounded-lg bg-[#eef4ff] text-[#1a5cff]">
                    <Settings className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[#0f1b3d] leading-tight">Organization settings updated</p>
                    <p className="text-[11px] text-slate-500">by Sarah Khan</p>
                  </div>
                  <span className="text-[11px] text-slate-400 whitespace-nowrap">2h ago</span>
                </div>

                {/* Item 2 */}
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 flex-none items-center justify-center rounded-lg bg-[#f3e8ff] text-[#9333ea]">
                    <UserPlus2 className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[#0f1b3d] leading-tight">New user invited (Ali Raza)</p>
                    <p className="text-[11px] text-slate-500">by Sarah Khan</p>
                  </div>
                  <span className="text-[11px] text-slate-400 whitespace-nowrap">5h ago</span>
                </div>

                {/* Item 3 */}
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 flex-none items-center justify-center rounded-lg bg-[#eef4ff] text-[#1a5cff]">
                    <Users2 className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[#0f1b3d] leading-tight">Seat allocation increased (+50)</p>
                    <p className="text-[11px] text-slate-500">by Platform Admin</p>
                  </div>
                  <span className="text-[11px] text-slate-400 whitespace-nowrap">1d ago</span>
                </div>

                {/* Item 4 */}
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 flex-none items-center justify-center rounded-lg bg-[#f3e8ff] text-[#9333ea]">
                    <BookOpen className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[#0f1b3d] leading-tight">Course assigned to 120 learners</p>
                    <p className="text-[11px] text-slate-500">by Sarah Khan</p>
                  </div>
                  <span className="text-[11px] text-slate-400 whitespace-nowrap">2d ago</span>
                </div>

                {/* Item 5 */}
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 flex-none items-center justify-center rounded-lg bg-[#eef4ff] text-[#1a5cff]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[#0f1b3d] leading-tight">SSO configuration updated</p>
                    <p className="text-[11px] text-slate-500">by Platform Admin</p>
                  </div>
                  <span className="text-[11px] text-slate-400 whitespace-nowrap">3d ago</span>
                </div>
              </div>
            </div>
          </div>

        {/* BOTTOM SECTION - 2 TABLES: RECENT USERS (LEFT) & SUPPORT TICKETS (RIGHT) */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {/* Table 1: Recent Users (Team Members) */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#0f1b3d]">Recent Users (Team Members)</h3>
              <Link href="/platform-admin/users" className="text-xs font-semibold text-[#1a5cff] hover:underline">
                View all
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] border-collapse text-left text-[11.5px]">
                <thead>
                  <tr className="whitespace-nowrap border-b border-slate-100 text-slate-400 font-medium pb-2">
                    <th className="py-2.5 pr-2 font-medium">Name</th>
                    <th className="py-2.5 pr-2 font-medium">Email</th>
                    <th className="py-2.5 pr-2 font-medium">Role</th>
                    <th className="py-2.5 pr-2 font-medium">Department</th>
                    <th className="py-2.5 pr-2 font-medium">Status</th>
                    <th className="py-2.5 pr-2 font-medium">Last Active</th>
                    <th className="w-8 py-2.5 text-center font-medium" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100/90 text-[12.5px]">
                  {members.map((member) => (
                    <tr key={member.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 pr-2 font-semibold text-[#0f1b3d]">
                        <div className="flex items-center gap-2">
                          <div className="relative h-6 w-6 flex-none overflow-hidden rounded-full border border-slate-200 bg-[#e0edff]">
                            {member.avatarUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={member.avatarUrl}
                                alt={member.name}
                                className="h-full w-full object-cover"
                              />
                            ) : null}
                            <span className="absolute inset-0 flex items-center justify-center font-bold text-[9px] text-[#1a5cff]">
                              {member.name.split(" ").map((n) => n[0]).join("")}
                            </span>
                          </div>
                          <span>{member.name}</span>
                        </div>
                      </td>
                      <td className="max-w-[140px] truncate py-2.5 pr-2 text-slate-600" title={member.email}>{member.email}</td>
                      <td className="py-2.5 pr-2 text-slate-600">{member.role}</td>
                      <td className="py-2.5 pr-2 text-slate-600">{member.department}</td>
                      <td className="py-2.5 pr-2">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 font-semibold",
                            member.status === "Active" ? "text-emerald-600" : "text-slate-400",
                          )}
                        >
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              member.status === "Active" ? "bg-emerald-500" : "bg-slate-400",
                            )}
                          />
                          {member.status}
                        </span>
                      </td>
                      <td className="py-2.5 pr-2 text-slate-500 whitespace-nowrap">{member.lastActive}</td>
                      <td className="relative py-2.5 text-center" data-row-menu>
                        <button
                          type="button"
                          onClick={() => setOpenUserMenuId(openUserMenuId === member.id ? null : member.id)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                        >
                          <MoreVertical className="h-3.5 w-3.5" />
                        </button>

                        {openUserMenuId === member.id && (
                          <div className="absolute right-0 top-full z-30 mt-1 w-44 rounded-xl border border-slate-100 bg-white py-1 text-left text-xs shadow-popover">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedMember(member);
                                setOpenUserMenuId(null);
                              }}
                              className="block w-full px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                            >
                              View Member Profile
                            </button>
                            <button
                              type="button"
                              onClick={() => handleResetPassword(member.email)}
                              className="block w-full px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                            >
                              Reset Password
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeactivateMember(member.id)}
                              className="block w-full px-3 py-1.5 font-semibold text-rose-600 hover:bg-slate-50"
                            >
                              {member.status === "Active" ? "Deactivate User" : "Activate User"}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Table 2: Recent Support Tickets / Requests */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#0f1b3d]">Recent Support Tickets / Requests</h3>
              <Link href="/platform-admin/support" className="text-xs font-semibold text-[#1a5cff] hover:underline">
                View all
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse text-left text-[11.5px]">
                <thead>
                  <tr className="whitespace-nowrap border-b border-slate-100 text-slate-400 font-medium pb-2">
                    <th className="py-2.5 pr-2 font-medium">ID</th>
                    <th className="py-2.5 pr-2 font-medium">Subject</th>
                    <th className="py-2.5 pr-2 font-medium">Category</th>
                    <th className="py-2.5 pr-2 font-medium">Status</th>
                    <th className="py-2.5 pr-2 font-medium">Created</th>
                    <th className="w-8 py-2.5 text-center font-medium" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100/90 text-[12.5px]">
                  {tickets.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 pr-2 font-semibold text-[#1a5cff]">{t.id}</td>
                      <td className="py-2.5 pr-2 font-medium text-[#0f1b3d]">{t.subject}</td>
                      <td className="py-2.5 pr-2 text-slate-600">{t.category}</td>
                      <td className="py-2.5 pr-2">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold",
                            t.status === "Pending"
                              ? "bg-[#fef3c7] text-[#b45309]"
                              : t.status === "In Progress"
                                ? "bg-[#dbeafe] text-[#1d4ed8]"
                                : "bg-[#dcfce7] text-[#15803d]",
                          )}
                        >
                          {t.status}
                        </span>
                      </td>
                      <td className="py-2.5 pr-2 text-slate-500 whitespace-nowrap">{t.created}</td>
                      <td className="relative py-2.5 text-center" data-row-menu>
                        <button
                          type="button"
                          onClick={() => setOpenTicketMenuId(openTicketMenuId === t.id ? null : t.id)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                        >
                          <MoreVertical className="h-3.5 w-3.5" />
                        </button>

                        {openTicketMenuId === t.id && (
                          <div className="absolute right-0 top-full z-30 mt-1 w-44 rounded-xl border border-slate-100 bg-white py-1 text-left text-xs shadow-popover">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTicket(t);
                                setOpenTicketMenuId(null);
                              }}
                              className="block w-full px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                            >
                              View Ticket Details
                            </button>
                            {t.status !== "Resolved" && (
                              <button
                                type="button"
                                onClick={() => handleResolveTicket(t.id)}
                                className="block w-full px-3 py-1.5 font-semibold text-emerald-600 hover:bg-slate-50"
                              >
                                Mark as Resolved
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setTickets((prev) => prev.map((x) => (x.id === t.id ? { ...x, assignee: "Support Tier 2", status: x.status === "Pending" ? "In Progress" : x.status } : x)));
                                notify(`Assigned ticket ${t.id} to Support Tier 2.`, "info");
                                setOpenTicketMenuId(null);
                              }}
                              className="block w-full px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                            >
                              Assign Agent
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* ===================== MODALS ===================== */}

      {/* MODAL 1: Edit Organization */}
      {editOrgModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0f1b3d]">Edit Organization Profile</h3>
              <button
                type="button"
                onClick={() => setEditOrgModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Organization Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs focus:border-[#1a5cff] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Industry</label>
                  <select
                    value={editIndustry}
                    onChange={(e) => setEditIndustry(e.target.value)}
                    className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs focus:border-[#1a5cff] focus:outline-none"
                  >
                    <option value="Technology">Technology</option>
                    <option value="Healthcare">Healthcare</option>
                    <option value="Manufacturing">Manufacturing</option>
                    <option value="Education">Education</option>
                    <option value="Finance">Finance</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Company Size</label>
                  <select
                    value={editCompanySize}
                    onChange={(e) => setEditCompanySize(e.target.value)}
                    className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs focus:border-[#1a5cff] focus:outline-none"
                  >
                    <option value="1 - 50 employees">1 - 50 employees</option>
                    <option value="51 - 200 employees">51 - 200 employees</option>
                    <option value="201 - 1,000 employees">201 - 1,000 employees</option>
                    <option value="1,000 - 5,000 employees">1,000 - 5,000 employees</option>
                    <option value="5,000+ employees">5,000+ employees</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Custom Subdomain</label>
                <div className="flex items-center">
                  <input
                    type="text"
                    value={editDomain}
                    onChange={(e) => setEditDomain(e.target.value)}
                    className="h-9 flex-1 rounded-l-lg border border-r-0 border-slate-200 px-3 text-xs focus:border-[#1a5cff] focus:outline-none"
                  />
                  <span className="flex h-9 items-center rounded-r-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-500">
                    .proshikhon.com
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Contact Email</label>
                  <input
                    type="email"
                    value={editContactEmail}
                    onChange={(e) => setEditContactEmail(e.target.value)}
                    className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs focus:border-[#1a5cff] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Phone Number</label>
                  <input
                    type="text"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs focus:border-[#1a5cff] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Tagline / Motto</label>
                <input
                  type="text"
                  value={editTagline}
                  onChange={(e) => setEditTagline(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs focus:border-[#1a5cff] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setEditOrgModalOpen(false)}
                className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveOrgProfile}
                className="h-9 rounded-lg bg-[#1a5cff] px-4 text-xs font-semibold text-white shadow-sm hover:bg-[#1450e6]"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Edit Primary Admin */}
      {editAdminModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0f1b3d]">Edit Primary Admin</h3>
              <button
                type="button"
                onClick={() => setEditAdminModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Full Name</label>
                <input
                  type="text"
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs focus:border-[#1a5cff] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Job Title</label>
                <input
                  type="text"
                  value={adminTitle}
                  onChange={(e) => setAdminTitle(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs focus:border-[#1a5cff] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Work Email</label>
                <input
                  type="email"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs focus:border-[#1a5cff] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Phone</label>
                <input
                  type="text"
                  value={adminPhone}
                  onChange={(e) => setAdminPhone(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs focus:border-[#1a5cff] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Department</label>
                <input
                  type="text"
                  value={adminDepartment}
                  onChange={(e) => setAdminDepartment(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs focus:border-[#1a5cff] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setEditAdminModalOpen(false)}
                className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveAdmin}
                className="h-9 rounded-lg bg-[#1a5cff] px-4 text-xs font-semibold text-white shadow-sm hover:bg-[#1450e6]"
              >
                Save Admin Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Manage Branding */}
      {brandingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0f1b3d]">Manage Tenant Branding</h3>
              <button
                type="button"
                onClick={() => setBrandingModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div>
                <label className="mb-1.5 block font-semibold text-slate-700">Primary Brand Color</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={brandColor}
                    onChange={(e) => setBrandColor(e.target.value)}
                    className="h-9 w-12 cursor-pointer rounded-lg border border-slate-200 p-0.5"
                  />
                  <span className="font-mono text-xs font-semibold text-slate-700">{brandColor}</span>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-semibold text-slate-700">Tenant Domain Prefix</label>
                <div className="flex items-center">
                  <input
                    type="text"
                    value={brandSubdomain}
                    onChange={(e) => setBrandSubdomain(e.target.value)}
                    className="h-9 flex-1 rounded-l-lg border border-r-0 border-slate-200 px-3 text-xs focus:border-[#1a5cff] focus:outline-none"
                  />
                  <span className="flex h-9 items-center rounded-r-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-500">
                    .proshikhon.com
                  </span>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-semibold text-slate-700">Live Preview Badge</label>
                <div
                  className="flex items-center gap-3 rounded-xl p-3 text-white shadow-sm"
                  style={{ backgroundColor: brandColor }}
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/20 font-bold">
                    {org.code}
                  </div>
                  <div>
                    <p className="font-bold">{org.name}</p>
                    <p className="text-[11px] opacity-80">{brandSubdomain}.proshikhon.com</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-4">
              <Link
                href={`/platform-admin/branding?orgId=${org.id}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1a5cff] hover:text-blue-700"
              >
                Open Full Tenant Branding (Screen 5)
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBrandingModalOpen(false)}
                  className="h-9 rounded-lg border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveBranding}
                  className="h-9 rounded-lg bg-[#1a5cff] px-4 text-xs font-semibold text-white shadow-sm hover:bg-[#1450e6]"
                >
                  Apply Branding
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Allocate Seats */}
      {allocateSeatsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0f1b3d]">Allocate Learner Seats</h3>
              <button
                type="button"
                onClick={() => setAllocateSeatsModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div className="rounded-xl bg-slate-50 p-3.5 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Currently in Use:</span>
                  <span className="font-semibold text-slate-800">{org.seatsUsed} seats</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Current Allocation:</span>
                  <span className="font-semibold text-[#1a5cff]">{org.seatsTotal} seats</span>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-semibold text-slate-700">
                  New Total Seat Quota
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min={org.seatsUsed}
                    max={10000}
                    step={50}
                    value={allocSeats}
                    onChange={(e) => setAllocSeats(Number(e.target.value))}
                    className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-bold text-[#0f1b3d] focus:border-[#1a5cff] focus:outline-none"
                  />
                  <span className="text-slate-500 font-medium">seats</span>
                </div>
              </div>

              {/* Quick Preset Buttons */}
              <div className="flex gap-2">
                {[500, 1000, 1500, 2000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAllocSeats(preset)}
                    className={cn(
                      "flex-1 rounded-lg border py-1.5 text-xs font-semibold transition-colors",
                      allocSeats === preset
                        ? "border-[#1a5cff] bg-[#eef4ff] text-[#1a5cff]"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
                    )}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div className="rounded-xl border border-blue-100 bg-[#f8fbff] p-3 text-slate-600">
                <p className="flex items-center gap-1.5 font-semibold text-[#1a5cff]">
                  <Info className="h-4 w-4" />
                  Estimated Billing Adjustment:
                </p>
                <p className="mt-1">
                  At ${org.planType === "Enterprise" ? 15 : 10}/seat/mo, the estimated monthly
                  invoice will be ${(allocSeats * (org.planType === "Enterprise" ? 15 : 10)).toLocaleString()}.
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setAllocateSeatsModalOpen(false)}
                className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveSeatAllocation}
                className="h-9 rounded-lg bg-[#1a5cff] px-4 text-xs font-semibold text-white shadow-sm hover:bg-[#1450e6]"
              >
                Confirm Allocation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: Suspend / Activate Confirmation */}
      {suspendModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "flex h-11 w-11 flex-none items-center justify-center rounded-xl",
                  org.status === "Active" ? "bg-rose-100 text-rose-600" : "bg-emerald-100 text-emerald-600",
                )}
              >
                <Power className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-[#0f1b3d]">
                  {org.status === "Active" ? "Suspend Organization Access?" : "Restore Organization Access?"}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{org.name}</p>
              </div>
            </div>

            <p className="mt-4 text-xs text-slate-600 leading-relaxed">
              {org.status === "Active"
                ? `Suspending will block all ${org.activeLearners} active learners from logging into ${org.name}'s portal. System data and courses will be preserved.`
                : `Activating will immediately re-enable access for all learners and administrators of ${org.name}.`}
            </p>

            <div className="mt-6 flex justify-end gap-2.5 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setSuspendModalOpen(false)}
                className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleToggleSuspend}
                className={cn(
                  "h-9 rounded-lg px-4 text-xs font-semibold text-white shadow-sm transition-colors",
                  org.status === "Active"
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-emerald-600 hover:bg-emerald-700",
                )}
              >
                {org.status === "Active" ? "Confirm Suspension" : "Confirm Activation"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 6: Billing Details */}
      {billingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0f1b3d]">Subscription &amp; Invoices</h3>
              <button
                type="button"
                onClick={() => setBillingModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-4 space-y-2">
                <div className="flex justify-between font-bold text-sm text-[#0f1b3d]">
                  <span>Current Subscription</span>
                  <span className="text-[#1a5cff]">{org.planType}</span>
                </div>
                <p className="text-slate-500">Billed monthly · Next renewal {org.renewalDate}</p>
                <div className="pt-2 border-t border-slate-200 flex justify-between font-semibold">
                  <span>Monthly Total</span>
                  <span>{org.monthlyRevenue}</span>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-800 mb-2">Past Invoices</h4>
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80">
                  {[
                    { id: "INV-2025-05", date: "May 14, 2025", amount: "$2,500.00", status: "Paid" },
                    { id: "INV-2025-04", date: "Apr 14, 2025", amount: "$2,500.00", status: "Paid" },
                    { id: "INV-2025-03", date: "Mar 14, 2025", amount: "$2,450.00", status: "Paid" },
                  ].map((inv) => (
                    <div key={inv.id} className="flex items-center justify-between p-3">
                      <div>
                        <p className="font-semibold text-[#0f1b3d]">{inv.id}</p>
                        <p className="text-[11px] text-slate-400">{inv.date}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-slate-700">{inv.amount}</span>
                        <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          {inv.status}
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            const { jsPDF } = await import("jspdf");
                            const doc = new jsPDF();
                            doc.setFontSize(18);
                            doc.text("Invoice", 20, 24);
                            doc.setFontSize(11);
                            [
                              ["Invoice", inv.id],
                              ["Date", inv.date],
                              ["Billed to", org.name],
                              ["Amount", inv.amount],
                              ["Status", inv.status],
                            ].forEach(([k, v], i) => doc.text(`${k}: ${v}`, 20, 40 + i * 8));
                            doc.setFontSize(9);
                            doc.text("Proshikhon - multi-tenant LMS subscription", 20, 90);
                            doc.save(`${inv.id}.pdf`);
                            notify(`Downloaded invoice ${inv.id}.pdf`);
                          }}
                          className="rounded p-1 text-slate-400 hover:text-[#1a5cff]"
                          title="Download Invoice"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setBillingModalOpen(false)}
                className="h-9 rounded-lg bg-[#1a5cff] px-4 text-xs font-semibold text-white shadow-sm hover:bg-[#1450e6]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Member Profile */}
      {selectedMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs" role="dialog" aria-modal="true" aria-label={`${selectedMember.name} profile`}>
          <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-xs font-bold text-[#1a5cff]">{selectedMember.role}</span>
                <h3 className="text-base font-bold text-[#0f1b3d]">{selectedMember.name}</h3>
              </div>
              <button type="button" onClick={() => setSelectedMember(null)} aria-label="Close" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              {[
                ["Email:", selectedMember.email],
                ["Department:", selectedMember.department],
                ["Status:", selectedMember.status],
                ["Last Active:", selectedMember.lastActive],
                ["Organization:", org.name],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <span className="text-slate-500">{label}</span>
                  <span className="truncate font-semibold text-slate-700">{value}</span>
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-end gap-2.5 border-t border-slate-100 pt-4">
              <button type="button" onClick={() => setSelectedMember(null)} className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  handleResetPassword(selectedMember.email);
                  setSelectedMember(null);
                }}
                className="h-9 rounded-lg bg-[#1a5cff] px-4 text-xs font-semibold text-white hover:bg-[#1450e6]"
              >
                Reset Password
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 7: Ticket Details */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="font-mono text-xs font-bold text-[#1a5cff]">{selectedTicket.id}</span>
                <h3 className="text-base font-bold text-[#0f1b3d]">{selectedTicket.subject}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Category:</span>
                <span className="font-semibold text-slate-700">{selectedTicket.category}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Current Status:</span>
                <span className="font-semibold text-[#1a5cff]">{selectedTicket.status}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Reported:</span>
                <span className="text-slate-600">{selectedTicket.created}</span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-slate-600 leading-relaxed">
                Tenant request received from {org.name}. Priority SLA response timeframe is active.
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              {selectedTicket.status !== "Resolved" && (
                <button
                  type="button"
                  onClick={() => {
                    handleResolveTicket(selectedTicket.id);
                    setSelectedTicket(null);
                  }}
                  className="h-9 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
                >
                  Mark as Resolved
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-xl border border-slate-800 bg-[#0f172a] px-4 py-3 text-xs font-medium text-white shadow-2xl animate-in fade-in slide-in-from-bottom-2">
          {toastType === "success" && <Check className="h-4 w-4 text-emerald-400 stroke-[2.5]" />}
          {toastType === "warning" && <AlertCircle className="h-4 w-4 text-amber-400 stroke-[2.5]" />}
          {toastType === "info" && <Info className="h-4 w-4 text-sky-400 stroke-[2.5]" />}
          <span>{toastMessage}</span>
        </div>
      )}
    </AppShell>
  );
}
