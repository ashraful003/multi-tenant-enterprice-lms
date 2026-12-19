/**
 * Organization Admin — Screen 19 (Learning Calendar & Events).
 *
 * One record per event (December 2024 – February 2025). Deadlines are all-day "Compliance" events. KPIs,
 * the calendar, today's schedule, deadlines, type distribution, upcoming events and room utilization are all
 * computed from the filtered events of the month on screen, so navigation and filters change every widget.
 */

export type EventType = "Workshop" | "Webinar" | "Compliance" | "Assessment" | "Leadership" | "Onboarding" | "Town Hall" | "Product Training";
export type EventFormat = "Virtual" | "In-Person" | "Hybrid";

export interface CalendarEvent {
  id: string;
  title: string;
  type: EventType;
  /** ISO date */
  date: string;
  /** "HH:MM" 24h; null for all-day deadlines */
  start: string | null;
  hours: number;
  trainer: string | null;
  /** department filter key; "All Employees" events show under every department */
  department: string;
  audience: string;
  format: EventFormat;
  room: string | null;
  enrolled: number;
  capacity: number;
  /** open for self-enrollment — listed under Upcoming Events */
  enrollable: boolean;
  remindersSent: number;
}

export const TODAY_ISO = "2025-01-01";
export const EVENT_TYPES: EventType[] = ["Workshop", "Webinar", "Compliance", "Assessment", "Leadership", "Onboarding", "Town Hall", "Product Training"];
export const EVENT_FORMATS: EventFormat[] = ["Virtual", "In-Person", "Hybrid"];
export const EVENT_DEPARTMENTS = ["All Employees", "Engineering", "Sales", "Marketing", "Human Resources", "Finance", "Operations", "IT & Product", "Customer Support", "Leadership"];
export const ROOMS = ["Room A", "Room B", "Room C", "Room D", "Auditorium", "Board Room", "Innovation Lab", "Studio", "Training Hub"];
/** bookable L&D hours per room each month; virtual = licensed webinar hours */
export const ROOM_CAPACITY_HOURS: Record<string, number> = { ...Object.fromEntries(ROOMS.map((r) => [r, 25])), Virtual: 160 };
export const UTILIZATION_ROOMS = ["Room A", "Room B", "Room C", "Room D", "Virtual"];

