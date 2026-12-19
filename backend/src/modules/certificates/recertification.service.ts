import { Injectable, Logger } from '@nestjs/common';
import { TenantDb } from '../../database/tenant-db';
import { latestEnrollment } from '../enrollments/enrollment.rules';
import { NotifierService } from '../notifications/notifier.service';
import { CertificateJobs } from './certificate-jobs';
import { RECERT_DUE_DAYS, RECERT_REMINDER_DAYS, reminderDue } from './certificate.rules';

const DAY_MS = 86_400_000;
const WINDOW_DAYS = Math.max(...RECERT_REMINDER_DAYS);

export interface RecertificationReport {
  reminders: number;
  expired: number;
  rounds: number;
  backfilled: number;
}

/** §4.4 item 4: the daily recertification run. Safe to run again: every step looks before it acts. */
@Injectable()
export class RecertificationService {
  private readonly logger = new Logger(RecertificationService.name);

  constructor(
    private readonly db: TenantDb,
    private readonly notifier: NotifierService,
    private readonly jobs: CertificateJobs,
  ) {}

  async runAll(now = new Date()): Promise<RecertificationReport> {
    const total: RecertificationReport = { reminders: 0, expired: 0, rounds: 0, backfilled: 0 };
    for (const tenantId of await this.db.tenantIds()) {
      try {
        const report = await this.run(tenantId, now);
        for (const key of Object.keys(total) as (keyof RecertificationReport)[]) total[key] += report[key];
      } catch (error) {
        this.logger.error(`Recertification failed for organization ${tenantId}`, (error as Error).stack);
      }
    }
    return total;
  }

  async run(tenantId: string, now = new Date()): Promise<RecertificationReport> {
    const reminders = await this.remind(tenantId, now);
    const { expired, rounds } = await this.expire(tenantId, now);
    const backfilled = await this.backfill(tenantId);
    return { reminders, expired, rounds, backfilled };
  }

  /** T-30, T-14 and T-7 days: one reminder each, to the learner. */
  private async remind(tenantId: string, now: Date) {
    const horizon = new Date(now.getTime() + WINDOW_DAYS * DAY_MS);
    const due = await this.db.run(tenantId, async (tx) => {
      const certificates = await tx.certificate.findMany({
        where: { status: 'active', isValid: true, expiresAt: { gt: now, lte: horizon } },
      });
      const owed: { id: string; userId: string; title: string; expiresAt: Date; stage: number }[] = [];
      for (const cert of certificates) {
        const stage = reminderDue(cert.expiresAt, now, cert.recertStage);
        if (!stage) continue;
        // claimed in the same statement that checks it, so two runs cannot both send it
        const claimed = await tx.certificate.updateMany({
          where: { id: cert.id, recertStage: cert.recertStage },
          data: { recertStage: stage, recertNotifiedAt: now },
        });
        if (claimed.count) {
          owed.push({
            id: cert.id,
            userId: cert.userId,
            title: cert.courseTitle,
            expiresAt: cert.expiresAt!,
            stage,
          });
        }
      }
      return owed;
    });
    for (const item of due) {
      const days = Math.max(1, Math.ceil((item.expiresAt.getTime() - now.getTime()) / DAY_MS));
      await this.notifier.notify({
        userId: item.userId,
        tenantId,
        title: `Certificate expires in ${days} day${days === 1 ? '' : 's'}`,
        body: `Your "${item.title}" certificate expires on ${item.expiresAt.toISOString().slice(0, 10)}. Renew it before then.`,
        actionUrl: '/learn/training',
      });
    }
    return due.length;
  }

  /** On the expiry date: the certificate lapses and a new training round, due in 30 days, opens. */
  private async expire(tenantId: string, now: Date) {
    const lapsed = await this.db.run(tenantId, async (tx) => {
      const certificates = await tx.certificate.findMany({
        where: { status: 'active', expiresAt: { lte: now } },
        include: { course: true },
      });
      const opened: { userId: string; title: string; dueAt: Date | null }[] = [];
      let rounds = 0;
      for (const cert of certificates) {
        const claimed = await tx.certificate.updateMany({
          where: { id: cert.id, status: 'active' },
          data: { status: 'expired' },
        });
        if (!claimed.count) continue;

        // a newer round already waiting (assigned by role, say) is the renewal; do not add a second
        const latest = await latestEnrollment(tx, cert.userId, cert.courseId);
        const renewal =
          latest && latest.id !== cert.enrollmentId && latest.status !== 'DROPPED' ? latest : null;
        let dueAt: Date | null = null;
        if (renewal) {
          dueAt = renewal.dueAt;
        } else {
          dueAt = new Date(now.getTime() + RECERT_DUE_DAYS * DAY_MS);
          const previous = await tx.enrollment.findUnique({ where: { id: cert.enrollmentId } });
          await tx.enrollment.create({
            data: {
              organizationId: tenantId,
              userId: cert.userId,
              courseId: cert.courseId,
              courseVersion: cert.course.version,
              cycle: Math.max(latest?.cycle ?? 0, previous?.cycle ?? 0) + 1,
              assignmentSource: previous?.assignmentSource ?? 'ROLE_AUTO',
              isMandatory: true,
              dueAt,
              status: 'NOT_STARTED',
            },
          });
          rounds++;
        }
        // a learner who has already renewed needs no warning
        if (!(renewal && renewal.status === 'COMPLETED')) {
          opened.push({ userId: cert.userId, title: cert.courseTitle, dueAt });
        }
      }
      return { opened, rounds };
    });
    for (const item of lapsed.opened) {
      await this.notifier.notify({
        userId: item.userId,
        tenantId,
        title: 'Recertification required',
        body: item.dueAt
          ? `Your "${item.title}" certificate has expired. Complete the training again by ${item.dueAt.toISOString().slice(0, 10)}.`
          : `Your "${item.title}" certificate has expired.`,
        actionUrl: '/learn/training',
      });
    }
    return { expired: lapsed.opened.length, rounds: lapsed.rounds };
  }

  /** A completion whose certificate was never made (a lost event, a crash) gets one now. */
  private async backfill(tenantId: string) {
    const missing = await this.db.run(tenantId, (tx) =>
      tx.enrollment.findMany({
        where: { status: 'COMPLETED', certificates: { none: {} } },
        select: { id: true },
        take: 200,
      }),
    );
    for (const { id } of missing) await this.jobs.add({ tenantId, enrollmentId: id });
    return missing.length;
  }
}
