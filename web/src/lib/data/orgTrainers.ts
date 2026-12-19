// Organization Admin / HR-L&D — Screen 7 (Trainers).
// Seed data for the local server store (see lib/server/platformSeeds.ts).
// Every KPI, chart and list on the screen is derived from these records.

export type TrainerType = "Internal" | "External" | "Guest";
export type TrainerStatus = "Active" | "Inactive" | "On Leave";
export type SessionMode = "Virtual" | "In-person";

export interface OrgTrainer {
  id: string;
  name: string;
  title: string;
  type: TrainerType;
  expertise: string[];
  assignedCourses: number;
  /** average learner rating, 0–5 */
  rating: number;
  /** learner satisfaction score, % (drives "Top Performing Trainers") */
  score: number;
  status: TrainerStatus;
  avatarUrl?: string;
  email: string;
  bio: string;
  department: string;
  courses: string[];
  hoursTaught: number;
  /** values a month ago — used for the "from last month" trends */
  prevRating: number;
  prevStatus: TrainerStatus | null;
  /** epoch ms */
  createdAt: number;
}

export interface OrgTrainerSession {
  id: string;
  trainerId: string;
  title: string;
  /** ISO yyyy-mm-dd */
  date: string;
  start: string;
  end: string;
  mode: SessionMode;
  location: string;
  attendees: number;
}

export type ApplicationStatus = "Pending" | "Approved" | "Rejected";

export interface OrgTrainerApplication {
  id: string;
  name: string;
  title: string;
  type: TrainerType;
  expertise: string[];
  email: string;
  experience: string;
  notes: string;
  /** epoch ms */
  appliedAt: number;
  status: ApplicationStatus;
  decidedAt: number | null;
}

export type TrainerUpdateIcon = "session" | "course" | "rating" | "join" | "profile" | "status";

export interface OrgTrainerUpdate {
  id: string;
  trainerName: string;
  text: string;
  icon: TrainerUpdateIcon;
  /** epoch ms, newest first */
  at: number;
}

export const TRAINERS_NOW = new Date(2025, 2, 17, 12, 0).getTime();
export const TRAINERS_MONTH_START = new Date(2025, 2, 1).getTime();
export const DAY_MS = 24 * 3600_000;
const HOUR = 3600_000;

export const TRAINER_EXPERTISE = [
  "Leadership", "Strategic Management", "Communication", "Executive Coaching", "Product Management", "Agile & Scrum",
  "Diversity & Inclusion", "Workplace Culture", "AI & Data Science", "Digital Transformation", "Career Development",
];

interface RosterRow {
  id: string;
  name: string;
  title: string;
  type: TrainerType;
  expertise: string[];
  assignedCourses: number;
  upcomingSessions: number;
  rating: number;
  status: "Active" | "Inactive";
  avatarUrl?: string;
  email?: string;
  bio?: string;
  coursesList?: string[];
  department?: string;
  totalHoursTaught?: number;
  completionRate?: number;
}

