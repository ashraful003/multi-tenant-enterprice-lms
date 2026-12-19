import { createHash } from 'crypto';
import type { QuizQuestionType } from '@prisma/client';

/**
 * §5.3: the seven question types. What the learner is shown (options_json) is kept apart from what
 * makes an answer right (answer_key_json, rubric_json), and only the former ever leaves the server.
 */

export interface Choice {
  id: string;
  text: string;
}

export interface Criterion {
  criterion: string;
  maxPoints: number;
  description?: string;
}

export interface Question {
  id: string;
  questionType: QuizQuestionType;
  prompt: string;
  optionsJson: any;
  answerKeyJson: any;
  rubricJson: any;
  points: number;
}

/** What the trainer writes: one flat shape per type. */
export interface QuestionInput {
  type: string;
  prompt: string;
  points?: number;
  explanation?: string;
  options?: { id?: string; text: string }[];
  correctOptionId?: string;
  correctOptionIds?: string[];
  partialCredit?: boolean;
  correctBoolean?: boolean;
  acceptedValues?: string[];
  caseSensitive?: boolean;
  regex?: string;
  blanks?: { index: number; acceptedValues: string[]; choices?: string[] }[];
  pairs?: { left: string; right: string }[];
  items?: string[];
  rubric?: Criterion[];
  minWords?: number;
  allowAttachment?: boolean;
}

const MAX_ANSWER_CHARS = 20_000;
/** Patterns are matched against short answers only, and never against more than this. */
const MAX_PATTERN_INPUT = 200;

/** A group that repeats something which itself repeats can take exponential time: (a+)+ */
export const riskyPattern = (pattern: string) =>
  /\((?:[^()\\]|\\.)*(?:[*+]|\{\d*,\d*\})(?:[^()\\]|\\.)*\)\s*(?:[*+]|\{\d*,\d*\})/.test(pattern);

/** Reasons a question cannot be saved; empty when it is complete. */
export function questionProblems(q: QuestionInput): string[] {
  const problems: string[] = [];
  const ids = (q.options ?? []).map((o) => o.id);
  switch (q.type) {
    case 'mcq_single':
    case 'mcq_multi': {
      if ((q.options?.length ?? 0) < 2) problems.push('needs at least two options');
      if (new Set(ids).size !== ids.length || ids.some((id) => !id))
        problems.push('option ids must be unique');
      const correct = q.type === 'mcq_single' ? [q.correctOptionId] : (q.correctOptionIds ?? []);
      if (!correct.length || correct.some((id) => !id || !ids.includes(id)))
        problems.push('mark the correct option');
      break;
    }
    case 'true_false':
      if (typeof q.correctBoolean !== 'boolean') problems.push('say whether the statement is true');
      break;
    case 'short_answer':
      if (!q.acceptedValues?.length && !q.regex) problems.push('give at least one accepted answer');
      if (q.regex) {
        if (riskyPattern(q.regex)) problems.push('that pattern is too slow to run; simplify it');
        try {
          new RegExp(q.regex);
        } catch {
          problems.push('that pattern is not a valid regular expression');
        }
      }
      break;
    case 'fill_in_blank': {
      const blanks = q.blanks ?? [];
      if (!blanks.length) problems.push('add at least one blank');
      for (const blank of blanks) {
        if (!q.prompt.includes(`{{${blank.index}}}`))
          problems.push(`put {{${blank.index}}} where blank ${blank.index} goes`);
        if (!blank.acceptedValues?.length) problems.push(`blank ${blank.index} needs an accepted answer`);
      }
      break;
    }
    case 'matching_ordering':
      if ((q.pairs?.length ?? 0) < 2 && (q.items?.length ?? 0) < 2)
        problems.push('add at least two pairs or steps');
      break;
    case 'written_descriptive':
      if (!q.rubric?.length || q.rubric.some((c) => !c.criterion || !(c.maxPoints > 0))) {
        problems.push('add a rubric: each criterion with its points');
      } else if (new Set(q.rubric.map((c) => c.criterion)).size !== q.rubric.length) {
        problems.push('criterion names must be different');
      }
      break;
    default:
      problems.push('unknown question type');
  }
  return problems;
}

