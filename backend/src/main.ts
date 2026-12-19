import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';
import * as cookieParser from 'cookie-parser';
import * as Sentry from '@sentry/node';
import { json, urlencoded } from 'express';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  const app = await NestFactory.create(AppModule, {
    rawBody: true,
  });

  const configService = app.get(ConfigService);
  const port = configService.get<number>('app.port') || 4000;
  const prefix = configService.get<string>('app.prefix') || 'api/v1';
  const corsOrigins = configService.get<string[]>('app.corsOrigins') || ['*'];
  const sentryDsn = configService.get<string>('sentry.dsn');

  // Initialize Sentry error monitoring
  if (sentryDsn) {
    Sentry.init({
      dsn: sentryDsn,
      environment: configService.get<string>('sentry.environment') || 'development',
      tracesSampleRate: 1.0,
    });
    logger.log('✅ Sentry error monitoring initialized');
  }

  // Security Headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: process.env.NODE_ENV === 'production' ? undefined : false,
    }),
  );

  // Preserve rawBody for webhook HMAC-SHA256 signature verification
  app.use(
    json({
      verify: (req: any, _res, buf) => {
        req.rawBody = buf;
      },
      limit: '25mb',
    }),
  );
  app.use(urlencoded({ extended: true, limit: '25mb' }));

  // Cookie Parser
  app.use(cookieParser());

  // CORS Configuration
  app.enableCors({
    origin: corsOrigins,
    credentials: true,
    exposedHeaders: ['ETag'], // multipart uploads read each part's ETag
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'x-request-id', 'x-hub-signature-256'],
  });

  // Global API Prefix
  app.setGlobalPrefix(prefix);

  // Swagger / OpenAPI Setup
  const swaggerConfig = new DocumentBuilder()
    .setTitle('PROSHIKHON LMS Backend API')
    .setDescription(
      'Centralized REST API for PROSHIKHON Mobile Application, Learner Web, Trainer Studio, Organization Admin & Platform Admin.',
    )
    .setVersion('1.0.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description: 'Enter your JWT access token',
        in: 'header',
      },
      'bearer',
    )
    .addTag('Authentication', 'User sign-up, login, token refresh, and session management')
    .addTag('Users & Profile', 'Learner, Trainer, and Admin profiles and account preferences')
    .addTag('Organizations & Tenants', 'Multi-tenant organization management and department memberships')
    .addTag('Courses & Catalog', 'Course authoring, categories, publication, and catalog search')
    .addTag('Modules & Lessons', 'Curriculum hierarchy, lessons, video streaming, and materials')
    .addTag('Enrollments', 'Course registration, learning path assignments, and progress tracking')
    .addTag('Learning Progress', 'Lesson completion sync and learner dashboard metrics')
    .addTag('Assessments, Quizzes & Assignments', 'Quizzes, auto-grading, and trainer assignment grading')
    .addTag('Certificates', 'Eligibility validation, code generation, and public verification')
    .addTag('Trainer & Instructor Studio', 'Instructor dashboard, course authoring, and submissions queue')
    .addTag('Notifications', 'In-app notification center and delivery preferences')
    .addTag('File Storage (S3)', 'Presigned S3 upload tickets and secure download URLs')
    .addTag('Meta / Facebook Integration', 'Meta Graph API and Messenger Platform integration')
    .addTag('Webhooks', 'Meta webhook verification and signed event processing')
    .addTag('Platform & Org Administration', 'Multi-tenant governance, audit logs, and analytics')
    .addTag('Health', 'Liveness and database readiness probes')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document, {
    customSiteTitle: 'PROSHIKHON API Documentation',
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  // Enable graceful shutdown
  app.enableShutdownHooks();

  // Heartbeats come every ~10 s from every learner. Node closes idle connections after 5 s by default,
  // which would make each one a new TCP connection; stay open longer than a load balancer's 60 s idle timeout.
  const server = app.getHttpServer();
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;

  await app.listen(port);
  logger.log(`🚀 PROSHIKHON backend API running on: http://localhost:${port}/${prefix}`);
  logger.log(`📚 Swagger / OpenAPI Documentation: http://localhost:${port}/docs`);
}

bootstrap();
