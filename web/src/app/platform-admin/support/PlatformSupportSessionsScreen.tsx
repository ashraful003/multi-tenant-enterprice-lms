"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import {
  Headphones,
  Video,
  Clock,
  AlertTriangle,
  Star,
  Search,
  Download,
  MoreHorizontal,
  ChevronDown,
  X,
  CheckCircle2,
  AlertCircle,
  Phone,
  Check,
  ArrowUpRight,
  ArrowDownRight,
  Mic,
  MicOff,
  VideoOff,
  Send,
  Share2,
  MessageSquare,
  PhoneOff,
  UserCheck,
  ExternalLink,
  ShieldAlert,
  FileText,
  Users,
  Upload,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHero } from "@/components/layout/PageHero";
import { cn } from "@/lib/utils";
import { combineStatus, usePlatformCollection } from "@/lib/usePlatformCollection";
import { PlatformDataState } from "@/components/platform-admin/PlatformDataState";
import {
  ORG_BENCHMARKS,
  type SessionIssueType,
  type SessionPriority,
  type SessionStatus,
  type SupportSession,
  type ActiveLiveCall,
  type PriorityQueueItem,
  type RecentSupportActivity,
  type AgentWorkload,
} from "@/lib/data/platform/support";

// =========================================================================
// Data Types
// =========================================================================
export function PlatformSupportSessionsScreen() {
  // Live State
  const [sessions, setSessions, sessionsStatus] = usePlatformCollection<SupportSession>("support.sessions");
  const [liveCalls, setLiveCalls, liveCallsStatus] = usePlatformCollection<ActiveLiveCall>("support.liveCalls");
  const [priorityQueue, , priorityQueueStatus] = usePlatformCollection<PriorityQueueItem>("support.priorityQueue");
  const [activity, setActivity, activityStatus] = usePlatformCollection<RecentSupportActivity>("support.activity");
  const [agents, setAgents, agentsStatus] = usePlatformCollection<AgentWorkload>("support.agents");
  const dataStatus = combineStatus(sessionsStatus, liveCallsStatus, priorityQueueStatus, activityStatus, agentsStatus);

  // Filters State
  const [searchQuery, setSearchQuery] = useState("");
  const [orgFilter, setOrgFilter] = useState("All Organizations");
  const [typeFilter, setTypeFilter] = useState("All Types");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [priorityFilter, setPriorityFilter] = useState("All Priority");

  // Secondary widget controls
  const [donutPeriod, setDonutPeriod] = useState("Last 30 days");
  const [performanceMetric, setPerformanceMetric] = useState("Response Time");

  // Interactive Modals State
  const [startSessionModalOpen, setStartSessionModalOpen] = useState(false);
  const [selectedSessionForDetails, setSelectedSessionForDetails] = useState<SupportSession | null>(null);
  const [activeCallStudio, setActiveCallStudio] = useState<ActiveLiveCall | null>(null);
  // live call controls (reset for every call)
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatDraft, setChatDraft] = useState("");
  const [chatMessages, setChatMessages] = useState<{ id: number; from: string; text: string }[]>([]);
  const [viewAllLiveModalOpen, setViewAllLiveModalOpen] = useState(false);
  const [viewAllPriorityModalOpen, setViewAllPriorityModalOpen] = useState(false);
  const [viewAllActivityModalOpen, setViewAllActivityModalOpen] = useState(false);
  const [viewAllAgentsModalOpen, setViewAllAgentsModalOpen] = useState(false);

  // Table row action dropdown
  const [actionMenuOpenId, setActionMenuOpenId] = useState<string | null>(null);
  const actionMenuRef = useRef<HTMLDivElement>(null);

  // Toast notifications
  const [toast, setToast] = useState<{ message: string; type: "success" | "info" | "warning" } | null>(null);
  const showToast = (message: string, type: "success" | "info" | "warning" = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 4500);
  };

  // every call starts with mic and camera on, no screen share and an empty chat
  useEffect(() => {
    setMicOn(true);
    setCamOn(true);
    setSharing(false);
    setChatOpen(false);
    setChatDraft("");
    setChatMessages([]);
  }, [activeCallStudio?.sessionId]);

  const sendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatDraft.trim();
    if (!text || !activeCallStudio) return;
    setChatMessages((prev) => [...prev, { id: Date.now(), from: activeCallStudio.agentName, text }]);
    setChatDraft("");
  };

  const setAgentAvailability = (agentId: string, availability: AgentWorkload["availability"]) => {
    const agent = agents.find((a) => a.id === agentId);
    setAgents((prev) => prev.map((a) => (a.id === agentId ? { ...a, availability } : a)));
    setActionMenuOpenId(null);
    if (agent) showToast(`${agent.name} is now ${availability}.`, "success");
  };

  // Close dropdown on click outside
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target as Node)) {
        setActionMenuOpenId(null);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  // =========================================================================
  // Reactive Filtering Logic
  // =========================================================================

  // 1. Filtered Support Sessions Table
  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      if (orgFilter !== "All Organizations" && s.organization !== orgFilter) return false;
      if (typeFilter !== "All Types" && s.issueType !== typeFilter) return false;
      if (statusFilter !== "All Status" && s.status !== statusFilter) return false;
      if (priorityFilter !== "All Priority" && s.priority !== priorityFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchId = s.id.toLowerCase().includes(q);
        const matchOrg = s.organization.toLowerCase().includes(q);
        const matchReq = s.requestor.toLowerCase().includes(q);
        const matchIssue = s.issueType.toLowerCase().includes(q);
        const matchAgent = s.assignedTo.toLowerCase().includes(q);
        if (!matchId && !matchOrg && !matchReq && !matchIssue && !matchAgent) return false;
      }

      return true;
    });
  }, [sessions, orgFilter, typeFilter, statusFilter, priorityFilter, searchQuery]);

  // 2. Computed Top Stat Cards based on filters
  const computedStats = useMemo(() => {
    const base = ORG_BENCHMARKS[orgFilter] || ORG_BENCHMARKS["All Organizations"];

    // Apply factor if specific type/priority/status filtered
    let factor = 1.0;
    if (typeFilter !== "All Types") factor *= 0.35;
    if (priorityFilter !== "All Priority") factor *= 0.4;
    if (statusFilter !== "All Status") factor *= 0.3;
    if (searchQuery.trim()) {
      factor *= Math.max(0.1, filteredSessions.length / Math.max(1, sessions.length));
    }

    let openTickets = Math.max(1, Math.round(base.openTickets * factor));
    let liveToday = Math.max(1, Math.round(base.liveToday * factor));
    let escalated = Math.max(0, Math.round(base.escalated * factor));
    let satResponses = Math.max(5, Math.round(base.satResponses * factor));

    if (statusFilter === "Open") {
      openTickets = Math.max(1, filteredSessions.length);
      escalated = 0;
      liveToday = 0;
    } else if (statusFilter === "Escalated") {
      escalated = Math.max(1, filteredSessions.length);
      openTickets = 0;
    } else if (statusFilter === "Resolved") {
      openTickets = 0;
      escalated = 0;
    }

    return {
      openTickets: {
        value: openTickets.toString(),
        delta: base.openTicketsDelta,
        note: "vs. last week",
      },
      liveSessionsToday: {
        value: liveToday.toString(),
        note: "Active support sessions",
      },
      avgResponseTime: {
        value: base.avgResponse,
        delta: base.avgResponseDelta,
        note: "vs. last week",
      },
      escalatedCases: {
        value: escalated.toString(),
        note: "Requires admin attention",
      },
      satisfactionScore: {
        value: base.satScore,
        note: `From ${satResponses} responses`,
      },
    };
  }, [orgFilter, typeFilter, statusFilter, priorityFilter, searchQuery, filteredSessions.length, sessions.length]);

  // 3. Computed Donut Overview data
  const computedDonut = useMemo(() => {
    const base = ORG_BENCHMARKS[orgFilter] || ORG_BENCHMARKS["All Organizations"];

    // Adjust for period
    let periodMultiplier = 1.0;
    if (donutPeriod === "Last 7 days") periodMultiplier = 0.32;
    if (donutPeriod === "Last 90 days") periodMultiplier = 2.85;
    if (donutPeriod === "Year to date") periodMultiplier = 7.4;

    let open = Math.round(base.openCount * periodMultiplier);
    let inProgress = Math.round(base.inProgressCount * periodMultiplier);
    let resolved = Math.round(base.resolvedCount * periodMultiplier);
    let escalated = Math.round(base.escalatedCount * periodMultiplier);
    let waiting = Math.round(base.waitingCount * periodMultiplier);

    // If status filter applied
    if (statusFilter === "Open") {
      inProgress = 0;
      resolved = 0;
      escalated = 0;
      waiting = 0;
    } else if (statusFilter === "In Progress") {
      open = 0;
      resolved = 0;
      escalated = 0;
      waiting = 0;
    } else if (statusFilter === "Resolved") {
      open = 0;
      inProgress = 0;
      escalated = 0;
      waiting = 0;
    } else if (statusFilter === "Escalated") {
      open = 0;
      inProgress = 0;
      resolved = 0;
      waiting = 0;
    } else if (statusFilter === "Waiting") {
      open = 0;
      inProgress = 0;
      resolved = 0;
      escalated = 0;
    }

    const total = Math.max(1, open + inProgress + resolved + escalated + waiting);

    const openPct = Math.round((open / total) * 100);
    const inProgressPct = Math.round((inProgress / total) * 100);
    const resolvedPct = Math.round((resolved / total) * 100);
    const escalatedPct = Math.round((escalated / total) * 100);
    const waitingPct = Math.max(0, 100 - (openPct + inProgressPct + resolvedPct + escalatedPct));

    return {
      total,
      slices: [
        { label: "Open", count: open, percent: openPct, color: "#3b82f6" },
        { label: "In Progress", count: inProgress, percent: inProgressPct, color: "#0ea5e9" },
        { label: "Resolved", count: resolved, percent: resolvedPct, color: "#22c55e" },
        { label: "Escalated", count: escalated, percent: escalatedPct, color: "#ef4444" },
        { label: "Waiting", count: waiting, percent: waitingPct, color: "#f59e0b" },
      ],
    };
  }, [orgFilter, donutPeriod, statusFilter]);

  // 4. Filtered Active Live Support
  const filteredLiveSupport = useMemo(() => {
    return liveCalls.filter((call) => {
      if (orgFilter !== "All Organizations" && call.organization !== orgFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const m1 = call.agentName.toLowerCase().includes(q);
        const m2 = call.organization.toLowerCase().includes(q);
        const m3 = call.requestorName.toLowerCase().includes(q);
        if (!m1 && !m2 && !m3) return false;
      }
      return true;
    });
  }, [liveCalls, orgFilter, searchQuery]);

  // 5. Filtered Priority Queue
  const filteredPriorityQueue = useMemo(() => {
    return priorityQueue.filter((item) => {
      if (orgFilter !== "All Organizations" && item.organization !== orgFilter) return false;
      if (priorityFilter !== "All Priority" && item.priority !== priorityFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const m1 = item.title.toLowerCase().includes(q);
        const m2 = item.organization.toLowerCase().includes(q);
        const m3 = item.requestor.toLowerCase().includes(q);
        if (!m1 && !m2 && !m3) return false;
      }
      return true;
    });
  }, [priorityQueue, orgFilter, priorityFilter, searchQuery]);

  // 6. Filtered Recent Activity
  const filteredActivity = useMemo(() => {
    return activity.filter((item) => {
      if (orgFilter !== "All Organizations" && item.organization !== orgFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const m1 = item.title.toLowerCase().includes(q);
        const m2 = item.subtitle.toLowerCase().includes(q);
        if (!m1 && !m2) return false;
      }
      return true;
    });
  }, [activity, orgFilter, searchQuery]);

  // 7. Filtered Agent Workload
  const filteredAgents = useMemo(() => {
    return agents.map((agent) => {
      let assigned = agent.assignedSessions;
      let resolved = agent.resolvedToday;

      if (orgFilter !== "All Organizations" && agent.organizationBreakdown) {
        assigned = agent.organizationBreakdown[orgFilter] || 1;
        resolved = Math.max(1, Math.round(assigned * 0.6));
      }

      return {
        ...agent,
        assignedSessions: assigned,
        resolvedToday: resolved,
      };
    });
  }, [agents, orgFilter]);

  // 8. Performance Line Chart Points
  const performanceChartData = useMemo(() => {
    const base = ORG_BENCHMARKS[orgFilter] || ORG_BENCHMARKS["All Organizations"];
    const days = ["Nov 10", "Nov 11", "Nov 12", "Nov 13", "Nov 14", "Nov 15", "Nov 16"];

    let multiplier = 1.0;
    if (performanceMetric === "Resolution Time") multiplier = 2.4;
    if (performanceMetric === "First Response Time") multiplier = 0.45;
    if (performanceMetric === "Ticket Volume") multiplier = 1.8;

    return days.map((day, i) => {
      const val = Math.round(base.perfSeries[i] * multiplier);
      return { day, value: val };
    });
  }, [orgFilter, performanceMetric]);

  // =========================================================================
  // User Actions
  // =========================================================================

  // Export CSV Action
  const handleExportCSV = () => {
    const headers = ["Session ID", "Organization", "Requestor", "Issue Type", "Assigned To", "Priority", "Status", "Last Update"];
    const rows = filteredSessions.map((s) => [
      `"${s.id}"`,
      `"${s.organization}"`,
      `"${s.requestor}"`,
      `"${s.issueType}"`,
      `"${s.assignedTo}"`,
      `"${s.priority}"`,
      `"${s.status}"`,
      `"${s.lastUpdate}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `support_sessions_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast(`Exported ${filteredSessions.length} support sessions to CSV file successfully!`, "success");
  };

  // Start new session form state
  const [newOrg, setNewOrg] = useState("Acme Corp");
  const [newRequestor, setNewRequestor] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newIssueType, setNewIssueType] = useState<SessionIssueType>("Login Issue");
  const [newPriority, setNewPriority] = useState<SessionPriority>("High");
  const [newAgent, setNewAgent] = useState("Sarah Khan");
  const [newDescription, setNewDescription] = useState("");

  const handleCreateSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRequestor.trim()) {
      showToast("Please enter the requestor name.", "warning");
      return;
    }

    const newId = `#SS-${Math.floor(1043 + Math.random() * 50)}`;
    const created: SupportSession = {
      id: newId,
      organization: newOrg,
      requestor: newRequestor.trim(),
      requestorEmail: newEmail.trim() || `${newRequestor.toLowerCase().replace(/\s+/g, ".")}@${newOrg.toLowerCase().replace(/\s+/g, "")}.com`,
      issueType: newIssueType,
      assignedTo: newAgent,
      priority: newPriority,
      status: "Open",
      lastUpdate: "Just now",
      description: newDescription.trim() || "Immediate live support session requested by platform admin.",
      createdAt: "Just now",
    };

    setSessions((prev) => [created, ...prev]);

    // Also add to live calls
    const newLiveCall: ActiveLiveCall = {
      id: `live-${Date.now()}`,
      sessionId: newId,
      agentName: newAgent,
      organization: newOrg,
      startedAgo: "Started just now",
      durationSeconds: 15,
      status: "connected",
      actionLabel: "Join",
      requestorName: newRequestor.trim(),
      issueType: newIssueType,
    };
    setLiveCalls((prev) => [newLiveCall, ...prev]);

    // Also add to activity feed
    setActivity((prev) => [
      {
        id: `act-${Date.now()}`,
        title: "Session started",
        subtitle: `${newRequestor.trim()} (${newOrg}) - ${newIssueType}`,
        timeAgo: "Just now",
        iconType: "video",
        organization: newOrg,
      },
      ...prev,
    ]);

    setStartSessionModalOpen(false);
    setNewRequestor("");
    setNewEmail("");
    setNewDescription("");

    showToast(`Support session ${newId} initialized and assigned to ${newAgent}!`, "success");

    // Launch live call studio
    setActiveCallStudio(newLiveCall);
  };

  // Change session status
  const handleChangeStatus = (sessionId: string, newStatus: SessionStatus) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, status: newStatus, lastUpdate: "Just now" } : s))
    );
    setActionMenuOpenId(null);
    showToast(`Session ${sessionId} status updated to "${newStatus}".`, "info");
  };

  // Reassign agent
  const handleReassignAgent = (sessionId: string, newAgentName: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, assignedTo: newAgentName, lastUpdate: "Just now" } : s))
    );
    setActionMenuOpenId(null);
    showToast(`Session ${sessionId} reassigned to ${newAgentName}.`, "info");
  };

  // Launch live call studio from session
  const handleLaunchCallFromSession = (session: SupportSession) => {
    const existingCall = liveCalls.find((c) => c.sessionId === session.id);
    if (existingCall) {
      setActiveCallStudio(existingCall);
    } else {
      const generatedCall: ActiveLiveCall = {
        id: `live-${Date.now()}`,
        sessionId: session.id,
        agentName: session.assignedTo,
        organization: session.organization,
        startedAgo: "Started just now",
        durationSeconds: 30,
        status: "connected",
        actionLabel: "Join",
        requestorName: session.requestor,
        issueType: session.issueType,
      };
      setLiveCalls((prev) => [generatedCall, ...prev]);
      setActiveCallStudio(generatedCall);
    }
    setActionMenuOpenId(null);
  };

  if (dataStatus !== "ready") {
    return (
      <AppShell
        screenLabel="Screen 11"
        searchPlaceholder="Search organizations, users, sessions, or anything..."
        navVariant="platform"
        showHeaderTitle={false}
        sidebarFooter={["Better learning for a brighter tomorrow.", "Proshikhon powers organizations to learn, grow and perform."]}
        user={{
          name: "Platform Admin",
          org: "Super Administrator",
          avatarUrl: "/images/niloy-avatar.png",
        }}
        notificationCount={8}
        showFooter={false}
      >
        <PlatformDataState status={dataStatus} />
      </AppShell>
    );
  }

  return (
    <AppShell
      screenLabel="Screen 11"
      searchPlaceholder="Search organizations, users, sessions, or anything..."
      navVariant="platform"
      showHeaderTitle={false}
      sidebarFooter={["Better learning for a brighter tomorrow.", "Proshikhon powers organizations to learn, grow and perform."]}
      user={{
        name: "Platform Admin",
        org: "Super Administrator",
        avatarUrl: "/images/niloy-avatar.png",
      }}
      notificationCount={8}
      showFooter={false}
    >
      {/* Toast Notification Container */}
      {toast && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xl animate-in fade-in slide-in-from-top-3 duration-200">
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

      {/* Page Hero Banner matching exact Screen 11 mock */}
      <PageHero
        breadcrumb="Platform Admin — Screen 11"
        heading="Support Sessions"
        description="Manage support calls, live sessions, escalations, and assistance requests across all organizations."
        sideTone="light"
        sideLines={["Responsive support.", "Stronger learning operations."]}
        sideDescription="People. Platforms. Progress. Together."
      />

      {/* Top 5 Stat Cards (Row 1) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {/* Card 1: Open Support Tickets */}
        <div className="flex items-center gap-3.5 rounded-2xl border border-slate-100 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Headphones className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500">Open Support Tickets</p>
            <div className="mt-1 flex items-baseline gap-1.5 flex-wrap">
              <span className="text-2xl font-bold text-slate-900 tracking-tight whitespace-nowrap">{computedStats.openTickets.value}</span>
              <span className="inline-flex items-center text-xs font-semibold text-emerald-600 whitespace-nowrap">
                <ArrowUpRight className="h-3.5 w-3.5 mr-0.5" />
                {computedStats.openTickets.delta}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">{computedStats.openTickets.note}</p>
          </div>
        </div>

        {/* Card 2: Live Sessions Today */}
        <div className="flex items-center gap-3.5 rounded-2xl border border-slate-100 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Video className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500">Live Sessions Today</p>
            <div className="mt-1 flex items-baseline">
              <span className="text-2xl font-bold text-slate-900 tracking-tight whitespace-nowrap">{computedStats.liveSessionsToday.value}</span>
            </div>
            <p className="text-[11px] text-slate-400">{computedStats.liveSessionsToday.note}</p>
          </div>
        </div>

        {/* Card 3: Avg Response Time */}
        <div className="flex items-center gap-3.5 rounded-2xl border border-slate-100 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Clock className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500">Avg Response Time</p>
            <div className="mt-1 flex items-baseline gap-1.5 flex-wrap">
              <span className="text-2xl font-bold text-slate-900 tracking-tight whitespace-nowrap">{computedStats.avgResponseTime.value}</span>
              <span className="inline-flex items-center text-xs font-semibold text-emerald-600 whitespace-nowrap">
                <ArrowDownRight className="h-3.5 w-3.5 mr-0.5" />
                {computedStats.avgResponseTime.delta}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">{computedStats.avgResponseTime.note}</p>
          </div>
        </div>

        {/* Card 4: Escalated Cases */}
        <div className="flex items-center gap-3.5 rounded-2xl border border-slate-100 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500">Escalated Cases</p>
            <div className="mt-1 flex items-baseline">
              <span className="text-2xl font-bold text-slate-900 tracking-tight whitespace-nowrap">{computedStats.escalatedCases.value}</span>
            </div>
            <p className="text-[11px] text-slate-400">{computedStats.escalatedCases.note}</p>
          </div>
        </div>

        {/* Card 5: Satisfaction Score */}
        <div className="flex items-center gap-3.5 rounded-2xl border border-slate-100 bg-white p-4 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
          <div className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-amber-50 text-amber-500">
            <Star className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500">Satisfaction Score</p>
            <div className="mt-1 flex items-baseline">
              <span className="text-2xl font-bold text-slate-900 tracking-tight whitespace-nowrap">{computedStats.satisfactionScore.value}</span>
            </div>
            <p className="text-[11px] text-slate-400">{computedStats.satisfactionScore.note}</p>
          </div>
        </div>
      </div>

      {/* Main Grid: Left Column (Table + Performance/Activity + Workload) & Right Column (Overview + Live + Priority Queue) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_360px]">
        {/* Left Column: Directory Table + Subgrid + Agent Workload */}
        <div className="min-w-0 flex flex-col gap-5">
          <div className="rounded-2xl border border-slate-100 bg-white p-4 sm:p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)] flex flex-col">
            {/* Header with Title and Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
              <h3 className="text-base font-bold text-[#0f1b3d]">Support Sessions</h3>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-slate-500" />
                  Export
                </button>
                <button
                  type="button"
                  onClick={() => setStartSessionModalOpen(true)}
                  className="flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors cursor-pointer"
                >
                  <Video className="h-3.5 w-3.5" />
                  Start Support Session
                </button>
              </div>
            </div>

            {/* Filter Bar: Single Row */}
            <div className="flex items-center gap-1.5 pb-4">
              {/* Search Input */}
              <div className="relative flex-1 min-w-[120px]">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search sessions, requestors, or issues..."
                  className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-2 text-[11px] text-slate-700 placeholder-slate-400 focus:border-blue-500 focus:outline-none"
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

              {/* Organization Filter */}
              <div className="relative flex-none">
                <select
                  value={orgFilter}
                  onChange={(e) => setOrgFilter(e.target.value)}
                  className="h-8 appearance-none rounded-lg border border-slate-200 bg-white py-1 pl-2 pr-5 text-[11px] font-medium text-slate-700 focus:border-blue-500 focus:outline-none cursor-pointer"
                >
                  <option value="All Organizations">All Organizations</option>
                  <option value="Acme Corp">Acme Corp</option>
                  <option value="GlobalTech">GlobalTech</option>
                  <option value="InnovateSoft">InnovateSoft</option>
                  <option value="BrightLearn">BrightLearn</option>
                  <option value="NextStep Ltd.">NextStep Ltd.</option>
                  <option value="CareWell Health">CareWell Health</option>
                  <option value="Apex Manufacturing">Apex Manufacturing</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-1 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
              </div>

              {/* Types Filter */}
              <div className="relative flex-none">
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="h-8 appearance-none rounded-lg border border-slate-200 bg-white py-1 pl-2 pr-5 text-[11px] font-medium text-slate-700 focus:border-blue-500 focus:outline-none cursor-pointer"
                >
                  <option value="All Types">All Types</option>
                  <option value="Login Issue">Login Issue</option>
                  <option value="Video Playback">Video Playback</option>
                  <option value="Course Upload">Course Upload</option>
                  <option value="Certificate Issue">Certificate Issue</option>
                  <option value="SSO Integration">SSO Integration</option>
                  <option value="Seat Mismatch">Seat Mismatch</option>
                  <option value="Platform Error">Platform Error</option>
                  <option value="Reporting Issue">Reporting Issue</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-1 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
              </div>

              {/* Status Filter */}
              <div className="relative flex-none">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-8 appearance-none rounded-lg border border-slate-200 bg-white py-1 pl-2 pr-5 text-[11px] font-medium text-slate-700 focus:border-blue-500 focus:outline-none cursor-pointer"
                >
                  <option value="All Status">All Status</option>
                  <option value="Open">Open</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Escalated">Escalated</option>
                  <option value="Waiting">Waiting</option>
                  <option value="Resolved">Resolved</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-1 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
              </div>

              {/* Priority Filter */}
              <div className="relative flex-none">
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="h-8 appearance-none rounded-lg border border-slate-200 bg-white py-1 pl-2 pr-5 text-[11px] font-medium text-slate-700 focus:border-blue-500 focus:outline-none cursor-pointer"
                >
                  <option value="All Priority">All Priority</option>
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-1 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
              </div>

              {/* Clear filters badge if any active */}
              {(orgFilter !== "All Organizations" ||
                typeFilter !== "All Types" ||
                statusFilter !== "All Status" ||
                priorityFilter !== "All Priority" ||
                searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setOrgFilter("All Organizations");
                    setTypeFilter("All Types");
                    setStatusFilter("All Status");
                    setPriorityFilter("All Priority");
                    setSearchQuery("");
                  }}
                  className="h-8 flex-none rounded-lg bg-slate-100 px-2 text-[10.5px] font-semibold text-slate-600 hover:bg-slate-200 cursor-pointer"
                  title="Reset filters"
                >
                  Reset
                </button>
              )}
            </div>

            {/* Support Sessions Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-100">
              <table className="w-full text-left text-[11px]">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                    <th className="py-2.5 pl-3 pr-1 whitespace-nowrap">Session ID</th>
                    <th className="py-2.5 px-1 whitespace-nowrap">Organization</th>
                    <th className="py-2.5 px-1 whitespace-nowrap">Requestor</th>
                    <th className="py-2.5 px-1 whitespace-nowrap">Issue Type</th>
                    <th className="py-2.5 px-1 whitespace-nowrap">Assigned To</th>
                    <th className="py-2.5 px-1 text-center whitespace-nowrap">Priority</th>
                    <th className="py-2.5 px-1 text-center whitespace-nowrap">Status</th>
                    <th className="py-2.5 px-1 whitespace-nowrap">Last Update</th>
                    <th className="py-2.5 pl-1 pr-3 text-center whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSessions.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-500">
                        No support sessions match the selected filters.
                      </td>
                    </tr>
                  ) : (
                    filteredSessions.map((session) => (
                      <tr key={session.id} className="hover:bg-slate-50/80 transition-colors">
                        {/* Session ID */}
                        <td className="py-2.5 pl-3 pr-1 font-medium text-slate-900 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedSessionForDetails(session)}
                            className="hover:text-blue-600 hover:underline font-semibold cursor-pointer"
                          >
                            {session.id}
                          </button>
                        </td>

                        {/* Organization */}
                        <td className="py-2.5 px-1 font-medium text-slate-800 whitespace-nowrap">{session.organization}</td>

                        {/* Requestor */}
                        <td className="py-2.5 px-1 text-slate-700 whitespace-nowrap">{session.requestor}</td>

                        {/* Issue Type */}
                        <td className="py-2.5 px-1 text-slate-700 whitespace-nowrap">{session.issueType}</td>

                        {/* Assigned To */}
                        <td className="py-2.5 px-1 text-slate-700 font-medium whitespace-nowrap">{session.assignedTo}</td>

                        {/* Priority Badge */}
                        <td className="py-2.5 px-1 text-center whitespace-nowrap">
                          {session.priority === "Critical" && (
                            <span className="inline-block rounded-full bg-rose-500 px-2 py-0.5 text-[9.5px] font-semibold text-white shadow-2xs">
                              Critical
                            </span>
                          )}
                          {session.priority === "High" && (
                            <span className="inline-block rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-[9.5px] font-semibold text-rose-600">
                              High
                            </span>
                          )}
                          {session.priority === "Medium" && (
                            <span className="inline-block rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[9.5px] font-semibold text-amber-600">
                              Medium
                            </span>
                          )}
                          {session.priority === "Low" && (
                            <span className="inline-block rounded-full bg-sky-50 border border-sky-200 px-2 py-0.5 text-[9.5px] font-semibold text-sky-600">
                              Low
                            </span>
                          )}
                        </td>

                        {/* Status Badge */}
                        <td className="py-2.5 px-1 text-center whitespace-nowrap">
                          {session.status === "Open" && (
                            <span className="inline-block rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[10px] font-semibold text-blue-600">
                              Open
                            </span>
                          )}
                          {session.status === "In Progress" && (
                            <span className="inline-block rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[10px] font-semibold text-blue-600">
                              In Progress
                            </span>
                          )}
                          {session.status === "Escalated" && (
                            <span className="inline-block rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-[10px] font-semibold text-rose-600">
                              Escalated
                            </span>
                          )}
                          {session.status === "Waiting" && (
                            <span className="inline-block rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[10px] font-semibold text-amber-600">
                              Waiting
                            </span>
                          )}
                          {session.status === "Resolved" && (
                            <span className="inline-block rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-600">
                              Resolved
                            </span>
                          )}
                        </td>

                        {/* Last Update */}
                        <td className="py-2.5 px-1 text-slate-500 whitespace-nowrap">{session.lastUpdate}</td>

                        {/* Actions Button */}
                        <td className="py-2.5 pl-1 pr-3 text-center relative whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              setActionMenuOpenId((curr) => (curr === session.id ? null : session.id))
                            }
                            className="inline-flex h-5 w-5 items-center justify-center rounded border border-slate-200 bg-white text-slate-400 hover:bg-slate-50 hover:text-slate-700 cursor-pointer"
                            aria-label="Actions"
                          >
                            <MoreHorizontal className="h-3 w-3" />
                          </button>

                          {/* Action Dropdown Menu */}
                          {actionMenuOpenId === session.id && (
                            <div
                              ref={actionMenuRef}
                              className="absolute right-4 top-8 z-30 w-44 rounded-xl border border-slate-100 bg-white py-1.5 shadow-xl text-left text-xs animate-in fade-in duration-100"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedSessionForDetails(session);
                                  setActionMenuOpenId(null);
                                }}
                                className="flex w-full items-center gap-2 px-3 py-1.5 text-slate-700 hover:bg-slate-50 hover:text-blue-600"
                              >
                                <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                                View Details
                              </button>
                              <button
                                type="button"
                                onClick={() => handleLaunchCallFromSession(session)}
                                className="flex w-full items-center gap-2 px-3 py-1.5 text-slate-700 hover:bg-slate-50 hover:text-blue-600"
                              >
                                <Video className="h-3.5 w-3.5 text-slate-400" />
                                Launch Live Call
                              </button>
                              <div className="my-1 border-t border-slate-100" />
                              <div className="px-3 py-1 text-[10px] font-bold uppercase text-slate-400">Change Status</div>
                              {(["Open", "In Progress", "Waiting", "Resolved", "Escalated"] as SessionStatus[]).map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => handleChangeStatus(session.id, st)}
                                  className={cn(
                                    "flex w-full items-center justify-between px-3 py-1 text-slate-600 hover:bg-slate-50",
                                    session.status === st && "font-bold text-blue-600"
                                  )}
                                >
                                  <span>{st}</span>
                                  {session.status === st && <Check className="h-3 w-3" />}
                                </button>
                              ))}
                              <div className="my-1 border-t border-slate-100" />
                              <div className="px-3 py-1 text-[10px] font-bold uppercase text-slate-400">Reassign Agent</div>
                              {["Sarah Khan", "Daniel Kim", "Aisha Rahman", "James Wilson"].map((agentName) => (
                                <button
                                  key={agentName}
                                  type="button"
                                  onClick={() => handleReassignAgent(session.id, agentName)}
                                  className={cn(
                                    "flex w-full items-center justify-between px-3 py-1 text-slate-600 hover:bg-slate-50",
                                    session.assignedTo === agentName && "font-bold text-blue-600"
                                  )}
                                >
                                  <span>{agentName}</span>
                                  {session.assignedTo === agentName && <Check className="h-3 w-3" />}
                                </button>
                              ))}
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

          {/* Subgrid: Session Performance (Left) & Recent Support Activity (Right) */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Card B1: Session Performance Chart */}
            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)] flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-1">
                  <h3 className="text-sm font-bold text-[#0f1b3d]">Session Performance</h3>
                  <div className="relative">
                    <select
                      value={performanceMetric}
                      onChange={(e) => setPerformanceMetric(e.target.value)}
                      className="appearance-none rounded-lg border border-slate-200 bg-white py-1 pl-2.5 pr-6 text-xs font-medium text-slate-700 focus:outline-none cursor-pointer"
                    >
                      <option value="Response Time">Response Time</option>
                      <option value="Resolution Time">Resolution Time</option>
                      <option value="First Response Time">First Response Time</option>
                      <option value="Ticket Volume">Ticket Volume</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>

                <p className="text-xs text-slate-400 mb-3">
                  Average {performanceMetric.toLowerCase()} (minutes) - Last 7 days
                </p>
              </div>

              {/* SVG Line / Area Chart with Grid and Y-Axis */}
              <div className="w-full">
                <div className="grid grid-cols-[20px_1fr] gap-2 items-center">
                  {/* Y Axis Labels */}
                  <div className="flex flex-col justify-between h-36 text-[10px] text-slate-400 text-right font-medium py-1">
                    <span>30</span>
                    <span>20</span>
                    <span>10</span>
                    <span>0</span>
                  </div>

                  {/* Chart SVG */}
                  <div className="relative h-36 w-full">
                    {/* Horizontal Grid Lines */}
                    <div className="absolute inset-0 flex flex-col justify-between pointer-events-none py-1">
                      <div className="border-b border-slate-100 w-full" />
                      <div className="border-b border-slate-100 w-full" />
                      <div className="border-b border-slate-100 w-full" />
                      <div className="border-b border-slate-200 w-full" />
                    </div>

                    <svg viewBox="0 0 600 130" preserveAspectRatio="none" className="h-full w-full relative z-10">
                      <defs>
                        <linearGradient id="supportChartGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.22" />
                          <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>

                      {/* Calculate coordinates for 7 points */}
                      {(() => {
                        const maxVal = 30;
                        const points = performanceChartData.map((d, index) => {
                          const x = 30 + index * 90;
                          const y = 125 - (Math.min(maxVal, d.value) / maxVal) * 115;
                          return { x, y, value: d.value };
                        });

                        // Generate Path String
                        const pathD = points.reduce((acc, p, i) => {
                          if (i === 0) return `M ${p.x} ${p.y}`;
                          return `${acc} L ${p.x} ${p.y}`;
                        }, "");

                        const areaD = `${pathD} L ${points[points.length - 1].x} 125 L ${points[0].x} 125 Z`;

                        return (
                          <>
                            {/* Gradient Fill Area */}
                            <path d={areaD} fill="url(#supportChartGradient)" />

                            {/* Line */}
                            <path d={pathD} fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

                            {/* Points */}
                            {points.map((p, i) => (
                              <g key={i}>
                                <circle cx={p.x} cy={p.y} r="4" fill="#2563eb" />
                                <circle cx={p.x} cy={p.y} r="2" fill="#ffffff" />
                              </g>
                            ))}
                          </>
                        );
                      })()}
                    </svg>
                  </div>
                </div>

                {/* X Axis Labels */}
                <div className="grid grid-cols-[20px_1fr] gap-2 pt-2">
                  <div />
                  <div className="flex justify-between px-3 text-[10.5px] text-slate-400 font-medium">
                    {performanceChartData.map((d) => (
                      <span key={d.day}>{d.day}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Card B2: Recent Support Activity */}
            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)] flex flex-col justify-between">
              <div className="flex items-center justify-between pb-3">
                <h3 className="text-sm font-bold text-[#0f1b3d]">Recent Support Activity</h3>
                <button
                  type="button"
                  onClick={() => setViewAllActivityModalOpen(true)}
                  className="text-xs font-semibold text-[#1a5cff] hover:underline cursor-pointer"
                >
                  View All
                </button>
              </div>

              <div className="space-y-4">
                {filteredActivity.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">No recent activity for this organization.</p>
                ) : (
                  filteredActivity.slice(0, 4).map((item) => (
                    <div key={item.id} className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        {/* Circle icon tone */}
                        {item.iconType === "video" && (
                          <div className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-blue-100 text-blue-600">
                            <Video className="h-4 w-4" />
                          </div>
                        )}
                        {item.iconType === "clock" && (
                          <div className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-amber-100 text-amber-600">
                            <Clock className="h-4 w-4" />
                          </div>
                        )}
                        {item.iconType === "check" && (
                          <div className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                            <Check className="h-4 w-4" />
                          </div>
                        )}
                        {item.iconType === "phone" && (
                          <div className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-purple-100 text-purple-600">
                            <Phone className="h-4 w-4" />
                          </div>
                        )}

                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 leading-tight">{item.title}</p>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">{item.subtitle}</p>
                        </div>
                      </div>

                      <span className="text-[11px] text-slate-400 flex-none">{item.timeAgo}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Row 3 in Left Column: Agent Workload Card */}
          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="flex items-center justify-between pb-4">
              <h3 className="text-sm font-bold text-[#0f1b3d]">Agent Workload</h3>
              <button
                type="button"
                onClick={() => setViewAllAgentsModalOpen(true)}
                className="text-xs font-semibold text-[#1a5cff] hover:underline cursor-pointer"
              >
                View All
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                    <th className="py-2.5 pl-4 pr-3">Agent</th>
                    <th className="py-2.5 px-3">Assigned Sessions</th>
                    <th className="py-2.5 px-3">Resolved Today</th>
                    <th className="py-2.5 px-3">Avg. Rating</th>
                    <th className="py-2.5 px-3">Availability</th>
                    <th className="py-2.5 pl-2 pr-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAgents.map((agent) => (
                    <tr key={agent.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Agent Profile */}
                      <td className="py-3 pl-4 pr-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={cn(
                              "flex h-7 w-7 flex-none items-center justify-center rounded-full text-xs font-bold",
                              agent.avatarBg,
                              agent.avatarText
                            )}
                          >
                            {agent.avatarInitials}
                          </div>
                          <span className="font-semibold text-slate-800">{agent.name}</span>
                        </div>
                      </td>

                      {/* Assigned Sessions */}
                      <td className="py-3 px-3 text-slate-700 font-medium">{agent.assignedSessions}</td>

                      {/* Resolved Today */}
                      <td className="py-3 px-3 text-slate-700 font-medium">{agent.resolvedToday}</td>

                      {/* Avg Rating */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1 font-semibold text-slate-800">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          <span>{agent.avgRating}</span>
                        </div>
                      </td>

                      {/* Availability */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              "h-2 w-2 rounded-full",
                              agent.availability === "Available" && "bg-emerald-500",
                              agent.availability === "On a call" && "bg-amber-500",
                              agent.availability === "Away" && "bg-slate-400"
                            )}
                          />
                          <span className="text-xs font-medium text-slate-700">{agent.availability}</span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="relative py-3 pl-2 pr-4 text-center">
                        <button
                          type="button"
                          onClick={() => setActionMenuOpenId(actionMenuOpenId === `agent:${agent.id}` ? null : `agent:${agent.id}`)}
                          className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 shadow-2xs cursor-pointer"
                          aria-label="Agent options"
                          aria-expanded={actionMenuOpenId === `agent:${agent.id}`}
                        >
                          <MoreHorizontal className="h-3.5 w-3.5" />
                        </button>
                        {actionMenuOpenId === `agent:${agent.id}` && (
                          <div
                            ref={actionMenuRef}
                            className="absolute right-4 top-8 z-30 w-44 rounded-xl border border-slate-100 bg-white py-1.5 shadow-xl text-left text-xs animate-in fade-in duration-100"
                          >
                            <div className="px-3 py-1 text-[10px] font-bold uppercase text-slate-400">Set Availability</div>
                            {(["Available", "On a call", "Away"] as AgentWorkload["availability"][]).map((av) => (
                              <button
                                key={av}
                                type="button"
                                onClick={() => setAgentAvailability(agent.id, av)}
                                className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-slate-700 hover:bg-slate-50 hover:text-blue-600"
                              >
                                {av}
                                {agent.availability === av && <Check className="h-3.5 w-3.5 text-blue-600" />}
                              </button>
                            ))}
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

        {/* Right Column: Cards R1, R2, R3 */}
        <div className="flex flex-col gap-5">
          {/* Card R1: Session Status Overview */}
          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="flex items-center justify-between pb-4">
              <h3 className="text-sm font-bold text-[#0f1b3d]">Session Status Overview</h3>
              <div className="relative">
                <select
                  value={donutPeriod}
                  onChange={(e) => setDonutPeriod(e.target.value)}
                  className="appearance-none rounded-lg border border-slate-200 bg-white py-1 pl-2.5 pr-6 text-xs font-medium text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="Last 30 days">Last 30 days</option>
                  <option value="Last 7 days">Last 7 days</option>
                  <option value="Last 90 days">Last 90 days</option>
                  <option value="Year to date">Year to date</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            {/* Donut Chart and Legend */}
            <div className="flex items-center gap-4">
              {/* SVG Donut */}
              <div className="relative h-36 w-36 flex-none">
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                  {/* Background track */}
                  <circle cx="50" cy="50" r="38" fill="none" stroke="#f1f5f9" strokeWidth="14" />
                  {/* Slices calculated from computedDonut */}
                  {(() => {
                    let accumulatedPercent = 0;
                    const circumference = 2 * Math.PI * 38; // ~238.76

                    return computedDonut.slices.map((slice) => {
                      if (slice.percent <= 0) return null;
                      const strokeDasharray = `${(slice.percent / 100) * circumference} ${circumference}`;
                      const strokeDashoffset = -((accumulatedPercent / 100) * circumference);
                      accumulatedPercent += slice.percent;

                      return (
                        <circle
                          key={slice.label}
                          cx="50"
                          cy="50"
                          r="38"
                          fill="none"
                          stroke={slice.color}
                          strokeWidth="14"
                          strokeDasharray={strokeDasharray}
                          strokeDashoffset={strokeDashoffset}
                          className="transition-all duration-500 ease-out"
                        />
                      );
                    });
                  })()}
                </svg>

                {/* Donut Center Label */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-xl font-bold tracking-tight text-slate-900 leading-none">
                    {computedDonut.total}
                  </span>
                  <span className="text-[10px] font-medium text-slate-400 mt-0.5">Total Sessions</span>
                </div>
              </div>

              {/* Donut Legend */}
              <div className="flex-1 space-y-1.5 text-xs">
                {computedDonut.slices.map((slice) => (
                  <div key={slice.label} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full flex-none" style={{ backgroundColor: slice.color }} />
                      <span className="text-slate-600 font-medium text-[11px]">{slice.label}</span>
                    </div>
                    <span className="font-semibold text-slate-800 text-[11px]">
                      {slice.count} ({slice.percent}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Card R2: Active Live Support */}
          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="flex items-center justify-between pb-3">
              <h3 className="text-sm font-bold text-[#0f1b3d]">Active Live Support</h3>
              <button
                type="button"
                onClick={() => setViewAllLiveModalOpen(true)}
                className="text-xs font-semibold text-[#1a5cff] hover:underline cursor-pointer"
              >
                View All
              </button>
            </div>

            <div className="space-y-3">
              {filteredLiveSupport.length === 0 ? (
                <p className="text-xs text-slate-500 py-3 text-center">No active live calls for this selection.</p>
              ) : (
                filteredLiveSupport.slice(0, 4).map((call) => (
                  <div key={call.id} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {/* Status indicator dot */}
                      <span
                        className={cn(
                          "h-2 w-2 rounded-full flex-none animate-pulse",
                          call.status === "connected" ? "bg-emerald-500" : "bg-amber-500"
                        )}
                      />
                      {/* Video square icon */}
                      <div className="flex h-7 w-7 flex-none items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                        <Video className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 leading-tight whitespace-nowrap">{call.agentName}</p>
                        <p className="truncate text-[11px] text-slate-400">{call.organization}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-none">
                      <span className="text-[11px] text-slate-400 whitespace-nowrap">{call.startedAgo}</span>
                      <button
                        type="button"
                        onClick={() => setActiveCallStudio(call)}
                        className="rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                      >
                        {call.actionLabel}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Card R3: Priority Queue */}
          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_1px_3px_rgba(15,27,61,0.04)]">
            <div className="flex items-center justify-between pb-3">
              <h3 className="text-sm font-bold text-[#0f1b3d]">Priority Queue</h3>
              <button
                type="button"
                onClick={() => setViewAllPriorityModalOpen(true)}
                className="text-xs font-semibold text-[#1a5cff] hover:underline cursor-pointer"
              >
                View All
              </button>
            </div>

            <div className="space-y-3">
              {filteredPriorityQueue.length === 0 ? (
                <p className="text-xs text-slate-500 py-3 text-center">No high priority tickets in queue.</p>
              ) : (
                filteredPriorityQueue.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      const matchSession = sessions.find((s) => s.id === item.sessionId);
                      if (matchSession) setSelectedSessionForDetails(matchSession);
                    }}
                    className="flex items-center justify-between gap-2.5 p-1 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {/* Exact Icon matching mock */}
                      {item.title.toLowerCase().includes("sso") || item.title.toLowerCase().includes("login") ? (
                        <AlertTriangle className="h-4 w-4 text-rose-500 flex-none" />
                      ) : item.title.toLowerCase().includes("certificate") ? (
                        <FileText className="h-4 w-4 text-amber-500 flex-none" />
                      ) : item.title.toLowerCase().includes("upload") ? (
                        <Upload className="h-4 w-4 text-amber-500 flex-none" />
                      ) : item.title.toLowerCase().includes("seat") ? (
                        <Users className="h-4 w-4 text-amber-500 flex-none" />
                      ) : item.title.toLowerCase().includes("playback") || item.title.toLowerCase().includes("video") ? (
                        <Video className="h-4 w-4 text-amber-500 flex-none" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-amber-500 flex-none" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-800 leading-tight">{item.title}</p>
                        <p className="truncate text-[11px] text-slate-400">
                          {item.organization} · {item.meta}
                        </p>
                      </div>
                    </div>

                    {/* Priority Badge */}
                    <div className="flex-none">
                      {item.priority === "Critical" && (
                        <span className="rounded-full bg-rose-500 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                          Critical
                        </span>
                      )}
                      {item.priority === "High" && (
                        <span className="rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-semibold text-rose-600">
                          High
                        </span>
                      )}
                      {item.priority === "Medium" && (
                        <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-600">
                          Medium
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* Interactive Modal 1: Start Support Session Modal */}
      {/* ========================================================================= */}
      {startSessionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <Video className="h-4 w-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Start Support Session</h3>
              </div>
              <button
                type="button"
                onClick={() => setStartSessionModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSession} className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Organization */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Organization *</label>
                  <select
                    value={newOrg}
                    onChange={(e) => setNewOrg(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 p-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="Acme Corp">Acme Corp</option>
                    <option value="GlobalTech">GlobalTech</option>
                    <option value="InnovateSoft">InnovateSoft</option>
                    <option value="BrightLearn">BrightLearn</option>
                    <option value="NextStep Ltd.">NextStep Ltd.</option>
                    <option value="CareWell Health">CareWell Health</option>
                    <option value="Apex Manufacturing">Apex Manufacturing</option>
                  </select>
                </div>

                {/* Assigned Agent */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Assigned Agent *</label>
                  <select
                    value={newAgent}
                    onChange={(e) => setNewAgent(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 p-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="Sarah Khan">Sarah Khan (Available)</option>
                    <option value="Daniel Kim">Daniel Kim (Available)</option>
                    <option value="Aisha Rahman">Aisha Rahman (On a call)</option>
                    <option value="James Wilson">James Wilson (Away)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Requestor Name */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Requestor Name *</label>
                  <input
                    type="text"
                    required
                    value={newRequestor}
                    onChange={(e) => setNewRequestor(e.target.value)}
                    placeholder="e.g. Michael Scott"
                    className="w-full rounded-lg border border-slate-200 p-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                {/* Requestor Email */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Requestor Email</label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="e.g. user@org.com"
                    className="w-full rounded-lg border border-slate-200 p-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Issue Type */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Issue Category *</label>
                  <select
                    value={newIssueType}
                    onChange={(e) => setNewIssueType(e.target.value as SessionIssueType)}
                    className="w-full rounded-lg border border-slate-200 p-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="Login Issue">Login Issue</option>
                    <option value="Video Playback">Video Playback</option>
                    <option value="Course Upload">Course Upload</option>
                    <option value="Certificate Issue">Certificate Issue</option>
                    <option value="SSO Integration">SSO Integration</option>
                    <option value="Seat Mismatch">Seat Mismatch</option>
                    <option value="Platform Error">Platform Error</option>
                    <option value="Reporting Issue">Reporting Issue</option>
                  </select>
                </div>

                {/* Priority */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Priority Level *</label>
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as SessionPriority)}
                    className="w-full rounded-lg border border-slate-200 p-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="Critical">Critical (Immediate SLA)</option>
                    <option value="High">High (&lt; 15 min)</option>
                    <option value="Medium">Medium (&lt; 1 hr)</option>
                    <option value="Low">Low (General Inquiry)</option>
                  </select>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Issue Description / Symptoms</label>
                <textarea
                  rows={3}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Detail the technical issue, error codes, and steps to reproduce..."
                  className="w-full rounded-lg border border-slate-200 p-2 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStartSessionModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 cursor-pointer"
                >
                  <Video className="h-3.5 w-3.5" />
                  Launch Session & Call Studio
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* Interactive Modal 2: Live Support Video Studio Call */}
      {/* ========================================================================= */}
      {activeCallStudio && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-4xl rounded-2xl bg-slate-900 text-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5 bg-slate-950">
              <div className="flex items-center gap-3">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-ping" />
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    Live Call: {activeCallStudio.sessionId} ({activeCallStudio.issueType})
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {activeCallStudio.organization} · Agent: {activeCallStudio.agentName} · Requestor:{" "}
                    {activeCallStudio.requestorName}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="rounded-md bg-slate-800 px-2.5 py-1 text-xs font-mono text-emerald-400 font-bold">
                  {Math.floor(activeCallStudio.durationSeconds / 60)}:
                  {String(activeCallStudio.durationSeconds % 60).padStart(2, "0")}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveCallStudio(null)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Video Canvas Simulation Area */}
            <div className="relative flex-1 bg-slate-950 p-6 flex flex-col items-center justify-center min-h-[360px] overflow-hidden">
              {/* Background stream grid effect */}
              <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] opacity-40" />

              {/* Main Participant Tile */}
              <div className="relative z-10 flex flex-col items-center justify-center rounded-2xl border border-slate-700 bg-slate-800/80 p-8 shadow-2xl text-center max-w-md w-full">
                <div className="h-20 w-20 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-2xl font-bold text-white shadow-xl mb-3">
                  {activeCallStudio.requestorName.slice(0, 2).toUpperCase()}
                </div>
                <h4 className="text-base font-bold text-white">{activeCallStudio.requestorName}</h4>
                <p className="text-xs text-blue-400 font-medium">{activeCallStudio.organization} · Customer Lead</p>

                {sharing && (
                  <span className="mt-3 rounded-full bg-blue-600/20 px-2.5 py-1 text-[10px] font-semibold text-blue-300">
                    You are sharing your screen
                  </span>
                )}

                {/* Simulated Audio Waveform */}
                <div className={cn("mt-4 flex items-center gap-1", !micOn && "opacity-30")}>
                  {[12, 24, 38, 20, 44, 28, 16, 32, 48, 22, 14, 30].map((h, i) => (
                    <span
                      key={i}
                      className={cn("w-1 rounded-full bg-emerald-400", micOn && "animate-pulse")}
                      style={{
                        height: `${h}px`,
                        animationDelay: `${i * 90}ms`,
                      }}
                    />
                  ))}
                </div>
                <span className={cn("mt-2 text-[10px] font-mono", micOn ? "text-emerald-400" : "text-rose-400")}>
                  {micOn ? "Audio Stream: 48kHz HD Active" : "Your microphone is muted"}
                </span>
              </div>

              {/* Agent Picture-in-Picture in Corner */}
              <div className="absolute bottom-5 right-5 z-20 flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-800/90 p-2.5 shadow-xl">
                <div className="h-10 w-10 rounded-full bg-blue-600 flex items-center justify-center text-xs font-bold text-white">
                  {activeCallStudio.agentName.slice(0, 2).toUpperCase()}
                </div>
                <div className="text-left text-xs">
                  <p className="font-semibold text-white">{activeCallStudio.agentName} (You)</p>
                  <p className={cn("text-[10px]", camOn ? "text-emerald-400" : "text-slate-400")}>{camOn ? "Broadcasting 1080p" : "Camera off"}</p>
                </div>
              </div>
            </div>

            {chatOpen && (
              <div className="border-t border-slate-800 bg-slate-900 px-6 py-3">
                <div className="max-h-32 space-y-1.5 overflow-y-auto text-xs">
                  {chatMessages.length === 0 ? (
                    <p className="text-slate-500">No messages yet. Messages you send appear here for everyone on the call.</p>
                  ) : (
                    chatMessages.map((m) => (
                      <p key={m.id}>
                        <span className="font-semibold text-blue-300">{m.from}:</span> <span className="text-slate-200">{m.text}</span>
                      </p>
                    ))
                  )}
                </div>
                <form onSubmit={sendChat} className="mt-2 flex items-center gap-2">
                  <input
                    value={chatDraft}
                    onChange={(e) => setChatDraft(e.target.value)}
                    placeholder="Type a message..."
                    aria-label="Chat message"
                    className="h-8 flex-1 rounded-lg border border-slate-700 bg-slate-800 px-3 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                  <button type="submit" disabled={!chatDraft.trim()} aria-label="Send message" className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer">
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>
              </div>
            )}

            {/* Bottom Call Controls Toolbar */}
            <div className="flex items-center justify-between border-t border-slate-800 px-6 py-4 bg-slate-950">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <ShieldAlert className="h-4 w-4 text-emerald-500" />
                <span>End-to-End Encrypted Live Support</span>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMicOn((v) => !v)}
                  aria-pressed={!micOn}
                  className={micOn ? "flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer" : "flex h-10 w-10 items-center justify-center rounded-full bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"}
                  title={micOn ? "Mute" : "Unmute"}
                >
                  {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setCamOn((v) => !v)}
                  aria-pressed={!camOn}
                  className={camOn ? "flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer" : "flex h-10 w-10 items-center justify-center rounded-full bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"}
                  title={camOn ? "Turn camera off" : "Turn camera on"}
                >
                  {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setSharing((v) => !v)}
                  aria-pressed={sharing}
                  className={sharing ? "flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-white hover:bg-blue-700 cursor-pointer" : "flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer"}
                  title={sharing ? "Stop sharing" : "Share Screen"}
                >
                  <Share2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setChatOpen((v) => !v)}
                  aria-pressed={chatOpen}
                  className={chatOpen ? "flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-white hover:bg-blue-700 cursor-pointer" : "flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer"}
                  title={chatOpen ? "Hide chat" : "Live Chat"}
                >
                  <MessageSquare className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCallStudio(null);
                    showToast(`Support session call concluded.`, "info");
                  }}
                  className="flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer shadow-lg"
                >
                  <PhoneOff className="h-4 w-4" />
                  End Call
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* Interactive Modal 3: Session Details Modal */}
      {/* ========================================================================= */}
      {selectedSessionForDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="rounded-lg bg-blue-50 px-2 py-1 font-mono text-xs font-bold text-blue-700">
                  {selectedSessionForDetails.id}
                </span>
                <h3 className="text-base font-bold text-slate-900">{selectedSessionForDetails.issueType}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSessionForDetails(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              {/* Meta Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400">Organization</p>
                  <p className="font-semibold text-slate-800 mt-0.5">{selectedSessionForDetails.organization}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400">Requestor</p>
                  <p className="font-semibold text-slate-800 mt-0.5">{selectedSessionForDetails.requestor}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400">Priority</p>
                  <p className="font-semibold text-slate-800 mt-0.5">{selectedSessionForDetails.priority}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400">Status</p>
                  <p className="font-semibold text-blue-600 mt-0.5">{selectedSessionForDetails.status}</p>
                </div>
              </div>

              {/* Description */}
              <div>
                <h4 className="font-bold text-slate-800 mb-1">Issue Details & Technical Notes:</h4>
                <div className="rounded-lg border border-slate-200 bg-white p-3 text-slate-700 leading-relaxed">
                  {selectedSessionForDetails.description || "Customer reported unexpected platform behavior."}
                </div>
              </div>

              {/* Assigned Agent Card */}
              <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3 bg-white">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs">
                    {selectedSessionForDetails.assignedTo.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">{selectedSessionForDetails.assignedTo}</p>
                    <p className="text-[11px] text-slate-400">Assigned Platform Support Specialist</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    handleLaunchCallFromSession(selectedSessionForDetails);
                    setSelectedSessionForDetails(null);
                  }}
                  className="flex items-center gap-1.5 rounded-lg bg-[#1a5cff] px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                >
                  <Video className="h-3.5 w-3.5" />
                  Connect Call
                </button>
              </div>

              {/* Quick Status Toggles */}
              <div>
                <p className="font-semibold text-slate-700 mb-1.5">Update Ticket Status:</p>
                <div className="flex flex-wrap gap-2">
                  {(["Open", "In Progress", "Waiting", "Resolved", "Escalated"] as SessionStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        handleChangeStatus(selectedSessionForDetails.id, st);
                        setSelectedSessionForDetails((prev) => (prev ? { ...prev, status: st } : null));
                      }}
                      className={cn(
                        "rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors",
                        selectedSessionForDetails.status === st
                          ? "border-blue-600 bg-blue-50 text-blue-700 font-bold"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      )}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setSelectedSessionForDetails(null)}
                className="rounded-lg border border-slate-200 px-4 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* Interactive Modal 4: View All Active Live Support */}
      {/* ========================================================================= */}
      {viewAllLiveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-200 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <Video className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">All Active Live Support Calls</h3>
                  <p className="text-[11px] text-slate-400">Real-time sessions connected across tenants</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewAllLiveModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="my-4 divide-y divide-slate-100 overflow-y-auto flex-1">
              {liveCalls.map((call) => (
                <div key={call.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "h-2.5 w-2.5 rounded-full flex-none animate-pulse",
                        call.status === "connected" ? "bg-emerald-500" : "bg-amber-500"
                      )}
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        {call.agentName} · <span className="font-normal text-slate-500">{call.organization}</span>
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Customer: {call.requestorName} ({call.issueType}) · {call.startedAgo}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setViewAllLiveModalOpen(false);
                      setActiveCallStudio(call);
                    }}
                    className="rounded-lg bg-blue-50 border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition-colors cursor-pointer"
                  >
                    Join Call
                  </button>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-100 pt-3 text-right">
              <button
                type="button"
                onClick={() => setViewAllLiveModalOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* Interactive Modal 5: View All Priority Queue */}
      {/* ========================================================================= */}
      {viewAllPriorityModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-200 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                  <AlertTriangle className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Full Priority Escalation Queue</h3>
                  <p className="text-[11px] text-slate-400">Filtered by urgent SLA commitments</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewAllPriorityModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="my-4 divide-y divide-slate-100 overflow-y-auto flex-1">
              {priorityQueue.map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {item.priority === "Critical" ? (
                      <AlertTriangle className="h-5 w-5 text-rose-500 flex-none" />
                    ) : (
                      <AlertCircle className="h-5 w-5 text-amber-500 flex-none" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{item.title}</p>
                      <p className="text-[11px] text-slate-500">
                        {item.organization} · Requestor: {item.requestor} · {item.meta}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                        item.priority === "Critical" ? "bg-rose-500 text-white" : "bg-amber-100 text-amber-700"
                      )}
                    >
                      {item.priority}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const m = sessions.find((s) => s.id === item.sessionId);
                        if (m) {
                          setViewAllPriorityModalOpen(false);
                          setSelectedSessionForDetails(m);
                        }
                      }}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Review
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-100 pt-3 text-right">
              <button
                type="button"
                onClick={() => setViewAllPriorityModalOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* Interactive Modal 6: View All Recent Activity */}
      {/* ========================================================================= */}
      {viewAllActivityModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-200 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <Clock className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Recent Support Activity Audit Log</h3>
                  <p className="text-[11px] text-slate-400">Full audit trail of support incidents and changes</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewAllActivityModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="my-4 divide-y divide-slate-100 overflow-y-auto flex-1 space-y-2">
              {activity.map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-slate-800">{item.title}</p>
                    <p className="text-[11px] text-slate-500">{item.subtitle}</p>
                  </div>
                  <span className="text-[11px] text-slate-400">{item.timeAgo}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-100 pt-3 text-right">
              <button
                type="button"
                onClick={() => setViewAllActivityModalOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* Interactive Modal 7: View All Agent Workload */}
      {/* ========================================================================= */}
      {viewAllAgentsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-200 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <UserCheck className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Support Operations Team Workload</h3>
                  <p className="text-[11px] text-slate-400">Agent capacity, active cases, and ratings</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewAllAgentsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="my-4 divide-y divide-slate-100 overflow-y-auto flex-1">
              {agents.map((agent) => (
                <div key={agent.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold",
                        agent.avatarBg,
                        agent.avatarText
                      )}
                    >
                      {agent.avatarInitials}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">{agent.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {agent.assignedSessions} assigned · {agent.resolvedToday} resolved today · Rating: ★ {agent.avgRating}
                      </p>
                    </div>
                  </div>

                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-xs font-medium",
                      agent.availability === "Available" && "bg-emerald-100 text-emerald-700",
                      agent.availability === "On a call" && "bg-amber-100 text-amber-700",
                      agent.availability === "Away" && "bg-slate-100 text-slate-600"
                    )}
                  >
                    {agent.availability}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-100 pt-3 text-right">
              <button
                type="button"
                onClick={() => setViewAllAgentsModalOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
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
