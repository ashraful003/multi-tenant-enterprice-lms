import { EnrollmentStatus, SegmentProgressStatus } from '@prisma/client';
import type { Tx } from '../../database/tenant-db';

/** A segment in one of these states no longer holds anything up. */
export const PASSED: SegmentProgressStatus[] = ['COMPLETED', 'COMPLETED_PENDING_FINAL_REVIEW'];
const UNWATCHED: SegmentProgressStatus[] = ['LOCKED', 'AVAILABLE', 'IN_PROGRESS'];

/** A course version's segments in the order a learner meets them. */
export async function courseSegments(tx: Tx, courseId: string, version: number) {
  const modules = await tx.courseModule.findMany({
    where: { courseId, courseVersion: version },
    orderBy: [{ position: 'asc' }, { moduleNumber: 'asc' }],
    include: {
      segments: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }], include: { quiz: true } },
    },
  });
  return modules.flatMap((m) => m.segments);
}

export type CourseSegment = Awaited<ReturnType<typeof courseSegments>>[number];

type Gate = { quiz: { isBlockingGate: boolean } | null };

export function isPassed(segment: Gate, status: SegmentProgressStatus | undefined) {
  if (!status) return false;
  if (PASSED.includes(status)) return true;
  // a checkpoint that does not block only needs the media to have been watched
  return !!segment.quiz && !segment.quiz.isBlockingGate && !UNWATCHED.includes(status);
}

/** §4.3: a sequential segment stays locked until the one before it is passed. */
export function lockedSegmentIds(
  segments: (Gate & { id: string; isSequential: boolean })[],
  statuses: Map<string, SegmentProgressStatus>,
) {
  const locked = segments.filter((segment, i) => {
    if (i === 0 || !segment.isSequential) return false;
    // one already started stays open, so changing the order never takes work away
    const own = statuses.get(segment.id);
    if (own && own !== 'AVAILABLE' && own !== 'LOCKED') return false;
    return !isPassed(segments[i - 1], statuses.get(segments[i - 1].id));
  });
  return new Set(locked.map((s) => s.id));
}

export async function segmentStatuses(tx: Tx, userId: string, segmentIds: string[], cycle: number) {
  const rows = await tx.segmentProgress.findMany({
    where: { userId, segmentId: { in: segmentIds }, cycle },
  });
  return { rows, statuses: new Map(rows.map((r) => [r.segmentId, r.status])) };
}

export interface RollupResult {
  status: EnrollmentStatus;
  progressPct: number;
  /** this call is the one that completed the enrolment */
  completedNow: boolean;
}

/**
 * §4.3 deterministic roll-up. COMPLETED only when every segment and lesson is done, no written
 * answer is waiting to be graded, and every module final exam is passed.
 */
export async function rollup(tx: Tx, userId: string, enrollmentId: string): Promise<RollupResult> {
  const enrollment = await tx.enrollment.findUniqueOrThrow({ where: { id: enrollmentId } });
  const { courseId, courseVersion, cycle } = enrollment;
  const inVersion = { courseId, courseVersion };

  const segments = await courseSegments(tx, courseId, courseVersion);
  const ids = segments.map((s) => s.id);
  const { statuses } = await segmentStatuses(tx, userId, ids, cycle);
  const lessons = await tx.lesson.findMany({ where: { module: inVersion }, select: { id: true } });
  const lessonsDone = await tx.lessonProgress.count({
    where: { userId, courseId, isCompleted: true, lessonId: { in: lessons.map((l) => l.id) } },
  });
  const finals = await tx.sectionQuiz.findMany({
    where: { segmentId: null, module: inVersion, questions: { some: {} } },
    select: { id: true },
  });
  const passedFinals = await tx.quizAttempt.findMany({
    where: { userId, cycle, isPassed: true, quizId: { in: finals.map((q) => q.id) } },
    distinct: ['quizId'],
    select: { quizId: true },
  });
  const pendingWritten = await tx.quizResponse.count({
    where: {
      gradingStatus: { in: ['PENDING', 'REVISION_REQUESTED'] },
      attempt: { userId, cycle, status: 'SUBMITTED_PENDING_GRADING', quiz: { module: inVersion } },
    },
  });
  const waitingFinals = await tx.quizAttempt.findMany({
    where: { userId, cycle, status: 'SUBMITTED_PENDING_GRADING', quizId: { in: finals.map((q) => q.id) } },
    distinct: ['quizId'],
    select: { quizId: true },
  });

  const segmentsDone = segments.filter((s) => isPassed(s, statuses.get(s.id))).length;
  const units = segments.length + lessons.length + finals.length;
  const done = segmentsDone + lessonsDone + passedFinals.length;
  const handedIn =
    segments.filter((s) => statuses.get(s.id) === 'PENDING_MANUAL_GRADING').length + waitingFinals.length;
  const progressPct = units ? Math.round((done / units) * 10000) / 100 : 0;

  const complete =
    units > 0 &&
    done >= units &&
    pendingWritten === 0 &&
    segments.every(
      (s) => statuses.get(s.id) !== 'COMPLETED_PENDING_FINAL_REVIEW' || (!!s.quiz && !s.quiz.isBlockingGate),
    );

  let status: EnrollmentStatus = enrollment.status;
  if (complete || status === 'COMPLETED') status = 'COMPLETED';
  else if (pendingWritten > 0 && done + handedIn >= units) status = 'PENDING_GRADING';
  else if (done > 0 || statuses.size > 0) status = 'IN_PROGRESS';

  const completedNow = status === 'COMPLETED' && enrollment.status !== 'COMPLETED';
  // a finished enrolment keeps its figures even if the course later changes
  const shown = status === 'COMPLETED' ? 100 : progressPct;
  await tx.enrollment.update({
    where: { id: enrollmentId },
    data: {
      progressPercent: shown,
      status,
      completedAt: completedNow ? new Date() : enrollment.completedAt,
      lastAccessedAt: new Date(),
    },
  });
  return { status, progressPct: shown, completedNow };
}

export const ENROLLMENT_COMPLETED = 'enrollment.completed';
export interface EnrollmentCompletedEvent {
  tenantId: string;
  userId: string;
  enrollmentId: string;
}