const ROSTER: RosterRow[] = [
  {
    id: "tr-1",
    name: "Dr. Arif Hossain",
    title: "Senior Learning Consultant",
    type: "Internal",
    expertise: ["Leadership", "Strategic Management"],
    assignedCourses: 4,
    upcomingSessions: 3,
    rating: 4.8,
    status: "Active",
    avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
    email: "arif.hossain@acmecorp.com",
    department: "Executive Leadership & Strategy",
    totalHoursTaught: 184,
    completionRate: 96,
    bio: "Ph.D. in Organizational Psychology with 14+ years of executive coaching and corporate transformation experience across multinational enterprises.",
    coursesList: ["Leadership in the Digital Age", "Strategic Management Foundations", "Executive Presence & Influence", "Change Management Mastery"],
  },
  {
    id: "tr-2",
    name: "Sarah Khan",
    title: "External Leadership Coach",
    type: "External",
    expertise: ["Communication", "Executive Coaching"],
    assignedCourses: 6,
    upcomingSessions: 5,
    rating: 4.7,
    status: "Active",
    avatarUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
    email: "sarah.khan@catalystcoach.org",
    department: "External Coaching Partner",
    totalHoursTaught: 240,
    completionRate: 94,
    bio: "ICF Master Certified Coach specializing in high-stakes communication, conflict navigation, and cross-functional leadership alignment.",
    coursesList: ["Effective Communication Skills", "Executive Coaching Intensive", "Cross-Functional Negotiation", "Crisis Communication"],
  },
  {
    id: "tr-3",
    name: "Tanvir Ahmed",
    title: "Product Trainer",
    type: "Internal",
    expertise: ["Product Management", "Agile & Scrum"],
    assignedCourses: 5,
    upcomingSessions: 2,
    rating: 4.5,
    status: "Active",
    avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
    email: "tanvir.ahmed@acmecorp.com",
    department: "Product & Engineering",
    totalHoursTaught: 142,
    completionRate: 88,
    bio: "Certified Scrum Master and Principal Product Owner training internal engineering and product teams on sprint agility and discovery frameworks.",
    coursesList: ["Agile Project Management", "Product Discovery & User Journey", "Scrum Framework at Scale", "Roadmap Execution"],
  },
  {
    id: "tr-4",
    name: "Nusrat Jahan",
    title: "DEI & Culture Specialist",
    type: "External",
    expertise: ["Diversity & Inclusion", "Workplace Culture"],
    assignedCourses: 3,
    upcomingSessions: 1,
    rating: 4.6,
    status: "Active",
    avatarUrl: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80",
    email: "nusrat.jahan@cultureforward.io",
    department: "People & Culture Advisory",
    totalHoursTaught: 110,
    completionRate: 92,
    bio: "Keynote speaker and workplace inclusion strategist with extensive research on psychological safety and inclusive management.",
    coursesList: ["Building Inclusive Workplaces", "Unconscious Bias in Decision Making", "Fostering Psychological Safety"],
  },
  {
    id: "tr-5",
    name: "Robert Chen",
    title: "Technology Instructor",
    type: "Guest",
    expertise: ["AI & Data Science", "Digital Transformation"],
    assignedCourses: 2,
    upcomingSessions: 4,
    rating: 4.4,
    status: "Active",
    avatarUrl: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80",
    email: "robert.chen@stanfordalumni.org",
    department: "AI Research & Emerging Tech",
    totalHoursTaught: 96,
    completionRate: 86,
    bio: "Former Big Tech ML lead and guest university lecturer teaching enterprise AI prompt engineering, data pipelines, and automation.",
    coursesList: ["Enterprise AI & GenAI", "Digital Transformation Roadmap"],
  },

  // 43 more trainers; ratings, status and scores are adjusted in buildTrainers()
  { id: "tr-6", name: "Farhana Chowdhury", title: "Talent Development Manager", type: "Internal", expertise: ["Leadership", "Career Development"], assignedCourses: 4, upcomingSessions: 2, rating: 4.3, status: "Active", email: "farhana.c@acmecorp.com" },
  { id: "tr-7", name: "David Miller", title: "Cybersecurity Architect", type: "External", expertise: ["AI & Data Science", "Digital Transformation"], assignedCourses: 3, upcomingSessions: 1, rating: 4.3, status: "Active", email: "david.miller@securesystems.net" },
  { id: "tr-8", name: "Sadia Rahman", title: "UX Research Lead", type: "Internal", expertise: ["Product Management", "Workplace Culture"], assignedCourses: 3, upcomingSessions: 2, rating: 4.2, status: "Active", email: "sadia.r@acmecorp.com" },
  { id: "tr-9", name: "Kamran Siddique", title: "Sales Enablement Director", type: "Internal", expertise: ["Communication", "Strategic Management"], assignedCourses: 5, upcomingSessions: 1, rating: 4.3, status: "Active", email: "kamran.s@acmecorp.com" },
  { id: "tr-10", name: "Elena Rostova", title: "Enterprise Agile Coach", type: "Guest", expertise: ["Agile & Scrum", "Digital Transformation"], assignedCourses: 2, upcomingSessions: 2, rating: 4.2, status: "Active", email: "elena.r@agileadvisors.eu" },
  { id: "tr-11", name: "Nazmul Haque", title: "Health & Safety Compliance Officer", type: "Internal", expertise: ["Strategic Management", "Workplace Culture"], assignedCourses: 4, upcomingSessions: 3, rating: 4.3, status: "Active", email: "nazmul.h@acmecorp.com" },
  { id: "tr-12", name: "Priya Sharma", title: "Negotiation & Influence Coach", type: "External", expertise: ["Communication", "Executive Coaching"], assignedCourses: 4, upcomingSessions: 2, rating: 4.3, status: "Active", email: "priya.sharma@negotiatepro.in" },
  { id: "tr-13", name: "Zubair Kabir", title: "Cloud Systems Specialist", type: "Internal", expertise: ["AI & Data Science", "Digital Transformation"], assignedCourses: 3, upcomingSessions: 0, rating: 4.1, status: "Active", email: "zubair.k@acmecorp.com" },
  { id: "tr-14", name: "Mahira Khan", title: "HR Compliance Specialist", type: "Internal", expertise: ["Diversity & Inclusion", "Workplace Culture"], assignedCourses: 3, upcomingSessions: 1, rating: 4.2, status: "Active", email: "mahira.k@acmecorp.com" },
  { id: "tr-15", name: "James Anderson", title: "Finance for Non-Finance Trainers", type: "External", expertise: ["Strategic Management", "Leadership"], assignedCourses: 2, upcomingSessions: 1, rating: 4.2, status: "Active", email: "james.a@financeacademy.co.uk" },
  { id: "tr-16", name: "Tasnim Sultana", title: "People Analytics Lead", type: "Internal", expertise: ["AI & Data Science", "Strategic Management"], assignedCourses: 3, upcomingSessions: 1, rating: 4.3, status: "Active", email: "tasnim.s@acmecorp.com" },
  { id: "tr-17", name: "Marcus Brody", title: "Design Thinking Facilitator", type: "Guest", expertise: ["Product Management", "Communication"], assignedCourses: 1, upcomingSessions: 1, rating: 4.1, status: "Active", email: "marcus.b@designthinking.org" },
  { id: "tr-18", name: "Rezaul Karim", title: "Engineering Onboarding Lead", type: "Internal", expertise: ["Agile & Scrum", "Product Management"], assignedCourses: 4, upcomingSessions: 2, rating: 4.2, status: "Active", email: "rezaul.k@acmecorp.com" },
  { id: "tr-19", name: "Ananya Sen", title: "Emotional Intelligence Coach", type: "External", expertise: ["Communication", "Executive Coaching"], assignedCourses: 3, upcomingSessions: 2, rating: 4.3, status: "Active", email: "ananya.sen@eqleadership.com" },
  { id: "tr-20", name: "Habib Ullah", title: "Quality Assurance Mentor", type: "Internal", expertise: ["Product Management", "Strategic Management"], assignedCourses: 2, upcomingSessions: 0, rating: 4.1, status: "Active", email: "habib.u@acmecorp.com" },
  { id: "tr-21", name: "Sophie Martin", title: "Crisis Management Consultant", type: "External", expertise: ["Leadership", "Strategic Management"], assignedCourses: 2, upcomingSessions: 1, rating: 4.2, status: "Active", email: "sophie.m@resiliencegroup.fr" },
  { id: "tr-22", name: "Aftab Mahmud", title: "Data Governance Lead", type: "Internal", expertise: ["AI & Data Science", "Strategic Management"], assignedCourses: 3, upcomingSessions: 1, rating: 4.2, status: "Active", email: "aftab.m@acmecorp.com" },
  { id: "tr-23", name: "Rina Akter", title: "Workplace Well-being Counselor", type: "Internal", expertise: ["Workplace Culture", "Diversity & Inclusion"], assignedCourses: 4, upcomingSessions: 2, rating: 4.3, status: "Active", email: "rina.a@acmecorp.com" },
  { id: "tr-24", name: "Vikram Malhotra", title: "Global Supply Chain Trainer", type: "Guest", expertise: ["Strategic Management", "Agile & Scrum"], assignedCourses: 2, upcomingSessions: 0, rating: 4.0, status: "Active", email: "vikram.m@supplyglobal.org" },
  { id: "tr-25", name: "Faisal Mostafa", title: "Solutions Architecture Coach", type: "Internal", expertise: ["AI & Data Science", "Digital Transformation"], assignedCourses: 3, upcomingSessions: 1, rating: 4.3, status: "Active", email: "faisal.m@acmecorp.com" },
  { id: "tr-26", name: "Linda Watson", title: "Executive Storytelling Trainer", type: "External", expertise: ["Communication", "Leadership"], assignedCourses: 4, upcomingSessions: 2, rating: 4.3, status: "Active", email: "linda.watson@storycorp.com" },
  { id: "tr-27", name: "Shakil Anwar", title: "Customer Success Coach", type: "Internal", expertise: ["Communication", "Workplace Culture"], assignedCourses: 3, upcomingSessions: 1, rating: 4.2, status: "Active", email: "shakil.a@acmecorp.com" },
  { id: "tr-28", name: "Afia Begum", title: "Leadership Ethics Facilitator", type: "Internal", expertise: ["Leadership", "Workplace Culture"], assignedCourses: 2, upcomingSessions: 0, rating: 4.2, status: "Active", email: "afia.b@acmecorp.com" },
  { id: "tr-29", name: "Carlos Mendez", title: "Cross-Cultural Management Coach", type: "External", expertise: ["Workplace Culture", "Diversity & Inclusion"], assignedCourses: 3, upcomingSessions: 1, rating: 4.3, status: "Active", email: "carlos.m@globalworkplace.es" },
  { id: "tr-30", name: "Tariq Jamil", title: "Performance Management Coach", type: "External", expertise: ["Leadership", "Executive Coaching"], assignedCourses: 3, upcomingSessions: 1, rating: 4.2, status: "Active", email: "tariq.jamil@peakperformance.co" },
  { id: "tr-31", name: "Fatima Noor", title: "Inclusive Hiring Facilitator", type: "Internal", expertise: ["Diversity & Inclusion", "Workplace Culture"], assignedCourses: 2, upcomingSessions: 1, rating: 4.3, status: "Active", email: "fatima.n@acmecorp.com" },
  { id: "tr-32", name: "Michael Chang", title: "DevOps & Cloud Culture Trainer", type: "External", expertise: ["AI & Data Science", "Agile & Scrum"], assignedCourses: 3, upcomingSessions: 2, rating: 4.2, status: "Active", email: "michael.c@devopsedge.io" },
  { id: "tr-33", name: "Tahmina Alam", title: "Organizational Onboarding Specialist", type: "Internal", expertise: ["Workplace Culture", "Communication"], assignedCourses: 4, upcomingSessions: 2, rating: 4.3, status: "Active", email: "tahmina.a@acmecorp.com" },
  { id: "tr-34", name: "Zahid Hasan", title: "Frontline Leadership Trainer", type: "Internal", expertise: ["Leadership", "Product Management"], assignedCourses: 3, upcomingSessions: 1, rating: 4.1, status: "Active", email: "zahid.h@acmecorp.com" },
  { id: "tr-35", name: "Clara Oswald", title: "Design Systems & Collaboration", type: "Guest", expertise: ["Product Management", "Communication"], assignedCourses: 1, upcomingSessions: 0, rating: 4.0, status: "Active", email: "clara.o@designguild.org" },
  { id: "tr-36", name: "Rashedul Islam", title: "Enterprise Security Awareness", type: "Internal", expertise: ["Digital Transformation", "Strategic Management"], assignedCourses: 3, upcomingSessions: 1, rating: 4.3, status: "Active", email: "rashed.i@acmecorp.com" },
  { id: "tr-37", name: "Nasreen Pervin", title: "Public Speaking & Keynote Coach", type: "External", expertise: ["Communication", "Executive Coaching"], assignedCourses: 3, upcomingSessions: 1, rating: 4.3, status: "Active", email: "nasreen.p@speechacademy.com" },
  { id: "tr-38", name: "Arman Ullah", title: "Continuous Delivery Coach", type: "Internal", expertise: ["Agile & Scrum", "AI & Data Science"], assignedCourses: 2, upcomingSessions: 0, rating: 4.1, status: "Active", email: "arman.u@acmecorp.com" },
  { id: "tr-39", name: "Shirin Sharmin", title: "Women in Tech Mentorship Lead", type: "Internal", expertise: ["Leadership", "Diversity & Inclusion"], assignedCourses: 3, upcomingSessions: 2, rating: 4.3, status: "Active", email: "shirin.s@acmecorp.com" },
  { id: "tr-40", name: "Alexei Volkov", title: "Big Data & Machine Learning Trainer", type: "Guest", expertise: ["AI & Data Science", "Digital Transformation"], assignedCourses: 2, upcomingSessions: 1, rating: 4.2, status: "Active", email: "alexei.v@datascienceglobal.io" },
  { id: "tr-41", name: "Mahfuzur Rahman", title: "Conflict Resolution Facilitator", type: "Internal", expertise: ["Communication", "Workplace Culture"], assignedCourses: 3, upcomingSessions: 1, rating: 4.2, status: "Active", email: "mahfuz.r@acmecorp.com" },
  { id: "tr-42", name: "Meghna Roy", title: "Change Readiness Consultant", type: "External", expertise: ["Strategic Management", "Leadership"], assignedCourses: 3, upcomingSessions: 1, rating: 4.3, status: "Active", email: "meghna.roy@transformationlab.in" },
  { id: "tr-43", name: "Asif Iqbal", title: "Operations Strategy Mentor", type: "Internal", expertise: ["Strategic Management", "Agile & Scrum"], assignedCourses: 2, upcomingSessions: 0, rating: 4.1, status: "Active", email: "asif.i@acmecorp.com" },
  { id: "tr-44", name: "Sultana Razia", title: "Empathy & Active Listening Coach", type: "External", expertise: ["Communication", "Workplace Culture"], assignedCourses: 2, upcomingSessions: 1, rating: 4.3, status: "Active", email: "sultana.r@empathylead.org" },
  { id: "tr-45", name: "Shahidul Alam", title: "Internal Audit & Risk Trainer", type: "Internal", expertise: ["Strategic Management", "Leadership"], assignedCourses: 2, upcomingSessions: 0, rating: 4.0, status: "Active", email: "shahid.a@acmecorp.com" },
  { id: "tr-46", name: "Jennifer Wu", title: "Remote Team Collaboration Coach", type: "External", expertise: ["Workplace Culture", "Communication"], assignedCourses: 3, upcomingSessions: 1, rating: 4.3, status: "Active", email: "jennifer.wu@remoteworklab.com" },
  { id: "tr-47", name: "Nayeem Hossain", title: "Product Analytics Facilitator", type: "Internal", expertise: ["Product Management", "AI & Data Science"], assignedCourses: 2, upcomingSessions: 0, rating: 4.0, status: "Inactive", email: "nayeem.h@acmecorp.com" },
  { id: "tr-48", name: "Moniruzzaman", title: "Legacy Systems Transition Trainer", type: "Internal", expertise: ["Digital Transformation", "Agile & Scrum"], assignedCourses: 1, upcomingSessions: 0, rating: 4.0, status: "Inactive", email: "monir.z@acmecorp.com" },
];

