import { Logger } from '@nestjs/common';
import { Queue, Worker } from 'bullmq';
import { connectRedis, RedisOptions } from './redis.util';

/**
 * A BullMQ queue and its worker. When no Redis answers at start-up (a developer machine), jobs run
 * one at a time inside the API process instead, so the feature still works.
 */
export class BackgroundQueue<T extends object> {
  private queue?: Queue<T>;
  private worker?: Worker<T>;
  private inline: Promise<void> = Promise.resolve();

  constructor(
    private readonly name: string,
    private readonly connection: RedisOptions,
    private readonly handler: (job: T) => Promise<void>,
    private readonly logger: Logger,
  ) {}

  async start() {
    const probe = await connectRedis(this.connection);
    probe?.disconnect();
    if (!probe) {
      this.logger.warn(`Redis is not reachable: "${this.name}" jobs run inside the API process`);
      return;
    }
    this.queue = new Queue<T>(this.name, { connection: this.connection });
    this.worker = new Worker<T>(this.name, (job) => this.handler(job.data), { connection: this.connection });
    this.worker.on('failed', (job, error) =>
      this.logger.error(`"${this.name}" job ${job?.id} failed: ${error.message}`),
    );
  }

  stop() {
    return Promise.all([this.worker?.close(), this.queue?.close()]).then(() => undefined);
  }

  async add(job: T, options: { jobId?: string } = {}) {
    if (this.queue) {
      await this.queue.add(this.name as never, job as never, {
        removeOnComplete: true,
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
        ...options,
      });
      return;
    }
    this.inline = this.inline
      .then(() => this.handler(job))
      .catch((error: Error) => this.logger.error(`"${this.name}" job failed: ${error.message}`));
  }

  /** Resolves when every job started so far has run (inline mode only; used by tests and shutdown). */
  idle() {
    return this.inline;
  }
}
