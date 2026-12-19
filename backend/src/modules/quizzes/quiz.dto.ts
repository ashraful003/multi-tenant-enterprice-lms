import { z } from 'zod';

const text = (max: number) => z.string().trim().min(1).max(max);
const points = z.number().positive().max(1000);

const question = z.object({
  type: z.enum([
    'mcq_single',
    'mcq_multi',
    'true_false',
    'short_answer',
    'fill_in_blank',
    'matching_ordering',
    'written_descriptive',
  ]),
  prompt: text(5000),
  points: points.optional(),
  explanation: z.string().max(2000).optional(),
  options: z
    .array(z.object({ id: text(40), text: text(1000) }))
    .max(20)
    .optional(),
  correctOptionId: z.string().max(40).optional(),
  correctOptionIds: z.array(z.string().max(40)).max(20).optional(),
  partialCredit: z.boolean().optional(),
  correctBoolean: z.boolean().optional(),
  acceptedValues: z.array(text(500)).max(30).optional(),
  caseSensitive: z.boolean().optional(),
  regex: z.string().max(200).optional(),
  blanks: z
    .array(
      z.object({
        index: z.number().int().min(1).max(50),
        acceptedValues: z.array(text(500)).max(30),
        choices: z.array(text(500)).max(20).optional(),
      }),
    )
    .max(30)
    .optional(),
  pairs: z
    .array(z.object({ left: text(500), right: text(500) }))
    .max(20)
    .optional(),
  items: z.array(text(500)).max(20).optional(),
  rubric: z
    .array(
      z.object({ criterion: text(200), maxPoints: points, description: z.string().max(1000).optional() }),
    )
    .max(15)
    .optional(),
  minWords: z.number().int().min(0).max(2000).optional(),
  allowAttachment: z.boolean().optional(),
});

export const quizSchema = z.object({
  title: text(255),
  passThresholdPct: z.number().min(1).max(100).default(70),
  maxAttempts: z.number().int().min(1).max(20).default(3),
  retryCooldownMin: z.number().int().min(0).max(10_080).default(10),
  timeLimitSec: z.number().int().min(30).max(14_400).nullable().optional(),
  isBlockingGate: z.boolean().default(true),
  writtenGatePolicy: z
    .enum(['block_until_graded', 'defer_to_certificate_gate'])
    .default('defer_to_certificate_gate'),
  remediationMode: z.enum(['none', 'rewatch_segment_on_fail']).default('none'),
  questionsToSample: z.number().int().min(1).max(100).nullable().optional(),
  shuffleQuestions: z.boolean().default(true),
  shuffleOptions: z.boolean().default(true),
  questions: z.array(question).min(1).max(100),
});
export type QuizDto = z.infer<typeof quizSchema>;

const answer = z.object({
  questionId: z.string().uuid(),
  response: z.record(z.unknown()),
  attachmentKey: z.string().max(400).nullable().optional(),
});
export const answersSchema = z.object({ responses: z.array(answer).max(100) });
export type AnswersDto = z.infer<typeof answersSchema>;

export const gradeSchema = z.object({
  rubricScores: z
    .array(
      z.object({
        criterion: z.string().max(200),
        pointsAwarded: z.number().min(0),
        maxPoints: z.number().optional(),
      }),
    )
    .max(15)
    .default([]),
  feedback: z.string().max(5000).default(''),
  decision: z.enum(['graded', 'revision_requested']),
});
export type GradeDto = z.infer<typeof gradeSchema>;
