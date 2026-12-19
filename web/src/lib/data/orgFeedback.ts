/**
 * Organization Admin — Screen 15 (Feedback & Surveys).
 *
 * Surveys hold their responses (split by feedback category and by month), invitations, scores and reviews
 * still pending. Course and trainer ratings record which survey each rating came from, so filtering the
 * survey list re-computes every KPI, the type distribution, the rating tables and the response trend.
 */

export type SurveyType = "Training Feedback" | "Trainer Review" | "Course Feedback" | "Program Evaluation" | "Pulse Survey" | "Platform Feedback";
export type SurveyStatus = "Active" | "Closing Soon" | "Scheduled" | "Draft" | "Completed";
export type FeedbackCategory = "Course Feedback" | "Trainer Review" | "Program Evaluation" | "General Feedback" | "Pulse Survey";
export type FeedbackUpdateKind = "positive" | "star" | "doc" | "neutral" | "negative" | "info";

export interface Survey {
  id: string;
  name: string;
  audience: string;
  type: SurveyType;
  status: SurveyStatus;
  /** ISO dates */
  launchedOn: string;
  dueDate: string;
  responses: number;
  invited: number;
  /** sum of overall scores (avg = scoreSum / responses) */
  scoreSum: number;
  byCategory: Partial<Record<FeedbackCategory, number>>;
  /** YYYY-MM → [responses, invited] for the trend chart */
  monthly: Record<string, [number, number]>;
  pendingReview: number;
  prevPendingReview: number;
  description: string;
}

export interface RatingSource {
  count: number;
  sum: number;
  prevCount: number;
  prevSum: number;
}

export interface RatedItem {
  id: string;
  name: string;
  sources: Record<string, RatingSource>;
  /** set when an improvement request was sent */
  flaggedAt: number | null;
}

export interface FeedbackUpdate {
  id: string;
  text: string;
  kind: FeedbackUpdateKind;
  surveyId: string | null;
  at: number;
}

export const FEEDBACK_NOW = new Date(2025, 0, 28, 13, 40).getTime();
export const TODAY_ISO = "2025-01-28";
export const DAY_MS = 24 * 3600_000;
/** surveys this new are left out of the response rate — invitations have only just gone out */
export const RATE_GRACE_DAYS = 7;

export const SURVEY_TYPES: SurveyType[] = ["Training Feedback", "Trainer Review", "Course Feedback", "Program Evaluation", "Pulse Survey", "Platform Feedback"];
export const SURVEY_STATUSES: SurveyStatus[] = ["Active", "Closing Soon", "Scheduled", "Draft", "Completed"];
export const AUDIENCES = ["All Employees", "Managers", "New Hires", "Sales & Marketing", "Technology", "Operations"];
export const FEEDBACK_CATEGORIES: FeedbackCategory[] = ["Course Feedback", "Trainer Review", "Program Evaluation", "General Feedback", "Pulse Survey"];
export const TREND_MONTHS = [
  { key: "2024-08", label: "Aug" }, { key: "2024-09", label: "Sep" }, { key: "2024-10", label: "Oct" },
  { key: "2024-11", label: "Nov" }, { key: "2024-12", label: "Dec" }, { key: "2025-01", label: "Jan" },
];
const MONTH_RATE = [0.62, 0.67, 0.71, 0.76, 0.78, 0.82];

