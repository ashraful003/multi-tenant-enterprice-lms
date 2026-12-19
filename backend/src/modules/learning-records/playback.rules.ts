/**
 * How much of a video or audio lesson counts as watched.
 *
 * The player only reports its current position. The furthest verified position may move forward
 * only as fast as this server's clock, so no report (or burst of reports) can get ahead of it.
 */

export const REQUIRED_WATCH_PERCENT = 90;
/** Most unused watch time a session keeps, to make up reports lost to a short network drop. */
export const MAX_ALLOWANCE_SEC = 30;
/** Slack for timer and network jitter. It is borrowed from later reports, never given away. */
export const JITTER_SEC = 1.5;

export function requiredSec(durationSec: number): number {
  return Math.ceil((durationSec * REQUIRED_WATCH_PERCENT) / 100);
}

export interface Allowance {
  /** Watch time the learner may still be credited; negative after jitter slack was used */
  seconds: number;
  updatedMs: number;
}

/** A newly opened player starts with no unused time, and still owes any slack already borrowed. */
export function restartAllowance(previous: Allowance | null, nowMs: number): Allowance {
  return { seconds: Math.min(0, previous?.seconds ?? 0), updatedMs: nowMs };
}

export function applyReport(
  watchedSec: number,
  allowance: Allowance,
  position: number,
  durationSec: number,
  nowMs: number,
) {
  const elapsed = Math.max(0, (nowMs - allowance.updatedMs) / 1000);
  const available = Math.min(MAX_ALLOWANCE_SEC, allowance.seconds + elapsed);
  const clamped = Number.isFinite(position) ? Math.min(durationSec, Math.max(0, position)) : 0;
  const wanted = Math.max(0, clamped - watchedSec);
  const credit = Math.min(wanted, Math.max(0, available + JITTER_SEC));
  return {
    watchedSec: watchedSec + credit,
    allowance: { seconds: available - credit, updatedMs: nowMs },
    /** The player claimed to be further on than time allows */
    overclaimed: wanted - credit > JITTER_SEC,
  };
}
