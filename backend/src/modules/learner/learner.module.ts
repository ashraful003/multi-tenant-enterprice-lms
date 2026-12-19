import { Module } from '@nestjs/common';
import { CertificatesModule } from '../certificates/certificates.module';
import { EnrollmentsModule } from '../enrollments/enrollments.module';
import { LearnerController } from './learner.controller';
import { LearnerDashboardService } from './learner-dashboard.service';

@Module({
  imports: [EnrollmentsModule, CertificatesModule],
  controllers: [LearnerController],
  providers: [LearnerDashboardService],
})
export class LearnerModule {}
