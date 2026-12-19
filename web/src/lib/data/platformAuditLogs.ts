// Platform Admin — Screen 12 (Audit Logs) dataset.
// Entries are generated deterministically (seeded PRNG) so every widget on the
// screen can be derived from the same filtered list and stay in sync.

export type AuditSeverity = "Low" | "Medium" | "High";
export type AuditEntryStatus = "Success" | "Failed";

export type AuditCategory =
  | "Authentication"
  | "User Management"
  | "Tenant Settings"
  | "Seat Management"
  | "Content Management"
  | "Content Security"
  | "Reporting"
  | "Security";

/** Groups shown in the Event Distribution donut and the event-type filter. */
export type AuditEventGroup =
  | "Authentication"
  | "User Management"
  | "Tenant Settings"
  | "Content Management"
  | "Reporting"
  | "Security"
  | "Others";

export const AUDIT_EVENT_GROUPS: { id: AuditEventGroup; color: string }[] = [
  { id: "Authentication", color: "#2563eb" },
  { id: "User Management", color: "#1d4ed8" },
  { id: "Tenant Settings", color: "#22c55e" },
  { id: "Content Management", color: "#facc15" },
  { id: "Reporting", color: "#fb923c" },
  { id: "Security", color: "#ef4444" },
  { id: "Others", color: "#94a3b8" },
];

export function groupOfCategory(category: AuditCategory): AuditEventGroup {
  if (category === "Seat Management" || category === "Content Security") return "Others";
  return category;
}

export type AuditContext = "ip" | "email" | "org";

export interface PlatformAuditLogEntry {
  id: string;
  /** epoch ms */
  time: number;
  user: string;
  email: string;
  organization: string;
  action: string;
  category: AuditCategory;
  ipAddress: string;
  location: string;
  severity: AuditSeverity;
  status: AuditEntryStatus;
  isLogin: boolean;
  isExport: boolean;
  suspicious: boolean;
  /** what to show under the title in "Recent Critical Events" */
  context: AuditContext;
  detail: string;
  detailSub: string;
}

/** The dataset's "now" — all relative times and date presets anchor here. */
export const AUDIT_NOW = new Date(2024, 10, 16, 10, 30, 0).getTime();
export const DAY_MS = 24 * 60 * 60 * 1000;
/** Oldest day with data. */
export const AUDIT_DATA_START = new Date(2024, 8, 18).getTime();

export const AUDIT_ORGANIZATIONS = [
  "Acme Corp",
  "GlobalTech",
  "InnovateSoft",
  "CareWell Health",
  "BrightLearn",
  "NextStep Ltd.",
  "Apex Manufacturing",
  "Platform",
] as const;

interface Actor {
  name: string;
  email: string;
  org: (typeof AUDIT_ORGANIZATIONS)[number];
  ip: string;
  location: string;
}

const ACTORS: Actor[] = [
  { name: "Sarah Khan", email: "sarah@acmecorp.com", org: "Acme Corp", ip: "203.0.113.24", location: "Dhaka, Bangladesh" },
  { name: "Emma Davis", email: "emma@acmecorp.com", org: "Acme Corp", ip: "198.51.100.72", location: "London, UK" },
  { name: "Omar Faruk", email: "omar@acmecorp.com", org: "Acme Corp", ip: "203.0.113.31", location: "Dhaka, Bangladesh" },
  { name: "Daniel Kim", email: "daniel@globaltech.com", org: "GlobalTech", ip: "198.51.100.12", location: "Seoul, South Korea" },
  { name: "Sophia Lee", email: "sophia@globaltech.com", org: "GlobalTech", ip: "198.51.100.33", location: "Singapore" },
  { name: "Priya Sharma", email: "priya@innovatesoft.io", org: "InnovateSoft", ip: "192.0.2.56", location: "Bengaluru, India" },
  { name: "Lucas Martin", email: "lucas@innovatesoft.io", org: "InnovateSoft", ip: "192.0.2.61", location: "Paris, France" },
  { name: "Aisha Rahman", email: "aisha@carewell.org", org: "CareWell Health", ip: "203.0.113.77", location: "Chattogram, Bangladesh" },
  { name: "Nadia Islam", email: "nadia@carewell.org", org: "CareWell Health", ip: "203.0.113.80", location: "Sylhet, Bangladesh" },
  { name: "James Wilson", email: "james@brightlearn.edu", org: "BrightLearn", ip: "198.51.100.91", location: "Boston, USA" },
  { name: "Olivia Brown", email: "olivia@brightlearn.edu", org: "BrightLearn", ip: "198.51.100.95", location: "Toronto, Canada" },
  { name: "Michael Chen", email: "michael@nextstep.co", org: "NextStep Ltd.", ip: "192.0.2.18", location: "Hong Kong" },
  { name: "Grace Park", email: "grace@nextstep.co", org: "NextStep Ltd.", ip: "192.0.2.22", location: "Sydney, Australia" },
  { name: "Rahul Das", email: "rahul@apexmfg.com", org: "Apex Manufacturing", ip: "203.0.113.45", location: "Kolkata, India" },
  { name: "Tanvir Ahmed", email: "tanvir@apexmfg.com", org: "Apex Manufacturing", ip: "203.0.113.49", location: "Dhaka, Bangladesh" },
];

