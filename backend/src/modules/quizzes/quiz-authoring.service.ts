import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma, SectionQuiz, QuizQuestion } from '@prisma/client';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { TenantDb, Tx } from '../../database/tenant-db';
import { editableCourse, editableModule } from '../authoring/authoring-access';
import { QuestionInput, questionProblems, toStored, toTrainer } from './question.rules';
import type { QuizDto } from './quiz.dto';

const forTrainer = ({ questions, ...quiz }: SectionQuiz & { questions: QuizQuestion[] }) => ({
  ...quiz,
  writtenGatePolicy: quiz.writtenGatePolicy.toLowerCase(),
  remediationMode: quiz.remediationMode.toLowerCase(),
  questions: questions.map(toTrainer),
});

const inOrder = { questions: { orderBy: { sortOrder: 'asc' } } } satisfies Prisma.SectionQuizInclude;

/** Trainers attach a quiz to a segment (a checkpoint) or to a module (its final exam). */
@Injectable()
export class QuizAuthoringService {
  constructor(private readonly db: TenantDb) {}

  list(user: AuthenticatedUser, tenantId: string, moduleId: string) {
    return this.db.run(tenantId, async (tx) => {
      const module = await tx.courseModule.findUnique({ where: { id: moduleId } });
      if (!module) throw new NotFoundException('Module not found');
      await editableCourse(tx, user, tenantId, module.courseId);
      const quizzes = await tx.sectionQuiz.findMany({ where: { moduleId }, include: inOrder });
      return quizzes.map(forTrainer);
    });
  }

  saveForSegment(user: AuthenticatedUser, tenantId: string, segmentId: string, dto: QuizDto) {
    return this.db.run(tenantId, async (tx) => {
      const segment = await this.segment(tx, user, tenantId, segmentId);
      const existing = await tx.sectionQuiz.findUnique({ where: { segmentId } });
      return this.save(tx, tenantId, segment.moduleId, segmentId, existing?.id, dto);
    });
  }

  saveFinal(user: AuthenticatedUser, tenantId: string, moduleId: string, dto: QuizDto) {
    return this.db.run(tenantId, async (tx) => {
      await editableModule(tx, user, tenantId, moduleId);
      const existing = await tx.sectionQuiz.findFirst({ where: { moduleId, segmentId: null } });
      return this.save(tx, tenantId, moduleId, null, existing?.id, dto);
    });
  }

  removeForSegment(user: AuthenticatedUser, tenantId: string, segmentId: string) {
    return this.db.run(tenantId, async (tx) => {
      await this.segment(tx, user, tenantId, segmentId);
      await tx.sectionQuiz.deleteMany({ where: { segmentId } });
      return { removed: true };
    });
  }

  removeFinal(user: AuthenticatedUser, tenantId: string, moduleId: string) {
    return this.db.run(tenantId, async (tx) => {
      await editableModule(tx, user, tenantId, moduleId);
      await tx.sectionQuiz.deleteMany({ where: { moduleId, segmentId: null } });
      return { removed: true };
    });
  }

  private async segment(tx: Tx, user: AuthenticatedUser, tenantId: string, segmentId: string) {
    const segment = await tx.moduleSegment.findUnique({ where: { id: segmentId } });
    if (!segment) throw new NotFoundException('Segment not found');
    await editableModule(tx, user, tenantId, segment.moduleId);
    return segment;
  }

  private async save(
    tx: Tx,
    tenantId: string,
    moduleId: string,
    segmentId: string | null,
    id: string | undefined,
    dto: QuizDto,
  ) {
    const questions = dto.questions as QuestionInput[];
    const problems = questions.flatMap((q, i) => questionProblems(q).map((p) => `Question ${i + 1}: ${p}`));
    if (problems.length) {
      throw new BadRequestException({
        code: 'QUIZ_INCOMPLETE',
        message: problems.join('; '),
        details: { problems },
      });
    }
    const settings = {
      title: dto.title!,
      passThresholdPct: dto.passThresholdPct,
      maxAttempts: dto.maxAttempts,
      retryCooldownMin: dto.retryCooldownMin,
      timeLimitSec: dto.timeLimitSec ?? null,
      isBlockingGate: dto.isBlockingGate,
      writtenGatePolicy: dto.writtenGatePolicy!.toUpperCase() as SectionQuiz['writtenGatePolicy'],
      remediationMode: dto.remediationMode!.toUpperCase() as SectionQuiz['remediationMode'],
      questionsToSample: dto.questionsToSample ?? null,
      shuffleQuestions: dto.shuffleQuestions,
      shuffleOptions: dto.shuffleOptions,
    };
    // the draft has no attempts yet, so its questions can simply be replaced
    const rows = questions.map((q, i) => toStored(q, i));
    const quiz = id
      ? await tx.sectionQuiz.update({
          where: { id },
          data: { ...settings, questions: { deleteMany: {}, create: rows.map((r) => ({ ...r, tenantId })) } },
          include: inOrder,
        })
      : await tx.sectionQuiz.create({
          data: {
            ...settings,
            tenantId,
            moduleId,
            segmentId,
            questions: { create: rows.map((r) => ({ ...r, tenantId })) },
          },
          include: inOrder,
        });
    return forTrainer(quiz);
  }
}
