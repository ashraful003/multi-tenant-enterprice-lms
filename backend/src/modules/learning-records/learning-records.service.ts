import { ConflictException, ForbiddenException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CompletionSource, LearnerLessonRecord, Prisma } from '@prisma/client';
import { randomBytes, randomUUID } from 'crypto';
import { PrismaService } from '../../database/prisma.service';
import { PasswordUtil } from '../../common/utils/password.util';
import {
  LearnerRef,
  ReportPlaybackDto,
  SetCompletionDto,
  StartPlaybackDto,
  SyncRecordsDto,
} from './learning-records.dto';
import { REQUIRED_WATCH_PERCENT, applyReport, requiredSec, restartAllowance } from './playback.rules';

const isDuplicate = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';

/** Two first requests can race to insert the same row; the loser simply tries again. */
async function retryOnDuplicate<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (e) {
    if (!isDuplicate(e)) throw e;
    return work();
  }
}

/**
 * The record of what a learner has watched and completed, for courses the web app owns.
 * The web app only says who is learning and where playback has got; what counts is decided here.
 */
@Injectable()
export class LearningRecordsService {
  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {}

  /** Learners who only ever signed in on the web get an account here that has no usable password. */
  private learnerId({ email: raw, fullName }: LearnerRef): Promise<string> {
    const email = raw.toLowerCase();
    return retryOnDuplicate(async () => {
      const existing = await this.prisma.user.findUnique({
        where: { email },
        select: { id: true, status: true },
      });
      if (existing) {
        if (existing.status !== 'ACTIVE') {
          throw new ForbiddenException({
            code: 'ACCOUNT_INACTIVE',
            message: 'This account is suspended or inactive',
          });
        }
        return existing.id;
      }
      const rounds = this.config.get<number>('jwt.bcryptSaltRounds') || 12;
      const role = await this.prisma.role.findUnique({
        where: { name: 'learner' },
      });
      const user = await this.prisma.user.create({
        data: {
          email,
          fullName,
          passwordHash: await PasswordUtil.hash(randomBytes(32).toString('hex'), rounds),
          accountSetting: { create: {} },
          userRoles: role ? { create: { roleId: role.id } } : undefined,
        },
      });
      return user.id;
    });
  }

  private view(record: LearnerLessonRecord) {
    return {
      courseRef: record.courseRef,
      moduleRef: record.moduleRef,
      lessonRef: record.lessonRef,
      watchedSec: record.watchedSec,
      durationSec: record.durationSec,
      completed: !!record.completedAt,
      completedAt: record.completedAt,
    };
  }

  /** Open the learner's one live player. Whatever was playing before stops counting. */
  async startPlayback(dto: StartPlaybackDto, now = Date.now()) {
    const userId = await this.learnerId(dto.learner);
    const { courseRef, moduleRef, lessonRef, durationSec } = dto;
    const sessionId = randomUUID();

    return retryOnDuplicate(async () => {
      const record = await this.prisma.learnerLessonRecord.upsert({
        where: { userId_courseRef_lessonRef: { userId, courseRef, lessonRef } },
        create: { userId, courseRef, moduleRef, lessonRef, durationSec },
        update: { moduleRef, durationSec },
      });
      const previous = await this.prisma.lessonPlaybackSession.findUnique({
        where: { userId },
      });
      const allowance = restartAllowance(
        previous
          ? {
              seconds: previous.allowanceSec,
              updatedMs: Number(previous.updatedMs),
            }
          : null,
        now,
      );
      const data = {
        sessionId,
        courseRef,
        moduleRef,
        lessonRef,
        durationSec,
        allowanceSec: allowance.seconds,
        updatedMs: BigInt(allowance.updatedMs),
      };
      await this.prisma.lessonPlaybackSession.upsert({
        where: { userId },
        create: { userId, ...data },
        update: { ...data, version: { increment: 1 } },
      });
      return { sessionId, ...this.view(record) };
    });
  }

