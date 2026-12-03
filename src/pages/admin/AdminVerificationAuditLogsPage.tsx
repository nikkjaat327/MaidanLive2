import { useCallback, useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Search, ShieldCheck } from 'lucide-react';
import { FieldChangeDiff, VerificationAuditLogEntry } from '../../types/index.ts';
import { academyService } from '../../services/academies/academyService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { TableSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { UpdatedFieldsDiffPanel } from '../../components/common/UpdatedFieldsDiffPanel.tsx';

export function AdminVerificationAuditLogsPage() {
  const [entityType, setEntityType] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [logs, setLogs] = useState<VerificationAuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedLogIds, setExpandedLogIds] = useState<Record<string, boolean>>({});

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await academyService.adminListVerificationAuditLogs({
        entityType,
        ...(search.trim() ? { search: search.trim() } : {}),
        limit: 150,
      });
      setLogs(list);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load verification audit logs.'));
    } finally {
      setLoading(false);
    }
  }, [entityType, search]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const toggleExpand = (id: string) => {
    setExpandedLogIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Verification &amp; Update Audit Logs
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Immutable log of all player, tournament organiser, academy, and team updates, approvals, and restricted ID document views.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 bg-white border border-slate-200 rounded-xl p-1.5">
          {[
            { id: 'ALL', label: 'All Events' },
            { id: 'PLAYER_PROFILE', label: 'Players' },
            { id: 'PLAYER_ACHIEVEMENT', label: 'Achievements' },
            { id: 'ACADEMY', label: 'Academies' },
            { id: 'TOURNAMENT_ORGANISER', label: 'Tournament Organisers' },
            { id: 'TEAM', label: 'Teams' },
            { id: 'RESTRICTED_DOC', label: 'Restricted Docs' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={entityType === tab.id}
              onClick={() => setEntityType(tab.id)}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                entityType === tab.id ? 'bg-[#EA580C] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by actor, action, or remarks..."
            className="min-h-[44px] pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg w-full lg:w-72"
          />
        </div>
      </div>

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />

      {loading ? (
        <TableSkeleton rows={8} />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="w-6 h-6" />}
          title="No audit events found"
          description="Verification decisions, entity updates, and restricted document accesses will appear here automatically."
        />
      ) : (
        <div className="space-y-4">
          {/* Mobile-First Cards (< md) */}
          <div className="space-y-3 md:hidden">
            {logs.map((log) => {
              const changedFields = Array.isArray((log.metadata as any)?.changedFields)
                ? ((log.metadata as any).changedFields as FieldChangeDiff[])
                : [];
              const isExpanded = Boolean(expandedLogIds[log.id]);
              return (
                <div key={`m-${log.id}`} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-[11px] font-bold">
                      {log.entityType}
                    </span>
                    <span className="text-[11px] text-slate-500 tabular-nums">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <div className="font-bold text-sm text-slate-900">{log.action}</div>
                  <div className="text-xs text-slate-600">
                    By <strong className="text-slate-800">{log.actorName}</strong> ({log.actorRole})
                  </div>
                  {(log.previousStatus || log.newStatus) && (
                    <div className="text-xs font-mono text-slate-600">
                      {log.previousStatus || '—'} → {log.newStatus || '—'}
                    </div>
                  )}
                  {log.remarks && <div className="text-xs text-slate-700">{log.remarks}</div>}
                  {changedFields.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <button
                        type="button"
                        onClick={() => toggleExpand(log.id)}
                        className="w-full min-h-[44px] inline-flex items-center justify-between px-3 py-2 rounded-xl bg-sky-50 border border-sky-200 text-xs font-bold text-sky-900"
                      >
                        <span>{changedFields.length} Updated Field{changedFields.length === 1 ? '' : 's'}</span>
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                      {isExpanded && (
                        <UpdatedFieldsDiffPanel
                          diffs={changedFields}
                          title="Changed Fields Recorded"
                          accent="sky"
                        />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop Table (>= md) */}
          <div className="hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-left uppercase text-slate-500">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Entity</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Transition</th>
                  <th className="py-3 px-4">Updated Fields / Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => {
                  const changedFields = Array.isArray((log.metadata as any)?.changedFields)
                    ? ((log.metadata as any).changedFields as FieldChangeDiff[])
                    : [];
                  const isExpanded = Boolean(expandedLogIds[log.id]);
                  return (
                    <>
                      <tr key={log.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 text-slate-500 whitespace-nowrap tabular-nums">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-semibold">
                            {log.entityType}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900">{log.action}</td>
                        <td className="py-3 px-4">
                          <span className="font-semibold text-slate-800">{log.actorName}</span>{' '}
                          <span className="text-slate-400">({log.actorRole})</span>
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-600">
                          {log.previousStatus || '—'} → {log.newStatus || '—'}
                        </td>
                        <td className="py-3 px-4 text-slate-600 max-w-md space-y-1.5">
                          {log.remarks && <div className="break-words">{log.remarks}</div>}
                          {changedFields.length > 0 ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {changedFields.slice(0, 3).map((cf, idx) => (
                                <span
                                  key={`${cf.field}-${idx}`}
                                  className="px-1.5 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-900 text-[10px] font-semibold"
                                >
                                  {cf.label}
                                </span>
                              ))}
                              {changedFields.length > 3 && (
                                <span className="text-[10px] text-slate-500 font-semibold">
                                  +{changedFields.length - 3} more
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => toggleExpand(log.id)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold"
                              >
                                <span>{isExpanded ? 'Hide Diffs' : 'View Diffs'}</span>
                                {isExpanded ? (
                                  <ChevronUp className="w-3 h-3" />
                                ) : (
                                  <ChevronDown className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          ) : (
                            !log.remarks && '—'
                          )}
                        </td>
                      </tr>
                      {isExpanded && changedFields.length > 0 && (
                        <tr key={`${log.id}-diffs`} className="bg-slate-50/70">
                          <td colSpan={6} className="p-4">
                            <UpdatedFieldsDiffPanel
                              diffs={changedFields}
                              title={`Field Changes — ${log.action}`}
                              accent="sky"
                            />
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
              </tbody>
            </table>
          </div>
          </div>
        </div>
      )}
    </div>
  );
}