/** trainers who joined this month (3 of them external) */
const NEW_THIS_MONTH = new Set(["tr-37", "tr-39", "tr-40", "tr-44", "tr-46"]);
/** status changes: two were active last month and have since been deactivated / sent on leave */
const STATUS_OVERRIDES: Record<string, TrainerStatus> = { "tr-20": "Inactive", "tr-45": "Inactive", "tr-24": "On Leave", "tr-38": "On Leave", "tr-47": "Inactive", "tr-48": "Inactive" };
const WAS_ACTIVE = new Set(["tr-20", "tr-45"]);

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

/** nudge values (within [lo, hi]) one step at a time until they sum to `target` */
function fixSum(values: number[], idx: number[], target: number, lo: number, hi: number) {
  let diff = target - idx.reduce((s, i) => s + values[i], 0);
  for (let pass = 0; diff !== 0 && pass < 200; pass++) {
    for (const i of idx) {
      if (diff === 0) break;
      if (diff > 0 && values[i] < hi) { values[i]++; diff--; }
      else if (diff < 0 && values[i] > lo) { values[i]--; diff++; }
    }
  }
}

const iso = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function buildTrainers(): OrgTrainer[] {
  const rnd = mulberry32(48);
  const trainers: OrgTrainer[] = ROSTER.map((r, i) => {
    const isNew = NEW_THIS_MONTH.has(r.id);
    const status: TrainerStatus = STATUS_OVERRIDES[r.id] ?? "Active";
    return {
      id: r.id,
      name: r.name,
      title: r.title,
      type: r.type,
      expertise: r.expertise,
      assignedCourses: r.assignedCourses,
      rating: r.rating,
      score: r.completionRate ?? 70 + Math.floor(rnd() * 15),
      status,
      avatarUrl: r.avatarUrl,
      email: r.email ?? `${r.name.toLowerCase().replace(/[^a-z]+/g, ".")}@acmecorp.com`,
      bio: r.bio ?? `${r.title} focused on ${r.expertise.join(" and ").toLowerCase()}.`,
      department: r.department ?? (r.type === "Internal" ? "Learning & Development" : r.type === "External" ? "External Partner" : "Guest Faculty"),
      courses: r.coursesList ?? r.expertise.map((e) => `${e} Essentials`),
      hoursTaught: r.totalHoursTaught ?? 20 + Math.floor(rnd() * 120),
      prevRating: 0,
      prevStatus: isNew ? null : WAS_ACTIVE.has(r.id) ? "Active" : status,
      createdAt: isNew ? TRAINERS_MONTH_START + (2 + i % 12) * DAY_MS : TRAINERS_MONTH_START - (60 + i * 23) * DAY_MS,
    };
  });

  // ratings (in tenths): the five featured trainers keep theirs; the active roster averages 4.6
  const tenths = trainers.map((t) => Math.round(t.rating * 10));
  const active = trainers.map((t, i) => (t.status === "Active" ? i : -1)).filter((i) => i >= 0);
  const others = active.filter((i) => i >= 5);
  others.forEach((i) => (tenths[i] = 43 + Math.floor(rnd() * 7)));
  trainers.forEach((t, i) => i >= 5 && t.status !== "Active" && (tenths[i] = 40 + Math.floor(rnd() * 4)));
  fixSum(tenths, others, 46 * active.length - active.filter((i) => i < 5).reduce((s, i) => s + tenths[i], 0), 43, 49);
  // a month ago the same trainers averaged 4.4
  const prev = tenths.map((v) => Math.max(38, v - 2 - (rnd() < 0.3 ? 1 : 0)));
  const prevActive = trainers.map((t, i) => (t.prevStatus === "Active" ? i : -1)).filter((i) => i >= 0);
  fixSum(prev, prevActive, 44 * prevActive.length, 38, 48);
  trainers.forEach((t, i) => {
    t.rating = tenths[i] / 10;
    t.prevRating = prev[i] / 10;
  });
  return trainers;
}

