import { Link } from 'react-router-dom';
import { ArrowUpRight, Eye, ShieldCheck } from 'lucide-react';
import type { RecentPlayerRegistrationSummary } from '../../types/index.ts';
import { resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { TeamAvatar } from '../common/TeamAvatar.tsx';

interface AdminRecentPlayerRegistrationsTableProps {
  rows?: RecentPlayerRegistrationSummary[];
  loading?: boolean;
}

function getStatusMeta(status: string): { label: string; dotClass: string; textClass: string } {
  const normalized = String(status || '').toUpperCase();
  if (normalized === 'APPROVED') {
    return {
      label: 'Approved',
      dotClass: 'bg-emerald-600',
      textClass: 'text-emerald-700',
    };
  }
  if (normalized === 'REJECTED') {
    return {
      label: 'Rejected',
      dotClass: 'bg-red-600',
      textClass: 'text-red-700',
    };
  }
  if (normalized === 'ADDITIONAL_INFO_REQUIRED') {
    return {
      label: 'Info Required',
      dotClass: 'bg-amber-600',
      textClass: 'text-amber-700',
    };
  }
  if (normalized === 'UNDER_REVIEW') {
    return {
      label: 'Under Review',
      dotClass: 'bg-sky-600',
      textClass: 'text-sky-700',
    };
  }
  return {
    label: 'Pending Verification',
    dotClass: 'bg-amber-600',
    textClass: 'text-amber-700',
  };
}

function formatSubmittedDate(isoString: string): string {
  if (!isoString) return '—';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function AdminRecentPlayerRegistrationsTable({
  rows = [],
  loading = false,
}: AdminRecentPlayerRegistrationsTableProps) {
  const entries = rows.slice(0, 5);

  return (
    <section
      aria-label="Recent Player Registrations"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-base font-bold text-slate-900">
              Recent Player Registrations
            </h2>
            {!loading && (
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                Last {entries.length}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Latest 5 athlete registration entries for quick verification access.
          </p>
        </div>

        <Link
          to="/admin/player-registrations"
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 whitespace-nowrap shrink-0 transition-colors"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-[#EA580C]" />
          <span>View All Registrations</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
        </Link>
      </div>

      {loading ? (
        <div className="p-4 space-y-2.5 animate-pulse">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div key={idx} className="h-11 bg-slate-100 rounded-lg" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className="px-5 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            No player registration entries found yet. New athlete KYC &amp; Player ID submissions will appear here.
          </span>
          <Link
            to="/admin/player-registrations"
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <span>Open Verification Queue</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <>
          {/* Mobile Compact Rows (< md) */}
          <div className="md:hidden divide-y divide-slate-100">
            {entries.map((row) => {
              const statusMeta = getStatusMeta(row.approvalStatus);
              const location = [row.city, row.state].filter(Boolean).join(', ') || 'Location —';
              const sportsLabel = row.sports.length > 0 ? row.sports.join(', ') : 'No sport listed';

              return (
                <div key={row.id} className="p-4 space-y-3 hover:bg-slate-50 transition-colors">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <TeamAvatar
                        name={row.fullName}
                        logoUrl={resolveApiMediaUrl(row.profilePhotoUrl)}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {row.fullName}
                        </p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums truncate">
                          {row.uniquePlayerId || 'Pending ID'}
                          {row.lastUpdatedFieldsCount > 0 && (
                            <span className="text-amber-700 font-semibold">
                              {' '}
                              · Updated ({row.lastUpdatedFieldsCount})
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 ${statusMeta.textClass}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
                      <span>{statusMeta.label}</span>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <span className="truncate">
                      {sportsLabel} · {location}
                    </span>
                    <span className="font-mono tabular-nums text-slate-400 shrink-0">
                      {formatSubmittedDate(row.submittedAt)}
                    </span>
                  </div>

                  <Link
                    to={`/admin/player-registrations/${row.id}`}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Inspect &amp; Verify</span>
                  </Link>
                </div>
              );
            })}
          </div>

          {/* Desktop SaaS Summary Table (>= md) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-left text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-2.5 px-5 font-semibold">Player</th>
                  <th className="py-2.5 px-4 font-semibold">Sport &amp; City</th>
                  <th className="py-2.5 px-4 font-semibold">Status</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Submitted</th>
                  <th className="py-2.5 px-5 font-semibold text-right">Verify</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((row) => {
                  const statusMeta = getStatusMeta(row.approvalStatus);
                  const location = [row.city, row.state].filter(Boolean).join(', ') || '—';
                  const sportsLabel = row.sports.length > 0 ? row.sports.join(', ') : '—';

                  return (
                    <tr key={row.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-5">
                        <div className="flex items-center gap-3 min-w-0">
                          <TeamAvatar
                            name={row.fullName}
                            logoUrl={resolveApiMediaUrl(row.profilePhotoUrl)}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">{row.fullName}</p>
                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 font-mono tabular-nums">
                              <span
                                className={
                                  row.uniquePlayerId ? 'text-emerald-700 font-semibold' : ''
                                }
                              >
                                {row.uniquePlayerId || 'Pending ID'}
                              </span>
                              {row.lastUpdatedFieldsCount > 0 && (
                                <>
                                  <span aria-hidden="true" className="text-slate-300">
                                    ·
                                  </span>
                                  <span className="text-amber-700 font-semibold">
                                    {row.lastUpdatedFieldsCount} field edit
                                    {row.lastUpdatedFieldsCount === 1 ? '' : 's'}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-xs text-slate-600 max-w-[260px]">
                        <p className="font-medium text-slate-800 truncate">{sportsLabel}</p>
                        <p className="text-slate-500 truncate mt-0.5">{location}</p>
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${statusMeta.textClass}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
                          <span>{statusMeta.label}</span>
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
                        {formatSubmittedDate(row.submittedAt)}
                      </td>

                      <td className="py-3 px-5 text-right">
                        <Link
                          to={`/admin/player-registrations/${row.id}`}
                          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect</span>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
