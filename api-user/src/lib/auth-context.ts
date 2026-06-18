// Design Ref: §4.0 — Firebase Bearer resolution
import {
  AppError,
  extractBearerToken,
  isAnonymousToken,
  verifyIdToken,
  type DecodedIdToken,
} from '@push-community/shared';

export interface AuthContext {
  uid?: string;
  isAnonymous: boolean;
  decoded?: DecodedIdToken;
}

export async function resolveOptionalAuth(
  request: Request,
): Promise<AuthContext> {
  const token = extractBearerToken(request.headers.get('authorization'));
  if (!token) {
    return { isAnonymous: true };
  }

  try {
    const decoded = await verifyIdToken(token);
    return {
      uid: decoded.uid,
      isAnonymous: isAnonymousToken(decoded),
      decoded,
    };
  } catch {
    return { isAnonymous: true };
  }
}

export async function requireAuth(request: Request): Promise<
  AuthContext & { uid: string; decoded: DecodedIdToken }
> {
  const token = extractBearerToken(request.headers.get('authorization'));
  if (!token) {
    throw new AppError('UNAUTHORIZED', '인증이 필요합니다.');
  }

  try {
    const decoded = await verifyIdToken(token);
    return {
      uid: decoded.uid,
      isAnonymous: isAnonymousToken(decoded),
      decoded,
    };
  } catch {
    throw new AppError('UNAUTHORIZED', '유효하지 않은 인증 토큰입니다.');
  }
}

export async function requireRegisteredAuth(request: Request): Promise<
  AuthContext & { uid: string; decoded: DecodedIdToken }
> {
  const auth = await requireAuth(request);
  if (auth.isAnonymous) {
    throw new AppError('UNAUTHORIZED', '로그인이 필요합니다.');
  }
  return auth as AuthContext & { uid: string; decoded: DecodedIdToken };
}
