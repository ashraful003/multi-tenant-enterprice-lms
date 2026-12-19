import { createHmac, timingSafeEqual } from 'crypto';
import { PlayRules, PlayState, Range, judgeHeartbeat, uniqueSeconds } from './integrity.rules';

/**
 * §8.5 offline mobile playback. The phone records what it played while it had no connection, each
 * stretch stamped with the device's monotonic clock (which the user cannot wind back), and signs the
 * batch with a key it was given at registration. The server then judges every stretch with the same
 * rules as a live heartbeat, where the clock is the stretch's own monotonic duration: so offline
 * watching can never be credited faster than 1x real time.
 */

/** Slack for how long the phone took to hand in its batch, on top of the time since the last sync. */
export const ELAPSED_SLACK_SEC = 5;
/** Two stretches of one recording session may not overlap in time by more than this. */
export const OVERLAP_TOLERANCE_MS = 250;
export const MAX_ENTRIES = 500;

export interface OfflineEntry {
  segmentId: string;
  /** One recording session = one run of the player; the monotonic clock is only comparable inside it. */
  session: string;
  seq: number;
  /** The media stretch played, in milliseconds. */
  startMs: number;
  endMs: number;
  /** Playback rate times 1000 (1x = 1000), kept whole so both ends sign the same text. */
  rateMilli: number;
  /** The device's monotonic elapsed time (Stopwatch / OS uptime) at the start and end. */
  monoStartMs: number;
  monoEndMs: number;
  slidePage?: number | null;
  scrolledToEnd?: boolean;
}

/** The exact text that is signed. Whole numbers only, so Dart and JavaScript print the same. */
export function canonicalBatch(deviceId: string, batchId: string, entries: OfflineEntry[]) {
  const lines = entries.map((e) =>
    [
      e.segmentId,
      e.session,
      e.seq,
      e.startMs,
      e.endMs,
      e.rateMilli,
      e.monoStartMs,
      e.monoEndMs,
      e.slidePage ?? 0,
      e.scrolledToEnd ? 1 : 0,
    ].join('|'),
  );
  return ['v1', deviceId, batchId, ...lines].join('\n');
}

export const signBatch = (secret: string, deviceId: string, batchId: string, entries: OfflineEntry[]) =>
  createHmac('sha256', secret)
    .update(canonicalBatch(deviceId, batchId, entries))
    .digest('hex');

export function signatureValid(
  secret: string,
  deviceId: string,
  batchId: string,
  entries: OfflineEntry[],
  signature: string,
) {
  if (!/^[0-9a-f]{64}$/i.test(signature)) return false;
  const expected = Buffer.from(signBatch(secret, deviceId, batchId, entries), 'hex');
  return timingSafeEqual(expected, Buffer.from(signature, 'hex'));
}

export type RejectReason =
  | 'BAD_CLOCK'
  | 'CLOCK_OVERLAP'
  | 'EXCEEDS_ELAPSED_TIME'
  | 'RATE_EXCEEDED'
  | 'REPLAY'
  | 'FORWARD_SKIP_OR_CLOCK_TAMPER'
  | 'SEGMENT_LOCKED'
  | 'NOT_ENROLLED';

export interface RunContext {
  /** Seconds the server's own clock allows for this batch (since the device last synced). */
  budgetSec: number;
  /** Monotonic seconds already spent by earlier stretches of the batch. */
  spentSec: number;
  /** Slack borrowed and not yet paid back (zero or negative). */
  allowanceSec: number;
  /** Where each recording session's monotonic clock has got to. */
  lastMono: Map<string, number>;
}

export interface RunResult {
  state: PlayState;
  accepted: number[];
  rejected: { seq: number; reason: RejectReason }[];
  /** New unique seconds this run added. */
  creditedSec: number;
  lastPositionSec: number | null;
  lastSlidePage: number | null;
}

/** Judges one segment's stretches, in seq order. `ctx` is carried from one segment to the next. */
export function judgeOfflineRun(
  rules: PlayRules,
  start: PlayState,
  entries: OfflineEntry[],
  ctx: RunContext,
): RunResult {
  let state: PlayState = {
    ...start,
    watchedRanges: [...start.watchedRanges],
    scrolledPages: [...start.scrolledPages],
  };
  const result: RunResult = {
    state,
    accepted: [],
    rejected: [],
    creditedSec: 0,
    lastPositionSec: null,
    lastSlidePage: null,
  };
  let lastSeq = 0;

  for (const entry of entries) {
    const reject = (reason: RejectReason) => result.rejected.push({ seq: entry.seq, reason });
    const monoSec = (entry.monoEndMs - entry.monoStartMs) / 1000;
    if (entry.seq <= lastSeq) {
      reject('REPLAY');
      continue;
    }
    if (monoSec <= 0 || entry.endMs < entry.startMs) {
      reject('BAD_CLOCK');
      continue;
    }
    const previousEnd = ctx.lastMono.get(entry.session);
    if (previousEnd !== undefined && entry.monoStartMs < previousEnd - OVERLAP_TOLERANCE_MS) {
      reject('CLOCK_OVERLAP');
      continue;
    }
    if (ctx.spentSec + monoSec > ctx.budgetSec + ELAPSED_SLACK_SEC) {
      reject('EXCEEDS_ELAPSED_TIME');
      continue;
    }

    // the stretch's own duration is the clock: nothing is banked from the gap before it
    const verdict = judgeHeartbeat(
      rules,
      { ...state, lastSeq },
      { seconds: Math.min(0, ctx.allowanceSec), updatedMs: entry.monoStartMs },
      {
        seq: entry.seq,
        rangeStart: entry.startMs / 1000,
        rangeEnd: entry.endMs / 1000,
        playbackRate: entry.rateMilli / 1000,
        isTabVisible: true,
        slidePage: entry.slidePage ?? null,
        scrolledToEnd: entry.scrolledToEnd,
      },
      entry.monoEndMs,
    );

    if (verdict.kind === 'rate') reject('RATE_EXCEEDED');
    else if (verdict.kind === 'replay') reject('REPLAY');
    else if (verdict.kind === 'rejected') reject('FORWARD_SKIP_OR_CLOCK_TAMPER');
    else if (verdict.kind === 'accepted') {
      const before = uniqueSeconds(state.watchedRanges);
      state = {
        ...state,
        watchedRanges: verdict.watchedRanges as Range[],
        maxWatchedSec: verdict.maxWatchedSec,
        scrolledPages: verdict.scrolledPages,
      };
      ctx.allowanceSec = verdict.allowance.seconds;
      ctx.spentSec += monoSec;
      ctx.lastMono.set(entry.session, entry.monoEndMs);
      lastSeq = entry.seq;
      result.accepted.push(entry.seq);
      result.creditedSec += uniqueSeconds(verdict.watchedRanges as Range[]) - before;
      result.lastPositionSec = verdict.lastPositionSec;
      result.lastSlidePage = entry.slidePage ?? result.lastSlidePage;
    } else {
      // an unfocused verdict cannot happen here: the stretch is always reported as visible
      reject('FORWARD_SKIP_OR_CLOCK_TAMPER');
    }
    if (verdict.kind !== 'accepted') lastSeq = Math.max(lastSeq, entry.seq);
  }
  result.state = state;
  return result;
}
