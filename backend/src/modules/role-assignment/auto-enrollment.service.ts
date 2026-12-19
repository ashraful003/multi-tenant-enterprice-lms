import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { PrismaService } from '../../database/prisma.service';
import { TenantDb } from '../../database/tenant-db';
import { NotifierService } from '../notifications/notifier.service';
import { courseIsInTenant, latestEnrollment } from '../enrollments/enrollment.rules';
import { mergeRules } from './assignment.rules';

export const USER_JOB_ROLES_UPDATED = 'user.job-roles.updated';
export interface UserJobRoleUpdatedEvent {
  tenantId: string;
  userId: string;
}

export interface NewAssignment {
  courseId: string;
  title: string;
  dueAt: Date | null;
}

/** §4.1 Auto-enrolment rule engine: job role or department → courses. */
@Injectable()
export class AutoEnrollmentService {
  private readonly logger = new Logger(AutoEnrollmentService.name);

  constructor(
    private prisma: PrismaService,
    private db: TenantDb,
    private notifier: NotifierService,
  ) {}

  @OnEvent(USER_JOB_ROLES_UPDATED, { async: true })
  async onJobRolesUpdated(event: UserJobRoleUpdatedEvent) {
    try {
      await this.applyForUser(event.tenantId, event.userId);
    } catch (error) {
      this.logger.error(`Auto-enrolment failed for user ${event.userId}`, (error as Error).stack);
    }
  }

  async applyForUser(tenantId: string, userId: string): Promise<NewAssignment[]> {
    const membership = await this.prisma.organizationMembership.findUnique({
      where: { organizationId_userId: { organizationId: tenantId, userId } },
    });
    if (!membership || membership.status === 'SUSPENDED' || membership.status === 'DEACTIVATED') return [];

    const assigned = await this.db.run(tenantId, async (tx) => {
      const jobRoles = await tx.userJobRole.findMany({ where: { userId }, select: { jobRoleId: true } });
      const rules = await tx.roleModuleAssignment.findMany({
        where: {
          OR: [
            { jobRoleId: { in: jobRoles.map((r) => r.jobRoleId) } },
            ...(membership.departmentId ? [{ departmentId: membership.departmentId }] : []),
          ],
        },
        include: { course: true },
      });

      const created: NewAssignment[] = [];
      for (const rule of mergeRules(rules)) {
        const { course } = rule;
        if (course.status !== 'PUBLISHED' || !courseIsInTenant(course, tenantId)) continue;

        const dueAt =
          rule.isMandatory && rule.dueDays ? new Date(Date.now() + rule.dueDays * 86_400_000) : null;
        const existing = await latestEnrollment(tx, userId, course.id);

        if (!existing) {
          await tx.enrollment.create({
            data: {
              organizationId: tenantId,
              userId,
              courseId: course.id,
              courseVersion: course.version,
              assignmentSource: 'ROLE_AUTO',
              isMandatory: rule.isMandatory,
              dueAt,
            },
          });
        } else if (
          existing.status === 'DROPPED' ||
          (existing.assignmentSource === 'SELF_ELECTIVE' && rule.isMandatory)
        ) {
          // an elective the role now requires starts counting towards compliance
          await tx.enrollment.update({
            where: { id: existing.id },
            data: {
              assignmentSource: 'ROLE_AUTO',
              isMandatory: rule.isMandatory,
              dueAt: existing.status === 'COMPLETED' ? existing.dueAt : dueAt,
              status: existing.status === 'DROPPED' ? 'NOT_STARTED' : existing.status,
            },
          });
        } else {
          continue;
        }
        created.push({ courseId: course.id, title: course.title, dueAt });
      }
      return created;
    });

    if (assigned.length) {
      await this.notifier.notify({
        userId,
        tenantId,
        title:
          assigned.length === 1
            ? 'New training assigned to you'
            : `${assigned.length} new trainings assigned to you`,
        body: assigned
          .map((a) => (a.dueAt ? `${a.title} (due ${a.dueAt.toISOString().slice(0, 10)})` : a.title))
          .join(', '),
        actionUrl: '/learn/training',
      });
    }
    return assigned;
  }

  /** A new rule applies to everyone who already has the job role or is in the department. */
  async applyForRule(tenantId: string, rule: { jobRoleId: string | null; departmentId: string | null }) {
    const holders = rule.jobRoleId
      ? await this.db.run(tenantId, (tx) =>
          tx.userJobRole.findMany({ where: { jobRoleId: rule.jobRoleId! }, select: { userId: true } }),
        )
      : [];
    const members = rule.departmentId
      ? await this.prisma.organizationMembership.findMany({
          where: { organizationId: tenantId, departmentId: rule.departmentId },
          select: { userId: true },
        })
      : [];

    let enrolled = 0;
    for (const userId of new Set([...holders, ...members].map((row) => row.userId))) {
      enrolled += (await this.applyForUser(tenantId, userId)).length;
    }
    return enrolled;
  }
}
