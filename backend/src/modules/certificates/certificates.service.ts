import { Injectable } from '@nestjs/common';
import { TenantDb } from '../../database/tenant-db';
import { CertificateIssuer } from './certificate-issuer.service';

@Injectable()
export class CertificatesService {
  constructor(
    private db: TenantDb,
    private issuer: CertificateIssuer,
  ) {}

  /** A retry for a learner whose certificate was not made when the course completed. */
  claimCertificate(userId: string, courseId: string) {
    return this.issuer.issueForUser(userId, courseId);
  }

  getMyCertificates(userId: string) {
    return this.db.forUser(userId, (tx) =>
      tx.certificate.findMany({
        where: { userId, isValid: true },
        include: { course: { select: { id: true, title: true, coverArt: true, durationLabel: true } } },
        orderBy: { issueDate: 'desc' },
      }),
    );
  }

  verifyCertificate(code: string) {
    return this.issuer.publicView(code);
  }
}
