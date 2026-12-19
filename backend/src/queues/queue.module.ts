import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';
import {
  QUEUE_NOTIFICATIONS,
  QUEUE_META_WEBHOOKS,
  QUEUE_CERTIFICATES,
  QUEUE_EMAILS,
} from './queue.constants';
import { NotificationsProcessor } from './processors/notifications.processor';
import { MetaWebhooksProcessor } from './processors/meta-webhooks.processor';
import { EmailsProcessor } from './processors/emails.processor';

@Module({
  imports: [
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.get<string>('redis.host') || 'localhost',
          port: config.get<number>('redis.port') || 6379,
          password: config.get<string>('redis.password') || undefined,
        },
        defaultJobOptions: {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 1000,
          },
          removeOnComplete: true,
          removeOnFail: false,
        },
      }),
    }),
    BullModule.registerQueue(
      { name: QUEUE_NOTIFICATIONS },
      { name: QUEUE_META_WEBHOOKS },
      { name: QUEUE_CERTIFICATES },
      { name: QUEUE_EMAILS },
    ),
  ],
  providers: [NotificationsProcessor, MetaWebhooksProcessor, EmailsProcessor],
  exports: [BullModule],
})
export class AppQueueModule {}
