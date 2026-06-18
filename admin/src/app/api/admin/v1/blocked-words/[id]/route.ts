import { AppError, getSupabaseClient, jsonSuccessResponse } from '@push-community/shared';
import { requireAdminMfa } from '@/lib/admin-auth';
import { handleRoute } from '@/lib/http';

type RouteContext = { params: Promise<{ id: string }> };

export const DELETE = handleRoute(async (_request, context) => {
  await requireAdminMfa();
  const { id } = await (context as RouteContext).params;
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('blocked_words')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) {
    throw new Error(`blocked word delete failed: ${error.message}`);
  }
  if (!data) {
    throw new AppError('NOT_FOUND', '금칙어를 찾을 수 없습니다.');
  }

  return jsonSuccessResponse({ deleted: true });
});
