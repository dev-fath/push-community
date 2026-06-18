// Design Ref: §4.0 — Firebase Admin token verify
import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type Auth, type DecodedIdToken } from 'firebase-admin/auth';
import { getMessaging, type Messaging } from 'firebase-admin/messaging';
import { loadFirebaseEnv } from '../config/env';

export type { DecodedIdToken };

let firebaseApp: App | null = null;
let firebaseAuth: Auth | null = null;
let firebaseMessaging: Messaging | null = null;

export function getFirebaseAuth(env: NodeJS.ProcessEnv = process.env): Auth {
  if (!firebaseAuth) {
    if (getApps().length === 0) {
      const cfg = loadFirebaseEnv(env);
      firebaseApp = initializeApp({
        credential: cert({
          projectId: cfg.FIREBASE_PROJECT_ID,
          clientEmail: cfg.FIREBASE_CLIENT_EMAIL,
          privateKey: cfg.FIREBASE_PRIVATE_KEY,
        }),
      });
    }
    firebaseAuth = getAuth(firebaseApp ?? getApps()[0]);
  }
  return firebaseAuth;
}

export function getFirebaseMessaging(
  env: NodeJS.ProcessEnv = process.env,
): Messaging {
  if (!firebaseMessaging) {
    getFirebaseAuth(env);
    firebaseMessaging = getMessaging(getApps()[0]!);
  }
  return firebaseMessaging;
}

export function resetFirebaseAdminForTests(): void {
  firebaseApp = null;
  firebaseAuth = null;
  firebaseMessaging = null;
}

export async function verifyIdToken(
  bearerToken: string,
  env: NodeJS.ProcessEnv = process.env,
): Promise<DecodedIdToken> {
  return getFirebaseAuth(env).verifyIdToken(bearerToken);
}

export function isAnonymousToken(decoded: DecodedIdToken): boolean {
  return decoded.firebase?.sign_in_provider === 'anonymous';
}

export function extractBearerToken(
  authorization: string | null,
): string | null {
  if (!authorization?.startsWith('Bearer ')) {
    return null;
  }
  const token = authorization.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}
