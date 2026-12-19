import { ForbiddenException } from '@nestjs/common';
import type { AuthenticatedUser } from '../decorators/current-user.decorator';

/**
 * The organization a request acts in. Staff act in their own; only a platform administrator may
 * name another one.
 */
export function tenantFor(user: AuthenticatedUser, requested?: string): string {
  const platformAdmin = user.isSuperAdmin || user.role === 'platform_admin';
  if (requested && requested !== user.organizationId && !platformAdmin) {
    throw new ForbiddenException({ code: 'CROSS_TENANT_VIOLATION', message: 'That is another organization' });
  }
  const tenantId = (platformAdmin && requested) || user.organizationId;
  if (!tenantId) {
    throw new ForbiddenException({ code: 'TENANT_REQUIRED', message: 'Choose an organization first' });
  }
  return tenantId;
}
