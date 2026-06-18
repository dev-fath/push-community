import { getSupabaseClient, jsonSuccessResponse, type CommentRow } from '@push-community/shared';
import { requireAdminMfa } from '@/lib/admin-auth';
import { handleRoute } from '@/lib/http';
import { commentListQuerySchema } from '@/lib/schemas';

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

export const GET = handleRoute(async (request) => {
  await requireAdminMfa();
  const url = new URL(request.url);
  const query = commentListQuerySchema.parse({
    status: url.searchParams.get('status') ?? undefined,
    limit: url.searchParams.get('limit') ?? undefined,
    offset: url.searchParams.get('offset') ?? undefined,
  });

  const supabase = getSupabaseClient();
  let builder = supabase
    .from('comments')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(query.offset, query.offset + query.limit - 1);

  if (query.status !== 'all') {
    builder = builder.eq('status', query.status);
  }

  const { data, error, count } = await builder;
  if (error) {
    throw new Error(`comments list failed: ${error.message}`);
  }

  return jsonSuccessResponse({
    items: (data as CommentRow[]).map(mapAdminComment),
    pagination: {
      total: count ?? 0,
      limit: query.limit,
      offset: query.offset,
    },
  });
});
