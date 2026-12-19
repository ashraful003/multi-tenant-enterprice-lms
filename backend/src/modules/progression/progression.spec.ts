import { isPassed, lockedSegmentIds } from './progression';

const segment = (id: string, isSequential = true, quiz: { isBlockingGate: boolean } | null = null) => ({
  id,
  isSequential,
  quiz,
});

describe('segment locking', () => {
  const course = [segment('a'), segment('b'), segment('c', false), segment('d')];

  it('locks what follows an unfinished segment, except non-sequential ones', () => {
    expect([...lockedSegmentIds(course, new Map())]).toEqual(['b', 'd']);
    expect([...lockedSegmentIds(course, new Map([['a', 'COMPLETED' as const]]))]).toEqual(['d']);
  });

  it('Policy A keeps the next segment locked while grading; Policy B does not', () => {
    const pair = [segment('a', true, { isBlockingGate: true }), segment('b')];
    const after = (status: 'PENDING_MANUAL_GRADING' | 'COMPLETED_PENDING_FINAL_REVIEW') =>
      lockedSegmentIds(pair, new Map([['a', status]])).has('b');
    expect(after('PENDING_MANUAL_GRADING')).toBe(true);
    expect(after('COMPLETED_PENDING_FINAL_REVIEW')).toBe(false);
  });

  it('lets a non-blocking checkpoint pass once the media is watched', () => {
    const open = segment('a', true, { isBlockingGate: false });
    expect(isPassed(open, 'MEDIA_COMPLETE')).toBe(true);
    expect(isPassed(open, 'IN_PROGRESS')).toBe(false);
    expect(isPassed(segment('a', true, { isBlockingGate: true }), 'MEDIA_COMPLETE')).toBe(false);
  });
});
