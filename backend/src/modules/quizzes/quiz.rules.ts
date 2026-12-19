import type { SegmentProgressStatus, WrittenGatePolicy } from '@prisma/client';

/** A submission may arrive this long after its time limit, for slow connections (§8.4). */
export const SUBMIT_GRACE_SEC = 30;
/** Written answers waiting longer than this are flagged in the grading queue. */
export const GRADING_SLA_HOURS = 48;

const reaches = (score: number, possible: number, thresholdPct: number) =>
  possible > 0 && (score / possible) * 100 >= thresholdPct - 1e-9;

export const percentage = (score: number, possible: number) =>
  possible > 0 ? Math.round((score / possible) * 10000) / 100 : 0;

export const isPassing = reaches;

export type Outcome = 'passed' | 'failed' | 'held' | 'deferred';

/**
 * §4.3 / §5.3: what a submission means. With written answers outstanding it is `held` (nothing
 * moves until a trainer grades it, policy A) or `deferred` (the learner carries on and only the
 * certificate waits, policy B). A score that full marks on the written part could not lift over
 * the line fails at once.
 */
export function judgeSubmission(s: {
  autoScore: number;
  objectivePossible: number;
  writtenPossible: number;
  thresholdPct: number;
  policy: WrittenGatePolicy;
}): Outcome {
  const total = s.objectivePossible + s.writtenPossible;
  if (!s.writtenPossible) return reaches(s.autoScore, total, s.thresholdPct) ? 'passed' : 'failed';
  if (!reaches(s.autoScore + s.writtenPossible, total, s.thresholdPct)) return 'failed';
  const objectivePass = !s.objectivePossible || reaches(s.autoScore, s.objectivePossible, s.thresholdPct);
  return s.policy === 'DEFER_TO_CERTIFICATE_GATE' && objectivePass ? 'deferred' : 'held';
}

/** The segment's state after an outcome. A checkpoint that does not block never takes progress away. */
export function segmentAfter(outcome: Outcome, blocking: boolean): SegmentProgressStatus {
  if (outcome === 'passed') return 'COMPLETED';
  if (!blocking) return outcome === 'failed' ? 'MEDIA_COMPLETE' : 'COMPLETED_PENDING_FINAL_REVIEW';
  if (outcome === 'failed') return 'FAILED_REMEDIATION';
  return outcome === 'held' ? 'PENDING_MANUAL_GRADING' : 'COMPLETED_PENDING_FINAL_REVIEW';
}

export type Blocker =
  | 'ALREADY_PASSED'
  | 'AWAITING_GRADE'
  | 'NO_ATTEMPTS_LEFT'
  | 'COOLDOWN'
  | 'MEDIA_NOT_COMPLETE'
  | 'REWATCH_REQUIRED'
  | 'SEGMENTS_INCOMPLETE';

export const BLOCKER_MESSAGES: Record<Blocker, string> = {
  ALREADY_PASSED: 'You have already passed this quiz',
  AWAITING_GRADE: 'Your answers are waiting for your trainer',
  NO_ATTEMPTS_LEFT: 'You have used all your attempts',
  COOLDOWN: 'Wait a little before trying again',
  MEDIA_NOT_COMPLETE: 'Finish watching this part first',
  REWATCH_REQUIRED: 'Watch this part again before retrying',
  SEGMENTS_INCOMPLETE: 'Complete every part of the module first',
};

/** §5.3 governance: whether another attempt may start now. */
export function attemptBlocker(
  quiz: { maxAttempts: number; retryCooldownMin: number },
  attempts: { status: string; isPassed: boolean | null; submittedAt: Date | null }[],
  now: number,
): { reason: Blocker; until?: Date } | null {
  if (attempts.some((a) => a.isPassed)) return { reason: 'ALREADY_PASSED' };
  if (attempts.some((a) => a.status === 'SUBMITTED_PENDING_GRADING')) return { reason: 'AWAITING_GRADE' };
  const finished = attempts.filter((a) => a.status === 'GRADED');
  if (finished.length >= quiz.maxAttempts) return { reason: 'NO_ATTEMPTS_LEFT' };
  const last = Math.max(0, ...finished.map((a) => a.submittedAt?.getTime() ?? 0));
  const until = last + quiz.retryCooldownMin * 60_000;
  return last && now < until ? { reason: 'COOLDOWN', until: new Date(until) } : null;
}
