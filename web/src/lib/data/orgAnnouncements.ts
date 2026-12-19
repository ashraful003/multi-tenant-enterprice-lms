// Organization Admin / HR-L&D — Screen 12 (Announcements).
// Seed data for the local server store (see lib/server/platformSeeds.ts).
// 84 announcements: the first six match the design, the rest are generated
// deterministically so every KPI, chart and list adds up.

export type AnnouncementType = "Course Launch" | "Reminder" | "Event" | "Policy Update" | "Recognition" | "General Notice";
export type AnnouncementStatus = "Published" | "Scheduled" | "Draft" | "Expired";
export type AnnouncementChannel = "Email" | "In-App" | "Email + In-App";
export type AudienceGroup = "All Employees" | "Managers" | "Targeted" | "Department" | "New Hires";

export interface OrgAnnouncement {
  id: string;
  title: string;
  type: AnnouncementType;
  /** label shown in the Audience column */
  audience: string;
  audienceGroup: AudienceGroup;
  recipients: number;
  channel: AnnouncementChannel;
  /** ISO yyyy-mm-dd — publish date (or planned date for scheduled / drafts) */
  publishDate: string;
  status: AnnouncementStatus;
  opened: number;
  clicked: number;
  author: string;
  message: string;
  /** epoch ms */
  createdAt: number;
  /** status a month ago — used for the "vs previous period" trends */
  prevStatus: AnnouncementStatus | null;
}

export interface OrgAnnouncementTemplate {
  id: string;
  name: string;
  type: AnnouncementType;
  title: string;
  message: string;
}

export type AnnouncementUpdateKind = "published" | "scheduled" | "updated" | "created" | "expired";

export interface OrgAnnouncementUpdate {
  id: string;
  title: string;
  actor: string;
  kind: AnnouncementUpdateKind;
  /** epoch ms, newest first */
  at: number;
}

export const ANNOUNCEMENTS_NOW = new Date(2025, 0, 28, 18, 0).getTime();
export const DAY_MS = 24 * 3600_000;
const HOUR = 3600_000;

export const ANNOUNCEMENT_TYPES: AnnouncementType[] = ["Course Launch", "Reminder", "Event", "Policy Update", "Recognition", "General Notice"];
export const ANNOUNCEMENT_STATUSES: AnnouncementStatus[] = ["Published", "Scheduled", "Draft", "Expired"];
export const ANNOUNCEMENT_CHANNELS: AnnouncementChannel[] = ["Email", "In-App", "Email + In-App"];
export const AUDIENCE_GROUPS: AudienceGroup[] = ["All Employees", "Managers", "Targeted", "Department", "New Hires"];
/** who can be targeted, with how many employees each audience reaches */
export const AUDIENCES: { label: string; group: AudienceGroup; recipients: number }[] = [
  { label: "All Employees", group: "All Employees", recipients: 860 },
  { label: "Managers", group: "Managers", recipients: 82 },
  { label: "New Hires", group: "New Hires", recipients: 24 },
  { label: "Targeted (Compliance)", group: "Targeted", recipients: 620 },
  { label: "Targeted (Sales Team)", group: "Targeted", recipients: 150 },
  { label: "Technology", group: "Department", recipients: 120 },
  { label: "Operations", group: "Department", recipients: 110 },
  { label: "Sales & Marketing", group: "Department", recipients: 150 },
  { label: "Human Resources", group: "Department", recipients: 50 },
  { label: "Finance", group: "Department", recipients: 90 },
];
export const ORG_HEADCOUNT = 860;
/** an announcement needs this many recipients to rank in "Top Performing Announcements" */
export const TOP_MIN_RECIPIENTS = 500;
export const TREND_MONTHS = [
  { key: "2024-08", label: "Aug" }, { key: "2024-09", label: "Sep" }, { key: "2024-10", label: "Oct" },
  { key: "2024-11", label: "Nov" }, { key: "2024-12", label: "Dec" }, { key: "2025-01", label: "Jan" },
];
const OPEN_TARGET = [58, 62, 68, 71, 69, 72];
const CLICK_TARGET = [24, 28, 32, 36, 34, 38];
export const PEOPLE_PHOTOS: Record<string, string> = {
  "Sarah Khan": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
  "Tanvir Ahmed": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
};

