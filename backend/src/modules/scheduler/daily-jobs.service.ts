import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { RecertificationService } from '../certificates/recertification.service';
import { GradingAlertsService } from '../quizzes/grading-alerts.service';

/**
 * The daily cron (§4.4 recertification, §8.5 grading SLA alerts). It wakes every ten minutes and
 * runs once a day after DAILY_JOB_HOUR_UTC (02:00 by default). Every step claims its work in the
 * database, so a second server, or a restart on the same day, does nothing twice.
 */
@Injectable()
export class DailyJobs implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DailyJobs.name);
  private timer?: NodeJS.Timeout;
  private lastDay = '';
  private running = false;

  constructor(
    private readonly recertification: RecertificationService,
    private readonly gradingAlerts: GradingAlertsService,
  ) {}

  onModuleInit() {
    if (process.env.DAILY_JOBS === 'off') {
      this.logger.warn('Daily jobs are switched off (DAILY_JOBS=off)');
      return;
    }
    this.timer = setInterval(() => void this.tick(), 10 * 60_000);
    this.timer.unref();
    setTimeout(() => void this.tick(), 30_000).unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private async tick(now = new Date()) {
    const hour = Number(process.env.DAILY_JOB_HOUR_UTC ?? 2);
    const day = now.toISOString().slice(0, 10);
    if (this.running || day === this.lastDay || now.getUTCHours() < hour) return;
    this.running = true;
    try {
      await this.runAll(now);
      this.lastDay = day;
    } catch (error) {
      this.logger.error('Daily run failed', (error as Error).stack);
    } finally {
      this.running = false;
    }
  }

  async runAll(now = new Date()) {
    const recertification = await this.recertification.runAll(now);
    const gradingAlerts = await this.gradingAlerts.runAll(now);
    this.logger.log(`Daily run: ${JSON.stringify({ recertification, gradingAlerts })}`);
    return { recertification, gradingAlerts };
  }

  /** One organisation, for its administrator to run on demand. */
  async runFor(tenantId: string, now = new Date()) {
    return {
      recertification: await this.recertification.run(tenantId, now),
      gradingAlerts: await this.gradingAlerts.run(tenantId, now),
    };
  }
}
