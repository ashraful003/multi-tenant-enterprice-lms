import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BackgroundQueue } from '../../common/utils/background-queue';

export interface CertificateJob {
  tenantId: string;
  enrollmentId: string;
}

/** The BullMQ certificate worker (§3): number, hash, Open Badge, PDF and QR code are made off the request. */
@Injectable()
export class CertificateJobs implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CertificateJobs.name);
  private handler: (job: CertificateJob) => Promise<void> = async () => undefined;
  private readonly queue: BackgroundQueue<CertificateJob>;

  constructor(config: ConfigService) {
    this.queue = new BackgroundQueue<CertificateJob>(
      'certificate-issue',
      {
        host: config.get<string>('redis.host') || 'localhost',
        port: config.get<number>('redis.port') || 6379,
        password: config.get<string>('redis.password') || undefined,
      },
      (job) => this.handler(job),
      this.logger,
    );
  }

  onModuleInit() {
    return this.queue.start();
  }

  onModuleDestroy() {
    return this.queue.stop();
  }

  process(handler: (job: CertificateJob) => Promise<void>) {
    this.handler = handler;
  }

  /** One job per enrolment: asking twice queues it once. */
  add(job: CertificateJob) {
    return this.queue.add(job, { jobId: `cert-${job.enrollmentId}` });
  }
}
