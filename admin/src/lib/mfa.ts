// Design Ref: §4.2 — TOTP helpers
import { authenticator } from 'otplib';
import { decryptSecret } from './mfa-crypto';

authenticator.options = { window: 1 };

export function generateMfaSetup(email: string) {
  const secret = authenticator.generateSecret();
  const otpauthUrl = authenticator.keyuri(
    email,
    'Push Community Admin',
    secret,
  );
  return { secret, otpauthUrl };
}

export function verifyTotpCode(secret: string, code: string): boolean {
  return authenticator.verify({ token: code, secret });
}

export function verifyStoredTotp(
  encryptedSecret: string,
  code: string,
): boolean {
  const secret = decryptSecret(encryptedSecret);
  return verifyTotpCode(secret, code);
}
