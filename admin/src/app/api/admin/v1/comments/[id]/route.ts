import {
  AppError,
  getSupabaseClient,
  jsonSuccessResponse,
  type CommentRow,
} from '@push-community/shared';
import { requireAdminMfa } from '@/lib/admin-auth';
import { handleRoute } from '@/lib/http';

type RouteContext = { params: Promise<{ id: string }> };

function mapAdminComment(row: CommentRow) {
  return {
    id: row.id,
    postId: row.post_id,
    userId: row.user_id,
    userDisplayName: row.user_display_name,
    content: row.content,
    status: row.status,
    reportCount: row.report_count,
    likeCount: row.like_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    hiddenAt: row.hidden_at,
    hiddenBy: row.hidden_by,
    deletedAt: row.deleted_at,
    deletedBy: row.deleted_by,
  };
}

export const GET = handleRoute(async (_request, context) => {
  await requireAdminMfa();
  const { id } = await (context as RouteContext).params;
  const supabase = getSupabaseClient();

  const { data: comment, error } = await supabase
    .from('comments')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(`comment get failed: ${error.message}`);
  }
  if (!comment) {
    throw new AppError('NOT_FOUND', '댓글을 찾을 수 없습니다.');
  }

  const { data: history, error: historyError } = await supabase
    .from('comment_edit_history')
    .select('*')
    .eq('comment_id', id)
    .order('edited_at', { ascending: true });

  if (historyError) {
    throw new Error(`edit history failed: ${historyError.message}`);
  }

  return jsonSuccessResponse({
    comment: mapAdminComment(comment as CommentRow),
    editHistory: (history ?? []).map((row) => ({
      id: row.id,
      contentBefore: row.content_before,
      contentAfter: row.content_after,
      editedAt: row.edited_at,
    })),
  });
});
