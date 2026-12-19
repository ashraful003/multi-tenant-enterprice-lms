import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../../database/prisma.service';
import { QUEUE_EMAILS } from '../../queues/queue.constants';

export interface LearnerNotice {
  userId: string;
  tenantId: string;
  title: string;
  body: string;
  actionUrl?: string;
  category?: 'COURSE' | 'QUIZ' | 'ASSIGNMENT' | 'SYSTEM';
}

/**
 * Tells one learner something: an in-app notification now, and a background job for e-mail.
 * (Push and SMS have no provider configured; the e-mail job is where they would be added.)
 */
@Injectable()
export class NotifierService {
  private readonly logger = new Logger(NotifierService.name);

  constructor(
    private prisma: PrismaService,
    @InjectQueue(QUEUE_EMAILS) private emails: Queue,
  ) {}

  async notify(notice: LearnerNotice) {
    const notification = await this.prisma.notification.create({
      data: {
        title: notice.title,
        body: notice.body,
        category: notice.category ?? 'COURSE',
        targetRole: 'all',
        targetTenantId: notice.tenantId,
        targetUserId: notice.userId,
        actionUrl: notice.actionUrl,
        actionLabel: notice.actionUrl ? 'Open' : undefined,
      },
    });
    // not awaited: with the queue server down this waits, and the learner's request must not
    void this.emails
      .add('learner-notice', { notificationId: notification.id, userId: notice.userId })
      .catch((error: Error) => this.logger.warn(`E-mail job not queued: ${error.message}`));
    return notification;
  }
}
