// Screen 27 — Seat Allocation & License Usage. "Today" is Nov 20, 2024, which puts the plan
// renewals 28 / 56 / 100 days out (Dec 18, Jan 15, Feb 28).
//
// Every one of the 860 licensed seats is a record, so allocation, utilization, the trend and
// every KPI are counted from the same data. A seat can be free, assigned and awaiting
// activation ("pending"), or in use ("active").

export type PlanType = "Enterprise" | "Business" | "Starter";
export type SeatStatus = "active" | "pending" | "free";

export interface SeatDepartment {
  id: string;
  name: string;
  plan: PlanType;
  renewalDate: number;
  status: "Active" | "Inactive";
}

export interface Seat {
  id: string;
  department: string;
  holder: string | null;
  email: string | null;
  status: SeatStatus;
  assignedAt: number | null;
  /** when the seat was last revoked (it was in use before) */
  freedAt: number | null;
  /** learning activity in the last 30 days */
  lastActiveAt: number | null;
  /** was an active learner a month ago */
  activeLastMonth: boolean;
  /** temporary / contractor seats end on this date */
  expiresAt: number | null;
  /** was within 30 days of expiry a month ago */
  expiringLastMonth: boolean;
  /** seats bought after the seed data — they don't count toward last month's total */
  addedAt?: number;
}

export interface SeatPlan {
  id: string;
  plan: PlanType;
  renewalDate: number;
  autoRenew: boolean;
  pricePerSeat: number;
}

export interface SeatRequest {
  id: string;
  department: string;
  seats: number;
  requestedBy: string;
  reason: string;
  status: "New" | "Pending" | "Approved" | "Declined";
  at: number;
  decidedAt: number | null;
  note: string | null;
}

export interface SeatUpdate {
  id: string;
  text: string;
  by: string;
  kind: "assigned" | "revoked" | "moved" | "plan" | "request";
  department: string | null;
  at: number;
}

export interface SeatTrendPoint {
  id: string;
  department: string;
  month: string; // YYYY-MM
  assigned: number;
  active: number;
}

/** people who work in a department but don't have a seat yet */
export interface SeatWaitlistEntry {
  id: string;
  department: string;
  name: string;
  email: string;
}

