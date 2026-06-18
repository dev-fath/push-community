import {
  AppError,
  getFirebaseAuth,
  getSupabaseClient,
} from '@push-community/shared';
import { handleRoute, jsonSuccessResponse } from '@/lib/http';
import { requireRegisteredAuth } from '@/lib/auth-context';
import { applyGlobalRateLimits } from '@/lib/request-meta';
import { authMergeSchema } from '@/lib/schemas';

export const POST = handleRoute(async (request) => {
  const auth = await requireRegisteredAuth(request);
  await applyGlobalRateLimits(request, auth.uid);

  const body = authMergeSchema.parse(await request.json());
  const fromUid = body.fromUid;
  const toUid = auth.uid;

  if (fromUid === toUid) {
    throw new AppError('MERGE_SAME_UID', '동일한 사용자는 병합할 수 없습니다.');
  }

  const firebaseAuth = getFirebaseAuth();
  let fromUser;
  try {
    fromUser = await firebaseAuth.getUser(fromUid);
  } catch {
    throw new AppError('MERGE_NOT_ANONYMOUS', '병합 대상 사용자를 찾을 수 없습니다.');
  }

  if (fromUser.providerData.length > 0) {
    throw new AppError('MERGE_NOT_ANONYMOUS', 'Anonymous 계정만 병합할 수 있습니다.');
  }

  if (auth.isAnonymous) {
    throw new AppError('MERGE_TARGET_ANONYMOUS', '로그인 계정으로만 병합할 수 있습니다.');
  }

  const supabase = getSupabaseClient();

  const { data, error } = await supabase.rpc('merge_anonymous_accounts', {
    p_from_uid: fromUid,
    p_to_uid: toUid,
  });

  if (error) {
    const msg = error.message ?? '';
    if (msg.includes('MERGE_ALREADY_DONE')) {
      throw new AppError('MERGE_ALREADY_DONE', '이미 병합된 계정입니다.');
    }
    if (msg.includes('MERGE_SAME_UID')) {
      throw new AppError('MERGE_SAME_UID', '동일한 사용자는 병합할 수 없습니다.');
    }
    throw new Error(error.message);
  }

  return jsonSuccessResponse(data ?? { merged: true, fromUid, toUid });
});
