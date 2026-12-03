import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Ban,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  RotateCcw,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { academyService } from '../../services/academies/academyService.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { TableSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { Modal } from '../../components/common/Modal.tsx';

type AcademyStatusFilter =
  | 'ALL'
  | 'PENDING'
  | 'PENDING_APPROVAL'
  | 'UNDER_REVIEW'
  | 'ADDITIONAL_INFO_REQUIRED'
  | 'APPROVED'
  | 'REJECTED'
  | 'PENDING_UPDATES'
  | 'SUSPENDED';

const VALID_FILTERS = new Set<AcademyStatusFilter>([
  'ALL',
  'PENDING',
  'PENDING_APPROVAL',
  'UNDER_REVIEW',
  'ADDITIONAL_INFO_REQUIRED',
  'APPROVED',
  'REJECTED',
  'PENDING_UPDATES',
  'SUSPENDED',
]);

function normalizeStatusParam(raw: string | null): AcademyStatusFilter {
  const upper = String(raw || '').trim().toUpperCase();
  if (upper === 'INFO_REQUIRED') return 'ADDITIONAL_INFO_REQUIRED';
  if (VALID_FILTERS.has(upper as AcademyStatusFilter)) {
    return upper as AcademyStatusFilter;
  }
  return 'ALL';
}

function getStatusBadgeClass(status: string): string {
  switch (status) {
    case 'APPROVED':
      return 'bg-emerald-100 text-emerald-800 border border-emerald-200';
    case 'REJECTED':
    case 'SUSPENDED':
      return 'bg-red-100 text-red-800 border border-red-200';
    case 'UNDER_REVIEW':
      return 'bg-sky-100 text-sky-800 border border-sky-200';
    case 'ADDITIONAL_INFO_REQUIRED':
      return 'bg-orange-100 text-orange-800 border border-orange-200';
    default:
      return 'bg-amber-100 text-amber-800 border border-amber-200';
  }
}

