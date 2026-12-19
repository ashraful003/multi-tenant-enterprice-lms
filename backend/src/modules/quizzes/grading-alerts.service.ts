import { Injectable, Logger } from '@nestjs/common';
import { TenantDb } from '../../database/tenant-db';
import { NotifierService } from '../notifications/notifier.service';
import { GRADING_SLA_HOURS } from './quiz.rules';

/**
 * §8.5 / Policy B: "backed by 48h SLA alerts". A written answer that has waited past the SLA tells
 * the course's trainer (or, for an unclaimed course, the organisation's administrators) once.
 */
@Injectable()
export class GradingAlertsService {
  private readonly logger = new Logger(GradingAlertsService.name);

  constructor(
    private readonly db: TenantDb,
    private readonly notifier: NotifierService,
  ) {}

  async runAll(now = new Date()) {
    let alerted = 0;
    for (const tenantId of await this.db.tenantIds()) {
      try {
        alerted += await this.run(tenantId, now);
      } catch (error) {
        this.logger.error(`Grading alerts failed for organization ${tenantId}`, (error as Error).stack);
      }
    }
    return alerted;
  }

  async run(tenantId: string, now = new Date()): Promise<number> {
    const cutoff = new Date(now.getTime() - GRADING_SLA_HOURS * 3_600_000);
    const overdue = await this.db.run(tenantId, async (tx) => {
      const waiting = await tx.quizResponse.findMany({
        where: {
          gradingStatus: 'PENDING',
          slaAlertedAt: null,
          question: { questionType: 'WRITTEN_DESCRIPTIVE' },
          attempt: { status: 'SUBMITTED_PENDING_GRADING', submittedAt: { lte: cutoff } },
        },
        select: {
          id: true,
          attempt: {
            select: {
              quiz: {
                select: { module: { select: { course: { select: { title: true, instructorId: true } } } } },
              },
            },
          },
        },
        take: 500,
      });
      if (!waiting.length) return [];
      // marked first, so a second run (or a second server) cannot send the same alert
      const claimed = await tx.quizResponse.updateMany({
        where: { id: { in: waiting.map((w) => w.id) }, slaAlertedAt: null },
        data: { slaAlertedAt: now },
      });
      if (!claimed.count) return [];

      const admins = await tx.organizationMembership.findMany({
        where: { organizationId: tenantId, role: 'org_admin', status: 'ACTIVE' },
        select: { userId: true },
      });
      const perPerson = new Map<string, Map<string, number>>();
      for (const item of waiting) {
        const course = item.attempt.quiz.module.course;
        const people = course.instructorId ? [course.instructorId] : admins.map((a) => a.userId);
        for (const person of people) {
          const courses = perPerson.get(person) ?? new Map<string, number>();
          courses.set(course.title, (courses.get(course.title) ?? 0) + 1);
          perPerson.set(person, courses);
        }
      }
      return [...perPerson.entries()];
    });

    for (const [userId, courses] of overdue) {
      const total = [...courses.values()].reduce((a, b) => a + b, 0);
      await this.notifier.notify({
        userId,
        tenantId,
        category: 'QUIZ',
        title: `${total} written answer${total === 1 ? ' has' : 's have'} waited over ${GRADING_SLA_HOURS} hours`,
        body: [...courses.entries()].map(([title, count]) => `${title} (${count})`).join(', '),
        actionUrl: '/studio/grading-queue',
      });
    }
    return overdue.length;
  }
}
