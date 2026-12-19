import { z } from 'zod';

const email = z.string().email().max(191);
/** The website checks its own, stricter password rules before it asks. */
const newPassword = z.string().min(8).max(200);
const role = z.enum(['learner', 'trainer', 'org_admin', 'platform_admin']);

export const verifyPasswordSchema = z.object({ email, password: z.string().min(1).max(200) });

export const emailSchema = z.object({ email });

export const createAccountSchema = z.object({
  email,
  password: newPassword,
  fullName: z.string().min(1).max(191),
  phone: z.string().max(30).optional(),
});

export const setPasswordSchema = z.object({
  email,
  password: newPassword,
  /** only used when this person has no account yet */
  identity: z
    .object({ fullName: z.string().min(1).max(191), role, tenant: z.string().max(191).optional() })
    .optional(),
});

export const provisionSchema = z.object({
  email,
  password: newPassword,
  fullName: z.string().min(1).max(191),
  role: z.enum(['learner', 'trainer', 'org_admin']),
  tenant: z.string().min(1).max(191),
  department: z.string().max(191).optional(),
  phone: z.string().max(30).optional(),
  /** the person must pick their own password at first sign-in */
  mustChange: z.boolean(),
  /** give an existing account of this organization a new password */
  allowExisting: z.boolean(),
  /** the website's own records already place this person in this organization */
  knownMember: z.boolean(),
});

export type VerifyPasswordDto = z.infer<typeof verifyPasswordSchema>;
export type CreateAccountDto = z.infer<typeof createAccountSchema>;
export type SetPasswordDto = z.infer<typeof setPasswordSchema>;
export type ProvisionDto = z.infer<typeof provisionSchema>;
