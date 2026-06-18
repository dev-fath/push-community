// Design Ref: §3.2 — Supabase service role client (server only)
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { loadSupabaseEnv } from '../config/env';

let client: SupabaseClient | null = null;

export function getSupabaseClient(
  env: NodeJS.ProcessEnv = process.env,
): SupabaseClient {
  if (!client) {
    const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = loadSupabaseEnv(env);
    client = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }
  return client;
}

/** Test-only reset */
export function resetSupabaseClientForTests(): void {
  client = null;
}

export type PostStatus = 'published' | 'archived';
export type CommentStatus = 'active' | 'hidden' | 'deleted';
export type PlatformType = 'ios' | 'android';

export interface PushStats {
  success: number;
  failure: number;
  skipped: number;
}

export interface PostRow {
  id: string;
  title: string;
  body: string;
  status: PostStatus;
  push_sent_at: string | null;
  push_stats: PushStats | null;
  published_at: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface CommentRow {
  id: string;
  post_id: string;
  user_id: string;
  user_display_name: string | null;
  content: string;
  status: CommentStatus;
  report_count: number;
  like_count: number;
  deleted_by: string | null;
  deleted_at: string | null;
  hidden_at: string | null;
  hidden_by: string | null;
  created_at: string;
  updated_at: string;
  is_edited?: boolean;
}

export interface FcmTokenRow {
  id: string;
  token: string;
  user_id: string;
  platform: PlatformType;
  active: boolean;
  push_consent: boolean;
  push_consent_at: string | null;
}

export interface AppConfigRow {
  key: string;
  value: unknown;
}
