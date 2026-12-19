import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Prisma, SegmentProgressStatus } from '@prisma/client';
import type { Tx } from '../../database/tenant-db';
import { OPEN_STATUSES } from '../enrollments/enrollment.rules';
import { rollup } from '../progression/progression';
import { Outcome, segmentAfter } from './quiz.rules';

export async function loadQuiz(tx: Tx, quizId: string) {
  const quiz = await tx.sectionQuiz.findUnique({
    where: { id: quizId },
    include: {
      module: { include: { course: true } },
      segment: true,
      questions: { orderBy: { sortOrder: 'asc' } },
    },
  });
  if (!quiz?.questions.length) throw new NotFoundException('Quiz not found');
  return quiz;
}
export type LoadedQuiz = Awaited<ReturnType<typeof loadQuiz>>;

export async function quizEnrollment(
  tx: Tx,
  userId: string,
  quiz: { module: { courseId: string; courseVersion: number } },
) {
  const enrollment = await tx.enrollment.findFirst({
    where: { userId, courseId: quiz.module.courseId, courseVersion: quiz.module.courseVersion },
    orderBy: { cycle: 'desc' },
  });
  if (!enrollment || !OPEN_STATUSES.includes(enrollment.status)) {
    throw new ForbiddenException({ code: 'NOT_ENROLLED', message: 'You are not enrolled in this course' });
  }
  return enrollment;
}

/** Everything watched is forgotten, so the segment has to be watched again before the next try. */
const WIPED = {
  watchedRanges: [] as Prisma.InputJsonValue,
  scrolledPages: [] as Prisma.InputJsonValue,
  uniqueWatchedSec: 0,
  maxWatchedSec: 0,
  coveragePct: 0,
  lastPositionSec: 0,
  lastSlidePage: 1,
};

/** Moves the segment and the enrolment on after a quiz result. A pass is never taken back. */
export async function applyOutcome(
  tx: Tx,
  userId: string,
  enrollment: { id: string; cycle: number },
  quiz: { segmentId: string | null; isBlockingGate: boolean; remediationMode: string },
  outcome: Outcome,
) {
  let segmentStatus: SegmentProgressStatus | null = null;
  if (quiz.segmentId) {
    const where = {
      uq_user_segment_progress: { userId, segmentId: quiz.segmentId, cycle: enrollment.cycle },
    };
    const current = await tx.segmentProgress.findUnique({ where });
    if (current) {
      segmentStatus =
        current.status === 'COMPLETED' ? 'COMPLETED' : segmentAfter(outcome, quiz.isBlockingGate);
      const rewatch =
        segmentStatus === 'FAILED_REMEDIATION' && quiz.remediationMode === 'REWATCH_SEGMENT_ON_FAIL';
      await tx.segmentProgress.update({
        where,
        data: {
          status: segmentStatus,
          firstCompletedAt:
            segmentStatus === 'COMPLETED' ? (current.firstCompletedAt ?? new Date()) : undefined,
          ...(rewatch ? WIPED : {}),
        },
      });
    }
  }
  return { segmentStatus, completion: await rollup(tx, userId, enrollment.id) };
}
