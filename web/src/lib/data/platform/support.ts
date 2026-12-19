// Platform Admin — Screen 11 (Support Sessions)
// Seed data for the local server store (see lib/server/platformSeeds.ts).

export type SessionIssueType =
  | "Login Issue"
  | "Video Playback"
  | "Course Upload"
  | "Certificate Issue"
  | "SSO Integration"
  | "Seat Mismatch"
  | "Platform Error"
  | "Reporting Issue";

export type SessionPriority = "Critical" | "High" | "Medium" | "Low";
export type SessionStatus = "Open" | "In Progress" | "Escalated" | "Waiting" | "Resolved";

export interface SupportSession {
  id: string;
  organization: string;
  requestor: string;
  requestorEmail?: string;
  issueType: SessionIssueType;
  assignedTo: string;
  priority: SessionPriority;
  status: SessionStatus;
  lastUpdate: string;
  description?: string;
  createdAt?: string;
}

export interface ActiveLiveCall {
  id: string;
  sessionId: string;
  agentName: string;
  organization: string;
  startedAgo: string;
  durationSeconds: number;
  status: "connected" | "waiting";
  actionLabel: "Join" | "View";
  requestorName: string;
  issueType: string;
}

export interface PriorityQueueItem {
  id: string;
  sessionId: string;
  title: string;
  organization: string;
  meta: string;
  priority: SessionPriority;
  requestor: string;
}

export interface RecentSupportActivity {
  id: string;
  title: string;
  subtitle: string;
  timeAgo: string;
  iconType: "video" | "clock" | "check" | "phone";
  organization: string;
}

export interface AgentWorkload {
  id: string;
  name: string;
  avatarInitials: string;
  avatarBg: string;
  avatarText: string;
  assignedSessions: number;
  resolvedToday: number;
  avgRating: number;
  availability: "Available" | "On a call" | "Away";
  organizationBreakdown?: Record<string, number>;
}

// =========================================================================
// Seed Data matching exact mock media_1790879478547.jpg
// =========================================================================
export const INITIAL_SESSIONS: SupportSession[] = [
  {
    id: "#SS-1042",
    organization: "Acme Corp",
    requestor: "John Smith",
    requestorEmail: "john.smith@acmecorp.com",
    issueType: "Login Issue",
    assignedTo: "Sarah Khan",
    priority: "High",
    status: "Open",
    lastUpdate: "10 min ago",
    description: "User unable to authenticate via SAML single sign-on redirect loop on enterprise portal.",
    createdAt: "Today at 10:20 AM",
  },
  {
    id: "#SS-1041",
    organization: "GlobalTech",
    requestor: "Priya Sharma",
    requestorEmail: "priya.s@globaltech.io",
    issueType: "Video Playback",
    assignedTo: "Daniel Kim",
    priority: "Medium",
    status: "In Progress",
    lastUpdate: "28 min ago",
    description: "4K lecture videos stuttering on Safari iOS devices across regional cohort.",
    createdAt: "Today at 10:02 AM",
  },
  {
    id: "#SS-1040",
    organization: "InnovateSoft",
    requestor: "Michael Chen",
    requestorEmail: "mchen@innovatesoft.org",
    issueType: "Course Upload",
    assignedTo: "Aisha Rahman",
    priority: "High",
    status: "Escalated",
    lastUpdate: "1 hour ago",
    description: "SCORM package fails manifest validation at 98% upload progress with S3 403 error.",
    createdAt: "Today at 09:30 AM",
  },
  {
    id: "#SS-1039",
    organization: "BrightLearn",
    requestor: "Emily Davis",
    requestorEmail: "emily.davis@brightlearn.edu",
    issueType: "Certificate Issue",
    assignedTo: "James Wilson",
    priority: "Medium",
    status: "Waiting",
    lastUpdate: "2 hours ago",
    description: "Graduation certificate PDF generator rendering blank student name placeholders.",
    createdAt: "Today at 08:30 AM",
  },
  {
    id: "#SS-1038",
    organization: "NextStep Ltd.",
    requestor: "Ahmed Rahman",
    requestorEmail: "ahmed.r@nextstep.com",
    issueType: "SSO Integration",
    assignedTo: "Sarah Khan",
    priority: "Critical",
    status: "In Progress",
    lastUpdate: "2 hours ago",
    description: "Okta metadata certificate expired, blocking all 1,400 active learners from platform login.",
    createdAt: "Today at 08:25 AM",
  },
  {
    id: "#SS-1037",
    organization: "CareWell Health",
    requestor: "Lisa Martinez",
    requestorEmail: "lisa.m@carewellhealth.org",
    issueType: "Seat Mismatch",
    assignedTo: "Daniel Kim",
    priority: "Medium",
    status: "Open",
    lastUpdate: "3 hours ago",
    description: "Purchased 250 enterprise seats but workspace dashboard shows license cap at 200.",
    createdAt: "Today at 07:30 AM",
  },
  {
    id: "#SS-1036",
    organization: "Apex Manufacturing",
    requestor: "Robert Wilson",
    requestorEmail: "rwilson@apexmanufacturing.com",
    issueType: "Platform Error",
    assignedTo: "Aisha Rahman",
    priority: "High",
    status: "Resolved",
    lastUpdate: "4 hours ago",
    description: "500 Internal server error when exporting quarterly completion CSV compliance logs.",
    createdAt: "Today at 06:30 AM",
  },
  {
    id: "#SS-1035",
    organization: "GlobalTech",
    requestor: "Sophia Lee",
    requestorEmail: "sophia.lee@globaltech.io",
    issueType: "Reporting Issue",
    assignedTo: "James Wilson",
    priority: "Low",
    status: "Resolved",
    lastUpdate: "6 hours ago",
    description: "Custom date filter on tenant learner engagement dashboard shows UTC offset discrepancy.",
    createdAt: "Today at 04:30 AM",
  },
];

