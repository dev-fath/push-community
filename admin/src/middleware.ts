import NextAuth from 'next-auth';
import { authConfig, isMfaSessionValid } from '@/auth.config';
import { NextResponse } from 'next/server';

const { auth } = NextAuth(authConfig);

const PUBLIC_PATHS = ['/login', '/terms', '/privacy'];
const MFA_PATHS = ['/mfa/enroll', '/mfa/verify'];

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const session = req.auth;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api/auth') ||
    PUBLIC_PATHS.includes(pathname)
  ) {
    return NextResponse.next();
  }

  if (pathname.startsWith('/api/admin/v1/mfa')) {
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: '로그인이 필요합니다.' } },
        { status: 401 },
      );
    }
    return NextResponse.next();
  }

  if (!session?.user?.email) {
    const loginUrl = req.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(loginUrl);
  }

  const mfaEnrolled = session.mfaEnrolled;
  const mfaValid = isMfaSessionValid(session.mfaVerifiedAt);

  if (!mfaEnrolled && !MFA_PATHS.includes(pathname)) {
    const enrollUrl = req.nextUrl.clone();
    enrollUrl.pathname = '/mfa/enroll';
    return NextResponse.redirect(enrollUrl);
  }

  if (mfaEnrolled && !mfaValid && !MFA_PATHS.includes(pathname)) {
    const verifyUrl = req.nextUrl.clone();
    verifyUrl.pathname = '/mfa/verify';
    return NextResponse.redirect(verifyUrl);
  }

  if (
    mfaEnrolled &&
    mfaValid &&
    MFA_PATHS.includes(pathname) &&
    pathname !== '/mfa/verify'
  ) {
    const dashboardUrl = req.nextUrl.clone();
    dashboardUrl.pathname = '/dashboard';
    return NextResponse.redirect(dashboardUrl);
  }

  return NextResponse.next();
});

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
