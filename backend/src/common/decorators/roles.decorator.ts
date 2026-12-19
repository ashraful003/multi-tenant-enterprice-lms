import { SetMetadata } from '@nestjs/common';
import { PlatformRole } from '../constants/roles.enum';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: (PlatformRole | string)[]) => SetMetadata(ROLES_KEY, roles);

export const PERMISSIONS_KEY = 'permissions';
export interface RequiredPermission {
  action: string;
  resource: string;
}
export const Permissions = (...permissions: RequiredPermission[]) => SetMetadata(PERMISSIONS_KEY, permissions);

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
