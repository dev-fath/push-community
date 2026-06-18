import {
  AppError,
  getSupabaseClient,
  jsonSuccessResponse,
  type PostRow,
} from '@push-community/shared';
import { requireAdminMfa } from '@/lib/admin-auth';
import { handleRoute } from '@/lib/http';
import { patchPostSchema } from '@/lib/schemas';
import { mapAdminPost } from '@/lib/services';

type RouteContext = { params: Promise<{ id: string }> };

export const GET = handleRoute(async (_request, context) => {
  await requireAdminMfa();
  const { id } = await (context as RouteContext).params;
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('posts')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(`post get failed: ${error.message}`);
  }
  if (!data) {
    throw new AppError('NOT_FOUND', '게시글을 찾을 수 없습니다.');
  }

  return jsonSuccessResponse({ post: mapAdminPost(data as PostRow) });
});

export const PATCH = handleRoute(async (request, context) => {
  await requireAdminMfa();
  const { id } = await (context as RouteContext).params;
  const body = patchPostSchema.parse(await request.json());

  if (!body.status) {
    throw new AppError('VALIDATION_ERROR', '변경할 필드를 입력해 주세요.');
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('posts')
    .update({ status: body.status, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error) {
    throw new Error(`post patch failed: ${error.message}`);
  }
  if (!data) {
    throw new AppError('NOT_FOUND', '게시글을 찾을 수 없습니다.');
  }

  return jsonSuccessResponse({ post: mapAdminPost(data as PostRow) });
});
