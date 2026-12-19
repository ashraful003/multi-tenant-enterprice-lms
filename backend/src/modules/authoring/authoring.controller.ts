import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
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
import { TtsService } from '../media/tts/tts.providers';
import {
  CourseDto,
  courseSchema,
  CourseUpdateDto,
  courseUpdateSchema,
  ModuleDto,
  moduleSchema,
  SegmentDto,
  segmentsSchema,
  slideScriptSchema,
  TtsDto,
  ttsSchema,
  UploadCompleteDto,
  uploadCompleteSchema,
  UploadInitDto,
  uploadInitSchema,
} from './authoring.dto';
import { CourseAuthoringService } from './course-authoring.service';
import { MediaUploadService } from './media-upload.service';
import { VoiceoverService } from './voiceover.service';

const audioUpload = () =>
  FileInterceptor('audio', {
    storage: diskStorage({ destination: tmpdir() }),
    limits: { fileSize: 200 * 1024 * 1024, files: 1 },
  });

const seconds = (value?: string) => (value && Number(value) > 0 ? Number(value) : undefined);

@ApiTags('Authoring studio')
@ApiBearerAuth()
@Roles(PlatformRole.TRAINER, PlatformRole.ORG_ADMIN, PlatformRole.PLATFORM_ADMIN)
@Controller('trainer')
export class AuthoringController {
  constructor(
    private readonly courses: CourseAuthoringService,
    private readonly media: MediaUploadService,
    private readonly voiceover: VoiceoverService,
    private readonly tts: TtsService,
  ) {}

