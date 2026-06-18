import Link from 'next/link';
import { getSupabaseClient } from '@push-community/shared';
import { AdminShell } from '@/components/admin-shell';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const supabase = getSupabaseClient();
  const [{ count: publishedCount }, { count: archivedCount }, { count: commentCount }] =
    await Promise.all([
      supabase
        .from('posts')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'published'),
      supabase
        .from('posts')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'archived'),
      supabase.from('comments').select('*', { count: 'exact', head: true }),
    ]);

  return (
    <AdminShell title="대시보드">
      <div className="row">
        <div className="card" style={{ flex: 1, minWidth: 180 }}>
          <p className="muted">게시 중</p>
          <h2 style={{ margin: 0 }}>{publishedCount ?? 0}</h2>
        </div>
        <div className="card" style={{ flex: 1, minWidth: 180 }}>
          <p className="muted">보관됨</p>
          <h2 style={{ margin: 0 }}>{archivedCount ?? 0}</h2>
        </div>
        <div className="card" style={{ flex: 1, minWidth: 180 }}>
          <p className="muted">댓글</p>
          <h2 style={{ margin: 0 }}>{commentCount ?? 0}</h2>
        </div>
      </div>
      <p style={{ marginTop: 20 }}>
        <Link href="/posts/new">새 게시글 작성</Link>
      </p>
    </AdminShell>
  );
}
