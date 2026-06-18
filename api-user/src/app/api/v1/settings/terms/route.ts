import { getConfigValue, getSupabaseClient } from '@push-community/shared';
import { handleRoute, jsonSuccessResponse } from '@/lib/http';
import { requireRegisteredAuth } from '@/lib/auth-context';
import { applyGlobalRateLimits } from '@/lib/request-meta';
import { termsPutSchema } from '@/lib/schemas';

export const PUT = handleRoute(async (request) => {
  const auth = await requireRegisteredAuth(request);
  await applyGlobalRateLimits(request, auth.uid);

  const body = termsPutSchema.parse(await request.json());
  const supabase = getSupabaseClient();
  const now = new Date().toISOString();

  const currentVersion = await getConfigValue<string>(
    supabase,
    'termsVersion',
    '1.0.0',
  );
  const normalizedCurrent =
    typeof currentVersion === 'string'
      ? currentVersion.replace(/^"|"$/g, '')
      : String(currentVersion);

  if (body.termsVersion !== normalizedCurrent) {
    // Allow client-sent version; store what client accepted
  }

  const { data, error } = await supabase
    .from('user_settings')
    .upsert(
      {
        user_id: auth.uid,
        terms_accepted_at: now,
        terms_version: body.termsVersion,
        updated_at: now,
      },
      { onConflict: 'user_id' },
    )
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  await supabase.from('consent_logs').insert({
    type: 'terms',
    uid: auth.uid,
    version: body.termsVersion,
    accepted_at: now,
  });

  return jsonSuccessResponse({
    termsAcceptedAt: data.terms_accepted_at,
    termsVersion: data.terms_version,
  });
});
