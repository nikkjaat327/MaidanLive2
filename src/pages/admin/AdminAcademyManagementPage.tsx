import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Building2, Clock, Eye, History, MapPin, Search, ShieldCheck } from 'lucide-react';
import { academyService } from '../../services/academies/academyService.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { TableSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { TeamAvatar } from '../../components/common/TeamAvatar.tsx';

type AcademyStatusFilter =
  | 'ALL'
  | 'PENDING'
  | 'PENDING_APPROVAL'
  | 'UNDER_REVIEW'
  | 'INFO_REQUIRED'
  | 'PENDING_UPDATES'
  | 'APPROVED'
  | 'REJECTED'
  | 'SUSPENDED';

const VALID_STATUS_FILTERS = new Set<AcademyStatusFilter>([
  'ALL',
  'PENDING',
  'PENDING_APPROVAL',
  'UNDER_REVIEW',
  'INFO_REQUIRED',
  'PENDING_UPDATES',
  'APPROVED',
  'REJECTED',
  'SUSPENDED',
]);

function normalizeStatusParam(raw: string | null): AcademyStatusFilter {
  const upper = String(raw || '').trim().toUpperCase();
  if (upper === 'ADDITIONAL_INFO_REQUIRED') return 'INFO_REQUIRED';
  if (VALID_STATUS_FILTERS.has(upper as AcademyStatusFilter)) {
    return upper as AcademyStatusFilter;
  }
  return 'PENDING';
}

function statusBadgeClass(status: string): string {
  switch (status) {
    case 'APPROVED':
      return 'bg-emerald-100 text-emerald-800';
    case 'REJECTED':
      return 'bg-red-100 text-red-800';
    case 'SUSPENDED':
      return 'bg-slate-200 text-slate-800';
    case 'UNDER_REVIEW':
      return 'bg-sky-100 text-sky-800';
    default:
      return 'bg-amber-100 text-amber-800';
  }
}

