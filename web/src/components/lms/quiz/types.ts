export type QuestionType =
  | "mcq_single"
  | "mcq_multi"
  | "true_false"
  | "short_answer"
  | "fill_in_blank"
  | "matching_ordering"
  | "written_descriptive";

export interface Choice {
  id: string;
  text: string;
}

export interface Criterion {
  criterion: string;
  maxPoints: number;
  description?: string;
}

/** A question as the learner sees it: no answer keys. */
export interface QuizQuestion {
  id: string;
  type: QuestionType;
  prompt: string;
  points: number;
  options?: Choice[];
  blanks?: { index: number; choices?: string[] }[];
  items?: Choice[];
  left?: Choice[];
  right?: Choice[];
  minWords?: number;
  allowAttachment?: boolean;
  rubric?: Criterion[];
}

export interface AnswerValue {
  optionId?: string;
  optionIds?: string[];
  value?: boolean;
  text?: string;
  blanks?: { index: number; value: string }[];
  orderedIds?: string[];
  pairs?: { leftId: string; rightId: string }[];
}

export interface Attachment {
  name: string;
  url: string;
}

export interface Paper {
  attemptId: string;
  attemptNumber: number;
  expiresAt: string | null;
  serverNow: string;
  questions: QuizQuestion[];
  drafts: { questionId: string; response: AnswerValue; attachment: Attachment | null }[];
}

export interface ResultItem extends QuizQuestion {
  response: AnswerValue;
  attachment: Attachment | null;
  gradingStatus: "auto_graded" | "pending" | "graded" | "revision_requested";
  pointsAwarded: number | null;
  isCorrect: boolean | null;
  feedback: string | null;
  explanation: string | null;
}

export interface Blocker {
  reason: string;
  message: string;
  until: string | null;
}

export interface QuizResult {
  attemptId: string;
  attemptNumber: number;
  attemptStatus: string;
  percentageScore: number | null;
  isPassed: boolean | null;
  submittedAt: string | null;
  results: ResultItem[];
  late?: boolean;
  segmentStatus?: string | null;
  rewatchRequired?: boolean;
  moduleCompleted?: boolean;
}

export interface QuizOverview {
  quiz: {
    id: string;
    title: string;
    courseId: string;
    courseTitle: string;
    segmentId: string | null;
    segmentTitle: string | null;
    isFinal: boolean;
    passThresholdPct: number;
    maxAttempts: number;
    retryCooldownMin: number;
    timeLimitSec: number | null;
    questionCount: number;
    hasWritten: boolean;
  };
  attemptsUsed: number;
  activeAttemptId: string | null;
  canStart: boolean;
  blocker: Blocker | null;
  lastResult: QuizResult | null;
}

export const wordCount = (text?: string) => (text ?? "").trim().split(/\s+/).filter(Boolean).length;
