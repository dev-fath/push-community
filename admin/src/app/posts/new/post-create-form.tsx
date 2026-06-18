'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function PostCreateForm() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [sendPush, setSendPush] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const res = await fetch('/api/admin/v1/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, body, status: 'published', sendPush }),
    });
    const json = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(json.error?.message ?? '게시글 작성에 실패했습니다.');
      return;
    }

    router.push(`/posts/${json.data.post.id}`);
    router.refresh();
  }

  return (
    <form className="stack card" onSubmit={onSubmit}>
      <div className="stack">
        <label htmlFor="title">제목 (최대 40자)</label>
        <input
          id="title"
          maxLength={40}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>
      <div className="stack">
        <label htmlFor="body">본문 (최대 100자)</label>
        <textarea
          id="body"
          maxLength={100}
          rows={4}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required
        />
      </div>
      <label className="row">
        <input
          type="checkbox"
          checked={sendPush}
          onChange={(e) => setSendPush(e.target.checked)}
        />
        푸시 발송 (기본 ON)
      </label>
      <div className="preview-phone">
        <p className="muted">앱 미리보기</p>
        <h3>{title || '제목'}</h3>
        <p>{body || '본문'}</p>
      </div>
      {error ? <p className="error">{error}</p> : null}
      <button type="submit" disabled={loading}>
        {loading ? '발행 중…' : '발행'}
      </button>
    </form>
  );
}