type Design = [title: string, type: AnnouncementType, audience: string, channel: AnnouncementChannel, date: string, status: AnnouncementStatus, open: number, click: number, author: string];
const DESIGN: Design[] = [
  ["Quarterly Learning Town Hall", "Event", "All Employees", "Email", "2025-01-28", "Published", 78, 41, "Sarah Khan"],
  ["New Cybersecurity Awareness Course Launch", "Course Launch", "All Employees", "Email + In-App", "2025-01-20", "Published", 65, 36, "Tanvir Ahmed"],
  ["Mandatory Compliance Deadline Reminder", "Reminder", "Targeted (Compliance)", "Email", "2025-01-15", "Published", 82, 44, "Rohan Das"],
  ["Trainer Spotlight: Sarah Khan", "Recognition", "All Employees", "In-App", "2025-01-10", "Published", 70, 33, "Imran Hossain"],
  ["Leadership Development Cohort Open", "Course Launch", "Managers", "Email + In-App", "2025-02-05", "Scheduled", 0, 0, "Meher Afroz"],
  ["Workplace Safety Week Campaign", "Event", "All Employees", "In-App", "2025-01-05", "Expired", 56, 27, "Rohan Das"],
];
/** the other scheduled announcements in "Upcoming Scheduled Announcements" */
const UPCOMING: [string, AnnouncementType, string, string][] = [
  ["Black History Month Spotlight", "Recognition", "All Employees", "2025-02-12"],
  ["New AI for Work Course", "Course Launch", "All Employees", "2025-02-20"],
  ["Monthly Learning Digest", "General Notice", "All Employees", "2025-02-28"],
  ["Q1 Skills Challenge", "Event", "All Employees", "2025-03-03"],
];

const TITLES: Record<AnnouncementType, string[]> = {
  "Course Launch": ["New Course: Data Literacy Essentials", "Python for Analysts Now Live", "Negotiation Skills Course Launch", "Cloud Fundamentals Course Released", "Advanced Excel Workshop Open", "Customer Empathy Path Launch"],
  Reminder: ["Complete Your Code of Conduct Training", "Quiz Deadline This Friday", "Learning Plan Review Reminder", "Certificate Renewal Due Soon", "Compliance Module Overdue Notice"],
  Event: ["Lunch & Learn: Productivity Hacks", "Leadership Fireside Chat", "Innovation Week Kickoff", "Wellbeing Webinar Series"],
  "Policy Update": ["Updated Learning Policy 2025", "Revised Travel for Training Policy", "New Data Privacy Guidelines"],
  Recognition: ["Learner of the Month", "Top Course Completers", "Mentor Appreciation Week"],
  "General Notice": ["LMS Maintenance Window", "New Mobile App Features", "Holiday Learning Schedule"],
};
const AUTHORS = ["Sarah Khan", "Tanvir Ahmed", "Meher Afroz", "Rohan Das", "Imran Hossain", "Lisa Wong"];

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

/** nudge values (within [lo, hi(i)]) one at a time until they sum to `target` */
function fixSum(values: number[], idx: number[], target: number, lo: number, hi: (i: number) => number) {
  let diff = target - idx.reduce((s, i) => s + values[i], 0);
  for (let pass = 0; diff !== 0 && pass < 2000; pass++) {
    for (const i of idx) {
      if (diff === 0) break;
      if (diff > 0 && values[i] < hi(i)) { values[i]++; diff--; }
      else if (diff < 0 && values[i] > lo) { values[i]--; diff++; }
    }
  }
}

const iso = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const msOf = (value: string) => {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d, 12).getTime();
};
const audienceOf = (label: string) => AUDIENCES.find((a) => a.label === label) ?? AUDIENCES[0];

