import {
  Beat,
  PlayRules,
  PlayState,
  Range,
  judgeHeartbeat,
  mediaComplete,
  mergeIntervals,
  slideSpans,
  uniqueSeconds,
} from './integrity.rules';

const video: PlayRules = {
  durationSec: 300,
  minWatchPct: 90,
  maxPlaybackRate: 1,
  requireTabFocus: true,
  allowSeekAfterComplete: true,
};
const fresh: PlayState = {
  watchedRanges: [],
  maxWatchedSec: 0,
  lastSeq: 0,
  scrolledPages: [],
  completed: false,
};
const beat = (seq: number, rangeStart: number, rangeEnd: number, extra: Partial<Beat> = {}): Beat => ({
  seq,
  rangeStart,
  rangeEnd,
  playbackRate: 1,
  isTabVisible: true,
  ...extra,
});

/** Plays reports one after another, as the server would. */
function play(rules: PlayRules, reports: [atSec: number, report: Beat][]) {
  let state = { ...fresh };
  let allowance = { seconds: 0, updatedMs: 0 };
  return reports.map(([at, report]) => {
    const verdict = judgeHeartbeat(rules, state, allowance, report, at * 1000);
    if ('allowance' in verdict) allowance = verdict.allowance;
    if (verdict.kind === 'accepted') state = { ...state, ...verdict, lastSeq: report.seq };
    return verdict;
  });
}

describe('mergeIntervals', () => {
  it.each<[string, Range[], Range, Range[]]>([
    ['overlapping', [[0, 10]], [5, 15], [[0, 15]]],
    ['adjacent', [[0, 10]], [10, 20], [[0, 20]]],
    ['within the rounding tolerance', [[0, 10]], [10.4, 20], [[0, 20]]],
    [
      'out of order',
      [
        [40, 50],
        [0, 10],
      ],
      [20, 30],
      [
        [0, 10],
        [20, 30],
        [40, 50],
      ],
    ],
    [
      'bridging two ranges',
      [
        [0, 10],
        [20, 30],
      ],
      [9, 21],
      [[0, 30]],
    ],
    ['already covered', [[0, 30]], [5, 10], [[0, 30]]],
    ['empty', [[0, 10]], [12, 12], [[0, 10]]],
  ])('%s', (_name, existing, next, expected) => {
    expect(mergeIntervals(existing, next)).toEqual(expected);
  });
});

describe('heartbeat validation', () => {
  it('credits play at real speed', () => {
    const verdicts = play(video, [
      [10, beat(1, 0, 10)],
      [20, beat(2, 10, 20)],
    ]);
    expect(verdicts.map((v) => v.kind)).toEqual(['accepted', 'accepted']);
    expect(verdicts[1]).toMatchObject({ uniqueWatchedSec: 20, maxWatchedSec: 20 });
  });

  it('rejects an advance beyond elapsed time × rate + 2.5 s', () => {
    const [verdict] = play(video, [[10, beat(1, 0, 12.6)]]);
    expect(verdict.kind).toBe('rejected');
  });

  it('rejects a seek past the high-water mark', () => {
    const [, verdict] = play(video, [
      [10, beat(1, 0, 10)],
      [200, beat(2, 150, 160)],
    ]);
    expect(verdict.kind).toBe('rejected');
  });

  it('cannot be beaten by a burst of reports', () => {
    const burst = Array.from({ length: 60 }, (_, i): [number, Beat] => [
      1 + i * 0.01,
      beat(i + 1, i * 2.5, i * 2.5 + 2.5),
    ]);
    const credited = play(video, burst).filter((v) => v.kind === 'accepted');
    expect(credited.length * 2.5).toBeLessThanOrEqual(1.6 + 2.5);
  });

  it('cannot creep the high-water mark forward with tiny reports', () => {
    const jumps = Array.from({ length: 40 }, (_, i): [number, Beat] => [
      1 + i * 0.01,
      beat(i + 1, (i + 1) * 2.4, (i + 1) * 2.4 + 0.01),
    ]);
    const accepted = play(video, jumps).filter((v) => v.kind === 'accepted');
    expect(accepted.length).toBeLessThanOrEqual(1);
  });

  it('never counts more than the segment, and counts a replayed stretch once', () => {
    const verdicts = play(video, [
      [400, beat(1, 0, 100)],
      [500, beat(2, 0, 100)],
      [700, beat(3, 100, 9999)],
    ]);
    const last = verdicts[2];
    expect(verdicts[1]).toMatchObject({ uniqueWatchedSec: 100 });
    expect(last.kind).toBe('rejected'); // only 120 s can be banked, 200 s were claimed
    expect(uniqueSeconds([[0, 100]])).toBeLessThanOrEqual(video.durationSec);
  });

  it('refuses a faster rate than the segment allows', () => {
    expect(play(video, [[10, beat(1, 0, 10, { playbackRate: 2 })]])[0].kind).toBe('rate');
  });

  it('ignores reports from a hidden tab and repeats of a report', () => {
    const verdicts = play(video, [
      [10, beat(1, 0, 10)],
      [20, beat(1, 0, 10)],
      [30, beat(2, 10, 20, { isTabVisible: false })],
    ]);
    expect(verdicts.map((v) => v.kind)).toEqual(['accepted', 'replay', 'unfocused']);
  });

  it('frees seeking once completed, if the trainer allows it', () => {
    const done = { ...fresh, completed: true, maxWatchedSec: 100 };
    const verdict = judgeHeartbeat(video, done, { seconds: 0, updatedMs: 0 }, beat(1, 250, 255), 10_000);
    expect(verdict.kind).toBe('accepted');
  });
});

describe('narrated slides', () => {
  const slides = slideSpans(
    [
      { pageNumber: 1, audioDurationSec: 40 },
      { pageNumber: 2, audioDurationSec: 40 },
    ],
    90,
  );
  const rules: PlayRules = { ...video, durationSec: 90, slides };

  it('stretches the last slide to the trainer’s minimum time', () => {
    expect(slides).toEqual([
      { page: 1, offsetSec: 0, spanSec: 40 },
      { page: 2, offsetSec: 40, spanSec: 50 },
    ]);
  });

  it('opens the next slide only after 90% of the audio and the whole transcript', () => {
    const unscrolled = play(rules, [
      [36, beat(1, 0, 36, { slidePage: 1 })],
      [50, beat(2, 40, 50, { slidePage: 2 })],
    ]);
    expect(unscrolled[1].kind).toBe('rejected');

    const scrolled = play(rules, [
      [36, beat(1, 0, 36, { slidePage: 1, scrolledToEnd: true })],
      [50, beat(2, 40, 50, { slidePage: 2 })],
    ]);
    expect(scrolled[1].kind).toBe('accepted');
  });

  it('is complete when every slide is heard and read', () => {
    const ranges: Range[] = [
      [0, 36],
      [40, 85],
    ];
    expect(mediaComplete(rules, ranges, [1, 2])).toBe(true);
    expect(mediaComplete(rules, ranges, [1])).toBe(false);
    expect(mediaComplete(rules, [[0, 40]], [1, 2])).toBe(false);
  });
});
