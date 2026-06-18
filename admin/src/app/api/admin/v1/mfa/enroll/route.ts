import { AppError, getSupabaseClient, jsonSuccessResponse } from '@push-community/shared';
import { requireAdminSession } from '@/lib/admin-auth';
import { handleRoute } from '@/lib/http';
import { encryptSecret } from '@/lib/mfa-crypto';
import { verifyTotpCode } from '@/lib/mfa';
import { mfaEnrollSchema } from '@/lib/schemas';

export const POST = handleRoute(async (request) => {
  const { admin } = await requireAdminSession();

  if (admin.mfa_enrolled_at) {
    throw new AppError('FORBIDDEN', '이미 MFA가 등록되어 있습니다.');
  }

  const body = mfaEnrollSchema.parse(await request.json());
  if (!verifyTotpCode(body.secret, body.code)) {
    throw new AppError('VALIDATION_ERROR', '인증 코드가 올바르지 않습니다.');
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('admins')
    .update({
      mfa_secret: encryptSecret(body.secret),
      mfa_enrolled_at: new Date().toISOString(),
    })
    .eq('id', admin.id);

  if (error) {
    throw new Error(`mfa enroll failed: ${error.message}`);
  }

  const verifiedAt = Date.now();
  return jsonSuccessResponse({ enrolled: true, mfaVerifiedAt: verifiedAt });
});
