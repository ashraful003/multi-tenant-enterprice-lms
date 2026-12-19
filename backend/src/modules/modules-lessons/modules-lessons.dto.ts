import { z } from 'zod';
import { LessonKind, MaterialFormat } from '@prisma/client';

export const createModuleSchema = z.object({
  courseId: z.string().uuid(),
  title: z.string().min(2),
  subtitle: z.string().optional(),
  moduleNumber: z.coerce.number().min(1),
  level: z.string().default('Beginner'),
  estimatedHours: z.coerce.number().default(2.0),
  targetDate: z.string().optional(),
  proTip: z.string().optional(),
  art: z.string().default('flow'),
  position: z.coerce.number().default(0),
});

export type CreateModuleDto = z.infer<typeof createModuleSchema>;

export const updateModuleSchema = createModuleSchema.partial();
export type UpdateModuleDto = z.infer<typeof updateModuleSchema>;

export const createLessonSchema = z.object({
  moduleId: z.string().uuid(),
  title: z.string().min(2),
  subtitle: z.string().optional(),
  lessonNumber: z.string().default('1.1'),
  kind: z.nativeEnum(LessonKind).default(LessonKind.VIDEO),
  durationMinutes: z.coerce.number().default(15),
  durationLabel: z.string().default('15 min'),
  about: z.string().optional(),
  objectives: z.array(z.string()).default([]),
  topics: z.array(z.string()).default([]),
  article: z.array(z.record(z.unknown())).optional(),
  transcript: z.array(z.string()).optional(),
  videoUrl: z.string().url().optional(),
  mediaFileId: z.string().optional(),
  position: z.coerce.number().default(0),
  isPreview: z.boolean().default(false),
});

export type CreateLessonDto = z.infer<typeof createLessonSchema>;

export const updateLessonSchema = createLessonSchema.partial();
export type UpdateLessonDto = z.infer<typeof updateLessonSchema>;

export const createMaterialSchema = z.object({
  name: z.string().min(2),
  format: z.nativeEnum(MaterialFormat).default(MaterialFormat.PDF),
  fileUrl: z.string().url(),
  fileSize: z.coerce.number().optional(),
  courseId: z.string().optional(),
  lessonId: z.string().optional(),
});

export type CreateMaterialDto = z.infer<typeof createMaterialSchema>;
