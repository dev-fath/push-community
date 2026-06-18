'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function CommentModerationActions({
  commentId,
  status,
}: {
  commentId: string;
  status: string;
}) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function moderate(action: 'hide' | 'delete') {
    setLoading(true);
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/admin/v1/comments/${commentId}/moderate`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(json.error?.message ?? '처리에 실패했습니다.');
      return;
    }
    setMessage(action === 'hide' ? '숨김 처리되었습니다.' : '삭제 처리되었습니다.');
    router.refresh();
  }

  return (
    <div className="stack">
      <div className="row">
        {status === 'active' ? (
          <button type="button" disabled={loading} onClick={() => void moderate('hide')}>
            숨김
          </button>
        ) : null}
        {status !== 'deleted' ? (
          <button
            type="button"
            className="danger"
            disabled={loading}
            onClick={() => void moderate('delete')}
          >
            삭제
          </button>
        ) : null}
      </div>
      {message ? <p className="success">{message}</p> : null}
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