/* [date(day of Jan), start, hours, title, type, format, room, trainer, department, audience, enrolled, capacity, enrollable] */
type Row = [number, string | null, number, string, EventType, EventFormat, string | null, string | null, string, string, number, number, boolean];
const JANUARY: Row[] = [
  [1, "10:00", 2, "Leadership Skills for Managers", "Leadership", "Virtual", null, "Sarah Ahmed", "Leadership", "Managers", 48, 60, true],
  [1, "13:00", 4, "Communication for Impact", "Workshop", "In-Person", "Room A", "Michael Chen", "All Employees", "All Employees", 22, 24, false],
  [1, "15:00", 1.5, "Town Hall: L&D Updates", "Town Hall", "Virtual", null, "HR Team", "All Employees", "All Employees", 412, 860, false],
  [2, "14:00", 2, "Generative AI at Work", "Webinar", "Virtual", null, "Nadia Islam", "All Employees", "All Employees", 135, 300, false],
  [3, null, 0, "Compliance Training Completion", "Compliance", "Virtual", null, null, "All Employees", "All Departments", 0, 0, false],
  [6, "10:00", 4, "New Hire Orientation", "Onboarding", "In-Person", "Room B", "Meher Afroz", "Human Resources", "January joiners", 18, 20, false],
  [6, "14:00", 4, "Excel Power Skills", "Workshop", "In-Person", "Room B", "Rafiq Islam", "Finance", "Finance", 16, 20, false],
  [7, "14:00", 4, "Data Analytics Workshop", "Workshop", "In-Person", "Room A", "Dr. James Wilson", "IT & Product", "Analysts & PMs", 32, 36, true],
  [9, "11:00", 2, "Q1 Skills Assessment", "Assessment", "Virtual", null, "Rohan Das", "All Employees", "All Employees", 210, 400, false],
  [9, "13:00", 4, "Agile Planning Lab", "Workshop", "In-Person", "Room C", "Omar Faruk", "Engineering", "Engineering", 20, 24, false],
  [9, "16:00", 1.5, "Customer Empathy Webinar", "Webinar", "Virtual", null, "Lina Chowdhury", "Customer Support", "Customer Support", 64, 150, false],
  [10, "15:00", 3, "January Town Hall", "Town Hall", "Hybrid", "Auditorium", "Leadership Team", "All Employees", "All Employees", 380, 860, false],
  [13, "10:00", 2, "Effective Communication", "Webinar", "Virtual", null, "Michael Chen", "All Employees", "All Employees", 56, 100, true],
  [13, "13:00", 4, "Strategic Thinking Circle", "Leadership", "In-Person", "Board Room", "Karim Hossain", "Leadership", "Directors", 12, 14, false],
  [13, "16:00", 1.5, "Remote Onboarding Kickoff", "Onboarding", "Virtual", null, "Sumi Akter", "Human Resources", "Remote joiners", 9, 20, false],
  [15, "13:00", 3, "Product Training (v2.0)", "Product Training", "In-Person", "Studio", "Priya Sharma", "IT & Product", "Product & Support", 28, 30, true],
  [15, "16:00", 1.5, "Sales Playbook Webinar", "Webinar", "Virtual", null, "Zara Ahmed", "Sales", "Sales", 47, 100, false],
  [16, null, 0, "Data Privacy Assessment", "Compliance", "Virtual", null, null, "IT & Product", "IT & Product Teams", 0, 0, false],
  [17, "11:00", 2, "Coaching Conversations", "Leadership", "Virtual", null, "Ayesha Khan", "Leadership", "People managers", 34, 60, false],
  [17, "13:00", 4, "Negotiation Skills Workshop", "Workshop", "In-Person", "Room A", "Tanvir Ahmed", "Sales", "Sales", 21, 24, false],
  [20, "10:00", 4, "Design Thinking Workshop", "Workshop", "In-Person", "Room A", "Elena Gomez", "Marketing", "Marketing", 19, 24, false],
  [20, "14:30", 4, "Lean Operations Bootcamp", "Workshop", "In-Person", "Training Hub", "Tomas Lopez", "Operations", "Operations", 22, 30, false],
  [20, "15:00", 2, "Cybersecurity Knowledge Check", "Assessment", "Virtual", null, "Imran Hossain", "IT & Product", "IT & Product", 88, 200, false],
  [21, "14:00", 2, "Leadership Readiness Assessment", "Assessment", "Virtual", null, "Hasan Karim", "Leadership", "High potentials", 26, 40, false],
  [21, "15:00", 4, "Customer Support Simulation", "Assessment", "In-Person", "Room C", "Lina Chowdhury", "Customer Support", "Customer Support", 15, 20, false],
  [21, "16:00", 1.5, "Compliance Essentials Webinar", "Webinar", "Virtual", null, "Aminul Hasan", "All Employees", "All Employees", 158, 300, false],
  [23, "10:00", 4, "Buddy Program Onboarding", "Onboarding", "In-Person", "Room D", "Meher Afroz", "Human Resources", "January joiners", 16, 20, false],
  [23, "14:00", 4, "Presentation Masterclass", "Workshop", "In-Person", "Room B", "Ruby Sultana", "All Employees", "All Employees", 18, 20, false],
  [24, "15:00", 2, "Wellbeing at Work", "Webinar", "Virtual", null, "Sofia Park", "All Employees", "All Employees", 122, 300, false],
  [27, "11:00", 3, "Product Roadmap Town Hall", "Town Hall", "Hybrid", "Auditorium", "Leadership Team", "All Employees", "All Employees", 344, 860, false],
  [27, "13:00", 3.5, "Leading Through Change", "Leadership", "In-Person", "Room A", "Karim Hossain", "Leadership", "Managers", 20, 24, false],
  [27, "14:00", 4, "Onboarding Deep Dive", "Onboarding", "In-Person", "Room C", "Sumi Akter", "Human Resources", "January joiners", 14, 20, false],
  [27, "16:00", 2, "Cloud Fundamentals Webinar", "Webinar", "Virtual", null, "Omar Faruk", "Engineering", "Engineering", 73, 150, false],
  [28, null, 0, "Code of Conduct Acknowledgement", "Compliance", "Virtual", null, null, "All Employees", "All Employees", 0, 0, false],
  [29, "10:00", 2, "Inclusive Leadership", "Leadership", "Virtual", null, "Ayesha Khan", "All Employees", "All Employees", 41, 80, true],
  [29, "13:00", 3.5, "Storytelling with Data", "Workshop", "In-Person", "Room D", "Dr. James Wilson", "Marketing", "Marketing & Sales", 17, 20, false],
  [29, "14:00", 4, "Financial Modeling Assessment", "Assessment", "In-Person", "Innovation Lab", "Rafiq Islam", "Finance", "Finance", 11, 16, false],
  [29, null, 0, "Information Security Policy Sign-off", "Compliance", "Virtual", null, null, "IT & Product", "IT & Product Teams", 0, 0, false],
  [30, "14:00", 3.5, "Project Management Essentials", "Workshop", "In-Person", "Room B", "Omar Faruk", "Operations", "Operations", 20, 20, true],
  [30, "16:00", 2, "Year-in-Review Webinar", "Webinar", "Virtual", null, "Nadia Islam", "All Employees", "All Employees", 101, 300, false],
  [30, null, 0, "Anti-Harassment Refresher Due", "Compliance", "Virtual", null, null, "All Employees", "All Employees", 0, 0, false],
  [30, null, 0, "Workplace Safety Certification Due", "Compliance", "Virtual", null, null, "Operations", "Operations", 0, 0, false],
];

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

