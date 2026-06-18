import { AppError, getConfigValue, getSupabaseClient } from '@push-community/shared';

export async function assertTermsAccepted(userId: string): Promise<void> {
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
    .select('terms_version')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data || data.terms_version !== normalizedVersion) {
    throw new AppError('TERMS_REQUIRED', '약관 동의가 필요합니다.');
  }
}
