import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { TenantDb, Tx } from '../../database/tenant-db';
import { stateOf } from '../certificates/certificate.rules';

const DONE_SEGMENT = ['COMPLETED', 'COMPLETED_PENDING_FINAL_REVIEW'] as const;

const publishedIn = (tenantId: string): Prisma.CourseWhereInput => ({
  status: 'PUBLISHED',
  OR: [{ organizationId: tenantId }, { organizationId: null }],
});

/** §4.1 Learner dashboard: continue learning, role training, discovery, certificates. */
@Injectable()
export class LearnerDashboardService {
  constructor(
    private prisma: PrismaService,
    private db: TenantDb,
  ) {}

  /** Segment count, total narrated/video time and finished segments per course, for one learner. */
  private async courseShape(
    tx: Tx,
    userId: string,
    courses: { courseId: string; version: number; cycle: number }[],
  ) {
    const modules = await tx.courseModule.findMany({
      where: { OR: courses.map((c) => ({ courseId: c.courseId, courseVersion: c.version })) },
      include: { segments: { select: { id: true, effectiveDurationSec: true } } },
    });
    const segmentIds = modules.flatMap((m) => m.segments.map((s) => s.id));
    const progress = await tx.segmentProgress.findMany({
      where: { userId, segmentId: { in: segmentIds }, status: { in: [...DONE_SEGMENT] } },
      select: { segmentId: true, cycle: true },
    });
    return new Map(
      courses.map((c) => {
        const segments = modules.filter((m) => m.courseId === c.courseId).flatMap((m) => m.segments);
        return [
          c.courseId,
          {
            segmentCount: segments.length,
            totalDurationSec: Math.round(segments.reduce((sum, s) => sum + s.effectiveDurationSec, 0)),
            segmentsCompleted: segments.filter((s) =>
              progress.some((p) => p.segmentId === s.id && p.cycle === c.cycle),
            ).length,
          },
        ];
      }),
    );
  }

