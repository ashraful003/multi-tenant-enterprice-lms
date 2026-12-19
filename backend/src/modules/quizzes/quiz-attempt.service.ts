import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Prisma, QuizAttempt, QuizResponse } from '@prisma/client';
import { randomInt, randomUUID } from 'crypto';
import { open } from 'fs/promises';
import { TenantDb, Tx } from '../../database/tenant-db';
import { MediaStorage } from '../media/media-storage';
import {
  ENROLLMENT_COMPLETED,
  courseSegments,
  isPassed,
  rollup,
  segmentStatuses,
} from '../progression/progression';
import { LoadedQuiz, applyOutcome, loadQuiz, quizEnrollment } from './quiz-progress';
import {
  BLOCKER_MESSAGES,
  Blocker,
  SUBMIT_GRACE_SEC,
  attemptBlocker,
  isPassing,
  judgeSubmission,
  percentage,
} from './quiz.rules';
import { gradeObjective, toLearner, writtenProblem } from './question.rules';
import type { AnswersDto } from './quiz.dto';

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
const isDuplicate = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';
type Enrolment = Awaited<ReturnType<typeof quizEnrollment>>;
type Attempt = QuizAttempt & { responses: QuizResponse[] };

/** Magic bytes of the attachment types a written answer may carry. */
function attachmentType(head: Buffer) {
  if (head.subarray(0, 5).toString('latin1') === '%PDF-') return 'pdf';
  if (head[0] === 0x89 && head.subarray(1, 4).toString('latin1') === 'PNG') return 'png';
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return 'jpg';
  if (head.subarray(0, 4).toString('latin1') === 'RIFF' && head.subarray(8, 12).toString('latin1') === 'WEBP')
    return 'webp';
  return null;
}

const expired = (attempt: QuizAttempt) =>
  !!attempt.expiresAt && Date.now() > attempt.expiresAt.getTime() + SUBMIT_GRACE_SEC * 1000;

/** §5.3: server-timed attempts, marked on the server, against keys the learner never receives. */
@Injectable()
export class QuizAttemptService {
  constructor(
    private readonly db: TenantDb,
    private readonly storage: MediaStorage,
    private readonly events: EventEmitter2,
  ) {}

  /** Where the learner stands with a quiz: may they start, and how did it go last time. */
  overview(tenantId: string, userId: string, quizId: string) {
    return this.run(tenantId, async (tx, done) => {
      const { quiz, enrollment, attempts } = await this.context(tx, userId, quizId, done);
      const active = attempts.find((a) => a.status === 'IN_PROGRESS');
      const last = [...attempts].reverse().find((a) => a.status !== 'IN_PROGRESS');
      const blocker = active ? null : await this.blocker(tx, userId, quiz, enrollment, attempts);
      return {
        quiz: {
          id: quiz.id,
          title: quiz.title,
          courseId: quiz.module.courseId,
          courseTitle: quiz.module.course.title,
          segmentId: quiz.segmentId,
          segmentTitle: quiz.segment?.title ?? null,
          isFinal: !quiz.segmentId,
          passThresholdPct: quiz.passThresholdPct,
          maxAttempts: quiz.maxAttempts,
          retryCooldownMin: quiz.retryCooldownMin,
          timeLimitSec: quiz.timeLimitSec,
          questionCount: Math.min(quiz.questionsToSample ?? quiz.questions.length, quiz.questions.length),
          hasWritten: quiz.questions.some((q) => q.questionType === 'WRITTEN_DESCRIPTIVE'),
        },
        attemptsUsed: attempts.filter((a) => a.status !== 'IN_PROGRESS').length,
        activeAttemptId: active?.id ?? null,
        canStart: !active && !blocker,
        blocker: blocker && {
          reason: blocker.reason,
          message: BLOCKER_MESSAGES[blocker.reason],
          until: blocker.until ?? null,
        },
        lastResult: last ? this.result(quiz, last, attempts) : null,
      };
    });
  }

