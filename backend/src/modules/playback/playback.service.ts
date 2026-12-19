import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Prisma, SegmentProgress, SegmentProgressStatus } from '@prisma/client';
import { randomUUID } from 'crypto';
import { TenantDb, Tx } from '../../database/tenant-db';
import { OPEN_STATUSES } from '../enrollments/enrollment.rules';
import { MediaStorage } from '../media/media-storage';
import {
  CourseSegment,
  ENROLLMENT_COMPLETED,
  PASSED,
  courseSegments,
  isPassed,
  lockedSegmentIds,
  rollup,
  segmentStatuses,
} from '../progression/progression';
import {
  PlayRules,
  Range,
  judgeHeartbeat,
  mediaComplete,
  slideProgress,
  slideSpans,
} from './integrity.rules';
import { PlaybackLock } from './playback-lock';
import { HeartbeatDto, PlaybackEventDto } from './playback.dto';

const elsewhere = () =>
  new ConflictException({
    code: 'PLAYBACK_ACTIVE_ELSEWHERE',
    message: 'This lesson is playing in another tab or device.',
  });

const round = (value: number) => Math.round(value * 100) / 100;
const isDuplicate = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';

/** §4.3: a failed checkpoint set to "rewatch on fail" stays closed until the segment is watched again. */
export const mustRewatch = (segment: { quiz: { remediationMode: string } | null }, status: SegmentProgressStatus) =>
  status === 'FAILED_REMEDIATION' && segment.quiz?.remediationMode === 'REWATCH_SEGMENT_ON_FAIL';

/** What watching does to a segment: finishing the media completes it, or opens its quiz. */
export function statusAfterWatching(
  current: SegmentProgressStatus,
  segment: { quiz: { remediationMode: string } | null },
  watched: boolean,
): SegmentProgressStatus {
  const rewatching = mustRewatch(segment, current);
  if (!rewatching && !(['LOCKED', 'AVAILABLE', 'IN_PROGRESS'] as string[]).includes(current)) return current;
  if (watched) return segment.quiz ? 'MEDIA_COMPLETE' : 'COMPLETED';
  return rewatching ? current : 'IN_PROGRESS';
}

@Injectable()
export class PlaybackService {
  constructor(
    private db: TenantDb,
    private storage: MediaStorage,
    private lock: PlaybackLock,
    private events: EventEmitter2,
  ) {}

  /** The learner's current round of the course (of one version, when a segment names it). */
  private async enrollmentFor(tx: Tx, userId: string, courseId: string, version?: number) {
    const enrollment = await tx.enrollment.findFirst({
      where: { userId, courseId, ...(version ? { courseVersion: version } : {}) },
      orderBy: [{ courseVersion: 'desc' }, { cycle: 'desc' }],
    });
    if (!enrollment || !OPEN_STATUSES.includes(enrollment.status)) {
      throw new ForbiddenException({ code: 'NOT_ENROLLED', message: 'You are not enrolled in this course' });
    }
    return enrollment;
  }

  async segmentContext(tx: Tx, userId: string, segmentId: string) {
    const segment = await tx.moduleSegment.findUnique({
      where: { id: segmentId },
      include: { module: true, asset: true, quiz: true, slides: { orderBy: { pageNumber: 'asc' } } },
    });
    if (!segment) throw new NotFoundException('Segment not found');
    const { courseId, courseVersion } = segment.module;
    const enrollment = await this.enrollmentFor(tx, userId, courseId, courseVersion);
    const all = await courseSegments(tx, courseId, courseVersion);
    const ids = all.map((s) => s.id);
    const { statuses } = await segmentStatuses(tx, userId, ids, enrollment.cycle);
    return { segment, enrollment, all, statuses };
  }

  rules(segment: Awaited<ReturnType<PlaybackService['segmentContext']>>['segment']): PlayRules {
    return {
      durationSec: segment.effectiveDurationSec,
      minWatchPct: segment.minWatchPct,
      maxPlaybackRate: segment.maxPlaybackRate,
      requireTabFocus: segment.requireTabFocus,
      allowSeekAfterComplete: segment.allowSeekAfterComplete,
      slides:
        segment.segmentType === 'DOC_SLIDE_GROUP'
          ? slideSpans(segment.slides, segment.effectiveDurationSec)
          : undefined,
    };
  }