  private async profile(userId: string, tenantId: string, tx: Tx) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        id: true,
        fullName: true,
        memberships: { where: { organizationId: tenantId }, include: { department: true } },
      },
    });
    const jobRoles = await tx.userJobRole.findMany({
      where: { userId },
      include: { jobRole: { select: { title: true } } },
      orderBy: { isPrimary: 'desc' },
    });
    return {
      id: user.id,
      fullName: user.fullName,
      department: user.memberships[0]?.department?.name ?? null,
      jobRoles: jobRoles.map((r) => r.jobRole.title),
    };
  }

  /** Hero card: the module touched most recently that is still unfinished, with its resume point. */
  private async continueLearning(tx: Tx, userId: string) {
    const latest = await tx.segmentProgress.findFirst({
      where: { userId, status: { notIn: [...DONE_SEGMENT] }, lastServerHeartbeatAt: { not: null } },
      orderBy: { lastServerHeartbeatAt: 'desc' },
      include: { segment: { include: { module: { include: { course: true } } } } },
    });
    if (!latest) return null;
    const { segment } = latest;
    const doc = segment.segmentType === 'DOC_SLIDE_GROUP';
    return {
      courseId: segment.module.courseId,
      moduleId: segment.moduleId,
      segmentId: segment.id,
      title: segment.module.course.title,
      segmentTitle: segment.title,
      segmentType: doc ? 'doc_slide_group' : 'video_slice',
      resumePositionSec: latest.lastPositionSec,
      resumeSlidePage: doc ? latest.lastSlidePage : null,
      coveragePct: Math.round(latest.coveragePct * 10) / 10,
    };
  }

  async certificates(userId: string, tenantId: string) {
    const rows = await this.db.run(tenantId, (tx) =>
      tx.certificate.findMany({ where: { userId }, orderBy: { issueDate: 'desc' } }),
    );
    const now = new Date();
    // a lapsed certificate is "renewed" once a newer one for the same course is in force
    const inForce = new Set(
      rows.filter((c) => !['RECERT_REQUIRED', 'RENEWED', 'REVOKED'].includes(stateOf(c, now))).map((c) => c.courseId),
    );
    const items = rows.map((c) => ({
      certificateNumber: c.certificateCode,
      courseId: c.courseId,
      title: c.courseTitle,
      issuedAt: c.issueDate,
      expiresAt: c.expiresAt,
      verificationUrl: c.verificationUrl,
      state: stateOf(c, now, inForce.has(c.courseId)),
    }));
    return {
      items,
      summary: {
        activeCount: items.filter((i) => i.state === 'ACTIVE' || i.state === 'EXPIRING_SOON').length,
        expiringSoonCount: items.filter((i) => i.state === 'EXPIRING_SOON').length,
        expiredCount: items.filter((i) => i.state === 'RECERT_REQUIRED').length,
      },
    };
  }

  async dashboard(userId: string, tenantId: string) {
    const core = await this.db.run(tenantId, async (tx) => {
      const all = await tx.enrollment.findMany({
        where: { userId, status: { not: 'DROPPED' } },
        include: { course: true },
        orderBy: [{ courseVersion: 'desc' }, { cycle: 'desc' }],
      });
      const current = all.filter((e, i) => all.findIndex((o) => o.courseId === e.courseId) === i);
      const shape = await this.courseShape(
        tx,
        userId,
        current.map((e) => ({ courseId: e.courseId, version: e.courseVersion, cycle: e.cycle })),
      );

      const cards = current.map((e) => ({
        courseId: e.courseId,
        title: e.course.title,
        coverArt: e.course.coverArt,
        assignmentSource: e.assignmentSource.toLowerCase(),
        isMandatory: e.isMandatory,
        dueAt: e.dueAt,
        isOverdue: !!e.dueAt && e.status !== 'COMPLETED' && e.dueAt.getTime() < Date.now(),
        status: e.status.toLowerCase(),
        isRecertification: e.cycle > 1,
        progressPct: Math.round(e.progressPercent * 100) / 100,
        passThresholdPct: e.course.passingScore,
        ...shape.get(e.courseId)!,
      }));

      return {
        user: await this.profile(userId, tenantId, tx),
        continueLearning: await this.continueLearning(tx, userId),
        cards,
      };
    });

    const { cards } = core;
    const [others, certificates] = await Promise.all([
      this.catalog(userId, tenantId),
      this.certificates(userId, tenantId),
    ]);
    return {
      user: core.user,
      continueLearning: core.continueLearning,
      roleAssignedModules: cards.filter((c) => c.assignmentSource !== 'self_elective'),
      electiveModules: cards.filter((c) => c.assignmentSource === 'self_elective'),
      otherAvailableModules: others.slice(0, 12),
      certificates: certificates.items,
      certificatesSummary: certificates.summary,
    };
  }

  /** §4.1 (3): organization-wide courses that are not part of the learner's assigned training. */
  async catalog(userId: string, tenantId: string, search?: string) {
    return this.db.run(tenantId, async (tx) => {
      const mine = await tx.enrollment.findMany({
        where: { userId, status: { not: 'DROPPED' } },
        select: { courseId: true, assignmentSource: true },
      });
      const assigned = mine.filter((e) => e.assignmentSource !== 'SELF_ELECTIVE').map((e) => e.courseId);
      const courses = await tx.course.findMany({
        where: {
          AND: [
            publishedIn(tenantId),
            { catalogVisibility: 'org_wide', id: { notIn: assigned } },
            search ? { title: { contains: search, mode: 'insensitive' } } : {},
          ],
        },
        include: { modules: { include: { segments: { select: { effectiveDurationSec: true } } } } },
        orderBy: { title: 'asc' },
        take: 200,
      });
      return courses.map((course) => {
        const segments = course.modules
          .filter((m) => m.courseVersion === course.version)
          .flatMap((m) => m.segments);
        return {
          courseId: course.id,
          title: course.title,
          summary: course.summary,
          coverArt: course.coverArt,
          catalogVisibility: course.catalogVisibility,
          isEnrolled: mine.some((e) => e.courseId === course.id),
          totalDurationSec: segments.length
            ? Math.round(segments.reduce((sum, s) => sum + s.effectiveDurationSec, 0))
            : Math.round(course.hours * 3600),
          segmentCount: segments.length,
        };
      });
    });
  }
}
