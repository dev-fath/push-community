// Design Ref: §4 — app_config helpers
import type { SupabaseClient } from '@supabase/supabase-js';
import type { PublicConfig } from '../types/api';

export async function loadPublicConfig(
  supabase: SupabaseClient,
  adminBaseUrl: string,
): Promise<PublicConfig> {
  const keys = ['termsVersion', 'privacyVersion'];
  const { data, error } = await supabase
    .from('app_config')
    .select('key, value')
    .in('key', keys);

  if (error) {
    throw new Error(`app_config load failed: ${error.message}`);
  }

  const map = new Map((data ?? []).map((row) => [row.key, row.value]));
  const termsVersion = String(map.get('termsVersion') ?? '1.0.0').replace(/^"|"$/g, '');
  const privacyVersion = String(map.get('privacyVersion') ?? '1.0.0').replace(/^"|"$/g, '');

  return {
    termsVersion,
    privacyVersion,
    termsUrl: `${adminBaseUrl.replace(/\/$/, '')}/terms`,
    privacyUrl: `${adminBaseUrl.replace(/\/$/, '')}/privacy`,
  };
}

export async function getConfigValue<T>(
  supabase: SupabaseClient,
  key: string,
  fallback: T,
): Promise<T> {
  const { data, error } = await supabase
    .from('app_config')
    .select('value')
    .eq('key', key)
    .maybeSingle();

  if (error || !data) {
    return fallback;
  }

  return data.value as T;
}
