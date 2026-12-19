export interface QuizResult {
  score: number;
  total: number;
  percent: number;
  passed: boolean;
  timedOut: boolean;
  submittedAt: string;
  timeTakenSeconds: number;
}

export interface QuizAttemptState {
  status: "in_progress" | "submitted";
  remainingSeconds: number;
  answers: (number | null)[];
  flagged: number[];
  result: QuizResult | null;
}
