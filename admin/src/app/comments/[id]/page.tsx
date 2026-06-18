import { getSupabaseClient, type CommentRow } from '@push-community/shared';
import { notFound } from 'next/navigation';
import { AdminShell } from '@/components/admin-shell';
import { CommentModerationActions } from './comment-moderation-actions';

export const dynamic = 'force-dynamic';

type PageProps = { params: Promise<{ id: string }> };

export default async function CommentDetailPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = getSupabaseClient();

  const { data: comment } = await supabase
    .from('comments')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (!comment) {
    notFound();
  }

  const row = comment as CommentRow;
  const { data: history } = await supabase
    .from('comment_edit_history')
    .select('*')
    .eq('comment_id', id)
    .order('edited_at', { ascending: true });

  return (
    <AdminShell title="댓글 상세">
      <div className="card stack">
        <p className="muted">원문 (Admin only)</p>
        <p>{row.content}</p>
        <p className="muted">
          {row.user_display_name ?? row.user_id} · {row.status} · 신고{' '}
          {row.report_count}
        </p>
        <CommentModerationActions commentId={row.id} status={row.status} />
      </div>
      <div className="card stack" style={{ marginTop: 16 }}>
        <h3 style={{ margin: 0 }}>수정 이력</h3>
        {(history ?? []).length === 0 ? (
          <p className="muted">수정 이력 없음</p>
        ) : (
          <ul>
            {(history ?? []).map((item) => (
              <li key={item.id}>
                <p className="muted">
                  {new Date(item.edited_at).toLocaleString('ko-KR')}
                </p>
                <p>
                  <strong>before:</strong> {item.content_before}
                </p>
                <p>
                  <strong>after:</strong> {item.content_after}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AdminShell>
  );
}
