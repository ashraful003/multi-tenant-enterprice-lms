import { BadRequestException, Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { Certificate, Prisma } from '@prisma/client';
import { randomUUID } from 'crypto';
import { rm, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { TenantDb, Tx } from '../../database/tenant-db';
import { latestEnrollment } from '../enrollments/enrollment.rules';
import { MediaStorage } from '../media/media-storage';
import { NotifierService } from '../notifications/notifier.service';
import { ENROLLMENT_COMPLETED } from '../progression/progression';
import { loadLogo } from './certificate-logo';
import { CertificateJobs } from './certificate-jobs';
import { renderCertificate } from './certificate-pdf';
import {
  badgeIsIntact,
  certificateNumber,
  expiryFor,
  hashMatches,
  nextSerial,
  openBadge,
  stateOf,
  verificationHash,
} from './certificate.rules';

const isDuplicate = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';

/** The secret in the hash formula. It must stay the same for as long as certificates should verify. */
export function certificateSecret() {
  const secret = process.env.CERTIFICATE_SECRET || process.env.JWT_REFRESH_SECRET;
  if (!secret) throw new Error('CERTIFICATE_SECRET is not set');
  return secret;
}

/** Where the public check page lives; the QR code on the PDF points here. */
export function verifyUrlFor(number: string) {
  const base = (
    process.env.VERIFY_BASE_URL || `${process.env.WEB_APP_URL || 'http://localhost:3000'}/verify`
  ).replace(/\/$/, '');
  return `${base}/${encodeURIComponent(number)}`;
}

export const pdfKey = (tenantId: string, number: string) => `t/${tenantId}/certificates/${number}.pdf`;

/** §4.4: turns a completed enrolment into a certificate, once. */
@Injectable()
export class CertificateIssuer implements OnModuleInit {
  private readonly logger = new Logger(CertificateIssuer.name);

  constructor(
    private readonly db: TenantDb,
    private readonly storage: MediaStorage,
    private readonly notifier: NotifierService,
    private readonly jobs: CertificateJobs,
  ) {}

  onModuleInit() {
    this.jobs.process(async ({ tenantId, enrollmentId }) => {
      await this.issue(tenantId, enrollmentId);
    });
  }

  /** The moment an enrolment completes (all segments, quizzes, written answers marked, finals passed). */
  @OnEvent(ENROLLMENT_COMPLETED, { async: true })
  async onCompleted(event: { tenantId: string; enrollmentId: string }) {
    try {
      await this.jobs.add({ tenantId: event.tenantId, enrollmentId: event.enrollmentId });
    } catch (error) {
      this.logger.error(`Certificate job not queued for ${event.enrollmentId}`, (error as Error).stack);
    }
  }

  /** Best score per quiz; the final exam alone if the course has one, else the mean of the checkpoints. */
  private async finalScore(
    tx: Tx,
    userId: string,
    enrollment: { cycle: number; courseId: string; courseVersion: number },
  ) {
    const attempts = await tx.quizAttempt.findMany({
      where: {
        userId,
        cycle: enrollment.cycle,
        isPassed: true,
        percentageScore: { not: null },
        quiz: { module: { courseId: enrollment.courseId, courseVersion: enrollment.courseVersion } },
      },
      select: { quizId: true, percentageScore: true, quiz: { select: { segmentId: true } } },
    });
    const best = new Map<string, { score: number; final: boolean }>();
    for (const attempt of attempts) {
      const current = best.get(attempt.quizId);
      if (!current || attempt.percentageScore! > current.score) {
        best.set(attempt.quizId, { score: attempt.percentageScore!, final: attempt.quiz.segmentId === null });
      }
    }
    if (!best.size) return null;
    const finals = [...best.values()].filter((b) => b.final);
    const scores = (finals.length ? finals : [...best.values()]).map((b) => b.score);
    return Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100;
  }

  private async mint(tenantId: string, enrollmentId: string, skip: number) {
    return this.db.run(tenantId, async (tx) => {
      const enrollment = await tx.enrollment.findUnique({
        where: { id: enrollmentId },
        include: { course: true, user: true, organization: true },
      });
      if (!enrollment || enrollment.status !== 'COMPLETED') return null;
      const existing = await tx.certificate.findFirst({ where: { enrollmentId } });
      if (existing) return { certificate: existing, fresh: false };

      const issuedAt = new Date();
      const year = issuedAt.getUTCFullYear();
      // one number at a time per organisation and year
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`certificate:${tenantId}:${year}`}))`;
      const prefix = certificateNumber(enrollment.organization.slug, year, 0).slice(0, -6);
      const last = await tx.certificate.findFirst({
        where: { organizationId: tenantId, certificateCode: { startsWith: prefix } },
        orderBy: { certificateCode: 'desc' },
        select: { certificateCode: true },
      });
      const number = certificateNumber(
        enrollment.organization.slug,
        year,
        nextSerial(last?.certificateCode) + skip,
      );

      const completedAt = enrollment.completedAt ?? issuedAt;
      const expiresAt = expiryFor(completedAt, enrollment.course.validityMonths);
      const finalScore = await this.finalScore(tx, enrollment.userId, enrollment);
      const secret = certificateSecret();
      const verifyUrl = verifyUrlFor(number);
      const badge = openBadge(
        {
          certificateNumber: number,
          verifyUrl,
          tenantId,
          organizationName: enrollment.organization.name,
          organizationUrl: process.env.WEB_APP_URL,
          courseId: enrollment.courseId,
          courseTitle: enrollment.course.title,
          courseDescription: enrollment.course.summary,
          recipientName: enrollment.user.fullName,
          issuedAt,
          expiresAt,
          finalScore,
        },
        secret,
      );
      const certificate = await tx.certificate.create({
        data: {
          certificateCode: number,
          userId: enrollment.userId,
          courseId: enrollment.courseId,
          courseVersion: enrollment.courseVersion,
          cycle: enrollment.cycle,
          enrollmentId,
          organizationId: tenantId,
          recipientName: enrollment.user.fullName,
          courseTitle: enrollment.course.title,
          issueDate: issuedAt,
          completionDate: completedAt,
          verificationUrl: verifyUrl,
          finalScore,
          expiresAt,
          status: 'active',
          isValid: true,
          verificationHash: verificationHash(
            {
              certificateNumber: number,
              tenantId,
              userId: enrollment.userId,
              courseId: enrollment.courseId,
              issuedAt,
              finalScore,
            },
            secret,
          ),
          openBadgeJsonld: badge as unknown as Prisma.InputJsonValue,
        },
      });
      return { certificate, fresh: true };
    });
  }

  /** Makes the certificate for a completed enrolment; asking again returns the same one. */
  async issue(tenantId: string, enrollmentId: string): Promise<Certificate | null> {
    let minted: Awaited<ReturnType<CertificateIssuer['mint']>> = null;
    // two organisations with similar names share a number space, so a clash moves on to the next one
    for (let skip = 0; skip < 20; skip++) {
      try {
        minted = await this.mint(tenantId, enrollmentId, skip);
        break;
      } catch (error) {
        if (!isDuplicate(error) || skip === 19) throw error;
      }
    }
    if (!minted) return null;
    if (minted.fresh) {
      await this.archive(tenantId, minted.certificate).catch((error: Error) =>
        this.logger.error(
          `Certificate ${minted!.certificate.certificateCode}: PDF not stored: ${error.message}`,
        ),
      );
      await this.notifier
        .notify({
          userId: minted.certificate.userId,
          tenantId,
          title: 'Your certificate is ready',
          body: minted.certificate.courseTitle,
          actionUrl: '/learn/training',
        })
        .catch((error: Error) => this.logger.warn(`Certificate notice not sent: ${error.message}`));
    }
    return minted.certificate;
  }

  /** The learner asks for a certificate they have earned (a retry if the event was missed). */
  async issueForUser(userId: string, courseId: string) {
    const found = await this.db.forUser(userId, async (tx, tenantId) => {
      const current = await latestEnrollment(tx, userId, courseId);
      return current ? { tenantId, enrollment: current } : null;
    });
    if (!found) throw new NotFoundException('Enrollment not found');
    if (found.enrollment.status !== 'COMPLETED') {
      throw new BadRequestException({
        code: 'INCOMPLETE_COURSE',
        message:
          found.enrollment.status === 'PENDING_GRADING'
            ? 'Your certificate is held until your written answers have been marked.'
            : `The course is ${Math.round(found.enrollment.progressPercent)}% complete. Finish it to claim your certificate.`,
      });
    }
    return (await this.issue(found.tenantId, found.enrollment.id))!;
  }

  // -------------------------------------------------------------------------------------------
  // PDF
  // -------------------------------------------------------------------------------------------

  private async buildPdf(tenantId: string, certificate: Certificate) {
    const context = await this.db.run(tenantId, async (tx) => {
      const [organization, membership, jobRole] = await Promise.all([
        tx.organization.findUniqueOrThrow({ where: { id: tenantId } }),
        tx.organizationMembership.findFirst({
          where: { userId: certificate.userId, organizationId: tenantId },
          include: { department: true },
        }),
        tx.userJobRole.findFirst({
          where: { userId: certificate.userId },
          orderBy: [{ isPrimary: 'desc' }, { assignedAt: 'asc' }],
          include: { jobRole: true },
        }),
      ]);
      return {
        organization,
        department: membership?.department?.name ?? null,
        jobRole: jobRole?.jobRole.title ?? null,
      };
    });
    return renderCertificate({
      certificateNumber: certificate.certificateCode,
      organizationName: context.organization.name,
      primaryColor: context.organization.primaryColor,
      secondaryColor: context.organization.secondaryColor,
      logo: await loadLogo(context.organization.logoUrl),
      recipientName: certificate.recipientName,
      department: context.department,
      jobRole: context.jobRole,
      courseTitle: certificate.courseTitle,
      completedAt: certificate.completionDate,
      expiresAt: certificate.expiresAt,
      finalScore: certificate.finalScore,
      verifyUrl: certificate.verificationUrl,
      hashPreview: certificate.verificationHash.slice(0, 16),
    });
  }

  /** Renders the PDF once and keeps it in object storage under /t/{tenant}/certificates/. */
  private async archive(tenantId: string, certificate: Certificate) {
    const pdf = await this.buildPdf(tenantId, certificate);
    const key = pdfKey(tenantId, certificate.certificateCode);
    const temp = join(tmpdir(), `${randomUUID()}.pdf`);
    try {
      await writeFile(temp, pdf);
      await this.storage.put(key, temp);
    } finally {
      await rm(temp, { force: true });
    }
    await this.db.run(tenantId, (tx) =>
      tx.certificate.update({ where: { id: certificate.id }, data: { pdfFileUrl: key } }),
    );
    return pdf;
  }

  /** The learner's own certificate as a PDF: the stored copy, or a fresh one if it was never stored. */
  async pdf(tenantId: string, userId: string, number: string) {
    const certificate = await this.db.run(tenantId, (tx) =>
      tx.certificate.findFirst({ where: { certificateCode: number.toUpperCase(), userId } }),
    );
    if (!certificate) throw new NotFoundException('Certificate not found');
    const stored = certificate.pdfFileUrl ? await this.storage.readBuffer(certificate.pdfFileUrl) : null;
    const buffer = stored ?? (await this.archive(tenantId, certificate));
    return { buffer, filename: `${certificate.certificateCode}.pdf` };
  }

  // -------------------------------------------------------------------------------------------
  // Public check
  // -------------------------------------------------------------------------------------------

  /** §7.1 public verify: only what the person on the certificate would show anyone. */
  async publicView(raw: string) {
    const number = raw.toUpperCase();
    if (!/^[A-Z0-9-]{6,64}$/.test(number)) throw this.notFound();
    const cert = await this.db.verifying(number, (tx) =>
      tx.certificate.findUnique({
        where: { certificateCode: number },
        include: { organization: { select: { name: true, logoUrl: true } } },
      }),
    );
    if (!cert) throw this.notFound();

    const secret = certificateSecret();
    const hashValid = hashMatches(
      cert.verificationHash,
      {
        certificateNumber: cert.certificateCode,
        tenantId: cert.organizationId,
        userId: cert.userId,
        courseId: cert.courseId,
        issuedAt: cert.issueDate,
        finalScore: cert.finalScore,
      },
      secret,
    );
    const badgeValid = badgeIsIntact(cert.openBadgeJsonld, secret);
    const state = stateOf(cert, new Date());
    return {
      certificateNumber: cert.certificateCode,
      recipientName: cert.recipientName,
      organizationName: cert.organization.name,
      courseTitle: cert.courseTitle,
      issuedAt: cert.issueDate,
      completedAt: cert.completionDate,
      expiresAt: cert.expiresAt,
      status: state === 'RECERT_REQUIRED' || state === 'RENEWED' ? 'expired' : cert.status,
      hashValid,
      badgeValid,
      // genuine and still in force
      valid: hashValid && (state === 'ACTIVE' || state === 'EXPIRING_SOON'),
      openBadge: cert.openBadgeJsonld,
    };
  }

  private notFound() {
    return new NotFoundException({
      code: 'CERTIFICATE_NOT_FOUND',
      message: 'No certificate exists with that number',
    });
  }
}
