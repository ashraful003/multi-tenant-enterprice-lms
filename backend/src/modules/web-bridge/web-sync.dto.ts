import { z } from 'zod';

/**
 * What the website sends to share one person's data with the phone app. The website names a course by its
 * own id (the course's externalRef here) and a lesson by its number ("2.3"); the API turns those into the
 * ids the phone app uses.
 */
const email = z.string().email().max(191);
const ref = z.string().min(1).max(120);
const lessonNumbers = z.array(z.string().min(1).max(20)).max(500);

const profile = z.object({
  fullName: z.string().trim().min(1).max(191).optional(),
  phone: z.string().max(40).optional(),
  location: z.string().max(200).optional(),
  bio: z.string().max(3000).optional(),
  dateOfBirth: z.string().max(40).optional(),
  gender: z.string().max(40).optional(),
});

const settings = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional(),
  language: z.enum(['en', 'bn']).optional(),
  emailNotifications: z.boolean().optional(),
});

/** base64 of a JPEG, PNG or WebP picture, without the "data:" prefix */
const photo = z.string().min(1).max(600_000).regex(/^[A-Za-z0-9+/=]+$/);

/** A notice the website raised for this person; webRef names it on the website so it is kept only once. */
const notice = z.object({
  webRef: z.string().min(1).max(120),
  title: z.string().min(1).max(300),
  body: z.string().max(3000),
  href: z.string().max(300).optional(),
  category: z.string().max(40).optional(),
  read: z.boolean().optional(),
  at: z.string().datetime().optional(),
});

export const sharedSyncSchema = z.object({
  email,
  /** the account the website last synced with; a different one (or none) means "first time" */
  knownUserId: z.string().max(64).optional(),
  /** lessons the website has as completed, and courses the person enrolled in there */
  courses: z
    .array(z.object({ ref, lessons: lessonNumbers, enrolled: z.boolean().default(false) }))
    .max(200)
    .default([]),
  /** sent only the first time, and only taken where the phone app has nothing of its own */
  first: z
    .object({
      profile: profile.optional(),
      settings: settings.optional(),
      bookmarks: z.array(ref).max(500).optional(),
      photo: photo.optional(),
    })
    .optional(),
  notices: z.array(notice).max(50).default([]),
});
export type SharedSyncDto = z.infer<typeof sharedSyncSchema>;

export const sharedChangeSchema = z.object({
  email,
  completed: z.object({ ref, lessons: lessonNumbers }).optional(),
  uncompleted: z.object({ ref, lessons: lessonNumbers }).optional(),
  enrolled: z.object({ ref }).optional(),
  /** lessons completed in the phone app, to be kept in the website's learning records under its own ids */
  records: z
    .array(z.object({ courseRef: ref, moduleRef: ref, lessonRef: ref }))
    .max(500)
    .optional(),
  bookmark: z.object({ ref, on: z.boolean() }).optional(),
  settings: settings.optional(),
  profile: profile.optional(),
  /** null removes the picture */
  photo: photo.nullable().optional(),
  notification: z
    .object({
      id: z.string().min(1).max(120),
      kind: z.enum(['server', 'app']),
      read: z.boolean().optional(),
      deleted: z.boolean().optional(),
    })
    .optional(),
  notice: notice.optional(),
});
export type SharedChangeDto = z.infer<typeof sharedChangeSchema>;