export function AdminAcademyManagementPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const statusTab = normalizeStatusParam(searchParams.get('status'));
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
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
      viewsCount?: number;
      lastUpdatedFieldsCount?: number;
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

  const handleSelectStatus = (nextStatus: AcademyStatusFilter) => {
    const next = new URLSearchParams(searchParams);
    if (nextStatus === 'PENDING') {
      next.delete('status');
    } else {
      next.set('status', nextStatus);
    }
    setSearchParams(next, { replace: true });
  };

  const loadList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await academyService.adminListAcademies({
        status: statusTab,
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      setAcademies(res.academies || []);
      setCounts(
        res.counts || {
          all: 0,
          pending: 0,
          pendingApproval: 0,
          underReview: 0,
          infoRequired: 0,
          approved: 0,
          rejected: 0,
          suspended: 0,
          pendingUpdates: 0,
        }
      );
    } catch (err) {
      setError(extractApiError(err, 'Unable to load academy registrations.'));
    } finally {
      setLoading(false);
    }
  }, [statusTab, search]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const filterTabs: Array<{ id: AcademyStatusFilter; label: string; count: number }> = [
    { id: 'PENDING', label: 'Pending Queue', count: counts.pending },
    { id: 'PENDING_APPROVAL', label: 'New', count: counts.pendingApproval },
    { id: 'UNDER_REVIEW', label: 'Under Review', count: counts.underReview },
    { id: 'INFO_REQUIRED', label: 'Info Required', count: counts.infoRequired },
    { id: 'PENDING_UPDATES', label: 'Pending Edits', count: counts.pendingUpdates },
    { id: 'APPROVED', label: 'Approved', count: counts.approved },
    { id: 'REJECTED', label: 'Rejected', count: counts.rejected },
    { id: 'SUSPENDED', label: 'Suspended', count: counts.suspended },
    { id: 'ALL', label: 'All', count: counts.all },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Sports Academy Verification &amp; Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review academy listings, verify owner identity documents, and approve profile updates before publishing.
          </p>
        </div>

        <Link
          to="/admin/verification-audit-logs"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-100 border border-slate-200 text-slate-800 text-xs font-bold whitespace-nowrap hover:bg-slate-200"
        >
          <History className="w-4 h-4" />
          Verification Audit Logs
        </Link>
      </div>

      {/* Filter Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 bg-white border border-slate-200 rounded-xl p-1">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={statusTab === tab.id}
              onClick={() => handleSelectStatus(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                statusTab === tab.id
                  ? 'bg-[#EA580C] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}{' '}
              <span className="ml-1 font-mono opacity-80 tabular-nums">({tab.count})</span>
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search academy, owner, city, sport..."
            className="min-h-[40px] pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg w-64"
          />
        </div>
      </div>

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />

      {loading ? (
        <TableSkeleton rows={6} />
      ) : academies.length === 0 ? (
        <EmptyState
          icon={<Building2 className="w-6 h-6" />}
          title="No academies in this queue"
          description="Switch status filter or wait for new sports academy registrations."
        />
      ) : (
        <div className="space-y-4">
          {/* Mobile-First Cards (< md) */}
          <div className="space-y-3 md:hidden">
            {academies.map((a) => (
              <div key={`m-${a.id}`} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <TeamAvatar
                      name={a.name}
                      logoUrl={resolveApiMediaUrl(a.logoUrl || a.coverImageUrl)}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{a.name}</div>
                      <div className="text-xs text-slate-500 truncate">
                        {a.ownerManagerName} · {a.city}, {a.state}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${statusBadgeClass(
                      a.approvalStatus
                    )}`}
                  >
                    {a.approvalStatus.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  {a.hasPendingReverification && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-100 text-sky-900 font-bold">
                      <Clock className="w-3 h-3" />
                      Pending Edits
                    </span>
                  )}
                  {(a.lastUpdatedFieldsCount || 0) > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-bold">
                      Updated ({a.lastUpdatedFieldsCount} fields)
                    </span>
                  )}
                  <span className="text-slate-600">{a.sports.join(', ') || 'No sports'}</span>
                </div>

                <Link
                  to={`/admin/academies/${a.id}`}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                >
                  <Eye className="w-4 h-4" />
                  Inspect &amp; Review
                </Link>
              </div>
            ))}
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
                    <th className="py-3 px-4">Sports</th>
                    <th className="py-3 px-4">Owner ID</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {academies.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <TeamAvatar
                            name={a.name}
                            logoUrl={resolveApiMediaUrl(a.logoUrl || a.coverImageUrl)}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 flex flex-wrap items-center gap-1.5">
                              <span className="truncate">{a.name}</span>
                              {a.hasPendingReverification && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-100 text-sky-900 text-[10px] font-bold">
                                  <ShieldCheck className="w-2.5 h-2.5" />
                                  Edits Pending
                                </span>
                              )}
                              {(a.lastUpdatedFieldsCount || 0) > 0 && !a.hasPendingReverification && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                                  Updated ({a.lastUpdatedFieldsCount})
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500">
                              {a.imagesCount} gallery photos ·{' '}
                              {a.admissionOpen ? 'Admissions Open' : 'Admissions Closed'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <div className="font-semibold text-slate-900">{a.ownerManagerName}</div>
                        <div className="font-mono text-slate-500">{a.contactMobile}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          {a.city}, {a.state}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">
                        {a.sports.join(', ') || '—'}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-slate-700">
                        {a.verificationMethod === 'AADHAAR'
                          ? a.aadhaarMasked || 'Masked'
                          : a.alternativeIdMasked || a.verificationMethod || 'Verified'}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${statusBadgeClass(
                            a.approvalStatus
                          )}`}
                        >
                          {a.approvalStatus.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          to={`/admin/academies/${a.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Inspect &amp; Review
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
