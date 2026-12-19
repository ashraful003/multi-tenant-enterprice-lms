// Organization Admin / HR-L&D — Screen 8 (Sessions).
// Seed data for the local server store (see lib/server/platformSeeds.ts).
// 142 sessions: the first eight match the design, the rest are generated
// deterministically so every KPI, chart and list adds up.

export type SessionFormat = "Virtual" | "In-person" | "Hybrid" | "Other";
export type SessionStatus = "Completed" | "Upcoming" | "Scheduled" | "Pending";
export type SessionType = "Workshop" | "Webinar" | "Classroom" | "Coaching" | "Onboarding";

export interface OrgSessionRecord {
  id: string;
  title: string;
  course: string;
  type: SessionType;
  trainer: string;
  /** ISO yyyy-mm-dd */
  date: string;
  start: string;
  end: string;
  format: SessionFormat;
  location: string;
  enrolled: number;
  /** learners who attended (completed sessions only) */
  attended: number | null;
  status: SessionStatus;
  /** epoch ms */
  createdAt: number;
  /** a month ago this session was due within the next 30 days */
  wasUpcoming: boolean;
  /** a month ago this session was waiting for approval */
  wasPending: boolean;
}

export type SessionUpdateKind = "completed" | "updated" | "created" | "participants" | "materials" | "attendance" | "approved" | "trainer";

export interface OrgSessionUpdate {
  id: string;
  trainer: string;
  text: string;
  session: string;
  kind: SessionUpdateKind;
  /** epoch ms, newest first */
  at: number;
}

export const SESSIONS_NOW = new Date(2025, 0, 21, 12, 0).getTime();
export const DAY_MS = 24 * 3600_000;
const HOUR = 3600_000;

export const SESSION_FORMATS: SessionFormat[] = ["Virtual", "In-person", "Hybrid", "Other"];
export const SESSION_STATUSES: SessionStatus[] = ["Completed", "Upcoming", "Scheduled", "Pending"];
export const SESSION_TYPES: SessionType[] = ["Workshop", "Webinar", "Classroom", "Coaching", "Onboarding"];
export const SESSION_TRAINERS = ["Dr. Arif Hossain", "Sarah Khan", "Nusrat Jahan", "Robert Chen", "Tariq Ahmed", "Tanvir Ahmed", "Daniel Kim", "Lisa Wong"];
export const TRAINER_PHOTOS: Record<string, string> = {
  "Dr. Arif Hossain": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
  "Sarah Khan": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
  "Nusrat Jahan": "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80",
  "Robert Chen": "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80",
  "Tanvir Ahmed": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
};

/** months shown in the Attendance Trend chart, with the target attendance rate for each */
export const TREND = [
  { key: "2024-08", label: "Aug 24", target: 50 },
  { key: "2024-09", label: "Sep 24", target: 58 },
  { key: "2024-10", label: "Oct 24", target: 65 },
  { key: "2024-11", label: "Nov 24", target: 70 },
  { key: "2024-12", label: "Dec 24", target: 75 },
  { key: "2025-01", label: "Jan 25", target: 80 },
];

const SLOTS: [string, string][] = [["9:00 AM", "11:00 AM"], ["10:00 AM", "12:00 PM"], ["11:00 AM", "1:00 PM"], ["2:00 PM", "4:00 PM"], ["3:00 PM", "5:00 PM"]];
const LOCATION: Record<SessionFormat, string[]> = {
  Virtual: ["Zoom", "Microsoft Teams", "Google Meet"],
  "In-person": ["Training Room A", "Training Room B", "Executive Hall", "Auditorium East"],
  Hybrid: ["Training Room A + Zoom", "Executive Hall + Teams"],
  Other: ["Self-paced lab", "On-site walk-through"],
};

const iso = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12).getTime();

type Design = [title: string, course: string, type: SessionType, trainer: string, date: string, slot: number, format: SessionFormat, enrolled: number, attended: number | null, status: SessionStatus];
const DESIGN: Design[] = [
  ["Workplace Safety Essentials", "Workplace Safety", "Workshop", "Dr. Arif Hossain", "2025-01-20", 1, "Virtual", 28, 26, "Completed"],
  ["Effective Communication", "Leadership Essentials", "Workshop", "Sarah Khan", "2025-01-22", 3, "In-person", 24, null, "Upcoming"],
  ["Agile Project Management", "Product Management", "Webinar", "Nusrat Jahan", "2025-01-25", 2, "Virtual", 32, null, "Upcoming"],
  ["Diversity & Inclusion", "Diversity & Inclusion", "Classroom", "Robert Chen", "2025-01-28", 3, "In-person", 20, null, "Scheduled"],
  ["Data Privacy & Protection", "Compliance & Ethics", "Webinar", "Tariq Ahmed", "2025-01-30", 1, "Virtual", 26, 24, "Completed"],
  ["Customer Service Mastery", "Customer Success", "Classroom", "Nusrat Jahan", "2025-02-03", 3, "In-person", 18, null, "Scheduled"],
  ["AI for Business Productivity", "Technical Skills", "Webinar", "Dr. Arif Hossain", "2025-02-05", 1, "Virtual", 40, null, "Upcoming"],
  ["Change Management Workshop", "Change Management", "Workshop", "Sarah Khan", "2025-02-07", 3, "In-person", 22, null, "Pending"],
];

