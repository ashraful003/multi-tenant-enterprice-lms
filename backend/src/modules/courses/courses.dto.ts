import { z } from 'zod';
import { CourseLevel, CourseStatus } from '@prisma/client';

export const createCourseSchema = z.object({
  title: z.string().min(3, 'Course title must be at least 3 characters'),
  subtitle: z.string().optional(),
  slug: z.string().min(3).regex(/^[a-z0-9-]+$/, 'Slug must be alphanumeric lowercase with hyphens'),
  categoryId: z.string().optional(),
  organizationId: z.string().nullable().optional(),
  summary: z.string().optional(),
  about: z.string().optional(),
  level: z.nativeEnum(CourseLevel).default(CourseLevel.BEGINNER),
  durationLabel: z.string().default('6 Hours'),
  hours: z.coerce.number().default(6.0),
  coverArt: z.string().default('webdev'),
  thumbnailFileId: z.string().optional(),
  imageUrl: z.string().url().optional(),
  promoVideoUrl: z.string().url().optional(),
  isPublic: z.boolean().default(true),
  isRecommended: z.boolean().default(false),
  passingScore: z.coerce.number().min(0).max(100).default(70),
  requirements: z.array(z.string()).default([]),
  learnObjectives: z.array(z.string()).default([]),
});

export type CreateCourseDto = z.infer<typeof createCourseSchema>;

export const updateCourseSchema = createCourseSchema.partial();
export type UpdateCourseDto = z.infer<typeof updateCourseSchema>;

export const queryCoursesSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  category: z.string().optional(),
  level: z.string().optional(),
  search: z.string().optional(),
  organizationId: z.string().optional(),
  status: z.nativeEnum(CourseStatus).optional(),
  // 'curriculum' adds each course's modules and lesson titles, for apps that keep the whole catalogue
  include: z.enum(['curriculum']).optional(),
  // 'web' lists only what the website offers now (the phone app's catalogue)
  catalogue: z.enum(['web']).optional(),
});

export type QueryCoursesDto = z.infer<typeof queryCoursesSchema>;

export const createCategorySchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2),
  description: z.string().optional(),
  icon: z.string().optional(),
});

export type CreateCategoryDto = z.infer<typeof createCategorySchema>;
