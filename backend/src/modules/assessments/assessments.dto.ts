import { z } from 'zod';
import { AssessmentKind, QuestionType, SubmissionStatus } from '@prisma/client';

export const createQuestionSchema = z.object({
  prompt: z.string().min(3),
  questionType: z.nativeEnum(QuestionType).default(QuestionType.SINGLE_CHOICE),
  points: z.coerce.number().default(10),
  position: z.coerce.number().default(0),
  explanation: z.string().optional(),
  topic: z.string().optional(),
  options: z
    .array(
      z.object({
        text: z.string().min(1),
        isCorrect: z.boolean().default(false),
        position: z.coerce.number().default(0),
      }),
    )
    .min(2, 'At least two options are required'),
});

export const createAssessmentSchema = z.object({
  courseId: z.string().uuid().optional(),
  moduleId: z.string().uuid().optional(),
  lessonId: z.string().uuid().optional(),
  title: z.string().min(3),
  description: z.string().optional(),
  instructions: z.string().optional(),
  kind: z.nativeEnum(AssessmentKind).default(AssessmentKind.QUIZ),
  timeLimitMinutes: z.coerce.number().nullable().optional(),
  passingPercent: z.coerce.number().min(0).max(100).default(70),
  maxAttempts: z.coerce.number().min(1).default(3),
  dueDate: z.string().datetime().optional(),
  rubric: z.array(z.record(z.unknown())).optional(),
  questions: z.array(createQuestionSchema).optional(),
});

export type CreateAssessmentDto = z.infer<typeof createAssessmentSchema>;

export const submitQuizAttemptSchema = z.object({
  answers: z.record(z.string(), z.string().or(z.number())), // questionId -> answerOptionId or index
  flagged: z.array(z.number()).optional(),
  timeSpentSeconds: z.coerce.number().min(0).default(0),
});

export type SubmitQuizAttemptDto = z.infer<typeof submitQuizAttemptSchema>;

export const submitAssignmentSchema = z.object({
  courseId: z.string().uuid(),
  textBody: z.string().optional(),
  fileName: z.string().optional(),
  fileSize: z.coerce.number().optional(),
  fileUrl: z.string().url().optional(),
  comment: z.string().optional(),
});

export type SubmitAssignmentDto = z.infer<typeof submitAssignmentSchema>;

export const gradeSubmissionSchema = z.object({
  score: z.coerce.number().min(0).max(100),
  feedback: z.string().min(1, 'Feedback is required'),
  status: z.nativeEnum(SubmissionStatus).default(SubmissionStatus.GRADED),
});

export type GradeSubmissionDto = z.infer<typeof gradeSubmissionSchema>;
