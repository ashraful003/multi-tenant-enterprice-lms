import {
  Controller,
  Post,
  Get,
  Body,
  UsePipes,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ProgressService } from './progress.service';
import { UpdateLessonProgressDto, updateLessonProgressSchema } from './progress.dto';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Learning Progress')
@ApiBearerAuth()
@Controller('progress')
export class ProgressController {
  constructor(private readonly progressService: ProgressService) {}

  @Post('lesson')
  @ApiOperation({ summary: 'Record lesson completion or sync playback progress' })
  @UsePipes(new ZodValidationPipe(updateLessonProgressSchema))
  async recordProgress(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateLessonProgressDto,
  ) {
    const result = await this.progressService.recordLessonProgress(user.id, dto);
    return {
      _message: 'Progress recorded successfully',
      ...result,
    };
  }

  @Get('dashboard')
  @ApiOperation({ summary: 'Get learner dashboard statistics (enrolled, completed, hours, points)' })
  async getDashboard(@CurrentUser() user: AuthenticatedUser) {
    const stats = await this.progressService.getDashboardStats(user.id);
    return {
      _message: 'Dashboard statistics retrieved',
      ...stats,
    };
  }
}
