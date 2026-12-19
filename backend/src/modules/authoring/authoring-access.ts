import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { Tx } from '../../database/tenant-db';

/** Trainers edit their own courses (and unclaimed ones); organization admins any in the organization. */
export async function editableCourse(tx: Tx, user: AuthenticatedUser, tenantId: string, courseId: string) {
  const course = await tx.course.findUnique({ where: { id: courseId } });
  const platformAdmin = user.isSuperAdmin || user.role === 'platform_admin';
  if (!course || (course.organizationId !== tenantId && !(platformAdmin && !course.organizationId))) {
    throw new NotFoundException('Course not found');
  }
  if (user.role === 'trainer' && course.instructorId && course.instructorId !== user.id) {
    throw new ForbiddenException('Only the course’s trainer or an administrator can edit it');
  }
  return course;
}

export const editingVersion = (course: { version: number; draftVersion: number | null }) =>
  course.draftVersion ?? course.version;

/** A module of the live version of a published course is frozen: learners are part-way through it. */
export async function editableModule(tx: Tx, user: AuthenticatedUser, tenantId: string, moduleId: string) {
  const module = await tx.courseModule.findUnique({ where: { id: moduleId } });
  if (!module) throw new NotFoundException('Module not found');
  const course = await editableCourse(tx, user, tenantId, module.courseId);
  if (course.status === 'PUBLISHED' && module.courseVersion <= course.version) {
    throw new ConflictException({
      code: 'VERSION_LOCKED',
      message: 'This version is published. Create a new draft version to change it.',
    });
  }
  return { module, course };
}

/** Narration of a slide that learners can already see must not change under them. */
export async function assertSlideEditable(tx: Tx, segmentId: string | null) {
  if (!segmentId) return;
  const segment = await tx.moduleSegment.findUnique({
    where: { id: segmentId },
    include: { module: { include: { course: true } } },
  });
  const course = segment?.module.course;
  if (course?.status === 'PUBLISHED' && segment!.module.courseVersion <= course.version) {
    throw new ConflictException({
      code: 'VERSION_LOCKED',
      message: 'This slide is published. Create a new draft version of the course to change it.',
    });
  }
}
