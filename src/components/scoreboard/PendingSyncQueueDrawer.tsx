import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CloudOff,
  Loader2,
  RefreshCw,
  Trash2,
  Wifi,
} from 'lucide-react';
import type { OfflineScoreQueueItem } from '../../utils/offlineScoreQueue.ts';
import { offlineScoreService } from '../../services/scoreboard/offlineScoreService.ts';
import { Modal } from '../common/Modal.tsx';

interface PendingSyncQueueDrawerProps {
  open: boolean;
  onClose: () => void;
  streamId: string;
  isOnline: boolean;
  items: OfflineScoreQueueItem[];
  syncing: boolean;
  lastSyncedAt: string | null;
  lastSyncError: string | null;
  onSyncNow: (forceOverride?: boolean) => Promise<void>;
}

export function PendingSyncQueueDrawer({
  open,
  onClose,
  streamId,
  isOnline,
  items,
  syncing,
  lastSyncedAt,
  lastSyncError,
  onSyncNow,
}: PendingSyncQueueDrawerProps) {
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [discardingAll, setDiscardingAll] = useState(false);

  const conflictItems = items.filter((item) => item.status === 'CONFLICT');
  const pendingItems = items.filter((item) => item.status !== 'CONFLICT');

  async function handleRemoveItem(itemId: string) {
    try {
      setRemovingId(itemId);
      await offlineScoreService.removeItem(streamId, itemId);
    } finally {
      setRemovingId(null);
    }
  }

  async function handleDiscardConflicts() {
    try {
      setDiscardingAll(true);
      await offlineScoreService.discardConflicts(streamId);
    } finally {
      setDiscardingAll(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Scorer Sync Queue"
      subtitle="Pending score events saved safely on this device while offline or on slow 4G."
      maxWidthClass="max-w-xl"
      zIndexClass="z-[110]"
    >
      <div className="space-y-4">
        {/* Status Summary Bar */}
        <div
          className={`rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs ${
            !isOnline
              ? 'bg-amber-50 border-amber-200 text-amber-950'
              : conflictItems.length > 0
                ? 'bg-red-50 border-red-200 text-red-950'
                : 'bg-slate-50 border-slate-200 text-slate-700'
          }`}
        >
          <div className="flex items-center gap-2 font-semibold">
            {isOnline ? (
              <Wifi className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <CloudOff className="w-4 h-4 text-amber-700 shrink-0" />
            )}
            <span>
              {isOnline
                ? 'Online · Ready to sync'
                : 'Offline · Safe to keep scoring locally'}
            </span>
          </div>
          {lastSyncedAt && (
            <span className="font-mono text-[11px] text-slate-500 tabular-nums">
              Last synced {lastSyncedAt}
            </span>
          )}
        </div>

        {lastSyncError && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {lastSyncError}
          </div>
        )}

        {/* Action Controls */}
        {items.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600 tabular-nums">
              {pendingItems.length} waiting · {conflictItems.length} conflict
              {conflictItems.length === 1 ? '' : 's'}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              {conflictItems.length > 0 && (
                <>
                  <button
                    type="button"
                    disabled={!isOnline || syncing}
                    onClick={() => void onSyncNow(true)}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    Force Apply All
                  </button>
                  <button
                    type="button"
                    disabled={discardingAll || syncing}
                    onClick={() => void handleDiscardConflicts()}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-red-300 text-red-700 hover:bg-red-50 text-xs font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    {discardingAll ? 'Discarding...' : 'Discard Conflicts'}
                  </button>
                </>
              )}

              <button
                type="button"
                disabled={!isOnline || syncing || items.length === 0}
                onClick={() => void onSyncNow(false)}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                <span>{syncing ? 'Syncing...' : 'Sync Now'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Queue Items List */}
        {items.length === 0 ? (
          <div className="py-10 text-center space-y-2 border border-slate-200 rounded-xl bg-slate-50">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-900">All scoring events synced</p>
            <p className="text-xs text-slate-500">
              No pending score updates are waiting in your local queue.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl max-h-80 overflow-y-auto bg-white">
            {items.map((item) => {
              const isConflict = item.status === 'CONFLICT';
              const isSyncing = item.status === 'SYNCING';
              return (
                <div
                  key={item.id}
                  className={`p-3 flex items-start justify-between gap-3 ${
                    isConflict ? 'bg-red-50/50' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          isConflict
                            ? 'bg-red-100 text-red-800 border border-red-200'
                            : isSyncing
                              ? 'bg-sky-100 text-sky-800 border border-sky-200'
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {isConflict ? (
                          <AlertTriangle className="w-3 h-3" />
                        ) : isSyncing ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        {item.status}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                        #{item.sequence} · {new Date(item.timestamp).toLocaleTimeString()}
                      </span>
                    </div>

                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {item.actionLabel || (item.kind === 'event' ? 'Structured Event' : 'Score Patch')}
                    </p>

                    {item.errorMessage && (
                      <p className="text-[11px] text-red-700 leading-snug">{item.errorMessage}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={removingId === item.id || syncing}
                    onClick={() => void handleRemoveItem(item.id)}
                    aria-label="Discard queued event"
                    title="Discard this queued event"
                    className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
}
