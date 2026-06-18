import type { CommentRow } from '@push-community/shared';
import { getSupabaseClient } from '@push-community/shared';

export async function loadCommentsWithEditedFlag(
  postId: string,
  limit: number,
  cursor?: { createdAt: string; id: string } | null,
): Promise<CommentRow[]> {
  const supabase = getSupabaseClient();
  let query = supabase
    .from('comments')
    .select('*')
    .eq('post_id', postId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(limit + 1);

  if (cursor) {
    query = query.or(
      `created_at.lt.${cursor.createdAt},and(created_at.eq.${cursor.createdAt},id.lt.${cursor.id})`,
    );
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message);
  }

  const rows = (data ?? []) as CommentRow[];
  if (rows.length === 0) {
    return rows;
  }

  const ids = rows.map((row) => row.id);
  const { data: edits, error: editError } = await supabase
    .from('comment_edit_history')
    .select('comment_id')
    .in('comment_id', ids);

  if (editError) {
    throw new Error(editError.message);
  }

  const edited = new Set((edits ?? []).map((row) => row.comment_id));
  return rows.map((row) => ({ ...row, is_edited: edited.has(row.id) }));
}
