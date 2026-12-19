import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UsePipes,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { EnrollmentsService } from './enrollments.service';
import {
  EnrollCourseDto,
  enrollCourseSchema,
  AssignEnrollmentDto,
  assignEnrollmentSchema,
  UpdateEnrollmentStatusDto,
  updateEnrollmentStatusSchema,
} from './enrollments.dto';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { PlatformRole } from '../../common/constants/roles.enum';
import { EnrollmentStatus } from '@prisma/client';

@ApiTags('Enrollments')
@ApiBearerAuth()
@Controller('enrollments')
export class EnrollmentsController {
  constructor(private readonly enrollmentsService: EnrollmentsService) {}

  @Post('enroll')
  @ApiOperation({ summary: 'Enroll current learner into a course' })
  @UsePipes(new ZodValidationPipe(enrollCourseSchema))
  async enroll(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: EnrollCourseDto,
  ) {
    const enrollment = await this.enrollmentsService.enrollSelf(
      user.id,
      dto,
      user.organizationId,
    );
    return { _message: 'Enrolled in course successfully', ...enrollment };
  }

  @Post('assign')
  @Roles(PlatformRole.ORG_ADMIN, PlatformRole.HR_MANAGER, PlatformRole.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'Assign course to employees/learners (HR/Admin only)' })
  @UsePipes(new ZodValidationPipe(assignEnrollmentSchema))
  async assign(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: AssignEnrollmentDto,
  ) {
    const results = await this.enrollmentsService.assignCourseToUsers(
      dto,
      user.organizationId,
      user.isSuperAdmin,
    );
    return { _message: 'Course assigned to selected users', items: results };
  }

  @Get('my')
  @ApiOperation({ summary: 'Get list of enrolled courses for authenticated learner' })
  async getMyEnrollments(
    @CurrentUser() user: AuthenticatedUser,
    @Query('status') status?: EnrollmentStatus,
  ) {
    const enrollments = await this.enrollmentsService.getMyEnrollments(user.id, status);
    return { _message: 'Enrollments retrieved', items: enrollments };
  }

  @Get('courses/:courseId')
  @ApiOperation({ summary: 'Get enrollment progress and completion details for a specific course' })
  async getEnrollmentDetails(
    @CurrentUser() user: AuthenticatedUser,
    @Param('courseId') courseId: string,
  ) {
    const details = await this.enrollmentsService.getEnrollmentDetails(user.id, courseId);
    return { _message: 'Enrollment details retrieved', ...details };
  }

  @Patch(':id/status')
  @Roles(PlatformRole.ORG_ADMIN, PlatformRole.HR_MANAGER, PlatformRole.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'Update enrollment status (e.g. drop, cancel, complete)' })
  @UsePipes(new ZodValidationPipe(updateEnrollmentStatusSchema))
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateEnrollmentStatusDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const updated = await this.enrollmentsService.updateStatus(
      id,
      dto,
      user.organizationId,
      user.isSuperAdmin,
    );
    return { _message: 'Enrollment status updated', ...updated };
  }
}
