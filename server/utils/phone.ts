export interface NormalizedPhoneResult {
  valid: boolean;
  e164: string;
  reason?: string;
}

const E164_REGEX = /^\+[1-9]\d{6,14}$/;
const INDIA_E164_REGEX = /^\+91[6-9]\d{9}$/;

function sanitizeCountryCode(rawCode?: string): string {
  const digits = String(rawCode || '+91').replace(/\D/g, '');
  if (!digits) return '+91';
  return `+${digits}`;
}

export function normalizePhoneToE164(
  rawPhone: unknown,
  defaultCountryCode = '+91'
): NormalizedPhoneResult {
  if (typeof rawPhone !== 'string') {
    return { valid: false, e164: '', reason: 'Mobile number is required.' };
  }

  let cleaned = rawPhone.trim().replace(/[\s\-().]/g, '');
  if (!cleaned) {
    return { valid: false, e164: '', reason: 'Mobile number is required.' };
  }

  if (cleaned.startsWith('00')) {
    cleaned = `+${cleaned.slice(2)}`;
  }

  const fallbackCc = sanitizeCountryCode(defaultCountryCode);
  let e164 = '';

  if (cleaned.startsWith('+')) {
    if (!/^\+\d+$/.test(cleaned)) {
      return {
        valid: false,
        e164: '',
        reason: 'Please enter a valid mobile number with country code (e.g., +919876543210).',
      };
    }
    e164 = cleaned;
  } else {
    if (!/^\d+$/.test(cleaned)) {
      return {
        valid: false,
        e164: '',
        reason: 'Mobile number can contain only digits and an optional leading + country code.',
      };
    }

    if (fallbackCc === '+91') {
      if (cleaned.length === 11 && cleaned.startsWith('0')) {
        e164 = `+91${cleaned.slice(1)}`;
      } else if (cleaned.length === 12 && cleaned.startsWith('91')) {
        e164 = `+${cleaned}`;
      } else if (cleaned.length === 10) {
        e164 = `+91${cleaned}`;
      } else {
        e164 = `+91${cleaned}`;
      }
    } else {
      const strippedZero = cleaned.startsWith('0') ? cleaned.slice(1) : cleaned;
      const ccDigits = fallbackCc.slice(1);
      if (strippedZero.startsWith(ccDigits) && strippedZero.length >= ccDigits.length + 6) {
        e164 = `+${strippedZero}`;
      } else {
        e164 = `${fallbackCc}${strippedZero}`;
      }
    }
  }

  if (!E164_REGEX.test(e164)) {
    return {
      valid: false,
      e164: '',
      reason: 'Please enter a valid mobile number in international format (e.g., +919876543210).',
    };
  }

  if (e164.startsWith('+91') && !INDIA_E164_REGEX.test(e164)) {
    return {
      valid: false,
      e164: '',
      reason: 'Please enter a valid 10-digit Indian mobile number (starting with 6–9).',
    };
  }

  return { valid: true, e164 };
}

export function looksLikePhoneIdentifier(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.includes('@')) return false;
  if (!/^[+\d][\d\s\-().]{5,24}$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export function maskEmail(email: string): string {
  const clean = String(email || '').trim().toLowerCase();
  const atIdx = clean.indexOf('@');
  if (atIdx <= 0) return '***';
  const local = clean.slice(0, atIdx);
  const domain = clean.slice(atIdx + 1);
  if (local.length <= 2) {
    return `${local[0] || '*'}***@${domain}`;
  }
  return `${local.slice(0, 2)}***${local.slice(-1)}@${domain}`;
}

export function maskPhone(e164: string): string {
  const clean = String(e164 || '').trim();
  if (!clean) return '***';
  if (clean.length <= 4) return '****';
  const prefix = clean.startsWith('+91')
    ? '+91 '
    : clean.startsWith('+')
      ? `${clean.slice(0, Math.min(4, clean.length - 4))} `
      : '';
  const tail = clean.slice(-4);
  const maskedCount = Math.max(4, clean.length - prefix.replace(/\s/g, '').length - 4);
  return `${prefix}${'*'.repeat(maskedCount)}${tail}`;
}