export function AdminAcademyManagementPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [statusTab, setStatusTab] = useState<AcademyStatusFilter>(() =>
    normalizeStatusParam(searchParams.get('status'))
  );
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);
  const [actionModal, setActionModal] = useState<{
    academyId: string;
    academyName: string;
    decision: 'REJECT' | 'REQUEST_INFO' | 'SUSPEND';
  } | null>(null);
  const [modalRemarks, setModalRemarks] = useState('');

  const [academies, setAcademies] = useState<
    Array<{
      id: string;
      name: string;
      logoUrl: string;
      coverImageUrl: string;
      ownerManagerName: string;
      contactMobile: string;
      contactEmail?: string;
      city: string;
      state: string;
      country: string;
      approvalStatus: string;
      admissionOpen: boolean;
      hasPendingReverification: boolean;
      imagesCount: number;
      sports: string[];
      aadhaarMasked: string;
      verificationMethod?: string;
      alternativeIdMasked?: string;
      adminRemarks?: string;
      rejectionReason?: string;
      infoRequestReason?: string;
      suspensionReason?: string;
      reviewedByName?: string;
      reviewedAt?: string | null;
      viewsCount?: number;
      lastUpdatedFieldsCount?: number;
      lastUpdatedAt?: string | null;
      submittedAt: string;
    }>
  >([]);
  const [counts, setCounts] = useState({
    all: 0,
    pending: 0,
    pendingApproval: 0,
    underReview: 0,
    infoRequired: 0,
    approved: 0,
    rejected: 0,
    suspended: 0,
    pendingUpdates: 0,
  });

  useEffect(() => {
    const fromUrl = normalizeStatusParam(searchParams.get('status'));
    setStatusTab(fromUrl);
  }, [searchParams]);

  const handleSelectTab = (next: AcademyStatusFilter) => {
    setStatusTab(next);
    const params = new URLSearchParams(searchParams);
    if (next === 'ALL') {
      params.delete('status');
    } else {
      params.set('status', next);
    }
    setSearchParams(params, { replace: true });
  };

  const loadAcademies = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await academyService.adminListAcademies({
        status: statusTab,
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      setAcademies(res.academies || []);
      setCounts({
        all: res.counts?.all ?? 0,
        pending: res.counts?.pending ?? 0,
        pendingApproval: res.counts?.pendingApproval ?? 0,
        underReview: res.counts?.underReview ?? 0,
        infoRequired: res.counts?.infoRequired ?? 0,
        approved: res.counts?.approved ?? 0,
        rejected: res.counts?.rejected ?? 0,
        suspended: res.counts?.suspended ?? 0,
        pendingUpdates: res.counts?.pendingUpdates ?? 0,
      });
    } catch (err) {
      setError(extractApiError(err, 'Unable to load sports academies.'));
    } finally {
      setLoading(false);
    }
  }, [statusTab, search]);

  useEffect(() => {
    loadAcademies();
  }, [loadAcademies]);

  const handleQuickDecision = async (
    academyId: string,
    academyName: string,
    decision: 'APPROVE' | 'UNDER_REVIEW' | 'APPROVE_UPDATES' | 'RESTORE'
  ) => {
    setActingId(academyId);
    setError(null);
    setSuccess(null);
    try {
      await academyService.adminReviewAcademy(academyId, decision);
      setSuccess(`${academyName} updated (${decision.replace(/_/g, ' ')}).`);
      await loadAcademies();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update academy status.'));
    } finally {
      setActingId(null);
    }
  };

  const handleConfirmModalDecision = async () => {
    if (!actionModal) return;
    if (!modalRemarks.trim()) {
      setError('Please enter remarks explaining this decision.');
      return;
    }
    setActingId(actionModal.academyId);
    setError(null);
    setSuccess(null);
    try {
      await academyService.adminReviewAcademy(
        actionModal.academyId,
        actionModal.decision,
        modalRemarks.trim()
      );
      setSuccess(
        `${actionModal.academyName} marked as ${actionModal.decision.replace(/_/g, ' ')}.`
      );
      setActionModal(null);
      setModalRemarks('');
      await loadAcademies();
    } catch (err) {
      setError(extractApiError(err, 'Failed to submit academy moderation decision.'));
    } finally {
      setActingId(null);
    }
  };

  const tabs: Array<{ id: AcademyStatusFilter; label: string; count: number }> = [
    { id: 'ALL', label: 'All Academies', count: counts.all },
    { id: 'PENDING', label: 'Action Queue', count: counts.pending },
    { id: 'PENDING_APPROVAL', label: 'Pending', count: counts.pendingApproval },
    { id: 'UNDER_REVIEW', label: 'Under Review', count: counts.underReview },
    { id: 'ADDITIONAL_INFO_REQUIRED', label: 'Info Required', count: counts.infoRequired },
    { id: 'APPROVED', label: 'Approved', count: counts.approved },
    { id: 'REJECTED', label: 'Rejected', count: counts.rejected },
    { id: 'PENDING_UPDATES', label: 'Pending Updates', count: counts.pendingUpdates },
    { id: 'SUSPENDED', label: 'Suspended', count: counts.suspended },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Building2 className="w-6 h-6 text-[#EA580C]" />
            <span>Sports Academies &amp; Approval Queue</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review every sports academy across Pending, Under Review, Info Required, Approved, Rejected, and Suspended statuses.
          </p>
        </div>

        <Link
          to="/admin/verification-audit-logs"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-xs font-semibold text-slate-700 whitespace-nowrap self-start sm:self-auto"
        >
          <ShieldCheck className="w-4 h-4 text-[#EA580C]" />
          Verification Audit Logs
        </Link>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Academies', val: counts.all, target: 'ALL' as const, tone: 'text-slate-900' },
          { label: 'Pending', val: counts.pendingApproval, target: 'PENDING_APPROVAL' as const, tone: 'text-amber-700' },
          { label: 'Under Review', val: counts.underReview, target: 'UNDER_REVIEW' as const, tone: 'text-sky-700' },
          { label: 'Approved', val: counts.approved, target: 'APPROVED' as const, tone: 'text-emerald-700' },
          { label: 'Rejected', val: counts.rejected, target: 'REJECTED' as const, tone: 'text-red-700' },
          { label: 'Suspended / Edits', val: counts.suspended + counts.pendingUpdates, target: 'SUSPENDED' as const, tone: 'text-slate-700' },
        ].map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => handleSelectTab(card.target)}
            className={`text-left bg-white border rounded-xl p-3.5 transition-colors ${
              statusTab === card.target
                ? 'border-[#EA580C] ring-1 ring-[#EA580C]/30'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <p className="text-[11px] font-semibold text-slate-500">{card.label}</p>
            <p className={`font-mono text-2xl font-bold tabular-nums mt-1 ${card.tone}`}>{card.val}</p>
          </button>
        ))}
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 bg-white border border-slate-200 rounded-xl p-1.5">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={statusTab === tab.id}
              onClick={() => handleSelectTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                statusTab === tab.id
                  ? 'bg-[#EA580C] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label} <span className="font-mono opacity-80 tabular-nums">({tab.count})</span>
            </button>
          ))}
        </div>

        <div className="relative shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search academy, city, owner, sport..."
            className="min-h-[40px] pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg w-full sm:w-72"
          />
        </div>
      </div>

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />

      {loading ? (
        <TableSkeleton rows={6} />
      ) : academies.length === 0 ? (
        <EmptyState
          icon={<Building2 className="w-6 h-6" />}
          title="No academies found for this filter"
          description="Switch to All Academies or another status tab to view submitted or approved academies."
        />
      ) : (
        <div className="space-y-4">
          {/* Mobile-First Cards (< md) */}
          <div className="space-y-3 md:hidden">
            {academies.map((ac) => {
              const status = ac.approvalStatus || 'PENDING_APPROVAL';
              const isBusy = actingId === ac.id;
              return (
                <div key={`m-${ac.id}`} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 text-base">{ac.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {ac.ownerManagerName || 'Owner'} · {[ac.city, ac.state].filter(Boolean).join(', ')}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${getStatusBadgeClass(
                        status
                      )}`}
                    >
                      {status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    {(ac.lastUpdatedFieldsCount || 0) > 0 && (
                      <span className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-900 font-bold">
                        Updated ({ac.lastUpdatedFieldsCount})
                      </span>
                    )}
                    {ac.hasPendingReverification && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-bold">
                        <Clock className="w-3 h-3" />
                        Pending Reapproval
                      </span>
                    )}
                    <span className="text-slate-600 font-medium">
                      {ac.imagesCount ?? 0} photos · {(ac.sports || []).join(', ') || 'General'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {ac.hasPendingReverification && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleQuickDecision(ac.id, ac.name, 'APPROVE_UPDATES')}
                        className="min-h-[44px] px-3 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold"
                      >
                        Approve Edits
                      </button>
                    )}
                    {status !== 'APPROVED' && status !== 'SUSPENDED' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleQuickDecision(ac.id, ac.name, 'APPROVE')}
                        className="min-h-[44px] px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                      >
                        Approve
                      </button>
                    )}
                    <Link
                      to={`/admin/academies/${ac.id}`}
                      className="col-span-2 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
                    >
                      <Eye className="w-4 h-4" />
                      Inspect Details &amp; Changes
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table (>= md) */}
          <div className="hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-3 px-4">Academy</th>
                  <th className="py-3 px-4">Owner / Contact</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Photos / Sports</th>
                  <th className="py-3 px-4">Owner ID</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {academies.map((ac) => {
                  const status = ac.approvalStatus || 'PENDING_APPROVAL';
                  const isBusy = actingId === ac.id;
                  return (
                    <tr key={ac.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-9 rounded-lg overflow-hidden bg-slate-100 shrink-0 flex items-center justify-center">
                            {ac.coverImageUrl ? (
                              <img
                                src={resolveApiMediaUrl(ac.coverImageUrl)}
                                alt={ac.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Building2 className="w-4 h-4 text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate max-w-[220px]">{ac.name}</div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                              {(ac.lastUpdatedFieldsCount || 0) > 0 && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-sky-100 text-sky-900 text-[10px] font-bold">
                                  Updated ({ac.lastUpdatedFieldsCount})
                                </span>
                              )}
                              {ac.hasPendingReverification && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-700">
                                  <Clock className="w-3 h-3" />
                                  Pending Sensitive Edits
                                </span>
                              )}
                            </div>
                            {ac.submittedAt && (
                              <div className="text-[11px] text-slate-400">
                                Submitted {new Date(ac.submittedAt).toLocaleDateString()}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <div className="font-semibold text-slate-800">{ac.ownerManagerName || 'Owner'}</div>
                        <div className="text-slate-500 font-mono">{ac.contactMobile}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {[ac.city, ac.state].filter(Boolean).join(', ')}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <span className="font-bold tabular-nums">{ac.imagesCount ?? 0}</span> photos ·{' '}
                        <span className="text-slate-600">{(ac.sports || []).join(', ') || 'General'}</span>
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-slate-700">
                        {ac.aadhaarMasked || ac.alternativeIdMasked || 'Gov ID'}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${getStatusBadgeClass(
                            status
                          )}`}
                        >
                          {status.replace(/_/g, ' ')}
                        </span>
                        {(ac.rejectionReason || ac.infoRequestReason || ac.suspensionReason) && (
                          <p className="text-[11px] text-slate-500 truncate max-w-[180px] mt-1">
                            {ac.rejectionReason || ac.infoRequestReason || ac.suspensionReason}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          {status !== 'APPROVED' && status !== 'SUSPENDED' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleQuickDecision(ac.id, ac.name, 'APPROVE')}
                              title="Approve Academy"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap disabled:opacity-50"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Approve
                            </button>
                          )}
                          {ac.hasPendingReverification && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleQuickDecision(ac.id, ac.name, 'APPROVE_UPDATES')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold whitespace-nowrap disabled:opacity-50"
                            >
                              Approve Edits
                            </button>
                          )}
                          {(status === 'PENDING_APPROVAL' || status === 'VERIFICATION_PENDING') && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleQuickDecision(ac.id, ac.name, 'UNDER_REVIEW')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-semibold whitespace-nowrap disabled:opacity-50"
                            >
                              Under Review
                            </button>
                          )}
                          {status === 'SUSPENDED' ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleQuickDecision(ac.id, ac.name, 'RESTORE')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold whitespace-nowrap disabled:opacity-50"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Restore
                            </button>
                          ) : (
                            status !== 'REJECTED' && (
                              <>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => {
                                    setModalRemarks('');
                                    setActionModal({
                                      academyId: ac.id,
                                      academyName: ac.name,
                                      decision: 'REQUEST_INFO',
                                    });
                                  }}
                                  title="Request More Info"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold whitespace-nowrap disabled:opacity-50"
                                >
                                  <AlertCircle className="w-3.5 h-3.5" />
                                  Info
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => {
                                    setModalRemarks('');
                                    setActionModal({
                                      academyId: ac.id,
                                      academyName: ac.name,
                                      decision: status === 'APPROVED' ? 'SUSPEND' : 'REJECT',
                                    });
                                  }}
                                  title={status === 'APPROVED' ? 'Suspend Academy' : 'Reject Academy'}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold whitespace-nowrap disabled:opacity-50"
                                >
                                  {status === 'APPROVED' ? (
                                    <>
                                      <Ban className="w-3.5 h-3.5" />
                                      Suspend
                                    </>
                                  ) : (
                                    <>
                                      <XCircle className="w-3.5 h-3.5" />
                                      Reject
                                    </>
                                  )}
                                </button>
                              </>
                            )
                          )}
                          <Link
                            to={`/admin/academies/${ac.id}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Inspect
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(actionModal)}
        onClose={() => {
          if (!actingId) setActionModal(null);
        }}
        title={
          actionModal?.decision === 'REJECT'
            ? `Reject Academy — ${actionModal.academyName}`
            : actionModal?.decision === 'SUSPEND'
              ? `Suspend Academy — ${actionModal?.academyName}`
              : `Request Additional Info — ${actionModal?.academyName}`
        }
        subtitle="Provide clear remarks that will be logged and sent to the academy owner."
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <textarea
            rows={4}
            value={modalRemarks}
            onChange={(e) => setModalRemarks(e.target.value)}
            placeholder="Enter specific remarks or required document corrections..."
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={Boolean(actingId)}
              onClick={() => setActionModal(null)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={Boolean(actingId)}
              onClick={handleConfirmModalDecision}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-50"
            >
              Confirm {actionModal?.decision.replace(/_/g, ' ')}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