export const ORG_TRAINERS: OrgTrainer[] = buildTrainers();

const SLOTS: [string, string][] = [["9:00 AM", "11:00 AM"], ["10:00 AM", "12:00 PM"], ["11:00 AM", "1:00 PM"], ["2:00 PM", "4:00 PM"], ["3:00 PM", "5:00 PM"]];
const LOCATIONS: Record<SessionMode, string[]> = {
  Virtual: ["Zoom", "Microsoft Teams", "Google Meet"],
  "In-person": ["Training Room A", "Training Room B", "Executive Hall", "Auditorium East"],
};
const day = (offset: number) => iso(TRAINERS_NOW + offset * DAY_MS);

function buildSessions(): OrgTrainerSession[] {
  const rnd = mulberry32(2025);
  const out: OrgTrainerSession[] = [];
  const add = (trainerId: string, title: string, offset: number, slot: number, mode: SessionMode) =>
    out.push({ id: `ts-${out.length + 1}`, trainerId, title, date: day(offset), start: SLOTS[slot][0], end: SLOTS[slot][1], mode, location: LOCATIONS[mode][out.length % LOCATIONS[mode].length], attendees: 12 + Math.floor(rnd() * 45) });

  // featured trainers — the four nearest sessions are the ones in the design
  add("tr-1", "Leadership in the Digital Age", 1, 1, "Virtual");
  add("tr-2", "Effective Communication Skills", 3, 3, "In-person");
  add("tr-3", "Agile Project Management", 5, 2, "Virtual");
  add("tr-4", "Building Inclusive Workplaces", 8, 3, "In-person");
  add("tr-5", "Enterprise AI & GenAI", 10, 1, "Virtual");
  add("tr-2", "Executive Coaching Intensive", 14, 0, "In-person");
  add("tr-1", "Strategic Management Foundations", 17, 2, "Virtual");
  add("tr-5", "Digital Transformation Roadmap", 22, 4, "Virtual");
  add("tr-2", "Cross-Functional Negotiation", 23, 1, "In-person");
  add("tr-1", "Change Management Mastery", 38, 1, "In-person");
  add("tr-2", "Crisis Communication", 36, 3, "Virtual");
  add("tr-2", "Effective Communication Skills — Cohort 2", 50, 3, "In-person");
  add("tr-3", "Scrum Framework at Scale", 42, 2, "Virtual");
  add("tr-5", "Enterprise AI & GenAI — Lab", 44, 0, "Virtual");
  add("tr-5", "Data Pipelines for Leaders", 56, 1, "In-person");

  // the rest of the active roster: 15 more in the next 30 days, 8 later on, 18 in the last 30 days
  const pool = ORG_TRAINERS.filter((t) => t.status === "Active" && !["tr-1", "tr-2", "tr-3", "tr-4", "tr-5"].includes(t.id));
  const topic = (t: OrgTrainer, n: number) => `${t.expertise[n % t.expertise.length]} ${["Workshop", "Masterclass", "Clinic", "Bootcamp"][n % 4]}`;
  for (let k = 0; k < 15; k++) { const t = pool[(k * 7) % pool.length]; add(t.id, topic(t, k), 9 + Math.floor((k * 21) / 15), k % 5, k % 2 ? "In-person" : "Virtual"); }
  for (let k = 0; k < 8; k++) { const t = pool[(k * 5 + 3) % pool.length]; add(t.id, topic(t, k + 1), 32 + k * 4, (k + 2) % 5, k % 3 ? "Virtual" : "In-person"); }
  for (let k = 0; k < 18; k++) { const t = pool[(k * 3 + 1) % pool.length]; add(t.id, topic(t, k + 2), -1 - Math.floor((k * 28) / 18), (k + 1) % 5, k % 2 ? "Virtual" : "In-person"); }
  return out;
}

