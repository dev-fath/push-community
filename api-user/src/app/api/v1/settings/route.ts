import { getConfigValue, getSupabaseClient } from '@push-community/shared';
import { handleRoute, jsonSuccessResponse } from '@/lib/http';
import { requireRegisteredAuth } from '@/lib/auth-context';
import { applyGlobalRateLimits } from '@/lib/request-meta';

export const GET = handleRoute(async (request) => {
  const auth = await requireRegisteredAuth(request);
  await applyGlobalRateLimits(request, auth.uid);

  const supabase = getSupabaseClient();
  const currentVersion = await getConfigValue<string>(
    supabase,
    'termsVersion',
    '1.0.0',
  );
  const normalizedVersion =
    typeof currentVersion === 'string'
      ? currentVersion.replace(/^"|"$/g, '')
      : String(currentVersion);

  const { data, error } = await supabase
    .from('user_settings')
    .select('*')
    .eq('user_id', auth.uid)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return jsonSuccessResponse({
    termsAcceptedAt: data?.terms_accepted_at ?? null,
    termsVersion: data?.terms_version ?? null,
    currentTermsVersion: normalizedVersion,
    termsAccepted: data?.terms_version === normalizedVersion,
  });
});
