import { isPassed, lockedSegmentIds } from '../progression/progression';
import {
  Question,
  QuestionInput,
  gradeObjective,
  questionProblems,
  riskyPattern,
  toLearner,
  toStored,
  toTrainer,
} from './question.rules';
import { attemptBlocker, judgeSubmission, segmentAfter } from './quiz.rules';

const make = (input: QuestionInput): Question => ({
  id: 'q1',
  ...(toStored(input, 0) as unknown as Omit<Question, 'id'>),
});
const options = [
  { id: 'a', text: 'A' },
  { id: 'b', text: 'B' },
  { id: 'c', text: 'C' },
];

const INPUTS: QuestionInput[] = [
  { type: 'mcq_single', prompt: 'Pick', points: 2, options, correctOptionId: 'b' },
  {
    type: 'mcq_multi',
    prompt: 'Pick all',
    points: 4,
    options,
    correctOptionIds: ['a', 'b'],
    partialCredit: true,
  },
  { type: 'true_false', prompt: 'True?', correctBoolean: false },
  { type: 'short_answer', prompt: 'Name it', acceptedValues: ['Fire Door'], regex: 'fire[- ]?doors?' },
  {
    type: 'fill_in_blank',
    prompt: 'Close {{1}} before {{2}}',
    points: 2,
    blanks: [
      { index: 1, acceptedValues: ['valve'] },
      { index: 2, acceptedValues: ['lunch'], choices: ['lunch', 'dinner'] },
    ],
  },
  { type: 'matching_ordering', prompt: 'Order', items: ['first', 'second', 'third', 'fourth'] },
  {
    type: 'matching_ordering',
    prompt: 'Match',
    points: 3,
    pairs: [
      { left: 'red', right: 'stop' },
      { left: 'green', right: 'go' },
      { left: 'amber', right: 'wait' },
    ],
  },
  {
    type: 'written_descriptive',
    prompt: 'Explain',
    minWords: 3,
    rubric: [
      { criterion: 'Cause', maxPoints: 5 },
      { criterion: 'Plan', maxPoints: 5 },
    ],
  },
];

describe('the seven question types', () => {
  it('accepts complete questions and names what is missing', () => {
    for (const input of INPUTS) expect(questionProblems(input)).toEqual([]);
    expect(questionProblems({ type: 'mcq_single', prompt: 'x', options })).toEqual([
      'mark the correct option',
    ]);
    expect(
      questionProblems({
        type: 'fill_in_blank',
        prompt: 'no gap',
        blanks: [{ index: 1, acceptedValues: ['a'] }],
      }),
    ).toHaveLength(1);
    expect(questionProblems({ type: 'written_descriptive', prompt: 'x' })).toHaveLength(1);
  });

  it('refuses patterns that can take forever', () => {
    expect(riskyPattern('(a+)+$')).toBe(true);
    expect(riskyPattern('(\\d*)*x')).toBe(true);
    expect(riskyPattern('fire[- ]?doors?')).toBe(false);
  });

  it('never shows the learner an answer key', () => {
    for (const input of INPUTS) {
      const shown = JSON.stringify(toLearner(make(input), 'seed', true));
      expect(shown).not.toMatch(/correct|acceptedValues|orderedIds|pairs|regex|answerKey/i);
    }
    // ordering steps and matching targets are mixed even when the quiz keeps option order
    const order = toLearner(make(INPUTS[5]), 'another-seed', false) as { items: { id: string }[] };
    expect(order.items.map((i) => i.id).sort()).toEqual(['i1', 'i2', 'i3', 'i4']);
    expect(toLearner(make(INPUTS[5]), 's', false)).toEqual(toLearner(make(INPUTS[5]), 's', false));
  });

  it('gives the trainer back what they wrote', () => {
    for (const input of INPUTS)
      expect(toTrainer(make(input))).toMatchObject({ ...input, points: expect.any(Number) });
  });

  it('marks each type, with part marks where the type allows', () => {
    const mark = (i: number, response: object) => gradeObjective(make(INPUTS[i]), response);
    expect(mark(0, { optionId: 'b' })).toEqual({ isCorrect: true, points: 2 });
    expect(mark(0, { optionId: 'a' })).toEqual({ isCorrect: false, points: 0 });
    expect(mark(1, { optionIds: ['a', 'b'] })!.points).toBe(4);
    expect(mark(1, { optionIds: ['a'] })!.points).toBe(2);
    expect(mark(1, { optionIds: ['a', 'b', 'c'] })!.points).toBe(2); // a wrong tick cancels a right one
    expect(mark(2, { value: false })!.isCorrect).toBe(true);
    expect(mark(2, {})!.isCorrect).toBe(false);
    expect(mark(3, { text: '  fire   DOOR ' })!.isCorrect).toBe(true);
    expect(mark(3, { text: 'fire-doors' })!.isCorrect).toBe(true);
    expect(mark(3, { text: 'window' })!.isCorrect).toBe(false);
    expect(
      mark(4, {
        blanks: [
          { index: 1, value: 'Valve' },
          { index: 2, value: 'dinner' },
        ],
      })!.points,
    ).toBe(1);
    expect(mark(5, { orderedIds: ['i1', 'i2', 'i3', 'i4'] })!.isCorrect).toBe(true);
    expect(mark(5, { orderedIds: ['i2', 'i1', 'i3', 'i4'] })!.points).toBe(0);
    expect(
      mark(6, {
        pairs: [
          { leftId: 'l1', rightId: 'r1' },
          { leftId: 'l2', rightId: 'r2' },
        ],
      })!.points,
    ).toBe(2);
    expect(mark(7, { text: 'anything' })).toBeNull();
    expect(make(INPUTS[7]).points).toBe(10);
  });
});