export const INITIAL_LIVE_CALLS: ActiveLiveCall[] = [
  {
    id: "live-1",
    sessionId: "#SS-1042",
    agentName: "Sarah Khan",
    organization: "Acme Corp",
    startedAgo: "Started 12 min ago",
    durationSeconds: 720,
    status: "connected",
    actionLabel: "Join",
    requestorName: "John Smith",
    issueType: "Login Issue",
  },
  {
    id: "live-2",
    sessionId: "#SS-1041",
    agentName: "Daniel Kim",
    organization: "GlobalTech",
    startedAgo: "Started 18 min ago",
    durationSeconds: 1080,
    status: "connected",
    actionLabel: "Join",
    requestorName: "Priya Sharma",
    issueType: "Video Playback",
  },
  {
    id: "live-3",
    sessionId: "#SS-1038",
    agentName: "Aisha Rahman",
    organization: "NextStep Ltd.",
    startedAgo: "Started 27 min ago",
    durationSeconds: 1620,
    status: "connected",
    actionLabel: "Join",
    requestorName: "Ahmed Rahman",
    issueType: "SSO Integration",
  },
  {
    id: "live-4",
    sessionId: "#SS-1039",
    agentName: "James Wilson",
    organization: "BrightLearn",
    startedAgo: "Started 41 min ago",
    durationSeconds: 2460,
    status: "waiting",
    actionLabel: "View",
    requestorName: "Emily Davis",
    issueType: "Certificate Issue",
  },
];

export const INITIAL_PRIORITY_QUEUE: PriorityQueueItem[] = [
  {
    id: "pq-1",
    sessionId: "#SS-1038",
    title: "SSO login failure",
    organization: "Acme Corp",
    meta: "Reported 12 min ago",
    priority: "Critical",
    requestor: "John Smith",
  },
  {
    id: "pq-2",
    sessionId: "#SS-1039",
    title: "Certificate generation issue",
    organization: "BrightLearn",
    meta: "Reported 28 min ago",
    priority: "High",
    requestor: "Emily Davis",
  },
  {
    id: "pq-3",
    sessionId: "#SS-1040",
    title: "Course upload error",
    organization: "InnovateSoft",
    meta: "Reported 1 hour ago",
    priority: "High",
    requestor: "Michael Chen",
  },
  {
    id: "pq-4",
    sessionId: "#SS-1037",
    title: "Seat count mismatch",
    organization: "CareWell Health",
    meta: "Reported 2 hours ago",
    priority: "Medium",
    requestor: "Lisa Martinez",
  },
  {
    id: "pq-5",
    sessionId: "#SS-1041",
    title: "Video playback problem",
    organization: "GlobalTech",
    meta: "Reported 3 hours ago",
    priority: "Medium",
    requestor: "Priya Sharma",
  },
];

