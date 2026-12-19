import { EnrollmentStatus } from '@prisma/client';
import type { Tx } from '../../database/tenant-db';

/** Statuses in which the learner may open the course. */
export const OPEN_STATUSES: EnrollmentStatus[] = [
  'NOT_STARTED',
  'IN_PROGRESS',
  'PENDING_GRADING',
  'COMPLETED',
];

/** The learner's current round in a course (recertification adds rounds). */
export function latestEnrollment(tx: Tx, userId: string, courseId: string) {
  return tx.enrollment.findFirst({
    where: { userId, courseId },
    orderBy: [{ courseVersion: 'desc' }, { cycle: 'desc' }],
  });
}

/** A closed, multi-tenant LMS: a course is reachable inside its organization, or if it has none. */
export function courseIsInTenant(course: { organizationId: string | null }, tenantId: string) {
  return !course.organizationId || course.organizationId === tenantId;
}
