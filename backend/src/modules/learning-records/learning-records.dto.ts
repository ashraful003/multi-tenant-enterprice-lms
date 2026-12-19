import { z } from 'zod';

/** An id from the web app's course catalogue, e.g. "programming-with-python", "module-1", "1-1". */
const ref = z.string().min(1).max(120);

/** The web app signs learners in itself and says which one a call is for. */
const learner = z.object({
  email: z.string().email().max(191),
  fullName: z.string().min(1).max(191),
});

const lesson = { courseRef: ref, moduleRef: ref, lessonRef: ref };

export const startPlaybackSchema = z.object({
  learner,
  ...lesson,
  durationSec: z
    .number()
    .int()
    .min(1)
    .max(24 * 3600),
});

export const reportPlaybackSchema = z.object({
  learner,
  sessionId: z.string().min(1).max(64),
  position: z.number().finite(),
});

export const setCompletionSchema = z.object({
  learner,
  ...lesson,
  kind: z.enum(['video', 'audio', 'reading', 'quiz', 'assignment']),
  completed: z.boolean(),
  via: z.enum(['marked', 'quiz']).default('marked'),
});

export const syncRecordsSchema = z.object({
  learner,
  /** The user id the web app last synced with; a different one means its copy must be imported */
  knownUserId: z.string().max(64).optional(),
  local: z
    .array(
      z.object({
        courseRef: ref,
        lessonRef: ref,
        completedAt: z.coerce.date(),
      }),
    )
    .max(5000)
    .default([]),
});

export type LearnerRef = z.infer<typeof learner>;
export type StartPlaybackDto = z.infer<typeof startPlaybackSchema>;
export type ReportPlaybackDto = z.infer<typeof reportPlaybackSchema>;
export type SetCompletionDto = z.infer<typeof setCompletionSchema>;
export type SyncRecordsDto = z.infer<typeof syncRecordsSchema>;
