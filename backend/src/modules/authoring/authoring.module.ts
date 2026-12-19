import { Module } from '@nestjs/common';
import { AuthoringController } from './authoring.controller';
import { CourseAuthoringService } from './course-authoring.service';
import { MediaUploadService } from './media-upload.service';
import { VoiceoverService } from './voiceover.service';

@Module({
  controllers: [AuthoringController],
  providers: [CourseAuthoringService, MediaUploadService, VoiceoverService],
})
export class AuthoringModule {}
