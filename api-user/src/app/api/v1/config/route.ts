import { NextResponse } from 'next/server';
import { loadPublicConfig, getSupabaseClient } from '@push-community/shared';
import { handleRoute, jsonSuccessResponse } from '@/lib/http';
import { applyGlobalRateLimits, getAdminBaseUrl } from '@/lib/request-meta';

export const GET = handleRoute(async (request) => {
  await applyGlobalRateLimits(request);
  const config = await loadPublicConfig(
    getSupabaseClient(),
    getAdminBaseUrl(),
  );
  return jsonSuccessResponse(config);
});