const TOPICS: [string, string][] = [
  ["Fire Safety Drill", "Workplace Safety"], ["Coaching Conversations", "Leadership Essentials"], ["Sprint Planning Clinic", "Product Management"],
  ["Inclusive Hiring Practices", "Diversity & Inclusion"], ["GDPR Refresher", "Compliance & Ethics"], ["Handling Escalations", "Customer Success"],
  ["Prompting for Productivity", "Technical Skills"], ["Leading Through Change", "Change Management"], ["Presentation Skills Lab", "Communication"],
  ["Budgeting Basics", "Finance for Non-Finance"], ["Phishing Awareness", "Cybersecurity Awareness"], ["New Hire Orientation", "New Employee Onboarding"],
  ["Negotiation Practice", "Sales Excellence"], ["Data Storytelling", "Data Literacy"], ["Time Management Sprint", "Productivity"],
  ["Feedback That Works", "Leadership Essentials"], ["Ergonomics at Work", "Workplace Safety"], ["Remote Collaboration", "Communication"],
];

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

/** attendance %, rounded, for a completed session */
export const attendanceRate = (s: Pick<OrgSessionRecord, "attended" | "enrolled">) => (s.attended === null || !s.enrolled ? null : Math.round((s.attended / s.enrolled) * 100));

function build(): OrgSessionRecord[] {
  const rnd = mulberry32(142);
  const out: OrgSessionRecord[] = [];
  const old = (days: number) => SESSIONS_NOW - days * DAY_MS;

  DESIGN.forEach(([title, course, type, trainer, date, slot, format, enrolled, attended, status], i) => {
    out.push({
      id: `ses-${i + 1}`, title, course, type, trainer, date, start: SLOTS[slot][0], end: SLOTS[slot][1], format, location: LOCATION[format][i % LOCATION[format].length],
      enrolled, attended, status, createdAt: old(45 + i * 3), wasUpcoming: date === "2025-01-20", wasPending: false,
    });
  });

  // generated formats: 48 virtual, 60 in-person, 18 hybrid, 8 other
  const formats: SessionFormat[] = [...Array(48).fill("Virtual"), ...Array(60).fill("In-person"), ...Array(18).fill("Hybrid"), ...Array(8).fill("Other")];
  for (let i = formats.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [formats[i], formats[j]] = [formats[j], formats[i]];
  }
  let f = 0;
  const topic = (n: number) => TOPICS[n % TOPICS.length];
  const add = (date: number, status: SessionStatus, extra: Partial<OrgSessionRecord> = {}) => {
    const n = out.length;
    const [title, course] = topic(n * 7);
    const format = extra.format ?? formats[f++];
    const slot = n % SLOTS.length;
    const enrolled = 15 + Math.floor(rnd() * 26);
    out.push({
      id: `ses-${n + 1}`, title, course, type: SESSION_TYPES[n % SESSION_TYPES.length], trainer: SESSION_TRAINERS[(n * 3) % SESSION_TRAINERS.length],
      date: iso(date), start: SLOTS[slot][0], end: SLOTS[slot][1], format, location: LOCATION[format][n % LOCATION[format].length],
      enrolled, attended: null, status, createdAt: Math.min(date, SESSIONS_NOW) - (31 + Math.floor(rnd() * 40)) * DAY_MS, wasUpcoming: false, wasPending: false, ...extra,
    });
  };

  // 92 completed sessions, Aug 2024 → Jan 2025 (18 in January, 1 in late December)
  const perMonth: [number, number, number, number][] = [[2024, 8, 12, 31], [2024, 9, 14, 30], [2024, 10, 15, 31], [2024, 11, 16, 30], [2024, 12, 16, 21]];
  perMonth.forEach(([y, m, count, days]) => {
    for (let k = 0; k < count; k++) add(at(y, m, 1 + Math.floor((k * days) / count)), "Completed");
  });
  add(at(2024, 12, 27), "Completed", { wasUpcoming: true });
  for (let k = 0; k < 18; k++) add(at(2025, 1, 2 + Math.floor((k * 17) / 18)), "Completed", { wasUpcoming: true });

  // future sessions: 23 more in the next 30 days (from Feb 4, after the design rows), 5 pending approval, 14 later
  const firstFuture = out.length;
  for (let k = 0; k < 23; k++) add(SESSIONS_NOW + (14 + Math.floor((k * 17) / 23)) * DAY_MS, k % 3 === 2 ? "Scheduled" : "Upcoming");
  for (let k = 0; k < 5; k++) add(SESSIONS_NOW + (12 + k * 9) * DAY_MS, "Pending");
  for (let k = 0; k < 14; k++) add(SESSIONS_NOW + (33 + k * 4) * DAY_MS, "Scheduled");

  // 22 sessions were created in the last 30 days (10 of them virtual); none of them were pending a month ago
  const future = out.slice(firstFuture);
  // make sure at least ten future sessions are virtual (swap formats with past ones; totals stay the same)
  const pastVirtual = out.slice(DESIGN.length, firstFuture).filter((x) => x.format === "Virtual");
  for (const s of future.filter((x) => x.format !== "Virtual" && x.status !== "Pending")) {
    if (future.filter((x) => x.format === "Virtual").length >= 10) break;
    const p = pastVirtual.pop();
    if (!p) break;
    [p.format, s.format] = [s.format, "Virtual"];
    p.location = LOCATION[p.format][0];
    s.location = LOCATION.Virtual[0];
  }
  const virtualNew = future.filter((s) => s.format === "Virtual").slice(0, 10);
  const otherNew = future.filter((s) => s.format !== "Virtual" && s.status !== "Pending").slice(0, 12);
  [...virtualNew, ...otherNew].forEach((s, k) => (s.createdAt = SESSIONS_NOW - (2 + (k % 25)) * DAY_MS));
  const recent = new Set([...virtualNew, ...otherNew].map((s) => s.id));
  // a month ago: 5 later sessions were due within 30 days (since rescheduled), 10 were pending approval
  future.filter((s) => s.status === "Scheduled" && dateMs(s.date) > SESSIONS_NOW + 30 * DAY_MS && !recent.has(s.id)).slice(0, 5).forEach((s) => (s.wasUpcoming = true));
  future.filter((s) => s.status === "Pending" && !recent.has(s.id)).slice(0, 3).forEach((s) => (s.wasPending = true));
  future.filter((s) => (s.status === "Upcoming" || s.status === "Scheduled") && !recent.has(s.id) && !s.wasUpcoming).slice(0, 7).forEach((s) => (s.wasPending = true));

  // attendance: monthly averages 52, 62, 69, 73, 81, 86 %
  const targets: Record<string, number> = { "2024-08": 52, "2024-09": 62, "2024-10": 69, "2024-11": 73, "2024-12": 81, "2025-01": 86 };
  Object.entries(targets).forEach(([month, target]) => {
    const list = out.filter((s) => s.status === "Completed" && s.date.startsWith(month));
    const free = list.filter((s) => s.attended === null);
    free.forEach((s) => (s.attended = Math.max(1, Math.min(s.enrolled, Math.round((s.enrolled * (target + (rnd() - 0.5) * 16)) / 100)))));
    const mean = () => list.reduce((sum, s) => sum + (attendanceRate(s) ?? 0), 0) / list.length;
    for (let guard = 0; Math.round(mean()) !== target && guard < 500; guard++) {
      const s = free[guard % free.length];
      if (mean() < target && s.attended! < s.enrolled) s.attended!++;
      else if (mean() > target && s.attended! > 1) s.attended!--;
    }
  });
  return out;
}

