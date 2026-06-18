import { LIMITS } from '@push-community/shared';
import { z } from 'zod';

export const commentBodySchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, '내용을 입력해 주세요.')
    .max(LIMITS.COMMENT, `댓글은 ${LIMITS.COMMENT}자 이하입니다.`),
});

export const fcmTokenPutSchema = z.object({
  token: z.string().min(1),
  platform: z.enum(['ios', 'android']),
  pushConsent: z.boolean().optional(),
});

export const fcmConsentPatchSchema = z.object({
  pushConsent: z.boolean(),
  version: z.string().min(1).default('1.0.0'),
});

export const termsPutSchema = z.object({
  termsVersion: z.string().min(1),
});

export const authMergeSchema = z.object({
  fromUid: z.string().min(1),
});