  private media(segment: Awaited<ReturnType<PlaybackService['segmentContext']>>['segment']) {
    const link = (key: string | null) => (key ? this.storage.url(key) : null);
    if (segment.segmentType === 'VIDEO_SLICE') {
      const manifest = segment.asset.hlsManifestUrl!;
      return {
        kind: 'video' as const,
        // the link covers only the streaming folder, never the uploaded original
        hlsUrl: this.storage.url(manifest, manifest.slice(0, manifest.lastIndexOf('/') + 1)),
        startSec: segment.startSec,
        endSec: segment.endSec,
      };
    }
    const spans = slideSpans(segment.slides, segment.effectiveDurationSec);
    return {
      kind: 'slides' as const,
      slides: segment.slides.map((slide, i) => ({
        page: slide.pageNumber,
        offsetSec: round(spans[i].offsetSec),
        spanSec: round(spans[i].spanSec),
        audioDurationSec: slide.audioDurationSec,
        imageUrl: link(slide.imageS3Key),
        audioUrl: link(slide.audioS3Key),
        captionsUrl: link(slide.captionVttKey),
        transcript: slide.narrationScript || slide.extractedText || '',
      })),
    };
  }

  /** §7.1: opens the learner's one live player and hands it short-lived media links. */
  async startSession(tenantId: string, userId: string, segmentId: string, retried = false): Promise<unknown> {
    let opened: Awaited<ReturnType<PlaybackService['openSession']>>;
    try {
      opened = await this.openSession(tenantId, userId, segmentId);
    } catch (error) {
      // two players opening at once race to insert the same row; the loser tries again
      if (isDuplicate(error) && !retried) return this.startSession(tenantId, userId, segmentId, true);
      throw error;
    }
    await this.lock.claim(tenantId, userId, opened.sessionId);

    const { segment, progress } = opened;
    return {
      playSessionId: opened.sessionId,
      segment: {
        id: segment.id,
        courseId: segment.module.courseId,
        title: segment.title,
        learningObjective: segment.learningObjective,
        durationSec: segment.effectiveDurationSec,
        minWatchPct: segment.minWatchPct,
        maxPlaybackRate: segment.maxPlaybackRate,
        requireTabFocus: segment.requireTabFocus,
        allowSeekAfterComplete: segment.allowSeekAfterComplete,
        idleCheckIntervalSec: segment.idleCheckIntervalSec,
        quizId: segment.quiz?.id ?? null,
      },
      rewatchRequired: mustRewatch(segment, progress.status),
      progress: {
        status: progress.status.toLowerCase(),
        maxWatchedSec: progress.maxWatchedSec,
        lastPositionSec: progress.lastPositionSec,
        lastSlidePage: progress.lastSlidePage,
        coveragePct: round(progress.coveragePct),
        watchedRanges: progress.watchedRanges,
        scrolledPages: progress.scrolledPages,
        firstCompletedAt: progress.firstCompletedAt,
      },
      media: this.media(segment),
    };
  }

  private openSession(tenantId: string, userId: string, segmentId: string) {
    return this.db.run(tenantId, async (tx) => {
      const { segment, enrollment, all, statuses } = await this.segmentContext(tx, userId, segmentId);
      if (lockedSegmentIds(all, statuses).has(segment.id)) {
        throw new ForbiddenException({
          code: 'SEGMENT_LOCKED',
          message: 'Finish the previous segment first',
        });
      }
      const progress = await tx.segmentProgress.upsert({
        where: { uq_user_segment_progress: { userId, segmentId, cycle: enrollment.cycle } },
        create: { tenantId, userId, segmentId, cycle: enrollment.cycle },
        update: { lastSeq: 0 },
      });

      const where = { tenantId_userId: { tenantId, userId } };
      const previous = await tx.playbackSession.findUnique({ where });
      // a new player starts with nothing banked, and still owes any slack it had borrowed
      const debt = previous
        ? Math.min(0, previous.allowanceSec + (Date.now() - previous.updatedAt.getTime()) / 1000)
        : 0;
      const data = { sessionId: randomUUID(), segmentId, allowanceSec: debt, updatedAt: new Date() };
      await tx.playbackSession.upsert({ where, create: { tenantId, userId, ...data }, update: data });
      return { segment, progress, sessionId: data.sessionId };
    });
  }

  answer(
    rules: PlayRules,
    segmentId: string,
    all: CourseSegment[],
    statuses: Map<string, SegmentProgressStatus>,
    progress: SegmentProgress,
    reason: string | null,
  ) {
    const index = all.findIndex((s) => s.id === segmentId);
    const segment = all[index];
    const next = all[index + 1];
    const rewatchRequired = mustRewatch(segment, progress.status);
    const watched = !rewatchRequired && !['AVAILABLE', 'IN_PROGRESS', 'LOCKED'].includes(progress.status);
    const waiting = !!segment.quiz?.isBlockingGate && watched && !PASSED.includes(progress.status);
    return {
      segmentId,
      status: progress.status.toLowerCase(),
      maxWatchedSec: round(progress.maxWatchedSec),
      uniqueWatchedSec: round(progress.uniqueWatchedSec),
      coveragePct: Math.round(progress.coveragePct * 10) / 10,
      watchedRanges: progress.watchedRanges, // lets the player show what has not counted yet
      quizUnlocked: !!segment.quiz && watched,
      rewatchRequired,
      nextSegmentUnlocked: !!next && (!next.isSequential || isPassed(segment, statuses.get(segmentId))),
      reason: reason ?? (waiting ? 'QUIZ_REQUIRED_BEFORE_NEXT_SEGMENT' : null),
      ...(rules.slides
        ? {
            slides: slideProgress(
              rules,
              progress.watchedRanges as unknown as Range[],
              progress.scrolledPages as number[],
            ),
          }
        : {}),
    };
  }

