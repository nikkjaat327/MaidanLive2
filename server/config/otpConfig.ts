export interface OtpRuntimeConfig {
  emailOtpEnabled: boolean;
  mobileOtpEnabled: boolean;
  resendApiKey: string;
  mailFrom: string;
  twoFactorApiKey: string;
  otpExpiryMinutes: number;
  otpResendCooldownSeconds: number;
  otpMaxAttempts: number;
  defaultCountryCode: string;
}

function parseEnvBoolean(raw: string | undefined, fallback = false): boolean {
  if (typeof raw !== 'string') return fallback;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
  if (normalized === 'false' || normalized === '0' || normalized === 'no' || normalized === '') {
    return false;
  }
  return fallback;
}

function parsePositiveInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(num)));
}

export function getOtpConfig(): OtpRuntimeConfig {
  return {
    emailOtpEnabled: parseEnvBoolean(process.env.EMAIL_OTP_ENABLED, false),
    mobileOtpEnabled: parseEnvBoolean(process.env.MOBILE_OTP_ENABLED, false),
    resendApiKey: (process.env.RESEND_API_KEY || '').trim(),
    mailFrom: (process.env.MAIL_FROM || '').trim() || 'MaidanLive <noreply@yourdomain.com>',
    twoFactorApiKey: (process.env.TWOFACTOR_API_KEY || '').trim(),
    otpExpiryMinutes: parsePositiveInt(process.env.OTP_EXPIRY_MINUTES, 5, 1, 60),
    otpResendCooldownSeconds: parsePositiveInt(
      process.env.OTP_RESEND_COOLDOWN_SECONDS,
      60,
      5,
      600
    ),
    otpMaxAttempts: parsePositiveInt(process.env.OTP_MAX_ATTEMPTS, 5, 1, 20),
    defaultCountryCode: '+91',
  };
}

export function validateEnabledOtpProviders(config: OtpRuntimeConfig): {
  ok: boolean;
  statusCode?: number;
  message?: string;
  code?: string;
} {
  if (config.emailOtpEnabled && !config.resendApiKey) {
    return {
      ok: false,
      statusCode: 503,
      code: 'EMAIL_OTP_MISCONFIGURED',
      message:
        'Email OTP verification is enabled on the server, but RESEND_API_KEY is missing. Contact support or configure the server environment.',
    };
  }
  if (config.mobileOtpEnabled && !config.twoFactorApiKey) {
    return {
      ok: false,
      statusCode: 503,
      code: 'MOBILE_OTP_MISCONFIGURED',
      message:
        'Mobile OTP verification is enabled on the server, but TWOFACTOR_API_KEY is missing. Contact support or configure the server environment.',
    };
  }
  return { ok: true };
}

export function getPublicOtpCapabilities(config: OtpRuntimeConfig = getOtpConfig()) {
  const providerCheck = validateEnabledOtpProviders(config);
  return {
    emailOtpEnabled: config.emailOtpEnabled,
    mobileOtpEnabled: config.mobileOtpEnabled,
    otpExpiryMinutes: config.otpExpiryMinutes,
    otpResendCooldownSeconds: config.otpResendCooldownSeconds,
    otpMaxAttempts: config.otpMaxAttempts,
    defaultCountryCode: config.defaultCountryCode,
    providersConfigured: providerCheck.ok,
    configurationError: providerCheck.ok ? null : providerCheck.message || null,
  };
}