  /** Starts an attempt, or hands back the one already running. */
  async start(tenantId: string, userId: string, quizId: string, retried = false): Promise<unknown> {
    try {
      return await this.run(tenantId, async (tx, done) => {
        const { quiz, enrollment, attempts } = await this.context(tx, userId, quizId, done);
        const active = attempts.find((a) => a.status === 'IN_PROGRESS');
        if (active) return this.paper(quiz, active);
        const blocker = await this.blocker(tx, userId, quiz, enrollment, attempts);
        if (blocker) {
          throw new ConflictException({
            code: blocker.reason,
            message: BLOCKER_MESSAGES[blocker.reason],
            details: { until: blocker.until },
          });
        }

        let picked = quiz.questions.map((q, i) => ({ q, order: i, draw: randomInt(2 ** 31) }));
        const count = Math.min(quiz.questionsToSample ?? picked.length, picked.length);
        picked = picked.sort((a, b) => a.draw - b.draw).slice(0, count);
        if (!quiz.shuffleQuestions) picked.sort((a, b) => a.order - b.order);

        const attempt = await tx.quizAttempt.create({
          data: {
            tenantId,
            quizId,
            userId,
            cycle: enrollment.cycle,
            attemptNumber: attempts.length + 1,
            sampledQuestionIds: picked.map((p) => p.q.id),
            totalPossibleScore: picked.reduce((sum, p) => sum + p.q.points, 0),
            expiresAt: quiz.timeLimitSec ? new Date(Date.now() + quiz.timeLimitSec * 1000) : null,
          },
          include: { responses: true },
        });
        if (quiz.segmentId && quiz.isBlockingGate) {
          await tx.segmentProgress.update({
            where: {
              uq_user_segment_progress: { userId, segmentId: quiz.segmentId, cycle: enrollment.cycle },
            },
            data: { status: 'QUIZ_IN_PROGRESS' },
          });
        }
        return this.paper(quiz, attempt);
      });
    } catch (error) {
      // two requests started the same attempt number; the second one gets the first one's paper
      if (isDuplicate(error) && !retried) return this.start(tenantId, userId, quizId, true);
      throw error;
    }
  }

  /** §8.4: answers are saved as they are written, so a dropped connection loses nothing. */
  saveDraft(tenantId: string, userId: string, quizId: string, attemptId: string, dto: AnswersDto) {
    return this.db.run(tenantId, async (tx) => {
      const attempt = await this.lockAttempt(tx, userId, quizId, attemptId);
      if (attempt.status !== 'IN_PROGRESS')
        throw new ConflictException({ code: 'ATTEMPT_CLOSED', message: 'This attempt has been handed in' });
      if (expired(attempt))
        throw new ConflictException({ code: 'TIME_UP', message: 'The time for this attempt is over' });
      await this.keep(tx, tenantId, attempt, dto);
      return { saved: true, at: new Date() };
    });
  }

  async submit(tenantId: string, userId: string, quizId: string, attemptId: string, dto: AnswersDto) {
    return this.run(tenantId, async (tx, done) => {
      const quiz = await loadQuiz(tx, quizId);
      const enrollment = await quizEnrollment(tx, userId, quiz);
      let attempt = await this.lockAttempt(tx, userId, quizId, attemptId);
      let late = false;
      let moved: Awaited<ReturnType<typeof applyOutcome>> | undefined;
      if (attempt.status === 'IN_PROGRESS') {
        // past the time limit and its grace, only what was saved in time counts
        late = expired(attempt);
        if (!late) {
          await this.keep(tx, tenantId, attempt, dto);
          attempt = await this.lockAttempt(tx, userId, quizId, attemptId);
          this.assertWritten(quiz, attempt, attempt.sampledQuestionIds);
        }
        moved = await this.finalize(tx, tenantId, quiz, enrollment, attempt, done);
        attempt = await this.lockAttempt(tx, userId, quizId, attemptId);
      }
      const attempts = await this.attempts(tx, userId, quizId, enrollment.cycle);
      const rewatch =
        moved?.segmentStatus === 'FAILED_REMEDIATION' && quiz.remediationMode === 'REWATCH_SEGMENT_ON_FAIL';
      return {
        ...this.result(quiz, attempt, attempts),
        late,
        segmentStatus: moved?.segmentStatus?.toLowerCase() ?? null,
        rewatchRequired: rewatch,
        moduleCompleted: moved?.completion.status === 'COMPLETED',
        blocker: await this.blocker(tx, userId, quiz, enrollment, attempts).then(
          (b) => b && { reason: b.reason, message: BLOCKER_MESSAGES[b.reason], until: b.until ?? null },
        ),
      };
    });
  }

