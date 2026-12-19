import { z } from 'zod';

export const courseSchema = z.object({
  title: z.string().trim().min(3).max(200),
  summary: z.string().trim().max(2000).optional(),
  catalogVisibility: z.enum(['org_wide', 'assigned_only']).default('org_wide'),
  passingScore: z.number().int().min(1).max(100).default(70),
  validityMonths: z.number().int().min(1).max(120).nullish(),
});

export const courseUpdateSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  summary: z.string().trim().max(2000).optional(),
  catalogVisibility: z.enum(['org_wide', 'assigned_only']).optional(),
  passingScore: z.number().int().min(1).max(100).optional(),
  validityMonths: z.number().int().min(1).max(120).nullish(),
});

export const moduleSchema = z.object({
  title: z.string().trim().min(1).max(200),
  subtitle: z.string().trim().max(500).optional(),
});

export const uploadInitSchema = z.object({
  filename: z.string().trim().min(1).max(255),
  mimeType: z.string().max(120).default('application/octet-stream'),
  sizeBytes: z.number().int().positive(),
});

export const uploadCompleteSchema = z.object({
  uploadId: z.string().min(1).max(1024),
  parts: z
    .array(z.object({ partNumber: z.number().int().positive(), etag: z.string().optional() }))
    .max(10000),
});

export const segmentSchema = z.object({
  id: z.string().uuid().optional(),
  mediaAssetId: z.string().uuid(),
  title: z.string().trim().min(1).max(255),
  learningObjective: z.string().trim().max(1000).nullish(),
  startSec: z.number().min(0).optional(),
  endSec: z.number().positive().optional(),
  slideStartPage: z.number().int().min(1).optional(),
  slideEndPage: z.number().int().min(1).optional(),
  minDwellOverrideSec: z.number().positive().nullish(),
  minWatchPct: z.number().int().min(50).max(100).default(90),
  maxPlaybackRate: z.number().min(1).max(1.5).default(1),
  requireTabFocus: z.boolean().default(true),
  allowSeekAfterComplete: z.boolean().default(true),
  isSequential: z.boolean().default(true),
  idleCheckIntervalSec: z.number().int().min(60).max(7200).nullish(),
});

export const segmentsSchema = z.object({ segments: z.array(segmentSchema).max(100) });

export const slideScriptSchema = z.object({ narrationScript: z.string().max(5000) });

export const ttsSchema = z.object({
  language: z.enum(['en-US', 'en-GB', 'bn-BD']),
  voiceId: z.string().max(100).optional(),
  rate: z.number().min(0.9).max(1.1).default(1),
  narrationScript: z.string().max(5000).optional(),
});

export type CourseDto = z.infer<typeof courseSchema>;
export type CourseUpdateDto = z.infer<typeof courseUpdateSchema>;
export type ModuleDto = z.infer<typeof moduleSchema>;
export type UploadInitDto = z.infer<typeof uploadInitSchema>;
export type UploadCompleteDto = z.infer<typeof uploadCompleteSchema>;
export type SegmentDto = z.infer<typeof segmentSchema>;
export type TtsDto = z.infer<typeof ttsSchema>;
