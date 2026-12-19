import { Module } from '@nestjs/common';
import { AppQueueModule } from '../../queues/queue.module';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { NotifierService } from './notifier.service';

@Module({
  imports: [AppQueueModule],
  controllers: [NotificationsController],
  providers: [NotificationsService, NotifierService],
  exports: [NotificationsService, NotifierService],
})
export class NotificationsModule {}
