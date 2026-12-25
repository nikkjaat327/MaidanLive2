import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Award,
  Ban,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  Flag,
  History,
  IndianRupee,
  Loader2,
  Lock,
  MapPin,
  RotateCcw,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { FieldChangeDiff } from '../../types/index.ts';
import { academyService } from '../../services/academies/academyService.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { buildAcademyMapUrl } from '../../utils/mapLink.ts';
import { queryKeys } from '../../cache/queryKeys.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { useAdminAcademyDetailQuery } from '../../hooks/queries/useAdminQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { TableSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { Modal } from '../../components/common/Modal.tsx';
import { UpdatedFieldsDiffPanel } from '../../components/common/UpdatedFieldsDiffPanel.tsx';
import { AppImage } from '../../components/common/AppImage.tsx';
import { notifyAdminPendingChanged } from '../../utils/adminPendingEvents.ts';

export function AdminAcademyVerificationDetailPage() {
  const { id = '' } = useParams();
  const { adminId } = useViewerScope();
  const queryClient = useQueryClient();
  const detailQuery = useAdminAcademyDetailQuery(adminId, id);

  const academy = detailQuery.data?.academy ?? null;
  const auditLogs = detailQuery.data?.auditLogs ?? [];
  const loading = detailQuery.isLoading && !detailQuery.data;

  const [remarks, setRemarks] = useState('');
  const remarksDirtyRef = useRef(false);
  const [submittingDecision, setSubmittingDecision] = useState<string | null>(null);
  const submitting = Boolean(submittingDecision);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const error =
    mutationError ||
    (detailQuery.isError
      ? extractApiError(detailQuery.error, 'Unable to load academy details.')
      : null);
  const setError = useCallback((val: string | null) => setMutationError(val), []);
  const [success, setSuccess] = useState<string | null>(null);
  const [docPreviewUrl, setDocPreviewUrl] = useState<string | null>(null);
  const [lightboxImgUrl, setLightboxImgUrl] = useState<string | null>(null);

  useEffect(() => {
    remarksDirtyRef.current = false;
  }, [id]);

  useEffect(() => {
    if (academy && !remarksDirtyRef.current) {
      setRemarks(academy.adminRemarks || '');
    }
  }, [academy]);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    await Promise.all([
      ...(adminId
        ? [
            queryClient.invalidateQueries({
              queryKey: queryKeys.adminAcademyDetail(adminId, id),
            }),
          ]
        : []),
      queryClient.invalidateQueries({ queryKey: queryKeys.adminRoot }),
      queryClient.invalidateQueries({ queryKey: queryKeys.academiesRoot }),
    ]);
  }, [adminId, id, queryClient]);

  useScrollRestoration(`admin-academy-detail-${id}`, { ready: !loading });

  const handleOpenOwnerDoc = async () => {
    if (!academy) return;
    setError(null);
    try {
      const rel = await academyService.adminGetIdentityDocPreviewUrl(academy.id);
      setDocPreviewUrl(resolveApiMediaUrl(rel));
    } catch (err) {
      setError(extractApiError(err, 'Unable to open restricted owner identity document.'));
    }
  };

  const handleDecision = async (
    decision:
      | 'APPROVE'
      | 'APPROVE_UPDATES'
      | 'REJECT_UPDATES'
      | 'REJECT'
      | 'REQUEST_INFO'
      | 'SUSPEND'
      | 'RESTORE'
      | 'UNDER_REVIEW'
  ) => {
    if (!academy) return;
    if (
      (decision === 'REJECT' ||
        decision === 'REJECT_UPDATES' ||
        decision === 'REQUEST_INFO' ||
        decision === 'SUSPEND') &&
      !remarks.trim()
    ) {
      setError('Please enter reviewer remarks for rejecting, suspending, or requesting info.');
      return;
    }
    setSubmittingDecision(decision);
    setError(null);
    try {
      await academyService.adminReviewAcademy(academy.id, decision, remarks.trim());
      remarksDirtyRef.current = false;
      setSuccess(`Academy decision applied (${decision.replace(/_/g, ' ')}).`);
      await loadDetail();
      notifyAdminPendingChanged();
    } catch (err) {
      setError(extractApiError(err, 'Failed to process academy decision.'));
    } finally {
      setSubmittingDecision(null);
    }
  };

  if (loading) return <TableSkeleton rows={6} />;

  if (!academy) {
    return (
      <div className="space-y-4">
        <FeedbackBanner type="error" message={error || 'Academy not found.'} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />

      {(() => {
        const pendingObj = (academy.pendingUpdates || {}) as Record<string, any>;
        const pendingDiffs: FieldChangeDiff[] = Array.isArray(pendingObj.changedFields)
          ? pendingObj.changedFields
          : [];
        const fallbackDiffs: FieldChangeDiff[] = Array.isArray(academy.lastUpdatedFields)
          ? academy.lastUpdatedFields
          : [];
        const activeDiffs = pendingDiffs.length > 0 ? pendingDiffs : fallbackDiffs;

        if (academy.hasPendingReverification && academy.pendingUpdates) {
          return (
            <div className="space-y-3">
              {activeDiffs.length > 0 ? (
                <UpdatedFieldsDiffPanel
                  diffs={activeDiffs}
                  title="Pending Owner Updates Awaiting Admin Approval"
                  subtitle="Compare previous live values with newly submitted edits before publishing."
                  updatedAt={pendingObj.requestedAt || academy.lastUpdatedAt}
                  accent="sky"
                />
              ) : (
                <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-sky-950">
                      <Clock className="w-4 h-4 text-sky-700" />
                      Pending Owner Updates Awaiting Admin Approval
                    </div>
                    {pendingObj.requestedAt && (
                      <span className="text-[11px] text-sky-700 tabular-nums">
                        Submitted {new Date(pendingObj.requestedAt).toLocaleString()}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    {Object.entries(pendingObj)
                      .filter(([k]) => !['requestedAt', 'identityVerificationUpdate', 'changedFields'].includes(k))
                      .map(([key, val]) => (
                        <div key={key} className="bg-white border border-sky-200 rounded-lg p-2.5 space-y-1">
                          <div className="font-bold text-sky-900 uppercase tracking-wide text-[10px]">{key}</div>
                          <div className="text-slate-800 break-words">
                            {typeof val === 'object' && val !== null ? JSON.stringify(val) : String(val)}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {Array.isArray(pendingObj.images) && pendingObj.images.length > 0 && (
                <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-3.5 space-y-2">
                  <div className="text-xs font-bold text-sky-950">
                    Updated Gallery Preview ({pendingObj.images.length} photos)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {pendingObj.images.map((img: any, idx: number) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setLightboxImgUrl(resolveApiMediaUrl(img.url))}
                        className="w-20 h-14 rounded-lg overflow-hidden border border-sky-300 bg-white"
                      >
                        <AppImage
                          src={img.url}
                          alt={`${academy.name} updated photo ${idx + 1}`}
                          variant="academy"
                          maxWidth={240}
                          className="w-full h-full"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        }

        if (fallbackDiffs.length > 0) {
          return (
            <UpdatedFieldsDiffPanel
              diffs={fallbackDiffs}
              title="Recently Updated Fields by Academy Owner"
              subtitle="Exact changes submitted since previous review."
              updatedAt={academy.lastUpdatedAt}
              accent="amber"
            />
          );
        }
        return null;
      })()}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">{academy.name}</h1>
              <a
                href={buildAcademyMapUrl(academy)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-[#EA580C] hover:underline mt-1"
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {academy.fullAddress}, {academy.city}, {academy.state}, {academy.country}
                </span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            </div>
            <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
              {academy.approvalStatus.replace(/_/g, ' ')}
            </span>
          </div>

          <p className="text-sm text-slate-700">{academy.description || 'No description provided.'}</p>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Owner / Manager</dt>
              <dd className="font-semibold text-slate-900">{academy.ownerManagerName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Contact</dt>
              <dd className="font-mono text-slate-900">
                {academy.contactMobile} {academy.contactEmail ? `· ${academy.contactEmail}` : ''}
              </dd>
            </div>
          </dl>

          {/* Mandatory 1-5 Gallery Images */}
          <div className="space-y-2">
            <h2 className="font-bold text-sm text-slate-900">
              Academy Gallery ({academy.images?.length || 0}/5)
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {(academy.images || []).map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setLightboxImgUrl(resolveApiMediaUrl(img.url))}
                  className="aspect-video rounded-xl overflow-hidden border border-slate-200 bg-slate-100 block cursor-zoom-in"
                >
                  <AppImage
                    src={img.url}
                    alt={`${academy.name} ${i + 1}`}
                    variant="academy"
                    maxWidth={640}
                    showRetryButton
                    className="w-full h-full"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Sports Programs, Timings & Per-Game Fees */}
          <div className="space-y-3">
            <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <IndianRupee className="w-4 h-4 text-emerald-600" />
              Sports Programs &amp; Game-Wise Fees ({academy.sports?.length || 0})
            </h2>
            {academy.feeDetails && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs flex flex-wrap gap-x-4 gap-y-1">
                <span className="font-bold text-slate-800">
                  General Fee ({academy.feeDetails.feeDisplayMode}):
                </span>
                {academy.feeDetails.feeDisplayMode === 'contact' ? (
                  <span className="text-slate-600">Contact Academy</span>
                ) : (
                  <>
                    {academy.feeDetails.admissionFee != null && <span>Admission: ₹{academy.feeDetails.admissionFee}</span>}
                    {academy.feeDetails.monthlyFee != null && <span>Monthly: ₹{academy.feeDetails.monthlyFee}</span>}
                    {academy.feeDetails.quarterlyFee != null && <span>Quarterly: ₹{academy.feeDetails.quarterlyFee}</span>}
                    {academy.feeDetails.annualFee != null && <span>Annual: ₹{academy.feeDetails.annualFee}</span>}
                  </>
                )}
              </div>
            )}
            {(academy.sports || []).length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(academy.sports || []).map((sp, i) => {
                  const batchOut: string[] = [];
                  for (const b of sp.genderBatches || []) {
                    const s = String(b || '').trim();
                    if (s === 'Mixed' || s === 'All') batchOut.push('Boys', 'Girls');
                    else if (s) batchOut.push(s);
                  }
                  const cleanBatches = Array.from(new Set(batchOut));
                  return (
                    <div key={i} className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-1">
                      <div className="font-bold text-slate-900">{sp.sportName}</div>
                      {sp.ageGroups?.length > 0 && (
                        <div className="text-slate-600">Ages: {sp.ageGroups.join(', ')}</div>
                      )}
                      {cleanBatches.length > 0 && (
                        <div className="text-slate-600">Batches: {cleanBatches.join(', ')}</div>
                      )}
                      {sp.skillLevels?.length > 0 && (
                        <div className="text-slate-600">Levels: {sp.skillLevels.join(', ')}</div>
                      )}
                      {(sp.trainingDays || sp.trainingTimings) && (
                        <div className="text-slate-600">
                          Schedule: {[sp.trainingDays, sp.trainingTimings].filter(Boolean).join(' · ')}
                        </div>
                      )}
                      {sp.feeMode && sp.feeMode !== 'inherit' && (
                        <div className="pt-1 border-t border-slate-200 font-semibold text-emerald-800">
                          {sp.feeMode === 'contact'
                            ? 'Game Fee: Contact Academy'
                            : [
                                sp.admissionFee != null ? `Adm ₹${sp.admissionFee}` : '',
                                sp.monthlyFee != null ? `₹${sp.monthlyFee}/mo` : '',
                                sp.quarterlyFee != null ? `₹${sp.quarterlyFee}/qtr` : '',
                                sp.annualFee != null ? `₹${sp.annualFee}/yr` : '',
                              ]
                                .filter(Boolean)
                                .join(' · ') || 'Custom fee'}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Coaching Staff */}
          {(academy.coaches || []).length > 0 && (
            <div className="space-y-3">
              <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-600" />
                Coaching Staff ({academy.coaches?.length || 0})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(academy.coaches || []).map((c, idx) => (
                  <div
                    key={idx}
                    className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-start gap-3 text-xs"
                  >
                    {c.photoUrl ? (
                      <button
                        type="button"
                        onClick={() => setLightboxImgUrl(resolveApiMediaUrl(c.photoUrl!))}
                        className="w-12 h-12 rounded-xl overflow-hidden border border-slate-200 shrink-0 cursor-zoom-in"
                      >
                        <AppImage
                          src={c.photoUrl}
                          alt={c.name}
                          name={c.name}
                          variant="player"
                          maxWidth={160}
                          className="w-full h-full"
                        />
                      </button>
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-slate-200 text-slate-700 flex items-center justify-center font-bold shrink-0">
                        {(c.name || 'C').trim().charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="font-bold text-slate-900 truncate">{c.name}</div>
                      <div className="font-semibold text-emerald-700">
                        {[c.role || 'Coach', c.sportName].filter(Boolean).join(' · ')}
                      </div>
                      {(c.experienceYears != null || c.qualifications) && (
                        <div className="text-slate-600">
                          {[
                            c.experienceYears != null ? `${c.experienceYears} yrs exp` : '',
                            c.qualifications || '',
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      )}
                      {c.achievements && (
                        <div className="flex items-start gap-1 text-amber-800 font-medium">
                          <Award className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                          <span>{c.achievements}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Owner Identity Verification */}
          {academy.identityVerification && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs space-y-1">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-emerald-700" />
                  Owner Identity ({academy.identityVerification.verificationMethod})
                </div>
                <div className="font-mono text-slate-700">
                  {academy.identityVerification.aadhaarMasked ||
                    `${academy.identityVerification.alternativeIdType || ''} ${
                      academy.identityVerification.alternativeIdMasked || ''
                    }`}
                </div>
              </div>
              {academy.identityVerification.hasIdentityDoc && (
                <button
                  type="button"
                  onClick={handleOpenOwnerDoc}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                >
                  <Eye className="w-3.5 h-3.5" />
                  View Restricted Owner Doc
                </button>
              )}
            </div>
          )}

          {/* User Reports */}
          {academy.reports && academy.reports.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 space-y-2">
              <div className="font-bold text-xs text-red-900 flex items-center gap-1.5">
                <Flag className="w-3.5 h-3.5" />
                User Reports ({academy.reports.length})
              </div>
              {academy.reports.map((rep) => (
                <div key={rep.id} className="text-xs text-red-900 bg-white/80 rounded-lg p-2.5 border border-red-200">
                  <strong>{rep.reason}</strong> — {rep.details || 'No extra details'}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Review Controls */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 self-start">
          <h2 className="font-display text-lg font-bold text-slate-900">Academy Moderation</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Reviewer Remarks</label>
            <textarea
              rows={4}
              value={remarks}
              onChange={(e) => {
                remarksDirtyRef.current = true;
                setRemarks(e.target.value);
              }}
              placeholder="Enter approval notes, required changes, or suspension reason..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="space-y-2">
            {academy.hasPendingReverification && (
              <>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDecision('APPROVE_UPDATES')}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {submittingDecision === 'APPROVE_UPDATES' ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  )}
                  Approve &amp; Publish Updates
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDecision('REJECT_UPDATES')}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  {submittingDecision === 'REJECT_UPDATES' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  Reject Pending Updates
                </button>
              </>
            )}
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDecision('APPROVE')}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {submittingDecision === 'APPROVE' ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              Approve Academy
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDecision('UNDER_REVIEW')}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {submittingDecision === 'UNDER_REVIEW' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Clock className="w-3.5 h-3.5 shrink-0" />
              )}
              Mark Under Review
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDecision('REQUEST_INFO')}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {submittingDecision === 'REQUEST_INFO' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              )}
              Request Info
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDecision('REJECT')}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {submittingDecision === 'REJECT' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <XCircle className="w-3.5 h-3.5 shrink-0" />
              )}
              Reject Academy
            </button>
            {academy.approvalStatus === 'SUSPENDED' ? (
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDecision('RESTORE')}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                {submittingDecision === 'RESTORE' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                )}
                Restore Suspended Academy
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDecision('SUSPEND')}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-red-100 text-slate-700 hover:text-red-700 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                {submittingDecision === 'SUSPEND' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <Ban className="w-3.5 h-3.5 shrink-0" />
                )}
                Suspend Listing
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Audit History */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
        <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
          <History className="w-5 h-5 text-slate-500" />
          Audit History ({auditLogs.length})
        </h2>
        <div className="divide-y divide-slate-100 text-xs">
          {auditLogs.map((log) => (
            <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong>{log.action}</strong> by {log.actorName} ({log.actorRole})
                {log.remarks ? ` — "${log.remarks}"` : ''}
              </div>
              <span className="text-slate-400 tabular-nums">{new Date(log.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </section>

      <Modal
        open={Boolean(docPreviewUrl)}
        onClose={() => setDocPreviewUrl(null)}
        title={`Restricted Owner Identity Document — ${academy.name}`}
        subtitle={
          academy.identityVerification?.identityDocName || 'Audit-logged short-lived document viewer'
        }
        maxWidthClass="max-w-3xl"
      >
        {docPreviewUrl && (() => {
          const mime = String(academy.identityVerification?.identityDocMimeType || '').toLowerCase();
          const docName = String(academy.identityVerification?.identityDocName || '').toLowerCase();
          const isImage =
            mime.startsWith('image/') ||
            (!mime.includes('pdf') && /\.(jpg|jpeg|png|webp|gif)$/i.test(docName));
          return (
            <div className="space-y-3">
              {isImage ? (
                <img
                  src={docPreviewUrl}
                  alt="Owner identity document"
                  className="max-h-[68vh] w-auto mx-auto rounded-lg border border-slate-200 object-contain bg-slate-50"
                />
              ) : (
                <iframe
                  src={docPreviewUrl}
                  title="Owner ID Document"
                  className="w-full h-[68vh] rounded-lg border border-slate-200 bg-white"
                />
              )}
              <div className="flex justify-end">
                <a
                  href={`${docPreviewUrl}${docPreviewUrl.includes('?') ? '&' : '?'}download=1`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                >
                  Download Document
                </a>
              </div>
            </div>
          );
        })()}
      </Modal>

      {lightboxImgUrl && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[95] bg-slate-950/90 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxImgUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImgUrl(null)}
            aria-label="Close image preview"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white text-slate-900 hover:bg-slate-100 flex items-center justify-center shadow-lg"
          >
            <X className="w-5 h-5" />
          </button>
          <AppImage
            src={lightboxImgUrl}
            alt={academy.name}
            variant="academy"
            fallbackMode="icon"
            loading="eager"
            maxWidth={1600}
            showRetryButton
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-center rounded-xl"
            imgClassName="max-w-[94vw] max-h-[86vh] rounded-xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
