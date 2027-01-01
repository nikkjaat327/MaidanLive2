import { useCallback, useEffect, useState } from 'react';
import { Award, Calendar, CheckCircle2, ClipboardList, Plus, Users } from 'lucide-react';
import {
  academyGrowthService,
  type AcademyReportCardItem,
  type AcademyTrialSlotItem,
} from '../../services/academies/academyGrowthService.ts';

interface AcademyGrowthPanelProps {
  academyId: string;
  isAuthenticated: boolean;
  defaultSport?: string;
}

export function AcademyGrowthPanel({
  academyId,
  isAuthenticated,
  defaultSport = 'Cricket',
}: AcademyGrowthPanelProps) {
  const [tab, setTab] = useState<'trials' | 'reports'>('trials');
  const [slots, setSlots] = useState<AcademyTrialSlotItem[]>([]);
  const [reports, setReports] = useState<AcademyReportCardItem[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busySlotId, setBusySlotId] = useState('');

  // Create slot form
  const [showSlotForm, setShowSlotForm] = useState(false);
  const [sport, setSport] = useState(defaultSport);
  const [batchLabel, setBatchLabel] = useState('Open Trial');
  const [slotDate, setSlotDate] = useState('');
  const [timeWindow, setTimeWindow] = useState('6:30 AM – 8:00 AM');
  const [maxSeats, setMaxSeats] = useState('12');
  const [feeAmount, setFeeAmount] = useState('0');
  const [creatingSlot, setCreatingSlot] = useState(false);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 3000);
  };

  const loadSlots = useCallback(async () => {
    if (!academyId) return;
    setLoading(true);
    setError('');
    try {
      const res = await academyGrowthService.getTrialSlots(academyId);
      setSlots(res.slots || []);
      setCanManage(Boolean(res.canManage));
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not load trial slots.');
    } finally {
      setLoading(false);
    }
  }, [academyId]);

  const loadReports = useCallback(async () => {
    if (!academyId || !isAuthenticated) return;
    try {
      const res = await academyGrowthService.getReportCards(academyId);
      setReports(res.reportCards || []);
      if (res.canManage) setCanManage(true);
    } catch {
      // ignore if user has no access yet
    }
  }, [academyId, isAuthenticated]);

  useEffect(() => {
    void loadSlots();
  }, [loadSlots]);

  useEffect(() => {
    if (tab === 'reports' && isAuthenticated) {
      void loadReports();
    }
  }, [tab, isAuthenticated, loadReports]);

  async function handleBookToggle(slot: AcademyTrialSlotItem) {
    if (!isAuthenticated) {
      setError('Please sign in first to book a trial slot.');
      return;
    }
    setBusySlotId(slot.id);
    setError('');
    try {
      const updated = slot.isBookedByMe
        ? await academyGrowthService.cancelTrialBooking(academyId, slot.id)
        : await academyGrowthService.bookTrialSlot(academyId, slot.id);
      setSlots((prev) => prev.map((s) => (s.id === slot.id ? updated : s)));
      flash(slot.isBookedByMe ? 'Trial booking cancelled.' : 'Trial seat confirmed!');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not update booking.');
    } finally {
      setBusySlotId('');
    }
  }

  async function handleCreateSlot(e: React.FormEvent) {
    e.preventDefault();
    if (!slotDate || !sport.trim() || !timeWindow.trim()) {
      setError('Sport, date, and time window are required.');
      return;
    }
    setCreatingSlot(true);
    setError('');
    try {
      const created = await academyGrowthService.createTrialSlot(academyId, {
        sport: sport.trim(),
        batchLabel: batchLabel.trim() || 'Open Trial',
        slotDate,
        timeWindow: timeWindow.trim(),
        maxSeats: Number(maxSeats) || 12,
        feeAmount: Math.max(0, Number(feeAmount) || 0),
      });
      setSlots((prev) => [created, ...prev]);
      setShowSlotForm(false);
      setSlotDate('');
      flash('Trial slot published.');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not create trial slot.');
    } finally {
      setCreatingSlot(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900">Trials &amp; Player Growth</h3>
          <p className="text-xs text-slate-500">Live seat counts · Coach evaluations</p>
        </div>
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            onClick={() => setTab('trials')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              tab === 'trials' ? 'bg-[#FF6B00] text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Trial Slots</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('reports')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              tab === 'reports' ? 'bg-[#FF6B00] text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Report Cards</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {tab === 'trials' ? (
        <div className="space-y-3">
          {canManage && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowSlotForm((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showSlotForm ? 'Cancel' : 'Publish Trial Slot'}</span>
              </button>
            </div>
          )}

          {showSlotForm && canManage && (
            <form onSubmit={handleCreateSlot} className="rounded-xl border border-slate-200 bg-slate-50 p-3 grid sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={sport}
                onChange={(e) => setSport(e.target.value)}
                placeholder="Sport (e.g. Cricket)"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={batchLabel}
                onChange={(e) => setBatchLabel(e.target.value)}
                placeholder="Batch label (e.g. U-19 Trials)"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              />
              <input
                type="date"
                value={slotDate}
                onChange={(e) => setSlotDate(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={timeWindow}
                onChange={(e) => setTimeWindow(e.target.value)}
                placeholder="Time window"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              />
              <input
                type="number"
                min={1}
                max={200}
                value={maxSeats}
                onChange={(e) => setMaxSeats(e.target.value)}
                placeholder="Max seats"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-mono tabular-nums"
              />
              <input
                type="number"
                min={0}
                max={100000}
                value={feeAmount}
                onChange={(e) => setFeeAmount(e.target.value)}
                placeholder="Trial fee (₹, 0 = free)"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-mono tabular-nums"
              />
              <button
                type="submit"
                disabled={creatingSlot}
                className="sm:col-span-2 min-h-[38px] rounded-lg bg-[#FF6B00] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#EA580C] disabled:opacity-50 cursor-pointer"
              >
                {creatingSlot ? 'Publishing...' : 'Publish Slot'}
              </button>
            </form>
          )}

          {loading ? (
            <p className="text-xs text-slate-500 py-3">Loading available slots...</p>
          ) : slots.length === 0 ? (
            <p className="text-xs text-slate-500">
              No upcoming trial slots listed yet. Check back soon or send an enquiry above.
            </p>
          ) : (
            <div className="space-y-2.5">
              {slots.map((slot) => {
                const isFull = slot.seatsLeft === 0 && !slot.isBookedByMe;
                const d = new Date(slot.slotDate);
                const dateLabel = Number.isNaN(d.getTime())
                  ? ''
                  : d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
                return (
                  <div
                    key={slot.id}
                    className="rounded-xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900">
                        {slot.sport} · {slot.batchLabel}
                      </p>
                      <p className="text-xs text-slate-600 font-mono tabular-nums">
                        {dateLabel} · {slot.timeWindow}
                      </p>
                      <p className="text-[11px] text-slate-500 inline-flex items-center gap-1.5 font-mono tabular-nums">
                        <Users className="w-3 h-3" />
                        <span>
                          {slot.seatsLeft} / {slot.maxSeats} seats left ·{' '}
                          {slot.feeAmount > 0 ? `₹${slot.feeAmount}` : 'Free Trial'}
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={busySlotId === slot.id || isFull || slot.status === 'CLOSED'}
                      onClick={() => void handleBookToggle(slot)}
                      className={`min-h-[40px] rounded-xl px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                        slot.isBookedByMe
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                          : isFull || slot.status === 'CLOSED'
                            ? 'bg-slate-100 text-slate-500'
                            : 'bg-[#FF6B00] text-white hover:bg-[#EA580C]'
                      }`}
                    >
                      {slot.isBookedByMe ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Booked · Cancel</span>
                        </>
                      ) : isFull ? (
                        <span>Full</span>
                      ) : slot.status === 'CLOSED' ? (
                        <span>Closed</span>
                      ) : (
                        <span>Book Seat</span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : !isAuthenticated ? (
        <p className="text-xs text-slate-500 py-3">Sign in to view your academy coach report cards.</p>
      ) : reports.length === 0 ? (
        <p className="text-xs text-slate-500 py-3">
          No coach report cards published yet. Evaluations from your coaches will appear here.
        </p>
      ) : (
        <div className="space-y-3">
          {reports.map((rc) => (
            <div key={rc.id} className="rounded-xl border border-slate-200 p-3.5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {rc.studentName} · {rc.termLabel}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {rc.sport} · Coach {rc.coachName}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#FF6B00]/10 px-2.5 py-1 text-xs font-extrabold font-mono tabular-nums text-[#EA580C]">
                  <Award className="w-3.5 h-3.5" />
                  {rc.scores.overall}/10
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center">
                {[
                  { label: 'Fitness', val: rc.scores.fitness },
                  { label: 'Technique', val: rc.scores.technique },
                  { label: 'Discipline', val: rc.scores.discipline },
                  { label: 'Game IQ', val: rc.scores.matchSense },
                ].map((m) => (
                  <div key={m.label} className="rounded-lg bg-slate-50 py-1.5 px-1">
                    <p className="text-[10px] font-semibold text-slate-500">{m.label}</p>
                    <p className="text-xs font-extrabold font-mono tabular-nums text-slate-900">{m.val}</p>
                  </div>
                ))}
              </div>
              {rc.coachNote && (
                <p className="text-xs text-slate-600 leading-relaxed">{rc.coachNote}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
