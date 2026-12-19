import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker } from 'bullmq';
import { connectRedis } from '../../common/utils/redis.util';

export interface AssetJob {
  tenantId: string;
  assetId: string;
}

const QUEUE = 'media-processing';

/**
 * Background media work. Uses BullMQ when Redis answers at start-up; without Redis (a developer
 * machine) jobs run one at a time inside the API process.
 */
@Injectable()
export class MediaJobs implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MediaJobs.name);
  private queue?: Queue<AssetJob>;
  private worker?: Worker<AssetJob>;
  private handler: (job: AssetJob) => Promise<void> = async () => undefined;
  private inline: Promise<void> = Promise.resolve();

  constructor(private config: ConfigService) {}

  private connection() {
    return {
      host: this.config.get<string>('redis.host') || 'localhost',
      port: this.config.get<number>('redis.port') || 6379,
      password: this.config.get<string>('redis.password') || undefined,
    };
  }

  async onModuleInit() {
    const probe = await connectRedis(this.connection());
    probe?.disconnect();
    if (!probe) {
      this.logger.warn('Redis is not reachable: media processing runs inside the API process');
      return;
    }
    this.queue = new Queue<AssetJob>(QUEUE, { connection: this.connection() });
    this.worker = new Worker<AssetJob>(QUEUE, (job) => this.handler(job.data), {
      connection: this.connection(),
    });
  }

  onModuleDestroy() {
    return Promise.all([this.worker?.close(), this.queue?.close()]).then(() => undefined);
  }

  process(handler: (job: AssetJob) => Promise<void>) {
    this.handler = handler;
  }

  async add(job: AssetJob) {
    if (this.queue) {
      await this.queue.add('asset', job, { removeOnComplete: true, attempts: 1 });
      return;
    }
    this.inline = this.inline
      .then(() => this.handler(job))
      .catch((error: Error) => this.logger.error(`Media job for ${job.assetId} failed: ${error.message}`));
  }
}
