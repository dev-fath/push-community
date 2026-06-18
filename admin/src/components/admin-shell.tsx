import Link from 'next/link';
import { auth } from '@/auth';
import { signOut } from '@/auth';

export function AdminNav() {
  return (
    <nav className="nav">
      <Link href="/dashboard">대시보드</Link>
      <Link href="/posts">게시글</Link>
      <Link href="/comments">댓글</Link>
      <Link href="/blocked-words">금칙어</Link>
    </nav>
  );
}

export async function AdminShell({
  children,
  title,
}: {
  children: React.ReactNode;
  title: string;
}) {
  const session = await auth();

  return (
    <div className="container">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ margin: '0 0 4px' }}>{title}</h1>
          <p className="muted" style={{ margin: 0 }}>
            {session?.user?.email}
          </p>
        </div>
        <form
          action={async () => {
            'use server';
            await signOut({ redirectTo: '/login' });
          }}
        >
          <button type="submit" className="secondary">
            로그아웃
          </button>
        </form>
      </div>
      <AdminNav />
      {children}
    </div>
  );
}
