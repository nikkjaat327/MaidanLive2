import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Search, Shield, ShieldCheck } from 'lucide-react';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { useViewerScope } from '../../hooks/queries/useAuthScope.ts';
import { useAdminPlayerProfilesQuery } from '../../hooks/queries/useAdminQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { TableSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { TeamAvatar } from '../../components/common/TeamAvatar.tsx';

export function AdminPlayerRegistrationsPage() {
  const { adminId } = useViewerScope();
  const [statusTab, setStatusTab] = useState<'ALL' | 'PENDING' | 'VERIFIED_BADGE' | 'APPROVED' | 'REJECTED' | 'INFO_REQUIRED'>('PENDING');
  const [search, setSearch] = useState('');
  const profilesQuery = useAdminPlayerProfilesQuery(adminId, statusTab, search);
  const profiles = profilesQuery.data?.profiles ?? [];
  const counts = profilesQuery.data?.counts ?? {
    all: 0,
    pending: 0,
    approved: 0,
    verifiedBadge: 0,
    rejected: 0,
    infoRequired: 0,
  };
  const loading = profilesQuery.isLoading && !profilesQuery.data;
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profilesQuery.isError) {
      setError(extractApiError(profilesQuery.error, 'Unable to load player registrations.'));
    } else if (profilesQuery.data) {
      setError(null);
    }
  }, [profilesQuery.isError, profilesQuery.error, profilesQuery.data]);

  useScrollRestoration(`admin-player-regs-${statusTab}`, { ready: !loading });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Player Registrations &amp; Player ID Verification
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review athlete profiles, inspect Aadhaar / Govt ID and achievement certificates together, and manage Verified Badges.
          </p>
        </div>
      </div>

      {/* Filter Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 bg-white border border-slate-200 rounded-xl p-1">
          {[
            { id: 'PENDING' as const, label: 'Pending Docs', count: counts.pending, showDot: counts.pending > 0 },
            { id: 'VERIFIED_BADGE' as const, label: 'Verified Badge', count: counts.verifiedBadge ?? 0, showDot: false },
            { id: 'APPROVED' as const, label: 'Active IDs', count: counts.approved, showDot: false },
            { id: 'INFO_REQUIRED' as const, label: 'Info Required', count: counts.infoRequired, showDot: counts.infoRequired > 0 },
            { id: 'REJECTED' as const, label: 'Rejected', count: counts.rejected, showDot: false },
            { id: 'ALL' as const, label: 'All', count: counts.all, showDot: false },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={statusTab === tab.id}
              onClick={() => setStatusTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                statusTab === tab.id
                  ? 'bg-[#EA580C] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.showDot && (
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    statusTab === tab.id ? 'bg-white' : 'bg-[#EA580C]'
                  }`}
                />
              )}
              <span>{tab.label}</span>
              <span className="font-mono opacity-80 tabular-nums">({tab.count})</span>
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, city, or MLP-ID..."
            className="min-h-[40px] pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg w-64"
          />
        </div>
      </div>

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      {profilesQuery.isError && (
        <div className="flex justify-start">
          <button
            type="button"
            onClick={() => void profilesQuery.refetch()}
            className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
          >
            Retry Loading Queue
          </button>
        </div>
      )}

      {loading ? (
        <TableSkeleton rows={6} />
      ) : profiles.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="w-6 h-6" />}
          title="No player registrations in this queue"
          description="Switch status filter or wait for new athlete submissions."
        />
      ) : (
        <div className="space-y-4">
          {/* Mobile-First Cards (< md) */}
          <div className="space-y-3 md:hidden">
            {profiles.map((p) => (
              <div key={`m-${p.id}`} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <TeamAvatar
                      name={p.fullName}
                      logoUrl={resolveApiMediaUrl(p.profilePhotoUrl)}
                      size="sm"
                      variant="player"
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{p.fullName}</div>
                      <div className="text-xs text-slate-500">
                        {p.uniquePlayerId || p.mobileNumber} · {p.city}, {p.state}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      p.approvalStatus === 'APPROVED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : p.approvalStatus === 'REJECTED'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {p.approvalStatus.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  {p.identityVerificationStatus === 'PENDING' && (
                    <span className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-900 font-bold">
                      ID Doc Pending
                    </span>
                  )}
                  {p.identityVerificationStatus === 'VERIFIED' && (
                    <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold">
                      ID Verified ✓
                    </span>
                  )}
                  {p.hasVerificationBadge ? (
                    <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white font-bold">
                      Badge Active ✓
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 font-bold">
                      {p.identityVerificationStatus === 'VERIFIED'
                        ? p.achievementsSummary.pending > 0
                          ? 'Cert Pending'
                          : 'Needs Certificate'
                        : p.achievementsSummary.verified > 0
                          ? 'Needs ID Verify'
                          : p.achievementsSummary.total > 0 || p.hasIdentityDoc
                            ? 'Pending Review'
                            : '0/2 Docs'}
                    </span>
                  )}
                  {p.hasUnverifiedUpdates && (p.lastUpdatedFieldsCount || 0) > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-bold">
                      Doc Updated ({p.lastUpdatedFieldsCount})
                    </span>
                  )}
                  <span className="text-slate-600">{p.sports.join(', ') || 'No sports'}</span>
                </div>

                <Link
                  to={`/admin/player-registrations/${p.id}`}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                >
                  <Eye className="w-4 h-4" />
                  Inspect &amp; Verify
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
                  <th className="py-3 px-4">Player</th>
                  <th className="py-3 px-4">Sports</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">ID Check</th>
                  <th className="py-3 px-4">Achievements</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {profiles.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <TeamAvatar
                          name={p.fullName}
                          logoUrl={resolveApiMediaUrl(p.profilePhotoUrl)}
                          size="sm"
                          variant="player"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 flex flex-wrap items-center gap-1.5">
                            <span className="truncate">{p.fullName}</span>
                            {p.hasUnverifiedUpdates && (p.lastUpdatedFieldsCount || 0) > 0 && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                                Doc Updated ({p.lastUpdatedFieldsCount})
                              </span>
                            )}
                            {p.isMinor && (
                              <span
                                title="Minor athlete"
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 text-[10px] font-bold"
                              >
                                <Shield className="w-2.5 h-2.5" />
                                Minor
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500">
                            {p.uniquePlayerId ? (
                              <span className="font-mono font-bold text-emerald-700">{p.uniquePlayerId}</span>
                            ) : (
                              <span>{p.mobileNumber}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      {p.sports.join(', ') || '—'}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {p.city}, {p.state}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-slate-700">
                      {p.verificationMethod === 'AADHAAR' ? p.aadhaarMasked || 'Masked' : p.verificationMethod}
                    </td>
                    <td className="py-3 px-4 text-xs tabular-nums">
                      <span className="font-semibold text-emerald-700">{p.achievementsSummary.verified}</span> verified /{' '}
                      <span className="font-semibold text-amber-700">{p.achievementsSummary.pending}</span> pending
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            p.approvalStatus === 'APPROVED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : p.approvalStatus === 'REJECTED'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {p.approvalStatus.replace(/_/g, ' ')}
                        </span>
                        {p.identityVerificationStatus === 'PENDING' && (
                          <span className="inline-block px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 text-[10px] font-bold">
                            ID Pending
                          </span>
                        )}
                        {p.identityVerificationStatus === 'VERIFIED' && (
                          <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                            ID ✓
                          </span>
                        )}
                        {p.hasVerificationBadge ? (
                          <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                            Badge ✓
                          </span>
                        ) : (
                          <span className="inline-block px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                            {p.identityVerificationStatus === 'VERIFIED'
                              ? p.achievementsSummary.pending > 0
                                ? 'Cert Pending'
                                : 'Cert Missing'
                              : p.achievementsSummary.verified > 0
                                ? 'ID Pending'
                                : p.achievementsSummary.total > 0 || p.hasIdentityDoc
                                  ? 'Pending'
                                  : '0/2 Docs'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        to={`/admin/player-registrations/${p.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Inspect &amp; Verify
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