const TITLES: Record<EventType, string[]> = {
  Workshop: ["Time Management Workshop", "Critical Thinking Lab", "Business Writing Workshop", "Process Mapping Workshop", "Feedback Skills Workshop", "SQL for Analysts"],
  Webinar: ["Industry Trends Webinar", "Hybrid Work Tips", "AI Tools Roundup", "Security Awareness Webinar", "Customer Insights Webinar"],
  Compliance: ["Anti-Bribery Training Due", "Data Retention Policy Sign-off", "Fire Safety Refresher Due", "Expense Policy Acknowledgement"],
  Assessment: ["Product Knowledge Check", "Excel Skills Assessment", "Sales Certification Exam", "Leadership 360 Review"],
  Leadership: ["Manager Roundtable", "Executive Coaching Circle", "First-time Manager Lab", "Decision Making Masterclass"],
  Onboarding: ["New Hire Orientation", "Systems Onboarding", "Culture & Values Session"],
  "Town Hall": ["Quarterly Town Hall", "All-Hands Update"],
  "Product Training": ["Product Training (v1.9)", "Feature Launch Training"],
};
const TRAINERS = ["Sarah Ahmed", "Michael Chen", "Priya Sharma", "Ayesha Khan", "Dr. James Wilson", "Rohan Das", "Nadia Islam", "Meher Afroz", "Omar Faruk", "Lina Chowdhury", "Tanvir Ahmed", "Imran Hossain", "Karim Hossain", "Elena Gomez", "Hasan Karim", "Aminul Hasan", "Ruby Sultana", "Sofia Park", "Sumi Akter", "Yusuf Rahman", "Rafiq Islam", "Zara Ahmed", "Tomas Lopez", "HR Team"];
const DEPTS = EVENT_DEPARTMENTS;

