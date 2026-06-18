'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

interface PostDetailActionsProps {
  postId: string;
  status: 'published' | 'archived';
  pushSentAt: string | null;
  pushStats: { success: number; failure: number; skipped: number } | null;
}

export function PostDetailActions({
  postId,
  status,
  pushSentAt,
  pushStats,
}: PostDetailActionsProps) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<'push' | 'archive' | null>(null);

  async function sendPush() {
    setLoading('push');
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/admin/v1/posts/${postId}/push`, {
      method: 'POST',
    });
    const json = await res.json();
    setLoading(null);
    if (!res.ok) {
      setError(json.error?.message ?? '푸시 발송에 실패했습니다.');
      return;
    }
    setMessage(
      `푸시 완료 — success ${json.data.pushStats.success}, failure ${json.data.pushStats.failure}`,
    );
    router.refresh();
  }

  async function archivePost() {
    setLoading('archive');
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/admin/v1/posts/${postId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'archived' }),
    });
    const json = await res.json();
    setLoading(null);
    if (!res.ok) {
      setError(json.error?.message ?? '보관 처리에 실패했습니다.');
      return;
    }
    setMessage('게시글이 보관되었습니다.');
    router.refresh();
  }

  return (
    <div className="stack">
      <div className="row">
        <button
          type="button"
          onClick={() => void sendPush()}
          disabled={Boolean(pushSentAt) || loading !== null}
        >
          {loading === 'push' ? '발송 중…' : '푸시 발송'}
        </button>
        {status !== 'archived' ? (
          <button
            type="button"
            className="secondary"
            onClick={() => void archivePost()}
            disabled={loading !== null}
          >
            {loading === 'archive' ? '처리 중…' : '보관'}
          </button>
        ) : null}
      </div>
      {pushStats ? (
        <p className="muted">
          push stats — success {pushStats.success}, failure {pushStats.failure},
          skipped {pushStats.skipped}
        </p>
      ) : null}
      {message ? <p className="success">{message}</p> : null}
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
