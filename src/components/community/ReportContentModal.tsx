import React, { useState } from 'react';
import { CheckCircle2, Flag, Loader2, X } from 'lucide-react';
import { communityService } from '../../services/community/communityService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';

export interface ReportTargetSpec {
  targetType: 'post' | 'comment' | 'huddle' | 'user' | 'direct_message' | 'team_invite';
  targetId: string;
  label?: string;
}

interface ReportContentModalProps {
  target: ReportTargetSpec | null;
  onClose: () => void;
  onSubmitted?: (message: string) => void;
}

const REPORT_REASONS: Array<{ value: string; label: string; description: string }> = [
  { value: 'SPAM', label: 'Spam or misleading', description: 'Unwanted promotions, fake links, or repetitive posts.' },
  { value: 'HARASSMENT', label: 'Harassment or bullying', description: 'Abusive messages, threats, or targeted harassment.' },
  { value: 'HATE_SPEECH', label: 'Hate speech', description: 'Slurs, discrimination, or hateful conduct.' },
  { value: 'INAPPROPRIATE_MEDIA', label: 'Inappropriate media', description: 'Explicit, violent, or unsafe photos/videos.' },
  { value: 'IMPERSONATION', label: 'Impersonation', description: 'Pretending to be another player, coach, or organizer.' },
  { value: 'SCAM', label: 'Scam or fraud', description: 'Fake tournament fees, phishing, or financial scam.' },
  { value: 'OTHER', label: 'Other safety concern', description: 'Something else that violates MaidanLive community rules.' },
];

export function ReportContentModal({ target, onClose, onSubmitted }: ReportContentModalProps) {
  const [reason, setReason] = useState('SPAM');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  if (!target) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!target || submitting) return;
    try {
      setSubmitting(true);
      setError(null);
      const res = await communityService.submitContentReport({
        targetType: target.targetType,
        targetId: target.targetId,
        reason,
        details: details.trim(),
      });
      setDoneMessage(res.message || 'Report submitted. Thank you.');
      onSubmitted?.(res.message || 'Report submitted.');
    } catch (err) {
      setError(extractApiError(err, 'Failed to submit report.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          setDoneMessage(null);
          setDetails('');
          onClose();
        }
      }}
      className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
    >
      <div className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Flag className="w-4 h-4 text-red-600" />
            <h2 className="font-display font-bold text-slate-900 text-base">
              Report {target.label || 'Content'}
            </h2>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              setDoneMessage(null);
              setDetails('');
              onClose();
            }}
            aria-label="Close report modal"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {doneMessage ? (
          <div className="p-6 text-center space-y-4">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <div className="space-y-1">
              <p className="font-bold text-slate-900 text-sm">Report Received</p>
              <p className="text-xs text-slate-600">{doneMessage}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDoneMessage(null);
                setDetails('');
                onClose();
              }}
              className="w-full min-h-[42px] rounded-xl bg-slate-900 text-white text-xs font-bold"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700">Select a reason:</p>
              <div className="space-y-1.5">
                {REPORT_REASONS.map((r) => (
                  <label
                    key={r.value}
                    className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition ${
                      reason === r.value
                        ? 'border-[#EA580C] bg-orange-50/50'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="report-reason"
                      value={r.value}
                      checked={reason === r.value}
                      onChange={() => setReason(r.value)}
                      className="mt-0.5 text-[#EA580C] focus:ring-[#EA580C]"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900">{r.label}</p>
                      <p className="text-[11px] text-slate-500">{r.description}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Additional context (optional)
              </label>
              <textarea
                rows={3}
                maxLength={600}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Share any details that help our moderators review this..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="min-h-[40px] px-4 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[40px] px-4 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Submit Report</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