  async reportPlayback(dto: ReportPlaybackDto, now = Date.now()) {
    const userId = await this.learnerId(dto.learner);
    const session = await this.prisma.lessonPlaybackSession.findUnique({
      where: { userId },
    });
    if (!session || session.sessionId !== dto.sessionId) {
      throw new ConflictException({
        code: 'PLAYBACK_ACTIVE_ELSEWHERE',
        message: 'This lesson is playing in another tab or device.',
      });
    }

    const key = {
      userId,
      courseRef: session.courseRef,
      lessonRef: session.lessonRef,
    };
    const record = await this.prisma.learnerLessonRecord.findUniqueOrThrow({
      where: { userId_courseRef_lessonRef: key },
    });
    const result = applyReport(
      record.watchedSec,
      { seconds: session.allowanceSec, updatedMs: Number(session.updatedMs) },
      dto.position,
      session.durationSec,
      now,
    );
    const completedNow = !record.completedAt && result.watchedSec >= requiredSec(session.durationSec);

    const updated = await this.prisma.$transaction(async (tx) => {
      // Spending the allowance is what permits a credit. Reports arriving together can't both
      // spend it: the version has moved on for all but the first.
      const claimed = await tx.lessonPlaybackSession.updateMany({
        where: {
          userId,
          sessionId: session.sessionId,
          version: session.version,
        },
        data: {
          allowanceSec: result.allowance.seconds,
          updatedMs: BigInt(result.allowance.updatedMs),
          version: { increment: 1 },
        },
      });
      if (claimed.count !== 1) return null;

      if (result.overclaimed) {
        await tx.lessonPlaybackAuditLog.create({
          data: {
            userId,
            sessionId: session.sessionId,
            courseRef: session.courseRef,
            lessonRef: session.lessonRef,
            issue: 'AHEAD_OF_CLOCK',
            claimedSec: dto.position,
            creditedSec: result.watchedSec,
          },
        });
      }
      return tx.learnerLessonRecord.update({
        where: { userId_courseRef_lessonRef: key },
        data: {
          watchedSec: result.watchedSec,
          ...(completedNow
            ? {
                completedAt: new Date(now),
                completedVia: CompletionSource.WATCHED,
              }
            : {}),
        },
      });
    });

    return this.view(updated ?? record);
  }

  /** Completion other than by watching: the learner marking a lesson, or passing its quiz. */
  async setCompletion(dto: SetCompletionDto) {
    const userId = await this.learnerId(dto.learner);
    const { courseRef, moduleRef, lessonRef } = dto;
    const where = {
      userId_courseRef_lessonRef: { userId, courseRef, lessonRef },
    };

    return retryOnDuplicate(async () => {
      const record = await this.prisma.learnerLessonRecord.findUnique({
        where,
      });
      if (!dto.completed) {
        if (record)
          await this.prisma.learnerLessonRecord.update({
            where,
            data: { completedAt: null, completedVia: null },
          });
        return { courseRef, lessonRef, completed: false };
      }
      if (record?.completedAt) return { courseRef, lessonRef, completed: true };

      const watchable = dto.kind === 'video' || dto.kind === 'audio';
      if (
        watchable &&
        !(record && record.durationSec > 0 && record.watchedSec >= requiredSec(record.durationSec))
      ) {
        throw new ConflictException({
          code: 'NOT_WATCHED',
          message: `Watch at least ${REQUIRED_WATCH_PERCENT}% of this lesson to complete it.`,
        });
      }
      const done = {
        completedAt: new Date(),
        completedVia: dto.via === 'quiz' ? CompletionSource.QUIZ : CompletionSource.MARKED,
      };
      await this.prisma.learnerLessonRecord.upsert({
        where,
        create: { userId, courseRef, moduleRef, lessonRef, ...done },
        update: done,
      });
      return { courseRef, lessonRef, completed: true };
    });
  }

  /**
   * Everything recorded for a learner. The first time (or after this database was rebuilt) the
   * completions the web app already held are taken in, so no one loses progress.
   */
  async syncRecords(dto: SyncRecordsDto) {
    const userId = await this.learnerId(dto.learner);
    if (dto.knownUserId !== userId) {
      for (const { courseRef, lessonRef, completedAt } of dto.local) {
        const done = { completedAt, completedVia: CompletionSource.IMPORTED };
        await retryOnDuplicate(async () => {
          const where = {
            userId_courseRef_lessonRef: { userId, courseRef, lessonRef },
          };
          const record = await this.prisma.learnerLessonRecord.findUnique({
            where,
          });
          if (!record)
            await this.prisma.learnerLessonRecord.create({
              data: { userId, courseRef, lessonRef, ...done },
            });
          else if (!record.completedAt) await this.prisma.learnerLessonRecord.update({ where, data: done });
        });
      }
    }
    const records = await this.prisma.learnerLessonRecord.findMany({
      where: { userId },
      orderBy: { completedAt: 'asc' },
    });
    return { userId, records: records.map((r) => this.view(r)) };
  }
}
