import { z } from 'zod';

export const createOrganizationSchema = z.object({
  name: z.string().min(2, 'Organization name must be at least 2 characters'),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  logoUrl: z.string().url().optional(),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#1D4ED8'),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#0B1B5C'),
  customDomain: z.string().optional(),
  contactEmail: z.string().email().optional(),
  contactPhone: z.string().optional(),
  address: z.string().optional(),
  plan: z.string().default('Enterprise'),
  maxSeats: z.coerce.number().min(1).default(100),
});

export type CreateOrganizationDto = z.infer<typeof createOrganizationSchema>;

export const updateOrganizationSchema = createOrganizationSchema.partial();
export type UpdateOrganizationDto = z.infer<typeof updateOrganizationSchema>;

export const createDepartmentSchema = z.object({
  name: z.string().min(2, 'Department name is required'),
  code: z.string().optional(),
  description: z.string().optional(),
});

export type CreateDepartmentDto = z.infer<typeof createDepartmentSchema>;

export const inviteMemberSchema = z.object({
  email: z.string().email('Valid email is required'),
  fullName: z.string().min(2, 'Full name is required'),
  role: z.enum(['org_admin', 'hr_manager', 'trainer', 'learner']).default('learner'),
  departmentId: z.string().optional(),
  employeeId: z.string().optional(),
  title: z.string().optional(),
});

export type InviteMemberDto = z.infer<typeof inviteMemberSchema>;

export const updateMemberSchema = z.object({
  role: z.enum(['org_admin', 'hr_manager', 'trainer', 'learner']).optional(),
  departmentId: z.string().nullable().optional(),
  status: z.enum(['ACTIVE', 'INVITED', 'SUSPENDED', 'DEACTIVATED']).optional(),
  title: z.string().optional(),
});

export type UpdateMemberDto = z.infer<typeof updateMemberSchema>;
