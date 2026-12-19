import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UsePipes,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AssessmentsService } from './assessments.service';
import {
  CreateAssessmentDto,
  createAssessmentSchema,
  SubmitQuizAttemptDto,
  submitQuizAttemptSchema,
  SubmitAssignmentDto,
  submitAssignmentSchema,
  GradeSubmissionDto,
  gradeSubmissionSchema,
} from './assessments.dto';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PlatformRole } from '../../common/constants/roles.enum';

@ApiTags('Assessments, Quizzes & Assignments')
@ApiBearerAuth()
@Controller('assessments')
export class AssessmentsController {
  constructor(private readonly assessmentsService: AssessmentsService) {}

  @Post()
  @Roles(PlatformRole.TRAINER, PlatformRole.ORG_ADMIN, PlatformRole.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'Create a quiz or assignment with questions and rubric' })
  @UsePipes(new ZodValidationPipe(createAssessmentSchema))
  async createAssessment(@Body() dto: CreateAssessmentDto) {
    const assessment = await this.assessmentsService.createAssessment(dto);
    return { _message: 'Assessment created successfully', ...assessment };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get assessment details and questions (answers hidden for learners)' })
  async getAssessment(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const isStaff =
      user.role === PlatformRole.TRAINER ||
      user.role === PlatformRole.ORG_ADMIN ||
      user.role === PlatformRole.PLATFORM_ADMIN;

    const assessment = await this.assessmentsService.getAssessment(id, isStaff);
    return { _message: 'Assessment retrieved', ...assessment };
  }

  @Post(':id/attempt')
  @ApiOperation({ summary: 'Submit quiz answers for automatic grading' })
  @UsePipes(new ZodValidationPipe(submitQuizAttemptSchema))
  async submitQuiz(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SubmitQuizAttemptDto,
  ) {
    const result = await this.assessmentsService.submitQuizAttempt(id, user.id, dto);
    return { _message: 'Quiz attempt evaluated', ...result };
  }

  @Get(':id/attempts')
  @ApiOperation({ summary: 'Get current user attempts for an assessment' })
  async getAttempts(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const attempts = await this.assessmentsService.getAttempts(id, user.id);
    return { _message: 'Attempts retrieved', items: attempts };
  }

  @Post(':id/submit-assignment')
  @ApiOperation({ summary: 'Submit homework or project assignment solution' })
  @UsePipes(new ZodValidationPipe(submitAssignmentSchema))
  async submitAssignment(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SubmitAssignmentDto,
  ) {
    const submission = await this.assessmentsService.submitAssignment(id, user.id, dto);
    return { _message: 'Assignment submitted successfully', ...submission };
  }

  @Post('submissions/:submissionId/grade')
  @Roles(PlatformRole.TRAINER, PlatformRole.ORG_ADMIN, PlatformRole.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'Grade assignment submission and provide feedback' })
  @UsePipes(new ZodValidationPipe(gradeSubmissionSchema))
  async gradeSubmission(
    @Param('submissionId') submissionId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: GradeSubmissionDto,
  ) {
    const graded = await this.assessmentsService.gradeSubmission(submissionId, user.id, dto);
    return { _message: 'Submission graded successfully', ...graded };
  }
}
