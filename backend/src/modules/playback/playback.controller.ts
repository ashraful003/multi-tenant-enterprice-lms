import { Body, Controller, Get, HttpCode, Ip, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { tenantFor } from '../../common/tenant/tenant-of';
import { HeartbeatDto, PlaybackEventDto, heartbeatSchema, playbackEventSchema } from './playback.dto';
import { PlaybackService } from './playback.service';

@ApiTags('Playback')
@ApiBearerAuth()
@Controller('learner')
export class PlaybackController {
  constructor(private readonly playback: PlaybackService) {}

  @Get('courses/:courseId')
  @ApiOperation({ summary: 'A course as the player shows it: segments, locks and progress' })
  course(@CurrentUser() user: AuthenticatedUser, @Param('courseId', ParseUUIDPipe) courseId: string) {
    return this.playback.course(tenantFor(user), user.id, courseId);
  }

  @Post('segments/:segmentId/session')
  @HttpCode(200)
  @ApiOperation({ summary: 'Open the player: a play session, media links and the high-water mark' })
  session(@CurrentUser() user: AuthenticatedUser, @Param('segmentId', ParseUUIDPipe) segmentId: string) {
    return this.playback.startSession(tenantFor(user), user.id, segmentId);
  }

  @Post('segments/:segmentId/heartbeat')
  @HttpCode(200)
  @ApiOperation({ summary: 'Report a watched stretch; the server decides what counts' })
  heartbeat(
    @CurrentUser() user: AuthenticatedUser,
    @Param('segmentId', ParseUUIDPipe) segmentId: string,
    @Body(new ZodValidationPipe(heartbeatSchema)) dto: HeartbeatDto,
    @Ip() ip: string,
  ) {
    return this.playback.heartbeat(tenantFor(user), user.id, segmentId, dto, ip);
  }

  @Post('segments/:segmentId/events')
  @HttpCode(200)
  event(
    @CurrentUser() user: AuthenticatedUser,
    @Param('segmentId', ParseUUIDPipe) segmentId: string,
    @Body(new ZodValidationPipe(playbackEventSchema)) dto: PlaybackEventDto,
    @Ip() ip: string,
  ) {
    return this.playback.logEvent(tenantFor(user), user.id, segmentId, dto, ip);
  }
}
