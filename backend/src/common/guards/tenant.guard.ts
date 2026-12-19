import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Request } from 'express';
import { AuthenticatedUser } from '../decorators/current-user.decorator';

@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request & { user: AuthenticatedUser }>();
    const user = request.user;

    if (!user) {
      return true; // Let authentication guard handle missing user
    }

    // Platform administrators can access all tenant contexts
    if (user.isSuperAdmin || user.role === 'platform_admin') {
      return true;
    }

    // Check if request specifies a target organization in params, query, or body
    const targetOrgId =
      (request.params?.organizationId as string) ||
      (request.params?.orgId as string) ||
      (request.query?.organizationId as string) ||
      (request.body?.organizationId as string);

    if (targetOrgId && user.organizationId && targetOrgId !== user.organizationId) {
      throw new ForbiddenException({
        code: 'CROSS_TENANT_VIOLATION',
        message: 'You are not authorized to access resources belonging to another organization.',
      });
    }

    return true;
  }
}