  /** Answers a trainer sent back are rewritten and put in the queue again. */
  revise(tenantId: string, userId: string, quizId: string, attemptId: string, dto: AnswersDto) {
    return this.db.run(tenantId, async (tx) => {
      const quiz = await loadQuiz(tx, quizId);
      await quizEnrollment(tx, userId, quiz);
      const attempt = await this.lockAttempt(tx, userId, quizId, attemptId);
      const sentBack = attempt.responses.filter((r) => r.gradingStatus === 'REVISION_REQUESTED');
      if (attempt.status !== 'SUBMITTED_PENDING_GRADING' || !sentBack.length) {
        throw new ConflictException({
          code: 'NOTHING_TO_REVISE',
          message: 'No answer is waiting for changes',
        });
      }
      const ids = sentBack.map((r) => r.questionId);
      await this.keep(tx, tenantId, attempt, dto, ids);
      const saved = await this.lockAttempt(tx, userId, quizId, attemptId);
      this.assertWritten(quiz, saved, ids);
      await tx.quizResponse.updateMany({
        where: { attemptId, questionId: { in: ids } },
        data: { gradingStatus: 'PENDING', rubricScoresJson: Prisma.DbNull, pointsAwarded: 0, gradedAt: null },
      });
      await tx.quizAttempt.update({ where: { id: attemptId }, data: { submittedAt: new Date() } });
      return { resubmitted: ids.length };
    });
  }

  /** An image or PDF handed in with a written answer. `path` is the uploaded temporary file. */
  async attach(
    tenantId: string,
    userId: string,
    quizId: string,
    attemptId: string,
    questionId: string,
    path: string,
    size: number,
  ) {
    if (size > MAX_ATTACHMENT_BYTES)
      throw new BadRequestException({ code: 'FILE_TOO_LARGE', message: 'Attachments can be up to 10 MB' });
    const file = await open(path);
    const head = Buffer.alloc(16);
    await file.read(head, 0, 16, 0);
    await file.close();
    const extension = attachmentType(head);
    if (!extension)
      throw new BadRequestException({ code: 'FILE_TYPE', message: 'Attach a PDF, PNG, JPEG or WEBP file' });

    return this.db.run(tenantId, async (tx) => {
      const quiz = await loadQuiz(tx, quizId);
      await quizEnrollment(tx, userId, quiz);
      const attempt = await this.lockAttempt(tx, userId, quizId, attemptId);
      const question = quiz.questions.find((q) => q.id === questionId);
      const writable =
        attempt.status === 'IN_PROGRESS'
          ? !expired(attempt)
          : attempt.responses.some(
              (r) => r.questionId === questionId && r.gradingStatus === 'REVISION_REQUESTED',
            );
      if (
        !writable ||
        !attempt.sampledQuestionIds.includes(questionId) ||
        !(question?.optionsJson as { allowAttachment?: boolean })?.allowAttachment
      ) {
        throw new ConflictException({
          code: 'ATTACHMENT_NOT_ALLOWED',
          message: 'No file can be added to this answer',
        });
      }
      const key = `t/${tenantId}/quiz/${attemptId}/${randomUUID()}.${extension}`;
      await this.storage.put(key, path);
      await tx.quizResponse.upsert({
        where: { uq_attempt_question: { attemptId, questionId } },
        create: { tenantId, attemptId, questionId, responseJson: {}, attachmentS3Key: key },
        update: { attachmentS3Key: key },
      });
      return { questionId, attachment: { name: `attachment.${extension}`, url: this.storage.url(key) } };
    });
  }

  /** Runs in one transaction, then announces what the transaction brought about. */
  private async run<T>(tenantId: string, work: (tx: Tx, done: Set<string>) => Promise<T>) {
    const completed = new Set<string>();
    const result = await this.db.run(tenantId, (tx) => work(tx, completed));
    for (const entry of completed) {
      const [userId, enrollmentId] = entry.split(':');
      this.events.emit(ENROLLMENT_COMPLETED, { tenantId, userId, enrollmentId });
    }
    return result;
  }

  private attempts(tx: Tx, userId: string, quizId: string, cycle: number) {
    return tx.quizAttempt.findMany({
      where: { userId, quizId, cycle },
      include: { responses: true },
      orderBy: { attemptNumber: 'asc' },
    });
  }

