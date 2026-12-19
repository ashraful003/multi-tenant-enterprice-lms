import { PlayRules, PlayState, mediaComplete } from './integrity.rules';
import {
  OfflineEntry,
  RunContext,
  canonicalBatch,
  judgeOfflineRun,
  signBatch,
  signatureValid,
} from './offline.rules';

const SECRET = 'a'.repeat(64);
const DEVICE = 'device-1';
const BATCH = '5f0f9b3e-7c0a-4a5b-9d62-0a8b6e5f0c11';
const SEGMENT = '11111111-1111-4111-8111-111111111111';

const rules: PlayRules = {
  durationSec: 100,
  minWatchPct: 90,
  maxPlaybackRate: 1,
  requireTabFocus: true,
  allowSeekAfterComplete: false,
};
const fresh = (): PlayState => ({
  watchedRanges: [],
  maxWatchedSec: 0,
  lastSeq: 0,
  scrolledPages: [],
  completed: false,
});
const context = (budgetSec = 1000): RunContext => ({
  budgetSec,
  spentSec: 0,
  allowanceSec: 0,
  lastMono: new Map(),
});

/** One stretch of media [from, to] seconds, played in `mono` seconds on the device clock. */
function stretch(
  seq: number,
  from: number,
  to: number,
  monoFrom: number,
  monoTo: number,
  extra: Partial<OfflineEntry> = {},
): OfflineEntry {
  return {
    segmentId: SEGMENT,
    session: 's1',
    seq,
    startMs: from * 1000,
    endMs: to * 1000,
    rateMilli: 1000,
    monoStartMs: monoFrom * 1000,
    monoEndMs: monoTo * 1000,
    ...extra,
  };
}

/** An honest recording: ten-second stretches played one after the other. */
const honest = (count: number, startSeq = 1) =>
  Array.from({ length: count }, (_, i) => stretch(startSeq + i, i * 10, (i + 1) * 10, i * 10, (i + 1) * 10));

describe('batch signature', () => {
  const entries = honest(3);
  const signature = signBatch(SECRET, DEVICE, BATCH, entries);

  it('verifies for the same device, batch and stretches', () => {
    expect(signature).toMatch(/^[0-9a-f]{64}$/);
    expect(signatureValid(SECRET, DEVICE, BATCH, entries, signature)).toBe(true);
    expect(signatureValid(SECRET, DEVICE, BATCH, entries, signature.toUpperCase())).toBe(true);
  });

  it('fails when anything signed is changed', () => {
    const edits: ((e: OfflineEntry[]) => OfflineEntry[])[] = [
      (e) => e.map((x, i) => (i === 1 ? { ...x, endMs: x.endMs + 1 } : x)),
      (e) => e.map((x, i) => (i === 1 ? { ...x, monoEndMs: x.monoEndMs - 1 } : x)),
      (e) => e.map((x, i) => (i === 1 ? { ...x, rateMilli: 1001 } : x)),
      (e) => e.map((x, i) => (i === 1 ? { ...x, seq: 99 } : x)),
      (e) => e.map((x, i) => (i === 1 ? { ...x, segmentId: '22222222-2222-4222-8222-222222222222' } : x)),
      (e) => e.map((x, i) => (i === 1 ? { ...x, scrolledToEnd: true } : x)),
      (e) => e.slice(1),
      (e) => [...e, ...e],
    ];
    for (const edit of edits)
      expect(signatureValid(SECRET, DEVICE, BATCH, edit(entries), signature)).toBe(false);
    expect(signatureValid(SECRET, 'device-2', BATCH, entries, signature)).toBe(false);
    expect(signatureValid(SECRET, DEVICE, '6f0f9b3e-7c0a-4a5b-9d62-0a8b6e5f0c11', entries, signature)).toBe(
      false,
    );
    expect(signatureValid('b'.repeat(64), DEVICE, BATCH, entries, signature)).toBe(false);
  });

  it('rejects signatures that are not 64 hex characters', () => {
    expect(signatureValid(SECRET, DEVICE, BATCH, entries, '')).toBe(false);
    expect(signatureValid(SECRET, DEVICE, BATCH, entries, 'zz'.repeat(32))).toBe(false);
    expect(signatureValid(SECRET, DEVICE, BATCH, entries, signature.slice(2))).toBe(false);
  });

  it('prints whole numbers only, so the phone and the server sign the same text', () => {
    const text = canonicalBatch(DEVICE, BATCH, [
      stretch(1, 0, 10, 0, 10, { slidePage: 3, scrolledToEnd: true }),
    ]);
    expect(text).toBe(`v1\n${DEVICE}\n${BATCH}\n${SEGMENT}|s1|1|0|10000|1000|0|10000|3|1`);
  });
});

