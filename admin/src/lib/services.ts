// Design Ref: §4.2 — push + admin helpers
import {
  getFirebaseMessaging,
  getSupabaseClient,
  ProfanityService,
  PushService,
  type PostRow,
  type PushStats,
} from '@push-community/shared';

export function createPushService(): PushService {
  return new PushService(getSupabaseClient(), getFirebaseMessaging());
}

export function createProfanityService(): ProfanityService {
  return new ProfanityService(getSupabaseClient());
}

export function mapAdminPost(row: PostRow) {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    status: row.status,
    pushSentAt: row.push_sent_at,
    pushStats: row.push_stats,
    publishedAt: row.published_at,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function sendPostPush(postId: string): Promise<PushStats> {
  const pushService = createPushService();
  const post = await pushService.claimPushSend(postId);
  return pushService.sendPostPush(post);
}

export async function createAndMaybePushPost(input: {
  title: string;
  body: string;
  status: 'published' | 'archived';
  sendPush: boolean;
  adminId: string;
}): Promise<{ post: PostRow; pushStats?: PushStats }> {
  const supabase = getSupabaseClient();
  const profanity = createProfanityService();
  await profanity.assertClean(`${input.title} ${input.body}`);

  const { data, error } = await supabase
    .from('posts')
    .insert({
      title: input.title,
      body: input.body,
      status: input.status,
      created_by: input.adminId,
    })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(`post create failed: ${error?.message ?? 'unknown'}`);
  }

  const post = data as PostRow;
  if (input.sendPush && input.status === 'published') {
    const pushStats = await sendPostPush(post.id);
    const { data: refreshed } = await supabase
      .from('posts')
      .select('*')
      .eq('id', post.id)
      .single();
    return { post: (refreshed as PostRow) ?? post, pushStats };
  }

  return { post };
}
