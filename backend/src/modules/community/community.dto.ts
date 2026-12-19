import { z } from 'zod';

export const createPostSchema = z.object({
  title: z.string().trim().min(3).max(200),
  body: z.string().trim().min(1).max(4000),
  type: z.enum(['question', 'announcement']).default('question'),
  tags: z.array(z.string().trim().min(1).max(30)).max(8).default([]),
  courseId: z.string().trim().max(120).optional(),
});
export type CreatePostDto = z.infer<typeof createPostSchema>;

export const likePostSchema = z.object({ liked: z.boolean() });
export type LikePostDto = z.infer<typeof likePostSchema>;

export const answerPostSchema = z.object({ isAnswered: z.boolean() });
export type AnswerPostDto = z.infer<typeof answerPostSchema>;
