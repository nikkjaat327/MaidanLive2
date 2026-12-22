import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { CheckCircle2, Flag } from 'lucide-react';
import { Modal } from '../common/Modal.tsx';
import { platformOpsService } from '../../services/platformOps/platformOpsService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';

interface MatchReportModalProps {
  open: boolean;
  onClose: () => void;
  streamId: string;
  matchTitle: string;
}

const REPORT_CATEGORIES = [
  { value: 'STREAM_DOWN', label: 'Video Stream Not Playing / Down' },
  { value: 'WRONG_SCORE', label: 'Incorrect Scoreboard / Match Info' },
  { value: 'AUDIO_VIDEO_ISSUE', label: 'Audio / Video Sync or Quality Issue' },
  { value: 'CHAT_ABUSE', label: 'Chat Abuse / Spam Report' },
  { value: 'OTHER', label: 'Other Issue' },
] as const;

interface ReportDraft {
  category: string;
  description: string;
  reporterName: string;
  reporterEmail: string;
}

export function MatchReportModal({ open, onClose, streamId, matchTitle }: MatchReportModalProps) {
  const { customerUser } = useAuth();
  const draftKey = `maidanlive_match_report_draft_${streamId}`;
  const [category, setCategory] = useState<string>('WRONG_SCORE');
  const [description, setDescription] = useState('');
  const [reporterName, setReporterName] = useState(customerUser?.name || '');
  const [reporterEmail, setReporterEmail] = useState(customerUser?.email || '');
  const [draftRestored, setDraftRestored] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(draftKey);
      if (!raw) {
        setDraftRestored(false);
        return;
      }
      const parsed = JSON.parse(raw) as Partial<ReportDraft>;
      if (parsed.category) setCategory(parsed.category);
      if (typeof parsed.description === 'string') setDescription(parsed.description);
      if (!customerUser && typeof parsed.reporterName === 'string') {
        setReporterName(parsed.reporterName);
      }
      if (!customerUser && typeof parsed.reporterEmail === 'string') {
        setReporterEmail(parsed.reporterEmail);
      }
      setDraftRestored(Boolean(parsed.description && parsed.description.trim()));
    } catch {
      setDraftRestored(false);
    }
  }, [open, draftKey, customerUser]);

  useEffect(() => {
    if (!open || submitted || typeof window === 'undefined') return;
    try {
      if (description.trim() || reporterName.trim() || reporterEmail.trim()) {
        const draft: ReportDraft = { category, description, reporterName, reporterEmail };
        window.localStorage.setItem(draftKey, JSON.stringify(draft));
      } else {
        window.localStorage.removeItem(draftKey);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [open, submitted, draftKey, category, description, reporterName, reporterEmail]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!description.trim()) {
      setError('Please describe the issue before submitting.');
      return;
    }
    const cleanEmail = reporterEmail.trim();
    if (!customerUser && cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    try {
      setSubmitting(true);
      setError(null);
      await platformOpsService.submitIssueReport(
        streamId,
        {
          category,
          description: description.trim(),
          reporterName: customerUser?.name || reporterName.trim() || undefined,
          reporterEmail: customerUser?.email || cleanEmail || undefined,
        },
        Boolean(customerUser)
      );
      setSubmitted(true);
      setDescription('');
      setDraftRestored(false);
      try {
        window.localStorage.removeItem(draftKey);
      } catch {
        // Ignore storage errors
      }
    } catch (err) {
      setError(extractApiError(err, 'Unable to submit issue report.'));
    } finally {
      setSubmitting(false);
    }
  }

  function handleClose() {
    setSubmitted(false);
    setError(null);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Report an Issue"
      subtitle={matchTitle}
      maxWidthClass="max-w-md"
    >
      {submitted ? (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-sm text-emerald-950">
              <p className="font-semibold">Issue report submitted</p>
              <p className="text-xs text-emerald-800 mt-1">
                Our broadcast operations team has received your report and will review it promptly.
              </p>
            </div>
          </div>
          <div className="sticky bottom-0 -mx-5 -mb-5 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] bg-white border-t border-slate-200 flex justify-end">
            <button
              type="button"
              onClick={handleClose}
              className="min-h-[42px] px-5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {draftRestored && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
              <span>Unsent draft restored</span>
              <button
                type="button"
                onClick={() => {
                  setDescription('');
                  setCategory('WRONG_SCORE');
                  setDraftRestored(false);
                  try {
                    window.localStorage.removeItem(draftKey);
                  } catch {
                    // ignore
                  }
                }}
                className="font-bold text-[#EA580C] hover:underline cursor-pointer"
              >
                Discard
              </button>
            </div>
          )}

          {error && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Issue Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
            >
              {REPORT_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          {!customerUser && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Your Name (Optional)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder="Viewer"
                  className="w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Email (Optional)
                </label>
                <input
                  type="email"
                  maxLength={160}
                  value={reporterEmail}
                  onChange={(e) => setReporterEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full min-h-[40px] px-3 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Details <span className="text-red-600">*</span>
            </label>
            <textarea
              rows={3}
              maxLength={1000}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly explain what looks wrong or isn't working..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
            />
            <p className="text-[11px] text-slate-400 text-right mt-0.5 font-mono tabular-nums">
              {description.length}/1000
            </p>
          </div>

          <div className="sticky bottom-0 -mx-5 -mb-5 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] bg-white border-t border-slate-200 flex justify-end gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="min-h-[42px] px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-50 cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>{submitting ? 'Submitting...' : 'Submit Report'}</span>
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

