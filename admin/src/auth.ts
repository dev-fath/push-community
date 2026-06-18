// Design Ref: §4.2 — Auth.js Credentials + MFA session
import { getSupabaseClient } from '@push-community/shared/db/client';
import bcrypt from 'bcryptjs';
import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { authConfig } from './auth.config';

export { MFA_TTL_MS, isMfaSessionValid } from './auth.config';

export const { handlers, auth, signIn, signOut, unstable_update } = NextAuth({
  ...authConfig,
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      authorize: async (credentials) => {
        const email = credentials?.email;
        const password = credentials?.password;
        if (
          typeof email !== 'string' ||
          typeof password !== 'string' ||
          !email ||
          !password
        ) {
          return null;
        }

        const supabase = getSupabaseClient();
        const { data: admin, error } = await supabase
          .from('admins')
          .select('id, email, password_hash, mfa_enrolled_at')
          .eq('email', email.toLowerCase())
          .maybeSingle();

        if (error || !admin) {
          return null;
        }

        const valid = await bcrypt.compare(password, admin.password_hash);
        if (!valid) {
          return null;
        }

        return {
          id: admin.id,
          email: admin.email,
          mfaEnrolled: Boolean(admin.mfa_enrolled_at),
        };
      },
    }),
  ],
});
