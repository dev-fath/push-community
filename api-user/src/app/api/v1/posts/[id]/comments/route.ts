import {
  AppError,
  buildPagination,
  decodeCursor,
  getSupabaseClient,
  LIMITS,
  maskComment,
  ProfanityService,
  RateLimitService,
  RATE_LIMITS,
  resolveDisplayName,
  type CommentRow,
} from '@push-community/shared';
import { handleRoute, jsonSuccessResponse } from '@/lib/http';
import { resolveOptionalAuth, requireRegisteredAuth } from '@/lib/auth-context';
import { loadCommentsWithEditedFlag } from '@/lib/comments';
import { applyGlobalRateLimits } from '@/lib/request-meta';
import { assertTermsAccepted } from '@/lib/terms';
import { commentBodySchema } from '@/lib/schemas';

type Params = { params: Promise<{ id: string }> };

export const GET = handleRoute(async (request, context) => {
  const auth = await resolveOptionalAuth(request);
  await applyGlobalRateLimits(request, auth.uid);

  const { id: postId } = await (context as Params).params;
  const url = new URL(request.url);
  const limit = Math.min(
    Number(url.searchParams.get('limit') ?? LIMITS.PAGE_SIZE),
    LIMITS.PAGE_SIZE,
  );
  const cursor = decodeCursor(url.searchParams.get('cursor'));

  const supabase = getSupabaseClient();
  const { data: post, error: postError } = await supabase
    .from('posts')
    .select('id, status')
    .eq('id', postId)
    .maybeSingle();

  if (postError) {
    throw new Error(postError.message);
  }
  if (!post) {
    throw new AppError('NOT_FOUND', '게시글을 찾을 수 없습니다.');
  }

  const rows = await loadCommentsWithEditedFlag(
    postId,
    limit,
    cursor?.createdAt && cursor.id
      ? { createdAt: cursor.createdAt, id: cursor.id }
      : null,
  );

  const page = buildPagination(rows, limit, (row) => ({
    createdAt: row.created_at,
    id: row.id,
  }));

  return jsonSuccessResponse(
    page.items.map((row) =>
      maskComment(row as CommentRow, { viewerUid: auth.uid }),
    ),
    200,
    {
      pagination: {
        nextCursor: page.nextCursor,
        hasMore: page.hasMore,
      },
    },
  );
});

export const POST = handleRoute(async (request, context) => {
  const auth = await requireRegisteredAuth(request);
  await applyGlobalRateLimits(request, auth.uid);
  await assertTermsAccepted(auth.uid);

  const rateLimit = new RateLimitService(getSupabaseClient());
  await rateLimit.assertAllowed(RATE_LIMITS.commentPerMinute(auth.uid));

  const { id: postId } = await (context as Params).params;
  const body = commentBodySchema.parse(await request.json());

  const supabase = getSupabaseClient();
  const { data: post, error: postError } = await supabase
    .from('posts')
    .select('id, status')
    .eq('id', postId)
    .maybeSingle();

  if (postError) {
    throw new Error(postError.message);
  }
  if (!post) {
    throw new AppError('NOT_FOUND', '게시글을 찾을 수 없습니다.');
  }
  if (post.status === 'archived') {
    throw new AppError('POST_ARCHIVED', '아카이브된 게시글에는 댓글을 작성할 수 없습니다.');
  }

  await new ProfanityService(supabase).assertClean(body.content);

  const displayName = resolveDisplayName(
    auth.decoded.name ?? auth.decoded.email ?? null,
  );

  const { data, error } = await supabase
    .from('comments')
    .insert({
      post_id: postId,
      user_id: auth.uid,
      user_display_name: displayName,
      content: body.content,
      status: 'active',
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return jsonSuccessResponse(
    maskComment(data as CommentRow, { viewerUid: auth.uid }),
    201,
  );
});
