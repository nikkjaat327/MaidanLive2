import { sanitizeImageUrl, sanitizeText } from './sanitize.ts';
import {
  resolveEffectiveTournamentStatus,
  type TournamentLifecycleStatus,
} from '../../src/utils/tournamentStatus.ts';

export const NON_PUBLIC_APPROVAL_STATUSES = new Set([
  'PENDING_VERIFICATION',
  'UNDER_REVIEW',
  'REJECTED',
]);

export function isTournamentPubliclyVisible(t: any): boolean {
  if (!t) return false;
  if (t.isPublished === false) return false;
  if (NON_PUBLIC_APPROVAL_STATUSES.has(String(t.approvalStatus || 'APPROVED'))) {
    return false;
  }
  return true;
}

function extractRefId(val: any): string {
  if (!val) return '';
  if (typeof val === 'object' && val._id) return String(val._id);
  return String(val);
}

export function isTournamentPublisher(
  user: { _id?: any; id?: any } | null | undefined,
  tournament: { applicantUserId?: any; createdBy?: any } | null | undefined
): boolean {
  if (!user || !tournament) return false;
  const uid = user._id ? String(user._id) : user.id ? String(user.id) : '';
  if (!uid) return false;
  const applicantId = extractRefId(tournament.applicantUserId);
  const createdById = extractRefId(tournament.createdBy);
  return Boolean((applicantId && applicantId === uid) || (createdById && createdById === uid));
}

export function sanitizeTournamentGalleryImages(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    const rawUrl = typeof item === 'string' ? item : (item as any)?.url;
    const clean = sanitizeImageUrl(rawUrl);
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= 3) break;
  }
  return out;
}

export function sanitizeTournamentPrizes(raw: unknown) {
  if (raw === undefined) return undefined;
  if (!raw || typeof raw !== 'object') return {};
  const src = raw as Record<string, any>;
  const out: Record<string, { amount: string; label: string }> = {};
  for (const key of ['first', 'second', 'third'] as const) {
    const tier = src[key];
    if (!tier || typeof tier !== 'object') continue;
    const amount = sanitizeText(tier.amount, 80);
    const label = sanitizeText(tier.label, 120);
    if (amount || label) {
      out[key] = { amount, label };
    }
  }
  return out;
}

export function sanitizeCustomAwardFields(
  raw: unknown
): Array<{ id: string; label: string; value: string }> | undefined {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw)) return [];
  const out: Array<{ id: string; label: string; value: string }> = [];
  for (let i = 0; i < raw.length && out.length < 30; i++) {
    const f = raw[i];
    if (!f || typeof f !== 'object') continue;
    const label = sanitizeText((f as any).label, 100);
    const value = sanitizeText((f as any).value, 240);
    if (!label) continue;
    out.push({
      id: sanitizeText((f as any).id, 60) || `custom-${Date.now()}-${i}`,
      label,
      value,
    });
  }
  return out;
}

export function stripPrivateTournamentFields(t: any) {
  if (!t || typeof t !== 'object') return t;
  const clone = { ...t };
  const applicantId = extractRefId(clone.applicantUserId);
  const createdById = extractRefId(clone.createdBy);
  clone.applicantUserId = applicantId || null;
  if (createdById) {
    clone.createdBy = createdById;
  }
  clone.publisherUserId = applicantId || createdById || null;
  delete clone.applicantEmail;
  delete clone.applicantPhone;
  delete clone.aadhaarDocFileId;
  delete clone.aadhaarDocMeta;
  delete clone.aadhaarDriveLink;
  delete clone.creationFeeProofFileId;
  delete clone.creationFeeProofMeta;
  delete clone.creationFeeProofLink;
  delete clone.creationFeePaymentRef;
  delete clone.lastUpdatedFields;
  delete clone.hasUnverifiedUpdates;
  delete clone.lastUpdatedAt;
  delete clone.pendingUpdates;
  return clone;
}

