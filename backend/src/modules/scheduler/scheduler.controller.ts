import { BadRequestException, Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { PlatformRole } from '../../common/constants/roles.enum';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { tenantFor } from '../../common/tenant/tenant-of';
import { DailyJobs } from './daily-jobs.service';

const runSchema = z.object({ now: z.string().datetime().optional() }).strict();

@ApiTags('Scheduler')
@ApiBearerAuth()
@Controller('admin/daily-run')
export class SchedulerController {
  constructor(private readonly jobs: DailyJobs) {}

  @Post()
  @HttpCode(200)
  @Roles(PlatformRole.ORG_ADMIN, PlatformRole.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'Run the daily recertification and grading-alert jobs for your organization now' })
  run(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(runSchema)) dto: z.infer<typeof runSchema>,
  ) {
    if (dto.now && process.env.NODE_ENV === 'production') {
      throw new BadRequestException({
        code: 'CLOCK_FIXED',
        message: 'The run date cannot be set in production',
      });
    }
    return this.jobs.runFor(tenantFor(user), dto.now ? new Date(dto.now) : new Date());
  }
}
