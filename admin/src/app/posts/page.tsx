import Link from 'next/link';
import { getSupabaseClient, type PostRow } from '@push-community/shared';
import { AdminShell } from '@/components/admin-shell';
import { mapAdminPost } from '@/lib/services';

export const dynamic = 'force-dynamic';

export default async function PostsPage() {
  const supabase = getSupabaseClient();
  const { data } = await supabase
    .from('posts')
    .select('*')
    .order('published_at', { ascending: false })
    .limit(50);

  const posts = (data as PostRow[] | null)?.map(mapAdminPost) ?? [];

  return (
    <AdminShell title="게시글">
      <p>
        <Link href="/posts/new" className="btn">
          새 게시글
        </Link>
      </p>
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>제목</th>
              <th>상태</th>
              <th>푸시</th>
              <th>게시일</th>
            </tr>
          </thead>
          <tbody>
            {posts.map((post) => (
              <tr key={post.id}>
                <td>
                  <Link href={`/posts/${post.id}`}>{post.title}</Link>
                </td>
                <td>{post.status}</td>
                <td>{post.pushSentAt ? '발송됨' : '미발송'}</td>
                <td>{new Date(post.publishedAt).toLocaleString('ko-KR')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
