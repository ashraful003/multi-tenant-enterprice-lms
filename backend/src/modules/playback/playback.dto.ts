import { z } from 'zod';

export const heartbeatSchema = z.object({
  playSessionId: z.string().uuid(),
  seq: z.number().int().positive(),
  rangeStart: z.number().min(0),
  rangeEnd: z.number().min(0),
  playbackRate: z.number().positive().max(16),
  isTabVisible: z.boolean(),
  slidePage: z.number().int().positive().nullable().optional(),
  scrolledToEnd: z.boolean().optional(),
});
export type HeartbeatDto = z.infer<typeof heartbeatSchema>;

/** Things the player noticed, kept for the integrity trail. */
export const playbackEventSchema = z.object({
  playSessionId: z.string().uuid(),
  type: z.enum([
    'PAUSE_FOCUS_LOST',
    'RATE_OVERRIDE_ATTEMPT',
    'SEEK_BLOCKED',
    'IDLE_CHECK_PROMPTED',
    'IDLE_CHECK_CONFIRMED',
  ]),
  clientTs: z.string().datetime().optional(),
  positionSec: z.number().min(0).optional(),
  attemptedRate: z.number().positive().max(16).optional(),
});
export type PlaybackEventDto = z.infer<typeof playbackEventSchema>;
