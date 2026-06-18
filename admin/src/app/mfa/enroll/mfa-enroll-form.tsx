'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export function MfaEnrollForm() {
  const router = useRouter();
  const { update } = useSession();
  const [secret, setSecret] = useState<string | null>(null);
  const [otpauthUrl, setOtpauthUrl] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadSetup() {
      const res = await fetch('/api/admin/v1/mfa/setup');
      const json = await res.json();
      if (!res.ok) {
        setError(json.error?.message ?? 'MFA 설정을 불러오지 못했습니다.');
        return;
      }
      setSecret(json.data.secret);
      setOtpauthUrl(json.data.otpauthUrl);
    }
    void loadSetup();
  }, []);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!secret) {
      return;
    }
    setLoading(true);
    setError(null);

    const res = await fetch('/api/admin/v1/mfa/enroll', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, code }),
    });
    const json = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(json.error?.message ?? 'MFA 등록에 실패했습니다.');
      return;
    }

    await update({ mfaEnrolled: true, mfaVerifiedAt: json.data.mfaVerifiedAt });
    router.push('/dashboard');
    router.refresh();
  }

  return (
    <form className="stack card" onSubmit={onSubmit}>
      <h1 style={{ margin: 0 }}>MFA 등록</h1>
      <p className="muted">
        Google Authenticator 등 TOTP 앱으로 QR/시크릿을 등록한 뒤 6자리 코드를
        입력하세요.
      </p>
      {secret ? (
        <div className="stack">
          <p className="muted">시크릿 키</p>
          <code>{secret}</code>
          {otpauthUrl ? (
            <a href={otpauthUrl} target="_blank" rel="noreferrer">
              otpauth 링크 열기
            </a>
          ) : null}
        </div>
      ) : null}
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
      <button type="submit" disabled={loading || !secret}>
        {loading ? '등록 중…' : 'MFA 등록 완료'}
      </button>
    </form>
  );
}
