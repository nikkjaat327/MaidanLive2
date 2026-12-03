import { useCallback, useEffect, useState } from 'react';
import { Search, ShieldCheck } from 'lucide-react';
import { VerificationAuditLogEntry } from '../../types/index.ts';
import { academyService } from '../../services/academies/academyService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { TableSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';

export function AdminVerificationAuditLogsPage() {
  const [entityType, setEntityType] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [logs, setLogs] = useState<VerificationAuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Verification &amp; Restricted Access Audit Logs
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Immutable log of all player verifications, achievement proofs, academy approvals, and restricted Aadhaar/ID document views.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 bg-white border border-slate-200 rounded-xl p-1">
          {[
            { id: 'ALL', label: 'All Events' },
            { id: 'PLAYER_PROFILE', label: 'Players' },
            { id: 'PLAYER_ACHIEVEMENT', label: 'Achievements' },
            { id: 'ACADEMY', label: 'Academies' },
            { id: 'RESTRICTED_DOC', label: 'Restricted Docs' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setEntityType(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                entityType === tab.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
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
            className="min-h-[40px] pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg w-72"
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
          description="Verification decisions and restricted document accesses will appear here automatically."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-left uppercase text-slate-500">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Entity</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Transition</th>
                  <th className="py-3 px-4">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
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
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate">
                      {log.remarks || '—'}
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
