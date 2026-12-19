export enum PlatformRole {
  PLATFORM_ADMIN = 'platform_admin',
  ORG_ADMIN = 'org_admin',
  HR_MANAGER = 'hr_manager',
  TRAINER = 'trainer',
  LEARNER = 'learner',
}

export const ALL_ROLES = Object.values(PlatformRole);

export enum SystemQueue {
  NOTIFICATIONS = 'notifications',
  EMAILS = 'emails',
  META_WEBHOOKS = 'meta-webhooks',
  CERTIFICATES = 'certificates',
  REPORTS = 'reports',
}
