// Platform Admin — Screen 7 (User Overview)
// Seed data for the local server store (see lib/server/platformSeeds.ts).

export type UserRole = "Org Admin" | "Learner" | "Instructor" | "Manager";
export type UserStatus = "Active" | "Inactive" | "Suspended";

export interface PlatformUserItem {
  id: string;
  initials: string;
  avatarBg: string;
  avatarUrl?: string | null;
  name: string;
  email: string;
  role: UserRole;
  organization: string;
  status: UserStatus;
  lastActive: string;
  coursesActivity: string;
  joinedDate: string;
}

export interface AccessRequest {
  id: string;
  initials: string;
  avatarBg: string;
  name: string;
  email: string;
  status: "Pending" | "Approved";
  meta: string;
  organization?: string;
  role?: UserRole;
}

export interface RecentlyActiveItem {
  id: string;
  initials: string;
  avatarBg: string;
  name: string;
  organization: string;
  meta: string;
  action?: string;
}

// Initial Data matching Screen 7 reference image exactly
export const INITIAL_USERS: PlatformUserItem[] = [
  {
    id: "usr-1",
    initials: "SC",
    avatarBg: "bg-blue-100 text-blue-700",
    name: "Sarah Chen",
    email: "sarah.chen@acmecorp.com",
    role: "Org Admin",
    organization: "Acme Corp",
    status: "Active",
    lastActive: "2 hours ago",
    coursesActivity: "12 courses",
    joinedDate: "Jan 12, 2024",
  },
  {
    id: "usr-2",
    initials: "MJ",
    avatarBg: "bg-blue-100 text-blue-700",
    name: "Michael Johnson",
    email: "m.johnson@globaltech.com",
    role: "Learner",
    organization: "GlobalTech",
    status: "Active",
    lastActive: "4 hours ago",
    coursesActivity: "8 courses",
    joinedDate: "Mar 03, 2024",
  },
  {
    id: "usr-3",
    initials: "PR",
    avatarBg: "bg-blue-100 text-blue-700",
    name: "Priya Rahman",
    email: "priya@innovatesoft.com",
    role: "Instructor",
    organization: "InnovateSoft",
    status: "Active",
    lastActive: "1 day ago",
    coursesActivity: "24 courses",
    joinedDate: "Feb 18, 2024",
  },
  {
    id: "usr-4",
    initials: "DL",
    avatarBg: "bg-purple-100 text-purple-700",
    name: "Daniel Lee",
    email: "daniel.lee@brightlearn.com",
    role: "Learner",
    organization: "BrightLearn",
    status: "Inactive",
    lastActive: "12 days ago",
    coursesActivity: "3 courses",
    joinedDate: "Aug 21, 2024",
  },
  {
    id: "usr-5",
    initials: "ER",
    avatarBg: "bg-blue-100 text-blue-700",
    name: "Emily Rodriguez",
    email: "emily@nextstep.com",
    role: "Manager",
    organization: "NextStep Ltd.",
    status: "Active",
    lastActive: "6 hours ago",
    coursesActivity: "15 courses",
    joinedDate: "Apr 10, 2024",
  },
  {
    id: "usr-6",
    initials: "TK",
    avatarBg: "bg-cyan-100 text-cyan-800",
    name: "Taro Kim",
    email: "taro.kim@carewell.com",
    role: "Learner",
    organization: "CareWell Health",
    status: "Active",
    lastActive: "3 hours ago",
    coursesActivity: "6 courses",
    joinedDate: "May 14, 2024",
  },
  {
    id: "usr-7",
    initials: "AL",
    avatarBg: "bg-fuchsia-100 text-fuchsia-700",
    name: "Aisha Laurent",
    email: "aisha@apexmfg.com",
    role: "Manager",
    organization: "Apex Manufacturing",
    status: "Active",
    lastActive: "1 day ago",
    coursesActivity: "10 courses",
    joinedDate: "Jun 02, 2024",
  },
  {
    id: "usr-8",
    initials: "RB",
    avatarBg: "bg-blue-100 text-blue-700",
    name: "Ravi Bhat",
    email: "ravi.bhat@globaltech.com",
    role: "Learner",
    organization: "GlobalTech",
    status: "Suspended",
    lastActive: "18 days ago",
    coursesActivity: "2 courses",
    joinedDate: "Jan 26, 2024",
  },
];

