import { getSupabaseClient } from '@push-community/shared';
import { handleRoute, jsonSuccessResponse } from '@/lib/http';
import { requireAuth } from '@/lib/auth-context';
import { applyGlobalRateLimits } from '@/lib/request-meta';
import { fcmTokenPutSchema } from '@/lib/schemas';

export const PUT = handleRoute(async (request) => {
  const auth = await requireAuth(request);
  await applyGlobalRateLimits(request, auth.uid);

  const body = fcmTokenPutSchema.parse(await request.json());
  const supabase = getSupabaseClient();
  const now = new Date().toISOString();

  const payload = {
    token: body.token,
    user_id: auth.uid,
    platform: body.platform,
    active: true,
    updated_at: now,
    ...(body.pushConsent !== undefined
      ? {
          push_consent: body.pushConsent,
          push_consent_at: body.pushConsent ? now : null,
        }
      : {}),
  };

  const { data, error } = await supabase
    .from('fcm_tokens')
    .upsert(payload, { onConflict: 'token' })
    .select('id, token, platform, active, push_consent, push_consent_at')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  if (body.pushConsent !== undefined) {
    await supabase.from('consent_logs').insert({
      type: 'push',
      uid: auth.uid,
      version: body.pushConsent ? 'granted' : 'revoked',
      accepted_at: now,
    });
  }

  return jsonSuccessResponse({
    id: data.id,
    token: data.token,
    platform: data.platform,
    active: data.active,
    pushConsent: data.push_consent,
    pushConsentAt: data.push_consent_at,
  });
});
