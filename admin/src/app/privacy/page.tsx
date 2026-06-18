import { getConfigValue, getSupabaseClient } from '@push-community/shared';

export const dynamic = 'force-dynamic';

export default async function PrivacyPage() {
  const supabase = getSupabaseClient();
  const content = await getConfigValue<string>(
    supabase,
    'privacyContent',
    '<p>개인정보처리방침</p>',
  );
  const html =
    typeof content === 'string'
      ? content.replace(/^"|"$/g, '')
      : String(content);

  return (
    <div className="container">
      <div className="card">
        <h1>개인정보처리방침</h1>
        <div dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </div>
  );
}