export function resolveTournamentPaymentInput(body: any, existing?: any): {
  error?: string;
  paymentMode: 'NONE' | 'ENTRY_FEE' | 'SECURITY_DEPOSIT';
  registrationFee: number;
  securityDepositAmount: number;
  refundPolicy: string;
  paymentInstructions: string;
} {
  const hasExplicitMode = ['NONE', 'ENTRY_FEE', 'SECURITY_DEPOSIT'].includes(body.paymentMode);
  let paymentMode: 'NONE' | 'ENTRY_FEE' | 'SECURITY_DEPOSIT' = hasExplicitMode
    ? body.paymentMode
    : existing?.paymentMode || (Number(body.registrationFee) > 0 ? 'ENTRY_FEE' : 'NONE');

  const rawFee =
    body.registrationFee !== undefined
      ? Math.max(0, Number(body.registrationFee) || 0)
      : Math.max(0, Number(existing?.registrationFee) || 0);
  const rawDeposit =
    body.securityDepositAmount !== undefined
      ? Math.max(0, Number(body.securityDepositAmount) || 0)
      : Math.max(0, Number(existing?.securityDepositAmount) || 0);

  if (
    !hasExplicitMode &&
    body.registrationFee !== undefined &&
    Number(body.registrationFee) > 0 &&
    body.securityDepositAmount !== undefined &&
    Number(body.securityDepositAmount) > 0
  ) {
    return {
      error: 'Entry fee and refundable security deposit are mutually exclusive. Choose only one.',
      paymentMode: 'NONE',
      registrationFee: 0,
      securityDepositAmount: 0,
      refundPolicy: '',
      paymentInstructions: '',
    };
  }

  if (
    !hasExplicitMode &&
    body.securityDepositAmount !== undefined &&
    Number(body.securityDepositAmount) > 0
  ) {
    paymentMode = 'SECURITY_DEPOSIT';
  }

  const refundPolicy =
    body.refundPolicy !== undefined
      ? sanitizeText(body.refundPolicy, 600)
      : sanitizeText(existing?.refundPolicy, 600);
  const paymentInstructions =
    body.paymentInstructions !== undefined
      ? sanitizeText(body.paymentInstructions, 600)
      : sanitizeText(existing?.paymentInstructions, 600);

  if (paymentMode === 'ENTRY_FEE') {
    return {
      paymentMode: 'ENTRY_FEE',
      registrationFee: rawFee,
      securityDepositAmount: 0,
      refundPolicy: '',
      paymentInstructions,
    };
  }
  if (paymentMode === 'SECURITY_DEPOSIT') {
    return {
      paymentMode: 'SECURITY_DEPOSIT',
      registrationFee: 0,
      securityDepositAmount: rawDeposit,
      refundPolicy:
        refundPolicy ||
        'Refundable security deposit is held during the tournament and returned after completion/compliance.',
      paymentInstructions,
    };
  }
  return {
    paymentMode: 'NONE',
    registrationFee: 0,
    securityDepositAmount: 0,
    refundPolicy: '',
    paymentInstructions: '',
  };
}

/**
 * Applies date-driven status synchronization to plain lean tournament docs and persists
 * updates to the database when statusOverrideMode is not 'MANUAL'.
 */
export async function syncTournamentStatuses<T extends Record<string, any>>(
  TournamentModel: any,
  docs: T[],
  now: Date = new Date()
): Promise<T[]> {
  if (!Array.isArray(docs) || docs.length === 0) return docs;
  const updates: Promise<any>[] = [];

  const synced = docs.map((t) => {
    if (!t || typeof t !== 'object') return t;
    const resolved = resolveEffectiveTournamentStatus(t, now);
    if (!resolved.isManual && resolved.dateSuggestedStatus && t.status !== resolved.status) {
      const id = t._id || t.id;
      if (id) {
        updates.push(
          TournamentModel.updateOne(
            { _id: id, statusOverrideMode: { $ne: 'MANUAL' } },
            { $set: { status: resolved.status } }
          ).catch(() => {})
        );
      }
      return {
        ...t,
        status: resolved.status as TournamentLifecycleStatus,
        statusOverrideMode: t.statusOverrideMode || 'AUTO',
      };
    }
    return {
      ...t,
      statusOverrideMode: t.statusOverrideMode || 'AUTO',
    };
  });

  if (updates.length > 0) {
    await Promise.all(updates);
  }
  return synced;
}

export async function syncSingleTournamentStatus<T extends Record<string, any>>(
  TournamentModel: any,
  doc: T | null,
  now: Date = new Date()
): Promise<T | null> {
  if (!doc) return null;
  const [synced] = await syncTournamentStatuses(TournamentModel, [doc], now);
  return synced || doc;
}
