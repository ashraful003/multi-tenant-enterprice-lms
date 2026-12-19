import { Global, Module } from '@nestjs/common';
import { AssetProcessor } from './asset-processor';
import { MediaJobs } from './media-jobs';
import { MediaStorage } from './media-storage';
import { MediaController } from './media.controller';
import { TtsService } from './tts/tts.providers';

@Global()
@Module({
  controllers: [MediaController],
  providers: [MediaStorage, MediaJobs, AssetProcessor, TtsService],
  exports: [MediaStorage, MediaJobs, TtsService],
})
export class MediaModule {}
