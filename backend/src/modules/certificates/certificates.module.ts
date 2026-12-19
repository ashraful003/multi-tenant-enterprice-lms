import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { CertificateIssuer } from './certificate-issuer.service';
import { CertificateJobs } from './certificate-jobs';
import { CertificatesController, PublicCertificatesController } from './certificates.controller';
import { CertificatesService } from './certificates.service';
import { RecertificationService } from './recertification.service';

@Module({
  imports: [NotificationsModule],
  controllers: [CertificatesController, PublicCertificatesController],
  providers: [CertificatesService, CertificateIssuer, CertificateJobs, RecertificationService],
  exports: [CertificatesService, CertificateIssuer, RecertificationService],
})
export class CertificatesModule {}
