// Design Ref: §6.2 — PostgreSQL rate_limit_buckets via RPC
import type { SupabaseClient } from '@supabase/supabase-js';
import { AppError } from '../errors/app-error';

export interface RateLimitRule {
  bucketKey: string;
  limit: number;
  windowSeconds: number;
}

export const RATE_LIMITS = {
  ipPerMinute: (ip: string): RateLimitRule => ({
    bucketKey: `ip:${ip}`,
    limit: 60,
    windowSeconds: 60,
  }),
  uidPerMinute: (uid: string): RateLimitRule => ({
    bucketKey: `uid:${uid}`,
    limit: 30,
    windowSeconds: 60,
  }),
  commentPerMinute: (uid: string): RateLimitRule => ({
    bucketKey: `comment:${uid}`,
    limit: 3,
    windowSeconds: 60,
  }),
  reportPerDay: (uid: string, dateKey: string): RateLimitRule => ({
    bucketKey: `report:${uid}:${dateKey}`,
    limit: 20,
    windowSeconds: 86400,
  }),
} as const;

export class RateLimitService {
  constructor(private readonly supabase: SupabaseClient) {}

  async assertAllowed(rule: RateLimitRule): Promise<void> {
    const allowed = await this.check(rule);
    if (!allowed) {
      throw new AppError('RATE_LIMITED', '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.');
    }
  }

  async check(rule: RateLimitRule): Promise<boolean> {
    const { data, error } = await this.supabase.rpc('check_rate_limit', {
      p_bucket_key: rule.bucketKey,
      p_limit: rule.limit,
      p_window_seconds: rule.windowSeconds,
    });

    if (error) {
      throw new Error(`rate limit rpc failed: ${error.message}`);
    }

    return Boolean(data);
  }
}

export function utcDateKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}
