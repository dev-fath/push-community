import {
  RateLimitService,
  RATE_LIMITS,
} from '@push-community/shared';
import { getSupabaseClient } from '@push-community/shared';

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  return request.headers.get('x-real-ip') || 'unknown';
}

export async function applyGlobalRateLimits(
  request: Request,
  uid?: string,
): Promise<void> {
  const rateLimit = new RateLimitService(getSupabaseClient());
  const ip = getClientIp(request);
  await rateLimit.assertAllowed(RATE_LIMITS.ipPerMinute(ip));
  if (uid) {
    await rateLimit.assertAllowed(RATE_LIMITS.uidPerMinute(uid));
  }
}

export function getAdminBaseUrl(): string {
  return (
    process.env.ADMIN_BASE_URL ||
    process.env.NEXT_PUBLIC_ADMIN_BASE_URL ||
    'http://localhost:3000'
  );
}
