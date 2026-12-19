// Organization Admin / HR-L&D — Screen 3 (Manage Training Programs).
// Seed data for the local server store (see lib/server/platformSeeds.ts).
// The KPI cards, tab counts and table are all derived from these records.

export type ProgramStatus = "Ongoing" | "Upcoming" | "Completed" | "Draft";

export interface OrgProgram {
  id: string;
  name: string;
  description: string;
  category: string;
  /** ISO dates (yyyy-mm-dd) */
  startDate: string;
  endDate: string;
  enrolled: number;
  /** % of enrolled learners who completed the program */
  completion: number;
  status: ProgramStatus;
  /** average learner rating (0 when not rated yet) */
  rating: number;
  /** values a month ago — used for the "vs last month" trends */
  prevEnrolled: number;
  prevCompletion: number;
  prevRating: number;
  /** epoch ms the program was created */
  createdAt: number;
  trainer: string;
  capacity: number;
}

/** The dataset's "now" for this screen. */
export const PROGRAMS_NOW = new Date(2025, 9, 15, 12, 0).getTime();
const DAY = 24 * 3600_000;

export const PROGRAM_CATEGORIES = ["Leadership", "Soft Skills", "Productivity", "Compliance", "Culture", "Technical", "Management"];

export const ORG_PROGRAMS: OrgProgram[] = [
  { id: "prg-1", name: "Leadership Essentials", description: "Build leadership skills for future leaders", category: "Leadership", startDate: "2025-09-01", endDate: "2025-09-30", enrolled: 48, completion: 75, status: "Ongoing", rating: 4.7, prevEnrolled: 44, prevCompletion: 68, prevRating: 4.4, createdAt: PROGRAMS_NOW - 70 * DAY, trainer: "Dr. Sarah Khan", capacity: 60 },
  { id: "prg-2", name: "Effective Communication", description: "Improve workplace communication", category: "Soft Skills", startDate: "2025-09-15", endDate: "2025-10-15", enrolled: 62, completion: 68, status: "Ongoing", rating: 4.5, prevEnrolled: 55, prevCompletion: 63, prevRating: 4.2, createdAt: PROGRAMS_NOW - 60 * DAY, trainer: "Anita Desai", capacity: 70 },
  { id: "prg-3", name: "Time Management", description: "Be more productive and focused", category: "Productivity", startDate: "2025-10-01", endDate: "2025-10-31", enrolled: 35, completion: 40, status: "Ongoing", rating: 4.3, prevEnrolled: 31, prevCompletion: 37, prevRating: 4.0, createdAt: PROGRAMS_NOW - 45 * DAY, trainer: "Daniel Kim", capacity: 40 },
  { id: "prg-4", name: "Workplace Safety", description: "Safety first, always", category: "Compliance", startDate: "2025-10-10", endDate: "2025-11-10", enrolled: 78, completion: 20, status: "Ongoing", rating: 4.4, prevEnrolled: 70, prevCompletion: 16, prevRating: 4.1, createdAt: PROGRAMS_NOW - 40 * DAY, trainer: "James Wilson", capacity: 100 },
  { id: "prg-5", name: "Diversity & Inclusion", description: "Build an inclusive workplace", category: "Culture", startDate: "2025-09-01", endDate: "2025-09-30", enrolled: 56, completion: 100, status: "Completed", rating: 4.9, prevEnrolled: 52, prevCompletion: 96, prevRating: 4.6, createdAt: PROGRAMS_NOW - 90 * DAY, trainer: "Dr. Sarah Khan", capacity: 60 },
  { id: "prg-6", name: "Advanced Excel", description: "Boost your data skills", category: "Technical", startDate: "2025-11-05", endDate: "2025-12-05", enrolled: 0, completion: 0, status: "Upcoming", rating: 0, prevEnrolled: 0, prevCompletion: 0, prevRating: 0, createdAt: PROGRAMS_NOW - 12 * DAY, trainer: "Rahul Mehta", capacity: 35 },
  { id: "prg-7", name: "Project Management Basics", description: "Plan, run and deliver projects on time", category: "Management", startDate: "2025-10-15", endDate: "2025-11-15", enrolled: 22, completion: 64, status: "Ongoing", rating: 4.6, prevEnrolled: 20, prevCompletion: 60, prevRating: 4.3, createdAt: PROGRAMS_NOW - 50 * DAY, trainer: "Daniel Kim", capacity: 30 },
  { id: "prg-8", name: "Customer Service Excellence", description: "Deliver delightful customer experiences", category: "Soft Skills", startDate: "2025-09-20", endDate: "2025-10-20", enrolled: 18, completion: 57, status: "Ongoing", rating: 4.5, prevEnrolled: 16, prevCompletion: 52, prevRating: 4.2, createdAt: PROGRAMS_NOW - 55 * DAY, trainer: "Maria Lopez", capacity: 25 },
  { id: "prg-9", name: "Data Privacy & GDPR", description: "Handle personal data the right way", category: "Compliance", startDate: "2025-08-01", endDate: "2025-08-31", enrolled: 27, completion: 100, status: "Completed", rating: 4.9, prevEnrolled: 21, prevCompletion: 93, prevRating: 4.7, createdAt: PROGRAMS_NOW - 100 * DAY, trainer: "James Wilson", capacity: 30 },
  { id: "prg-10", name: "Emotional Intelligence", description: "Understand and manage emotions at work", category: "Leadership", startDate: "2025-11-10", endDate: "2025-12-10", enrolled: 0, completion: 0, status: "Upcoming", rating: 0, prevEnrolled: 0, prevCompletion: 0, prevRating: 0, createdAt: PROGRAMS_NOW - 35 * DAY, trainer: "Anita Desai", capacity: 40 },
  { id: "prg-11", name: "Python for Beginners", description: "Automate everyday work with Python", category: "Technical", startDate: "2025-12-01", endDate: "2025-12-31", enrolled: 0, completion: 0, status: "Upcoming", rating: 0, prevEnrolled: 0, prevCompletion: 0, prevRating: 0, createdAt: PROGRAMS_NOW - 8 * DAY, trainer: "Rahul Mehta", capacity: 30 },
  { id: "prg-12", name: "Conflict Resolution", description: "Turn disagreements into progress", category: "Culture", startDate: "2025-11-15", endDate: "2025-12-15", enrolled: 0, completion: 0, status: "Upcoming", rating: 0, prevEnrolled: 0, prevCompletion: 0, prevRating: 0, createdAt: PROGRAMS_NOW - 38 * DAY, trainer: "Maria Lopez", capacity: 25 },
];
