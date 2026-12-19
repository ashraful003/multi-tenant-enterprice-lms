import { z } from 'zod';

export const updateProfileSchema = z.object({
  fullName: z.string().min(2).optional(),
  phone: z.string().optional(),
  avatarUrl: z.string().url().nullable().optional(),
  dateOfBirth: z.string().optional(),
  gender: z.string().optional(),
  location: z.string().optional(),
  bio: z.string().max(1000).optional(),
  education: z.array(z.record(z.unknown())).optional(),
  skills: z.array(z.string()).optional(),
  interests: z.array(z.string()).optional(),
  socialLinks: z.array(z.record(z.unknown())).optional(),
});

export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;

export const updateAccountSettingsSchema = z.object({
  language: z.string().optional(),
  timezone: z.string().optional(),
  theme: z.enum(['light', 'dark', 'system']).optional(),
  showProfile: z.boolean().optional(),
  marketingEmails: z.boolean().optional(),
  twoFactorEnabled: z.boolean().optional(),
  emailNotifications: z.boolean().optional(),
});

export type UpdateAccountSettingsDto = z.infer<typeof updateAccountSettingsSchema>;

export const queryUsersSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  search: z.string().optional(),
  role: z.string().optional(),
  organizationId: z.string().optional(),
});

export type QueryUsersDto = z.infer<typeof queryUsersSchema>;
