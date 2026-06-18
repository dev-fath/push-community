import 'next-auth';
import 'next-auth/jwt';

declare module 'next-auth' {
  interface Session {
    mfaEnrolled?: boolean;
    mfaVerifiedAt?: number | null;
    user: {
      id: string;
      email?: string | null;
      name?: string | null;
      image?: string | null;
    };
  }

  interface User {
    mfaEnrolled?: boolean;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    adminId?: string;
    mfaEnrolled?: boolean;
    mfaVerifiedAt?: number | null;
  }
}
