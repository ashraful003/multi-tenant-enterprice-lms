import { z } from 'zod';

export const updateLessonProgressSchema = z.object({
  courseId: z.string().uuid('Valid course ID is required'),
  lessonId: z.string().uuid('Valid lesson ID is required'),
  isCompleted: z.boolean().default(true),
  timeSpentSeconds: z.coerce.number().min(0).default(0),
  lastPositionSec: z.coerce.number().min(0).default(0),
});

export type UpdateLessonProgressDto = z.infer<typeof updateLessonProgressSchema>;
