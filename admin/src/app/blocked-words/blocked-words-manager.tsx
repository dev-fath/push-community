'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

interface BlockedWordItem {
  id: string;
  word: string;
  createdAt: string;
}

export function BlockedWordsManager() {
  const router = useRouter();
  const [items, setItems] = useState<BlockedWordItem[]>([]);
  const [word, setWord] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function loadItems() {
    const res = await fetch('/api/admin/v1/blocked-words');
    const json = await res.json();
    if (res.ok) {
      setItems(json.data.items);
    }
  }

  useEffect(() => {
    void loadItems();
  }, []);

  async function addWord(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch('/api/admin/v1/blocked-words', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ word }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(json.error?.message ?? '등록에 실패했습니다.');
      return;
    }
    setWord('');
    await loadItems();
    router.refresh();
  }

  async function removeWord(id: string) {
    setError(null);
    const res = await fetch(`/api/admin/v1/blocked-words/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const json = await res.json();
      setError(json.error?.message ?? '삭제에 실패했습니다.');
      return;
    }
    await loadItems();
    router.refresh();
  }

  return (
    <div className="stack">
      <form className="card row" onSubmit={addWord}>
        <input
          placeholder="금칙어 (2자 이상)"
          value={word}
          onChange={(e) => setWord(e.target.value)}
          minLength={2}
          required
        />
        <button type="submit" disabled={loading}>
          추가
        </button>
      </form>
      {error ? <p className="error">{error}</p> : null}
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>단어</th>
              <th>등록일</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>{item.word}</td>
                <td>{new Date(item.createdAt).toLocaleString('ko-KR')}</td>
                <td>
                  <button
                    type="button"
                    className="danger"
                    onClick={() => void removeWord(item.id)}
                  >
                    삭제
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
