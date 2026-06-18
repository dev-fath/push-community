// Design Ref: §4.2 — Admin API auth chain
import { AppError, getSupabaseClient } from '@push-community/shared';
import type { Session } from 'next-auth';
import { auth } from '@/auth';
import { isMfaSessionValid } from '@/auth.config';

export interface AdminRow {
  id: string;
  email: string;
  password_hash: string;
  role: string;
  mfa_secret: string | null;
  mfa_enrolled_at: string | null;
  created_at: string;
}

export async function getAdminByEmail(email: string): Promise<AdminRow | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('admins')
    .select('*')
    .eq('email', email.toLowerCase())
    .maybeSingle();

  if (error) {
    throw new Error(`admin lookup failed: ${error.message}`);
  }

  return data as AdminRow | null;
}

export async function requireAdminSession(): Promise<{
  session: Session;
  admin: AdminRow;
}> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    throw new AppError('UNAUTHORIZED', '로그인이 필요합니다.');
  }

  const admin = await getAdminByEmail(email);
  if (!admin) {
    throw new AppError('FORBIDDEN', '관리자 권한이 없습니다.');
  }

  return { session, admin };
}

export async function requireAdminMfa(): Promise<{
  session: Session;
  admin: AdminRow;
}> {
  const { session, admin } = await requireAdminSession();

  if (!admin.mfa_enrolled_at) {
    throw new AppError('MFA_REQUIRED', 'MFA 등록이 필요합니다.');
  }

  if (!isMfaSessionValid(session.mfaVerifiedAt)) {
    throw new AppError('MFA_REQUIRED', 'MFA 인증이 필요합니다.');
  }

  return { session, admin };
}
