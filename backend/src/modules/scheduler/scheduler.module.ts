import { Module } from '@nestjs/common';
import { CertificatesModule } from '../certificates/certificates.module';
import { QuizModule } from '../quizzes/quiz.module';
import { DailyJobs } from './daily-jobs.service';
import { SchedulerController } from './scheduler.controller';

@Module({
  imports: [CertificatesModule, QuizModule],
  controllers: [SchedulerController],
  providers: [DailyJobs],
})
export class SchedulerModule {}
