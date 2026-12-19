import { z } from 'zod';

/**
 * What the phone app may keep in PostgreSQL for one person. Every collection has an id shape and a size limit,
 * so the store cannot be used as a general file dump.
 */
export const COLLECTIONS: Record<string, { idPattern: RegExp; maxBytes: number }> = {
  bookmark: { idPattern: /^[\w.:-]{1,120}$/, maxBytes: 2_000 },
  progress: { idPattern: /^[\w.:-]{1,120}$/, maxBytes: 20_000 },
  activity: { idPattern: /^\d{4}-\d{2}-\d{2}$/, maxBytes: 500 },
  offline: { idPattern: /^[\w.:-]{1,120}$/, maxBytes: 2_000 },
  certificate: { idPattern: /^[\w.:-]{1,120}$/, maxBytes: 8_000 },
  notification: { idPattern: /^[\w.:-]{1,120}$/, maxBytes: 2_000 },
  settings: { idPattern: /^[a-z_]{1,40}$/, maxBytes: 8_000 },
  profile: { idPattern: /^me$/, maxBytes: 4_000 },
  photo: { idPattern: /^me$/, maxBytes: 600_000 },
};

export const putRecordsSchema = z.object({
  records: z
    .array(
      z.object({
        collection: z.string().min(1).max(40),
        id: z.string().min(1).max(120),
        data: z.record(z.unknown()).default({}),
        deleted: z.boolean().optional().default(false),
        /** When the change was made on the phone (ISO time). */
        at: z.string().datetime(),
      }),
    )
    .min(1)
    .max(200),
});
export type PutRecordsDto = z.infer<typeof putRecordsSchema>;

export const listRecordsSchema = z.object({
  since: z.string().datetime().optional(),
  limit: z.coerce.number().int().min(1).max(1000).default(500),
});
export type ListRecordsDto = z.infer<typeof listRecordsSchema>;

export const joinOrganizationSchema = z.object({
  code: z.string().trim().min(4).max(32),
});
export type JoinOrganizationDto = z.infer<typeof joinOrganizationSchema>;
