import { getSupabaseClient, jsonSuccessResponse } from '@push-community/shared';
import { requireAdminMfa } from '@/lib/admin-auth';
import { handleRoute } from '@/lib/http';
import { createPostSchema, postListQuerySchema } from '@/lib/schemas';
import { createAndMaybePushPost, mapAdminPost } from '@/lib/services';
import type { PostRow } from '@push-community/shared';

export const GET = handleRoute(async (request) => {
  await requireAdminMfa();
  const url = new URL(request.url);
  const query = postListQuerySchema.parse({
    status: url.searchParams.get('status') ?? undefined,
    limit: url.searchParams.get('limit') ?? undefined,
    offset: url.searchParams.get('offset') ?? undefined,
  });

  const supabase = getSupabaseClient();
  let builder = supabase
    .from('posts')
    .select('*', { count: 'exact' })
    .order('published_at', { ascending: false })
    .range(query.offset, query.offset + query.limit - 1);

  if (query.status && query.status !== 'all') {
    builder = builder.eq('status', query.status);
  }

  const { data, error, count } = await builder;
  if (error) {
    throw new Error(`posts list failed: ${error.message}`);
  }

  return jsonSuccessResponse({
    items: (data as PostRow[]).map(mapAdminPost),
    pagination: {
      total: count ?? 0,
      limit: query.limit,
      offset: query.offset,
    },
  });
});

export const POST = handleRoute(async (request) => {
  const { admin } = await requireAdminMfa();
  const body = createPostSchema.parse(await request.json());
  const result = await createAndMaybePushPost({
    title: body.title,
    body: body.body,
    status: body.status,
    sendPush: body.sendPush,
    adminId: admin.id,
  });

  return jsonSuccessResponse(
    {
      post: mapAdminPost(result.post),
      pushStats: result.pushStats ?? null,
    },
    201,
  );
});
