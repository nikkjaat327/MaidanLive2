import React, { useEffect, useState } from 'react';
import { X, Search, Loader2, Radio, Check } from 'lucide-react';
import { communityService } from '../../../services/community/communityService';
import type { LiveScoreStickerSnapshot } from './types';
import { LiveScoreStickerCard } from './LiveScoreStickerCard';

interface LiveScorePickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (snapshot: LiveScoreStickerSnapshot, displayMode: 'compact' | 'expanded') => void;
}

export const LiveScorePickerModal: React.FC<LiveScorePickerModalProps> = ({
  open,
  onClose,
  onSelect,
}) => {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'all' | 'live' | 'completed' | 'upcoming'>('all');
  const [matches, setMatches] = useState<LiveScoreStickerSnapshot[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<LiveScoreStickerSnapshot | null>(null);
  const [displayMode, setDisplayMode] = useState<'compact' | 'expanded'>('expanded');

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(async () => {
      setLoading(true);
      try {
        const list = await communityService.getHuddleMatches(query.trim(), status);
        setMatches(list);
      } catch {
        setMatches([]);
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => window.clearTimeout(t);
  }, [open, query, status]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[125] flex flex-col bg-[#0B0F19] text-white" style={{ paddingTop: 'env(safe-area-inset-top, 0px)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2">
          <Radio className="h-5 w-5 text-red-500" />
          <h3 className="text-base font-bold">Live Score Sticker</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Preview if match selected */}
      {selected && (
        <div className="border-b border-white/10 bg-[#101522] px-4 py-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300">Preview Mode</span>
            <div className="flex rounded-full border border-white/15 bg-black/30 p-0.5">
              {(['expanded', 'compact'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDisplayMode(m)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold capitalize ${
                    displayMode === m ? 'bg-[#FF6B00] text-white' : 'text-slate-300'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-center py-2">
            <LiveScoreStickerCard snapshot={selected} displayMode={displayMode} />
          </div>
        </div>
      )}

      {/* Search & Status Tabs */}
      <div className="space-y-2.5 px-4 py-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search match, team, or tournament..."
            className="h-11 w-full rounded-xl border border-white/10 bg-[#141A27] pl-9 pr-3 text-sm text-white placeholder:text-slate-400 focus:border-[#FF6B00] focus:outline-none"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto scrollbar-none">
          {(['all', 'live', 'upcoming', 'completed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatus(st)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize ${
                status === st ? 'bg-[#FF6B00] text-white' : 'border border-white/15 text-slate-300'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Matches List */}
      <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-2.5">
        {loading ? (
          <div className="flex items-center justify-center py-12 gap-2 text-sm text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-[#FF6B00]" />
            Loading live matches...
          </div>
        ) : matches.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-400">
            No matches found. Live scores come directly from official MaidanLive broadcasts.
          </div>
        ) : (
          matches.map((m) => {
            const isSel = selected?.matchId === m.matchId;
            return (
              <button
                key={m.matchId}
                type="button"
                onClick={() => setSelected(m)}
                className={`w-full rounded-2xl border p-3 text-left transition-all ${
                  isSel
                    ? 'border-[#FF6B00] bg-[#FF6B00]/10'
                    : 'border-white/10 bg-[#131926] hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-black uppercase ${
                        m.isLive ? 'bg-red-600 text-white' : m.status === 'ENDED' ? 'bg-slate-600 text-white' : 'bg-amber-500 text-slate-950'
                      }`}
                    >
                      {m.isLive ? 'LIVE' : m.status === 'ENDED' ? 'ENDED' : 'SOON'}
                    </span>
                    <span className="truncate text-xs font-semibold text-slate-300">{m.tournamentName}</span>
                  </div>
                  {isSel && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FF6B00] text-white">
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                  )}
                </div>
                <div className="mt-2 flex items-center justify-between gap-3 text-sm font-bold tabular-nums">
                  <span className="truncate">{m.teamAName}</span>
                  <span>{m.teamAScoreLabel} {m.teamASubLabel}</span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-3 text-sm font-bold tabular-nums text-slate-200">
                  <span className="truncate">{m.teamBName}</span>
                  <span>{m.teamBScoreLabel} {m.teamBSubLabel}</span>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-400 truncate">{m.statusFooter}</p>
              </button>
            );
          })
        )}
      </div>

      <div className="border-t border-white/10 bg-[#0D121F] px-4 py-3">
        <button
          type="button"
          disabled={!selected}
          onClick={() => {
            if (!selected) return;
            onSelect(selected, displayMode);
            onClose();
          }}
          className="h-12 w-full rounded-xl bg-[#FF6B00] text-sm font-bold text-white disabled:opacity-45"
        >
          Add Live Score Sticker
        </button>
      </div>
    </div>
  );
};