export const ORG_TRAINER_SESSIONS: OrgTrainerSession[] = buildSessions();

export const ORG_TRAINER_APPLICATIONS: OrgTrainerApplication[] = [
  { id: "app-1", name: "Mahdi Hasan", title: "Senior DevOps Engineer & Cloud Architect", type: "External", expertise: ["AI & Data Science", "Digital Transformation"], email: "mahdi.hasan@cloudcraft.io", experience: "11 years in Kubernetes, AWS and multi-tenant systems", notes: "Wants to teach Cloud Native Architecture and Container Security.", appliedAt: TRAINERS_MONTH_START - 4 * DAY_MS, status: "Pending", decidedAt: null },
  { id: "app-2", name: "Farzana Yeasmin", title: "Head of People Operations", type: "Internal", expertise: ["Workplace Culture", "Leadership"], email: "farzana.y@acmecorp.com", experience: "8 years in talent acquisition, HRBP and engagement", notes: "Proposes an internal cohort on high-performance 1-on-1s.", appliedAt: TRAINERS_NOW - 6 * DAY_MS, status: "Pending", decidedAt: null },
  { id: "app-3", name: "Dr. Arthur Pendleton", title: "Distinguished Fellow in Business Strategy", type: "Guest", expertise: ["Strategic Management", "Executive Coaching"], email: "a.pendleton@oxford-fellows.uk", experience: "20+ years advising boards on resilience", notes: "Guest masterclass series on navigating AI disruption.", appliedAt: TRAINERS_NOW - 2 * DAY_MS, status: "Pending", decidedAt: null },
  { id: "app-4", name: "Jennifer Wu", title: "Remote Team Collaboration Coach", type: "External", expertise: ["Workplace Culture", "Communication"], email: "jennifer.wu@remoteworklab.com", experience: "9 years coaching distributed teams", notes: "Onboarded as an external trainer.", appliedAt: TRAINERS_MONTH_START - 12 * DAY_MS, status: "Approved", decidedAt: TRAINERS_MONTH_START + 3 * DAY_MS },
  { id: "app-5", name: "Sultana Razia", title: "Empathy & Active Listening Coach", type: "External", expertise: ["Communication", "Workplace Culture"], email: "sultana.r@empathylead.org", experience: "7 years in leadership communication", notes: "Onboarded as an external trainer.", appliedAt: TRAINERS_MONTH_START - 9 * DAY_MS, status: "Approved", decidedAt: TRAINERS_MONTH_START + 4 * DAY_MS },
  { id: "app-6", name: "Owen Price", title: "Sales Psychology Speaker", type: "Guest", expertise: ["Communication"], email: "owen@pricetalks.com", experience: "5 years on the keynote circuit", notes: "Not a fit for the current curriculum.", appliedAt: TRAINERS_MONTH_START - 15 * DAY_MS, status: "Rejected", decidedAt: TRAINERS_MONTH_START + 2 * DAY_MS },
  { id: "app-7", name: "Lamia Chowdhury", title: "Agile Delivery Lead", type: "Internal", expertise: ["Agile & Scrum"], email: "lamia.c@acmecorp.com", experience: "6 years leading agile teams", notes: "Asked to reapply after the Q2 curriculum review.", appliedAt: TRAINERS_MONTH_START - 7 * DAY_MS, status: "Rejected", decidedAt: TRAINERS_MONTH_START + 6 * DAY_MS },
];