  async heartbeat(tenantId: string, userId: string, segmentId: string, dto: HeartbeatDto, ip?: string) {
    if (!(await this.lock.renew(tenantId, userId, dto.playSessionId!))) throw elsewhere();
    const result = await this.db.run(tenantId, (tx) => this.judge(tx, tenantId, userId, segmentId, dto, ip));
    if (!result.body) {
      throw new BadRequestException({
        code: 'PLAYBACK_RATE_EXCEEDED',
        message: 'This segment cannot be played that fast',
      });
    }
    if (result.completedEnrollmentId) {
      this.events.emit(ENROLLMENT_COMPLETED, {
        tenantId,
        userId,
        enrollmentId: result.completedEnrollmentId,
      });
    }
    return result.body;
  }

  private async judge(
    tx: Tx,
    tenantId: string,
    userId: string,
    segmentId: string,
    dto: HeartbeatDto,
    ip?: string,
  ): Promise<{ body: object | null; completedEnrollmentId?: string }> {
    // reports from one learner are judged one at a time, so they cannot spend the same time twice
    const [session] = await tx.$queryRaw<
      { session_id: string; segment_id: string; allowance_sec: number; updated_at: Date }[]
    >`SELECT session_id, segment_id, allowance_sec, updated_at FROM playback_sessions
      WHERE tenant_id = ${tenantId}::uuid AND user_id = ${userId}::uuid FOR UPDATE`;
    if (!session || session.session_id !== dto.playSessionId || session.segment_id !== segmentId) {
      throw elsewhere();
    }

    const { segment, enrollment, all, statuses } = await this.segmentContext(tx, userId, segmentId);
    const key = { uq_user_segment_progress: { userId, segmentId, cycle: enrollment.cycle } };
    const progress = await tx.segmentProgress.findUniqueOrThrow({ where: key });
    const rules = this.rules(segment);
    const now = Date.now();
    const verdict = judgeHeartbeat(
      rules,
      {
        watchedRanges: progress.watchedRanges as unknown as Range[],
        maxWatchedSec: progress.maxWatchedSec,
        lastSeq: Number(progress.lastSeq),
        scrolledPages: progress.scrolledPages as number[],
        completed: !!progress.firstCompletedAt,
      },
      { seconds: session.allowance_sec, updatedMs: session.updated_at.getTime() },
      dto as never,
      now,
    );

    const audit = (eventType: string, extra: object = {}) =>
      tx.playbackAuditLog.create({
        data: {
          tenantId,
          userId,
          segmentId,
          playSessionId: dto.playSessionId!,
          eventType,
          payloadJson: { ...dto, ...extra, maxWatchedSec: progress.maxWatchedSec },
          ipAddress: ip || null,
        },
      });
    const reply = (saved: SegmentProgress, reason: string | null) =>
      this.answer(rules, segmentId, all, statuses, saved, reason);

    if (verdict.kind === 'rate') {
      await audit('RATE_VIOLATION');
      return { body: null };
    }
    if (verdict.kind === 'replay') return { body: reply(progress, null) };

    await tx.playbackSession.update({
      where: { tenantId_userId: { tenantId, userId } },
      data: { allowanceSec: verdict.allowance.seconds, updatedAt: new Date(verdict.allowance.updatedMs) },
    });
    if (verdict.kind === 'unfocused') {
      await audit('UNFOCUSED_HEARTBEAT_IGNORED');
      return { body: reply(progress, 'UNFOCUSED_HEARTBEAT_IGNORED') };
    }
    if (verdict.kind === 'rejected') {
      await audit('FORWARD_SKIP_OR_CLOCK_TAMPER', {
        claimedSec: round(verdict.claimedSec),
        allowedSec: round(verdict.allowedSec),
      });
      const saved = await tx.segmentProgress.update({
        where: key,
        data: {
          lastSeq: dto.seq,
          lastServerHeartbeatAt: new Date(now),
          integrityViolationsCount: { increment: 1 },
        },
      });
      return { body: reply(saved, 'FORWARD_SKIP_OR_CLOCK_TAMPER') };
    }

    const status = statusAfterWatching(
      progress.status,
      segment,
      mediaComplete(rules, verdict.watchedRanges, verdict.scrolledPages),
    );
    const saved = await tx.segmentProgress.update({
      where: key,
      data: {
        status,
        lastSeq: dto.seq,
        lastServerHeartbeatAt: new Date(now),
        watchedRanges: verdict.watchedRanges,
        scrolledPages: verdict.scrolledPages,
        uniqueWatchedSec: verdict.uniqueWatchedSec,
        maxWatchedSec: verdict.maxWatchedSec,
        coveragePct: verdict.coveragePct,
        lastPositionSec: verdict.lastPositionSec,
        lastSlidePage: dto.slidePage ?? progress.lastSlidePage,
        // set once, and never moved by later rewatching
        firstCompletedAt: status === 'COMPLETED' ? (progress.firstCompletedAt ?? new Date(now)) : undefined,
      },
    });
    statuses.set(segmentId, status);

    let completedEnrollmentId: string | undefined;
    if (status !== progress.status) {
      const completion = await rollup(tx, userId, enrollment.id);
      if (completion.completedNow) completedEnrollmentId = enrollment.id;
    }
    return { body: reply(saved, null), completedEnrollmentId };
  }

