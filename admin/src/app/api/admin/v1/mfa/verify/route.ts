import { jsonSuccessResponse, AppError } from '@push-community/shared';
import { requireAdminSession } from '@/lib/admin-auth';
import { handleRoute } from '@/lib/http';
import { verifyStoredTotp } from '@/lib/mfa';
import { mfaCodeSchema } from '@/lib/schemas';

export const POST = handleRoute(async (request) => {
  const { admin } = await requireAdminSession();

  if (!admin.mfa_enrolled_at || !admin.mfa_secret) {
    throw new AppError('MFA_REQUIRED', 'MFA 등록이 필요합니다.');
  }

  const body = mfaCodeSchema.parse(await request.json());
  if (!verifyStoredTotp(admin.mfa_secret, body.code)) {
    throw new AppError('VALIDATION_ERROR', '인증 코드가 올바르지 않습니다.');
  }

  const verifiedAt = Date.now();
  return jsonSuccessResponse({ verified: true, mfaVerifiedAt: verifiedAt });
});
