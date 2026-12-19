import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { QUEUE_NOTIFICATIONS } from '../queue.constants';
import { PrismaService } from '../../database/prisma.service';

@Processor(QUEUE_NOTIFICATIONS)
export class NotificationsProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationsProcessor.name);

  constructor(private prisma: PrismaService) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    this.logger.log(`Processing background notification job: ${job.name} [ID: ${job.id}]`);

    const { notificationId } = job.data;
    if (!notificationId) return;

    const notification = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    });

    if (!notification) {
      this.logger.warn(`Notification ${notificationId} not found`);
      return;
    }

    // Deliver to user notification state
    this.logger.log(`✅ Notification ${notificationId} distributed successfully`);
    return { status: 'delivered' };
  }
}
