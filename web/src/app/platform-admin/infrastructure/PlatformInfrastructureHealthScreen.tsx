"use client";

import { useState, useMemo } from "react";
import {
  ShieldCheck,
  Layers,
  AlertTriangle,
  Zap,
  TrendingUp,
  Network,
  Lock,
  Database,
  FolderOpen,
  Mail,
  BarChart3,
  PlayCircle,
  Link2,
  Activity,
  HardDrive,
  Cpu,
  Share2,
  CheckCircle2,
  RefreshCw,
  DatabaseBackup,
  History,
  FileText,
  Headset,
  ChevronRight,
  ChevronDown,
  MoreHorizontal,
  X,
  AlertCircle,
  Search,
  Download,
  Terminal,
  Pause,
  Play,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHero } from "@/components/layout/PageHero";
import { cn } from "@/lib/utils";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import {
  BASE_UPTIME_POINTS,
  type ServiceItem,
  type RegionItem,
  type IncidentItem,
  type MaintenanceItem,
  type InfrastructureEventItem,
} from "@/lib/data/platform/infrastructure";

export function PlatformInfrastructureHealthScreen() {
  // Live State
  const [services, setServices, servicesStatus] = usePlatformCollection<ServiceItem>("infrastructure.services");
  const [regions, setRegions, regionsStatus] = usePlatformCollection<RegionItem>("infrastructure.regions");
  const [incidents, setIncidents, incidentsStatus] = usePlatformCollection<IncidentItem>("infrastructure.incidents");
  const [maintenanceList, setMaintenanceList, maintenanceListStatus] = usePlatformCollection<MaintenanceItem>("infrastructure.maintenance");
  const [eventsList, setEventsList, eventsListStatus] = usePlatformCollection<InfrastructureEventItem>("infrastructure.events");
  const dataStatus = combineStatus(servicesStatus, regionsStatus, incidentsStatus, maintenanceListStatus, eventsListStatus);
  const [uptimeTimeRange, setUptimeTimeRange] = useState("Last 30 Days");

  // Selected Incident for investigation modal
  const [selectedIncident, setSelectedIncident] = useState<IncidentItem | null>(null);

  // Active Dropdown Menu for Services / Regions
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  // Modals state
  const [serviceDetailsModalOpen, setServiceDetailsModalOpen] = useState(false);
  const [systemLoadModalOpen, setSystemLoadModalOpen] = useState(false);
  const [incidentsModalOpen, setIncidentsModalOpen] = useState(false);
  // "+ Plan New Maintenance" form
  const [planOpen, setPlanOpen] = useState(false);
  const [planService, setPlanService] = useState("Database Cluster");
  const [planDate, setPlanDate] = useState("");
  const [planStart, setPlanStart] = useState("01:00");
  const [planEnd, setPlanEnd] = useState("03:00");
  const [planImpact, setPlanImpact] = useState<MaintenanceItem["impact"]>("Minimal");
  const [planDescription, setPlanDescription] = useState("");
  const [maintenanceModalOpen, setMaintenanceModalOpen] = useState(false);
  const [eventsModalOpen, setEventsModalOpen] = useState(false);
  const [incidentHistoryModalOpen, setIncidentHistoryModalOpen] = useState(false);
  const [monitoringLogsModalOpen, setMonitoringLogsModalOpen] = useState(false);
  const [supportSessionModalOpen, setSupportSessionModalOpen] = useState(false);

  // Form states for modals
  const [supportTopic, setSupportTopic] = useState("");
  const [supportSeverity, setSupportSeverity] = useState("Medium");
  const [supportComponent, setSupportComponent] = useState("Learning Delivery");
  const [supportDescription, setSupportDescription] = useState("");

  // Log viewer state
  const [logFilterLevel, setLogFilterLevel] = useState<"ALL" | "INFO" | "WARN" | "ERROR">("ALL");
  const [logSearchQuery, setLogSearchQuery] = useState("");
  const [logStreamPaused, setLogStreamPaused] = useState(false);

  // Toast notification state
  const [toast, setToast] = useState<{ message: string; type: "success" | "info" | "warning" } | null>(null);

  const showToast = (message: string, type: "success" | "info" | "warning" = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3800);
  };

  // Uptime Trend calculations based on timeframe
  const uptimeTrendData = useMemo(() => {
    let points = BASE_UPTIME_POINTS;
    let label = "Oct 31, 2024";
    let uptimeValue = "99.98%";

    if (uptimeTimeRange === "Last 7 Days") {
      points = BASE_UPTIME_POINTS.slice(-7);
      label = "Oct 31, 2024";
      uptimeValue = "99.99%";
    } else if (uptimeTimeRange === "Last 90 Days") {
      points = [...BASE_UPTIME_POINTS.map((v) => Math.max(98.2, +(v - 0.05).toFixed(2))), ...BASE_UPTIME_POINTS];
      label = "Trailing 90 Days";
      uptimeValue = "99.95%";
    } else if (uptimeTimeRange === "Year to Date") {
      points = BASE_UPTIME_POINTS.map((v) => +(v * 0.999 + 0.09).toFixed(2));
      label = "YTD 2024";
      uptimeValue = "99.96%";
    }

    return { points, label, uptimeValue };
  }, [uptimeTimeRange]);

  // Derived Top Stat Counts
  const activeServicesCount = useMemo(() => {
    return "18 / 18";
  }, []);

  const openIncidentsCount = useMemo(() => {
    return incidents.filter((i) => i.status !== "Resolved" && i.severity !== "Low").length;
  }, [incidents]);

  // Helper renderers
  const renderServiceIcon = (name: ServiceItem["iconName"]) => {
    switch (name) {
      case "network":
        return <Network className="h-4 w-4 text-[#1a5cff]" />;
      case "lock":
        return <Lock className="h-4 w-4 text-[#1a5cff]" />;
      case "database":
        return <Database className="h-4 w-4 text-[#1a5cff]" />;
      case "folder":
        return <FolderOpen className="h-4 w-4 text-[#1a5cff]" />;
      case "mail":
        return <Mail className="h-4 w-4 text-[#1a5cff]" />;
      case "barchart":
        return <BarChart3 className="h-4 w-4 text-[#1a5cff]" />;
      case "playcircle":
        return <PlayCircle className="h-4 w-4 text-[#1a5cff]" />;
      case "link":
        return <Link2 className="h-4 w-4 text-[#1a5cff]" />;
    }
  };

  const renderFlag = (code: RegionItem["code"]) => {
    switch (code) {
      case "US":
        return (
          <span className="flex h-3.5 w-5 flex-none items-center justify-center overflow-hidden rounded-[2px] border border-slate-200/80 shadow-2xs">
            <svg viewBox="0 0 640 480" className="h-full w-full">
              <path fill="#bd3d44" d="M0 0h640v480H0z" />
              <path stroke="#fff" strokeWidth="37" d="M0 55h640M0 129h640M0 203h640M0 277h640M0 351h640M0 425h640" />
              <path fill="#192f5d" d="M0 0h260v258H0z" />
              <circle cx="130" cy="129" r="65" fill="#fff" opacity="0.4" />
            </svg>
          </span>
        );
      case "EU":
        return (
          <span className="flex h-3.5 w-5 flex-none items-center justify-center overflow-hidden rounded-[2px] border border-slate-200/80 shadow-2xs">
            <svg viewBox="0 0 640 480" className="h-full w-full">
              <path fill="#003399" d="M0 0h640v480H0z" />
              <g fill="#ffcc00">
                <circle cx="320" cy="90" r="14" />
                <circle cx="320" cy="390" r="14" />
                <circle cx="170" cy="240" r="14" />
                <circle cx="470" cy="240" r="14" />
                <circle cx="214" cy="134" r="14" />
                <circle cx="426" cy="134" r="14" />
                <circle cx="214" cy="346" r="14" />
                <circle cx="426" cy="346" r="14" />
              </g>
            </svg>
          </span>
        );
      case "SG":
        return (
          <span className="flex h-3.5 w-5 flex-none items-center justify-center overflow-hidden rounded-[2px] border border-slate-200/80 shadow-2xs">
            <svg viewBox="0 0 640 480" className="h-full w-full">
              <path fill="#ed2939" d="M0 0h640v240H0z" />
              <path fill="#fff" d="M0 240h640v240H0z" />
              <path fill="#fff" d="M140 120a65 65 0 1 0 0-90 80 80 0 1 1 0 90z" />
            </svg>
          </span>
        );
    }
  };

  // Actions for Services
  const handleRestartService = (id: string, name: string) => {
    setServices((prev) =>
      prev.map((s) => (s.id === id ? { ...s, lastChecked: "Just now", status: "Healthy" } : s))
    );
    setActiveMenuId(null);
    showToast(`${name} has been restarted successfully and health verified.`, "success");
  };

  const handleToggleMaintenance = (id: string, name: string) => {
    setServices((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, status: s.status === "Maintenance" ? "Healthy" : "Maintenance" } : s
      )
    );
    setActiveMenuId(null);
    showToast(`Maintenance status toggled for ${name}.`, "info");
  };

  const handleRunDiagnostics = (id: string, name: string) => {
    setServices((prev) =>
      prev.map((s) => (s.id === id ? { ...s, lastChecked: "Just now" } : s))
    );
    setActiveMenuId(null);
    showToast(`Diagnostics completed for ${name}: All health checks passed.`, "success");
  };

  // Actions for Incidents
  const handleUpdateIncidentStatus = (id: string, newStatus: IncidentItem["status"]) => {
    setIncidents((prev) =>
      prev.map((inc) => (inc.id === id ? { ...inc, status: newStatus } : inc))
    );
    if (selectedIncident && selectedIncident.id === id) {
      setSelectedIncident((prev) => (prev ? { ...prev, status: newStatus } : null));
    }
    showToast(`Incident #${id} status changed to ${newStatus}`, newStatus === "Resolved" ? "success" : "info");
  };

  // Plan a maintenance window (saved with the rest of the maintenance schedule)
  const to12h = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    return `${String(h % 12 || 12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
  };
  const handlePlanMaintenance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planDate || !planDescription.trim()) {
      showToast("Please choose a date and describe the maintenance", "warning");
      return;
    }
    if (planEnd <= planStart) {
      showToast("The end time must be after the start time", "warning");
      return;
    }
    const date = new Date(`${planDate}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
    const item: MaintenanceItem = {
      id: `mnt-${Date.now()}`,
      date,
      timeWindow: `${to12h(planStart)} – ${to12h(planEnd)}`,
      service: planService,
      description: planDescription.trim(),
      impact: planImpact,
    };
    setMaintenanceList((prev) => [...prev, item]);
    setEventsList((prev) => [
      { id: `ev-${Date.now()}`, title: "Maintenance Scheduled", subtitle: `${planService} — ${date}`, type: "info", timeAgo: "Just now" },
      ...prev,
    ]);
    setPlanDescription("");
    setPlanDate("");
    setPlanOpen(false);
    showToast(`Maintenance for ${planService} scheduled on ${date}`, "success");
  };

  // Download the incident log as a CSV file
  const handleExportIncidents = () => {
    const cell = (v: string) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [
      ["Incident ID", "Severity", "Service", "Description", "Started", "Status", "Impact", "Assigned To"],
      ...incidents.map((i) => [i.id, i.severity, i.service, i.description, i.started, i.status, i.impactDetail ?? "", i.assignedTo ?? ""]),
    ];
    const blob = new Blob([rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `incident-resolution-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Incident log exported (${incidents.length} incidents)`, "success");
  };

  // Actions for Support Session
  const handleCreateSupportSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportTopic.trim()) {
      showToast("Please enter an incident topic or title", "warning");
      return;
    }
    const newIncident: IncidentItem = {
      id: `inc-${Date.now().toString().slice(-4)}`,
      severity: supportSeverity as "High" | "Medium" | "Low",
      service: supportComponent,
      description: supportTopic,
      started: "Just now",
      status: "Investigating",
      impactDetail: supportDescription || "Urgent on-call support requested via Infrastructure Health portal.",
      assignedTo: "On-Call Platform Engineer",
    };
    setIncidents((prev) => [newIncident, ...prev]);
    setEventsList((prev) => [
      {
        id: `ev-${Date.now()}`,
        title: "Support Session Initiated",
        subtitle: `${supportComponent} — ${supportTopic}`,
        type: "warning",
        timeAgo: "Just now",
      },
      ...prev,
    ]);
    setSupportTopic("");
    setSupportDescription("");
    setSupportSessionModalOpen(false);
    showToast("Support session ticket created! On-call engineer notified.", "success");
  };

  if (dataStatus !== "ready") {
    return (
      <AppShell
        screenLabel="Screen 8"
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
      screenLabel="Screen 8"
      searchPlaceholder="Search organizations, users, courses, or anything..."
      navVariant="platform"
      showHeaderTitle={false}
      sidebarFooter={["Empowering People Building Brighter Tomorrows", "Learn · Grow · Perform"]}
      user={{ name: "Platform Admin", org: "Super Administrator" }}
      showFooter={false}
    >
      {/* Interactive Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xl animate-in fade-in slide-in-from-bottom-3 duration-200">
          {toast.type === "success" && <CheckCircle2 className="h-5 w-5 text-emerald-600 flex-none" />}
          {toast.type === "warning" && <AlertCircle className="h-5 w-5 text-amber-500 flex-none" />}
          {toast.type === "info" && <CheckCircle2 className="h-5 w-5 text-blue-600 flex-none" />}
          <span className="text-xs font-semibold text-slate-800">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-2 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Page Hero Banner matching Screen 8 */}
      <PageHero
        breadcrumb="Platform Admin — Screen 8"
        heading="Infrastructure Health"
        description="Monitor platform uptime, services, incidents, and infrastructure performance across all organizations."
        sideTone="light"
        sideLines={["Reliable systems power", "continuous learning."]}
        sideLinesAccentFrom={99}
        sideDescription="Scalable. Secure. Always On. For a brighter tomorrow."
      />

      {/* Top 5 Stat Metric Cards (Row 1) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
        {/* Card 1: Overall Uptime */}
        <div className="flex items-center gap-3.5 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm min-w-0">
          <div className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500">Overall Uptime</p>
            <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
              <span className="text-xl font-bold tracking-tight text-slate-900">{uptimeTrendData.uptimeValue}</span>
              <span className="text-xs font-semibold text-emerald-600 whitespace-nowrap">↑ +0.01%</span>
            </div>
            <p className="text-[11px] text-slate-400">Last 30 days</p>
          </div>
        </div>

        {/* Card 2: Active Services */}
        <div className="flex items-center gap-3.5 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm min-w-0">
          <div className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Layers className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500">Active Services</p>
            <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
              <span className="text-xl font-bold tracking-tight text-slate-900">{activeServicesCount}</span>
            </div>
            <p className="text-[11px] font-semibold text-emerald-600 mt-0.5">100% healthy</p>
          </div>
        </div>

        {/* Card 3: Open Incidents */}
        <div className="flex items-center gap-3.5 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm min-w-0">
          <div className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-rose-50 text-rose-500">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500">Open Incidents</p>
            <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
              <span className="text-xl font-bold tracking-tight text-slate-900">{openIncidentsCount}</span>
              <span className="text-xs font-semibold text-rose-500 whitespace-nowrap">↑ +1</span>
            </div>
            <p className="text-[11px] text-slate-400">Requires attention</p>
          </div>
        </div>

        {/* Card 4: Average API Response */}
        <div className="flex items-center gap-3.5 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm min-w-0">
          <div className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Zap className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500">Average API Response</p>
            <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
              <span className="text-xl font-bold tracking-tight text-slate-900">218 ms</span>
              <span className="text-xs font-semibold text-emerald-600 whitespace-nowrap">↓ -12%</span>
            </div>
            <p className="text-[11px] text-slate-400">Last 24 hours</p>
          </div>
        </div>

        {/* Card 5: Error Rate */}
        <div className="flex items-center gap-3.5 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm min-w-0">
          <div className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-orange-50 text-orange-500">
            <TrendingUp className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500">Error Rate</p>
            <div className="mt-0.5 flex items-baseline gap-1.5 flex-wrap">
              <span className="text-xl font-bold tracking-tight text-slate-900">0.12%</span>
              <span className="text-xs font-semibold text-emerald-600 whitespace-nowrap">↓ -0.03%</span>
            </div>
            <p className="text-[11px] text-slate-400">Last 24 hours</p>
          </div>
        </div>
      </div>

      {/* Row 2: Two Columns (Service Status Left 58%, Uptime Trend + System Load Right 42%) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 items-start">
        {/* Col 1 (Left 58%): Service Status Card */}
        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Service Status</h3>
              <p className="text-xs text-slate-500">Core platform services and their current status across all regions.</p>
            </div>
            <button
              type="button"
              onClick={() => setServiceDetailsModalOpen(true)}
              className="text-xs font-semibold text-[#1a5cff] hover:underline whitespace-nowrap cursor-pointer"
            >
              View Details →
            </button>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="whitespace-nowrap border-b border-t border-slate-100 bg-[#fbfcfe] text-[11px] font-semibold text-slate-500">
                  <th className="py-2.5 pl-2 pr-3">Service</th>
                  <th className="py-2.5 px-2">Status</th>
                  <th className="py-2.5 px-2">Response Time</th>
                  <th className="py-2.5 px-2">Region</th>
                  <th className="py-2.5 px-2">Last Checked</th>
                  <th className="py-2.5 pl-1 pr-1 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 whitespace-nowrap text-[11.5px] text-slate-700">
                {services.map((srv) => (
                  <tr key={srv.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 pl-2 pr-3 font-semibold text-slate-900">
                      <div className="flex items-center gap-2">
                        <span className="flex-none">
                          {renderServiceIcon(srv.iconName)}
                        </span>
                        <span className="max-w-[118px] truncate" title={srv.name}>{srv.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-2">
                      {srv.status === "Healthy" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Healthy
                        </span>
                      )}
                      {srv.status === "Degraded" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                          Degraded
                        </span>
                      )}
                      {srv.status === "Incident" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-1.5 py-0.5 text-[11px] font-semibold text-rose-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                          Incident
                        </span>
                      )}
                      {srv.status === "Maintenance" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold text-blue-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                          Maintenance
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-2 text-slate-600 font-medium">{srv.responseTime}</td>
                    <td className="py-2.5 px-2 text-slate-500">{srv.region}</td>
                    <td className="py-2.5 px-2 text-slate-500">{srv.lastChecked}</td>
                    <td className="py-2.5 pl-1 pr-1 text-right relative">
                      <button
                        type="button"
                        onClick={() => setActiveMenuId(activeMenuId === srv.id ? null : srv.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
                        title="Service actions"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>

                      {/* Dropdown Menu */}
                      {activeMenuId === srv.id && (
                        <div className="absolute right-0 top-10 z-30 w-44 rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl text-left">
                          <button
                            type="button"
                            onClick={() => handleRunDiagnostics(srv.id, srv.name)}
                            className="w-full px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                          >
                            <Activity className="h-3.5 w-3.5 text-blue-600" />
                            Run Diagnostics
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRestartService(srv.id, srv.name)}
                            className="w-full px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                          >
                            <RefreshCw className="h-3.5 w-3.5 text-emerald-600" />
                            Restart Service
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleMaintenance(srv.id, srv.name)}
                            className="w-full px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                          >
                            <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
                            Toggle Maintenance
                          </button>
                          <div className="my-1 border-t border-slate-100" />
                          <button
                            type="button"
                            onClick={() => {
                              setActiveMenuId(null);
                              setMonitoringLogsModalOpen(true);
                            }}
                            className="w-full px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                          >
                            <Terminal className="h-3.5 w-3.5 text-slate-500" />
                            View Live Logs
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

        {/* Col 2 (Right 42% Stacked): Uptime Trend & System Load Cards */}
        <div className="min-w-0 space-y-5">
          {/* Card 1: Uptime Trend */}
          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Uptime Trend</h3>
                <p className="text-xs text-slate-500">Platform uptime over the last 30 days.</p>
              </div>
              <div className="relative">
                <select
                  value={uptimeTimeRange}
                  onChange={(e) => {
                    setUptimeTimeRange(e.target.value);
                    showToast(`Uptime time range set to ${e.target.value}`, "info");
                  }}
                  className="h-8 appearance-none rounded-lg border border-slate-200 bg-white pl-2.5 pr-7 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 focus:border-[#1a5cff] focus:outline-none cursor-pointer"
                >
                  <option value="Last 7 Days">Last 7 Days</option>
                  <option value="Last 30 Days">Last 30 Days</option>
                  <option value="Last 90 Days">Last 90 Days</option>
                  <option value="Year to Date">Year to Date</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            {/* SVG Chart Container */}
            <div className="mt-4 relative h-44 w-full">
              {/* Tooltip on top right point matching Screen 8 */}
              <div className="absolute right-3 top-1 z-10 rounded-md border border-slate-200 bg-white/95 px-2 py-1 shadow-sm text-right pointer-events-none">
                <div className="text-[10px] text-slate-400 leading-tight">{uptimeTrendData.label}</div>
                <div className="text-xs font-bold text-[#1a5cff] leading-tight">{uptimeTrendData.uptimeValue}</div>
              </div>

              {/* Y-axis labels & dashed grid */}
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none text-[10px] text-slate-400">
                <div className="flex items-center gap-2 border-b border-dashed border-slate-100 pb-0.5">
                  <span className="w-10 text-right">100%</span>
                  <div className="flex-1" />
                </div>
                <div className="flex items-center gap-2 border-b border-dashed border-slate-100 pb-0.5">
                  <span className="w-10 text-right">99.9%</span>
                  <div className="flex-1" />
                </div>
                <div className="flex items-center gap-2 border-b border-dashed border-slate-100 pb-0.5">
                  <span className="w-10 text-right">99.5%</span>
                  <div className="flex-1" />
                </div>
                <div className="flex items-center gap-2 border-b border-dashed border-slate-100 pb-0.5">
                  <span className="w-10 text-right">99.0%</span>
                  <div className="flex-1" />
                </div>
                <div className="flex items-center gap-2 border-b border-slate-200 pb-0.5">
                  <span className="w-10 text-right">98.0%</span>
                  <div className="flex-1" />
                </div>
              </div>

              {/* Interactive Smooth Curve SVG */}
              <div className="absolute inset-x-0 bottom-1 top-1 ml-12 pr-2">
                <svg className="h-full w-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 300 100">
                  <defs>
                    <linearGradient id="uptimeGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2563eb" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {/* Gradient Area Fill */}
                  <path
                    d={`M 0,${Math.round(100 - ((uptimeTrendData.points[0] - 98.0) / 2.0) * 90)} ${uptimeTrendData.points
                      .map((val, i) => {
                        const x = Math.round((i / (uptimeTrendData.points.length - 1)) * 300);
                        const y = Math.round(100 - ((val - 98.0) / 2.0) * 90);
                        return `L ${x},${y}`;
                      })
                      .join(" ")} L 300,100 L 0,100 Z`}
                    fill="url(#uptimeGradient)"
                    className="transition-all duration-300"
                  />

                  {/* Line Stroke */}
                  <path
                    d={`M 0,${Math.round(100 - ((uptimeTrendData.points[0] - 98.0) / 2.0) * 90)} ${uptimeTrendData.points
                      .map((val, i) => {
                        const x = Math.round((i / (uptimeTrendData.points.length - 1)) * 300);
                        const y = Math.round(100 - ((val - 98.0) / 2.0) * 90);
                        return `L ${x},${y}`;
                      })
                      .join(" ")}`}
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth="2.2"
                    className="transition-all duration-300"
                  />

                  {/* Data Points */}
                  {uptimeTrendData.points.map((val, i) => {
                    const x = Math.round((i / (uptimeTrendData.points.length - 1)) * 300);
                    const y = Math.round(100 - ((val - 98.0) / 2.0) * 90);
                    return (
                      <circle
                        key={i}
                        cx={x}
                        cy={y}
                        r="3"
                        fill="#2563eb"
                        stroke="#ffffff"
                        strokeWidth="1.5"
                        className="cursor-pointer hover:r-4 transition-all"
                      >
                        <title>{`Day ${i + 1}: ${val}%`}</title>
                      </circle>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* X-axis labels */}
            <div className="mt-2 ml-12 flex justify-between pr-2 text-[10px] text-slate-400">
              <span>Oct 1</span>
              <span>Oct 5</span>
              <span>Oct 10</span>
              <span>Oct 15</span>
              <span>Oct 20</span>
              <span>Oct 25</span>
              <span>Oct 31</span>
            </div>
          </div>

          {/* Card 2: System Load & Usage */}
          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">System Load & Usage</h3>
                <p className="text-xs text-slate-500">Real-time infrastructure resource utilization across all regions.</p>
              </div>
              <button
                type="button"
                onClick={() => setSystemLoadModalOpen(true)}
                className="text-xs font-semibold text-[#1a5cff] hover:underline whitespace-nowrap cursor-pointer"
              >
                View Details →
              </button>
            </div>

            {/* 5 mini tiles matching Screen 8 */}
            <div className="mt-4 grid grid-cols-5 gap-1.5">
              {/* Tile 1: CPU Usage */}
              <div className="rounded-xl border border-slate-100 bg-[#fbfcfe] p-2 min-w-0">
                <div className="flex items-center gap-1 text-blue-600 min-w-0">
                  <Cpu className="h-3 w-3 flex-none" />
                  <span className="text-[9.5px] font-semibold text-slate-500 whitespace-nowrap">CPU Usage</span>
                </div>
                <div className="mt-1.5 flex items-baseline justify-between">
                  <span className="text-base font-bold text-slate-900">42%</span>
                </div>
                <div className="mt-1 h-4 w-full">
                  <svg className="h-full w-full overflow-visible" viewBox="0 0 50 16" preserveAspectRatio="none">
                    <path d="M 0,8 Q 15,14 25,10 T 50,5" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </div>
                <div className="mt-0.5 flex items-center justify-end text-[9.5px] font-semibold text-emerald-600">
                  ↓ -8%
                </div>
              </div>

              {/* Tile 2: Memory Usage */}
              <div className="rounded-xl border border-slate-100 bg-[#fbfcfe] p-2 min-w-0">
                <div className="flex items-center gap-1 text-rose-500 min-w-0">
                  <HardDrive className="h-3 w-3 flex-none" />
                  <span className="text-[9.5px] font-semibold text-slate-500 whitespace-nowrap">Memory Usage</span>
                </div>
                <div className="mt-1.5 flex items-baseline justify-between">
                  <span className="text-base font-bold text-slate-900">68%</span>
                </div>
                <div className="mt-1 h-4 w-full">
                  <svg className="h-full w-full overflow-visible" viewBox="0 0 50 16" preserveAspectRatio="none">
                    <path d="M 0,13 Q 15,9 25,8 T 50,3" fill="none" stroke="#f43f5e" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </div>
                <div className="mt-0.5 flex items-center justify-end text-[9.5px] font-semibold text-rose-500">
                  ↑ +4%
                </div>
              </div>

              {/* Tile 3: Storage Usage */}
              <div className="rounded-xl border border-slate-100 bg-[#fbfcfe] p-2 min-w-0">
                <div className="flex items-center gap-1 text-sky-600 min-w-0">
                  <Database className="h-3 w-3 flex-none" />
                  <span className="text-[9.5px] font-semibold text-slate-500 whitespace-nowrap">Storage Usage</span>
                </div>
                <div className="mt-1.5 flex items-baseline justify-between">
                  <span className="text-base font-bold text-slate-900">56%</span>
                </div>
                <div className="mt-1 h-4 w-full">
                  <svg className="h-full w-full overflow-visible" viewBox="0 0 50 16" preserveAspectRatio="none">
                    <path d="M 0,5 Q 15,13 25,9 T 50,11" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </div>
                <div className="mt-0.5 flex items-center justify-end text-[9.5px] font-semibold text-emerald-600">
                  ↓ -2%
                </div>
              </div>

              {/* Tile 4: Queue Processing */}
              <div className="rounded-xl border border-slate-100 bg-[#fbfcfe] p-2 min-w-0">
                <div className="flex items-center gap-1 text-purple-600 min-w-0">
                  <Layers className="h-3 w-3 flex-none" />
                  <span className="text-[9px] font-semibold text-slate-500 whitespace-nowrap">Queue Proc...</span>
                </div>
                <div className="mt-1.5">
                  <span className="text-base font-bold text-slate-900 leading-none">1,240</span>
                  <span className="block text-[8.5px] text-slate-400">jobs/min</span>
                </div>
                <div className="mt-0.5 flex items-center justify-end text-[9.5px] font-semibold text-emerald-600">
                  ↑ +12%
                </div>
              </div>

              {/* Tile 5: Network Throughput */}
              <div className="rounded-xl border border-slate-100 bg-[#fbfcfe] p-2 min-w-0">
                <div className="flex items-center gap-1 text-blue-600 min-w-0">
                  <Share2 className="h-3 w-3 flex-none" />
                  <span className="text-[9px] font-semibold text-slate-500 whitespace-nowrap">Throughput</span>
                </div>
                <div className="mt-1.5 flex items-baseline justify-between">
                  <span className="text-sm font-bold text-slate-900 whitespace-nowrap">320 Mbps</span>
                </div>
                <div className="mt-0.5 flex items-center justify-end text-[9.5px] font-semibold text-emerald-600">
                  ↑ +8%
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Two Columns (Regional Infrastructure Left 58%, Active Incidents / Alerts Right 42%) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] items-start">
        {/* Table 1 (Left 58%): Regional Infrastructure */}
        <div className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div>
            <h3 className="text-base font-bold text-slate-900">Regional Infrastructure</h3>
            <p className="text-xs text-slate-500">Data center regions and their current health status.</p>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-t border-slate-100 bg-[#fbfcfe] text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pl-2 pr-3">Region</th>
                  <th className="py-2.5 px-3">Location</th>
                  <th className="py-2.5 px-3">Uptime</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Latency</th>
                  <th className="py-2.5 pl-3 pr-2 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {regions.map((reg) => (
                  <tr key={reg.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 pl-2 pr-3 font-semibold text-slate-900">
                      <div className="flex items-center gap-2">
                        {renderFlag(reg.code)}
                        <span>{reg.region}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-slate-500">{reg.location}</td>
                    <td className="py-3.5 px-3 font-semibold text-emerald-600">{reg.uptime}</td>
                    <td className="py-3.5 px-3">
                      {reg.status === "Healthy" ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Healthy
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                          Degraded
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-slate-600 font-medium">{reg.latency}</td>
                    <td className="py-3.5 pl-3 pr-2 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          const newLatency = Math.max(18, Math.round(reg.latencyMs * (0.9 + Math.random() * 0.2)));
                          setRegions((prev) =>
                            prev.map((r) => (r.id === reg.id ? { ...r, latency: `${newLatency} ms`, latencyMs: newLatency } : r))
                          );
                          showToast(`Pinged ${reg.region}: round-trip ${newLatency} ms`, "info");
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
                        title="Ping region"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Table 2 (Right 42%): Active Incidents / Alerts */}
        <div className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Active Incidents / Alerts</h3>
              <p className="text-xs text-slate-500">Current incidents and high-priority alerts.</p>
            </div>
            <button
              type="button"
              onClick={() => setIncidentsModalOpen(true)}
              className="text-xs font-semibold text-[#1a5cff] hover:underline whitespace-nowrap cursor-pointer"
            >
              View All →
            </button>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full table-fixed text-left">
              <colgroup>
                <col className="w-[66px]" />
                <col className="w-[112px]" />
                <col className="w-auto" />
                <col className="w-[88px]" />
                <col className="w-[92px]" />
              </colgroup>
              <thead>
                <tr className="border-b border-t border-slate-100 bg-[#fbfcfe] text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pl-1 pr-1.5">Severity</th>
                  <th className="py-2.5 px-1.5">Service</th>
                  <th className="py-2.5 px-2">Description</th>
                  <th className="py-2.5 px-2">Started</th>
                  <th className="py-2.5 pl-1 pr-1 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[11.5px] text-slate-700">
                {incidents.slice(0, 3).map((inc) => (
                  <tr
                    key={inc.id}
                    onClick={() => setSelectedIncident(inc)}
                    className="hover:bg-slate-50/70 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 pl-1 pr-1.5">
                      {inc.severity === "High" && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600">
                          <span className="h-2 w-2 rounded-full bg-rose-600 flex-none" />
                          High
                        </span>
                      )}
                      {inc.severity === "Medium" && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600">
                          <span className="h-2 w-2 rounded-full bg-amber-500 flex-none" />
                          Medium
                        </span>
                      )}
                      {inc.severity === "Low" && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600">
                          <span className="h-2 w-2 rounded-full bg-blue-500 flex-none" />
                          Low
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-1.5 font-semibold text-slate-900 truncate">{inc.service}</td>
                    <td className="py-2.5 px-1.5 text-slate-600 truncate">{inc.description}</td>
                    <td className="py-2.5 px-1 text-slate-500 text-[10.5px] whitespace-nowrap">{inc.started}</td>
                    <td className="py-2.5 pl-1 pr-1 text-right whitespace-nowrap">
                      {inc.status === "Investigating" && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUpdateIncidentStatus(inc.id, "Monitoring");
                          }}
                          className="rounded-md bg-rose-50 border border-rose-200/80 px-2 py-0.5 text-[10.5px] font-medium text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
                        >
                          Investigating
                        </button>
                      )}
                      {inc.status === "Monitoring" && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUpdateIncidentStatus(inc.id, "Resolved");
                          }}
                          className="rounded-md bg-amber-50 border border-amber-200/80 px-2 py-0.5 text-[10.5px] font-medium text-amber-700 hover:bg-amber-100 transition-colors cursor-pointer"
                        >
                          Monitoring
                        </button>
                      )}
                      {inc.status === "Open" && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUpdateIncidentStatus(inc.id, "Investigating");
                          }}
                          className="rounded-md bg-blue-50 border border-blue-200/80 px-2 py-0.5 text-[10.5px] font-medium text-blue-600 hover:bg-blue-100 transition-colors cursor-pointer"
                        >
                          Open
                        </button>
                      )}
                      {inc.status === "Resolved" && (
                        <span className="rounded-md bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 text-[10.5px] font-medium text-emerald-700">
                          Resolved
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Row 4: Three Columns (Scheduled Maintenance, Recent Infrastructure Events, Quick Actions) */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,0.72fr)]">
        {/* Col 1: Scheduled Maintenance */}
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Scheduled Maintenance</h3>
                <p className="text-xs text-slate-500">Upcoming maintenance windows.</p>
              </div>
              <button
                type="button"
                onClick={() => setMaintenanceModalOpen(true)}
                className="text-xs font-semibold text-[#1a5cff] hover:underline whitespace-nowrap cursor-pointer"
              >
                View All →
              </button>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full table-fixed text-left text-xs">
                <colgroup>
                  <col className="w-[96px]" />
                  <col className="w-[112px]" />
                  <col className="w-auto" />
                  <col className="w-[56px]" />
                </colgroup>
                <thead>
                  <tr className="border-b border-t border-slate-100 bg-[#fbfcfe] text-xs font-semibold text-slate-500">
                    <th className="py-2.5 pl-1 pr-1">Date & Time</th>
                    <th className="py-2.5 px-1">Service</th>
                    <th className="py-2.5 px-2">Description</th>
                    <th className="py-2.5 pl-2 pr-1 text-right">Impact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {maintenanceList.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 pl-1 pr-1 whitespace-nowrap text-[10.5px]">
                        <span className="font-semibold text-slate-900 block">{m.date}</span>
                        <span className="text-slate-400 block text-[9.5px]">{m.timeWindow}</span>
                      </td>
                      <td className="py-2.5 px-1 font-medium text-slate-800 truncate">{m.service}</td>
                      <td className="py-2.5 px-1 text-slate-500 text-[10.5px] truncate">{m.description}</td>
                      <td className="py-2.5 pl-1 pr-1 text-right whitespace-nowrap">
                        {m.impact === "Minimal" && (
                          <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 border border-emerald-100">
                            Minimal
                          </span>
                        )}
                        {m.impact === "Partial" && (
                          <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 border border-amber-100">
                            Partial
                          </span>
                        )}
                        {m.impact === "Full" && (
                          <span className="rounded-md bg-rose-50 px-1.5 py-0.5 text-[10px] font-medium text-rose-700 border border-rose-100">
                            Full
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Col 2: Recent Infrastructure Events */}
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Recent Infrastructure Events</h3>
                <p className="text-xs text-slate-500">Latest platform events and activities.</p>
              </div>
              <button
                type="button"
                onClick={() => setEventsModalOpen(true)}
                className="text-xs font-semibold text-[#1a5cff] hover:underline whitespace-nowrap cursor-pointer"
              >
                View All →
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {eventsList.slice(0, 5).map((evt) => (
                <div key={evt.id} className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex-none">
                      {evt.type === "success" && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </span>
                      )}
                      {evt.type === "info" && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                          <RefreshCw className="h-3.5 w-3.5" />
                        </span>
                      )}
                      {evt.type === "warning" && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-50 text-rose-500">
                          <AlertTriangle className="h-3.5 w-3.5" />
                        </span>
                      )}
                      {evt.type === "neutral" && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                          <DatabaseBackup className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate text-[11.5px]">
                        {evt.title} <span className="font-normal text-slate-500">— {evt.subtitle}</span>
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-400 whitespace-nowrap flex-none">{evt.timeAgo}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Col 3: Quick Actions */}
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Quick Actions</h3>
            <p className="text-xs text-slate-500">Common infrastructure management tasks.</p>

            <div className="mt-4 space-y-2.5">
              {/* Button 1: View Incident History */}
              <button
                type="button"
                onClick={() => setIncidentHistoryModalOpen(true)}
                className="w-full rounded-xl border border-slate-100 bg-[#fbfcfe] p-3 text-left hover:bg-slate-50 hover:border-slate-200 transition-all flex items-center justify-between group cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-blue-50 text-[#1a5cff] group-hover:bg-[#1a5cff] group-hover:text-white transition-colors">
                    <History className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">View Incident History</h4>
                    <p className="text-[11px] text-slate-500">Browse past incidents and resolutions</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-[#1a5cff] transition-colors" />
              </button>

              {/* Button 2: Open Monitoring Logs */}
              <button
                type="button"
                onClick={() => setMonitoringLogsModalOpen(true)}
                className="w-full rounded-xl border border-slate-100 bg-[#fbfcfe] p-3 text-left hover:bg-slate-50 hover:border-slate-200 transition-all flex items-center justify-between group cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-blue-50 text-[#1a5cff] group-hover:bg-[#1a5cff] group-hover:text-white transition-colors">
                    <FileText className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Open Monitoring Logs</h4>
                    <p className="text-[11px] text-slate-500">Access system and service logs</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-[#1a5cff] transition-colors" />
              </button>

              {/* Button 3: Create Support Session */}
              <button
                type="button"
                onClick={() => setSupportSessionModalOpen(true)}
                className="w-full rounded-xl border border-slate-100 bg-[#fbfcfe] p-3 text-left hover:bg-slate-50 hover:border-slate-200 transition-all flex items-center justify-between group cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-blue-50 text-[#1a5cff] group-hover:bg-[#1a5cff] group-hover:text-white transition-colors">
                    <Headset className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Create Support Session</h4>
                    <p className="text-[11px] text-slate-500">Get help from our support team</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-[#1a5cff] transition-colors" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* Interactive Modals */}
      {/* ========================================================================= */}

      {/* Modal 1: Service Status Details Modal */}
      {serviceDetailsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-3xl rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Core Services Health & Diagnostics</h3>
                <p className="text-xs text-slate-500">Comprehensive real-time metrics for all 18 platform microservices</p>
              </div>
              <button
                type="button"
                onClick={() => setServiceDetailsModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 max-h-96 overflow-y-auto space-y-2.5">
              {services.map((srv) => (
                <div
                  key={srv.id}
                  className="flex items-center justify-between p-3 rounded-xl border border-slate-100 hover:bg-slate-50/70"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-[#1a5cff]">
                      {renderServiceIcon(srv.iconName)}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">{srv.name}</p>
                      <p className="text-[11px] text-slate-500">Region: {srv.region} · Checked: {srv.lastChecked}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold text-slate-700">{srv.responseTime}</span>
                    <button
                      type="button"
                      onClick={() => handleRestartService(srv.id, srv.name)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      Restart
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRunDiagnostics(srv.id, srv.name)}
                      className="rounded-lg bg-[#1a5cff] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-blue-700 cursor-pointer"
                    >
                      Health Check
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setServiceDetailsModalOpen(false)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: System Load & Resource Utilization Modal */}
      {systemLoadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">System Load & Resource Metrics</h3>
                <p className="text-xs text-slate-500">Cluster utilization and node capacity distribution</p>
              </div>
              <button
                type="button"
                onClick={() => setSystemLoadModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-100 p-4 bg-slate-50/50">
                <span className="text-xs font-bold text-slate-700">Cluster Pod Allocation</span>
                <p className="text-2xl font-bold text-slate-900 mt-1">84 / 120 Pods</p>
                <p className="text-xs text-emerald-600 mt-0.5">30% reserve capacity available</p>
              </div>
              <div className="rounded-xl border border-slate-100 p-4 bg-slate-50/50">
                <span className="text-xs font-bold text-slate-700">Peak Request Rate</span>
                <p className="text-2xl font-bold text-slate-900 mt-1">14,200 req/s</p>
                <p className="text-xs text-emerald-600 mt-0.5">Handling comfortably under limit</p>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <div className="flex justify-between text-xs text-slate-600">
                <span>CPU Core Allocation (48 cores active)</span>
                <span className="font-bold">42%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-blue-600 rounded-full" style={{ width: "42%" }} />
              </div>
            </div>

            <div className="mt-3 space-y-2">
              <div className="flex justify-between text-xs text-slate-600">
                <span>RAM Allocation (128 GB allocated)</span>
                <span className="font-bold">68%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-rose-500 rounded-full" style={{ width: "68%" }} />
              </div>
            </div>

            <div className="mt-3 space-y-2">
              <div className="flex justify-between text-xs text-slate-600">
                <span>NVMe Storage Capacity (4.2 TB / 10 TB)</span>
                <span className="font-bold">56%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-sky-500 rounded-full" style={{ width: "56%" }} />
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSystemLoadModalOpen(false)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 3: Active Incidents List Modal */}
      {incidentsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-3xl rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">All Incidents & Service Alerts</h3>
                <p className="text-xs text-slate-500">Live operational alerts requiring triage or monitoring</p>
              </div>
              <button
                type="button"
                onClick={() => setIncidentsModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 max-h-96 overflow-y-auto">
              {incidents.map((inc) => (
                <div
                  key={inc.id}
                  className="rounded-xl border border-slate-100 p-4 hover:border-slate-200 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                            inc.severity === "High" && "bg-rose-50 text-rose-700",
                            inc.severity === "Medium" && "bg-amber-50 text-amber-700",
                            inc.severity === "Low" && "bg-blue-50 text-blue-700"
                          )}
                        >
                          {inc.severity} Severity
                        </span>
                        <span className="text-xs font-bold text-slate-900">{inc.service}</span>
                      </div>
                      <h4 className="mt-1 text-xs font-semibold text-slate-800">{inc.description}</h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">{inc.impactDetail}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleUpdateIncidentStatus(inc.id, "Investigating")}
                        className={cn(
                          "rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer border",
                          inc.status === "Investigating"
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                        )}
                      >
                        Investigating
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateIncidentStatus(inc.id, "Monitoring")}
                        className={cn(
                          "rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer border",
                          inc.status === "Monitoring"
                            ? "bg-amber-50 text-amber-700 border-amber-200"
                            : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                        )}
                      >
                        Monitoring
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateIncidentStatus(inc.id, "Resolved")}
                        className={cn(
                          "rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer border",
                          inc.status === "Resolved"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                        )}
                      >
                        Resolve
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setIncidentsModalOpen(false)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 4: Incident Detail / Investigation Modal */}
      {selectedIncident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase">Incident #{selectedIncident.id}</span>
                <h3 className="text-base font-bold text-slate-900">{selectedIncident.service}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedIncident(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div>
                <span className="font-semibold text-slate-500">Alert Title:</span>
                <p className="text-sm font-bold text-slate-900">{selectedIncident.description}</p>
              </div>

              <div>
                <span className="font-semibold text-slate-500">Root Cause / Impact:</span>
                <p className="text-slate-700 mt-0.5">{selectedIncident.impactDetail}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <span className="text-[11px] text-slate-400 block">Reported At</span>
                  <span className="font-semibold text-slate-800">{selectedIncident.started}</span>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <span className="text-[11px] text-slate-400 block">Assigned Engineer</span>
                  <span className="font-semibold text-slate-800">{selectedIncident.assignedTo}</span>
                </div>
              </div>

              <div className="pt-2">
                <span className="font-semibold text-slate-700 block mb-1.5">Update Incident Status:</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleUpdateIncidentStatus(selectedIncident.id, "Investigating")}
                    className={cn(
                      "flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border",
                      selectedIncident.status === "Investigating"
                        ? "bg-rose-50 text-rose-700 border-rose-300"
                        : "bg-white border-slate-200 text-slate-700"
                    )}
                  >
                    Investigating
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdateIncidentStatus(selectedIncident.id, "Monitoring")}
                    className={cn(
                      "flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border",
                      selectedIncident.status === "Monitoring"
                        ? "bg-amber-50 text-amber-700 border-amber-300"
                        : "bg-white border-slate-200 text-slate-700"
                    )}
                  >
                    Monitoring
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdateIncidentStatus(selectedIncident.id, "Resolved")}
                    className={cn(
                      "flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border",
                      selectedIncident.status === "Resolved"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                        : "bg-white border-slate-200 text-slate-700"
                    )}
                  >
                    Mark Resolved
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedIncident(null)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 5: Scheduled Maintenance Windows */}
      {maintenanceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Scheduled Maintenance Windows</h3>
                <p className="text-xs text-slate-500">Planned system updates, database patching, and storage expansions</p>
              </div>
              <button
                type="button"
                onClick={() => setMaintenanceModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {maintenanceList.map((m) => (
                <div key={m.id} className="p-3.5 rounded-xl border border-slate-100 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-900">{m.service}</span>
                      <span className="text-[11px] text-slate-500">· {m.description}</span>
                    </div>
                    <p className="text-xs text-[#1a5cff] font-semibold mt-1">
                      {m.date} ({m.timeWindow})
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                    {m.impact} Impact
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-between items-center">
              <button
                type="button"
                onClick={() => setPlanOpen(true)}
                className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                + Plan New Maintenance
              </button>
              <button
                type="button"
                onClick={() => setMaintenanceModalOpen(false)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 6: Recent Events Log */}
      {eventsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Infrastructure Event History</h3>
                <p className="text-xs text-slate-500">Chronological platform activities, auto-scaling, and failover logs</p>
              </div>
              <button
                type="button"
                onClick={() => setEventsModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 max-h-80 overflow-y-auto">
              {eventsList.map((evt) => (
                <div key={evt.id} className="p-3 rounded-xl border border-slate-100 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-slate-900">{evt.title}</p>
                    <p className="text-[11px] text-slate-500">{evt.subtitle}</p>
                  </div>
                  <span className="text-xs text-slate-400">{evt.timeAgo}</span>
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setEventsModalOpen(false)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 7: Incident History (Quick Action 1) */}
      {incidentHistoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-3xl rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Incident Resolution History</h3>
                <p className="text-xs text-slate-500">Historical operational issues, post-mortems, and mean-time-to-resolution (MTTR)</p>
              </div>
              <button
                type="button"
                onClick={() => setIncidentHistoryModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3 mb-4">
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-center">
                <span className="text-[11px] text-slate-500 block">Average MTTR</span>
                <span className="text-lg font-bold text-slate-900">14.2 mins</span>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-center">
                <span className="text-[11px] text-slate-500 block">30-Day SLA Attainment</span>
                <span className="text-lg font-bold text-emerald-600">99.98%</span>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-center">
                <span className="text-[11px] text-slate-500 block">Resolved Incidents</span>
                <span className="text-lg font-bold text-slate-900">24 Total</span>
              </div>
            </div>

            <div className="space-y-2.5 max-h-72 overflow-y-auto">
              <div className="p-3 rounded-xl border border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400">OCT 28, 2024 · RESOLVED IN 8 MINS</span>
                  <p className="text-xs font-bold text-slate-900">API Gateway TLS Handshake Timeout</p>
                  <p className="text-[11px] text-slate-500">Edge proxy worker restarted; root cause: memory leak in HTTP/2 multiplexer.</p>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  Resolved
                </span>
              </div>
              <div className="p-3 rounded-xl border border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400">OCT 22, 2024 · RESOLVED IN 19 MINS</span>
                  <p className="text-xs font-bold text-slate-900">Video Transcoding Queue Spike</p>
                  <p className="text-[11px] text-slate-500">Queue processing burst by 400%; autoscaled 6 additional worker nodes.</p>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  Resolved
                </span>
              </div>
              <div className="p-3 rounded-xl border border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400">OCT 14, 2024 · RESOLVED IN 12 MINS</span>
                  <p className="text-xs font-bold text-slate-900">Authentication Redis Cache Eviction</p>
                  <p className="text-[11px] text-slate-500">Session cache cluster memory upgraded from 16 GB to 32 GB.</p>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  Resolved
                </span>
              </div>
            </div>

            <div className="mt-5 flex justify-between items-center">
              <button
                type="button"
                onClick={handleExportIncidents}
                className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Export Incident Log
              </button>
              <button
                type="button"
                onClick={() => setIncidentHistoryModalOpen(false)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 8: Live Monitoring Logs (Quick Action 2) */}
      {monitoringLogsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-4xl rounded-2xl border border-slate-800 bg-[#0f172a] text-slate-100 p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Terminal className="h-5 w-5 text-emerald-400" />
                <div>
                  <h3 className="text-sm font-bold text-white">Live Cluster Monitoring Logs</h3>
                  <p className="text-xs text-slate-400">Streaming live container stdout/stderr across all active microservices</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setLogStreamPaused(!logStreamPaused)}
                  className="rounded-lg bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-300 hover:bg-slate-700 flex items-center gap-1.5 cursor-pointer"
                >
                  {logStreamPaused ? <Play className="h-3 w-3 text-emerald-400" /> : <Pause className="h-3 w-3 text-amber-400" />}
                  {logStreamPaused ? "Resume Stream" : "Pause Stream"}
                </button>
                <button
                  type="button"
                  onClick={() => setMonitoringLogsModalOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Filter controls */}
            <div className="mt-3 flex items-center gap-3 text-xs">
              <div className="flex rounded-lg bg-slate-800 p-0.5">
                {(["ALL", "INFO", "WARN", "ERROR"] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLogFilterLevel(lvl)}
                    className={cn(
                      "px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors",
                      logFilterLevel === lvl ? "bg-[#1a5cff] text-white" : "text-slate-400 hover:text-slate-200"
                    )}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="Filter logs by keyword or trace ID..."
                  value={logSearchQuery}
                  onChange={(e) => setLogSearchQuery(e.target.value)}
                  className="h-8 w-full rounded-lg bg-slate-800 border border-slate-700 pl-8 pr-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
                <Search className="h-3.5 w-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
              </div>
            </div>

            {/* Terminal Box */}
            <div className="mt-3 rounded-xl bg-[#090d16] border border-slate-800 p-4 font-mono text-[11px] h-72 overflow-y-auto space-y-1 text-slate-300">
              <p className="text-slate-500">[2024-10-31 10:24:18.102] [INFO] [api-gateway] Ingress traffic healthy. 14,210 req/s.</p>
              <p className="text-emerald-400">[2024-10-31 10:24:19.450] [INFO] [auth-service] JWT token rotation completed for tenant Acme Corp.</p>
              <p className="text-amber-400">[2024-10-31 10:24:20.118] [WARN] [db-cluster] Read replica replication delay exceeded 3000ms threshold.</p>
              <p className="text-rose-400">[2024-10-31 10:24:21.092] [ERROR] [learning-delivery] CloudFront origin buffer underrun detected on stream session #9412.</p>
              <p className="text-slate-500">[2024-10-31 10:24:22.845] [INFO] [analytics-engine] Kafka consumer group rebalanced across 12 partitions.</p>
              <p className="text-slate-500">[2024-10-31 10:24:23.210] [INFO] [file-storage] S3 multipart upload completed: course_module_video_4k.mp4 (1.8 GB).</p>
              <p className="text-emerald-400">[2024-10-31 10:24:24.018] [INFO] [k8s-autoscale] HPA scaled learning-delivery deployment from 4 to 7 replicas.</p>
              <p className="text-slate-500">[2024-10-31 10:24:25.592] [INFO] [notification-service] 3,420 email digest queue dispatched.</p>
            </div>

            <div className="mt-4 flex justify-between items-center">
              <span className="text-[11px] text-slate-500">Connected to Kubernetes cluster: prod-global-east-1</span>
              <button
                type="button"
                onClick={() => setMonitoringLogsModalOpen(false)}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                Close Logs
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Plan New Maintenance */}
      {planOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Plan New Maintenance</h3>
                <p className="text-xs text-slate-500">Schedule a maintenance window and the expected impact on tenants</p>
              </div>
              <button type="button" onClick={() => setPlanOpen(false)} aria-label="Close" className="rounded-lg p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handlePlanMaintenance} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Service</label>
                  <select value={planService} onChange={(e) => setPlanService(e.target.value)} className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs text-slate-800 focus:border-[#1a5cff] focus:outline-none cursor-pointer">
                    {["Database Cluster", "Learning Delivery", "API Gateway", "Authentication", "Analytics Engine", "File Storage"].map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Expected Impact</label>
                  <select value={planImpact} onChange={(e) => setPlanImpact(e.target.value as MaintenanceItem["impact"])} className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs text-slate-800 focus:border-[#1a5cff] focus:outline-none cursor-pointer">
                    <option value="Minimal">Minimal</option>
                    <option value="Partial">Partial</option>
                    <option value="Full">Full</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Date</label>
                  <input type="date" required value={planDate} onChange={(e) => setPlanDate(e.target.value)} className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs text-slate-900 focus:border-[#1a5cff] focus:outline-none" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Start</label>
                  <input type="time" required value={planStart} onChange={(e) => setPlanStart(e.target.value)} className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs text-slate-900 focus:border-[#1a5cff] focus:outline-none" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">End</label>
                  <input type="time" required value={planEnd} onChange={(e) => setPlanEnd(e.target.value)} className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs text-slate-900 focus:border-[#1a5cff] focus:outline-none" />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  required
                  placeholder="e.g. PostgreSQL minor version upgrade and index rebuild"
                  value={planDescription}
                  onChange={(e) => setPlanDescription(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-[#1a5cff] focus:outline-none resize-none"
                />
              </div>

              <div className="mt-5 flex justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setPlanOpen(false)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-sm cursor-pointer">
                  Schedule Maintenance
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 9: Create Support Session (Quick Action 3) */}
      {supportSessionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Create Infrastructure Support Session</h3>
                <p className="text-xs text-slate-500">Trigger on-call platform engineer support for critical system components</p>
              </div>
              <button
                type="button"
                onClick={() => setSupportSessionModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSupportSession} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Issue Subject / Topic</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Video CDN playback degradation in APAC"
                  value={supportTopic}
                  onChange={(e) => setSupportTopic(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-[#1a5cff] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Severity Level</label>
                  <select
                    value={supportSeverity}
                    onChange={(e) => setSupportSeverity(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs text-slate-800 focus:border-[#1a5cff] focus:outline-none cursor-pointer"
                  >
                    <option value="High">High (Immediate Paging)</option>
                    <option value="Medium">Medium (Within 1 Hour)</option>
                    <option value="Low">Low (General Query)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Affected Component</label>
                  <select
                    value={supportComponent}
                    onChange={(e) => setSupportComponent(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs text-slate-800 focus:border-[#1a5cff] focus:outline-none cursor-pointer"
                  >
                    <option value="Learning Delivery">Learning Delivery</option>
                    <option value="Database Cluster">Database Cluster</option>
                    <option value="API Gateway">API Gateway</option>
                    <option value="Authentication">Authentication</option>
                    <option value="Analytics Engine">Analytics Engine</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description & Reproduction Steps</label>
                <textarea
                  rows={3}
                  placeholder="Provide specific error codes, affected tenant orgs, or trace IDs..."
                  value={supportDescription}
                  onChange={(e) => setSupportDescription(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-[#1a5cff] focus:outline-none resize-none"
                />
              </div>

              <div className="mt-5 flex justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSupportSessionModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 shadow-sm cursor-pointer"
                >
                  Launch Support Session
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
