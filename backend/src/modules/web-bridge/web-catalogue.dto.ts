import { z } from 'zod';

/** The courses the website offers right now, as it shows them. `ref` and `lessons[].ref` are its own ids. */
const text = z.string().max(20_000);
const list = z.array(z.string().max(1000)).max(100);

const lesson = z.object({
  ref: z.string().min(1).max(160),
  number: z.string().min(1).max(20),
  title: z.string().min(1).max(300),
  subtitle: text,
  about: text,
  kind: z.enum(['VIDEO', 'READING', 'AUDIO', 'QUIZ', 'ASSIGNMENT']),
  minutes: z.number().int().min(0).max(100_000),
  durationLabel: z.string().max(60),
  objectives: list,
  topics: list,
  article: z.array(z.record(z.unknown())).max(500),
});

const course = z.object({
  ref: z.string().min(1).max(120),
  title: z.string().min(1).max(300),
  subtitle: text,
  summary: text,
  about: text,
  category: z.string().trim().min(1).max(120),
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']),
  durationLabel: z.string().max(60),
  hours: z.number().min(0).max(10_000),
  cover: z.string().max(60),
  rating: z.number().min(0).max(5),
  reviewsCount: z.number().int().min(0),
  enrolledLearners: z.number().int().min(0),
  instructorEmail: z.string().max(191).optional(),
  instructorName: z.string().max(191),
  recommended: z.boolean(),
  learn: list,
  requirements: list,
  modules: z
    .array(
      z.object({
        number: z.number().int().min(1).max(500),
        title: z.string().min(1).max(300),
        subtitle: text,
        lessons: z.array(lesson).max(500),
      }),
    )
    .max(200),
});

export const catalogueSchema = z.object({ courses: z.array(course).min(1).max(500) });
export type CatalogueDto = z.infer<typeof catalogueSchema>;
export type CatalogueCourse = CatalogueDto['courses'][number];