const at = (y: number, m: number, d: number, h = 10, min = 0) => new Date(y, m - 1, d, h, min).getTime();
export const HOUR_MS = 3_600_000;
export const DAY_MS = 24 * HOUR_MS;
export const SEATS_NOW = at(2024, 11, 20, 16);
export const MONTH_AGO = SEATS_NOW - 30 * DAY_MS;
export const PLAN_TYPES: PlanType[] = ["Enterprise", "Business", "Starter"];

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(2727);
const between = (a: number, b: number) => Math.round(a + rng() * (b - a));
function shuffle<T>(l: T[]): T[] {
  const a = l.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ---------------- departments ---------------- */

interface DeptSpec { name: string; plan: PlanType; renewal: number; allocated: number; active: number; pending: number; recent: [number, number][]; revoked: [number, number] | null; expiring: number; expiringThen: number }
// recent: [seats, assigned this many ms ago]; pending seats are the most recent assignments (Engineering 12, Marketing 5)
const DEPTS: DeptSpec[] = [
  { name: "Engineering", plan: "Enterprise", renewal: at(2024, 12, 31), allocated: 200, active: 178, pending: 12, recent: [[12, 2 * HOUR_MS]], revoked: null, expiring: 8, expiringThen: 6 },
  { name: "Sales", plan: "Business", renewal: at(2024, 11, 15), allocated: 120, active: 98, pending: 0, recent: [], revoked: [8, DAY_MS + 3 * HOUR_MS], expiring: 5, expiringThen: 4 },
  { name: "HR", plan: "Business", renewal: at(2025, 1, 10), allocated: 80, active: 65, pending: 0, recent: [[1, 12 * DAY_MS]], revoked: null, expiring: 2, expiringThen: 2 },
  { name: "Finance", plan: "Business", renewal: at(2024, 12, 20), allocated: 70, active: 58, pending: 0, recent: [[2, 19 * DAY_MS]], revoked: null, expiring: 3, expiringThen: 2 },
  { name: "Operations", plan: "Starter", renewal: at(2025, 1, 5), allocated: 100, active: 76, pending: 0, recent: [[10, 3 * DAY_MS + 2 * HOUR_MS]], revoked: null, expiring: 6, expiringThen: 5 },
  { name: "Customer Success", plan: "Enterprise", renewal: at(2024, 11, 30), allocated: 90, active: 81, pending: 0, recent: [], revoked: null, expiring: 4, expiringThen: 3 },
  { name: "Product", plan: "Enterprise", renewal: at(2024, 12, 18), allocated: 110, active: 97, pending: 0, recent: [[20, 2 * DAY_MS + HOUR_MS]], revoked: null, expiring: 3, expiringThen: 3 },
  { name: "Marketing", plan: "Business", renewal: at(2025, 1, 22), allocated: 90, active: 72, pending: 5, recent: [[5, 6 * HOUR_MS]], revoked: null, expiring: 3, expiringThen: 3 },
];

export const SEAT_DEPARTMENTS: SeatDepartment[] = DEPTS.map((d, i) => ({ id: `sd-${i + 1}`, name: d.name, plan: d.plan, renewalDate: d.renewal, status: "Active" }));

/* ---------------- people ---------------- */

const FIRST = ["Rafiq", "Nadia", "Imran", "Farzana", "Arif", "Shirin", "Kamal", "Tahmina", "Jamal", "Rumana", "Sabbir", "Lamia", "Hasan", "Sumaiya", "Omar", "Maliha", "Zahid", "Nabila", "Rashed", "Tania", "Daniel", "Emily", "Ryan", "Sophia", "Liam", "Olivia", "Noah", "Ava", "Ethan", "Mia", "Arjun", "Priya", "Rohan", "Ananya", "Vikram", "Meera", "Ali", "Hina", "Bilal", "Zara", "Lucas", "Grace"];
const LAST = ["Hossain", "Rahman", "Chowdhury", "Ahmed", "Islam", "Karim", "Haque", "Sarker", "Akter", "Begum", "Miah", "Siddiqui", "Smith", "Johnson", "Brown", "Taylor", "Lee", "Martin", "Clark", "Patel", "Sharma", "Gupta", "Khan", "Malik", "Das", "Roy", "Nguyen", "Lopez"];
const usedNames = new Set<string>();
function person() {
  for (;;) {
    const n = `${FIRST[Math.floor(rng() * FIRST.length)]} ${LAST[Math.floor(rng() * LAST.length)]}`;
    if (!usedNames.has(n)) { usedNames.add(n); return { name: n, email: `${n.toLowerCase().replace(/\s+/g, ".")}@acmecorp.com` }; }
  }
}

/* ---------------- seats ---------------- */

function generateSeats(): Seat[] {
  const seats: Seat[] = [];
  let n = 0;
  for (const d of DEPTS) {
    const recentQueue: number[] = d.recent.flatMap(([count, ago]) => Array.from({ length: count }, () => ago));
    const expiringIdx = new Set(shuffle(Array.from({ length: d.active }, (_, i) => i)).slice(0, d.expiring));
    const expiringThenIdx = new Set(shuffle(Array.from({ length: d.active }, (_, i) => i)).slice(0, d.expiringThen));
    const pendingAgo = recentQueue.splice(0, d.pending);
    // seats in use
    for (let k = 0; k < d.active; k++) {
      const p = person();
      const ago = recentQueue.shift();
      const assignedAt = ago !== undefined ? SEATS_NOW - ago : between(at(2022, 3, 1), MONTH_AGO - 2 * DAY_MS);
      seats.push({
        id: `seat-${++n}`, department: d.name, holder: p.name, email: p.email, status: "active", assignedAt, freedAt: null,
        lastActiveAt: null, activeLastMonth: false,
        expiresAt: expiringIdx.has(k) ? between(SEATS_NOW + 2 * DAY_MS, SEATS_NOW + 29 * DAY_MS) : null,
        expiringLastMonth: expiringThenIdx.has(k),
      });
    }
    // assigned, awaiting activation
    for (const ago of pendingAgo) {
      const p = person();
      seats.push({ id: `seat-${++n}`, department: d.name, holder: p.name, email: p.email, status: "pending", assignedAt: SEATS_NOW - ago, freedAt: null, lastActiveAt: null, activeLastMonth: false, expiresAt: null, expiringLastMonth: false });
    }
    // free seats (the revoked ones remember when they were freed)
    const free = d.allocated - d.active - d.pending;
    for (let k = 0; k < free; k++) {
      const revoked = d.revoked && k < d.revoked[0];
      seats.push({ id: `seat-${++n}`, department: d.name, holder: null, email: null, status: "free", assignedAt: null, freedAt: revoked ? SEATS_NOW - d.revoked![1] : null, lastActiveAt: null, activeLastMonth: false, expiresAt: null, expiringLastMonth: false });
    }
  }
  // 623 of the 725 seats in use saw learning in the last 30 days (newly assigned seats always do);
  // 577 of the seats that were in use a month ago were active then
  const inUse = seats.filter((s) => s.status === "active");
  const fresh = inUse.filter((s) => s.assignedAt! > MONTH_AGO);
  const recent = new Set([...fresh, ...shuffle(inUse.filter((s) => s.assignedAt! <= MONTH_AGO)).slice(0, 623 - fresh.length)]);
  for (const s of inUse) s.lastActiveAt = recent.has(s) ? between(Math.max(s.assignedAt!, SEATS_NOW - 29 * DAY_MS), SEATS_NOW - HOUR_MS) : between(Math.max(s.assignedAt!, SEATS_NOW - 120 * DAY_MS), SEATS_NOW - 31 * DAY_MS);
  for (const s of shuffle(inUse.filter((x) => x.assignedAt! <= MONTH_AGO)).slice(0, 577)) s.activeLastMonth = true;
  return seats;
}
export const SEATS: Seat[] = generateSeats();

export const SEAT_WAITLIST: SeatWaitlistEntry[] = DEPTS.flatMap((d) => Array.from({ length: Math.round(d.allocated / 8) + 4 }, (_, i) => { const p = person(); return { id: `wl-${d.name.toLowerCase().replace(/\W+/g, "-")}-${i + 1}`, department: d.name, name: p.name, email: p.email }; }));

/* ---------------- plans, requests, log ---------------- */

export const SEAT_PLANS: SeatPlan[] = [
  { id: "plan-enterprise", plan: "Enterprise", renewalDate: at(2024, 12, 18, 0), autoRenew: true, pricePerSeat: 180 },
  { id: "plan-business", plan: "Business", renewalDate: at(2025, 1, 15, 0), autoRenew: true, pricePerSeat: 120 },
  { id: "plan-starter", plan: "Starter", renewalDate: at(2025, 2, 28, 0), autoRenew: false, pricePerSeat: 60 },
];

export const SEAT_REQUESTS: SeatRequest[] = [
  { id: "sr-1", department: "Engineering", seats: 15, requestedBy: "Michael Chen", reason: "New hires starting in December", status: "New", at: SEATS_NOW - 4 * HOUR_MS, decidedAt: null, note: null },
  { id: "sr-2", department: "Customer Success", seats: 10, requestedBy: "Fatima Ali", reason: "Support team expansion", status: "New", at: SEATS_NOW - DAY_MS - 2 * HOUR_MS, decidedAt: null, note: null },
  { id: "sr-3", department: "Sales", seats: 5, requestedBy: "Priya Sharma", reason: "Seasonal sales associates", status: "Pending", at: SEATS_NOW - 2 * DAY_MS - 3 * HOUR_MS, decidedAt: null, note: null },
  { id: "sr-4", department: "Product", seats: 20, requestedBy: "Rahim Uddin", reason: "Product academy cohort", status: "Approved", at: SEATS_NOW - 5 * DAY_MS, decidedAt: SEATS_NOW - 2 * DAY_MS - 2 * HOUR_MS, note: "Allocated from the free pool" },
  { id: "sr-5", department: "Finance", seats: 6, requestedBy: "Nusrat Jahan", reason: "Audit season contractors", status: "Declined", at: SEATS_NOW - 16 * DAY_MS, decidedAt: SEATS_NOW - 14 * DAY_MS, note: "Department has free seats available" },
  { id: "sr-6", department: "Operations", seats: 10, requestedBy: "Lucas Martin", reason: "Warehouse supervisors", status: "Approved", at: SEATS_NOW - 6 * DAY_MS, decidedAt: SEATS_NOW - 3 * DAY_MS - 3 * HOUR_MS, note: "Allocated from the free pool" },
];

export const SEAT_UPDATES: SeatUpdate[] = [
  { id: "su-1", text: "12 seats assigned to Engineering", by: "Sarah Khan", kind: "assigned", department: "Engineering", at: SEATS_NOW - 2 * HOUR_MS },
  { id: "su-2", text: "5 seats assigned to Marketing", by: "Ayesha Rahman", kind: "assigned", department: "Marketing", at: SEATS_NOW - 6 * HOUR_MS },
  { id: "su-3", text: "8 seats revoked from Sales", by: "HR Manager", kind: "revoked", department: "Sales", at: SEATS_NOW - DAY_MS - 3 * HOUR_MS },
  { id: "su-4", text: "20 seats assigned to Product", by: "Rahim Uddin", kind: "assigned", department: "Product", at: SEATS_NOW - 2 * DAY_MS - HOUR_MS },
  { id: "su-5", text: "10 seats assigned to Operations", by: "HR Manager", kind: "assigned", department: "Operations", at: SEATS_NOW - 3 * DAY_MS - 2 * HOUR_MS },
  { id: "su-6", text: "2 seats assigned to Finance", by: "Nusrat Jahan", kind: "assigned", department: "Finance", at: SEATS_NOW - 19 * DAY_MS },
  { id: "su-7", text: "1 seat assigned to HR", by: "HR Manager", kind: "assigned", department: "HR", at: SEATS_NOW - 12 * DAY_MS },
  { id: "su-8", text: "Business plan renewed until Jan 15, 2025", by: "HR Manager", kind: "plan", department: null, at: SEATS_NOW - 40 * DAY_MS },
];

/** monthly assigned seats and active learners per department, Dec 2023 – Nov 2024 (Oct = a month ago, Nov = today) */
export const TREND_MONTHS = Array.from({ length: 12 }, (_, i) => { const d = new Date(2023, 11 + i, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; });
function generateTrend(): SeatTrendPoint[] {
  const now = Object.fromEntries(DEPTS.map((d) => [d.name, { assigned: SEATS.filter((s) => s.department === d.name && s.holder).length, active: SEATS.filter((s) => s.department === d.name && s.status === "active" && s.lastActiveAt && s.lastActiveAt >= MONTH_AGO).length }]));
  const then = Object.fromEntries(DEPTS.map((d) => [d.name, {
    assigned: SEATS.filter((s) => s.department === d.name && ((s.holder && (s.assignedAt ?? 0) <= MONTH_AGO) || (s.freedAt && s.freedAt > MONTH_AGO))).length,
    active: SEATS.filter((s) => s.department === d.name && s.activeLastMonth).length,
  }]));
  const out: SeatTrendPoint[] = [];
  let n = 0;
  for (const d of DEPTS) {
    TREND_MONTHS.forEach((m, i) => {
      const back = 11 - i; // months before today
      let assigned: number;
      let active: number;
      if (back === 0) ({ assigned, active } = now[d.name]);
      else if (back === 1) ({ assigned, active } = then[d.name]);
      else {
        const f = Math.pow(0.955, back - 1) * (0.97 + rng() * 0.04);
        assigned = Math.round(then[d.name].assigned * f);
        active = Math.min(assigned, Math.round(then[d.name].active * f * (0.97 + rng() * 0.04)));
      }
      out.push({ id: `st-${++n}`, department: d.name, month: m, assigned, active });
    });
  }
  return out;
}
export const SEAT_TREND: SeatTrendPoint[] = generateTrend();
