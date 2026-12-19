import { z } from 'zod';
import { NotificationCategory } from '@prisma/client';

export const createNotificationSchema = z.object({
  title: z.string().min(2),
  body: z.string().min(2),
  detailedMessage: z.string().optional(),
  category: z.nativeEnum(NotificationCategory).default(NotificationCategory.SYSTEM),
  topic: z.string().default('general'),
  icon: z.string().default('bell'),
  actionUrl: z.string().optional(),
  actionLabel: z.string().optional(),
  targetRole: z.string().default('all'),
  targetTenantId: z.string().default('all'),
  targetUserId: z.string().optional(),
});

export type CreateNotificationDto = z.infer<typeof createNotificationSchema>;

export const updateNotificationPrefSchema = z.object({
  preferenceKey: z.string().min(2),
  isEnabled: z.boolean(),
});

export type UpdateNotificationPrefDto = z.infer<typeof updateNotificationPrefSchema>;
