// Design Ref: §2.4.4 — account deletion (atomic RPC)
import {
  AppError,
  getFirebaseAuth,
  getSupabaseClient,
} from '@push-community/shared';
import { handleRoute } from '@/lib/http';
import { requireRegisteredAuth } from '@/lib/auth-context';
import { applyGlobalRateLimits } from '@/lib/request-meta';

export const DELETE = handleRoute(async (request) => {
  const auth = await requireRegisteredAuth(request);
  await applyGlobalRateLimits(request, auth.uid);

  const supabase = getSupabaseClient();
  const uid = auth.uid;

  const { error } = await supabase.rpc('delete_user_account', {
    p_uid: uid,
  });

  if (error) {
    throw new Error(error.message);
  }

  try {
    await getFirebaseAuth().deleteUser(uid);
  } catch {
    throw new AppError(
      'ACCOUNT_DELETE_PARTIAL',
      '계정 데이터는 삭제되었으나 Firebase 사용자 삭제에 실패했습니다.',
    );
  }

  return new Response(null, { status: 204 });
});
