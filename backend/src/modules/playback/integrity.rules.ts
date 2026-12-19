/**
 * §4.2 server-side watch validation. Pure functions: the service only loads and saves.
 *
 * A player reports the stretches it played. New time is credited only as fast as this server's
 * clock allows (a token bucket), so no single report, and no burst of them, can outrun it.
 */
export type Range = [number, number];

/** Slack for timer and network jitter. It is borrowed from later reports, never given away. */
export const JITTER_GRACE_SEC = 2.5;
/** Gaps this small are HLS segment boundary rounding (the gap is still paid for). */
export const MERGE_TOLERANCE_SEC = 0.5;
export const RATE_TOLERANCE = 0.05;
/** Unused time a player keeps, to deliver reports buffered during a short network drop. */
export const MAX_BANK_SEC = 120;

export function mergeIntervals(existing: Range[], next: Range): Range[] {
  if (next[1] <= next[0]) return existing;
  const sorted = [...existing, next].map((r): Range => [r[0], r[1]]).sort((a, b) => a[0] - b[0]);
  const merged: Range[] = [sorted[0]];
  for (let i = 1; i < sorted.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = sorted[i];
    if (curr[0] <= prev[1] + MERGE_TOLERANCE_SEC) prev[1] = Math.max(prev[1], curr[1]);
    else merged.push(curr);
  }
  return merged;
}

export const uniqueSeconds = (ranges: Range[]) => ranges.reduce((sum, [from, to]) => sum + (to - from), 0);

/** Watched seconds that fall between `from` and `to`. */
export const secondsWithin = (ranges: Range[], from: number, to: number) =>
  ranges.reduce((sum, [a, b]) => sum + Math.max(0, Math.min(b, to) - Math.max(a, from)), 0);

export interface SlideSpan {
  page: number;
  offsetSec: number;
  spanSec: number;
}

/**
 * A document segment plays as one timeline: its slides' narrations end to end. A trainer's longer
 * minimum dwell extends the last slide.
 */
export function slideSpans(
  slides: { pageNumber: number; audioDurationSec: number; minDwellSec?: number }[],
  effectiveDurationSec: number,
): SlideSpan[] {
  let offset = 0;
  const spans = [...slides]
    .sort((a, b) => a.pageNumber - b.pageNumber)
    .map((slide) => {
      const span = {
        page: slide.pageNumber,
        offsetSec: offset,
        spanSec: Math.max(slide.audioDurationSec, slide.minDwellSec ?? 0),
      };
      offset += span.spanSec;
      return span;
    });
  const last = spans[spans.length - 1];
  if (last) last.spanSec = Math.max(last.spanSec, effectiveDurationSec - last.offsetSec);
  return spans;
}

export interface PlayRules {
  durationSec: number;
  minWatchPct: number;
  maxPlaybackRate: number;
  requireTabFocus: boolean;
  allowSeekAfterComplete: boolean;
  slides?: SlideSpan[];
}

export interface PlayState {
  watchedRanges: Range[];
  maxWatchedSec: number;
  lastSeq: number;
  scrolledPages: number[];
  completed: boolean;
}

export interface Allowance {
  seconds: number;
  updatedMs: number;
}

export interface Beat {
  seq: number;
  rangeStart: number;
  rangeEnd: number;
  playbackRate: number;
  isTabVisible: boolean;
  slidePage?: number | null;
  scrolledToEnd?: boolean;
}

export type Verdict =
  | { kind: 'rate' }
  | { kind: 'replay' }
  | { kind: 'unfocused'; allowance: Allowance }
  | { kind: 'rejected'; allowance: Allowance; claimedSec: number; allowedSec: number }
  | {
      kind: 'accepted';
      allowance: Allowance;
      watchedRanges: Range[];
      uniqueWatchedSec: number;
      maxWatchedSec: number;
      coveragePct: number;
      lastPositionSec: number;
      scrolledPages: number[];
    };

