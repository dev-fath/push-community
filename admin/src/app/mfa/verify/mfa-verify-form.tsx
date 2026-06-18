'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function MfaVerifyForm() {
  const router = useRouter();
  const { update } = useSession();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const res = await fetch('/api/admin/v1/mfa/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
    const json = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(json.error?.message ?? 'MFA 인증에 실패했습니다.');
      return;
    }

    await update({ mfaVerifiedAt: json.data.mfaVerifiedAt });
    router.push('/dashboard');
    router.refresh();
  }

  return (
    <form className="stack card" onSubmit={onSubmit}>
      <h1 style={{ margin: 0 }}>MFA 인증</h1>
      <p className="muted">TOTP 앱의 6자리 코드를 입력하세요.</p>
      <div className="stack">
        <label htmlFor="code">인증 코드</label>
        <input
          id="code"
          inputMode="numeric"
          pattern="\d{6}"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          required
        />
      </div>
      {error ? <p className="error">{error}</p> : null}
      <button type="submit" disabled={loading}>
        {loading ? '확인 중…' : '인증하기'}
      </button>
    </form>
  );
}