/** The stored form of a question the trainer wrote (already checked by questionProblems). */
export function toStored(q: QuestionInput, sortOrder: number) {
  let options: object = {};
  let key: object = {};
  let rubric: Criterion[] | undefined;
  let points = q.points ?? 1;
  switch (q.type) {
    case 'mcq_single':
      options = { options: q.options };
      key = { correctOptionId: q.correctOptionId };
      break;
    case 'mcq_multi':
      options = { options: q.options };
      key = { correctOptionIds: q.correctOptionIds, partialCredit: !!q.partialCredit };
      break;
    case 'true_false':
      key = { correctBoolean: q.correctBoolean };
      break;
    case 'short_answer':
      key = {
        acceptedValues: q.acceptedValues ?? [],
        caseSensitive: !!q.caseSensitive,
        regex: q.regex || undefined,
      };
      break;
    case 'fill_in_blank':
      options = {
        blanks: q.blanks!.map((b) => ({
          index: b.index,
          choices: b.choices?.length ? b.choices : undefined,
        })),
      };
      key = {
        blanks: q.blanks!.map((b) => ({ index: b.index, acceptedValues: b.acceptedValues })),
        caseSensitive: !!q.caseSensitive,
      };
      break;
    case 'matching_ordering':
      if (q.pairs?.length) {
        options = {
          left: q.pairs.map((p, i) => ({ id: `l${i + 1}`, text: p.left })),
          right: q.pairs.map((p, i) => ({ id: `r${i + 1}`, text: p.right })),
        };
        key = { pairs: q.pairs.map((_, i) => ({ leftId: `l${i + 1}`, rightId: `r${i + 1}` })) };
      } else {
        options = { items: q.items!.map((text, i) => ({ id: `i${i + 1}`, text })) };
        key = { orderedIds: q.items!.map((_, i) => `i${i + 1}`) };
      }
      break;
    case 'written_descriptive':
      options = { minWords: q.minWords ?? 0, allowAttachment: !!q.allowAttachment };
      rubric = q.rubric!.map((c) => ({
        criterion: c.criterion,
        maxPoints: c.maxPoints,
        description: c.description,
      }));
      points = rubric.reduce((sum, c) => sum + c.maxPoints, 0);
      break;
  }
  return {
    questionType: q.type.toUpperCase() as QuizQuestionType,
    prompt: q.prompt,
    explanation: q.explanation || null,
    optionsJson: options,
    answerKeyJson: key,
    rubricJson: rubric as object | undefined,
    points,
    sortOrder,
  };
}

/** Back to the trainer's shape, answers included. Never for a learner. */
export function toTrainer(q: Question & { explanation?: string | null }): QuestionInput {
  const options = q.optionsJson ?? {};
  const key = q.answerKeyJson ?? {};
  const byId = (list: Choice[], id: string) => list.find((c) => c.id === id)?.text ?? '';
  return {
    type: q.questionType.toLowerCase(),
    prompt: q.prompt,
    points: q.points,
    explanation: q.explanation ?? '',
    ...(q.questionType === 'MCQ_SINGLE' || q.questionType === 'MCQ_MULTI'
      ? { options: options.options, ...key }
      : {}),
    ...(q.questionType === 'TRUE_FALSE' || q.questionType === 'SHORT_ANSWER' ? key : {}),
    ...(q.questionType === 'FILL_IN_BLANK'
      ? {
          caseSensitive: key.caseSensitive,
          blanks: key.blanks.map((b: any) => ({
            ...b,
            choices: options.blanks.find((o: any) => o.index === b.index)?.choices,
          })),
        }
      : {}),
    ...(q.questionType === 'MATCHING_ORDERING'
      ? key.pairs
        ? {
            pairs: key.pairs.map((p: any) => ({
              left: byId(options.left, p.leftId),
              right: byId(options.right, p.rightId),
            })),
          }
        : { items: key.orderedIds.map((id: string) => byId(options.items, id)) }
      : {}),
    ...(q.questionType === 'WRITTEN_DESCRIPTIVE' ? { rubric: q.rubricJson, ...options } : {}),
  };
}

const rank = (seed: string, value: string) => createHash('sha256').update(`${seed}:${value}`).digest('hex');
/** The same order every time for one attempt, so reloading the page does not reshuffle it. */
export const shuffled = <T>(items: T[], seed: string, idOf: (item: T) => string) =>
  [...items].sort((a, b) => rank(seed, idOf(a)).localeCompare(rank(seed, idOf(b))));

