import { jsonSuccessResponse } from '@push-community/shared';
import { requireAdminMfa } from '@/lib/admin-auth';
import { handleRoute } from '@/lib/http';
import { sendPostPush } from '@/lib/services';

type RouteContext = { params: Promise<{ id: string }> };

export const POST = handleRoute(async (_request, context) => {
  await requireAdminMfa();
  const { id } = await (context as RouteContext).params;
  const pushStats = await sendPostPush(id);
  return jsonSuccessResponse({ pushStats });
});
