import {
  AppError,
  getSupabaseClient,
  maskComment,
  ProfanityService,
  type CommentRow,
} from '@push-community/shared';
import { handleRoute, jsonSuccessResponse } from '@/lib/http';
import { requireRegisteredAuth } from '@/lib/auth-context';
import { applyGlobalRateLimits } from '@/lib/request-meta';
import { assertTermsAccepted } from '@/lib/terms';
import { commentBodySchema } from '@/lib/schemas';

type Params = { params: Promise<{ id: string }> };

export const PATCH = handleRoute(async (request, context) => {
  const auth = await requireRegisteredAuth(request);
  await applyGlobalRateLimits(request, auth.uid);
  await assertTermsAccepted(auth.uid);

  const { id } = await (context as Params).params;
  const body = commentBodySchema.parse(await request.json());
  const supabase = getSupabaseClient();

  const { data: comment, error: loadError } = await supabase
    .from('comments')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (loadError) {
    throw new Error(loadError.message);
  }
  if (!comment) {
    throw new AppError('NOT_FOUND', '댓글을 찾을 수 없습니다.');
  }
  if (comment.user_id !== auth.uid) {
    throw new AppError('FORBIDDEN', '본인 댓글만 수정할 수 있습니다.');
  }
  if (comment.status !== 'active') {
    throw new AppError('FORBIDDEN', '수정할 수 없는 댓글입니다.');
  }

  await new ProfanityService(supabase).assertClean(body.content);

  const { data: updated, error: updateError } = await supabase.rpc(
    'update_comment_content',
    {
      p_comment_id: id,
      p_user_id: auth.uid,
      p_content: body.content,
    },
  );

  if (updateError) {
    const msg = updateError.message ?? '';
    if (msg.includes('NOT_FOUND')) {
      throw new AppError('NOT_FOUND', '댓글을 찾을 수 없습니다.');
    }
    if (msg.includes('FORBIDDEN')) {
      throw new AppError('FORBIDDEN', '수정할 수 없는 댓글입니다.');
    }
    throw new Error(updateError.message);
  }

  const row = { ...(updated as CommentRow), is_edited: true };
  return jsonSuccessResponse(maskComment(row, { viewerUid: auth.uid }));
});

export const DELETE = handleRoute(async (request, context) => {
  const auth = await requireRegisteredAuth(request);
  await applyGlobalRateLimits(request, auth.uid);

  const { id } = await (context as Params).params;
  const supabase = getSupabaseClient();

  const { data: comment, error: loadError } = await supabase
    .from('comments')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (loadError) {
    throw new Error(loadError.message);
  }
  if (!comment) {
    throw new AppError('NOT_FOUND', '댓글을 찾을 수 없습니다.');
  }
  if (comment.user_id !== auth.uid) {
    throw new AppError('FORBIDDEN', '본인 댓글만 삭제할 수 있습니다.');
  }
  if (comment.status !== 'active') {
    throw new AppError('FORBIDDEN', '삭제할 수 없는 댓글입니다.');
  }

  const { data: updated, error: updateError } = await supabase
    .from('comments')
    .update({
      status: 'deleted',
      deleted_by: auth.uid,
      deleted_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('*')
    .single();

  if (updateError) {
    throw new Error(updateError.message);
  }

  return jsonSuccessResponse(
    maskComment(updated as CommentRow, { viewerUid: auth.uid }),
  );
});