/** What a learner may see of a question. */
export function toLearner(q: Question, seed: string, shuffleOptions: boolean) {
  const options = q.optionsJson ?? {};
  const mix = <T extends Choice>(list: T[], always = false) =>
    shuffleOptions || always ? shuffled(list, `${seed}:${q.id}`, (c) => c.id) : list;
  const view: Record<string, unknown> = {
    id: q.id,
    type: q.questionType.toLowerCase(),
    prompt: q.prompt,
    points: q.points,
  };
  switch (q.questionType) {
    case 'MCQ_SINGLE':
    case 'MCQ_MULTI':
      view.options = mix(options.options);
      break;
    case 'FILL_IN_BLANK':
      view.blanks = options.blanks.map((b: { index: number; choices?: string[] }) => ({
        index: b.index,
        choices: b.choices && shuffled(b.choices, `${seed}:${q.id}:${b.index}`, (c) => c),
      }));
      break;
    case 'MATCHING_ORDERING':
      // these are always mixed: the stored order is the answer
      if (options.items) view.items = mix(options.items as Choice[], true);
      else {
        view.left = mix(options.left as Choice[]);
        view.right = mix(options.right as Choice[], true);
      }
      break;
    case 'WRITTEN_DESCRIPTIVE':
      view.minWords = options.minWords ?? 0;
      view.allowAttachment = !!options.allowAttachment;
      view.rubric = q.rubricJson;
      break;
  }
  return view;
}

const normalise = (value: unknown, caseSensitive?: boolean) => {
  const text = String(value ?? '')
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, ' ');
  return caseSensitive ? text : text.toLocaleLowerCase();
};

function matches(value: unknown, accepted: string[] = [], caseSensitive?: boolean, regex?: string) {
  const text = normalise(value, caseSensitive);
  if (!text) return false;
  if (accepted.some((a) => normalise(a, caseSensitive) === text)) return true;
  if (!regex || riskyPattern(regex)) return false;
  const raw = String(value).trim().slice(0, MAX_PATTERN_INPUT);
  return new RegExp(`^(?:${regex})$`, caseSensitive ? 'u' : 'iu').test(raw);
}

export const wordCount = (text: unknown) =>
  String(text ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

/** Marks an auto-graded answer. Written answers are left for a trainer (null). */
export function gradeObjective(q: Question, response: any): { isCorrect: boolean; points: number } | null {
  if (q.questionType === 'WRITTEN_DESCRIPTIVE') return null;
  const key = q.answerKeyJson ?? {};
  let fraction = 0;
  switch (q.questionType) {
    case 'MCQ_SINGLE':
      fraction = response?.optionId === key.correctOptionId ? 1 : 0;
      break;
    case 'MCQ_MULTI': {
      const picked = new Set<string>(Array.isArray(response?.optionIds) ? response.optionIds : []);
      const right = key.correctOptionIds.filter((id: string) => picked.has(id)).length;
      const wrong = picked.size - right;
      if (key.partialCredit) fraction = Math.max(0, right - wrong) / key.correctOptionIds.length;
      else fraction = wrong === 0 && right === key.correctOptionIds.length ? 1 : 0;
      break;
    }
    case 'TRUE_FALSE':
      fraction = response?.value === key.correctBoolean ? 1 : 0;
      break;
    case 'SHORT_ANSWER':
      fraction = matches(response?.text, key.acceptedValues, key.caseSensitive, key.regex) ? 1 : 0;
      break;
    case 'FILL_IN_BLANK': {
      const given: { index: number; value: string }[] = Array.isArray(response?.blanks)
        ? response.blanks
        : [];
      const right = key.blanks.filter((b: any) =>
        matches(given.find((g) => g?.index === b.index)?.value, b.acceptedValues, key.caseSensitive),
      ).length;
      fraction = right / key.blanks.length; // marked blank by blank
      break;
    }
    case 'MATCHING_ORDERING':
      if (key.orderedIds) {
        const order: string[] = Array.isArray(response?.orderedIds) ? response.orderedIds : [];
        fraction =
          order.length === key.orderedIds.length &&
          key.orderedIds.every((id: string, i: number) => order[i] === id)
            ? 1
            : 0;
      } else {
        const pairs: { leftId: string; rightId: string }[] = Array.isArray(response?.pairs)
          ? response.pairs
          : [];
        const chosen = new Map(pairs.map((p) => [p?.leftId, p?.rightId]));
        fraction = key.pairs.filter((p: any) => chosen.get(p.leftId) === p.rightId).length / key.pairs.length;
      }
      break;
  }
  return { isCorrect: fraction === 1, points: Math.round(fraction * q.points * 100) / 100 };
}

/** Why a written answer cannot be handed in yet. */
export function writtenProblem(q: Question, response: any, hasAttachment: boolean): string | null {
  const text = String(response?.text ?? '');
  if (text.length > MAX_ANSWER_CHARS) return `keep it under ${MAX_ANSWER_CHARS} characters`;
  const minWords = q.optionsJson?.minWords ?? 0;
  if (wordCount(text) < minWords) return `write at least ${minWords} words`;
  if (!text.trim() && !hasAttachment) return 'write an answer';
  return null;
}