  @Get('courses')
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.courses.list(user, tenantFor(user));
  }

  @Post('courses')
  create(@CurrentUser() user: AuthenticatedUser, @Body(new ZodValidationPipe(courseSchema)) dto: CourseDto) {
    return this.courses.create(user, tenantFor(user), dto);
  }

  @Get('courses/:courseId')
  tree(@CurrentUser() user: AuthenticatedUser, @Param('courseId') courseId: string) {
    return this.courses.tree(user, tenantFor(user), courseId);
  }

  @Patch('courses/:courseId')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('courseId') courseId: string,
    @Body(new ZodValidationPipe(courseUpdateSchema)) dto: CourseUpdateDto,
  ) {
    return this.courses.update(user, tenantFor(user), courseId, dto);
  }

  @Post('courses/:courseId/modules')
  addModule(
    @CurrentUser() user: AuthenticatedUser,
    @Param('courseId') courseId: string,
    @Body(new ZodValidationPipe(moduleSchema)) dto: ModuleDto,
  ) {
    return this.courses.addModule(user, tenantFor(user), courseId, dto);
  }

  @Post('courses/:courseId/new-version')
  @HttpCode(200)
  newVersion(@CurrentUser() user: AuthenticatedUser, @Param('courseId') courseId: string) {
    return this.courses.newVersion(user, tenantFor(user), courseId);
  }

  @Post('courses/:courseId/publish')
  @HttpCode(200)
  publishCourse(@CurrentUser() user: AuthenticatedUser, @Param('courseId') courseId: string) {
    return this.courses.publishCourse(user, tenantFor(user), courseId);
  }

  @Delete('modules/:moduleId')
  removeModule(@CurrentUser() user: AuthenticatedUser, @Param('moduleId') moduleId: string) {
    return this.courses.removeModule(user, tenantFor(user), moduleId);
  }

  @Put('modules/:moduleId/segments')
  @ApiOperation({ summary: 'Atomically save video slices or document page-group segments' })
  saveSegments(
    @CurrentUser() user: AuthenticatedUser,
    @Param('moduleId') moduleId: string,
    @Body(new ZodValidationPipe(segmentsSchema)) body: { segments: SegmentDto[] },
  ) {
    return this.courses.saveSegments(user, tenantFor(user), moduleId, body.segments);
  }

  @Post('modules/:moduleId/publish')
  @HttpCode(200)
  @ApiOperation({ summary: 'Publish gate: 422 lists every slide that has no voiceover' })
  publishModule(@CurrentUser() user: AuthenticatedUser, @Param('moduleId') moduleId: string) {
    return this.courses.publishModule(user, tenantFor(user), moduleId);
  }

  @Post('media/upload-init')
  uploadInit(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(uploadInitSchema)) dto: UploadInitDto,
  ) {
    return this.media.init(user, tenantFor(user), dto);
  }

  @Post('media/:assetId/complete')
  @HttpCode(200)
  uploadComplete(
    @CurrentUser() user: AuthenticatedUser,
    @Param('assetId') assetId: string,
    @Body(new ZodValidationPipe(uploadCompleteSchema)) dto: UploadCompleteDto,
  ) {
    return this.media.complete(tenantFor(user), assetId, dto);
  }

  @Get('media')
  assets(@CurrentUser() user: AuthenticatedUser) {
    return this.media.list(tenantFor(user));
  }

  @Get('media/:assetId')
  asset(@CurrentUser() user: AuthenticatedUser, @Param('assetId') assetId: string) {
    return this.media.detail(tenantFor(user), assetId);
  }

  @Delete('media/:assetId')
  removeAsset(@CurrentUser() user: AuthenticatedUser, @Param('assetId') assetId: string) {
    return this.media.remove(tenantFor(user), assetId);
  }

  @Get('tts/voices')
  voices() {
    return this.tts.describe();
  }

  @Patch('slides/:slideId')
  script(
    @CurrentUser() user: AuthenticatedUser,
    @Param('slideId') slideId: string,
    @Body(new ZodValidationPipe(slideScriptSchema)) dto: { narrationScript: string },
  ) {
    return this.voiceover.updateScript(tenantFor(user), slideId, dto.narrationScript);
  }

  @Put('slides/:slideId/voiceover')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(audioUpload())
  async attach(
    @CurrentUser() user: AuthenticatedUser,
    @Param('slideId') slideId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() body: { mode?: string; trimStart?: string; trimEnd?: string },
  ) {
    if (!file) throw new BadRequestException('Attach an audio file');
    try {
      return await this.voiceover.upload(
        tenantFor(user),
        slideId,
        file.path,
        body.mode === 'recorded' ? 'RECORDED' : 'UPLOADED',
        { start: seconds(body.trimStart), end: seconds(body.trimEnd) },
      );
    } finally {
      await rm(file.path, { force: true });
    }
  }

  @Delete('slides/:slideId/voiceover')
  detach(@CurrentUser() user: AuthenticatedUser, @Param('slideId') slideId: string) {
    return this.voiceover.removeAudio(tenantFor(user), slideId);
  }

  @Post('slides/:slideId/voiceover/tts')
  @HttpCode(200)
  synthesize(
    @CurrentUser() user: AuthenticatedUser,
    @Param('slideId') slideId: string,
    @Body(new ZodValidationPipe(ttsSchema)) dto: TtsDto,
  ) {
    return this.voiceover.synthesize(tenantFor(user), slideId, dto);
  }

  @Post('assets/:assetId/tts-missing')
  @HttpCode(200)
  synthesizeMissing(
    @CurrentUser() user: AuthenticatedUser,
    @Param('assetId') assetId: string,
    @Body(new ZodValidationPipe(ttsSchema)) dto: TtsDto,
  ) {
    return this.voiceover.synthesizeMissing(tenantFor(user), assetId, dto);
  }

  @Post('assets/:assetId/sync-timings')
  @HttpCode(200)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(audioUpload())
  async syncTimings(
    @CurrentUser() user: AuthenticatedUser,
    @Param('assetId') assetId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() body: { cues?: string; startPage?: string },
  ) {
    if (!file) throw new BadRequestException('Attach the narration recording');
    try {
      let cues: unknown;
      try {
        cues = JSON.parse(body.cues || '');
      } catch {
        cues = null;
      }
      if (!Array.isArray(cues) || !cues.every((c) => typeof c === 'number')) {
        throw new BadRequestException('cues must be a JSON array of start times in seconds');
      }
      return await this.voiceover.syncTimings(
        tenantFor(user),
        assetId,
        file.path,
        cues,
        Number(body.startPage) || 1,
      );
    } finally {
      await rm(file.path, { force: true });
    }
  }
}
