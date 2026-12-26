import React, { useEffect, useState } from 'react';
import { X, BadgeCheck, Loader2, ShieldAlert } from 'lucide-react';
import { communityService } from '../../../services/community/communityService';
import type { VerifiedPlayerStatsSnapshot } from './types';
import { PlayerStatsStickerCard } from './LiveScoreStickerCard';

interface PlayerStatsPickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (snapshot: VerifiedPlayerStatsSnapshot, selectedKeys: string[]) => void;
}

export const PlayerStatsPickerModal: React.FC<PlayerStatsPickerModalProps> = ({
  open,
  onClose,
  onSelect,
}) => {
  const [loading, setLoading] = useState(false);
  const [sport, setSport] = useState<string | undefined>(undefined);
  const [data, setData] = useState<VerifiedPlayerStatsSnapshot | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setLoading(true);
    communityService
      .getMyVerifiedPlayerStats(sport)
      .then((res) => {
        if (!alive) return;
        setData(res);
        if (res?.stats) {
          setSelectedKeys(res.stats.slice(0, 4).map((s: any) => s.key));
        }
      })
      .catch(() => {
        if (alive) setData(null);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [open, sport]);

  if (!open) return null;

  const toggleKey = (key: string) => {
    setSelectedKeys((prev) => {
      if (prev.includes(key)) {
        return prev.length > 1 ? prev.filter((k) => k !== key) : prev;
      }
      if (prev.length >= 6) return prev;
      return [...prev, key];
    });
  };

  const previewSnapshot: VerifiedPlayerStatsSnapshot | null = data
    ? {
        ...data,
        stats: data.stats.filter((s) => selectedKeys.includes(s.key)),
      }
    : null;

  return (
    <div className="fixed inset-0 z-[125] flex flex-col bg-[#0B0F19] text-white" style={{ paddingTop: 'env(safe-area-inset-top, 0px)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2">
          <BadgeCheck className="h-5 w-5 text-[#0095F6]" />
          <h3 className="text-base font-bold">Verified Player Stats</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        {loading ? (
          <div className="flex items-center justify-center py-16 gap-2 text-sm text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-[#FF6B00]" />
            Loading your verified stats...
          </div>
        ) : !data || !data.hasVerifiedProfile ? (
          <div className="mx-auto max-w-sm rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 text-center">
            <ShieldAlert className="mx-auto h-9 w-9 text-amber-400 mb-3" />
            <h4 className="text-sm font-bold text-white">Verified Player Profile Required</h4>
            <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
              Only verified athletes with approved Player Profiles can share official Verified Player Stats stickers. Complete your verification under Profile → My Player ID.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {previewSnapshot && (
              <div className="flex justify-center py-2">
                <PlayerStatsStickerCard stats={previewSnapshot} />
              </div>
            )}

            {data.availableSports.length > 1 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Sport
                </p>
                <div className="flex flex-wrap gap-2">
                  {data.availableSports.map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setSport(sp)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
                        data.selectedSport === sp
                          ? 'bg-[#FF6B00] text-white'
                          : 'border border-white/15 text-slate-300'
                      }`}
                    >
                      {sp}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Select Stats (up to 6 · read-only verified)
              </p>
              <div className="grid grid-cols-2 gap-2">
                {data.stats.map((st) => {
                  const active = selectedKeys.includes(st.key);
                  return (
                    <button
                      key={st.key}
                      type="button"
                      onClick={() => toggleKey(st.key)}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-all ${
                        active
                          ? 'border-[#FF6B00] bg-[#FF6B00]/15 text-white'
                          : 'border-white/10 bg-[#131926] text-slate-300'
                      }`}
                    >
                      <span className="text-xs font-semibold">{st.label}</span>
                      <span className="text-sm font-black tabular-nums">{st.value}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-white/10 bg-[#0D121F] px-4 py-3">
        <button
          type="button"
          disabled={!previewSnapshot || !data?.hasVerifiedProfile}
          onClick={() => {
            if (!previewSnapshot) return;
            onSelect(previewSnapshot, selectedKeys);
            onClose();
          }}
          className="h-12 w-full rounded-xl bg-[#FF6B00] text-sm font-bold text-white disabled:opacity-45"
        >
          Add Verified Stats Card
        </button>
      </div>
    </div>
  );
};