/* [id, name, audience, type, status, launched, due, avg score, pendingReview, prevPending, byCategory, monthly responses Aug..Jan, description] */
type Row = [string, string, string, SurveyType, SurveyStatus, string, string, number, number, number, Partial<Record<FeedbackCategory, number>>, number[], string];
const ROWS: Row[] = [
  ["sv-1", "Post-Training Evaluation", "All Employees", "Training Feedback", "Active", "2024-03-04", "2025-01-31", 4.4, 28, 26, { "Course Feedback": 180, "Trainer Review": 120, "Program Evaluation": 120 }, [50, 55, 55, 50, 20, 10], "Sent automatically after every instructor-led session."],
  ["sv-2", "Trainer Effectiveness Survey", "All Employees", "Trainer Review", "Active", "2024-10-01", "2025-02-15", 4.6, 22, 20, { "Trainer Review": 310 }, [0, 0, 60, 80, 75, 95], "Quarterly review of facilitation, clarity and engagement."],
  ["sv-3", "Course Satisfaction Review", "All Employees", "Course Feedback", "Active", "2024-05-06", "2025-02-28", 4.2, 30, 29, { "Course Feedback": 520, "General Feedback": 8 }, [60, 65, 65, 55, 22, 6], "Ratings and comments on self-paced and blended courses."],
  ["sv-4", "Leadership Program Feedback", "Managers", "Program Evaluation", "Closing Soon", "2024-11-04", "2025-03-15", 4.5, 14, 12, { "Trainer Review": 40, "Program Evaluation": 176 }, [0, 0, 0, 70, 66, 80], "Cohort evaluation of the leadership development program."],
  ["sv-5", "Safety Training Pulse Survey", "All Employees", "Pulse Survey", "Active", "2024-09-02", "2025-03-31", 4.1, 12, 11, { "Course Feedback": 160, "Pulse Survey": 197, "General Feedback": 21 }, [0, 50, 70, 80, 78, 100], "Three-question pulse after safety drills and trainings."],
  ["sv-6", "Diversity & Inclusion Feedback", "All Employees", "Program Evaluation", "Draft", "2024-12-02", "2025-04-15", 4.3, 8, 8, { "Trainer Review": 41, "Program Evaluation": 107, "General Feedback": 44 }, [0, 0, 0, 0, 70, 122], "Being revised for the next D&I cohort; earlier responses are kept."],
  ["sv-7", "Learning Platform Experience", "All Employees", "Platform Feedback", "Active", "2024-08-05", "2025-04-30", 4.0, 10, 9, { "Program Evaluation": 41, "General Feedback": 223 }, [40, 40, 40, 45, 44, 55], "Usability and content discovery on the learning platform."],
  ["sv-8", "Compliance Training Feedback", "All Employees", "Training Feedback", "Completed", "2024-04-01", "2025-01-20", 4.3, 0, 0, { "Course Feedback": 78, "Trainer Review": 82 }, [30, 30, 30, 30, 10, 0], "Closed after the annual compliance cycle."],
  ["sv-9", "New Hire Onboarding Survey", "New Hires", "Program Evaluation", "Active", "2025-01-27", "2025-02-10", 0, 0, 0, {}, [0, 0, 0, 0, 0, 0], "First-week onboarding experience for January joiners."],
  ["sv-10", "Manager Coaching Pulse", "Managers", "Pulse Survey", "Active", "2025-01-28", "2025-03-01", 0, 0, 0, {}, [0, 0, 0, 0, 0, 0], "How managers are using coaching conversations."],
  ["sv-11", "Q1 Learning Needs Assessment", "All Employees", "Training Feedback", "Scheduled", "2025-02-03", "2025-03-31", 0, 0, 0, {}, [0, 0, 0, 0, 0, 0], "Collects training priorities for Q1 planning."],
  ["sv-12", "Mentorship Program Evaluation", "Managers", "Program Evaluation", "Draft", "2025-02-17", "2025-04-30", 0, 0, 0, {}, [0, 0, 0, 0, 0, 0], "Draft questions for the mentorship pilot."],
];
/** invitations already out for the two newest surveys */
const NEW_INVITES: Record<string, number> = { "sv-9": 24, "sv-10": 82 };
/** pre-August invitations per pre-August response (keeps the overall rate at 78%) */
const PRE_AUG_INVITE_FACTOR = 1.02;

function buildSurveys(): Survey[] {
  return ROWS.map(([id, name, audience, type, status, launchedOn, dueDate, avg, pendingReview, prevPendingReview, byCategory, months, description]) => {
    const responses = Object.values(byCategory).reduce((s, v) => s + (v ?? 0), 0);
    const monthly: Record<string, [number, number]> = {};
    let invited = 0;
    TREND_MONTHS.forEach((m, i) => {
      if (!months[i]) return;
      const inv = Math.round(months[i] / MONTH_RATE[i]);
      monthly[m.key] = [months[i], inv];
      invited += inv;
    });
    const pre = responses - months.reduce((s, v) => s + v, 0);
    invited += Math.round(pre * PRE_AUG_INVITE_FACTOR) + (NEW_INVITES[id] ?? 0);
    return { id, name, audience, type, status, launchedOn, dueDate, responses, invited, scoreSum: +(avg * responses).toFixed(1), byCategory, monthly, pendingReview, prevPendingReview, description };
  });
}
export const FEEDBACK_SURVEYS: Survey[] = buildSurveys();