export const ORG_TRAINER_UPDATES: OrgTrainerUpdate[] = [
  { id: "tu-1", trainerName: "Sarah Khan", text: "New session scheduled for Effective Communication", icon: "session", at: TRAINERS_NOW - 2 * HOUR },
  { id: "tu-2", trainerName: "Tanvir Ahmed", text: "Course content updated: Agile Fundamentals", icon: "course", at: TRAINERS_NOW - 5 * HOUR },
  { id: "tu-3", trainerName: "Nusrat Jahan", text: "Received a new 5-star rating", icon: "rating", at: TRAINERS_NOW - 26 * HOUR },
  { id: "tu-4", trainerName: "Robert Chen", text: "Joined as a guest trainer", icon: "join", at: TRAINERS_NOW - 2 * 24 * HOUR },
  { id: "tu-5", trainerName: "Dr. Arif Hossain", text: "Trainer profile updated", icon: "profile", at: TRAINERS_NOW - 3 * 24 * HOUR },
  { id: "tu-6", trainerName: "Jennifer Wu", text: "Joined as an external trainer", icon: "join", at: TRAINERS_MONTH_START + 4 * 24 * HOUR },
  { id: "tu-7", trainerName: "Habib Ullah", text: "Marked as inactive", icon: "status", at: TRAINERS_MONTH_START + 1 * 24 * HOUR },
];
