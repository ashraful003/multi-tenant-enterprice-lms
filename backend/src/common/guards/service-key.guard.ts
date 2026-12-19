import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, timingSafeEqual } from 'crypto';
import { Request } from 'express';

const MIN_KEY_LENGTH = 32;
const digest = (value: string) => createHash('sha256').update(value).digest();

/**
 * For endpoints only the web application's server may call: it proves itself with a shared key.
 * With no key configured the endpoints stay closed.
 */
@Injectable()
export class ServiceKeyGuard implements CanActivate {
  constructor(private config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const expected = this.config.get<string>('learning.serviceKey') || '';
    const given = context.switchToHttp().getRequest<Request>().header('x-service-key') || '';
    if (expected.length < MIN_KEY_LENGTH || !timingSafeEqual(digest(expected), digest(given))) {
      throw new UnauthorizedException({
        code: 'SERVICE_KEY_REQUIRED',
        message: 'This endpoint is only for the web application',
      });
    }
    return true;
  }
}