function build(): OrgAnnouncement[] {
  const rnd = mulberry32(84);
  const out: OrgAnnouncement[] = [];
  const add = (title: string, type: AnnouncementType, audienceLabel: string, channel: AnnouncementChannel, date: string, status: AnnouncementStatus, author: string, openPct = 0, clickPct = 0) => {
    const a = audienceOf(audienceLabel);
    const sent = status === "Published" || status === "Expired";
    out.push({
      id: `ann-${out.length + 1}`, title, type, audience: a.label, audienceGroup: a.group, recipients: a.recipients, channel, publishDate: date, status,
      opened: sent ? Math.round((a.recipients * openPct) / 100) : 0, clicked: sent ? Math.round((a.recipients * clickPct) / 100) : 0,
      author, message: `${title}. Open the Proshikhon app for details.`, createdAt: msOf(date) - (3 + (out.length % 9)) * DAY_MS, prevStatus: null,
    });
  };
  DESIGN.forEach(([title, type, audience, channel, date, status, open, click, author]) => add(title, type, audience, channel, date, status, author, open, click));
  UPCOMING.forEach(([title, type, audience, date], i) => add(title, type, audience, i % 2 ? "Email" : "Email + In-App", date, "Scheduled", AUTHORS[i % AUTHORS.length]));

  // remaining types (24 / 18 / 15 / 10 / 9 / 8 overall)
  const want: Record<AnnouncementType, number> = { "Course Launch": 24, Reminder: 18, Event: 15, "Policy Update": 10, Recognition: 9, "General Notice": 8 };
  out.forEach((a) => want[a.type]--);
  const types: AnnouncementType[] = ANNOUNCEMENT_TYPES.flatMap((t) => Array(want[t]).fill(t));
  for (let i = types.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [types[i], types[j]] = [types[j], types[i]];
  }
  // statuses: 58 published (Aug 2024 → Jan 2025), 5 more scheduled (March), 7 drafts, 4 expired
  const perMonth: [string, number][] = [["2024-08", 8], ["2024-09", 9], ["2024-10", 10], ["2024-11", 10], ["2024-12", 11], ["2025-01", 10]];
  const statuses: { status: AnnouncementStatus; date: string }[] = [];
  perMonth.forEach(([month, n]) => {
    const [y, m] = month.split("-").map(Number);
    const days = month === "2025-01" ? 27 : new Date(y, m, 0).getDate();
    for (let k = 0; k < n; k++) statuses.push({ status: "Published", date: iso(new Date(y, m - 1, 1 + Math.floor((k * days) / n), 12).getTime()) });
  });
  for (let k = 0; k < 5; k++) statuses.push({ status: "Scheduled", date: iso(msOf("2025-03-07") + k * 5 * DAY_MS) });
  for (let k = 0; k < 7; k++) statuses.push({ status: "Draft", date: iso(msOf("2025-02-10") + k * 6 * DAY_MS) });
  for (let k = 0; k < 4; k++) statuses.push({ status: "Expired", date: iso(msOf("2024-09-15") + k * 30 * DAY_MS) });

  const smallAudiences = AUDIENCES.filter((a) => a.recipients < TOP_MIN_RECIPIENTS).map((a) => a.label);
  statuses.forEach(({ status, date }, k) => {
    const type = types[k];
    const list = TITLES[type];
    const base = list[k % list.length];
    let title = base;
    for (let n = 2; out.some((a) => a.title === title); n++) title = `${base} (${new Date(msOf(date)).toLocaleString("en-US", { month: "short" })}${n > 2 ? ` #${n - 1}` : ""})`;
    // generated announcements go to smaller audiences, so the design rows lead "Top Performing"
    const audience = smallAudiences[Math.floor(rnd() * smallAudiences.length)];
    add(title, type, audience, ANNOUNCEMENT_CHANNELS[Math.floor(rnd() * 3)], date, status, AUTHORS[Math.floor(rnd() * AUTHORS.length)], 45 + rnd() * 40, 15 + rnd() * 25);
  });

  // monthly open / click rates (published + expired, by publish month): 58→72 % and 24→38 %
  TREND_MONTHS.forEach(({ key }, m) => {
    const idx = out.map((a, i) => ((a.status === "Published" || a.status === "Expired") && a.publishDate.startsWith(key) ? i : -1)).filter((i) => i >= 0);
    const free = idx.filter((i) => i >= DESIGN.length);
    const recipients = idx.reduce((s, i) => s + out[i].recipients, 0);
    const opened = out.map((a) => a.opened);
    fixSum(opened, free, Math.round((OPEN_TARGET[m] / 100) * recipients) - idx.filter((i) => i < DESIGN.length).reduce((s, i) => s + opened[i], 0), 0, (i) => out[i].recipients);
    free.forEach((i) => (out[i].opened = opened[i]));
    const clicked = out.map((a) => Math.min(a.clicked, a.opened));
    fixSum(clicked, free, Math.round((CLICK_TARGET[m] / 100) * recipients) - idx.filter((i) => i < DESIGN.length).reduce((s, i) => s + clicked[i], 0), 0, (i) => out[i].opened);
    free.forEach((i) => (out[i].clicked = clicked[i]));
  });

  // a month ago: 9 announcements didn't exist yet; 53 were published, 8 scheduled, 8 drafts
  const cut = ANNOUNCEMENTS_NOW - 30 * DAY_MS;
  const recent = out.filter((a) => a.status !== "Draft" && msOf(a.publishDate) > cut && msOf(a.publishDate) <= ANNOUNCEMENTS_NOW + 60 * DAY_MS).slice(0, 9);
  recent.forEach((a, k) => (a.createdAt = ANNOUNCEMENTS_NOW - (2 + k * 3) * DAY_MS));
  const old = out.filter((a) => !recent.includes(a));
  old.forEach((a, k) => {
    a.createdAt = Math.min(msOf(a.publishDate), cut) - (5 + (k % 20)) * DAY_MS;
    a.prevStatus = a.status;
  });
  // some of today's published announcements were still scheduled or drafts a month ago
  const need = { Scheduled: 8 - old.filter((a) => a.status === "Scheduled").length, Draft: 8 - old.filter((a) => a.status === "Draft").length };
  const movable = old.filter((a) => a.status === "Published").sort((x, y) => msOf(y.publishDate) - msOf(x.publishDate));
  movable.slice(0, need.Scheduled).forEach((a) => (a.prevStatus = "Scheduled"));
  movable.slice(need.Scheduled, need.Scheduled + need.Draft).forEach((a) => (a.prevStatus = "Draft"));
  // two older ones had expired and were republished this month (53 were published a month ago)
  const extra = old.filter((a) => a.prevStatus === "Published").length - 53;
  old.filter((a) => a.prevStatus === "Published").slice(0, Math.max(0, extra)).forEach((a) => (a.prevStatus = "Expired"));
  return out;
}

