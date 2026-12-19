import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import * as Sentry from '@sentry/node';
import { Prisma } from '@prisma/client';

const isBadOrMissingRecord = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError && ['P2023', 'P2025'].includes(error.code);

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const requestId = (request.headers['x-request-id'] as string) || `req-${Date.now()}`;

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let code = 'INTERNAL_ERROR';
    let details: unknown = undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object' && res !== null) {
        const obj = res as Record<string, unknown>;
        message = (obj.message as string) || exception.message;
        code = (obj.code as string) || (obj.error as string) || 'HTTP_ERROR';
        details = obj.details;
      }
    } else if (isBadOrMissingRecord(exception)) {
      // an id that is not a UUID, or a row another tenant cannot see
      status = HttpStatus.NOT_FOUND;
      message = 'Not found';
      code = 'NOT_FOUND';
    } else if (exception instanceof Error) {
      message = process.env.NODE_ENV === 'production' ? 'Internal server error' : exception.message;
      code = 'UNHANDLED_EXCEPTION';
      this.logger.error(`Unhandled error [${requestId}]: ${exception.message}`, exception.stack);
      
      if (process.env.SENTRY_DSN) {
        Sentry.captureException(exception, {
          tags: { requestId },
          extra: { url: request.url, method: request.method },
        });
      }
    }

    response.status(status).json({
      success: false,
      message,
      error: {
        code,
        details,
      },
      meta: {
        requestId,
      },
    });
  }
}
