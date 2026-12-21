import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Eye,
  FileText,
  History,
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
  const [submitting, setSubmitting] = useState(false);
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
    setSubmitting(true);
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
      setSubmitting(false);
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
    setError(null);
    try {
      await playerProfileService.adminVerifyAchievement(achId, status, note);
      setSuccess(`Achievement "${ach.title}" marked ${status.replace(/_/g, ' ')}.`);
      await loadDetail();
      notifyAdminPendingChanged();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update achievement verification.'));
    }
  };

  if (loading) return <TableSkeleton rows={6} />;

  if (!profile) {
    return (
      <div className="space-y-4">
        <Link to="/admin/player-registrations" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600">
          <ArrowLeft className="w-4 h-4" />
          Back to Player Registrations
        </Link>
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
  const badgeActive = idVerified && hasAchCert;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/player-registrations"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Player Registrations
        </Link>

        {profile.uniquePlayerId && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-mono text-xs font-bold">
            <ShieldCheck className="w-4 h-4" />
            {profile.uniquePlayerId}
          </span>
        )}
      </div>

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />

      {/* 2-Document Verification Badge Checklist */}
      <div
        className={`rounded-2xl border p-4 space-y-3 ${
          badgeActive
            ? 'bg-emerald-50/80 border-emerald-200'
            : 'bg-amber-50/75 border-amber-200'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck
              className={`w-5 h-5 shrink-0 ${
                badgeActive ? 'text-emerald-700' : 'text-amber-600'
              }`}
            />
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Verification Badge Eligibility Checklist
              </h2>
              <p className="text-xs text-slate-600">
                Both documents (Aadhaar / Govt ID and at least 1 Achievement Certificate) are required for the public Verified Badge.
              </p>
            </div>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-extrabold whitespace-nowrap ${
              badgeActive
                ? 'bg-emerald-600 text-white'
                : 'bg-white border border-amber-300 text-amber-900'
            }`}
          >
            {badgeActive ? 'Badge Active ✓' : 'Badge Locked'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="bg-white border border-slate-200/80 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
            <span className="font-bold text-slate-800 inline-flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-500" />
              1. Aadhaar / Govt ID
            </span>
            {idVerified ? (
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                Verified ✓
              </span>
            ) : hasIdDoc ? (
              <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 font-bold">
                Uploaded ({profile.identityVerification?.status || 'PENDING'})
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold">
                Missing
              </span>
            )}
          </div>

          <div className="bg-white border border-slate-200/80 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
            <span className="font-bold text-slate-800 inline-flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-amber-600" />
              2. Achievement Certificate
            </span>
            {verifiedAchCount > 0 ? (
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                {verifiedAchCount} Verified ✓
              </span>
            ) : hasAchCert ? (
              <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 font-bold">
                Uploaded (Pending)
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold">
                Missing
              </span>
            )}
          </div>
        </div>
      </div>

      {profile.lastUpdatedFields && profile.lastUpdatedFields.length > 0 && (
        <UpdatedFieldsDiffPanel
          diffs={profile.lastUpdatedFields}
          title="Updated Player Profile Fields to Verify"
          subtitle="These fields were modified by the player and need admin verification."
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

          {/* Identity Verification Box */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1 text-xs">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-700" />
                Identity Verification ({profile.identityVerification.verificationMethod})
                <span
                  className={`ml-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    profile.identityVerification.status === 'VERIFIED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : profile.identityVerification.status === 'REJECTED'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {profile.identityVerification.status || 'NOT_SUBMITTED'}
                </span>
              </div>
              <div className="text-slate-600">
                Reference:{' '}
                <strong className="font-mono text-slate-900">
                  {profile.identityVerification.aadhaarMasked ||
                    `${profile.identityVerification.alternativeIdType || ''} ${
                      profile.identityVerification.alternativeIdMasked || ''
                    }`}
                </strong>
              </div>
              <div className="text-slate-500">
                Document: {profile.identityVerification.identityDocName || 'Not uploaded'} · Access is audit-logged
              </div>
            </div>

            {profile.identityVerification.hasIdentityDoc && (
              <button
                type="button"
                onClick={handleOpenIdentityDoc}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
              >
                <Eye className="w-3.5 h-3.5" />
                View Restricted ID Doc
              </button>
            )}
          </div>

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
              <CheckCircle2 className="w-4 h-4" />
              {profile.identityVerification.hasIdentityDoc
                ? 'Verify Identity Doc & Approve'
                : 'Approve Player Profile'}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleProfileDecision('UNDER_REVIEW')}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
            >
              Mark Under Review
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleProfileDecision('REQUEST_INFO')}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <AlertCircle className="w-3.5 h-3.5" />
              Request Additional Info
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleProfileDecision('REJECT')}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <XCircle className="w-3.5 h-3.5" />
              Reject Registration
            </button>
          </div>
        </div>
      </div>

      {/* Independent Achievement Verification Section */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-amber-600" />
          <h2 className="font-display text-lg font-bold text-slate-900">
            Achievements Independent Verification ({achievements.length})
          </h2>
        </div>

        {achievements.length === 0 ? (
          <p className="text-sm text-slate-500">No achievements submitted by this player.</p>
        ) : (
          <div className="space-y-3">
            {achievements.map((ach) => {
              const achId = ach.id || ach._id || '';
              return (
                <div
                  key={achId}
                  className="border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold">
                        {ach.level}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-bold ${
                          ach.verificationStatus === 'VERIFIED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : ach.verificationStatus === 'REJECTED'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {(ach.verificationStatus || 'PENDING').replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="font-bold text-slate-900">{ach.title}</div>
                    <div className="text-xs text-slate-600">
                      {ach.sportName} · {ach.year} · {ach.organizationOrTournament || 'Tournament'} · Proof: {ach.proofFileName}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenAchievementProof(ach)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Preview Proof
                    </button>
                    <input
                      type="text"
                      value={achRemarks[achId] || ''}
                      onChange={(e) => setAchRemarks((prev) => ({ ...prev, [achId]: e.target.value }))}
                      placeholder="Remarks..."
                      className="min-h-[34px] px-2.5 py-1 text-xs border border-slate-300 rounded-lg w-40"
                    />
                    <button
                      type="button"
                      onClick={() => handleVerifyAchievement(ach, 'VERIFIED')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                    >
                      Verify
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerifyAchievement(ach, 'ADDITIONAL_INFO_REQUIRED')}
                      className="px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-semibold"
                    >
                      Ask Info
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerifyAchievement(ach, 'REJECTED')}
                      className="px-3 py-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-800 text-xs font-semibold"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Audit History */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
        <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
          <History className="w-5 h-5 text-slate-500" />
          Verification Audit History ({auditLogs.length})
        </h2>
        <div className="divide-y divide-slate-100 text-xs">
          {auditLogs.map((log) => (
            <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong className="text-slate-900">{log.action}</strong> by {log.actorName} ({log.actorRole})
                {log.remarks ? ` — "${log.remarks}"` : ''}
              </div>
              <span className="text-slate-400 tabular-nums">
                {new Date(log.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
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
