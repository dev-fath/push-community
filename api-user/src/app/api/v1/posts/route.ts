import {
  buildPagination,
  decodeCursor,
  getSupabaseClient,
  LIMITS,
  toPostListItem,
  type PostRow,
} from '@push-community/shared';
import { handleRoute, jsonSuccessResponse } from '@/lib/http';
import { resolveOptionalAuth } from '@/lib/auth-context';
import { applyGlobalRateLimits } from '@/lib/request-meta';

export const GET = handleRoute(async (request) => {
  const auth = await resolveOptionalAuth(request);
  await applyGlobalRateLimits(request, auth.uid);

  const url = new URL(request.url);
  const limit = Math.min(
    Number(url.searchParams.get('limit') ?? LIMITS.PAGE_SIZE),
    LIMITS.PAGE_SIZE,
  );
  const cursor = decodeCursor(url.searchParams.get('cursor'));

  const supabase = getSupabaseClient();
  let query = supabase
    .from('posts')
    .select('*')
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(limit + 1);

  if (cursor?.publishedAt && cursor.id) {
    query = query.or(
      `published_at.lt.${cursor.publishedAt},and(published_at.eq.${cursor.publishedAt},id.lt.${cursor.id})`,
    );
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message);
  }

  const page = buildPagination(
    (data ?? []) as PostRow[],
    limit,
    (row) => ({ publishedAt: row.published_at, id: row.id }),
  );

  return jsonSuccessResponse(page.items.map(toPostListItem), 200, {
    pagination: {
      nextCursor: page.nextCursor,
      hasMore: page.hasMore,
    },
  });
});
