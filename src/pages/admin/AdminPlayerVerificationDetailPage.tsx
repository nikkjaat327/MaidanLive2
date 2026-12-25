import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Eye,
  FileText,
  History,
  Loader2,
  Lock,
  Shield,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  AchievementVerificationStatus,
  PlayerAchievementEntry,
} from '../../types/index.ts';
import { playerProfileService } from '../../services/players/playerProfileService.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { queryKeys } from '../../cache/queryKeys.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { useAdminPlayerProfileDetailQuery } from '../../hooks/queries/useAdminQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { TableSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { Modal } from '../../components/common/Modal.tsx';
import { TeamAvatar } from '../../components/common/TeamAvatar.tsx';
import { UpdatedFieldsDiffPanel } from '../../components/common/UpdatedFieldsDiffPanel.tsx';
import { notifyAdminPendingChanged } from '../../utils/adminPendingEvents.ts';

export function AdminPlayerVerificationDetailPage() {
  const { id = '' } = useParams();
  const { adminId } = useViewerScope();
  const queryClient = useQueryClient();
  const detailQuery = useAdminPlayerProfileDetailQuery(adminId, id);

  const profile = detailQuery.data?.profile ?? null;
  const sports = detailQuery.data?.sports ?? [];
  const achievements = detailQuery.data?.achievements ?? [];
  const auditLogs = detailQuery.data?.auditLogs ?? [];
  const loading = detailQuery.isLoading && !detailQuery.data;

  const [remarks, setRemarks] = useState('');
  const remarksDirtyRef = useRef(false);
  const [submittingDecision, setSubmittingDecision] = useState<string | null>(null);
  const submitting = Boolean(submittingDecision);
  const [achBusyKey, setAchBusyKey] = useState<string | null>(null);
  const [achRemarks, setAchRemarks] = useState<Record<string, string>>({});
  const [mutationError, setMutationError] = useState<string | null>(null);
  const error =
    mutationError ||
    (detailQuery.isError
      ? extractApiError(detailQuery.error, 'Unable to load player verification details.')
      : null);
  const setError = useCallback((val: string | null) => setMutationError(val), []);
  const [success, setSuccess] = useState<string | null>(null);

  const [docPreview, setDocPreview] = useState<{
    title: string;
    url: string;
    mimeType: string;
  } | null>(null);

  useEffect(() => {
    remarksDirtyRef.current = false;
  }, [id]);

  useEffect(() => {
    if (profile && !remarksDirtyRef.current) {
      setRemarks(profile.adminRemarks || '');
    }
  }, [profile]);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    await Promise.all([
      ...(adminId
        ? [
            queryClient.invalidateQueries({
              queryKey: queryKeys.adminPlayerProfileDetail(adminId, id),
            }),
          ]
        : []),
      queryClient.invalidateQueries({ queryKey: queryKeys.adminRoot }),
      queryClient.invalidateQueries({ queryKey: queryKeys.playersRoot }),
    ]);
  }, [adminId, id, queryClient]);

  useScrollRestoration(`admin-player-detail-${id}`, { ready: !loading });

  const handleOpenIdentityDoc = async () => {
    if (!profile) return;
    setError(null);
    try {
      const relUrl = await playerProfileService.adminGetIdentityDocPreviewUrl(profile.id);
      setDocPreview({
        title: `Identity Verification Document — ${profile.fullName}`,
        url: resolveApiMediaUrl(relUrl),
        mimeType: profile.identityVerification.identityDocMimeType || 'application/pdf',
      });
    } catch (err) {
      setError(extractApiError(err, 'Unable to open restricted identity document.'));
    }
  };

  const handleOpenAchievementProof = async (ach: PlayerAchievementEntry) => {
    const achId = ach.id || ach._id;
    if (!achId) return;
    setError(null);
    try {
      const relUrl = await playerProfileService.adminGetAchievementProofPreviewUrl(achId);
      setDocPreview({
        title: `Achievement Proof — ${ach.title}`,
        url: resolveApiMediaUrl(relUrl),
        mimeType: ach.proofMimeType || 'application/pdf',
      });
    } catch (err) {
      setError(extractApiError(err, 'Unable to open achievement proof document.'));
    }
  };

  const handleProfileDecision = async (
    decision: 'APPROVE' | 'REJECT' | 'REQUEST_INFO' | 'UNDER_REVIEW'
  ) => {
    if (!profile) return;
    if ((decision === 'REJECT' || decision === 'REQUEST_INFO') && !remarks.trim()) {
      setError('Please enter reviewer remarks explaining rejection or required changes.');
      return;
    }
    setSubmittingDecision(decision);
    setError(null);
    try {
      const res = await playerProfileService.adminReviewPlayerProfile(
        profile.id,
        decision,
        remarks.trim()
      );
      remarksDirtyRef.current = false;
      setSuccess(
        decision === 'APPROVE'
          ? `Player Approved! Official Player ID: ${res.profile?.uniquePlayerId || ''}`
          : `Player status updated (${decision.replace(/_/g, ' ')}).`
      );
      await loadDetail();
      notifyAdminPendingChanged();
    } catch (err) {
      setError(extractApiError(err, 'Failed to process review decision.'));
    } finally {
      setSubmittingDecision(null);
    }
  };

  const handleVerifyAchievement = async (
    ach: PlayerAchievementEntry,
    status: AchievementVerificationStatus
  ) => {
    const achId = ach.id || ach._id;
    if (!achId) return;
    const note = (achRemarks[achId] || '').trim();
    if ((status === 'REJECTED' || status === 'ADDITIONAL_INFO_REQUIRED') && !note) {
      setError('Please enter remarks for rejecting or requesting info on this achievement.');
      return;
    }
    const key = `${achId}:${status}`;
    setAchBusyKey(key);
    setError(null);
    try {
      await playerProfileService.adminVerifyAchievement(achId, status, note);
      setSuccess(`Achievement "${ach.title}" marked ${status.replace(/_/g, ' ')}.`);
      await loadDetail();
      notifyAdminPendingChanged();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update achievement verification.'));
    } finally {
      setAchBusyKey(null);
    }
  };

  if (loading) return <TableSkeleton rows={6} />;

  if (!profile) {
    return (
      <div className="space-y-4">
        <FeedbackBanner type="error" message={error || 'Player profile not found.'} />
        <button
          type="button"
          onClick={() => void detailQuery.refetch()}
          className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
        >
          Retry Loading
        </button>
      </div>
    );
  }

  const hasIdDoc = Boolean(
    profile.identityVerification?.verificationMethod !== 'NONE' &&
      (profile.identityVerification?.hasIdentityDoc ||
        profile.identityVerification?.identityDocName)
  );
  const idVerified = profile.identityVerification?.status === 'VERIFIED' && hasIdDoc;
  const hasAchCert = achievements.some((a) => Boolean(a.proofFileId));
  const verifiedAchCount = achievements.filter(
    (a) => a.verificationStatus === 'VERIFIED' && Boolean(a.proofFileId)
  ).length;
  const badgeActive = idVerified && verifiedAchCount > 0;

  const docsUploadedCount = (hasIdDoc ? 1 : 0) + (hasAchCert ? 1 : 0);
  const idStatus = profile.identityVerification?.status || 'NOT_SUBMITTED';
  const idRefText =
    profile.identityVerification.aadhaarMasked ||
    `${profile.identityVerification.alternativeIdType || ''} ${
      profile.identityVerification.alternativeIdMasked || ''
    }`.trim();

  return (
    <div className="space-y-5">
      {profile.uniquePlayerId && (
        <div className="flex flex-wrap items-center justify-end gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-mono text-xs font-bold">
            <ShieldCheck className="w-4 h-4" />
            {profile.uniquePlayerId}
          </span>
        </div>
      )}

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />

      {profile.hasUnverifiedUpdates && profile.lastUpdatedFields && profile.lastUpdatedFields.length > 0 && (
        <UpdatedFieldsDiffPanel
          diffs={profile.lastUpdatedFields}
          title="Updated Documents & Fields Pending Approval"
          subtitle="These changes include verification document updates requiring admin approval."
          updatedAt={profile.lastUpdatedAt}
          accent="amber"
        />
      )}

      {/* Top Profile & Review Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-4 border-b border-slate-100">
            <TeamAvatar
              name={profile.fullName}
              logoUrl={resolveApiMediaUrl(profile.profilePhotoUrl)}
              size="lg"
              variant="player"
            />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold text-slate-900">{profile.fullName}</h1>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                  {profile.approvalStatus.replace(/_/g, ' ')}
                </span>
                {profile.isMinor && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 text-xs font-bold">
                    <Shield className="w-3.5 h-3.5" />
                    Minor Athlete
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                DOB: {profile.dateOfBirth?.slice(0, 10)} · {profile.gender} · {profile.city}, {profile.state}, {profile.country}
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Mobile</dt>
              <dd className="font-mono font-semibold text-slate-900">{profile.mobileNumber}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Email</dt>
              <dd className="font-medium text-slate-900">{profile.email || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Address (Private)</dt>
              <dd className="text-slate-700">{profile.fullAddress || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Emergency Contact</dt>
              <dd className="text-slate-700">{profile.emergencyContact || '—'}</dd>
            </div>
          </dl>

          {profile.isMinor && profile.minorProtection && (
            <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 text-xs space-y-1">
              <div className="font-bold text-sky-950">Guardian Verification Details</div>
              <div>
                Guardian: <strong>{profile.minorProtection.guardianName}</strong> ({profile.minorProtection.guardianRelation})
              </div>
              <div>
                Guardian Mobile: <strong className="font-mono">{profile.minorProtection.guardianMobile}</strong> · Consent:{' '}
                {profile.minorProtection.guardianConsentAccepted ? 'Accepted' : 'Missing'}
              </div>
            </div>
          )}

          {/* Sports */}
          <div>
            <h2 className="font-bold text-sm text-slate-900 mb-2">Sports Profiles ({sports.length})</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {sports.map((sp, i) => (
                <div key={i} className="border border-slate-200 rounded-xl p-3 text-xs space-y-1">
                  <div className="font-bold text-slate-900">{sp.sportName}</div>
                  <div className="text-slate-600">
                    {[sp.playingRole, sp.playingPosition, sp.battingStyle, sp.bowlingStyle, sp.jerseyNumber ? `#${sp.jerseyNumber}` : '']
                      .filter(Boolean)
                      .join(' · ') || 'Standard'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Review Decision Panel */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 self-start">
          <h2 className="font-display text-lg font-bold text-slate-900">Verification Decision</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Reviewer Remarks / Rejection / Info Reason
            </label>
            <textarea
              rows={4}
              value={remarks}
              onChange={(e) => {
                remarksDirtyRef.current = true;
                setRemarks(e.target.value);
              }}
              placeholder="Add verification notes or reason for player..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="space-y-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleProfileDecision('APPROVE')}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {submittingDecision === 'APPROVE' ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              {profile.identityVerification.hasIdentityDoc
                ? 'Verify Identity Doc & Approve'
                : 'Approve Player Profile'}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleProfileDecision('UNDER_REVIEW')}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              {submittingDecision === 'UNDER_REVIEW' && (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              )}
              Mark Under Review
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleProfileDecision('REQUEST_INFO')}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              {submittingDecision === 'REQUEST_INFO' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              )}
              Request Additional Info
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleProfileDecision('REJECT')}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              {submittingDecision === 'REJECT' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <XCircle className="w-3.5 h-3.5 shrink-0" />
              )}
              Reject Registration
            </button>
          </div>
        </div>
      </div>

      {/* Unified Verification Documents Container (Aadhaar / Govt ID + Achievement Certificates) */}
      <section
        className={`bg-white rounded-2xl border p-5 sm:p-6 space-y-5 ${
          badgeActive ? 'border-emerald-200' : 'border-slate-200'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-start gap-2.5">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                badgeActive ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
              }`}
            >
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Verification Documents ({docsUploadedCount}/2 Uploaded)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Both Aadhaar / Govt ID and at least 1 Achievement Certificate must be uploaded and approved to activate the Verified Badge.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap ${
                docsUploadedCount === 2
                  ? 'bg-sky-100 text-sky-900'
                  : 'bg-amber-50 border border-amber-200 text-amber-900'
              }`}
            >
              {docsUploadedCount === 2
                ? 'Both Docs Uploaded'
                : docsUploadedCount === 1
                  ? '1 Document Missing'
                  : 'Both Docs Missing'}
            </span>
            <span
              className={`px-3 py-1 rounded-full text-xs font-extrabold whitespace-nowrap ${
                badgeActive
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 border border-slate-200 text-slate-700'
              }`}
            >
              {badgeActive ? 'Badge Active ✓' : 'Badge Locked'}
            </span>
          </div>
        </div>

        {/* Document 1: Aadhaar / Government ID */}
        <div
          className={`rounded-xl border p-4 space-y-3 ${
            !hasIdDoc
              ? 'bg-amber-50/60 border-dashed border-amber-300'
              : idVerified
                ? 'bg-emerald-50/50 border-emerald-200'
                : 'bg-slate-50/80 border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Lock
                className={`w-4 h-4 shrink-0 ${
                  !hasIdDoc ? 'text-amber-600' : idVerified ? 'text-emerald-700' : 'text-slate-600'
                }`}
              />
              <h3 className="text-sm font-extrabold text-slate-900">
                1. Aadhaar / Government ID
                {profile.identityVerification.verificationMethod &&
                profile.identityVerification.verificationMethod !== 'NONE'
                  ? ` (${profile.identityVerification.verificationMethod})`
                  : ''}
              </h3>
              {idVerified ? (
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                  Verified ✓
                </span>
              ) : hasIdDoc ? (
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    idStatus === 'REJECTED'
                      ? 'bg-red-100 text-red-800'
                      : idStatus === 'INFO_REQUIRED'
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-sky-100 text-sky-900'
                  }`}
                >
                  {idStatus === 'PENDING' ? 'Pending Review' : idStatus.replace(/_/g, ' ')}
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold">
                  Missing
                </span>
              )}
            </div>

            {hasIdDoc && (
              <button
                type="button"
                onClick={handleOpenIdentityDoc}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                View Restricted ID Doc
              </button>
            )}
          </div>

          {hasIdDoc ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
              <div>
                Reference:{' '}
                <strong className="font-mono text-slate-900">{idRefText || '—'}</strong>
              </div>
              <div className="truncate">
                Document:{' '}
                <strong className="text-slate-800">
                  {profile.identityVerification.identityDocName || 'Uploaded'}
                </strong>{' '}
                · Access is audit-logged
              </div>
            </div>
          ) : (
            <p className="text-xs text-amber-900 font-medium">
              Missing — Player has not uploaded an Aadhaar or Government ID document yet.
            </p>
          )}
        </div>

        {/* Document 2: Achievement Certificates */}
        <div
          className={`rounded-xl border p-4 space-y-3 ${
            !hasAchCert
              ? 'bg-amber-50/60 border-dashed border-amber-300'
              : verifiedAchCount > 0
                ? 'bg-emerald-50/50 border-emerald-200'
                : 'bg-slate-50/80 border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Award
                className={`w-4 h-4 shrink-0 ${
                  !hasAchCert ? 'text-amber-600' : verifiedAchCount > 0 ? 'text-emerald-700' : 'text-amber-600'
                }`}
              />
              <h3 className="text-sm font-extrabold text-slate-900">
                2. Achievement Certificate ({achievements.length})
              </h3>
              {verifiedAchCount > 0 ? (
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                  {verifiedAchCount} Verified ✓
                </span>
              ) : hasAchCert ? (
                <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 text-[11px] font-bold">
                  Pending Review
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold">
                  Missing
                </span>
              )}
            </div>
          </div>

          {achievements.length === 0 ? (
            <p className="text-xs text-amber-900 font-medium">
              Missing — No achievement certificate uploaded yet. Both documents are required for the Verified Badge and before appearing in the Pending Docs queue.
            </p>
          ) : (
            <div className="space-y-2.5">
              {achievements.map((ach) => {
                const achId = ach.id || ach._id || '';
                const hasProof = Boolean(ach.proofFileId);
                return (
                  <div
                    key={achId}
                    className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 text-[11px] font-bold">
                          {ach.level}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                            ach.verificationStatus === 'VERIFIED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : ach.verificationStatus === 'REJECTED'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {(ach.verificationStatus || 'PENDING').replace(/_/g, ' ')}
                        </span>
                        {!hasProof && (
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold">
                            Proof Missing
                          </span>
                        )}
                      </div>
                      <div className="font-bold text-sm text-slate-900">{ach.title}</div>
                      <div className="text-xs text-slate-600 truncate">
                        {ach.sportName} · {ach.year} · {ach.organizationOrTournament || 'Tournament'} · Proof: {ach.proofFileName || 'Not attached'}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {hasProof && (
                        <button
                          type="button"
                          onClick={() => handleOpenAchievementProof(ach)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Preview Proof
                        </button>
                      )}
                      <input
                        type="text"
                        value={achRemarks[achId] || ''}
                        onChange={(e) => setAchRemarks((prev) => ({ ...prev, [achId]: e.target.value }))}
                        placeholder="Remarks..."
                        className="min-h-[34px] px-2.5 py-1 text-xs border border-slate-300 rounded-lg w-36 sm:w-40"
                      />
                      <button
                        type="button"
                        disabled={Boolean(achBusyKey?.startsWith(`${achId}:`))}
                        onClick={() => handleVerifyAchievement(ach, 'VERIFIED')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                      >
                        {achBusyKey === `${achId}:VERIFIED` && (
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        )}
                        Verify
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(achBusyKey?.startsWith(`${achId}:`))}
                        onClick={() => handleVerifyAchievement(ach, 'ADDITIONAL_INFO_REQUIRED')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        {achBusyKey === `${achId}:ADDITIONAL_INFO_REQUIRED` && (
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        )}
                        Ask Info
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(achBusyKey?.startsWith(`${achId}:`))}
                        onClick={() => handleVerifyAchievement(ach, 'REJECTED')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-800 text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        {achBusyKey === `${achId}:REJECTED` && (
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        )}
                        Reject
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Profile Change & Verification Audit History */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
            <History className="w-5 h-5 text-slate-500" />
            Profile Change &amp; Verification History ({auditLogs.length})
          </h2>
          <span className="text-[11px] font-medium text-slate-500">
            Non-document edits require no approval and are logged with timestamps.
          </span>
        </div>

        {auditLogs.length === 0 ? (
          <p className="text-xs text-slate-500">No changes or review events recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {auditLogs.map((log) => {
              const meta = (log.metadata || {}) as Record<string, any>;
              const changedFields = Array.isArray(meta.changedFields) ? meta.changedFields : [];
              const changeType = String(meta.changeType || '');
              const isDetailEdit =
                changeType === 'DETAIL_EDIT' || log.action === 'PLAYER_DETAILS_UPDATED';
              const isDocChange =
                changeType === 'DOCUMENT_UPDATE' ||
                log.action === 'PLAYER_DOCUMENTS_UPDATED' ||
                log.action === 'IDENTITY_DATA_PURGED_BY_USER';
              return (
                <div
                  key={log.id}
                  className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-3.5 space-y-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <strong className="text-slate-900">{log.action.replace(/_/g, ' ')}</strong>
                      {isDetailEdit && (
                        <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 text-[10px] font-bold">
                          Detail Edit · No Approval
                        </span>
                      )}
                      {isDocChange && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                          Document Change · Approval Required
                        </span>
                      )}
                      <span className="text-slate-500">
                        by <strong className="text-slate-700">{log.actorName}</strong> ({log.actorRole})
                      </span>
                    </div>
                    <span className="text-slate-500 tabular-nums shrink-0 font-medium">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                  {log.remarks && <p className="text-slate-700 leading-relaxed">{log.remarks}</p>}
                  {changedFields.length > 0 && (
                    <UpdatedFieldsDiffPanel
                      diffs={changedFields}
                      title={`${changedFields.length} Field${changedFields.length === 1 ? '' : 's'} Changed`}
                      accent={isDocChange ? 'amber' : 'sky'}
                      maxVisibleDefault={6}
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Restricted Document Preview Modal */}
      <Modal
        open={Boolean(docPreview)}
        onClose={() => setDocPreview(null)}
        title={docPreview?.title || 'Restricted Document Preview'}
        subtitle="Short-lived audit-logged preview token"
        maxWidthClass="max-w-3xl"
      >
        {docPreview && (
          <div className="space-y-3">
            {docPreview.mimeType.startsWith('image/') ? (
              <img
                src={docPreview.url}
                alt={docPreview.title}
                className="w-full max-h-[68vh] object-contain rounded-lg border border-slate-200 bg-slate-50"
              />
            ) : (
              <iframe
                src={docPreview.url}
                title={docPreview.title}
                className="w-full h-[68vh] rounded-lg border border-slate-200 bg-white"
              />
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
