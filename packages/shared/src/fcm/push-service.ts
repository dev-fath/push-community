// Design Ref: §2.5 — push send + token deactivate
import type { SupabaseClient } from '@supabase/supabase-js';
import type { messaging } from 'firebase-admin';
import type { PostRow, PushStats } from '../db/client';
import { AppError } from '../errors/app-error';
import { LIMITS } from '../types/api';
import {
  buildFcmMulticastMessage,
  chunkTokens,
  type FcmMessagePayload,
} from './constants';

export class PushService {
  constructor(
    private readonly supabase: SupabaseClient,
    private readonly messaging: messaging.Messaging,
  ) {}

  async claimPushSend(postId: string): Promise<PostRow> {
    const { data, error } = await this.supabase
      .from('posts')
      .update({ push_sent_at: new Date().toISOString() })
      .eq('id', postId)
      .is('push_sent_at', null)
      .select('*')
      .maybeSingle();

    if (error) {
      throw new Error(`claim push failed: ${error.message}`);
    }

    if (!data) {
      throw new AppError('PUSH_ALREADY_SENT', '이미 푸시가 발송된 게시글입니다.');
    }

    return data as PostRow;
  }

  async loadPushTargets(): Promise<{ token: string; platform: string }[]> {
    const { data, error } = await this.supabase
      .from('fcm_tokens')
      .select('token, platform')
      .eq('active', true)
      .eq('push_consent', true);

    if (error) {
      throw new Error(`load push targets failed: ${error.message}`);
    }

    return data ?? [];
  }

  async sendPostPush(post: PostRow): Promise<PushStats> {
    const targets = await this.loadPushTargets();
    const uniqueTokens = [...new Set(targets.map((t) => t.token))];
    const payload: FcmMessagePayload = {
      title: post.title,
      body: post.body,
      postId: post.id,
    };

    const stats: PushStats = {
      success: 0,
      failure: 0,
      skipped: Math.max(0, targets.length - uniqueTokens.length),
    };

    const failedTokens: string[] = [];

    for (const batch of chunkTokens(uniqueTokens, LIMITS.FCM_BATCH)) {
      if (batch.length === 0) {
        continue;
      }

      const response = await this.messaging.sendEachForMulticast(
        buildFcmMulticastMessage(batch, payload),
      );

      stats.success += response.successCount;
      stats.failure += response.failureCount;

      response.responses.forEach((result, index) => {
        if (!result.success) {
          failedTokens.push(batch[index]!);
        }
      });
    }

    if (failedTokens.length > 0) {
      await this.deactivateTokens(failedTokens);
    }

    await this.supabase
      .from('posts')
      .update({ push_stats: stats })
      .eq('id', post.id);

    return stats;
  }

  async deactivateTokens(tokens: string[]): Promise<void> {
    if (tokens.length === 0) {
      return;
    }

    const { error } = await this.supabase
      .from('fcm_tokens')
      .update({ active: false, updated_at: new Date().toISOString() })
      .in('token', tokens);

    if (error) {
      throw new Error(`deactivate tokens failed: ${error.message}`);
    }
  }
}
