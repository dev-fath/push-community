import { jsonSuccessResponse, AppError } from '@push-community/shared';
import { requireAdminSession } from '@/lib/admin-auth';
import { handleRoute } from '@/lib/http';
import { generateMfaSetup } from '@/lib/mfa';

export const GET = handleRoute(async () => {
  const { admin } = await requireAdminSession();

  if (admin.mfa_enrolled_at) {
    throw new AppError('FORBIDDEN', '이미 MFA가 등록되어 있습니다.');
  }

  const setup = generateMfaSetup(admin.email);
  return jsonSuccessResponse(setup);
});
