import { useEffect, useRef, useState } from 'react';
import { Flame, Hand, Sparkles, Trophy } from 'lucide-react';
import { getSocketClient } from '../../services/socket/socketClient.ts';

export type FanCheerReaction = 'FIRE' | 'SIX' | 'CLAP' | 'TROPHY';

export interface FanCheerCounts {
  FIRE: number;
  SIX: number;
  CLAP: number;
  TROPHY: number;
}

interface FloatingParticle {
  id: string;
  emoji: string;
  offsetX: number;
}

interface LiveFanCheerBarProps {
  streamId: string;
  sport?: string;
}

const REACTION_META: Array<{
  key: FanCheerReaction;
  emoji: string;
  label: string;
  cricketLabel?: string;
  icon: typeof Flame;
  activeClass: string;
}> = [
  {
    key: 'FIRE',
    emoji: '🔥',
    label: 'Hype',
    icon: Flame,
    activeClass: 'hover:border-orange-400/70 hover:bg-orange-500/15',
  },
  {
    key: 'SIX',
    emoji: '⚡',
    label: 'Big Play',
    cricketLabel: '6️⃣ Boom',
    icon: Sparkles,
    activeClass: 'hover:border-emerald-400/70 hover:bg-emerald-500/15',
  },
  {
    key: 'CLAP',
    emoji: '👏',
    label: 'Clap',
    icon: Hand,
    activeClass: 'hover:border-sky-400/70 hover:bg-sky-500/15',
  },
  {
    key: 'TROPHY',
    emoji: '🏆',
    label: 'Clutch',
    icon: Trophy,
    activeClass: 'hover:border-amber-400/70 hover:bg-amber-500/15',
  },
];

const EMPTY_COUNTS: FanCheerCounts = {
  FIRE: 0,
  SIX: 0,
  CLAP: 0,
  TROPHY: 0,
};

export function LiveFanCheerBar({ streamId, sport }: LiveFanCheerBarProps) {
  const [counts, setCounts] = useState<FanCheerCounts>(EMPTY_COUNTS);
  const [particles, setParticles] = useState<FloatingParticle[]>([]);
  const [coolingKey, setCoolingKey] = useState<FanCheerReaction | null>(null);
  const lastTapAtRef = useRef<number>(0);

  useEffect(() => {
    if (!streamId) return;
    setCounts(EMPTY_COUNTS);
    setParticles([]);
    const socket = getSocketClient();

    const syncTotals = () => {
      socket.emit('match:get_cheers', { streamId }, (res?: { ok?: boolean; counts?: FanCheerCounts }) => {
        if (res?.ok && res.counts) {
          setCounts(res.counts);
        }
      });
    };

    const spawnBurstParticle = (reaction: FanCheerReaction) => {
      const meta = REACTION_META.find((r) => r.key === reaction);
      if (!meta) return;
      const pid = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const offsetX = Math.round((Math.random() - 0.5) * 76);
      setParticles((prev) => [...prev.slice(-14), { id: pid, emoji: meta.emoji, offsetX }]);
      window.setTimeout(() => {
        setParticles((prev) => prev.filter((p) => p.id !== pid));
      }, 1300);
    };

    const onCheerBurst = (payload: {
      streamId?: string;
      reaction?: FanCheerReaction;
      counts?: FanCheerCounts;
    }) => {
      if (payload?.streamId !== streamId) return;
      if (payload.counts) setCounts(payload.counts);
      if (payload.reaction) spawnBurstParticle(payload.reaction);
    };

    const onCheerTotals = (payload: { streamId?: string; counts?: FanCheerCounts }) => {
      if (payload?.streamId === streamId && payload.counts) {
        setCounts(payload.counts);
      }
    };

    socket.on('match:cheer_burst', onCheerBurst);
    socket.on('match:cheer_totals', onCheerTotals);
    syncTotals();
    socket.on('connect', syncTotals);

    return () => {
      socket.off('match:cheer_burst', onCheerBurst);
      socket.off('match:cheer_totals', onCheerTotals);
      socket.off('connect', syncTotals);
    };
  }, [streamId]);

  function handleSendCheer(reaction: FanCheerReaction) {
    const now = Date.now();
    if (now - lastTapAtRef.current < 220) return;
    lastTapAtRef.current = now;
    setCoolingKey(reaction);
    window.setTimeout(() => setCoolingKey((cur) => (cur === reaction ? null : cur)), 200);

    const socket = getSocketClient();
    socket.emit('match:cheer', { streamId, reaction }, (res?: { ok?: boolean; counts?: FanCheerCounts }) => {
      if (res?.ok && res.counts) {
        setCounts(res.counts);
      }
    });
  }

  const totalCheers = counts.FIRE + counts.SIX + counts.CLAP + counts.TROPHY;

  return (
    <div
      data-fan-cheer-bar="true"
      className="relative rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-white overflow-visible"
    >
      {/* Floating live crowd particles triggered by server Socket.IO broadcast */}
      {particles.length > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-2 right-6 h-28 w-28 overflow-visible z-30"
        >
          {particles.map((p) => (
            <span
              key={p.id}
              style={{
                left: `calc(50% + ${p.offsetX}px)`,
              }}
              className="absolute bottom-0 text-xl sm:text-2xl ml-cheer-float select-none"
            >
              {p.emoji}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2 text-xs text-slate-300">
        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
        <span className="font-display font-bold uppercase tracking-wider text-[11px] text-slate-200">
          Crowd Pulse
        </span>
        {totalCheers > 0 && (
          <span className="font-mono tabular-nums text-[11px] text-slate-400">
            · {totalCheers.toLocaleString()} cheers
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {REACTION_META.map((item) => {
          const count = counts[item.key] || 0;
          const label =
            sport === 'Cricket' && item.cricketLabel ? item.cricketLabel : item.label;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleSendCheer(item.key)}
              aria-label={`Send ${label} reaction`}
              className={`min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/90 border border-slate-700/80 text-xs font-semibold text-white transition-all cursor-pointer active:scale-95 ${
                item.activeClass
              } ${coolingKey === item.key ? 'scale-105 border-orange-400' : ''}`}
            >
              <span aria-hidden="true">{item.emoji}</span>
              <span className="hidden xs:inline text-[11px]">{label}</span>
              {count > 0 && (
                <span className="font-mono tabular-nums text-[11px] text-slate-300">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