function dateMs(isoDate: string) {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(y, m - 1, d).getTime();
}

export const ORG_SESSION_RECORDS: OrgSessionRecord[] = build();

export const ORG_SESSION_UPDATES: OrgSessionUpdate[] = [
  { id: "su-1", trainer: "Dr. Arif Hossain", text: "Marked session as completed", session: "Workplace Safety Essentials", kind: "completed", at: SESSIONS_NOW - 2 * HOUR },
  { id: "su-2", trainer: "Sarah Khan", text: "Updated session schedule", session: "Effective Communication", kind: "updated", at: SESSIONS_NOW - 5 * HOUR },
  { id: "su-3", trainer: "Nusrat Jahan", text: "New session created", session: "Customer Service Mastery", kind: "created", at: SESSIONS_NOW - 26 * HOUR },
  { id: "su-4", trainer: "Tariq Ahmed", text: "Added 5 new participants", session: "Data Privacy & Protection", kind: "participants", at: SESSIONS_NOW - 2 * 24 * HOUR },
  { id: "su-5", trainer: "Robert Chen", text: "Session materials updated", session: "Diversity & Inclusion", kind: "materials", at: SESSIONS_NOW - 3 * 24 * HOUR },
  { id: "su-6", trainer: "Dr. Arif Hossain", text: "New session created", session: "AI for Business Productivity", kind: "created", at: SESSIONS_NOW - 4 * 24 * HOUR },
  { id: "su-7", trainer: "Sarah Khan", text: "Requested approval", session: "Change Management Workshop", kind: "updated", at: SESSIONS_NOW - 5 * 24 * HOUR },
];