const SYSTEM_ACTOR: Actor = { name: "System", email: "system@proshikhon.com", org: "Platform", ip: "10.0.0.1", location: "Proshikhon Cloud" };

const SUSPICIOUS_IPS = ["203.0.113.201", "198.51.100.91", "185.220.101.7", "45.83.64.12", "91.240.118.3"];
const FOREIGN_LOCATIONS = ["Tokyo, Japan", "Moscow, Russia", "São Paulo, Brazil", "Lagos, Nigeria", "Frankfurt, Germany"];

interface Template {
  action: string;
  category: AuditCategory;
  weight: number;
  severity: AuditSeverity;
  failRate?: number;
  isLogin?: boolean;
  isExport?: boolean;
  suspicious?: boolean;
  system?: boolean;
  context?: AuditContext;
  /** builds suspicious-activity details */
  build?: (rnd: () => number, actor: Actor, ip: string) => { detail: string; detailSub: string; location?: string };
}

const TEMPLATES: Template[] = [
  // Authentication (~32%)
  { action: "User login (SSO)", category: "Authentication", weight: 190, severity: "Low", isLogin: true },
  { action: "User login (password)", category: "Authentication", weight: 90, severity: "Low", isLogin: true, failRate: 0.08 },
  { action: "Password reset", category: "Authentication", weight: 24, severity: "Low" },
  { action: "MFA enabled", category: "Authentication", weight: 14, severity: "Low" },
  { action: "User logout", category: "Authentication", weight: 40, severity: "Low" },
  // User Management (~24%)
  { action: "User invited", category: "User Management", weight: 110, severity: "Low" },
  { action: "Bulk user import", category: "User Management", weight: 40, severity: "Low" },
  { action: "Changed user role", category: "User Management", weight: 60, severity: "Medium" },
  { action: "User deactivated", category: "User Management", weight: 50, severity: "Medium" },
  { action: "User suspended", category: "User Management", weight: 6, severity: "High" },
  { action: "Admin role changed", category: "User Management", weight: 3, severity: "High", context: "email" },
  // Tenant Settings (~14%)
  { action: "Updated branding", category: "Tenant Settings", weight: 70, severity: "Medium" },
  { action: "Updated domain", category: "Tenant Settings", weight: 30, severity: "Medium" },
  { action: "Updated notifications", category: "Tenant Settings", weight: 75, severity: "Low" },
  // Content Management (~12%)
  { action: "Published course", category: "Content Management", weight: 70, severity: "Low" },
  { action: "Edited course content", category: "Content Management", weight: 65, severity: "Low" },
  { action: "Deleted course", category: "Content Management", weight: 10, severity: "High" },
  // Reporting (~10%)
  { action: "Exported user report", category: "Reporting", weight: 18, severity: "Low", isExport: true },
  { action: "Compliance report run", category: "Reporting", weight: 40, severity: "Low" },
  { action: "Viewed analytics", category: "Reporting", weight: 60, severity: "Low" },
  { action: "Scheduled report", category: "Reporting", weight: 7, severity: "Low" },
  // Security (~6%)
  { action: "SSO configuration", category: "Security", weight: 22, severity: "Medium" },
  { action: "API key rotated", category: "Security", weight: 18, severity: "Medium" },
  { action: "Failed login attempt", category: "Security", weight: 20, severity: "Medium", failRate: 1, isLogin: true, system: true },
  {
    action: "Multiple failed login attempts", category: "Security", weight: 3, severity: "High", failRate: 1, isLogin: true, suspicious: true, system: true, context: "ip",
    build: (rnd, _a, ip) => ({ detail: `${3 + Math.floor(rnd() * 6)} attempts from ${ip}`, detailSub: "" }),
  },
  {
    action: "Suspicious login from new location", category: "Security", weight: 3, severity: "High", isLogin: true, suspicious: true, context: "email",
    build: (rnd, a) => {
      const location = FOREIGN_LOCATIONS[Math.floor(rnd() * FOREIGN_LOCATIONS.length)];
      return { detail: a.email, detailSub: `From ${location}`, location };
    },
  },
  {
    action: "Mass user export detected", category: "Security", weight: 2, severity: "High", isExport: true, suspicious: true, context: "org",
    build: (rnd) => ({ detail: `Large export (${(800 + Math.floor(rnd() * 900)).toLocaleString("en-US")} records)`, detailSub: "" }),
  },
  {
    action: "Unauthorized access attempt", category: "Security", weight: 2, severity: "High", failRate: 1, suspicious: true, context: "ip",
    build: (_r, _a, ip) => ({ detail: ip, detailSub: "Attempted admin access" }),
  },
  {
    action: "Off-hours activity", category: "Security", weight: 2, severity: "Medium", isLogin: true, suspicious: true, context: "email",
    build: (rnd, a) => ({ detail: `Login at 0${1 + Math.floor(rnd() * 4)}:${String(Math.floor(rnd() * 60)).padStart(2, "0")} AM`, detailSub: a.email }),
  },
  // Others (~2%)
  { action: "Added seats", category: "Seat Management", weight: 9, severity: "Medium" },
  { action: "Certificate verified", category: "Content Security", weight: 8, severity: "Low" },
];

