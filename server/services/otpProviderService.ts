import crypto from 'crypto';
import type { OtpRuntimeConfig } from '../config/otpConfig.ts';

export class OtpProviderError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, statusCode = 502, code = 'OTP_PROVIDER_ERROR') {
    super(message);
    this.name = 'OtpProviderError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function generateNumericOtp(digits = 6): string {
  const min = Math.pow(10, digits - 1);
  const max = Math.pow(10, digits);
  return String(crypto.randomInt(min, max));
}

export function hashOtpCode(pendingId: string, otp: string, secret: string): string {
  return crypto
    .createHmac('sha256', secret)
    .update(`${String(pendingId)}:${String(otp).trim()}`)
    .digest('hex');
}

export function verifyOtpHashConstantTime(expectedHash: string, candidateHash: string): boolean {
  if (!expectedHash || !candidateHash) return false;
  const a = Buffer.from(expectedHash, 'hex');
  const b = Buffer.from(candidateHash, 'hex');
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function sendEmailOtpViaResend(params: {
  config: OtpRuntimeConfig;
  toEmail: string;
  recipientName: string;
  otp: string;
}): Promise<{ id?: string }> {
  const { config, toEmail, recipientName, otp } = params;
  if (!config.resendApiKey) {
    throw new OtpProviderError(
      'Email OTP verification is enabled on the server, but RESEND_API_KEY is missing.',
      503,
      'EMAIL_OTP_MISCONFIGURED'
    );
  }

  const safeName = escapeHtml(recipientName || 'Player');
  const safeOtp = escapeHtml(otp);
  const expiryMins = config.otpExpiryMinutes;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; color: #0f172a; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px;">
      <div style="margin-bottom: 16px;">
        <span style="display: inline-block; font-weight: 800; font-size: 20px; color: #ea580c; letter-spacing: -0.02em;">MaidanLive</span>
      </div>
      <h1 style="font-size: 18px; font-weight: 700; margin: 0 0 8px 0; color: #0f172a;">Verify your email address</h1>
      <p style="font-size: 14px; line-height: 1.6; color: #475569; margin: 0 0 18px 0;">
        Hi ${safeName}, use the verification code below to finish creating your MaidanLive account.
      </p>
      <div style="background: #fff7ed; border: 1px solid #fed7aa; border-radius: 10px; padding: 16px; text-align: center; margin-bottom: 18px;">
        <span style="font-family: 'JetBrains Mono', ui-monospace, monospace; font-size: 28px; font-weight: 800; letter-spacing: 0.22em; color: #c2410c;">${safeOtp}</span>
      </div>
      <p style="font-size: 13px; line-height: 1.5; color: #64748b; margin: 0;">
        This code expires in <strong>${expiryMins} minute${expiryMins === 1 ? '' : 's'}</strong>. If you did not request this code, you can safely ignore this email.
      </p>
    </div>
  `.trim();

  const text = `Hi ${recipientName || 'Player'},\n\nYour MaidanLive email verification code is: ${otp}\n\nThis code expires in ${expiryMins} minute${expiryMins === 1 ? '' : 's'}. If you did not request this, ignore this email.`;

  let response: Response;
  try {
    response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.resendApiKey}`,
        'User-Agent': 'MaidanLive/1.0',
      },
      body: JSON.stringify({
        from: config.mailFrom,
        to: [toEmail],
        subject: `${otp} is your MaidanLive verification code`,
        html,
        text,
      }),
      signal: AbortSignal.timeout(12_000),
    });
  } catch (err: any) {
    console.error('[OTP][Resend] Network error while sending email OTP:', err?.message || err);
    throw new OtpProviderError(
      'Unable to reach email verification service right now. Please try again in a moment.',
      503,
      'EMAIL_PROVIDER_UNAVAILABLE'
    );
  }

  let body: any = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    const providerMsg =
      typeof body?.message === 'string' && body.message.trim()
        ? body.message.trim()
        : `HTTP ${response.status}`;
    console.error('[OTP][Resend] Send rejected:', response.status, providerMsg);
    throw new OtpProviderError(
      'Could not send verification email right now. Please verify your email address or try again shortly.',
      response.status >= 500 ? 503 : 502,
      'EMAIL_SEND_FAILED'
    );
  }

  return { id: typeof body?.id === 'string' ? body.id : undefined };
}

