import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { EnrollmentStatus } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { TenantDb } from '../../database/tenant-db';
import { EnrollCourseDto, AssignEnrollmentDto, UpdateEnrollmentStatusDto } from './enrollments.dto';
import { courseIsInTenant, latestEnrollment, OPEN_STATUSES } from './enrollment.rules';

@Injectable()
export class EnrollmentsService {
  constructor(
    private prisma: PrismaService,
    private db: TenantDb,
  ) {}

  /** Self-enrolment: only organization-wide courses, and always an optional elective (§4.1). */
  async enrollSelf(userId: string, dto: EnrollCourseDto, userOrgId?: string | null) {
    const tenantId = userOrgId || (await this.db.tenantOf(userId));
    const course = await this.prisma.course.findUnique({ where: { id: dto.courseId } });

    if (!course) throw new NotFoundException('Course not found');
    if (course.status !== 'PUBLISHED') {
      throw new BadRequestException('Cannot enroll in an unpublished course');
    }

    return this.db.run(tenantId, async (tx) => {
      if (!courseIsInTenant(course, tenantId!)) {
        throw new ForbiddenException('This course is restricted to members of another organization');
      }
      const existing = await latestEnrollment(tx, userId, course.id);
      if (existing && OPEN_STATUSES.includes(existing.status)) {
        throw new ConflictException('You are already actively enrolled in this course');
      }
      if (!existing && course.catalogVisibility !== 'org_wide') {
        throw new ForbiddenException({
          code: 'ASSIGNED_ONLY',
          message: 'This course is available only when it is assigned to you',
        });
      }
      if (existing) {
        return tx.enrollment.update({
          where: { id: existing.id },
          data: { status: 'NOT_STARTED', enrolledAt: new Date() },
          include: { course: true },
        });
      }
      const enrollment = await tx.enrollment.create({
        data: {
          userId,
          courseId: course.id,
          courseVersion: course.version,
          organizationId: tenantId!,
          assignmentSource: 'SELF_ELECTIVE',
          isMandatory: false,
        },
        include: { course: true },
      });
      await tx.course.update({ where: { id: course.id }, data: { enrolledLearners: { increment: 1 } } });
      return enrollment;
    });
  }

  async assignCourseToUsers(dto: AssignEnrollmentDto, callerOrgId?: string | null, isSuperAdmin = false) {
    const course = await this.prisma.course.findUnique({ where: { id: dto.courseId } });
    if (!course) throw new NotFoundException('Course not found');

    if (!isSuperAdmin && course.organizationId && course.organizationId !== callerOrgId) {
      throw new ForbiddenException('Cannot assign courses outside your organization');
    }

    const results = [];
    for (const userId of dto.userIds) {
      const tenantId = await this.db.tenantOf(userId);
      if (!tenantId || (!isSuperAdmin && tenantId !== callerOrgId)) {
        throw new ForbiddenException('Cannot assign courses to people outside your organization');
      }
      if (!courseIsInTenant(course, tenantId)) {
        throw new ForbiddenException('This course belongs to another organization');
      }
      results.push(
        await this.db.run(tenantId, async (tx) => {
          const existing = await latestEnrollment(tx, userId, course.id);
          if (existing) {
            return tx.enrollment.update({
              where: { id: existing.id },
              data: {
                assignmentSource: 'ADMIN_ASSIGNED',
                isMandatory: true,
                status: existing.status === 'DROPPED' ? 'NOT_STARTED' : existing.status,
              },
            });
          }
          return tx.enrollment.create({
            data: {
              userId,
              courseId: course.id,
              courseVersion: course.version,
              organizationId: tenantId,
              assignmentSource: 'ADMIN_ASSIGNED',
              isMandatory: true,
            },
          });
        }),
      );
    }

    return results;
  }

  async getMyEnrollments(userId: string, status?: EnrollmentStatus) {
    return this.db.forUser(userId, (tx) =>
      tx.enrollment.findMany({
        where: { userId, ...(status ? { status } : {}) },
        orderBy: { lastAccessedAt: 'desc' },
        include: {
          course: {
            include: {
              category: true,
              instructor: { select: { id: true, fullName: true, avatarUrl: true } },
              _count: { select: { modules: true } },
            },
          },
          _count: { select: { lessonProgress: true } },
        },
      }),
    );
  }

  async getEnrollmentDetails(userId: string, courseId: string) {
    const enrollment = await this.db.forUser(userId, async (tx) => {
      const current = await latestEnrollment(tx, userId, courseId);
      if (!current) return null;
      return tx.enrollment.findUnique({
        where: { id: current.id },
        include: {
          course: {
            include: {
              modules: {
                where: { courseVersion: current.courseVersion },
                orderBy: { moduleNumber: 'asc' },
                include: {
                  lessons: {
                    orderBy: { position: 'asc' },
                    select: {
                      id: true,
                      title: true,
                      lessonNumber: true,
                      kind: true,
                      durationMinutes: true,
                      durationLabel: true,
                    },
                  },
                },
              },
            },
          },
          lessonProgress: true,
          certificates: true,
        },
      });
    });

    if (!enrollment) throw new NotFoundException('Enrollment not found for this course');
    return enrollment;
  }

  async updateStatus(
    enrollmentId: string,
    dto: UpdateEnrollmentStatusDto,
    callerOrgId?: string | null,
    _isSuperAdmin = false,
  ) {
    // Inside the caller's organization; another tenant's enrolment is simply not there
    return this.db.run(callerOrgId, async (tx) => {
      const enrollment = await tx.enrollment.findUnique({ where: { id: enrollmentId } });
      if (!enrollment) throw new NotFoundException('Enrollment not found');
      return tx.enrollment.update({ where: { id: enrollmentId }, data: { status: dto.status } });
    });
  }
}
