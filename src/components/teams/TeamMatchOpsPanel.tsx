import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCircle2, Clock, Plus, Users, Wallet } from 'lucide-react';
import {
  teamOpsService,
  type TeamFeeCycle,
  type TeamRsvpStatus,
  type TeamRsvpSummary,
} from '../../services/teamOps/teamOpsService.ts';

interface TeamMatchOpsPanelProps {
  teamId: string;
  isMember: boolean;
  isLeader: boolean;
}

export function TeamMatchOpsPanel({ teamId, isMember, isLeader }: TeamMatchOpsPanelProps) {
  const [tab, setTab] = useState<'rsvp' | 'fees'>('rsvp');
  const [rsvp, setRsvp] = useState<TeamRsvpSummary | null>(null);
  const [fees, setFees] = useState<TeamFeeCycle[]>([]);
  const [canManageFees, setCanManageFees] = useState(isLeader);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [savingRsvp, setSavingRsvp] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [toast, setToast] = useState('');

  // Create fee form state
  const [showNewFee, setShowNewFee] = useState(false);
  const [feeTitle, setFeeTitle] = useState('');
  const [feeAmount, setFeeAmount] = useState('');
  const [creatingFee, setCreatingFee] = useState(false);

  const showNotice = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2800);
  };

  const loadData = useCallback(async () => {
    if (!teamId || !isMember) return;
    setLoading(true);
    setError('');
    try {
      const [rsvpRes, feeRes] = await Promise.all([
        teamOpsService.getRsvp(teamId, 'next-match'),
        teamOpsService.getFees(teamId),
      ]);
      setRsvp(rsvpRes);
      setFees(feeRes.cycles || []);
      setCanManageFees(Boolean(feeRes.canManage || isLeader));
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not load team match operations.');
    } finally {
      setLoading(false);
    }
  }, [teamId, isMember, isLeader]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (!isMember) return null;

  async function handleRsvp(status: TeamRsvpStatus) {
    setSavingRsvp(true);
    setError('');
    try {
      const res = await teamOpsService.saveRsvp(teamId, {
        fixtureKey: 'next-match',
        fixtureTitle: 'Next Match',
        status,
      });
      setRsvp((prev) =>
        prev
          ? { ...prev, myStatus: status, counts: res.counts, responses: res.responses }
          : {
              fixtureKey: 'next-match',
              counts: res.counts,
              myStatus: status,
              myNote: '',
              responses: res.responses,
              canManage: isLeader,
            }
      );
      showNotice(`Availability updated: ${status === 'IN' ? "I'm In" : status === 'OUT' ? 'Out' : 'Maybe'}`);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not save RSVP.');
    } finally {
      setSavingRsvp(false);
    }
  }

  async function handleCreateFee(e: React.FormEvent) {
    e.preventDefault();
    const amt = Number(feeAmount);
    if (!feeTitle.trim() || !Number.isFinite(amt) || amt < 1) {
      setError('Enter a fee title and valid amount per player.');
      return;
    }
    setCreatingFee(true);
    setError('');
    try {
      const cycle = await teamOpsService.createFeeCycle(teamId, {
        title: feeTitle.trim(),
        amountPerPlayer: Math.round(amt),
      });
      setFees((prev) => [cycle, ...prev]);
      setFeeTitle('');
      setFeeAmount('');
      setShowNewFee(false);
      showNotice('Fee tracker created for active squad.');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not create fee cycle.');
    } finally {
      setCreatingFee(false);
    }
  }

  async function handleTogglePaid(cycleId: string, memberUserId: string, current: 'PAID' | 'PENDING') {
    const key = `${cycleId}:${memberUserId}`;
    setBusyId(key);
    try {
      const updated = await teamOpsService.updateFeeEntry(
        teamId,
        cycleId,
        memberUserId,
        current === 'PAID' ? 'PENDING' : 'PAID'
      );
      setFees((prev) => prev.map((c) => (c.id === cycleId ? updated : c)));
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not update payment status.');
    } finally {
      setBusyId('');
    }
  }

  async function handleRemind(cycleId: string, memberUserId: string) {
    const key = `rem:${cycleId}:${memberUserId}`;
    setBusyId(key);
    try {
      await teamOpsService.sendFeeReminder(teamId, cycleId, memberUserId);
      showNotice('Reminder sent to player.');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not send reminder.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900">Match Day Ops</h3>
          <p className="text-xs text-slate-500">Availability check-ins · Turf &amp; kit fee tracker</p>
        </div>
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            onClick={() => setTab('rsvp')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              tab === 'rsvp' ? 'bg-[#FF6B00] text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>RSVP</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('fees')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              tab === 'fees' ? 'bg-[#FF6B00] text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>Fees</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
          {toast}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-xs text-slate-500 py-4">Loading match operations...</p>
      ) : tab === 'rsvp' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {([
              { key: 'IN' as const, label: "I'm In", count: rsvp?.counts.IN ?? 0, activeClass: 'bg-emerald-600 border-emerald-600 text-white' },
              { key: 'MAYBE' as const, label: 'Maybe', count: rsvp?.counts.MAYBE ?? 0, activeClass: 'bg-amber-500 border-amber-500 text-white' },
              { key: 'OUT' as const, label: 'Out', count: rsvp?.counts.OUT ?? 0, activeClass: 'bg-rose-600 border-rose-600 text-white' },
            ]).map((opt) => {
              const active = rsvp?.myStatus === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  disabled={savingRsvp}
                  onClick={() => void handleRsvp(opt.key)}
                  className={`min-h-[46px] rounded-xl border px-3 py-2 flex flex-col items-center justify-center transition cursor-pointer ${
                    active
                      ? opt.activeClass
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-xs font-bold">{opt.label}</span>
                  <span className="text-[11px] font-mono tabular-nums opacity-85">{opt.count}</span>
                </button>
              );
            })}
          </div>

          {rsvp && rsvp.responses.length > 0 ? (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">
              {rsvp.responses.slice(0, 12).map((row) => (
                <div key={row.id} className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs">
                  <span className="font-semibold text-slate-800 truncate">{row.userName}</span>
                  <span
                    className={`font-bold ${
                      row.status === 'IN'
                        ? 'text-emerald-700'
                        : row.status === 'OUT'
                          ? 'text-rose-600'
                          : 'text-amber-600'
                    }`}
                  >
                    {row.status === 'IN' ? 'Confirmed' : row.status === 'OUT' ? 'Unavailable' : 'Maybe'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">No responses yet. Tap above to mark your availability for the next match.</p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {canManageFees && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowNewFee((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showNewFee ? 'Cancel' : 'New Fee Cycle'}</span>
              </button>
            </div>
          )}

          {showNewFee && canManageFees && (
            <form onSubmit={handleCreateFee} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2.5">
              <div className="grid sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={feeTitle}
                  onChange={(e) => setFeeTitle(e.target.value)}
                  placeholder="e.g. Sunday Turf Slot"
                  maxLength={120}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
                />
                <input
                  type="number"
                  min={1}
                  max={1000000}
                  value={feeAmount}
                  onChange={(e) => setFeeAmount(e.target.value)}
                  placeholder="Amount per player (₹)"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 font-mono tabular-nums"
                />
              </div>
              <button
                type="submit"
                disabled={creatingFee}
                className="min-h-[38px] rounded-lg bg-[#FF6B00] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#EA580C] disabled:opacity-50 cursor-pointer"
              >
                {creatingFee ? 'Creating...' : 'Create for Active Squad'}
              </button>
            </form>
          )}

          {fees.length === 0 ? (
            <p className="text-xs text-slate-500">
              {canManageFees
                ? 'No fee cycles yet. Create one to split turf, entry, or jersey costs across your squad.'
                : 'No active team fee trackers right now.'}
            </p>
          ) : (
            fees.map((cycle) => {
              const pct = cycle.totalExpected > 0 ? Math.round((cycle.totalCollected / cycle.totalExpected) * 100) : 0;
              return (
                <div key={cycle.id} className="rounded-xl border border-slate-200 p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900">{cycle.title}</p>
                      <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                        ₹{cycle.amountPerPlayer}/player · {cycle.paidCount}/{cycle.totalCount} paid · ₹{cycle.totalCollected}/₹{cycle.totalExpected}
                      </p>
                    </div>
                    <span className="text-xs font-extrabold font-mono tabular-nums text-[#EA580C]">
                      {pct}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-[#FF6B00] transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="divide-y divide-slate-100">
                    {cycle.entries.map((entry) => {
                      const isPaid = entry.status === 'PAID';
                      const key = `${cycle.id}:${entry.userId}`;
                      return (
                        <div key={entry.userId} className="flex items-center justify-between gap-2 py-2 text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            {isPaid ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            ) : (
                              <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            )}
                            <span className="font-medium text-slate-800 truncate">{entry.userName}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono tabular-nums text-slate-600">₹{entry.amount}</span>
                            {canManageFees ? (
                              <>
                                {!isPaid && (
                                  <button
                                    type="button"
                                    disabled={busyId === `rem:${key}`}
                                    onClick={() => void handleRemind(cycle.id, entry.userId)}
                                    title="Send fee reminder"
                                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
                                  >
                                    <Bell className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={busyId === key}
                                  onClick={() => void handleTogglePaid(cycle.id, entry.userId, entry.status)}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                                    isPaid
                                      ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                      : 'bg-slate-900 text-white hover:bg-slate-800'
                                  }`}
                                >
                                  {isPaid ? 'Paid' : 'Mark Paid'}
                                </button>
                              </>
                            ) : (
                              <span className={`font-bold text-[11px] ${isPaid ? 'text-emerald-700' : 'text-amber-600'}`}>
                                {isPaid ? 'Paid' : 'Pending'}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </section>
  );
}
