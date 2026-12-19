import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Job } from 'bullmq';
import { createTransport } from 'nodemailer';
import { PrismaService } from '../../database/prisma.service';
import { QUEUE_EMAILS } from '../queue.constants';

@Processor(QUEUE_EMAILS)
export class EmailsProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailsProcessor.name);

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {
    super();
  }

  async process(job: Job<{ notificationId: string; userId: string }>) {
    const [notification, user] = await Promise.all([
      this.prisma.notification.findUnique({ where: { id: job.data.notificationId } }),
      this.prisma.user.findUnique({ where: { id: job.data.userId }, select: { email: true } }),
    ]);
    if (!notification || !user) return { status: 'gone' };

    const host = process.env.SMTP_HOST;
    if (!host) {
      this.logger.log(`No SMTP server configured; "${notification.title}" stays in-app only`);
      return { status: 'skipped' };
    }
    const transport = createTransport({
      host,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
    await transport.sendMail({
      from: process.env.SMTP_FROM || 'no-reply@proshikhon.com',
      to: user.email,
      subject: notification.title,
      text: notification.body,
    });
    return { status: 'sent' };
  }
}
