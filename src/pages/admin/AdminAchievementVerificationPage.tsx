import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, CheckCircle2, FileText, XCircle } from 'lucide-react';
import { AchievementVerificationStatus, PlayerAchievementEntry } from '../../types/index.ts';
import { playerProfileService } from '../../services/players/playerProfileService.ts';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { FeedbackBanner } from '../../components/common/FeedbackBanner.tsx';
import { TableSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { EmptyState } from '../../components/common/EmptyState.tsx';
import { Modal } from '../../components/common/Modal.tsx';
import { notifyAdminPendingChanged } from '../../utils/adminPendingEvents.ts';
import { useAdminPendingCounts } from '../../hooks/useAdminPendingCounts.ts';

export function AdminAchievementVerificationPage() {
  const [statusFilter, setStatusFilter] = useState<'PENDING' | 'VERIFIED' | 'REJECTED' | 'ADDITIONAL_INFO_REQUIRED' | 'ALL'>('PENDING');
  const [items, setItems] = useState<
    Array<
      PlayerAchievementEntry & {
        id: string;
        playerName: string;
        uniquePlayerId: string | null;
        playerCity: string;
        playerApprovalStatus: string;
      }
    >
  >([]);
  const [loading, setLoading] = useState(true);
  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [proofPreview, setProofPreview] = useState<{ title: string; url: string; mimeType: string } | null>(null);
  const pendingCounts = useAdminPendingCounts();

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await playerProfileService.adminListAchievements(statusFilter);
      setItems(list);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load achievement verification queue.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleOpenProof = async (ach: typeof items[number]) => {
    try {
      const rel = await playerProfileService.adminGetAchievementProofPreviewUrl(ach.id);
      setProofPreview({
        title: `${ach.title} — ${ach.playerName}`,
        url: resolveApiMediaUrl(rel),
        mimeType: ach.proofMimeType || 'application/pdf',
      });
    } catch (err) {
      setError(extractApiError(err, 'Unable to load proof preview.'));
    }
  };

  const handleAction = async (achId: string, status: AchievementVerificationStatus) => {
    const note = (remarksMap[achId] || '').trim();
    if ((status === 'REJECTED' || status === 'ADDITIONAL_INFO_REQUIRED') && !note) {
      setError('Please enter reviewer remarks for rejecting or requesting clarification.');
      return;
    }
    setError(null);
    try {
      await playerProfileService.adminVerifyAchievement(achId, status, note);
      setSuccess(`Achievement marked ${status.replace(/_/g, ' ')}.`);
      await loadItems();
      notifyAdminPendingChanged();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update achievement status.'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Achievement Proof Verification Queue
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Verify individual player certificates and award proofs before they appear publicly or on share cards.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-white border border-slate-200 rounded-xl p-1">
          {(['PENDING', 'VERIFIED', 'ADDITIONAL_INFO_REQUIRED', 'REJECTED', 'ALL'] as const).map((st) => {
            const achPending = st === 'PENDING' ? pendingCounts?.achievementVerification || 0 : 0;
            return (
              <button
                key={st}
                type="button"
                aria-pressed={statusFilter === st}
                onClick={() => setStatusFilter(st)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  statusFilter === st ? 'bg-[#EA580C] text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {achPending > 0 && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      statusFilter === st ? 'bg-white' : 'bg-[#EA580C]'
                    }`}
                  />
                )}
                <span>{st.replace(/_/g, ' ')}</span>
                {achPending > 0 && <span className="font-mono text-[10px] opacity-85">({achPending})</span>}
              </button>
            );
          })}
        </div>
      </div>

      <FeedbackBanner type="error" message={error} onDismiss={() => setError(null)} />
      <FeedbackBanner type="success" message={success} onDismiss={() => setSuccess(null)} />

      {loading ? (
        <TableSkeleton rows={6} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Award className="w-6 h-6" />}
          title="No achievements in this queue"
          description="All matching player achievements have been processed."
        />
      ) : (
        <div className="space-y-3">
          {items.map((ach) => (
            <div
              key={ach.id}
              className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold">
                    {ach.level}
                  </span>
                  <span className="text-xs font-bold text-slate-900">{ach.playerName}</span>
                  {ach.uniquePlayerId && (
                    <span className="font-mono text-xs text-emerald-700 font-bold">{ach.uniquePlayerId}</span>
                  )}
                  <span className="text-xs text-slate-500">({ach.playerCity})</span>
                </div>
                <div className="font-bold text-slate-900 text-base">{ach.title}</div>
                <div className="text-xs text-slate-600">
                  {ach.sportName} · {ach.year} · Proof: {ach.proofFileName}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/admin/player-registrations/${ach.playerProfileId || ''}`}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline mr-1"
                >
                  Player Profile
                </Link>
                <button
                  type="button"
                  onClick={() => handleOpenProof(ach)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                >
                  <FileText className="w-3.5 h-3.5" />
                  View Proof
                </button>
                <input
                  type="text"
                  value={remarksMap[ach.id] || ''}
                  onChange={(e) => setRemarksMap((prev) => ({ ...prev, [ach.id]: e.target.value }))}
                  placeholder="Remarks..."
                  className="min-h-[34px] px-2.5 py-1 text-xs border border-slate-300 rounded-lg w-36"
                />
                <button
                  type="button"
                  onClick={() => handleAction(ach.id, 'VERIFIED')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Verify
                </button>
                <button
                  type="button"
                  onClick={() => handleAction(ach.id, 'REJECTED')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-800 text-xs font-semibold"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(proofPreview)}
        onClose={() => setProofPreview(null)}
        title={proofPreview?.title || 'Achievement Proof'}
        subtitle="Audit-logged proof document"
        maxWidthClass="max-w-3xl"
      >
        {proofPreview &&
          (proofPreview.mimeType.startsWith('image/') ? (
            <img
              src={proofPreview.url}
              alt={proofPreview.title}
              className="w-full max-h-[68vh] object-contain rounded-lg border border-slate-200"
            />
          ) : (
            <iframe
              src={proofPreview.url}
              title={proofPreview.title}
              className="w-full h-[68vh] rounded-lg border border-slate-200 bg-white"
            />
          ))}
      </Modal>
    </div>
  );
}