export const INITIAL_ACTIVITY: RecentSupportActivity[] = [
  {
    id: "act-1",
    title: "Session started",
    subtitle: "John Smith (Acme Corp) - Login Issue",
    timeAgo: "10 min ago",
    iconType: "video",
    organization: "Acme Corp",
  },
  {
    id: "act-2",
    title: "Escalation created",
    subtitle: "Michael Chen (InnovateSoft) - Course Upload",
    timeAgo: "1 hour ago",
    iconType: "clock",
    organization: "InnovateSoft",
  },
  {
    id: "act-3",
    title: "Issue resolved",
    subtitle: "Robert Wilson (Apex Manufacturing) - Platform Error",
    timeAgo: "4 hours ago",
    iconType: "check",
    organization: "Apex Manufacturing",
  },
  {
    id: "act-4",
    title: "Callback scheduled",
    subtitle: "Priya Sharma (GlobalTech) - Video Playback",
    timeAgo: "5 hours ago",
    iconType: "phone",
    organization: "GlobalTech",
  },
];

export const INITIAL_AGENTS: AgentWorkload[] = [
  {
    id: "agent-1",
    name: "Sarah Khan",
    avatarInitials: "SK",
    avatarBg: "bg-purple-100",
    avatarText: "text-purple-700",
    assignedSessions: 8,
    resolvedToday: 6,
    avgRating: 4.9,
    availability: "Available",
    organizationBreakdown: {
      "Acme Corp": 5,
      "NextStep Ltd.": 3,
    },
  },
  {
    id: "agent-2",
    name: "Daniel Kim",
    avatarInitials: "DK",
    avatarBg: "bg-blue-100",
    avatarText: "text-blue-700",
    assignedSessions: 7,
    resolvedToday: 4,
    avgRating: 4.7,
    availability: "Available",
    organizationBreakdown: {
      GlobalTech: 4,
      "CareWell Health": 3,
    },
  },
  {
    id: "agent-3",
    name: "Aisha Rahman",
    avatarInitials: "AR",
    avatarBg: "bg-teal-100",
    avatarText: "text-teal-700",
    assignedSessions: 6,
    resolvedToday: 5,
    avgRating: 4.8,
    availability: "On a call",
    organizationBreakdown: {
      InnovateSoft: 3,
      "Apex Manufacturing": 3,
    },
  },
  {
    id: "agent-4",
    name: "James Wilson",
    avatarInitials: "JW",
    avatarBg: "bg-indigo-100",
    avatarText: "text-indigo-700",
    assignedSessions: 5,
    resolvedToday: 3,
    avgRating: 4.6,
    availability: "Away",
    organizationBreakdown: {
      BrightLearn: 3,
      GlobalTech: 2,
    },
  },
];

// Organization specific benchmark statistics for realistic reactive switching
export const ORG_BENCHMARKS: Record<
  string,
  {
    openTickets: number;
    openTicketsDelta: string;
    liveToday: number;
    avgResponse: string;
    avgResponseDelta: string;
    escalated: number;
    satScore: string;
    satResponses: number;
    totalSessions: number;
    openCount: number;
    inProgressCount: number;
    resolvedCount: number;
    escalatedCount: number;
    waitingCount: number;
    perfSeries: number[];
  }
