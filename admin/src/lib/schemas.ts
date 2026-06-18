import { z } from 'zod';

export const mfaCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, '6자리 인증 코드를 입력해 주세요.'),
});

export const mfaEnrollSchema = mfaCodeSchema.extend({
  secret: z.string().min(16),
});

export const createPostSchema = z.object({
  title: z.string().trim().min(1).max(40),
  body: z.string().trim().min(1).max(100),
  status: z.enum(['published', 'archived']).default('published'),
  sendPush: z.boolean().default(true),
});

export const patchPostSchema = z.object({
  status: z.enum(['published', 'archived']).optional(),
});

export const moderateCommentSchema = z.object({
  action: z.enum(['hide', 'delete']),
});

export const blockedWordSchema = z.object({
  word: z.string().trim().min(2).max(64),
});

export const postListQuerySchema = z.object({
  status: z.enum(['published', 'archived', 'all']).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const commentListQuerySchema = z.object({
  status: z
    .enum(['active', 'hidden', 'deleted', 'all'])
    .optional()
    .default('all'),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});