export const ORG_ANNOUNCEMENT_RECORDS: OrgAnnouncement[] = build();

export const ORG_ANNOUNCEMENT_TEMPLATES: OrgAnnouncementTemplate[] = [
  { id: "atpl-1", name: "Course launch", type: "Course Launch", title: "New course: {{course}}", message: "We're excited to launch {{course}}. Enroll from your learning dashboard today." },
  { id: "atpl-2", name: "Deadline reminder", type: "Reminder", title: "Reminder: {{training}} is due {{date}}", message: "Please complete {{training}} before {{date}} to stay compliant." },
  { id: "atpl-3", name: "Event invitation", type: "Event", title: "You're invited: {{event}}", message: "Join us for {{event}} on {{date}}. Save your seat in the app." },
  { id: "atpl-4", name: "Policy update", type: "Policy Update", title: "Policy update: {{policy}}", message: "We've updated {{policy}}. Please read and acknowledge the changes." },
  { id: "atpl-5", name: "Recognition", type: "Recognition", title: "Congratulations, {{name}}!", message: "Please join us in celebrating {{name}} for {{achievement}}." },
];

export const ORG_ANNOUNCEMENT_UPDATES: OrgAnnouncementUpdate[] = [
  { id: "au-1", title: "Quarterly Learning Town Hall", actor: "Sarah Khan", kind: "published", at: ANNOUNCEMENTS_NOW - 2 * HOUR },
  { id: "au-2", title: "New Cybersecurity Awareness Course", actor: "Tanvir Ahmed", kind: "published", at: ANNOUNCEMENTS_NOW - 5 * HOUR },
  { id: "au-3", title: "Leadership Development Cohort Open", actor: "Meher Afroz", kind: "scheduled", at: ANNOUNCEMENTS_NOW - 26 * HOUR },
  { id: "au-4", title: "Mandatory Compliance Reminder", actor: "Rohan Das", kind: "updated", at: ANNOUNCEMENTS_NOW - 2 * 24 * HOUR },
  { id: "au-5", title: "Trainer Spotlight: Sarah Khan", actor: "Imran Hossain", kind: "published", at: ANNOUNCEMENTS_NOW - 3 * 24 * HOUR },
  { id: "au-6", title: "Workplace Safety Week Campaign", actor: "Rohan Das", kind: "expired", at: ANNOUNCEMENTS_NOW - 5 * 24 * HOUR },
];