  /** The quiz, the enrolment and the attempts, after closing any attempt whose time ran out. */
  private async context(tx: Tx, userId: string, quizId: string, done: Set<string>) {
    const quiz = await loadQuiz(tx, quizId);
    const enrollment = await quizEnrollment(tx, userId, quiz);
    let attempts = await this.attempts(tx, userId, quizId, enrollment.cycle);
    const stale = attempts.find((a) => a.status === 'IN_PROGRESS' && expired(a));
    if (stale) {
      const locked = await this.lockAttempt(tx, userId, quizId, stale.id);
      if (locked.status === 'IN_PROGRESS')
        await this.finalize(tx, stale.tenantId, quiz, enrollment, locked, done);
      attempts = await this.attempts(tx, userId, quizId, enrollment.cycle);
    }
    return { quiz, enrollment, attempts };
  }

  private async blocker(
    tx: Tx,
    userId: string,
    quiz: LoadedQuiz,
    enrollment: Enrolment,
    attempts: Attempt[],
  ) {
    const governed = attemptBlocker(quiz, attempts, Date.now());
    if (governed) return governed;
    const blocked = (reason: Blocker) => ({ reason, until: undefined as Date | undefined });
    if (!quiz.segmentId) {
      const all = await courseSegments(tx, quiz.module.courseId, quiz.module.courseVersion);
      const { statuses } = await segmentStatuses(
        tx,
        userId,
        all.map((s) => s.id),
        enrollment.cycle,
      );
      const open = all.filter((s) => s.moduleId === quiz.moduleId && !isPassed(s, statuses.get(s.id)));
      return open.length ? blocked('SEGMENTS_INCOMPLETE') : null;
    }
    const progress = await tx.segmentProgress.findUnique({
      where: { uq_user_segment_progress: { userId, segmentId: quiz.segmentId, cycle: enrollment.cycle } },
    });
    const status = progress?.status ?? 'AVAILABLE';
    if (['LOCKED', 'AVAILABLE', 'IN_PROGRESS'].includes(status)) return blocked('MEDIA_NOT_COMPLETE');
    if (status === 'FAILED_REMEDIATION' && quiz.remediationMode === 'REWATCH_SEGMENT_ON_FAIL')
      return blocked('REWATCH_REQUIRED');
    return null;
  }

  private async lockAttempt(tx: Tx, userId: string, quizId: string, attemptId: string): Promise<Attempt> {
    await tx.$queryRaw`SELECT id FROM quiz_attempts WHERE id = ${attemptId}::uuid FOR UPDATE`;
    const attempt = await tx.quizAttempt.findFirst({
      where: { id: attemptId, quizId, userId },
      include: { responses: true },
    });
    if (!attempt) throw new NotFoundException('Attempt not found');
    return attempt;
  }

  private async keep(
    tx: Tx,
    tenantId: string,
    attempt: Attempt,
    dto: AnswersDto,
    only = attempt.sampledQuestionIds,
  ) {
    for (const answer of dto.responses) {
      const questionId = answer.questionId!;
      if (!only.includes(questionId)) continue;
      const responseJson = answer.response as Prisma.InputJsonValue;
      await tx.quizResponse.upsert({
        where: { uq_attempt_question: { attemptId: attempt.id, questionId } },
        create: { tenantId, attemptId: attempt.id, questionId, responseJson },
        update: { responseJson, ...(answer.attachmentKey === null ? { attachmentS3Key: null } : {}) },
      });
    }
  }

  private assertWritten(quiz: LoadedQuiz, attempt: Attempt, ids: string[]) {
    const problems = ids.flatMap((id) => {
      const question = quiz.questions.find((q) => q.id === id);
      if (question?.questionType !== 'WRITTEN_DESCRIPTIVE') return [];
      const response = attempt.responses.find((r) => r.questionId === id);
      const problem = writtenProblem(question, response?.responseJson, !!response?.attachmentS3Key);
      return problem ? [{ questionId: id, problem }] : [];
    });
    if (problems.length) {
      throw new BadRequestException({
        code: 'WRITTEN_INCOMPLETE',
        message: `Your written answer is not ready: ${problems[0].problem}`,
        details: { problems },
      });
    }
  }