describe('judging offline watching', () => {
  it('credits an honest recording in full and completes the segment', () => {
    const run = judgeOfflineRun(rules, fresh(), honest(10), context());
    expect(run.accepted).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(run.rejected).toEqual([]);
    expect(run.creditedSec).toBeCloseTo(100, 5);
    expect(run.state.maxWatchedSec).toBe(100);
    expect(mediaComplete(rules, run.state.watchedRanges, run.state.scrolledPages)).toBe(true);
    expect(run.lastPositionSec).toBe(100);
  });

  it('never credits more than 1x of the monotonic clock', () => {
    // 60 seconds of video "watched" in 10 seconds of device time
    const run = judgeOfflineRun(rules, fresh(), [stretch(1, 0, 60, 0, 10)], context());
    expect(run.accepted).toEqual([]);
    expect(run.rejected).toEqual([{ seq: 1, reason: 'FORWARD_SKIP_OR_CLOCK_TAMPER' }]);
    expect(run.creditedSec).toBe(0);
  });

  it('rejects a faster playback rate than the segment allows', () => {
    const run = judgeOfflineRun(rules, fresh(), [stretch(1, 0, 20, 0, 10, { rateMilli: 2000 })], context());
    expect(run.rejected).toEqual([{ seq: 1, reason: 'RATE_EXCEEDED' }]);
  });

  it('rejects jumping ahead of the high-water mark', () => {
    const entries = [stretch(1, 0, 10, 0, 10), stretch(2, 50, 60, 10, 20)];
    const run = judgeOfflineRun(rules, fresh(), entries, context());
    expect(run.accepted).toEqual([1]);
    expect(run.rejected).toEqual([{ seq: 2, reason: 'FORWARD_SKIP_OR_CLOCK_TAMPER' }]);
    expect(run.state.maxWatchedSec).toBe(10);
  });

  it('does not bank the idle gap between stretches', () => {
    // an hour passes on the device clock, then 30 media seconds are claimed in 10 seconds of playing
    const entries = [stretch(1, 0, 10, 0, 10), stretch(2, 10, 40, 3600, 3610)];
    const run = judgeOfflineRun(rules, fresh(), entries, context(10_000));
    expect(run.accepted).toEqual([1]);
    expect(run.rejected[0].reason).toBe('FORWARD_SKIP_OR_CLOCK_TAMPER');
  });

  it('adds nothing when a stretch is replayed, under the same or a new number', () => {
    const first = judgeOfflineRun(rules, fresh(), honest(3), context());
    const sameSeq = judgeOfflineRun(rules, first.state, [stretch(2, 10, 20, 100, 110)], context());
    expect(sameSeq.creditedSec).toBe(0);
    const again = judgeOfflineRun(rules, fresh(), [...honest(3), stretch(2, 10, 20, 30, 40)], context());
    expect(again.rejected).toEqual([{ seq: 2, reason: 'REPLAY' }]);
    expect(again.creditedSec).toBeCloseTo(30, 5);
    const reNumbered = judgeOfflineRun(rules, first.state, [stretch(9, 10, 20, 100, 110)], context());
    expect(reNumbered.accepted).toEqual([9]);
    expect(reNumbered.creditedSec).toBe(0);
  });

  it('rejects stretches that overlap in time within one recording session', () => {
    const entries = [stretch(1, 0, 10, 0, 10), stretch(2, 10, 20, 5, 15)];
    const run = judgeOfflineRun(rules, fresh(), entries, context());
    expect(run.accepted).toEqual([1]);
    expect(run.rejected).toEqual([{ seq: 2, reason: 'CLOCK_OVERLAP' }]);
  });

  it('lets a new recording session start its clock again from zero', () => {
    const entries = [stretch(1, 0, 10, 500, 510), stretch(2, 10, 20, 0, 10, { session: 's2' })];
    const run = judgeOfflineRun(rules, fresh(), entries, context());
    expect(run.accepted).toEqual([1, 2]);
  });

  it('rejects a stopped or backwards clock', () => {
    const run = judgeOfflineRun(
      rules,
      fresh(),
      [stretch(1, 0, 10, 10, 10), stretch(2, 0, 10, 20, 15)],
      context(),
    );
    expect(run.rejected.map((r) => r.reason)).toEqual(['BAD_CLOCK', 'BAD_CLOCK']);
  });

  it('cannot claim more device time than the server clock has allowed since the last sync', () => {
    // 100 s of device time claimed, but only 30 s of real time have passed
    const run = judgeOfflineRun(rules, fresh(), honest(10), context(30));
    expect(run.accepted).toEqual([1, 2, 3]);
    expect(run.rejected.every((r) => r.reason === 'EXCEEDS_ELAPSED_TIME')).toBe(true);
    expect(run.creditedSec).toBeCloseTo(30, 5);
  });

  it('shares that budget across segments in one batch', () => {
    const ctx = context(12); // 12 s plus the 5 s slack: one 10 s stretch fits, two do not
    const first = judgeOfflineRun(rules, fresh(), [stretch(1, 0, 10, 0, 10)], ctx);
    const second = judgeOfflineRun(rules, fresh(), [stretch(2, 0, 10, 10, 20)], ctx);
    expect(first.accepted).toEqual([1]);
    expect(second.accepted).toEqual([]);
    expect(second.rejected).toEqual([{ seq: 2, reason: 'EXCEEDS_ELAPSED_TIME' }]);
  });

  it('lends the 2.5 s of slack once and makes the player pay it back', () => {
    // 12.4 s of media in 10 s of clock fits the slack, the same again does not
    const entries = [stretch(1, 0, 12.4, 0, 10), stretch(2, 12.4, 24.8, 10, 20)];
    const run = judgeOfflineRun(rules, fresh(), entries, context());
    expect(run.accepted).toEqual([1]);
    expect(run.rejected[0].reason).toBe('FORWARD_SKIP_OR_CLOCK_TAMPER');
  });

  it('tracks the slides a learner reached the end of', () => {
    const slideRules: PlayRules = {
      ...rules,
      slides: [
        { page: 1, offsetSec: 0, spanSec: 50 },
        { page: 2, offsetSec: 50, spanSec: 50 },
      ],
    };
    const entries = [
      stretch(1, 0, 50, 0, 50, { slidePage: 1, scrolledToEnd: true }),
      stretch(2, 50, 100, 50, 100, { slidePage: 2, scrolledToEnd: true }),
    ];
    const run = judgeOfflineRun(slideRules, fresh(), entries, context());
    expect(run.state.scrolledPages.sort()).toEqual([1, 2]);
    expect(run.lastSlidePage).toBe(2);
    expect(mediaComplete(slideRules, run.state.watchedRanges, run.state.scrolledPages)).toBe(true);
    // listening to all of it without reading to the end of the page does not complete it
    const unread = judgeOfflineRun(
      slideRules,
      fresh(),
      [stretch(1, 0, 50, 0, 50, { slidePage: 1 })],
      context(),
    );
    expect(mediaComplete(slideRules, unread.state.watchedRanges, unread.state.scrolledPages)).toBe(false);
  });

  it('keeps what was already watched and builds on it', () => {
    const start: PlayState = { ...fresh(), watchedRanges: [[0, 40]], maxWatchedSec: 40 };
    const run = judgeOfflineRun(rules, start, [stretch(1, 40, 50, 0, 10)], context());
    expect(run.accepted).toEqual([1]);
    expect(run.creditedSec).toBeCloseTo(10, 5);
    expect(run.state.maxWatchedSec).toBe(50);
  });
});