const TOTAL_WEIGHT = TEMPLATES.reduce((s, t) => s + t.weight, 0);

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickTemplate(rnd: () => number): Template {
  let r = rnd() * TOTAL_WEIGHT;
  for (const t of TEMPLATES) {
    r -= t.weight;
    if (r <= 0) return t;
  }
  return TEMPLATES[0];
}

function buildEntry(id: string, time: number, rnd: () => number): PlatformAuditLogEntry {
  const t = pickTemplate(rnd);
  const actor = t.system ? SYSTEM_ACTOR : ACTORS[Math.floor(rnd() * ACTORS.length)];
  const ip = t.suspicious || t.system ? SUSPICIOUS_IPS[Math.floor(rnd() * SUSPICIOUS_IPS.length)] : actor.ip;
  const failed = t.failRate ? rnd() < t.failRate : false;
  const built = t.build?.(rnd, actor, ip);
  const action = t.action === "Added seats" ? `Added seats (${5 * (1 + Math.floor(rnd() * 10))})` : t.action;
  return {
    id,
    time,
    user: actor.name,
    email: actor.email,
    organization: actor.org,
    action,
    category: t.category,
    ipAddress: ip,
    location: built?.location ?? (t.system ? "Unknown" : actor.location),
    severity: t.severity,
    status: failed ? "Failed" : "Success",
    isLogin: Boolean(t.isLogin),
    isExport: Boolean(t.isExport),
    suspicious: Boolean(t.suspicious),
    context: t.context ?? "ip",
    detail: built?.detail ?? action,
    detailSub: built?.detailSub ?? actor.email,
  };
}

function generate(): PlatformAuditLogEntry[] {
  const rnd = mulberry32(20241116);
  const entries: PlatformAuditLogEntry[] = [];
  const lastDayStart = new Date(2024, 10, 16).getTime();
  let n = 0;
  for (let day = AUDIT_DATA_START; day <= lastDayStart; day += DAY_MS) {
    const inCurrentWeek = day > lastDayStart - 7 * DAY_MS;
    // the current week has ~18% more traffic than the weeks before it
    const base = inCurrentWeek ? 178 : 151;
    const count = Math.round(base * (0.88 + rnd() * 0.24));
    const dayEnd = Math.min(day + DAY_MS, AUDIT_NOW);
    for (let i = 0; i < count; i++) {
      const time = day + Math.floor(rnd() * (dayEnd - day));
      entries.push(buildEntry(`al-${++n}`, time, rnd));
    }
  }
  return entries.sort((a, b) => b.time - a.time);
}

export const platformAuditLogEntries: PlatformAuditLogEntry[] = generate();
