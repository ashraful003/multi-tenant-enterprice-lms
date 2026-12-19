import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { rm } from 'fs/promises';
import { diskStorage } from 'multer';
import { tmpdir } from 'os';
import { PlatformRole } from '../../common/constants/roles.enum';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { tenantFor } from '../../common/tenant/tenant-of';
import { GradingService } from './grading.service';
import { MAX_ATTACHMENT_BYTES, QuizAttemptService } from './quiz-attempt.service';
import { QuizAuthoringService } from './quiz-authoring.service';
import { AnswersDto, GradeDto, QuizDto, answersSchema, gradeSchema, quizSchema } from './quiz.dto';

const id = ParseUUIDPipe;
const quizBody = () => Body(new ZodValidationPipe(quizSchema));
const answersBody = () => Body(new ZodValidationPipe(answersSchema));

@ApiTags('Section quizzes')
@ApiBearerAuth()
@Controller('learner/quizzes/:quizId')
export class LearnerQuizController {
  constructor(private readonly attempts: QuizAttemptService) {}

  @Get()
  @ApiOperation({ summary: 'Where the learner stands with a quiz' })
  overview(@CurrentUser() user: AuthenticatedUser, @Param('quizId', id) quizId: string) {
    return this.attempts.overview(tenantFor(user), user.id, quizId);
  }

  @Post('attempts')
  @HttpCode(200)
  @ApiOperation({ summary: 'Start a server-timed attempt (or resume the running one)' })
  start(@CurrentUser() user: AuthenticatedUser, @Param('quizId', id) quizId: string) {
    return this.attempts.start(tenantFor(user), user.id, quizId);
  }

  @Put('attempts/:attemptId/draft')
  draft(
    @CurrentUser() user: AuthenticatedUser,
    @Param('quizId', id) quizId: string,
    @Param('attemptId', id) attemptId: string,
    @answersBody() dto: AnswersDto,
  ) {
    return this.attempts.saveDraft(tenantFor(user), user.id, quizId, attemptId, dto);
  }

  @Post('attempts/:attemptId/submit')
  @HttpCode(200)
  @ApiOperation({ summary: 'Hand in: objective questions are marked, written ones are queued' })
  submit(
    @CurrentUser() user: AuthenticatedUser,
    @Param('quizId', id) quizId: string,
    @Param('attemptId', id) attemptId: string,
    @answersBody() dto: AnswersDto,
  ) {
    return this.attempts.submit(tenantFor(user), user.id, quizId, attemptId, dto);
  }

  @Post('attempts/:attemptId/revise')
  @HttpCode(200)
  revise(
    @CurrentUser() user: AuthenticatedUser,
    @Param('quizId', id) quizId: string,
    @Param('attemptId', id) attemptId: string,
    @answersBody() dto: AnswersDto,
  ) {
    return this.attempts.revise(tenantFor(user), user.id, quizId, attemptId, dto);
  }

  @Post('attempts/:attemptId/questions/:questionId/attachment')
  @HttpCode(200)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({ destination: tmpdir() }),
      limits: { fileSize: MAX_ATTACHMENT_BYTES, files: 1 },
    }),
  )
  async attach(
    @CurrentUser() user: AuthenticatedUser,
    @Param('quizId', id) quizId: string,
    @Param('attemptId', id) attemptId: string,
    @Param('questionId', id) questionId: string,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('Choose a file');
    try {
      return await this.attempts.attach(
        tenantFor(user),
        user.id,
        quizId,
        attemptId,
        questionId,
        file.path,
        file.size,
      );
    } finally {
      await rm(file.path, { force: true });
    }
  }
}

@ApiTags('Section quizzes: trainers')
@ApiBearerAuth()
@Roles(PlatformRole.TRAINER, PlatformRole.ORG_ADMIN, PlatformRole.PLATFORM_ADMIN)
@Controller('trainer')
export class TrainerQuizController {
  constructor(
    private readonly quizzes: QuizAuthoringService,
    private readonly grading: GradingService,
  ) {}

  @Get('modules/:moduleId/quizzes')
  list(@CurrentUser() user: AuthenticatedUser, @Param('moduleId', id) moduleId: string) {
    return this.quizzes.list(user, tenantFor(user), moduleId);
  }

  @Put('segments/:segmentId/quiz')
  saveForSegment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('segmentId', id) segmentId: string,
    @quizBody() dto: QuizDto,
  ) {
    return this.quizzes.saveForSegment(user, tenantFor(user), segmentId, dto);
  }

  @Delete('segments/:segmentId/quiz')
  removeForSegment(@CurrentUser() user: AuthenticatedUser, @Param('segmentId', id) segmentId: string) {
    return this.quizzes.removeForSegment(user, tenantFor(user), segmentId);
  }

  @Put('modules/:moduleId/final-quiz')
  saveFinal(
    @CurrentUser() user: AuthenticatedUser,
    @Param('moduleId', id) moduleId: string,
    @quizBody() dto: QuizDto,
  ) {
    return this.quizzes.saveFinal(user, tenantFor(user), moduleId, dto);
  }

  @Delete('modules/:moduleId/final-quiz')
  removeFinal(@CurrentUser() user: AuthenticatedUser, @Param('moduleId', id) moduleId: string) {
    return this.quizzes.removeFinal(user, tenantFor(user), moduleId);
  }

  @Get('grading-queue')
  @ApiOperation({ summary: 'Written answers waiting to be marked, oldest first' })
  queue(@CurrentUser() user: AuthenticatedUser) {
    return this.grading.queue(user, tenantFor(user));
  }

  @Post('grading-queue/:responseId/grade')
  @HttpCode(200)
  grade(
    @CurrentUser() user: AuthenticatedUser,
    @Param('responseId', id) responseId: string,
    @Body(new ZodValidationPipe(gradeSchema)) dto: GradeDto,
  ) {
    return this.grading.grade(user, tenantFor(user), responseId, dto);
  }
}
