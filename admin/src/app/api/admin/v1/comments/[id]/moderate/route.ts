import {
  AppError,
  getSupabaseClient,
  jsonSuccessResponse,
  type CommentRow,
} from '@push-community/shared';
import { requireAdminMfa } from '@/lib/admin-auth';
import { handleRoute } from '@/lib/http';
import { moderateCommentSchema } from '@/lib/schemas';

type RouteContext = { params: Promise<{ id: string }> };

export const PATCH = handleRoute(async (request, context) => {
  const { admin } = await requireAdminMfa();
  const { id } = await (context as RouteContext).params;
  const body = moderateCommentSchema.parse(await request.json());
  const supabase = getSupabaseClient();
  const now = new Date().toISOString();

  const patch =
    body.action === 'hide'
      ? {
          status: 'hidden' as const,
          hidden_at: now,
          hidden_by: admin.id,
          updated_at: now,
        }
      : {
          status: 'deleted' as const,
          deleted_at: now,
          deleted_by: admin.id,
          updated_at: now,
        };

  const { data, error } = await supabase
    .from('comments')
    .update(patch)
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error) {
    throw new Error(`comment moderate failed: ${error.message}`);
  }
  if (!data) {
    throw new AppError('NOT_FOUND', '댓글을 찾을 수 없습니다.');
  }

  const row = data as CommentRow;
  return jsonSuccessResponse({
    comment: {
      id: row.id,
      status: row.status,
      hiddenAt: row.hidden_at,
      deletedAt: row.deleted_at,
    },
  });
});
