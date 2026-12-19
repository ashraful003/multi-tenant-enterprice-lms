import { z } from 'zod';

const uuid = z.string().uuid();

export const jobRoleSchema = z.object({
  code: z.string().trim().min(1).max(64),
  title: z.string().trim().min(1).max(150),
  departmentId: uuid.nullish(),
});

export const userJobRolesSchema = z.object({
  jobRoleIds: z.array(uuid).max(20),
  primaryJobRoleId: uuid.optional(),
});

export const roleAssignmentSchema = z
  .object({
    jobRoleId: uuid.nullish(),
    departmentId: uuid.nullish(),
    courseId: uuid,
    isMandatory: z.boolean().default(true),
    dueDays: z.number().int().min(1).max(3650).nullish(),
    recertIntervalMonths: z.number().int().min(1).max(120).nullish(),
  })
  .refine((v) => v.jobRoleId || v.departmentId, { message: 'Choose a job role or a department' });

export const employeeRowSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  fullName: z.string().trim().min(1).max(191),
  department: z.string().trim().max(150).optional(),
  jobRoles: z.array(z.string().trim().min(1)).default([]), // job role codes
  employeeId: z.string().trim().max(64).optional(),
});

export const provisionSchema = z
  .object({
    /** header: email,full_name,department,job_roles,employee_id — job role codes separated by ; */
    csv: z.string().max(2_000_000).optional(),
    rows: z.array(z.unknown()).max(5000).optional(),
  })
  .refine((v) => v.csv || v.rows, { message: 'Send csv or rows' });

export type JobRoleDto = z.infer<typeof jobRoleSchema>;
export type UserJobRolesDto = z.infer<typeof userJobRolesSchema>;
export type RoleAssignmentDto = z.infer<typeof roleAssignmentSchema>;
export type EmployeeRow = z.infer<typeof employeeRowSchema>;
export type ProvisionDto = z.infer<typeof provisionSchema>;
