import React, { useEffect, useState } from 'react';
import { Shield, MapPin, RefreshCw, BadgeCheck } from 'lucide-react';
import type { LiveScoreStickerSnapshot, VerifiedPlayerStatsSnapshot } from './types';
import { communityService } from '../../../services/community/communityService';
import { getSocketClient, retainStreamRoom } from '../../../services/socket/socketClient';
import { AppImage } from '../../common/AppImage';

interface LiveScoreStickerCardProps {
  snapshot: LiveScoreStickerSnapshot;
  displayMode?: 'compact' | 'expanded';
  liveRefresh?: boolean;
  onPress?: () => void;
  className?: string;
}

export const LiveScoreStickerCard: React.FC<LiveScoreStickerCardProps> = ({
  snapshot: initialSnapshot,
  displayMode = 'expanded',
  liveRefresh = false,
  onPress,
  className = '',
}) => {
  const [snap, setSnap] = useState<LiveScoreStickerSnapshot>(initialSnapshot);
  const [lastSyncText, setLastSyncText] = useState<string>('');

  useEffect(() => {
    setSnap(initialSnapshot);
  }, [initialSnapshot]);

  useEffect(() => {
    if (!liveRefresh || !snap.matchId) return;
    let active = true;
    const pull = async () => {
      try {
        const fresh = await communityService.getHuddleLiveScore(snap.matchId);
        if (active && fresh) {
          setSnap(fresh);
          setLastSyncText('Updated just now');
        }
      } catch {
        // Keep last known authoritative snapshot on transient error
      }
    };
    void pull();

    const releaseRoom = retainStreamRoom(snap.matchId);
    const socket = getSocketClient();
    const handleScoreUpdate = (payload: any) => {
      if (!payload || String(payload.streamId || payload.liveStreamId || '') !== snap.matchId) {
        return;
      }
      void pull();
    };
    socket.on('score:updated', handleScoreUpdate);
    socket.on('match:result:declared', handleScoreUpdate);
    socket.on('live:ended', handleScoreUpdate);

    // Lightweight reconnect fallback poll only when match is LIVE
    const timer = snap.isLive ? window.setInterval(pull, 30000) : null;
    return () => {
      active = false;
      socket.off('score:updated', handleScoreUpdate);
      socket.off('match:result:declared', handleScoreUpdate);
      socket.off('live:ended', handleScoreUpdate);
      releaseRoom();
      if (timer) window.clearInterval(timer);
    };
  }, [liveRefresh, snap.matchId, snap.isLive]);

  const Wrapper: React.ElementType = onPress ? 'button' : 'div';

  if (displayMode === 'compact') {
    return (
      <Wrapper
        {...(onPress ? { type: 'button', onClick: onPress } : {})}
        className={`group flex min-w-[215px] max-w-[270px] items-center gap-2.5 rounded-2xl border border-white/25 bg-[#121620]/90 px-3 py-2 text-left text-white shadow-2xl backdrop-blur-md ${className}`}
      >
        <span
          className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-black tracking-wider uppercase ${
            snap.isLive ? 'bg-red-600 text-white' : snap.status === 'ENDED' ? 'bg-slate-600 text-white' : 'bg-amber-500 text-slate-950'
          }`}
        >
          {snap.isLive ? 'LIVE' : snap.status === 'ENDED' ? 'FT' : 'SOON'}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 text-xs font-extrabold tabular-nums">
            <span className="truncate">{snap.teamAName}</span>
            <span className="text-white">{snap.teamAScoreLabel}</span>
          </div>
          <div className="flex items-center justify-between gap-2 text-xs font-extrabold tabular-nums text-slate-200">
            <span className="truncate">{snap.teamBName}</span>
            <span>{snap.teamBScoreLabel}</span>
          </div>
        </div>
      </Wrapper>
    );
  }

  return (
    <Wrapper
      {...(onPress ? { type: 'button', onClick: onPress } : {})}
      className={`relative w-[278px] rounded-2xl border border-white/30 bg-[#141821]/92 p-3.5 text-left text-white shadow-[0_20px_50px_rgba(0,0,0,0.55)] backdrop-blur-md ${className}`}
    >
      {/* Header matching reference image */}
      <div className="flex items-center gap-2.5 border-b border-white/10 pb-2.5">
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-md border border-white/30 px-2.5 py-0.5 text-[11px] font-black tracking-wider uppercase ${
            snap.isLive
              ? 'bg-[#E50914] text-white'
              : snap.status === 'ENDED'
                ? 'bg-slate-700 text-slate-100'
                : 'bg-[#FF6B00] text-white'
          }`}
        >
          {snap.isLive && <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />}
          {snap.isLive ? 'LIVE' : snap.status === 'ENDED' ? 'FINAL' : 'UPCOMING'}
        </span>
        <span className="truncate text-[13px] font-semibold text-white/95">
          {snap.tournamentName}
        </span>
      </div>

      {/* Team Rows */}
      <div className="mt-2.5 space-y-2">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/20 bg-white/95">
            {snap.teamALogo ? (
              <AppImage
                src={snap.teamALogo}
                alt={snap.teamAName}
                className="h-full w-full object-cover"
                fallback={<Shield className="h-5 w-5 text-slate-700" />}
              />
            ) : (
              <Shield className="h-5 w-5 text-slate-700" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-[22px] font-black leading-none tracking-tight text-white">
                {snap.teamAScoreLabel}
              </span>
              {snap.teamASubLabel && (
                <span className="text-[13px] font-semibold text-slate-300">{snap.teamASubLabel}</span>
              )}
            </div>
            <p className="truncate text-[10px] font-medium text-slate-400 mt-0.5">{snap.teamAName}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="h-px flex-1 bg-white/15" />
          <span className="text-[9px] font-bold tracking-widest text-amber-400 uppercase">VS</span>
          <div className="h-px flex-1 bg-white/15" />
        </div>

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/20 bg-white/95">
            {snap.teamBLogo ? (
              <AppImage
                src={snap.teamBLogo}
                alt={snap.teamBName}
                className="h-full w-full object-cover"
                fallback={<Shield className="h-5 w-5 text-slate-700" />}
              />
            ) : (
              <Shield className="h-5 w-5 text-slate-700" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-[22px] font-black leading-none tracking-tight text-white">
                {snap.teamBScoreLabel}
              </span>
              {snap.teamBSubLabel && (
                <span className="text-[13px] font-semibold text-slate-300">{snap.teamBSubLabel}</span>
              )}
            </div>
            <p className="truncate text-[10px] font-medium text-slate-400 mt-0.5">{snap.teamBName}</p>
          </div>
        </div>
      </div>

      {/* Footer status */}
      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/10 pt-2">
        <p className="truncate text-[12px] font-bold text-white/95">{snap.statusFooter}</p>
        {snap.isLive && lastSyncText && (
          <RefreshCw className="h-3 w-3 shrink-0 text-emerald-400 opacity-80" />
        )}
      </div>
      {snap.venue && (
        <div className="mt-1 flex items-center gap-1 text-[10px] text-slate-400">
          <MapPin className="h-2.5 w-2.5 shrink-0" />
          <span className="truncate">{snap.venue}</span>
        </div>
      )}
    </Wrapper>
  );
};

interface PlayerStatsStickerCardProps {
  stats: VerifiedPlayerStatsSnapshot;
  onPress?: () => void;
  className?: string;
}

export const PlayerStatsStickerCard: React.FC<PlayerStatsStickerCardProps> = ({
  stats,
  onPress,
  className = '',
}) => {
  const Wrapper: React.ElementType = onPress ? 'button' : 'div';
  return (
    <Wrapper
      {...(onPress ? { type: 'button', onClick: onPress } : {})}
      className={`w-[264px] rounded-2xl border border-orange-500/40 bg-gradient-to-br from-[#121826]/95 via-[#0F1420]/95 to-[#1E140E]/95 p-3.5 text-left text-white shadow-[0_20px_50px_rgba(0,0,0,0.55)] backdrop-blur-md ${className}`}
    >
      <div className="flex items-center gap-2.5 border-b border-white/10 pb-2.5">
        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full border-2 border-[#FF6B00] bg-slate-800">
          {stats.avatarUrl ? (
            <AppImage src={stats.avatarUrl} alt={stats.fullName} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm font-black text-orange-300">
              {stats.fullName.slice(0, 2).toUpperCase()}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <span className="truncate text-sm font-black text-white">{stats.fullName}</span>
            {stats.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-[#0095F6]" />}
          </div>
          <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-orange-400">
            {stats.selectedSport} · {stats.seasonLabel}
          </p>
        </div>
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-2">
        {stats.stats.slice(0, 6).map((item) => (
          <div
            key={item.key}
            className="rounded-xl border border-white/10 bg-white/[0.05] px-2.5 py-2"
          >
            <div className="text-[18px] font-black leading-none text-white tabular-nums">
              {item.value}
            </div>
            <div className="mt-1 text-[10px] font-medium text-slate-300 uppercase tracking-wide">
              {item.label}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-2.5 flex items-center justify-between text-[10px] text-slate-400">
        <span className="font-semibold text-emerald-400">✓ Verified Match Stats</span>
        <span className="font-bold tracking-wider text-white/70">MAIDANLIVE</span>
      </div>
    </Wrapper>
  );
};
