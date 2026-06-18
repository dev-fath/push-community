// Design Ref: §4.2 — Edge-safe Auth.js config (middleware)
import type { NextAuthConfig } from 'next-auth';

export const MFA_TTL_MS = 12 * 60 * 60 * 1000;

export const authConfig: NextAuthConfig = {
  pages: {
    signIn: '/login',
  },
  session: {
    strategy: 'jwt',
    maxAge: MFA_TTL_MS / 1000,
  },
  providers: [],
  callbacks: {
    jwt({ token, user, trigger, session }) {
      if (user) {
        token.adminId = user.id;
        token.email = user.email;
        token.mfaEnrolled = user.mfaEnrolled ?? false;
        token.mfaVerifiedAt = null;
      }

      if (trigger === 'update' && session) {
        if (typeof session.mfaVerifiedAt === 'number') {
          token.mfaVerifiedAt = session.mfaVerifiedAt;
        }
        if (typeof session.mfaEnrolled === 'boolean') {
          token.mfaEnrolled = session.mfaEnrolled;
        }
      }

      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.adminId as string;
        session.user.email = token.email as string;
      }
      session.mfaEnrolled = Boolean(token.mfaEnrolled);
      session.mfaVerifiedAt =
        typeof token.mfaVerifiedAt === 'number' ? token.mfaVerifiedAt : null;
      return session;
    },
    authorized({ auth, request }) {
      const { pathname } = request.nextUrl;
      const isPublic =
        pathname === '/login' ||
        pathname === '/terms' ||
        pathname === '/privacy' ||
        pathname.startsWith('/api/auth');

      if (isPublic) {
        return true;
      }

      return Boolean(auth?.user?.email);
    },
  },
};

export function isMfaSessionValid(
  mfaVerifiedAt: number | null | undefined,
): boolean {
  if (!mfaVerifiedAt) {
    return false;
  }
  return Date.now() - mfaVerifiedAt < MFA_TTL_MS;
}