/** a generated month that hits the given totals (used for December — last month — and February) */
function month(y: number, m: number, plan: { total: number; compliance: number; virtual: number; rooms: string[]; trainers: number; lastWeek?: number }, seed: number): CalendarEvent[] {
  const rnd = mulberry32(seed);
  const days = new Date(y, m, 0).getDate();
  const weekdays = Array.from({ length: days }, (_, i) => i + 1).filter((d) => { const w = new Date(y, m - 1, d).getDay(); return w > 0 && w < 6 && !(m === 12 && d === 25); });
  const late = plan.lastWeek !== undefined ? weekdays.filter((d) => d >= days - 6) : [];
  const early = plan.lastWeek !== undefined ? weekdays.filter((d) => d < days - 6) : weekdays;
  const dates: number[] = [];
  for (let i = 0; i < plan.total; i++) {
    const pool = plan.lastWeek !== undefined && i < plan.lastWeek ? late : early;
    dates.push(pool[i % pool.length === 0 ? Math.floor(rnd() * pool.length) : Math.floor(rnd() * pool.length)]);
  }
  dates.sort((a, b) => a - b);
  const kinds: ("c" | "v" | "p")[] = [...Array(plan.compliance).fill("c"), ...Array(plan.virtual).fill("v"), ...Array(plan.total - plan.compliance - plan.virtual).fill("p")];
  for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
  const trainers = TRAINERS.slice(0, plan.trainers);
  let t = 0;
  let r = 0;
  return dates.map((d, i) => {
    const kind = kinds[i];
    const type: EventType = kind === "c" ? "Compliance" : kind === "v" ? (["Webinar", "Webinar", "Leadership", "Assessment", "Onboarding"] as EventType[])[Math.floor(rnd() * 5)] : (["Workshop", "Workshop", "Workshop", "Leadership", "Assessment", "Onboarding", "Product Training"] as EventType[])[Math.floor(rnd() * 7)];
    const titles = TITLES[type];
    const virtual = kind === "v";
    const capacity = kind === "c" ? 0 : virtual ? 100 + Math.floor(rnd() * 200) : 16 + Math.floor(rnd() * 14);
    return {
      id: `ev-${y}${String(m).padStart(2, "0")}${String(d).padStart(2, "0")}-${i + 1}`,
      title: titles[Math.floor(rnd() * titles.length)],
      type,
      date: iso(y, m, d),
      start: kind === "c" ? null : ["09:30", "10:00", "11:00", "13:00", "14:00", "15:00"][Math.floor(rnd() * 6)],
      hours: kind === "c" ? 0 : virtual ? (rnd() < 0.5 ? 1.5 : 2) : [3, 3.5, 4][Math.floor(rnd() * 3)],
      trainer: kind === "c" ? null : trainers[t++ % trainers.length],
      department: DEPTS[Math.floor(rnd() * DEPTS.length)],
      audience: "",
      format: virtual || kind === "c" ? "Virtual" : "In-Person",
      room: kind === "p" ? plan.rooms[r++ % plan.rooms.length] : null,
      enrolled: kind === "c" ? 0 : Math.floor(capacity * (0.55 + rnd() * 0.4)),
      capacity,
      enrollable: kind !== "c" && rnd() < 0.35,
      remindersSent: 0,
    } satisfies CalendarEvent;
  }).map((e) => ({ ...e, audience: e.department }));
}

const JAN: CalendarEvent[] = JANUARY.map(([d, start, hours, title, type, format, room, trainer, department, audience, enrolled, capacity, enrollable], i) => ({
  id: `ev-202501${String(d).padStart(2, "0")}-${i + 1}`, title, type, date: iso(2025, 1, d), start, hours, trainer, department, audience, format, room, enrolled, capacity, enrollable, remindersSent: 0,
}));
const DEC = month(2024, 12, { total: 36, compliance: 4, virtual: 13, rooms: ROOMS.filter((r) => r !== "Training Hub"), trainers: 20, lastWeek: 6 }, 1912);
const FEB = month(2025, 2, { total: 34, compliance: 5, virtual: 12, rooms: ROOMS, trainers: 22 }, 2202);

export const CALENDAR_EVENTS: CalendarEvent[] = [...DEC, ...JAN, ...FEB];
