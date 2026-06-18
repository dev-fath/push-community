import { getSupabaseClient } from '@push-community/shared';
import { handleRoute, jsonSuccessResponse } from '@/lib/http';
import { requireAuth } from '@/lib/auth-context';
import { applyGlobalRateLimits } from '@/lib/request-meta';
import { fcmConsentPatchSchema } from '@/lib/schemas';

export const PATCH = handleRoute(async (request) => {
  const auth = await requireAuth(request);
  await applyGlobalRateLimits(request, auth.uid);

  const body = fcmConsentPatchSchema.parse(await request.json());
  const supabase = getSupabaseClient();
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from('fcm_tokens')
    .update({
      push_consent: body.pushConsent,
      push_consent_at: body.pushConsent ? now : null,
      updated_at: now,
    })
    .eq('user_id', auth.uid)
    .select('push_consent, push_consent_at')
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  await supabase.from('consent_logs').insert({
    type: 'push',
    uid: auth.uid,
    version: body.version,
    accepted_at: now,
  });

  return jsonSuccessResponse({
    pushConsent: data?.push_consent ?? body.pushConsent,
    pushConsentAt: data?.push_consent_at ?? (body.pushConsent ? now : null),
  });
});