/* rated items: [name, average now, [surveyId, ratings][]] — the first five of each match the design */
type RatedSpec = [string, number, [string, number][]];
const COURSES: RatedSpec[] = [
  ["Leadership Essentials", 4.8, [["sv-4", 200], ["sv-1", 120]]],
  ["Data Privacy & Protection", 4.6, [["sv-3", 120], ["sv-8", 100], ["sv-1", 78]]],
  ["Diversity & Inclusion", 4.5, [["sv-6", 180], ["sv-3", 76]]],
  ["Effective Communication", 4.4, [["sv-1", 150], ["sv-3", 162]]],
  ["Workplace Safety", 4.3, [["sv-5", 300], ["sv-8", 60], ["sv-3", 50]]],
  ["Project Management Basics", 4.0, [["sv-1", 72]]],
  ["Excel for Business", 3.9, [["sv-3", 120]]],
  ["Customer Service Excellence", 3.8, [["sv-7", 100], ["sv-2", 50]]],
  ["Cybersecurity Awareness", 3.6, [["sv-5", 78], ["sv-7", 122]]],
];
const TRAINERS: RatedSpec[] = [
  ["Sarah Ahmed", 4.8, [["sv-2", 150], ["sv-1", 134]]],
  ["Michael Chen", 4.6, [["sv-2", 100], ["sv-4", 156]]],
  ["Priya Sharma", 4.5, [["sv-1", 131], ["sv-8", 100]]],
  ["David Wilson", 4.4, [["sv-5", 198]]],
  ["Ayesha Khan", 4.3, [["sv-6", 120], ["sv-3", 56]]],
  ["Rohan Das", 4.2, [["sv-3", 150]]],
  ["Nadia Islam", 4.1, [["sv-5", 120]]],
];

/** per-source averages wobble a little around the item's average; the last source absorbs the rounding */
function buildRated(specs: RatedSpec[], prefix: string, prevDrop: number): RatedItem[] {
  const OFFSETS = [0.12, -0.08, 0.05];
  return specs.map(([name, avg, srcs], i) => {
    const total = srcs.reduce((s, [, c]) => s + c, 0);
    const targetSum = avg * total;
    let used = 0;
    const sources: Record<string, RatingSource> = {};
    srcs.forEach(([sid, count], k) => {
      const last = k === srcs.length - 1;
      const sum = last ? targetSum - used : Math.min(5 * count, (avg + OFFSETS[k % OFFSETS.length]) * count);
      used += sum;
      const prevCount = Math.round(count * 0.86);
      sources[sid] = { count, sum: +sum.toFixed(2), prevCount, prevSum: +(prevCount * Math.max(1, sum / count - prevDrop)).toFixed(2) };
    });
    return { id: `${prefix}-${i + 1}`, name, sources, flaggedAt: null };
  });
}
export const FEEDBACK_COURSES: RatedItem[] = buildRated(COURSES, "fc", 0.2);
export const FEEDBACK_TRAINERS: RatedItem[] = buildRated(TRAINERS, "ft", 0.3);

const at = (d: number, h: number, m: number) => new Date(2025, 0, d, h, m).getTime();
export const FEEDBACK_UPDATES: FeedbackUpdate[] = [
  { id: "fu-1", text: "New course rating received for Workplace Safety", kind: "positive", surveyId: "sv-5", at: at(28, 12, 40) },
  { id: "fu-2", text: "Trainer review submitted for John Smith", kind: "star", surveyId: "sv-2", at: at(28, 10, 40) },
  { id: "fu-3", text: "42 new responses for Post-Training Evaluation", kind: "doc", surveyId: "sv-1", at: at(28, 10, 24) },
  { id: "fu-4", text: "Average rating increased to 4.4 for Data Privacy", kind: "positive", surveyId: "sv-3", at: at(27, 16, 15) },
  { id: "fu-5", text: "New feedback on Leadership Program", kind: "neutral", surveyId: "sv-4", at: at(26, 11, 8) },
  { id: "fu-6", text: "Manager Coaching Pulse launched to 82 managers", kind: "info", surveyId: "sv-10", at: at(26, 9, 30) },
  { id: "fu-7", text: "New Hire Onboarding Survey sent to 24 new hires", kind: "info", surveyId: "sv-9", at: at(25, 15, 5) },
  { id: "fu-8", text: "Learning Platform Experience flagged 6 usability issues", kind: "negative", surveyId: "sv-7", at: at(24, 14, 20) },
  { id: "fu-9", text: "Compliance Training Feedback closed with 160 responses", kind: "doc", surveyId: "sv-8", at: at(20, 17, 0) },
];
