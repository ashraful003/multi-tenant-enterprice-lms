import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { TenantDb } from '../../database/tenant-db';
import { editableCourse } from '../authoring/authoring-access';
import { MediaStorage } from '../media/media-storage';
import { NotifierService } from '../notifications/notifier.service';
import { ENROLLMENT_COMPLETED } from '../progression/progression';
import { applyOutcome, quizEnrollment } from './quiz-progress';
import { GRADING_SLA_HOURS, isPassing, percentage } from './quiz.rules';
import type { Criterion } from './question.rules';
import type { GradeDto } from './quiz.dto';

export const QUIZ_GRADED = 'quiz.graded';
export interface QuizGradedEvent {
  tenantId: string;
  userId: string;
  quizId: string;
  attemptId: string;
  isPassed: boolean;
}

/** The trainer's queue of written answers, oldest first. */
@Injectable()
export class GradingService {
  constructor(
    private readonly db: TenantDb,
    private readonly storage: MediaStorage,
    private readonly notifier: NotifierService,
    private readonly events: EventEmitter2,
  ) {}

  async queue(user: AuthenticatedUser, tenantId: string) {
    return this.db.run(tenantId, async (tx) => {
      const waiting = await tx.quizResponse.findMany({
        where: {
          gradingStatus: 'PENDING',
          question: { questionType: 'WRITTEN_DESCRIPTIVE' },
          attempt: {
            status: 'SUBMITTED_PENDING_GRADING',
            userId: { not: user.id },
            // a trainer sees their own courses and unclaimed ones; an administrator sees all
            ...(user.role === 'trainer'
              ? { quiz: { module: { course: { OR: [{ instructorId: user.id }, { instructorId: null }] } } } }
              : {}),
          },
        },
        include: {
          question: true,
          attempt: {
            include: {
              user: { select: { fullName: true, email: true } },
              responses: { select: { id: true, gradingStatus: true, pointsAwarded: true } },
              quiz: {
                include: { module: { include: { course: true } }, segment: { select: { title: true } } },
              },
            },
          },
        },
        orderBy: { attempt: { submittedAt: 'asc' } },
        take: 200,
      });
      const now = Date.now();
      return waiting.map(({ question, attempt, ...response }) => {
        const ageHours = Math.floor((now - (attempt.submittedAt?.getTime() ?? now)) / 3_600_000);
        return {
          responseId: response.id,
          attemptId: attempt.id,
          learner: attempt.user,
          course: { id: attempt.quiz.module.course.id, title: attempt.quiz.module.course.title },
          moduleTitle: attempt.quiz.module.title,
          segmentTitle: attempt.quiz.segment?.title ?? null,
          quizTitle: attempt.quiz.title,
          passThresholdPct: attempt.quiz.passThresholdPct,
          prompt: question.prompt,
          rubric: question.rubricJson as unknown as Criterion[],
          points: question.points,
          // the rest of the attempt, so the grader sees what their score would add up to
          otherPoints:
            attempt.autoScore +
            attempt.responses
              .filter((r) => r.id !== response.id && r.gradingStatus === 'GRADED')
              .reduce((sum, r) => sum + r.pointsAwarded, 0),
          totalPoints: attempt.totalPossibleScore,
          othersWaiting: attempt.responses.filter(
            (r) => r.id !== response.id && ['PENDING', 'REVISION_REQUESTED'].includes(r.gradingStatus),
          ).length,
          answer: (response.responseJson as { text?: string }).text ?? '',
          attachmentUrl: response.attachmentS3Key ? this.storage.url(response.attachmentS3Key) : null,
          previousFeedback: response.graderFeedback,
          submittedAt: attempt.submittedAt,
          ageHours,
          overdue: ageHours >= GRADING_SLA_HOURS,
        };
      });
    });
  }

