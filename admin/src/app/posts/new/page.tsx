import { AdminShell } from '@/components/admin-shell';
import { PostCreateForm } from './post-create-form';

export default function NewPostPage() {
  return (
    <AdminShell title="새 게시글">
      <PostCreateForm />
    </AdminShell>
  );
}
