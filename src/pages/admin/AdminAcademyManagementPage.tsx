import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Clock, Eye, Search } from 'lucide-react';
import { academyService } from '../../services/academies/academyService.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { TableSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';

export function AdminAcademyManagementPage() {
  const [statusTab, setStatusTab] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED' | 'PENDING_UPDATES'>('PENDING');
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
      city: string;
      state: string;
      country: string;
      approvalStatus: string;
      admissionOpen: boolean;
      hasPendingReverification: boolean;
      imagesCount: number;
      sports: string[];
      aadhaarMasked: string;
      submittedAt: string;
    }>
  >([]);
  const [counts, setCounts] = useState({
    all: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    suspended: 0,
    pendingUpdates: 0,
  });

  const loadAcademies = useCallback(async () => {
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
          approved: 0,
          rejected: 0,
          suspended: 0,
          pendingUpdates: 0,
        }
      );
    } catch (err) {
      setError(extractApiError(err, 'Unable to load sports academies.'));
    } finally {
      setLoading(false);
    }
  }, [statusTab, search]);

  useEffect(() => {
    loadAcademies();
  }, [loadAcademies]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Sports Academy Verification &amp; Management
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Verify new academy registrations, review owner ID documents, approve sensitive updates, or handle reports.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 bg-white border border-slate-200 rounded-xl p-1">
          {[
            { id: 'PENDING' as const, label: 'Pending', count: counts.pending },
            { id: 'PENDING_UPDATES' as const, label: 'Pending Updates', count: counts.pendingUpdates },
            { id: 'APPROVED' as const, label: 'Approved', count: counts.approved },
            { id: 'REJECTED' as const, label: 'Rejected', count: counts.rejected },
            { id: 'SUSPENDED' as const, label: 'Suspended', count: counts.suspended },
            { id: 'ALL' as const, label: 'All', count: counts.all },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                statusTab === tab.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label} <span className="font-mono opacity-80 tabular-nums">({tab.count})</span>
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search academy or city..."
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
          description="Select another status filter or wait for new academy registrations."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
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
                  <th className="py-3 px-4 text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {academies.map((ac) => (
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
                          {ac.hasPendingReverification && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-700">
                              <Clock className="w-3 h-3" />
                              Pending Sensitive Edits
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <div className="font-semibold text-slate-800">{ac.ownerManagerName}</div>
                      <div className="text-slate-500 font-mono">{ac.contactMobile}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {ac.city}, {ac.state}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <span className="font-bold tabular-nums">{ac.imagesCount}</span> photos ·{' '}
                      <span className="text-slate-600">{ac.sports.join(', ') || 'General'}</span>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-slate-700">
                      {ac.aadhaarMasked || 'Gov ID'}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          ac.approvalStatus === 'APPROVED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : ac.approvalStatus === 'REJECTED' || ac.approvalStatus === 'SUSPENDED'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {ac.approvalStatus.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        to={`/admin/academies/${ac.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Inspect
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
