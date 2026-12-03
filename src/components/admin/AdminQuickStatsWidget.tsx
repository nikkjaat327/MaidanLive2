import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ClipboardCheck, Users } from 'lucide-react';
import type { AdminQuickStatsSummary } from '../../utils/adminQuickStats.ts';

interface AdminQuickStatsWidgetProps {
  quickStats?: AdminQuickStatsSummary | null;
  loading?: boolean;
  fallbackTeamsCount?: number;
  fallbackTournamentsCount?: number;
}

type TournamentQuickFilter = 'ALL' | 'PENDING' | 'OPEN';

function formatTournamentStatusLabel(status: string): string {
  switch (String(status || '').toUpperCase()) {
    case 'ONGOING':
      return 'Ongoing';
    case 'UPCOMING':
      return 'Upcoming';
    case 'COMPLETED':
      return 'Completed';
    default:
      return status || 'Active';
  }
}

export function AdminQuickStatsWidget({
  quickStats,
  loading = false,
  fallbackTeamsCount = 0,
  fallbackTournamentsCount = 0,
}: AdminQuickStatsWidgetProps) {
  const [filter, setFilter] = useState<TournamentQuickFilter>('ALL');

  const activeRegs = quickStats?.activeTournamentRegistrationsCount ?? 0;
  const pendingRegs = quickStats?.pendingRegistrationsCount ?? 0;
  const approvedRegs = quickStats?.approvedRegistrationsCount ?? 0;
  const openTournaments = quickStats?.openRegistrationTournamentsCount ?? 0;
  const activeTournaments =
    quickStats?.activeTournamentsCount ?? fallbackTournamentsCount;

  const participatingTeams = quickStats?.totalParticipatingTeams ?? 0;
  const activeParticipatingTeams = quickStats?.activeParticipatingTeamsCount ?? 0;
  const clubTeamsCount = quickStats?.totalRegisteredTeams ?? fallbackTeamsCount;

  const rows = quickStats?.activeTournamentSummaries ?? [];

  const filteredRows = useMemo(() => {
    if (filter === 'PENDING') {
      return rows.filter((r) => r.pendingCount > 0);
    }
    if (filter === 'OPEN') {
      return rows.filter((r) => r.registrationOpen);
    }
    return rows;
  }, [rows, filter]);

  return (
    <section
      aria-label="Quick Stats"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      {/* Header */}
      <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-base font-bold text-slate-900">
            Quick Stats
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Active tournament registrations and participating teams across live events.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            to="/admin/registrations"
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <ClipboardCheck className="w-3.5 h-3.5 text-[#EA580C]" />
            <span>Registration Queue</span>
          </Link>
          <Link
            to="/admin/teams"
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <Users className="w-3.5 h-3.5 text-slate-600" />
            <span>View Teams</span>
          </Link>
        </div>
      </div>

      {/* Primary Metrics Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200 border-t border-slate-200">
        <div className="p-5 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
            <span>Active Tournament Registrations</span>
            <span className="font-mono tabular-nums text-slate-400">
              {loading ? '—' : `${activeTournaments} active tournament${activeTournaments === 1 ? '' : 's'}`}
            </span>
          </div>
          {loading ? (
            <div className="h-8 w-24 bg-slate-100 rounded animate-pulse" />
          ) : (
            <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-slate-900">
              {activeRegs}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 font-mono tabular-nums">
            <span className={pendingRegs > 0 ? 'font-semibold text-amber-700' : ''}>
              Pending Review: {loading ? '—' : pendingRegs}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="text-emerald-700">
              Approved: {loading ? '—' : approvedRegs}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>Open Reg: {loading ? '—' : openTournaments}</span>
          </div>
        </div>

        <div className="p-5 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
            <span>Total Participating Teams</span>
            <span className="font-mono tabular-nums text-slate-400">
              {loading ? '—' : `${clubTeamsCount} total club team${clubTeamsCount === 1 ? '' : 's'}`}
            </span>
          </div>
          {loading ? (
            <div className="h-8 w-24 bg-slate-100 rounded animate-pulse" />
          ) : (
            <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#EA580C]">
              {participatingTeams}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 font-mono tabular-nums">
            <span>
              In Active Tournaments: {loading ? '—' : activeParticipatingTeams}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>All Club Rosters: {loading ? '—' : clubTeamsCount}</span>
          </div>
        </div>
      </div>

      {/* Active Tournaments Breakdown */}
      <div className="border-t border-slate-200">
        <div className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 border-b border-slate-200">
          <span className="text-xs font-semibold text-slate-700">
            Active Tournaments Breakdown
          </span>

          {rows.length > 0 && (
            <div
              role="tablist"
              aria-label="Filter active tournaments"
              className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-lg"
            >
              {(
                [
                  { id: 'ALL', label: 'All Active' },
                  { id: 'PENDING', label: 'Pending Review' },
                  { id: 'OPEN', label: 'Reg Open' },
                ] as const
              ).map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(tab.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {loading ? (
          <div className="p-4 space-y-2 animate-pulse">
            <div className="h-10 bg-slate-100 rounded-lg" />
            <div className="h-10 bg-slate-100 rounded-lg" />
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="px-5 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
            <span>
              {rows.length === 0
                ? 'No active tournaments found yet. Launch a tournament to start collecting team registrations.'
                : 'No active tournaments match the selected filter.'}
            </span>
            {rows.length === 0 && (
              <Link
                to="/admin/tournaments"
                className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <span>Open Tournaments</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredRows.map((row) => (
              <Link
                key={row.id}
                to={`/admin/registrations?tournamentId=${row.id}`}
                className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {row.name}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                    <span>{row.sportType}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatTournamentStatusLabel(row.status)}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {row.registrationOpen ? 'Registration Open' : 'Registration Closed'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums shrink-0">
                  <span className="text-slate-700">
                    Regs: <strong className="text-slate-900">{row.totalRegistrations}</strong>
                  </span>
                  <span
                    className={
                      row.pendingCount > 0 ? 'text-amber-700 font-semibold' : 'text-slate-500'
                    }
                  >
                    Pending: {row.pendingCount}
                  </span>
                  <span className="text-slate-700">
                    Teams: <strong className="text-[#EA580C]">{row.participatingTeamsCount}</strong>
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-slate-400" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
