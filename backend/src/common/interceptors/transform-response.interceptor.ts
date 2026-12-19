import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Request } from 'express';

@Injectable()
export class TransformResponseInterceptor<T> implements NestInterceptor<T, any> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<Request>();
    const requestId = (request.headers['x-request-id'] as string) || `req-${Date.now()}`;

    return next.handle().pipe(
      map((data) => {
        // If data is already an enveloped response, attach meta
        if (data && typeof data === 'object' && 'success' in data) {
          return {
            ...data,
            meta: {
              ...(data.meta || {}),
              requestId,
            },
          };
        }

        let message = 'Operation completed successfully';
        let responseData = data;
        let meta: Record<string, unknown> = { requestId };

        if (data && typeof data === 'object') {
          if ('_message' in data) {
            message = (data as any)._message;
            delete (data as any)._message;
          }
          if ('_meta' in data) {
            meta = { ...(data as any)._meta, requestId };
            delete (data as any)._meta;
          }
          if ('items' in data && 'total' in data && 'page' in data) {
            // Paginated result
            responseData = (data as any).items;
            meta = {
              requestId,
              page: (data as any).page,
              limit: (data as any).limit,
              total: (data as any).total,
              totalPages: (data as any).totalPages,
            };
          }
        }

        return {
          success: true,
          message,
          data: responseData,
          meta,
        };
      }),
    );
  }
}
