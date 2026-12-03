import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  CheckCircle2,
  Clock,
  Eye,
  Flag,
  History,
  Lock,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { AcademyData, VerificationAuditLogEntry } from '../../types/index.ts';
import { academyService } from '../../services/academies/academyService.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { TableSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { Modal } from '../../components/common/Modal.tsx';

export function AdminAcademyVerificationDetailPage() {
  const { id = '' } = useParams();
  const [loading, setLoading] = useState(true);
  const [academy, setAcademy] = useState<AcademyData | null>(null);
  const [auditLogs, setAuditLogs] = useState<VerificationAuditLogEntry[]>([]);
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [docPreviewUrl, setDocPreviewUrl] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await academyService.adminGetAcademyDetail(id);
      setAcademy(data.academy);
      setAuditLogs(data.auditLogs || []);
      setRemarks(data.academy?.adminRemarks || '');
    } catch (err) {
      setError(extractApiError(err, 'Unable to load academy details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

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
      | 'REJECT'
      | 'REQUEST_INFO'
      | 'SUSPEND'
      | 'RESTORE'
      | 'UNDER_REVIEW'
  ) => {
    if (!academy) return;
    if ((decision === 'REJECT' || decision === 'REQUEST_INFO' || decision === 'SUSPEND') && !remarks.trim()) {
      setError('Please enter reviewer remarks for rejecting, suspending, or requesting info.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await academyService.adminReviewAcademy(academy.id, decision, remarks.trim());
      setSuccess(`Academy decision applied (${decision.replace(/_/g, ' ')}).`);
      await loadDetail();
    } catch (err) {
      setError(extractApiError(err, 'Failed to process academy decision.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <TableSkeleton rows={6} />;

  if (!academy) {
    return (
      <div className="space-y-4">
        <Link to="/admin/academies" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600">
          <ArrowLeft className="w-4 h-4" />
          Back to Academy Management
        </Link>
        <FeedbackBanner type="error" message={error || 'Academy not found.'} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to="/admin/academies"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Academy Management
      </Link>

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />

      {academy.hasPendingReverification && academy.pendingUpdates && (
        <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-sky-950">
            <Clock className="w-4 h-4 text-sky-700" />
            Pending Owner Re-Verification Edits
          </div>
          <pre className="text-xs bg-white border border-sky-200 rounded-lg p-3 overflow-x-auto text-slate-800">
            {JSON.stringify(academy.pendingUpdates, null, 2)}
          </pre>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">{academy.name}</h1>
              <p className="text-xs text-slate-500 mt-1">
                {academy.fullAddress}, {academy.city}, {academy.state}, {academy.country}
              </p>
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
                <a
                  key={i}
                  href={resolveApiMediaUrl(img.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="aspect-video rounded-xl overflow-hidden border border-slate-200 bg-slate-100 block"
                >
                  <img
                    src={resolveApiMediaUrl(img.url)}
                    alt={`${academy.name} ${i + 1}`}
                    className="w-full h-full object-cover"
                  />
                </a>
              ))}
            </div>
          </div>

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
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Enter approval notes, required changes, or suspension reason..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="space-y-2">
            {academy.hasPendingReverification && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDecision('APPROVE_UPDATES')}
                className="w-full min-h-[42px] px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                Approve Pending Edits
              </button>
            )}
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDecision('APPROVE')}
              className="w-full min-h-[42px] px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              Approve Academy
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDecision('UNDER_REVIEW')}
              className="w-full min-h-[40px] px-4 py-2 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Clock className="w-3.5 h-3.5" />
              Mark Under Review
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDecision('REQUEST_INFO')}
              className="w-full min-h-[40px] px-4 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <AlertCircle className="w-3.5 h-3.5" />
              Request Info
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDecision('REJECT')}
              className="w-full min-h-[40px] px-4 py-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <XCircle className="w-3.5 h-3.5" />
              Reject Academy
            </button>
            {academy.approvalStatus === 'SUSPENDED' ? (
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDecision('RESTORE')}
                className="w-full min-h-[40px] px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restore Suspended Academy
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDecision('SUSPEND')}
                className="w-full min-h-[40px] px-4 py-2 rounded-lg bg-slate-100 hover:bg-red-100 text-slate-700 hover:text-red-700 text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Ban className="w-3.5 h-3.5" />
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
        subtitle="Audit-logged short-lived document viewer"
        maxWidthClass="max-w-3xl"
      >
        {docPreviewUrl && (
          <iframe
            src={docPreviewUrl}
            title="Owner ID Document"
            className="w-full h-[68vh] rounded-lg border border-slate-200 bg-white"
          />
        )}
      </Modal>
    </div>
  );
}