describe('what a submission means (§4.3)', () => {
  const judge = (
    autoScore: number,
    policy: 'BLOCK_UNTIL_GRADED' | 'DEFER_TO_CERTIFICATE_GATE',
    writtenPossible = 10,
  ) => judgeSubmission({ autoScore, objectivePossible: 10, writtenPossible, thresholdPct: 70, policy });

  it('decides marked-only quizzes at once', () => {
    expect(judge(7, 'DEFER_TO_CERTIFICATE_GATE', 0)).toBe('passed');
    expect(judge(6, 'DEFER_TO_CERTIFICATE_GATE', 0)).toBe('failed');
  });

  it('policy A holds the learner; policy B lets them on once the marked part passes', () => {
    expect(judge(8, 'BLOCK_UNTIL_GRADED')).toBe('held');
    expect(judge(8, 'DEFER_TO_CERTIFICATE_GATE')).toBe('deferred');
    expect(judge(5, 'DEFER_TO_CERTIFICATE_GATE')).toBe('held');
    expect(judge(3, 'DEFER_TO_CERTIFICATE_GATE')).toBe('failed'); // full marks on the essay would reach only 65 %
  });

  it('turns outcomes into segment states, and only blocking quizzes block', () => {
    expect(segmentAfter('held', true)).toBe('PENDING_MANUAL_GRADING');
    expect(segmentAfter('deferred', true)).toBe('COMPLETED_PENDING_FINAL_REVIEW');
    expect(segmentAfter('failed', true)).toBe('FAILED_REMEDIATION');
    expect(segmentAfter('failed', false)).toBe('MEDIA_COMPLETE');

    const gate = { quiz: { isBlockingGate: true } };
    const segments = [1, 2].map((n) => ({ id: `s${n}`, isSequential: true, ...gate }));
    const locked = (status: ReturnType<typeof segmentAfter>) =>
      lockedSegmentIds(segments, new Map([['s1', status]])).has('s2');
    expect(locked(segmentAfter('held', true))).toBe(true);
    expect(locked(segmentAfter('deferred', true))).toBe(false);
    expect(locked(segmentAfter('failed', true))).toBe(true);
    expect(locked(segmentAfter('passed', true))).toBe(false);
    expect(isPassed(gate, 'QUIZ_IN_PROGRESS')).toBe(false);
  });
});

describe('attempt limits (§5.3)', () => {
  const quiz = { maxAttempts: 2, retryCooldownMin: 10 };
  const failed = (minutesAgo: number) => ({
    status: 'GRADED',
    isPassed: false,
    submittedAt: new Date(Date.now() - minutesAgo * 60_000),
  });

  it('cools down, counts attempts, and stops after a pass or while marking is pending', () => {
    expect(attemptBlocker(quiz, [], Date.now())).toBeNull();
    expect(attemptBlocker(quiz, [failed(1)], Date.now())!.reason).toBe('COOLDOWN');
    expect(attemptBlocker(quiz, [failed(11)], Date.now())).toBeNull();
    expect(attemptBlocker(quiz, [failed(30), failed(20)], Date.now())!.reason).toBe('NO_ATTEMPTS_LEFT');
    expect(attemptBlocker(quiz, [{ ...failed(1), isPassed: true }], Date.now())!.reason).toBe(
      'ALREADY_PASSED',
    );
    expect(
      attemptBlocker(
        quiz,
        [{ status: 'SUBMITTED_PENDING_GRADING', isPassed: null, submittedAt: new Date() }],
        Date.now(),
      )!.reason,
    ).toBe('AWAITING_GRADE');
  });
});
