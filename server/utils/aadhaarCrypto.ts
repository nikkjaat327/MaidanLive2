import crypto from 'crypto';
import {
  decryptObsSecret,
  encryptObsSecret,
  generateScopedToken,
  verifyScopedToken,
} from './obsCrypto.ts';

export interface EncryptedAadhaarPayload {
  last4: string;
  masked: string;
  encrypted: string;
  hash: string;
}

export function normalizeAadhaarDigits(raw: string): string {
  return String(raw || '').replace(/[\s-]+/g, '').trim();
}

export function maskAadhaarNumber(rawOrLast4: string): string {
  const digits = normalizeAadhaarDigits(rawOrLast4);
  if (digits.length >= 4) {
    const last4 = digits.slice(-4);
    return `XXXX-XXXX-${last4}`;
  }
  return 'XXXX-XXXX-XXXX';
}

export function validateAndEncryptAadhaar(rawInput: string): EncryptedAadhaarPayload {
  const digits = normalizeAadhaarDigits(rawInput);
  if (!/^\d{12}$/.test(digits)) {
    throw new Error('Please enter a valid 12-digit Aadhaar number.');
  }
  // Reject trivial all-identical sequences like 000000000000
  if (/^(\d)\1{11}$/.test(digits)) {
    throw new Error('Please enter a valid Aadhaar number.');
  }

  const last4 = digits.slice(-4);
  const masked = `XXXX-XXXX-${last4}`;
  const encrypted = encryptObsSecret(digits);
  const hash = crypto.createHash('sha256').update(`aadhaar:${digits}`).digest('hex');

  return { last4, masked, encrypted, hash };
}

export function decryptAadhaarForAudit(encrypted: string): string {
  if (!encrypted) return '';
  return decryptObsSecret(encrypted);
}

export function createIdentityDocAccessToken(params: {
  fileId: string;
  viewerId: string;
  entityType: string;
  entityId: string;
  ttlSeconds?: number;
}): { token: string; expiresAt: string } {
  const ttl = params.ttlSeconds ?? 180;
  const expiresAtMs = Date.now() + ttl * 1000;
  const payload = JSON.stringify({
    f: params.fileId,
    v: params.viewerId,
    t: params.entityType,
    e: params.entityId,
    exp: expiresAtMs,
  });
  const encodedPayload = Buffer.from(payload, 'utf8').toString('base64url');
  const hmac = crypto
    .createHmac('sha256', process.env.JWT_SECRET?.trim() || 'maidanlive-identity-doc-hmac')
    .update(encodedPayload)
    .digest('base64url');
  return {
    token: `${encodedPayload}.${hmac}`,
    expiresAt: new Date(expiresAtMs).toISOString(),
  };
}

export function verifyIdentityDocAccessToken(
  token: string
): { fileId: string; viewerId: string; entityType: string; entityId: string } | null {
  try {
    const [encodedPayload, sig] = String(token || '').split('.');
    if (!encodedPayload || !sig) return null;
    const expected = crypto
      .createHmac('sha256', process.env.JWT_SECRET?.trim() || 'maidanlive-identity-doc-hmac')
      .update(encodedPayload)
      .digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    if (!parsed?.exp || Date.now() > Number(parsed.exp)) return null;
    return {
      fileId: String(parsed.f || ''),
      viewerId: String(parsed.v || ''),
      entityType: String(parsed.t || ''),
      entityId: String(parsed.e || ''),
    };
  } catch {
    return null;
  }
}

export { generateScopedToken, verifyScopedToken };
