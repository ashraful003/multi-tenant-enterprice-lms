import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { QUEUE_META_WEBHOOKS } from '../../queues/queue.constants';
import { createHmac, createHash } from 'crypto';

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(
    private config: ConfigService,
    private prisma: PrismaService,
    @InjectQueue(QUEUE_META_WEBHOOKS) private metaQueue: Queue,
  ) {}

  verifySubscription(mode: string, token: string, challenge: string): string {
    const expectedToken = this.config.get<string>('meta.verifyToken');

    if (mode === 'subscribe' && token === expectedToken) {
      this.logger.log('✅ Meta Webhook subscription verification successful');
      return challenge;
    }

    this.logger.warn('❌ Meta Webhook verification token mismatch');
    throw new ForbiddenException('Invalid verification token');
  }

  verifySignature(signatureHeader: string | undefined, rawBody: Buffer | string): boolean {
    const appSecret = this.config.get<string>('meta.appSecret');
    if (!appSecret) {
      this.logger.warn('META_APP_SECRET not configured, skipping HMAC verification in dev');
      return true;
    }

    if (!signatureHeader || !signatureHeader.startsWith('sha256=')) {
      return false;
    }

    const signature = signatureHeader.substring(7);
    const expectedHmac = createHmac('sha256', appSecret)
      .update(rawBody)
      .digest('hex');

    return signature === expectedHmac;
  }

  async handleIncomingMetaEvent(signatureHeader: string | undefined, payload: any, rawBody: string | Buffer) {
    // 1. Verify HMAC-SHA256 signature
    const isValid = this.verifySignature(signatureHeader, rawBody);
    if (!isValid) {
      this.logger.error('❌ Meta Webhook signature verification failed');
      throw new UnauthorizedException('Invalid X-Hub-Signature-256');
    }

    // 2. Extract entries and handle deduplication
    const objectType = payload.object || 'unknown';
    const entries = payload.entry || [];

    for (const entry of entries) {
      const entryId = entry.id || 'unknown';
      const eventTime = entry.time || Date.now();
      // Deterministic event ID for deduplication
      const eventId = entry.id && entry.time ? `${entry.id}-${entry.time}` : createHash('sha256').update(JSON.stringify(entry)).digest('hex');

      // Check if already processed
      const existing = await this.prisma.metaWebhookEvent.findUnique({
        where: { eventId },
      });

      if (existing) {
        this.logger.log(`Ignoring duplicate webhook event: ${eventId}`);
        continue;
      }

      // Save to database
      const savedEvent = await this.prisma.metaWebhookEvent.create({
        data: {
          eventId,
          objectType,
          entryId: String(entryId),
          payloadJson: entry,
          status: 'PENDING',
        },
      });

      // Enqueue to BullMQ for asynchronous background processing
      await this.metaQueue.add(
        'process-meta-event',
        {
          eventDbId: savedEvent.id,
          eventId,
          payload: { entry: [entry] },
        },
        {
          jobId: eventId,
          attempts: 3,
          backoff: { type: 'exponential', delay: 2000 },
        },
      );
    }

    return { status: 'EVENT_RECEIVED' };
  }
}
