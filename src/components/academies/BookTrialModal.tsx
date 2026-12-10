import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, Clock, Loader2, Sparkles } from 'lucide-react';
import { Modal } from '../common/Modal.tsx';
import { FeedbackBanner } from '../common/FeedbackBanner.tsx';
import { useAuth } from '../../hooks/useAuth.ts';
import { academyService } from '../../services/academies/academyService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import type { AcademyData, AcademyEnquiryThread } from '../../types/index.ts';

interface BookTrialModalProps {
  open: boolean;
  academy: Pick<AcademyData, 'id' | 'name' | 'city' | 'state' | 'sports' | 'feeDetails'> | null;
  defaultSportName?: string;
  onClose: () => void;
  onBooked?: (thread: AcademyEnquiryThread) => void;
}

const TIME_SLOTS = [
  'Morning Session (6:00 – 9:00 AM)',
  'Afternoon Batch (3:00 – 5:00 PM)',
  'Evening Lights (5:30 – 8:00 PM)',
  'Weekend Trial Batch',
];

const EXPERIENCE_LEVELS = ['Beginner', 'Intermediate / Club', 'District / State Level'];

function getDefaultTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export function BookTrialModal({
  open,
  academy,
  defaultSportName,
  onClose,
  onBooked,
}: BookTrialModalProps) {
  const { customerUser } = useAuth();
  const sports = academy?.sports || [];

  const [selectedSport, setSelectedSport] = useState('');
  const [preferredDate, setPreferredDate] = useState(getDefaultTomorrowIso);
  const [preferredSlot, setPreferredSlot] = useState(TIME_SLOTS[0]);
  const [experienceLevel, setExperienceLevel] = useState(EXPERIENCE_LEVELS[0]);
  const [ageGroup, setAgeGroup] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bookedThread, setBookedThread] = useState<AcademyEnquiryThread | null>(null);

  useEffect(() => {
    if (!open) {
      setError(null);
      setBookedThread(null);
      setSubmitting(false);
      return;
    }
    setBookedThread(null);
    setError(null);
    setPreferredDate(getDefaultTomorrowIso());
    setSelectedSport(defaultSportName || sports[0]?.sportName || 'General Training');
  }, [open, defaultSportName, academy?.id]);

  const activeProgram = useMemo(
    () => sports.find((s) => s.sportName === selectedSport) || null,
    [sports, selectedSport]
  );

  if (!academy) return null;

  const isFreeTrial = Boolean(academy.feeDetails?.freeTrialAvailable);
  const trialFeeLabel = isFreeTrial
    ? 'Free Demo Trial'
    : academy.feeDetails?.trialFee
      ? `Trial Fee ₹${academy.feeDetails.trialFee}`
      : 'Trial / Assessment Session';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!academy) return;
    try {
      setSubmitting(true);
      setError(null);
      const summaryLines = [
        `Trial Session Request — ${selectedSport}`,
        `Date: ${preferredDate || 'Flexible'} · ${preferredSlot}`,
        `Level: ${experienceLevel}${ageGroup.trim() ? ` · Age Group: ${ageGroup.trim()}` : ''}`,
      ];
      if (notes.trim()) summaryLines.push(`Note: ${notes.trim()}`);

      const res = await academyService.startEnquiry(academy.id, {
        enquiryKind: 'TRIAL_BOOKING',
        sportInterest: selectedSport,
        ageGroup: ageGroup.trim() || undefined,
        message: summaryLines.join('\n'),
        trialBooking: {
          sportProgramId: activeProgram?.id || '',
          sportName: selectedSport,
          preferredDate,
          preferredSlot,
          experienceLevel,
        },
      });
      setBookedThread(res.thread);
      onBooked?.(res.thread);
    } catch (err) {
      setError(extractApiError(err, 'Unable to submit trial request right now.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Book a Trial Session"
      subtitle={`${academy.name} · ${[academy.city, academy.state].filter(Boolean).join(', ')}`}
      maxWidthClass="max-w-lg"
    >
      {!customerUser ? (
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-3">
          <p className="text-sm text-slate-700 font-medium">
            Sign in to book your trial slot and receive instant confirmation from {academy.name}.
          </p>
          <Link
            to="/login"
            onClick={onClose}
            className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-sm font-bold"
          >
            Sign In to Book Trial
          </Link>
        </div>
      ) : bookedThread ? (
        <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-4">
          <CheckCircle2 className="w-9 h-9 text-emerald-600 mx-auto" />
          <div className="space-y-1">
            <h4 className="text-base font-bold text-slate-900">Trial Request Sent</h4>
            <p className="text-xs text-slate-600">
              {academy.name} received your {selectedSport} trial request for{' '}
              <span className="font-semibold tabular-nums">{preferredDate}</span> ({preferredSlot}).
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />

          <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
              <Sparkles className="w-3.5 h-3.5 text-[#EA580C]" />
              {trialFeeLabel}
            </span>
            {activeProgram?.trainingTimings ? (
              <span className="truncate max-w-[200px] text-slate-500">
                {activeProgram.trainingTimings}
              </span>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="trial-sport-select"
              className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              Sport Program
            </label>
            {sports.length > 0 ? (
              <select
                id="trial-sport-select"
                value={selectedSport}
                onChange={(e) => setSelectedSport(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"
              >
                {sports.map((sp) => (
                  <option key={sp.id || sp.sportName} value={sp.sportName}>
                    {sp.sportName}
                    {sp.category ? ` (${sp.category})` : ''}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="trial-sport-select"
                type="text"
                value={selectedSport}
                onChange={(e) => setSelectedSport(e.target.value)}
                placeholder="e.g. Cricket, Kabaddi, Football"
                required
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"
              />
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="trial-date-input"
                className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
              >
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> Preferred Date
                </span>
              </label>
              <input
                id="trial-date-input"
                type="date"
                required
                min={new Date().toISOString().slice(0, 10)}
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="trial-slot-select"
                className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
              >
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Preferred Batch
                </span>
              </label>
              <select
                id="trial-slot-select"
                value={preferredSlot}
                onChange={(e) => setPreferredSlot(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="trial-level-select"
                className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
              >
                Skill Level
              </label>
              <select
                id="trial-level-select"
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"
              >
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="trial-age-input"
                className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
              >
                Age Group (Optional)
              </label>
              <input
                id="trial-age-input"
                type="text"
                value={ageGroup}
                onChange={(e) => setAgeGroup(e.target.value)}
                placeholder="e.g. U-16, U-19, Senior"
                maxLength={40}
                className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="trial-notes-input"
              className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
            >
              Playing Position / Note (Optional)
            </label>
            <textarea
              id="trial-notes-input"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={350}
              placeholder="e.g. Right-arm medium pacer looking for morning academy batch."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 rounded-lg bg-[#EA580C] hover:bg-orange-700 disabled:opacity-50 text-white text-sm font-bold"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>{submitting ? 'Booking…' : 'Confirm Trial Request'}</span>
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