  async logEvent(tenantId: string, userId: string, segmentId: string, dto: PlaybackEventDto, ip?: string) {
    await this.db.run(tenantId, async (tx) => {
      await this.segmentContext(tx, userId, segmentId);
      await tx.playbackAuditLog.create({
        data: {
          tenantId,
          userId,
          segmentId,
          playSessionId: dto.playSessionId!,
          eventType: dto.type!,
          clientTs: dto.clientTs ? new Date(dto.clientTs) : null,
          payloadJson: { positionSec: dto.positionSec, attemptedRate: dto.attemptedRate },
          ipAddress: ip || null,
        },
      });
    });
    return { logged: true };
  }

  /** The course as the player shows it: modules, segments, and what is open. */
  async course(tenantId: string, userId: string, courseId: string) {
    return this.db.run(tenantId, async (tx) => {
      const enrollment = await this.enrollmentFor(tx, userId, courseId);
      const course = await tx.course.findUniqueOrThrow({ where: { id: courseId } });
      const modules = await tx.courseModule.findMany({
        where: { courseId, courseVersion: enrollment.courseVersion },
        orderBy: [{ position: 'asc' }, { moduleNumber: 'asc' }],
        include: {
          _count: { select: { lessons: true } },
          sectionQuizzes: { where: { segmentId: null, questions: { some: {} } } },
        },
      });
      const all = await courseSegments(tx, courseId, enrollment.courseVersion);
      const ids = all.map((s) => s.id);
      const { rows, statuses } = await segmentStatuses(tx, userId, ids, enrollment.cycle);
      const locked = lockedSegmentIds(all, statuses);
      const view = (s: CourseSegment) => {
        const progress = rows.find((r) => r.segmentId === s.id);
        return {
          id: s.id,
          title: s.title,
          learningObjective: s.learningObjective,
          type: s.segmentType.toLowerCase(),
          durationSec: s.effectiveDurationSec,
          locked: locked.has(s.id),
          status: locked.has(s.id) ? 'locked' : (progress?.status.toLowerCase() ?? 'available'),
          coveragePct: Math.round((progress?.coveragePct ?? 0) * 10) / 10,
          quiz: s.quiz ? { id: s.quiz.id, title: s.quiz.title, blocking: s.quiz.isBlockingGate } : null,
          rewatchRequired: !!progress && mustRewatch(s, progress.status),
        };
      };
      const passed = (s: CourseSegment) => isPassed(s, statuses.get(s.id));
      const next = all.find((s) => !locked.has(s.id) && !passed(s)) ?? all[0] ?? null;
      return {
        course: {
          id: course.id,
          title: course.title,
          summary: course.summary,
          passingScore: course.passingScore,
        },
        enrollment: {
          id: enrollment.id,
          status: enrollment.status.toLowerCase(),
          progressPct: enrollment.progressPercent,
          isMandatory: enrollment.isMandatory,
          dueAt: enrollment.dueAt,
          isRecertification: enrollment.cycle > 1,
        },
        modules: modules.map((m) => {
          const own = all.filter((s) => s.moduleId === m.id);
          const final = m.sectionQuizzes[0];
          return {
            id: m.id,
            title: m.title,
            lessonCount: m._count.lessons,
            finalQuiz: final ? { id: final.id, title: final.title, unlocked: own.every(passed) } : null,
            segments: own.map(view),
          };
        }),
        resumeSegmentId: next?.id ?? null,
      };
    });
  }
}
