import { z } from 'zod';
import { MAX_ENTRIES } from './offline.rules';

export const registerDeviceSchema = z.object({
  deviceId: z
    .string()
    .min(8)
    .max(120)
    .regex(/^[A-Za-z0-9._:-]+$/),
});
export type RegisterDeviceDto = z.infer<typeof registerDeviceSchema>;

const ms = z
  .number()
  .int()
  .min(0)
  .max(86_400_000 * 2);

export const offlineEntrySchema = z.object({
  segmentId: z.string().uuid(),
  session: z
    .string()
    .min(1)
    .max(64)
    .regex(/^[A-Za-z0-9._:-]+$/),
  seq: z.number().int().positive(),
  startMs: ms,
  endMs: ms,
  rateMilli: z.number().int().min(1).max(16_000),
  monoStartMs: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  monoEndMs: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  slidePage: z.number().int().positive().nullable().optional(),
  scrolledToEnd: z.boolean().optional(),
});

export const offlineSyncSchema = z.object({
  deviceId: registerDeviceSchema.shape.deviceId,
  batchId: z.string().uuid(),
  entries: z.array(offlineEntrySchema).min(1).max(MAX_ENTRIES),
  signature: z.string().length(64),
});
export type OfflineSyncDto = z.infer<typeof offlineSyncSchema>;
