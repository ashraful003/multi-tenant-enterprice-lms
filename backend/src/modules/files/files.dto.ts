import { z } from 'zod';

export const requestUploadUrlSchema = z.object({
  fileName: z.string().min(1, 'File name is required'),
  mimeType: z.string().min(1, 'MIME type is required'),
  sizeBytes: z.coerce.number().min(1, 'File size must be greater than 0'),
  folder: z.string().default('uploads'),
  isPrivate: z.boolean().default(false),
});

export type RequestUploadUrlDto = z.infer<typeof requestUploadUrlSchema>;
