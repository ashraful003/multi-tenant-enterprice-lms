import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD, APP_INTERCEPTOR, APP_FILTER } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';

import configuration from './config/configuration';
import { DatabaseModule } from './database/database.module';
import { AppQueueModule } from './queues/queue.module';

// Common Providers
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { TransformResponseInterceptor } from './common/interceptors/transform-response.interceptor';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { CorrelationIdMiddleware } from './common/middleware/correlation-id.middleware';

// Feature Modules
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { OrganizationsModule } from './modules/organizations/organizations.module';
import { CoursesModule } from './modules/courses/courses.module';
import { ModulesLessonsModule } from './modules/modules-lessons/modules-lessons.module';
import { EnrollmentsModule } from './modules/enrollments/enrollments.module';
import { ProgressModule } from './modules/progress/progress.module';
import { LearningRecordsModule } from './modules/learning-records/learning-records.module';
import { AssessmentsModule } from './modules/assessments/assessments.module';
import { CertificatesModule } from './modules/certificates/certificates.module';
import { TrainersModule } from './modules/trainers/trainers.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { FilesModule } from './modules/files/files.module';
import { RealtimeModule } from './modules/realtime/realtime.module';
import { MetaModule } from './modules/meta/meta.module';
import { WebhooksModule } from './modules/webhooks/webhooks.module';
import { AdminModule } from './modules/admin/admin.module';
import { HealthModule } from './modules/health/health.module';
import { RoleAssignmentModule } from './modules/role-assignment/role-assignment.module';
import { LearnerModule } from './modules/learner/learner.module';
import { WebBridgeModule } from './modules/web-bridge/web-bridge.module';
import { MediaModule } from './modules/media/media.module';
import { AuthoringModule } from './modules/authoring/authoring.module';
import { PlaybackModule } from './modules/playback/playback.module';
import { QuizModule } from './modules/quizzes/quiz.module';
import { SchedulerModule } from './modules/scheduler/scheduler.module';
import { UserDataModule } from './modules/user-data/user-data.module';
import { CommunityModule } from './modules/community/community.module';
import { UserThrottlerGuard } from './common/guards/user-throttler.guard';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),

    // Rate Limiting
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          ttl: config.get<number>('throttler.ttl') || 60,
          limit: config.get<number>('throttler.limit') || 120,
        },
      ],
    }),

    // Internal event bus between modules
    EventEmitterModule.forRoot(),

    // Core Global Modules
    DatabaseModule,
    AppQueueModule,

    // Feature Modules
    AuthModule,
    UsersModule,
    OrganizationsModule,
    CoursesModule,
    ModulesLessonsModule,
    EnrollmentsModule,
    ProgressModule,
    LearningRecordsModule,
    AssessmentsModule,
    CertificatesModule,
    TrainersModule,
    NotificationsModule,
    FilesModule,
    RealtimeModule,
    MetaModule,
    WebhooksModule,
    AdminModule,
    HealthModule,
    RoleAssignmentModule,
    LearnerModule,
    WebBridgeModule,
    MediaModule,
    AuthoringModule,
    PlaybackModule,
    QuizModule,
    SchedulerModule,
    UserDataModule,
    CommunityModule,
  ],
  providers: [
    // Global Exception Filter
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    // Global Response Transformer
    {
      provide: APP_INTERCEPTOR,
      useClass: TransformResponseInterceptor,
    },
    // Global Logging Interceptor
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
    // Global JWT Auth Guard (Public endpoints marked with @Public())
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    // Rate limits count per signed-in person, else per address; runs after authentication
    {
      provide: APP_GUARD,
      useClass: UserThrottlerGuard,
    },
    // Global Roles Guard
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(CorrelationIdMiddleware).forRoutes('*');
  }
}
