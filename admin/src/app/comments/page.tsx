import Link from 'next/link';
import { getSupabaseClient, type CommentRow } from '@push-community/shared';
import { AdminShell } from '@/components/admin-shell';

export const dynamic = 'force-dynamic';

type PageProps = {
  searchParams: Promise<{ status?: string }>;
};

export default async function CommentsPage({ searchParams }: PageProps) {
  const { status = 'all' } = await searchParams;
  const supabase = getSupabaseClient();
  let query = supabase
    .from('comments')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);

  if (status !== 'all') {
    query = query.eq('status', status);
  }

  const { data } = await query;
  const comments = (data as CommentRow[] | null) ?? [];

  return (
    <AdminShell title="댓글">
      <div className="row">
        {(['all', 'active', 'hidden', 'deleted'] as const).map((value) => (
          <Link
            key={value}
            href={value === 'all' ? '/comments' : `/comments?status=${value}`}
            className={status === value ? 'btn' : 'btn secondary'}
          >
            {value}
          </Link>
        ))}
      </div>
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>게시글</th>
              <th>사용자</th>
              <th>상태</th>
              <th>신고</th>
              <th>작성일</th>
            </tr>
          </thead>
          <tbody>
            {comments.map((comment) => (
              <tr key={comment.id}>
                <td>
                  <Link href={`/comments/${comment.id}`}>{comment.post_id}</Link>
                </td>
                <td>{comment.user_display_name ?? comment.user_id}</td>
                <td>{comment.status}</td>
                <td>{comment.report_count}</td>
                <td>{new Date(comment.created_at).toLocaleString('ko-KR')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
