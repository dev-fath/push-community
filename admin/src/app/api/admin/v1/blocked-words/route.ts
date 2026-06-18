import {
  AppError,
  getSupabaseClient,
  jsonSuccessResponse,
} from '@push-community/shared';
import { requireAdminMfa } from '@/lib/admin-auth';
import { handleRoute } from '@/lib/http';
import { blockedWordSchema } from '@/lib/schemas';

export const GET = handleRoute(async () => {
  await requireAdminMfa();
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('blocked_words')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`blocked words list failed: ${error.message}`);
  }

  return jsonSuccessResponse({
    items: (data ?? []).map((row) => ({
      id: row.id,
      word: row.word,
      createdAt: row.created_at,
    })),
  });
});

export const POST = handleRoute(async (request) => {
  await requireAdminMfa();
  const body = blockedWordSchema.parse(await request.json());
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('blocked_words')
    .insert({ word: body.word.trim() })
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new AppError('VALIDATION_ERROR', '이미 등록된 금칙어입니다.');
    }
    throw new Error(`blocked word create failed: ${error.message}`);
  }

  return jsonSuccessResponse(
    {
      item: {
        id: data.id,
        word: data.word,
        createdAt: data.created_at,
      },
    },
    201,
  );
});
