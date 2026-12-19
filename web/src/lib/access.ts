import type { Role } from "./session";

const orgAdminPrefixes = [
  "/dashboard",
  "/employees",
  "/departments",
  "/job-roles",
  "/learning-plans",
  "/courses",
  "/trainers",
  "/sessions",
  "/assessments",
  "/certificates",
  "/compliance",
  "/feedback",
  "/skills",
  "/career-development",
  "/enrollments",
  "/calendar",
  "/budget",
  "/vendors",
  "/approvals",
  "/reports",
  "/seats",
  "/announcements",
  "/roles-access",
  "/settings",
  "/training-programs",
];

const platformAdminPrefixes = ["/platform-admin"];
const trainerPrefixes = ["/studio"];
const learnerPrefixes = ["/learn"];

const allowedAreas: Record<Role, string[]> = {
  learner: learnerPrefixes,
  trainer: trainerPrefixes,
  org_admin: orgAdminPrefixes,
  platform_admin: platformAdminPrefixes,
};

const restrictedAreas = [...orgAdminPrefixes, ...platformAdminPrefixes, ...trainerPrefixes, ...learnerPrefixes];

function matches(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function canAccess(role: Role, pathname: string): boolean {
  const isRestricted = restrictedAreas.some((prefix) => matches(pathname, prefix));
  if (!isRestricted) return true;
  return allowedAreas[role].some((prefix) => matches(pathname, prefix));
}