export async function sendMobileOtpViaTwoFactor(params: {
  config: OtpRuntimeConfig;
  e164Phone: string;
}): Promise<{ sessionId: string }> {
  const { config, e164Phone } = params;
  if (!config.twoFactorApiKey) {
    throw new OtpProviderError(
      'Mobile OTP verification is enabled on the server, but TWOFACTOR_API_KEY is missing.',
      503,
      'MOBILE_OTP_MISCONFIGURED'
    );
  }

  const endpoint = `https://2factor.in/API/V1/${encodeURIComponent(
    config.twoFactorApiKey
  )}/SMS/${encodeURIComponent(e164Phone)}/AUTOGEN`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(12_000),
    });
  } catch (err: any) {
    console.error('[OTP][2Factor] Network error while sending SMS OTP:', err?.message || err);
    throw new OtpProviderError(
      'Unable to reach SMS verification service right now. Please try again in a moment.',
      503,
      'MOBILE_PROVIDER_UNAVAILABLE'
    );
  }

  let body: any = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  const statusText = String(body?.Status || '').trim().toLowerCase();
  const sessionId = typeof body?.Details === 'string' ? body.Details.trim() : '';

  if (!response.ok || statusText !== 'success' || !sessionId) {
    console.error(
      '[OTP][2Factor] Send SMS failed:',
      response.status,
      body?.Status || 'Unknown',
      body?.Details || ''
    );
    throw new OtpProviderError(
      'Could not send SMS verification code right now. Please check your mobile number and try again.',
      response.status >= 500 ? 503 : 502,
      'MOBILE_SEND_FAILED'
    );
  }

  return { sessionId };
}

export async function verifyMobileOtpViaTwoFactor(params: {
  config: OtpRuntimeConfig;
  sessionId: string;
  otp: string;
}): Promise<{ matched: boolean; expired?: boolean; detail?: string }> {
  const { config, sessionId, otp } = params;
  if (!config.twoFactorApiKey) {
    throw new OtpProviderError(
      'Mobile OTP verification is enabled on the server, but TWOFACTOR_API_KEY is missing.',
      503,
      'MOBILE_OTP_MISCONFIGURED'
    );
  }

  const cleanOtp = String(otp || '').trim();
  if (!sessionId || !cleanOtp) {
    return { matched: false, detail: 'Invalid verification code.' };
  }

  const endpoint = `https://2factor.in/API/V1/${encodeURIComponent(
    config.twoFactorApiKey
  )}/SMS/VERIFY/${encodeURIComponent(sessionId)}/${encodeURIComponent(cleanOtp)}`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(12_000),
    });
  } catch (err: any) {
    console.error('[OTP][2Factor] Network error while verifying SMS OTP:', err?.message || err);
    throw new OtpProviderError(
      'Unable to reach SMS verification service right now. Please try again in a moment.',
      503,
      'MOBILE_PROVIDER_UNAVAILABLE'
    );
  }

  let body: any = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  const statusText = String(body?.Status || '').trim().toLowerCase();
  const detailsText = String(body?.Details || '').trim();

  if (response.ok && statusText === 'success' && /matched/i.test(detailsText)) {
    return { matched: true, detail: detailsText };
  }

  if (/expired/i.test(detailsText)) {
    return { matched: false, expired: true, detail: detailsText };
  }

  if (response.status >= 500) {
    throw new OtpProviderError(
      'SMS verification service is temporarily unavailable. Please try again.',
      503,
      'MOBILE_PROVIDER_UNAVAILABLE'
    );
  }

  return { matched: false, detail: detailsText || 'OTP Mismatch' };
}
