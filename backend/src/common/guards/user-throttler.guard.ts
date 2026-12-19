import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/** One bucket per signed-in person; anonymous requests are still limited per address. */
@Injectable()
export class UserThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(request: Record<string, any>): Promise<string> {
    return request.user?.id ?? request.ip;
  }
}
