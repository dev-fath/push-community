import {
  AppError,
  getSupabaseClient,
  toPostDetail,
  type PostRow,
} from '@push-community/shared';
import { handleRoute, jsonSuccessResponse } from '@/lib/http';
import { resolveOptionalAuth } from '@/lib/auth-context';
import { applyGlobalRateLimits } from '@/lib/request-meta';

type Params = { params: Promise<{ id: string }> };

export const GET = handleRoute(async (request, context) => {
  const auth = await resolveOptionalAuth(request);
  await applyGlobalRateLimits(request, auth.uid);

  const { id } = await (context as Params).params;
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('posts')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }
  if (!data) {
    throw new AppError('NOT_FOUND', '게시글을 찾을 수 없습니다.');
  }

  return jsonSuccessResponse(toPostDetail(data as PostRow));
});
