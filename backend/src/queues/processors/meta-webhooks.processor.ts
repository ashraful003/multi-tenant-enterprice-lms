import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { QUEUE_META_WEBHOOKS } from '../queue.constants';
import { PrismaService } from '../../database/prisma.service';

@Processor(QUEUE_META_WEBHOOKS)
export class MetaWebhooksProcessor extends WorkerHost {
  private readonly logger = new Logger(MetaWebhooksProcessor.name);

  constructor(private prisma: PrismaService) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    const { eventDbId, eventId, payload } = job.data;
    this.logger.log(`Processing Meta webhook event ${eventId} (DB: ${eventDbId})`);

    try {
      // 1. Process Meta Messenger messaging events
      if (payload?.entry) {
        for (const entry of payload.entry) {
          if (entry.messaging) {
            for (const messagingEvent of entry.messaging) {
              const senderId = messagingEvent.sender?.id;
              const messageText = messagingEvent.message?.text;
              this.logger.log(
                `📩 Meta Messenger message received from PSID: ${senderId} - Content: "${messageText || '[attachment]'}"`,
              );
            }
          }
        }
      }

      // 2. Mark event as PROCESSED in DB
      if (eventDbId) {
        await this.prisma.metaWebhookEvent.update({
          where: { id: eventDbId },
          data: {
            status: 'PROCESSED',
            processedAt: new Date(),
          },
        });
      }

      return { success: true };
    } catch (error) {
      this.logger.error(`Failed to process Meta webhook event ${eventId}:`, error);

      if (eventDbId) {
        await this.prisma.metaWebhookEvent.update({
          where: { id: eventDbId },
          data: {
            status: 'FAILED',
            errorMessage: error instanceof Error ? error.message : 'Unknown error',
            attempts: { increment: 1 },
          },
        });
      }

      throw error;
    }
  }
}