  /** Marks everything a machine can mark, decides the outcome and moves progress on. */
  private async finalize(
    tx: Tx,
    tenantId: string,
    quiz: LoadedQuiz,
    enrollment: Enrolment,
    attempt: Attempt,
    done: Set<string>,
  ) {
    let autoScore = 0;
    let objectivePossible = 0;
    let writtenPossible = 0;
    for (const questionId of attempt.sampledQuestionIds) {
      const question = quiz.questions.find((q) => q.id === questionId);
      if (!question) continue;
      const response = attempt.responses.find((r) => r.questionId === questionId);
      const mark = gradeObjective(question, response?.responseJson);
      if (mark) {
        objectivePossible += question.points;
        autoScore += mark.points;
      } else {
        writtenPossible += question.points;
      }
      const data = mark
        ? { isCorrect: mark.isCorrect, pointsAwarded: mark.points, gradingStatus: 'AUTO_GRADED' as const }
        : { isCorrect: null, pointsAwarded: 0, gradingStatus: 'PENDING' as const };
      await tx.quizResponse.upsert({
        where: { uq_attempt_question: { attemptId: attempt.id, questionId } },
        create: { tenantId, attemptId: attempt.id, questionId, responseJson: {}, ...data },
        update: data,
      });
    }

    const outcome = judgeSubmission({
      autoScore,
      objectivePossible,
      writtenPossible,
      thresholdPct: quiz.passThresholdPct,
      policy: quiz.writtenGatePolicy,
    });
    const settled = outcome === 'passed' || outcome === 'failed';
    const total = objectivePossible + writtenPossible;
    await tx.quizAttempt.update({
      where: { id: attempt.id },
      data: {
        status: settled ? 'GRADED' : 'SUBMITTED_PENDING_GRADING',
        autoScore,
        totalPossibleScore: total,
        percentageScore: settled ? percentage(autoScore, total) : null,
        isPassed: settled ? outcome === 'passed' && isPassing(autoScore, total, quiz.passThresholdPct) : null,
        submittedAt: new Date(),
        gradedAt: settled ? new Date() : null,
      },
    });
    // already failed on the marked questions: nothing is left for a trainer to read
    if (settled && writtenPossible) {
      await tx.quizResponse.updateMany({
        where: { attemptId: attempt.id, gradingStatus: 'PENDING' },
        data: { gradingStatus: 'AUTO_GRADED' },
      });
    }
    const moved = await applyOutcome(tx, attempt.userId, enrollment, quiz, outcome);
    if (moved.completion.completedNow) done.add(`${attempt.userId}:${enrollment.id}`);
    return moved;
  }

  /** What the learner may know about a finished attempt. The answer keys are not part of it. */
  private result(quiz: LoadedQuiz, attempt: Attempt, attempts: Attempt[]) {
    const reveal =
      attempt.isPassed || attempts.filter((a) => a.status === 'GRADED').length >= quiz.maxAttempts;
    return {
      attemptId: attempt.id,
      attemptNumber: attempt.attemptNumber,
      attemptStatus: attempt.status.toLowerCase(),
      percentageScore: attempt.percentageScore,
      isPassed: attempt.isPassed,
      submittedAt: attempt.submittedAt,
      results: attempt.sampledQuestionIds.flatMap((id) => {
        const question = quiz.questions.find((q) => q.id === id);
        const response = attempt.responses.find((r) => r.questionId === id);
        if (!question || !response) return [];
        const waiting =
          response.gradingStatus === 'PENDING' || response.gradingStatus === 'REVISION_REQUESTED';
        return [
          {
            ...toLearner(question, attempt.id, quiz.shuffleOptions),
            response: response.responseJson,
            attachment: response.attachmentS3Key
              ? {
                  name: response.attachmentS3Key.split('/').pop(),
                  url: this.storage.url(response.attachmentS3Key),
                }
              : null,
            gradingStatus: response.gradingStatus.toLowerCase(),
            pointsAwarded: waiting ? null : response.pointsAwarded,
            isCorrect: response.isCorrect,
            feedback: response.graderFeedback,
            explanation: reveal ? question.explanation : null,
          },
        ];
      }),
    };
  }

  private paper(quiz: LoadedQuiz, attempt: Attempt) {
    return {
      attemptId: attempt.id,
      attemptNumber: attempt.attemptNumber,
      expiresAt: attempt.expiresAt,
      serverNow: new Date(),
      questions: attempt.sampledQuestionIds.flatMap((id) => {
        const question = quiz.questions.find((q) => q.id === id);
        return question ? [toLearner(question, attempt.id, quiz.shuffleOptions)] : [];
      }),
      drafts: attempt.responses.map((r) => ({
        questionId: r.questionId,
        response: r.responseJson,
        attachment: r.attachmentS3Key
          ? { name: r.attachmentS3Key.split('/').pop(), url: this.storage.url(r.attachmentS3Key) }
          : null,
      })),
    };
  }
}
