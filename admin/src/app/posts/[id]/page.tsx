import { getSupabaseClient, type PostRow } from '@push-community/shared';
import { notFound } from 'next/navigation';
import { AdminShell } from '@/components/admin-shell';
import { mapAdminPost } from '@/lib/services';
import { PostDetailActions } from './post-detail-actions';

export const dynamic = 'force-dynamic';

type PageProps = { params: Promise<{ id: string }> };

export default async function PostDetailPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('posts')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(`post load failed: ${error.message}`);
  }
  if (!data) {
    notFound();
  }

  const post = mapAdminPost(data as PostRow);

  return (
    <AdminShell title="게시글 상세">
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div className="card stack" style={{ flex: 1 }}>
          <h2 style={{ margin: 0 }}>{post.title}</h2>
          <p>{post.body}</p>
          <p className="muted">
            상태: {post.status} · 게시일{' '}
            {new Date(post.publishedAt).toLocaleString('ko-KR')}
          </p>
          <PostDetailActions
            postId={post.id}
            status={post.status}
            pushSentAt={post.pushSentAt}
            pushStats={post.pushStats}
          />
        </div>
        <div className="preview-phone">
          <p className="muted">앱 미리보기</p>
          <h3>{post.title}</h3>
          <p>{post.body}</p>
        </div>
      </div>
    </AdminShell>
  );
}
