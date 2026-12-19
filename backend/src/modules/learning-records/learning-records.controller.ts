import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../../common/decorators/roles.decorator';
import { ServiceKeyGuard } from '../../common/guards/service-key.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  ReportPlaybackDto,
  SetCompletionDto,
  StartPlaybackDto,
  SyncRecordsDto,
  reportPlaybackSchema,
  setCompletionSchema,
  startPlaybackSchema,
  syncRecordsSchema,
} from './learning-records.dto';
import { LearningRecordsService } from './learning-records.service';

// Called by the web app's server, not by browsers: no user token, and every learner shares its
// address, so the per-address rate limit would be wrong here.
@ApiTags('Learning Records (web app)')
@ApiSecurity('service-key')
@Public()
@SkipThrottle()
@UseGuards(ServiceKeyGuard)
@Controller('internal/learning')
export class LearningRecordsController {
  constructor(private readonly records: LearningRecordsService) {}

  @Post('playback/start')
  @HttpCode(200)
  @ApiOperation({ summary: "Open a learner's one live player" })
  start(@Body(new ZodValidationPipe(startPlaybackSchema)) dto: StartPlaybackDto) {
    return this.records.startPlayback(dto);
  }

  @Post('playback/report')
  @HttpCode(200)
  @ApiOperation({ summary: 'Report how far playback has got' })
  report(@Body(new ZodValidationPipe(reportPlaybackSchema)) dto: ReportPlaybackDto) {
    return this.records.reportPlayback(dto);
  }

  @Post('completion')
  @HttpCode(200)
  @ApiOperation({ summary: 'Mark or unmark a lesson as completed' })
  completion(@Body(new ZodValidationPipe(setCompletionSchema)) dto: SetCompletionDto) {
    return this.records.setCompletion(dto);
  }

  @Post('sync')
  @HttpCode(200)
  @ApiOperation({
    summary: "Read a learner's records, importing the web app's on first contact",
  })
  sync(@Body(new ZodValidationPipe(syncRecordsSchema)) dto: SyncRecordsDto) {
    return this.records.syncRecords(dto);
  }
}