> = {
  "All Organizations": {
    openTickets: 38,
    openTicketsDelta: "+6%",
    liveToday: 14,
    avgResponse: "6m 18s",
    avgResponseDelta: "-12%",
    escalated: 5,
    satScore: "4.8 / 5",
    satResponses: 126,
    totalSessions: 126,
    openCount: 38,
    inProgressCount: 32,
    resolvedCount: 36,
    escalatedCount: 5,
    waitingCount: 15,
    perfSeries: [18, 15, 12, 10, 11, 14, 12],
  },
  "Acme Corp": {
    openTickets: 12,
    openTicketsDelta: "+3%",
    liveToday: 4,
    avgResponse: "4m 52s",
    avgResponseDelta: "-18%",
    escalated: 1,
    satScore: "4.9 / 5",
    satResponses: 38,
    totalSessions: 34,
    openCount: 12,
    inProgressCount: 9,
    resolvedCount: 10,
    escalatedCount: 1,
    waitingCount: 2,
    perfSeries: [14, 12, 10, 8, 9, 11, 9],
  },
  GlobalTech: {
    openTickets: 8,
    openTicketsDelta: "-4%",
    liveToday: 3,
    avgResponse: "7m 05s",
    avgResponseDelta: "-8%",
    escalated: 1,
    satScore: "4.7 / 5",
    satResponses: 29,
    totalSessions: 26,
    openCount: 8,
    inProgressCount: 7,
    resolvedCount: 8,
    escalatedCount: 1,
    waitingCount: 2,
    perfSeries: [19, 16, 14, 11, 12, 15, 13],
  },
  InnovateSoft: {
    openTickets: 5,
    openTicketsDelta: "+8%",
    liveToday: 2,
    avgResponse: "8m 40s",
    avgResponseDelta: "+4%",
    escalated: 1,
    satScore: "4.6 / 5",
    satResponses: 18,
    totalSessions: 17,
    openCount: 5,
    inProgressCount: 4,
    resolvedCount: 5,
    escalatedCount: 1,
    waitingCount: 2,
    perfSeries: [22, 18, 15, 13, 14, 17, 14],
  },
  BrightLearn: {
    openTickets: 4,
    openTicketsDelta: "-2%",
    liveToday: 1,
    avgResponse: "5m 30s",
    avgResponseDelta: "-15%",
    escalated: 0,
    satScore: "4.8 / 5",
    satResponses: 15,
    totalSessions: 16,
    openCount: 4,
    inProgressCount: 4,
    resolvedCount: 5,
    escalatedCount: 0,
    waitingCount: 3,
    perfSeries: [16, 13, 11, 9, 10, 13, 10],
  },
  "NextStep Ltd.": {
    openTickets: 4,
    openTicketsDelta: "+12%",
    liveToday: 2,
    avgResponse: "9m 10s",
    avgResponseDelta: "+8%",
    escalated: 1,
    satScore: "4.5 / 5",
    satResponses: 12,
    totalSessions: 14,
    openCount: 4,
    inProgressCount: 4,
    resolvedCount: 3,
    escalatedCount: 1,
    waitingCount: 2,
    perfSeries: [24, 20, 16, 14, 15, 18, 15],
  },
  "CareWell Health": {
    openTickets: 3,
    openTicketsDelta: "-5%",
    liveToday: 1,
    avgResponse: "4m 15s",
    avgResponseDelta: "-20%",
    escalated: 0,
    satScore: "4.9 / 5",
    satResponses: 10,
    totalSessions: 11,
    openCount: 3,
    inProgressCount: 3,
    resolvedCount: 3,
    escalatedCount: 0,
    waitingCount: 2,
    perfSeries: [13, 10, 8, 7, 8, 10, 8],
  },
  "Apex Manufacturing": {
    openTickets: 2,
    openTicketsDelta: "0%",
    liveToday: 1,
    avgResponse: "5m 45s",
    avgResponseDelta: "-10%",
    escalated: 1,
    satScore: "4.8 / 5",
    satResponses: 8,
    totalSessions: 8,
    openCount: 2,
    inProgressCount: 1,
    resolvedCount: 2,
    escalatedCount: 1,
    waitingCount: 2,
    perfSeries: [17, 14, 12, 10, 11, 13, 11],
  },
};

// =========================================================================
// Main Component
// =========================================================================
