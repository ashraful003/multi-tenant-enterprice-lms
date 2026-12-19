import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { TenantDb } from '../../database/tenant-db';
import { latestEnrollment } from '../enrollments/enrollment.rules';
import {
  CreateAssessmentDto,
  SubmitQuizAttemptDto,
  SubmitAssignmentDto,
  GradeSubmissionDto,
} from './assessments.dto';

@Injectable()
export class AssessmentsService {
  constructor(
    private prisma: PrismaService,
    private db: TenantDb,
  ) {}

  async createAssessment(dto: CreateAssessmentDto) {
    const assessment = await this.prisma.assessment.create({
      data: {
        courseId: dto.courseId || null,
        moduleId: dto.moduleId || null,
        lessonId: dto.lessonId || null,
        title: dto.title,
        description: dto.description,
        instructions: dto.instructions,
        kind: dto.kind,
        timeLimitMinutes: dto.timeLimitMinutes,
        passingPercent: dto.passingPercent,
        maxAttempts: dto.maxAttempts,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        rubricJson: dto.rubric ? (dto.rubric as any) : undefined,
        questions: dto.questions
          ? {
              create: dto.questions.map((q) => ({
                prompt: q.prompt,
                questionType: q.questionType,
                points: q.points,
                position: q.position,
                explanation: q.explanation,
                topic: q.topic,
                options: {
                  create: q.options.map((opt) => ({
                    text: opt.text,
                    isCorrect: opt.isCorrect,
                    position: opt.position,
                  })),
                },
              })),
            }
          : undefined,
      },
      include: {
        questions: { include: { options: true } },
      },
    });

    return assessment;
  }

  async getAssessment(id: string, isStaff = false) {
    const assessment = await this.prisma.assessment.findUnique({
      where: { id },
      include: {
        questions: {
          orderBy: { position: 'asc' },
          include: {
            options: {
              orderBy: { position: 'asc' },
            },
          },
        },
      },
    });

    if (!assessment) throw new NotFoundException('Assessment not found');

    // Protect answers: if not staff, hide isCorrect and explanation
    if (!isStaff) {
      assessment.questions = assessment.questions.map((q) => ({
        ...q,
        explanation: null as any,
        options: q.options.map((opt) => ({
          ...opt,
          isCorrect: undefined as any,
        })),
      }));
    }

    return assessment;
  }

  async submitQuizAttempt(assessmentId: string, userId: string, dto: SubmitQuizAttemptDto) {
    const assessment = await this.prisma.assessment.findUnique({
      where: { id: assessmentId },
      include: {
        questions: {
          include: { options: true },
        },
      },
    });

    if (!assessment) throw new NotFoundException('Assessment not found');

    // Check attempts limit
    const previousAttempts = await this.prisma.assessmentAttempt.count({
      where: { assessmentId, userId },
    });

    if (previousAttempts >= assessment.maxAttempts) {
      throw new BadRequestException({
        code: 'ATTEMPTS_EXCEEDED',
        message: `Maximum allowed attempts (${assessment.maxAttempts}) reached for this quiz.`,
      });
    }

    // Auto-grade against database correct answers
    let score = 0;
    let totalPoints = 0;

    for (const question of assessment.questions) {
      totalPoints += question.points;
      const userSelected = dto.answers[question.id];
      const correctOption = question.options.find((opt) => opt.isCorrect);

      if (correctOption && userSelected) {
        // Matches by option ID or text
        if (userSelected === correctOption.id || userSelected === correctOption.text) {
          score += question.points;
        }
      }
    }

    const percent = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
    const isPassed = percent >= assessment.passingPercent;

    const attempt = await this.prisma.assessmentAttempt.create({
      data: {
        assessmentId,
        userId,
        score,
        totalPoints,
        percent,
        isPassed,
        timeSpentSeconds: dto.timeSpentSeconds,
        answersJson: dto.answers as any,
        flaggedJson: dto.flagged ? (dto.flagged as any) : undefined,
        submittedAt: new Date(),
      },
    });

    return {
      attemptId: attempt.id,
      score,
      totalPoints,
      percent,
      passingPercent: assessment.passingPercent,
      isPassed,
      attemptNumber: previousAttempts + 1,
      maxAttempts: assessment.maxAttempts,
      submittedAt: attempt.submittedAt,
    };
  }

  async getAttempts(assessmentId: string, userId: string) {
    return this.prisma.assessmentAttempt.findMany({
      where: { assessmentId, userId },
      orderBy: { submittedAt: 'desc' },
    });
  }

  async submitAssignment(assessmentId: string, userId: string, dto: SubmitAssignmentDto) {
    const assessment = await this.prisma.assessment.findUnique({ where: { id: assessmentId } });
    if (!assessment) throw new NotFoundException('Assignment not found');

    const tenantId = await this.db.tenantOf(userId);
    const enrollment = tenantId
      ? await this.db.run(tenantId, (tx) => latestEnrollment(tx, userId, dto.courseId))
      : null;

    const submission = await this.prisma.assignmentSubmission.create({
      data: {
        assessmentId,
        userId,
        courseId: dto.courseId,
        enrollmentId: enrollment?.id || null,
        textBody: dto.textBody,
        fileName: dto.fileName,
        fileSize: dto.fileSize,
        fileUrl: dto.fileUrl,
        comment: dto.comment,
        status: 'SUBMITTED',
      },
    });

    return submission;
  }

  async gradeSubmission(submissionId: string, trainerId: string, dto: GradeSubmissionDto) {
    const submission = await this.prisma.assignmentSubmission.findUnique({
      where: { id: submissionId },
      include: { user: true, assessment: true },
    });

    if (!submission) throw new NotFoundException('Submission not found');

    const updated = await this.prisma.assignmentSubmission.update({
      where: { id: submissionId },
      data: {
        score: dto.score,
        feedback: dto.feedback,
        status: dto.status,
        gradedById: trainerId,
        gradedAt: new Date(),
      },
    });

    return updated;
  }
}
