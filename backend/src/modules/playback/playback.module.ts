import { Module } from '@nestjs/common';
import { OfflineController } from './offline.controller';
import { OfflineSyncService } from './offline-sync.service';
import { PlaybackLock } from './playback-lock';
import { PlaybackController } from './playback.controller';
import { PlaybackService } from './playback.service';

@Module({
  controllers: [PlaybackController, OfflineController],
  providers: [PlaybackService, PlaybackLock, OfflineSyncService],
})
export class PlaybackModule {}
