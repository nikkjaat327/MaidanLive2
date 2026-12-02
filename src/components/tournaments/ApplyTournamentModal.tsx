import React, { useEffect, useState } from 'react';
import {
  BadgeCheck,
  FileCheck2,
  Link as LinkIcon,
  Loader2,
  Phone,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import type {
  StoredDocMeta,
  TournamentCreationConfig,
  TournamentData,
  TournamentFormat,
} from '../../types/index.ts';
import { SPORT_OPTIONS, type SportOption } from '../../constants/sports.ts';
import { platformOpsService } from '../../services/platformOps/platformOpsService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { safeExternalUrl } from '../../utils/safeUrl.ts';
import { Modal } from '../common/Modal.tsx';
import { FeedbackBanner } from '../common/FeedbackBanner.tsx';
import { DocumentUploadField } from '../common/DocumentUploadField.tsx';

interface ApplyTournamentModalProps {
  open: boolean;
  onClose: () => void;
  initialApplication?: TournamentData | null;
  defaultApplicantName?: string;
  defaultApplicantPhone?: string;
  onSuccess: (tournament: TournamentData, message: string) => void;
}

export function ApplyTournamentModal({
  open,
  onClose,
  initialApplication = null,
  defaultApplicantName = '',
  defaultApplicantPhone = '',
  onSuccess,
}: ApplyTournamentModalProps) {
  const [config, setConfig] = useState<TournamentCreationConfig | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(false);

  const [name, setName] = useState('');
  const [sportType, setSportType] = useState<SportOption>('Cricket');
  const [format, setFormat] = useState<TournamentFormat>('KNOCKOUT');
  const [location, setLocation] = useState('');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [organizerName, setOrganizerName] = useState('');
  const [prizeMoney, setPrizeMoney] = useState('');
  const [description, setDescription] = useState('');
  const [rules, setRules] = useState('');
  const [registrationOpen, setRegistrationOpen] = useState(true);

  const [applicantPhone, setApplicantPhone] = useState('');
  const [aadhaarMode, setAadhaarMode] = useState<'UPLOAD' | 'LINK'>('UPLOAD');
  const [aadhaarDocMeta, setAadhaarDocMeta] = useState<StoredDocMeta | null>(null);
  const [aadhaarDocFileId, setAadhaarDocFileId] = useState<string>('');
  const [aadhaarDriveLink, setAadhaarDriveLink] = useState('');

  const [feeProofMode, setFeeProofMode] = useState<'UPLOAD' | 'LINK'>('UPLOAD');
  const [feeProofMeta, setFeeProofMeta] = useState<StoredDocMeta | null>(null);
  const [feeProofFileId, setFeeProofFileId] = useState<string>('');
  const [feeProofLink, setFeeProofLink] = useState('');
  const [feePaymentRef, setFeePaymentRef] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setLoadingConfig(true);
    platformOpsService
      .getTournamentCreationConfig()
      .then((cfg) => setConfig(cfg))
      .catch(() => setConfig(null))
      .finally(() => setLoadingConfig(false));

    if (initialApplication) {
      setName(initialApplication.name || '');
      setSportType(initialApplication.sportType || 'Cricket');
      setFormat(initialApplication.format || 'KNOCKOUT');
      setLocation(initialApplication.location || '');
      setGoogleMapsUrl(initialApplication.googleMapsUrl || '');
      setStartDate(initialApplication.startDate ? initialApplication.startDate.slice(0, 10) : '');
      setEndDate(initialApplication.endDate ? initialApplication.endDate.slice(0, 10) : '');
      setOrganizerName(initialApplication.organizerName || defaultApplicantName || '');
      setPrizeMoney(initialApplication.prizeMoney || '');
      setDescription(initialApplication.description || '');
      setRules(initialApplication.rules || '');
      setRegistrationOpen(initialApplication.registrationOpen !== false);
      setApplicantPhone(initialApplication.applicantPhone || defaultApplicantPhone || '');

      const hasDriveLink = Boolean(initialApplication.aadhaarDriveLink) && !initialApplication.aadhaarDocFileId;
      setAadhaarMode(hasDriveLink || initialApplication.aadhaarInputMode === 'LINK' ? 'LINK' : 'UPLOAD');
      setAadhaarDocMeta(initialApplication.aadhaarDocMeta || null);
      setAadhaarDocFileId(initialApplication.aadhaarDocFileId || initialApplication.aadhaarDocMeta?.fileId || '');
      setAadhaarDriveLink(initialApplication.aadhaarDriveLink || '');

      const hasFeeLink = Boolean(initialApplication.creationFeeProofLink) && !initialApplication.creationFeeProofFileId;
      setFeeProofMode(hasFeeLink ? 'LINK' : 'UPLOAD');
      setFeeProofMeta(initialApplication.creationFeeProofMeta || null);
      setFeeProofFileId(
        initialApplication.creationFeeProofFileId || initialApplication.creationFeeProofMeta?.fileId || ''
      );
      setFeeProofLink(initialApplication.creationFeeProofLink || '');
      setFeePaymentRef(initialApplication.creationFeePaymentRef || '');
    } else {
      setName('');
      setSportType('Cricket');
      setFormat('KNOCKOUT');
      setLocation('');
      setGoogleMapsUrl('');
      setStartDate('');
      setEndDate('');
      setOrganizerName(defaultApplicantName || '');
      setPrizeMoney('');
      setDescription('');
      setRules('');
      setRegistrationOpen(true);
      setApplicantPhone(defaultApplicantPhone || '');
      setAadhaarMode('UPLOAD');
      setAadhaarDocMeta(null);
      setAadhaarDocFileId('');
      setAadhaarDriveLink('');
      setFeeProofMode('UPLOAD');
      setFeeProofMeta(null);
      setFeeProofFileId('');
      setFeeProofLink('');
      setFeePaymentRef('');
    }
  }, [open, initialApplication, defaultApplicantName, defaultApplicantPhone]);

  const activeFeeEnabled = initialApplication
    ? (initialApplication.creationFeeAmount || 0) > 0
    : Boolean(config?.feeEnabled && (config?.feeAmount || 0) > 0);
  const activeFeeAmount = initialApplication
    ? Number(initialApplication.creationFeeAmount || 0)
    : Number(config?.feeAmount || 0);
  const activeFeeCurrency = initialApplication?.creationFeeCurrency || config?.currency || 'INR';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 3) {
      setError('Tournament name must be at least 3 characters.');
      return;
    }
    if (!location.trim()) {
      setError('Ground / city location is required.');
      return;
    }
    if (googleMapsUrl.trim() && !safeExternalUrl(googleMapsUrl)) {
      setError('Google Maps link must start with https:// or http://.');
      return;
    }

    const phoneDigits = applicantPhone.replace(/\D/g, '');
    if (!applicantPhone.trim() || phoneDigits.length < 7) {
      setError('A valid phone number is mandatory.');
      return;
    }

    const cleanAadhaarLink = aadhaarDriveLink.trim();
    if (aadhaarMode === 'UPLOAD' && !aadhaarDocFileId) {
      setError('Please upload your Aadhaar Card document or switch to Google Drive Link.');
      return;
    }
    if (aadhaarMode === 'LINK') {
      if (!cleanAadhaarLink || !safeExternalUrl(cleanAadhaarLink)) {
        setError('Please provide a valid https:// or http:// Google Drive link for your Aadhaar Card.');
        return;
      }
    }

    const cleanFeeLink = feeProofLink.trim();
    if (activeFeeEnabled) {
      if (cleanFeeLink && !safeExternalUrl(cleanFeeLink)) {
        setError('Payment proof link must start with https:// or http://.');
        return;
      }
      if (!feeProofFileId && !cleanFeeLink && !feePaymentRef.trim()) {
        setError(
          `Please upload payment proof, paste a proof link, or enter a transaction reference for the ${activeFeeCurrency} ${activeFeeAmount} verification fee.`
        );
        return;
      }
    }

    const payload: Record<string, unknown> = {
      name: name.trim(),
      sportType,
      format,
      location: location.trim(),
      googleMapsUrl: googleMapsUrl.trim(),
      startDate: startDate || null,
      endDate: endDate || null,
      organizerName: organizerName.trim(),
      prizeMoney: prizeMoney.trim(),
      description: description.trim(),
      rules: rules.trim(),
      registrationOpen,
      applicantPhone: applicantPhone.trim(),
      aadhaarDocFileId: aadhaarMode === 'UPLOAD' ? aadhaarDocFileId : null,
      aadhaarDriveLink: aadhaarMode === 'LINK' ? cleanAadhaarLink : '',
    };

    if (activeFeeEnabled) {
      payload.creationFeeProofFileId = feeProofMode === 'UPLOAD' ? feeProofFileId || null : null;
      payload.creationFeeProofLink = feeProofMode === 'LINK' ? cleanFeeLink : '';
      payload.creationFeePaymentRef = feePaymentRef.trim();
    }

    try {
      setSubmitting(true);
      const res = initialApplication
        ? await platformOpsService.updateMyTournamentApplication(initialApplication.id, payload)
        : await platformOpsService.applyForTournament(payload);
      onSuccess(res.tournament, res.message);
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Unable to submit tournament request.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        initialApplication
          ? `Edit & Resubmit · ${initialApplication.name}`
          : 'Create / Request a Tournament'
      }
      subtitle="Verified requests are reviewed by Admin before going live publicly on MaidanLive."
      maxWidthClass="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />

        {initialApplication?.rejectionReason && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
            <p className="font-bold">Previous Admin Review Note:</p>
            <p className="mt-0.5">{initialApplication.rejectionReason}</p>
          </div>
        )}

        {/* Tournament Basics */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Tournament Information
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tournament Name *
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. District Monsoon Cricket Cup 2026"
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Sport *</label>
              <select
                value={sportType}
                onChange={(e) => setSportType(e.target.value as SportOption)}
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {SPORT_OPTIONS.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Format *</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as TournamentFormat)}
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="KNOCKOUT">Knockout</option>
                <option value="LEAGUE">League / Round Robin</option>
                <option value="GROUP_STAGE">Group Stage</option>
                <option value="GROUP_KNOCKOUT">Group + Knockout</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ground / City Location *
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Sector 12 Stadium, Jaipur"
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Google Maps Link (Optional)
              </label>
              <input
                type="url"
                value={googleMapsUrl}
                onChange={(e) => setGoogleMapsUrl(e.target.value)}
                placeholder="https://maps.google.com/..."
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Start Date (Optional)
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                End Date (Optional)
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Organizer / Committee Name
              </label>
              <input
                type="text"
                value={organizerName}
                onChange={(e) => setOrganizerName(e.target.value)}
                placeholder="Organizer or club name"
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Prize Summary (Optional)
              </label>
              <input
                type="text"
                value={prizeMoney}
                onChange={(e) => setPrizeMoney(e.target.value)}
                placeholder="e.g. ₹50,000 + Trophy"
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Description &amp; Match Format Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Overs, age group, squad size, or key tournament details..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={registrationOpen}
                  onChange={(e) => setRegistrationOpen(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300"
                />
                <span>Open team registration immediately once verified &amp; published</span>
              </label>
            </div>
          </div>
        </div>

        {/* Mandatory Identity & Contact Verification */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Mandatory Organizer KYC Verification
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Phone number and Aadhaar Card are strictly private and visible only to MaidanLive Admins for verification.
              </p>
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
              <Phone className="w-3.5 h-3.5 text-slate-500" />
              <span>Contact Phone Number *</span>
            </label>
            <input
              type="tel"
              required
              value={applicantPhone}
              onChange={(e) => setApplicantPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white tabular-nums"
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-700">
                Aadhaar Card Verification * (Upload File or Google Drive Link)
              </label>
              <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setAadhaarMode('UPLOAD')}
                  className={`min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                    aadhaarMode === 'UPLOAD'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Upload className="w-3 h-3" />
                  <span>Upload File</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAadhaarMode('LINK')}
                  className={`min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                    aadhaarMode === 'LINK'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <LinkIcon className="w-3 h-3" />
                  <span>Google Drive Link</span>
                </button>
              </div>
            </div>

            {aadhaarMode === 'UPLOAD' ? (
              <DocumentUploadField
                label="Upload Aadhaar Card (PDF or Photo)"
                helperText="Max 10 MB · JPG, PNG, WEBP, PDF"
                purpose="VERIFICATION_DOC"
                accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
                allowedMimeTypesForPicker={[
                  'application/pdf',
                  'image/jpeg',
                  'image/png',
                  'image/webp',
                ]}
                value={aadhaarDocMeta}
                onUploaded={(meta) => {
                  setAadhaarDocMeta(meta);
                  setAadhaarDocFileId(meta.fileId || meta.id || '');
                }}
              />
            ) : (
              <div>
                <input
                  type="url"
                  value={aadhaarDriveLink}
                  onChange={(e) => setAadhaarDriveLink(e.target.value)}
                  placeholder="https://drive.google.com/file/d/..."
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Ensure link sharing allows Admins with the link to view for verification.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Conditional .env Tournament Creation Fee (HIDDEN COMPLETELY if .env fee is empty / 0) */}
        {loadingConfig ? (
          <div className="flex items-center gap-2 text-xs text-slate-500 py-1">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#EA580C]" />
            <span>Checking tournament verification settings...</span>
          </div>
        ) : (
          activeFeeEnabled &&
          activeFeeAmount > 0 && (
            <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <BadgeCheck className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                      Verification Deposit: {activeFeeCurrency} {activeFeeAmount}
                    </h3>
                    <p className="text-xs font-semibold text-emerald-700 mt-0.5">
                      100% Refundable after your tournament is verified by Admin.
                    </p>
                  </div>
                </div>
              </div>

              {config?.paymentInfo && (
                <div className="p-2.5 rounded-lg bg-white border border-amber-200 text-xs text-slate-700 whitespace-pre-wrap">
                  {config.paymentInfo}
                </div>
              )}

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-800">
                    Upload Payment Proof *
                  </label>
                  <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5">
                    <button
                      type="button"
                      onClick={() => setFeeProofMode('UPLOAD')}
                      className={`min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold ${
                        feeProofMode === 'UPLOAD'
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <FileCheck2 className="w-3 h-3" />
                      <span>Upload Receipt</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFeeProofMode('LINK')}
                      className={`min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold ${
                        feeProofMode === 'LINK'
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <LinkIcon className="w-3 h-3" />
                      <span>Drive / Proof Link</span>
                    </button>
                  </div>
                </div>

                {feeProofMode === 'UPLOAD' ? (
                  <DocumentUploadField
                    label="Payment Screenshot or Receipt"
                    helperText="Max 10 MB · JPG, PNG, WEBP, PDF"
                    purpose="PAYMENT_PROOF"
                    accept=".jpg,.jpeg,.png,.webp,.pdf"
                    allowedMimeTypesForPicker={[
                      'image/jpeg',
                      'image/png',
                      'image/webp',
                      'application/pdf',
                    ]}
                    value={feeProofMeta}
                    onUploaded={(meta) => {
                      setFeeProofMeta(meta);
                      setFeeProofFileId(meta.fileId || meta.id || '');
                    }}
                  />
                ) : (
                  <input
                    type="url"
                    value={feeProofLink}
                    onChange={(e) => setFeeProofLink(e.target.value)}
                    placeholder="https://drive.google.com/..."
                    className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    UPI / Transaction Reference ID
                  </label>
                  <input
                    type="text"
                    value={feePaymentRef}
                    onChange={(e) => setFeePaymentRef(e.target.value)}
                    placeholder="e.g. UTR / UPI Ref No."
                    className="w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>
            </div>
          )
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-700 disabled:opacity-60"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {submitting
                ? 'Submitting...'
                : initialApplication
                  ? 'Save & Resubmit for Verification'
                  : 'Submit Tournament Request'}
            </span>
          </button>
        </div>
      </form>
    </Modal>
  );
}