  async grade(user: AuthenticatedUser, tenantId: string, responseId: string, dto: GradeDto) {
    const outcome = await this.db.run(tenantId, async (tx) => {
      const found = await tx.quizResponse.findUnique({
        where: { id: responseId },
        select: { attemptId: true },
      });
      if (!found) throw new NotFoundException('Answer not found');
      // one grader at a time per attempt, so the last two criteria cannot both think others remain
      await tx.$queryRaw`SELECT id FROM quiz_attempts WHERE id = ${found.attemptId}::uuid FOR UPDATE`;
      const response = await tx.quizResponse.findUniqueOrThrow({
        where: { id: responseId },
        include: {
          question: true,
          attempt: { include: { quiz: { include: { module: { include: { course: true } } } } } },
        },
      });
      const { attempt, question } = response;
      await editableCourse(tx, user, tenantId, attempt.quiz.module.courseId);
      if (attempt.userId === user.id)
        throw new ForbiddenException({ code: 'SELF_GRADING', message: 'You cannot mark your own answer' });
      if (attempt.status !== 'SUBMITTED_PENDING_GRADING' || response.gradingStatus !== 'PENDING') {
        throw new ConflictException({
          code: 'ALREADY_GRADED',
          message: 'This answer is no longer waiting to be marked',
        });
      }
      const event = {
        userId: attempt.userId,
        quizId: attempt.quizId,
        attemptId: attempt.id,
        quizTitle: attempt.quiz.title,
        courseId: attempt.quiz.module.courseId,
      };
      const marked = { graderId: user.id, graderFeedback: dto.feedback || null, gradedAt: new Date() };

      if (dto.decision === 'revision_requested') {
        if (!dto.feedback?.trim())
          throw new BadRequestException({ code: 'FEEDBACK_REQUIRED', message: 'Say what should be changed' });
        await tx.quizResponse.update({
          where: { id: responseId },
          data: { ...marked, gradingStatus: 'REVISION_REQUESTED' },
        });
        return {
          ...event,
          attemptStatus: attempt.status,
          percentageScore: null,
          isPassed: null,
          segmentStatus: null,
          moduleCompleted: false,
          completedEnrollmentId: null,
        };
      }

      const rubric = question.rubricJson as unknown as Criterion[];
      const scores = rubric.map((c) => ({
        ...c,
        awarded: dto.rubricScores?.find((s) => s.criterion === c.criterion)?.pointsAwarded,
      }));
      const wrong = scores.filter((s) => s.awarded === undefined || s.awarded > s.maxPoints);
      if (wrong.length || dto.rubricScores?.length !== rubric.length) {
        throw new BadRequestException({
          code: 'RUBRIC_INCOMPLETE',
          message: 'Give every criterion a score within its maximum',
          details: { criteria: rubric.map((c) => ({ criterion: c.criterion, maxPoints: c.maxPoints })) },
        });
      }
      await tx.quizResponse.update({
        where: { id: responseId },
        data: {
          ...marked,
          gradingStatus: 'GRADED',
          pointsAwarded: scores.reduce((sum, s) => sum + s.awarded!, 0),
          rubricScoresJson: scores.map((s) => ({
            criterion: s.criterion,
            pointsAwarded: s.awarded,
            maxPoints: s.maxPoints,
          })),
        },
      });

      const all = await tx.quizResponse.findMany({
        where: { attemptId: attempt.id },
        include: { question: true },
      });
      const open = all.filter(
        (r) => r.gradingStatus === 'PENDING' || r.gradingStatus === 'REVISION_REQUESTED',
      );
      if (open.length) {
        return {
          ...event,
          attemptStatus: attempt.status,
          percentageScore: null,
          isPassed: null,
          segmentStatus: null,
          moduleCompleted: false,
          completedEnrollmentId: null,
        };
      }

      const manualScore = all
        .filter((r) => r.gradingStatus === 'GRADED')
        .reduce((sum, r) => sum + r.pointsAwarded, 0);
      const score = attempt.autoScore + manualScore;
      const isPassed = isPassing(score, attempt.totalPossibleScore, attempt.quiz.passThresholdPct);
      await tx.quizAttempt.update({
        where: { id: attempt.id },
        data: {
          status: 'GRADED',
          manualScore,
          percentageScore: percentage(score, attempt.totalPossibleScore),
          isPassed,
          gradedAt: new Date(),
        },
      });
      // marking still counts if the learner has since dropped the course
      const enrollment = await quizEnrollment(tx, attempt.userId, attempt.quiz).catch(() => null);
      const moved = enrollment
        ? await applyOutcome(tx, attempt.userId, enrollment, attempt.quiz, isPassed ? 'passed' : 'failed')
        : null;
      return {
        ...event,
        attemptStatus: 'GRADED' as const,
        percentageScore: percentage(score, attempt.totalPossibleScore),
        isPassed,
        segmentStatus: moved?.segmentStatus?.toLowerCase() ?? null,
        moduleCompleted: moved?.completion.status === 'COMPLETED',
        completedEnrollmentId: moved?.completion.completedNow ? enrollment!.id : null,
      };
    });

    const { userId, quizId, quizTitle, courseId, completedEnrollmentId, ...result } = outcome;
    if (completedEnrollmentId)
      this.events.emit(ENROLLMENT_COMPLETED, { tenantId, userId, enrollmentId: completedEnrollmentId });
    if (result.isPassed !== null) {
      const event: QuizGradedEvent = {
        tenantId,
        userId,
        quizId,
        attemptId: result.attemptId,
        isPassed: result.isPassed,
      };
      this.events.emit(QUIZ_GRADED, event);
    }
    if (result.isPassed !== null || dto.decision === 'revision_requested') {
      await this.notifier.notify({
        userId,
        tenantId,
        category: 'QUIZ',
        title:
          result.isPassed === null
            ? 'Your trainer asked for changes'
            : result.isPassed
              ? 'Quiz passed'
              : 'Quiz not passed',
        body: `${quizTitle}: ${dto.feedback || 'your answer has been marked.'}`,
        actionUrl: `/learn/training/${courseId}/quiz/${quizId}`,
      });
    }
    return {
      responseId,
      ...result,
      attemptStatus: result.attemptStatus.toLowerCase(),
      certificateJobId: null,
    };
  }
}
