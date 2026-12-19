import { z } from 'zod';
import { EnrollmentStatus } from '@prisma/client';

export const enrollCourseSchema = z.object({
  courseId: z.string().uuid('Valid course ID is required'),
});

export type EnrollCourseDto = z.infer<typeof enrollCourseSchema>;

export const assignEnrollmentSchema = z.object({
  courseId: z.string().uuid(),
  userIds: z.array(z.string().uuid()).min(1, 'At least one user ID is required'),
  departmentId: z.string().uuid().optional(),
});

export type AssignEnrollmentDto = z.infer<typeof assignEnrollmentSchema>;

export const updateEnrollmentStatusSchema = z.object({
  status: z.nativeEnum(EnrollmentStatus),
});

export type UpdateEnrollmentStatusDto = z.infer<typeof updateEnrollmentStatusSchema>;
