import { AdminShell } from '@/components/admin-shell';
import { BlockedWordsManager } from './blocked-words-manager';

export default function BlockedWordsPage() {
  return (
    <AdminShell title="금칙어">
      <BlockedWordsManager />
    </AdminShell>
  );
}