export const coveragePct = (ranges: Range[], durationSec: number) =>
  durationSec > 0 ? Math.min(100, (uniqueSeconds(ranges) / durationSec) * 100) : 0;

export function slideProgress(rules: PlayRules, ranges: Range[], scrolledPages: number[]) {
  return (rules.slides ?? []).map((s) => {
    const covered = secondsWithin(ranges, s.offsetSec, s.offsetSec + s.spanSec);
    const pct = s.spanSec > 0 ? Math.min(100, (covered / s.spanSec) * 100) : 100;
    return {
      page: s.page,
      coveragePct: Math.round(pct * 10) / 10,
      complete: covered >= (s.spanSec * rules.minWatchPct) / 100 - 0.25 && scrolledPages.includes(s.page),
    };
  });
}

/** §4.2 C: how far a learner may start listening, because every slide before it is done. */
function unlockedFrontier(rules: PlayRules, state: PlayState) {
  let frontier = 0;
  const done = slideProgress(rules, state.watchedRanges, state.scrolledPages);
  for (let i = 0; i < done.length && done[i].complete; i++) {
    frontier = rules.slides![i].offsetSec + rules.slides![i].spanSec;
  }
  return frontier;
}

export function mediaComplete(rules: PlayRules, ranges: Range[], scrolledPages: number[]) {
  if (rules.slides) return slideProgress(rules, ranges, scrolledPages).every((s) => s.complete);
  return uniqueSeconds(ranges) >= (rules.durationSec * rules.minWatchPct) / 100 - 0.5;
}

export function judgeHeartbeat(
  rules: PlayRules,
  state: PlayState,
  allowance: Allowance,
  beat: Beat,
  nowMs: number,
): Verdict {
  const elapsed = Math.max(0, (nowMs - allowance.updatedMs) / 1000);
  if (rules.requireTabFocus && !beat.isTabVisible) {
    // time spent away is not banked
    return { kind: 'unfocused', allowance: { seconds: allowance.seconds, updatedMs: nowMs } };
  }
  if (beat.playbackRate > rules.maxPlaybackRate + RATE_TOLERANCE) return { kind: 'rate' };
  if (beat.seq <= state.lastSeq) return { kind: 'replay' };

  const available = Math.min(MAX_BANK_SEC, allowance.seconds + elapsed * rules.maxPlaybackRate);
  const start = Math.max(0, Math.min(beat.rangeStart, rules.durationSec));
  const end = Math.max(start, Math.min(beat.rangeEnd, rules.durationSec));
  const merged = mergeIntervals(state.watchedRanges, [start, end]);
  const added = uniqueSeconds(merged) - uniqueSeconds(state.watchedRanges);

  const freeSeek = state.completed && rules.allowSeekAfterComplete;
  const reach = Math.max(state.maxWatchedSec, unlockedFrontier(rules, state));
  // moving the high-water mark costs as much as watching, so it cannot creep forward in jumps
  const cost = freeSeek || end <= start ? added : Math.max(added, end - reach);
  const skipped = !freeSeek && start > reach + JITTER_GRACE_SEC;

  if (skipped || cost > available + JITTER_GRACE_SEC) {
    return {
      kind: 'rejected',
      allowance: { seconds: available, updatedMs: nowMs },
      claimedSec: Math.max(cost, start - reach),
      allowedSec: Math.max(0, available + JITTER_GRACE_SEC),
    };
  }

  const page = beat.slidePage;
  const scrolled =
    beat.scrolledToEnd && rules.slides?.some((s) => s.page === page)
      ? [...new Set([...state.scrolledPages, page!])]
      : state.scrolledPages;
  return {
    kind: 'accepted',
    allowance: { seconds: available - cost, updatedMs: nowMs },
    watchedRanges: merged,
    uniqueWatchedSec: uniqueSeconds(merged),
    maxWatchedSec: end > start ? Math.max(state.maxWatchedSec, end) : state.maxWatchedSec,
    coveragePct: coveragePct(merged, rules.durationSec),
    lastPositionSec: end,
    scrolledPages: scrolled,
  };
}
