import {
  AppError,
  getSupabaseClient,
  RateLimitService,
  RATE_LIMITS,
  utcDateKey,
} from '@push-community/shared';
import { handleRoute, jsonSuccessResponse } from '@/lib/http';
import { requireRegisteredAuth } from '@/lib/auth-context';
import { applyGlobalRateLimits } from '@/lib/request-meta';

type Params = { params: Promise<{ id: string }> };

export const POST = handleRoute(async (request, context) => {
  const auth = await requireRegisteredAuth(request);
  await applyGlobalRateLimits(request, auth.uid);

  const rateLimit = new RateLimitService(getSupabaseClient());
  await rateLimit.assertAllowed(
    RATE_LIMITS.reportPerDay(auth.uid, utcDateKey()),
  );

  const { id: commentId } = await (context as Params).params;
  const supabase = getSupabaseClient();

  const { data, error } = await supabase.rpc('report_comment', {
    p_comment_id: commentId,
    p_user_id: auth.uid,
  });

  if (error) {
    const msg = error.message ?? '';
    if (msg.includes('ALREADY_REPORTED')) {
      throw new AppError('ALREADY_REPORTED', '이미 신고한 댓글입니다.');
    }
    if (msg.includes('NOT_FOUND')) {
      throw new AppError('NOT_FOUND', '댓글을 찾을 수 없습니다.');
    }
    if (msg.includes('OWN_COMMENT')) {
      throw new AppError('VALIDATION_ERROR', '본인 댓글은 신고할 수 없습니다.');
    }
    if (msg.includes('INVALID_TARGET')) {
      throw new AppError('VALIDATION_ERROR', '신고할 수 없는 댓글입니다.');
    }
    throw new Error(error.message);
  }

  return jsonSuccessResponse(data);
});
