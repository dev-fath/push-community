import { getConfigValue, getSupabaseClient } from '@push-community/shared';

export const dynamic = 'force-dynamic';

export default async function TermsPage() {
  const supabase = getSupabaseClient();
  const content = await getConfigValue<string>(
    supabase,
    'termsContent',
    '<p>이용약관</p>',
  );
  const html =
    typeof content === 'string'
      ? content.replace(/^"|"$/g, '')
      : String(content);

  return (
    <div className="container">
      <div className="card">
        <h1>이용약관</h1>
        <div dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </div>
  );
}