export const INITIAL_REQUESTS: AccessRequest[] = [
  {
    id: "req-1",
    initials: "JK",
    avatarBg: "bg-purple-100 text-purple-700",
    name: "James Kim",
    email: "james.kim@acmecorp.com",
    status: "Pending",
    meta: "2 hours ago",
    organization: "Acme Corp",
    role: "Learner",
  },
  {
    id: "req-2",
    initials: "SL",
    avatarBg: "bg-cyan-100 text-cyan-800",
    name: "Sophia Lee",
    email: "sophia.lee@brightlearn.com",
    status: "Pending",
    meta: "5 hours ago",
    organization: "BrightLearn",
    role: "Learner",
  },
  {
    id: "req-3",
    initials: "MT",
    avatarBg: "bg-rose-100 text-rose-700",
    name: "Marcus Tan",
    email: "marcus.tan@nextstep.com",
    status: "Pending",
    meta: "1 day ago",
    organization: "NextStep Ltd.",
    role: "Manager",
  },
  {
    id: "req-4",
    initials: "AP",
    avatarBg: "bg-blue-100 text-blue-700",
    name: "Anita Patel",
    email: "anita.patel@carewell.com",
    status: "Approved",
    meta: "2 days ago",
    organization: "CareWell Health",
    role: "Learner",
  },
  {
    id: "req-5",
    initials: "DK",
    avatarBg: "bg-purple-100 text-purple-700",
    name: "David Kim",
    email: "david.kim@innovatesoft.com",
    status: "Approved",
    meta: "3 days ago",
    organization: "InnovateSoft",
    role: "Instructor",
  },
];

export const INITIAL_RECENT_ACTIVE: RecentlyActiveItem[] = [
  {
    id: "act-1",
    initials: "SC",
    avatarBg: "bg-blue-100 text-blue-700",
    name: "Sarah Chen",
    organization: "Acme Corp",
    meta: "2 hours ago",
    action: "Completed Security Compliance Assessment",
  },
  {
    id: "act-2",
    initials: "TK",
    avatarBg: "bg-cyan-100 text-cyan-800",
    name: "Taro Kim",
    organization: "CareWell Health",
    meta: "3 hours ago",
    action: "Enrolled in Healthcare Privacy & Ethics",
  },
  {
    id: "act-3",
    initials: "MJ",
    avatarBg: "bg-blue-100 text-blue-700",
    name: "Michael Johnson",
    organization: "GlobalTech",
    meta: "4 hours ago",
    action: "Submitted Cloud Architecture Final Project",
  },
  {
    id: "act-4",
    initials: "ER",
    avatarBg: "bg-emerald-100 text-emerald-800",
    name: "Emily Rodriguez",
    organization: "NextStep Ltd.",
    meta: "6 hours ago",
    action: "Assigned 15 new course seats to Team Alpha",
  },
  {
    id: "act-5",
    initials: "PR",
    avatarBg: "bg-blue-100 text-blue-700",
    name: "Priya Rahman",
    organization: "InnovateSoft",
    meta: "1 day ago",
    action: "Published Full Stack Development Module 4",
  },
];

export const DAILY_NEW_USERS = [
  420, 380, 350, 520, 610, 480, 560, 640, 590, 700, 820, 750, 680, 900, 1050, 870,
  790, 950, 1100, 980, 860, 1020, 1150, 1080, 940, 1200, 1100, 1000, 1150, 1080, 1200,
];

export const ORGANIZATIONS_LIST = [
  "Acme Corp",
  "GlobalTech",
  "InnovateSoft",
  "BrightLearn",
  "NextStep Ltd.",
  "CareWell Health",
  "Apex Manufacturing",
];
