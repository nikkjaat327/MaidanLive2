import React, { useEffect, useState } from 'react';
import { BadgeCheck, Flame, GraduationCap, Radio, Send, Trophy, Users, Bookmark } from 'lucide-react';
import {
  communityService,
  type HuddleItem,
} from '../../../services/community/communityService';
import { getSocketClient, retainCommunityRoom } from '../../../services/socket/socketClient';
import { EntityMentionStickerView } from './EntityMentionStickerView';
import { LiveScoreStickerCard, PlayerStatsStickerCard } from './LiveScoreStickerCard';
import type { LiveScoreStickerSnapshot, VerifiedPlayerStatsSnapshot } from './types';

interface HuddleInteractiveOverlaysProps {
  huddle: HuddleItem;
  isLoggedIn: boolean;
  onNavigate: (path: string) => void;
  onPauseChange?: (paused: boolean) => void;
  onOpenChallenges?: () => void;
}

interface VoteTally {
  countA: number;
  countB: number;
  total: number;
  myChoice: 'A' | 'B' | null;
}

export const HuddleInteractiveOverlays: React.FC<HuddleInteractiveOverlaysProps> = ({
  huddle,
  isLoggedIn,
  onNavigate,
  onPauseChange,
}) => {
  const entityMentions = Array.isArray(huddle.entityMentions)
    ? huddle.entityMentions.filter((em) => em && em.isVisible !== false)
    : [];
  const stickers = Array.isArray(huddle.interactiveStickers) ? huddle.interactiveStickers : [];
  const [tallies, setTallies] = useState<Record<string, VoteTally>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replySent, setReplySent] = useState<Record<string, boolean>>({});
  const [activeInputId, setActiveInputId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const toast = {
    success: (message: string) => setFeedback({ type: 'success', message }),
    error: (message: string) => setFeedback({ type: 'error', message }),
  };

  useEffect(() => {
    if (!feedback) return;
    const id = window.setTimeout(() => setFeedback(null), 2600);
    return () => window.clearTimeout(id);
  }, [feedback]);

  const hasVotable = stickers.some((s) => s.type === 'poll' || s.type === 'match_prediction');

  useEffect(() => {
    if (!hasVotable || !huddle.id) return;
    let alive = true;
    communityService
      .getHuddleStickerVotes(huddle.id, isLoggedIn)
      .then((res) => {
        if (alive) setTallies(res);
      })
      .catch(() => {});

    const release = retainCommunityRoom();
    const socket = getSocketClient();
    const onVote = (payload: any) => {
      if (!payload || payload.huddleId !== huddle.id) return;
      setTallies((prev) => ({
        ...prev,
        [payload.stickerId]: {
          countA: Number(payload.countA || 0),
          countB: Number(payload.countB || 0),
          total: Number(payload.total || 0),
          myChoice: prev[payload.stickerId]?.myChoice ?? null,
        },
      }));
    };
    socket.on('community:huddle:sticker-vote', onVote);
    return () => {
      alive = false;
      socket.off('community:huddle:sticker-vote', onVote);
      release();
    };
  }, [huddle.id, hasVotable, isLoggedIn]);

  if (
    entityMentions.length === 0 &&
    stickers.length === 0 &&
    !huddle.teamHuddleContributor &&
    !huddle.replayGroupId
  ) {
    return null;
  }

  const handleVote = async (stickerId: string, choice: 'A' | 'B') => {
    if (!isLoggedIn) {
      toast.error('Log in to vote.');
      return;
    }
    const prevTally = tallies[stickerId] || { countA: 0, countB: 0, total: 0, myChoice: null };
    // Optimistic update
    const nextCountA =
      prevTally.countA + (choice === 'A' ? 1 : 0) - (prevTally.myChoice === 'A' ? 1 : 0);
    const nextCountB =
      prevTally.countB + (choice === 'B' ? 1 : 0) - (prevTally.myChoice === 'B' ? 1 : 0);
    setTallies((prev) => ({
      ...prev,
      [stickerId]: {
        countA: Math.max(0, nextCountA),
        countB: Math.max(0, nextCountB),
        total: Math.max(0, nextCountA) + Math.max(0, nextCountB),
        myChoice: choice,
      },
    }));
    try {
      const serverTally = await communityService.voteHuddleSticker(huddle.id, stickerId, choice);
      setTallies((prev) => ({ ...prev, [stickerId]: serverTally }));
    } catch {
      setTallies((prev) => ({ ...prev, [stickerId]: prevTally }));
      toast.error('Could not record vote.');
    }
  };

  const handleSendReply = async (stickerId: string) => {
    const txt = (replyDrafts[stickerId] || '').trim();
    if (!txt) return;
    if (!isLoggedIn) {
      toast.error('Log in to send a reply.');
      return;
    }
    try {
      await communityService.replyHuddleQuestion(huddle.id, stickerId, txt);
      setReplySent((prev) => ({ ...prev, [stickerId]: true }));
      setReplyDrafts((prev) => ({ ...prev, [stickerId]: '' }));
      setActiveInputId(null);
      onPauseChange?.(false);
      toast.success('Reply sent!');
    } catch {
      toast.error('Failed to send reply.');
    }
  };

  const stopBubble = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-[15] overflow-hidden">
      {/* Subtle Team Huddle Attribution / Replay Sequence Indicator */}
      {(huddle.teamHuddleContributor || (huddle.replayGroupId && huddle.replayTotal)) && (
        <div className="pointer-events-auto absolute top-[68px] left-3 right-3 flex items-center gap-2">
          {huddle.teamHuddleContributor && (
            <button
              type="button"
              onClick={(e) => {
                stopBubble(e);
                if (huddle.teamId) onNavigate(`/teams/${huddle.teamId}`);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/55 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md"
            >
              <Users className="h-3 w-3 text-[#FF6B00]" />
              <span>Added by @{huddle.teamHuddleContributor.username || huddle.teamHuddleContributor.name}</span>
            </button>
          )}
          {huddle.replayGroupId && huddle.replayTotal && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#FF6B00]/50 bg-[#FF6B00]/25 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-orange-200 backdrop-blur-md">
              Replay {huddle.replayOrder || 1}/{huddle.replayTotal}
            </span>
          )}
        </div>
      )}

      {/* Clickable Team / Academy / Tournament Entity Mention Stickers */}
      {entityMentions.map((em, idx) => {
        if (!em || !em.entityId) return null;
        const targetRoute =
          em.entityType === 'team'
            ? `/teams/${em.entityId}`
            : em.entityType === 'academy'
              ? `/academies/${em.entityId}`
              : `/tournaments/${em.entityId}`;
        const rawX = Number(em.x);
        const rawY = Number(em.y);
        const rawScale = Number(em.scale);
        const rawRot = Number(em.rotation);
        const safeX = Number.isFinite(rawX) ? Math.max(8, Math.min(92, rawX)) : 50;
        const safeY = Number.isFinite(rawY) ? Math.max(14, Math.min(84, rawY)) : 58;
        const safeScale = Number.isFinite(rawScale) && rawScale > 0 ? Math.max(0.5, Math.min(2.2, rawScale)) : 1;
        const safeRot = Number.isFinite(rawRot) ? rawRot : 0;
        return (
          <div
            key={`${em.entityType}:${em.entityId}:${idx}`}
            onClick={stopBubble}
            onPointerDown={stopBubble}
            style={{
              left: `${safeX}%`,
              top: `${safeY}%`,
              transform: `translate(-50%, -50%) scale(${safeScale}) rotate(${safeRot}deg)`,
            }}
            className="pointer-events-auto absolute"
          >
            <EntityMentionStickerView
              entityType={em.entityType}
              name={em.name}
              logoUrl={em.logoUrl}
              isVerified={em.isVerified}
              styleVariant={em.styleVariant || 'glass-dark'}
              onPress={() => onNavigate(targetRoute)}
            />
          </div>
        );
      })}

      {/* Structured Interactive Sports Stickers */}
      {stickers.map((stk) => {
        const wrapStyle: React.CSSProperties = {
          left: `${typeof stk.x === 'number' ? stk.x : 50}%`,
          top: `${typeof stk.y === 'number' ? stk.y : 52}%`,
          transform: `translate(-50%, -50%) scale(${typeof stk.scale === 'number' ? stk.scale : 1}) rotate(${typeof stk.rotation === 'number' ? stk.rotation : 0}deg)`,
        };

        if (stk.type === 'live_score' && stk.scoreSnapshot) {
          const snap = stk.scoreSnapshot as LiveScoreStickerSnapshot;
          return (
            <div key={stk.id} onClick={stopBubble} onPointerDown={stopBubble} style={wrapStyle} className="pointer-events-auto absolute">
              <LiveScoreStickerCard
                snapshot={snap}
                displayMode={stk.displayMode === 'compact' ? 'compact' : 'expanded'}
                liveRefresh
                onPress={() => onNavigate(`/live/${snap.streamId || snap.matchId}`)}
              />
            </div>
          );
        }

        if (stk.type === 'player_stats' && stk.statsSnapshot) {
          const stats = stk.statsSnapshot as VerifiedPlayerStatsSnapshot;
          return (
            <div key={stk.id} onClick={stopBubble} onPointerDown={stopBubble} style={wrapStyle} className="pointer-events-auto absolute">
              <PlayerStatsStickerCard
                stats={stats}
                onPress={() => {
                  if (stats.playerProfileId) onNavigate(`/players/${stats.playerProfileId}`);
                }}
              />
            </div>
          );
        }

        if (stk.type === 'poll' || stk.type === 'match_prediction') {
          const tally = tallies[stk.id] || { countA: 0, countB: 0, total: 0, myChoice: null };
          const hasVoted = tally.myChoice !== null;
          const pctA = tally.total > 0 ? Math.round((tally.countA / tally.total) * 100) : 50;
          const pctB = tally.total > 0 ? 100 - pctA : 50;
          return (
            <div key={stk.id} onClick={stopBubble} onPointerDown={stopBubble} style={wrapStyle} className="pointer-events-auto absolute w-[250px] overflow-hidden rounded-2xl border border-white/25 bg-[#0F172A]/92 text-white shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-center gap-1.5 bg-[#FF6B00] px-3 py-2 text-center">
                {stk.type === 'match_prediction' && <Trophy className="h-3.5 w-3.5 shrink-0" />}
                <p className="text-xs font-black leading-snug">{stk.question || 'Your pick?'}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 p-2.5">
                {(['A', 'B'] as const).map((opt) => {
                  const label = opt === 'A' ? stk.optionA || 'Yes' : stk.optionB || 'No';
                  const pct = opt === 'A' ? pctA : pctB;
                  const picked = tally.myChoice === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => void handleVote(stk.id, opt)}
                      className={`relative overflow-hidden rounded-xl border px-2 py-2.5 text-xs font-extrabold transition-all ${
                        picked ? 'border-[#FF6B00] bg-[#FF6B00]/25' : 'border-white/15 bg-white/10 hover:bg-white/20'
                      }`}
                    >
                      {hasVoted && (
                        <div
                          className="absolute inset-y-0 left-0 bg-[#FF6B00]/35 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      )}
                      <span className="relative z-10 block truncate">{label}</span>
                      {hasVoted && (
                        <span className="relative z-10 mt-0.5 block text-[10px] font-black text-orange-200 tabular-nums">
                          {pct}%
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              {hasVoted && (
                <p className="pb-2 text-center text-[10px] text-slate-400 tabular-nums">
                  {tally.total} {tally.total === 1 ? 'vote' : 'votes'}
                </p>
              )}
            </div>
          );
        }

        if (stk.type === 'questions') {
          const isSent = Boolean(replySent[stk.id]);
          return (
            <div key={stk.id} onClick={stopBubble} onPointerDown={stopBubble} style={wrapStyle} className="pointer-events-auto absolute w-[248px] overflow-hidden rounded-2xl border border-white/40 bg-white text-slate-900 shadow-2xl">
              <div className="bg-gradient-to-r from-[#FF6B00] to-amber-500 px-3 py-2 text-center">
                <p className="text-xs font-black text-white leading-snug">{stk.question || 'Ask me anything!'}</p>
              </div>
              <div className="p-2.5 bg-slate-50">
                {isSent ? (
                  <p className="text-center text-xs font-bold text-emerald-600 py-1">Sent! ✓</p>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={replyDrafts[stk.id] || ''}
                      onFocus={() => {
                        setActiveInputId(stk.id);
                        onPauseChange?.(true);
                      }}
                      onBlur={() => {
                        if (activeInputId === stk.id) {
                          setActiveInputId(null);
                          onPauseChange?.(false);
                        }
                      }}
                      onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [stk.id]: e.target.value }))}
                      placeholder="Type something..."
                      className="h-9 flex-1 min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-[#FF6B00] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleSendReply(stk.id)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FF6B00] text-white"
                    >
                      <Send className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        }

        if (stk.type === 'watch_live') {
          return (
            <button
              key={stk.id}
              type="button"
              onClick={(e) => {
                stopBubble(e);
                onNavigate(stk.streamId ? `/live/${stk.streamId}` : '/live');
              }}
              onPointerDown={stopBubble}
              style={wrapStyle}
              className="pointer-events-auto absolute inline-flex items-center gap-2 rounded-full border-2 border-white/80 bg-red-600 px-4 py-2 text-white shadow-2xl"
            >
              <Radio className="h-4 w-4 animate-pulse shrink-0" />
              <span className="text-xs font-black uppercase tracking-wide whitespace-nowrap">
                {stk.ctaLabel || stk.title || 'Watch Live'}
              </span>
            </button>
          );
        }

        if (stk.type === 'join_tournament') {
          return (
            <button
              key={stk.id}
              type="button"
              onClick={(e) => {
                stopBubble(e);
                onNavigate(stk.tournamentId ? `/tournaments/${stk.tournamentId}` : '/tournaments');
              }}
              onPointerDown={stopBubble}
              style={wrapStyle}
              className="pointer-events-auto absolute inline-flex items-center gap-2.5 rounded-2xl border border-white/40 bg-gradient-to-r from-[#EA580C] to-amber-500 px-4 py-2.5 text-left text-white shadow-2xl"
            >
              <Trophy className="h-5 w-5 shrink-0" />
              <div>
                <p className="text-xs font-black leading-tight">{stk.title || 'Tournament'}</p>
                <p className="text-[10px] font-bold text-white/90">{stk.ctaLabel || 'Join Tournament'}</p>
              </div>
            </button>
          );
        }

        if (stk.type === 'academy_spotlight') {
          return (
            <button
              key={stk.id}
              type="button"
              onClick={(e) => {
                stopBubble(e);
                if (stk.academyId) onNavigate(`/academies/${stk.academyId}`);
              }}
              onPointerDown={stopBubble}
              style={wrapStyle}
              className="pointer-events-auto absolute w-[248px] rounded-2xl border border-white/30 bg-[#101624]/92 p-3.5 text-left text-white shadow-2xl backdrop-blur-md"
            >
              <div className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-[#FF6B00] shrink-0" />
                <span className="rounded px-2 py-0.5 text-[9px] font-black uppercase text-white" style={{ backgroundColor: stk.accent || '#FF6B00' }}>
                  {String(stk.templateId || 'spotlight').replace(/_/g, ' ')}
                </span>
              </div>
              <p className="mt-2 text-sm font-black leading-snug">{stk.title}</p>
              {stk.subtitle && <p className="mt-0.5 text-xs text-slate-300 truncate">{stk.subtitle}</p>}
              <div className="mt-2.5 rounded-xl bg-[#FF6B00] px-3 py-1.5 text-center text-xs font-extrabold">
                {stk.ctaLabel || 'View Academy'}
              </div>
            </button>
          );
        }

        if (stk.type === 'challenge_card') {
          return (
            <div key={stk.id} onClick={stopBubble} onPointerDown={stopBubble} style={wrapStyle} className="pointer-events-auto absolute w-[238px] rounded-2xl border border-orange-500/50 bg-gradient-to-br from-[#23120B]/95 to-[#121622]/95 p-3.5 text-white shadow-2xl">
              <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-orange-400">
                <Flame className="h-3.5 w-3.5" />
                <span>Open Challenge</span>
              </div>
              <p className="mt-1.5 text-sm font-black leading-snug">{stk.title}</p>
              {stk.subtitle && <p className="mt-0.5 text-[11px] text-slate-300">{stk.subtitle}</p>}
              <div className="mt-2.5 rounded-xl bg-[#FF6B00] px-3 py-1.5 text-center text-[11px] font-extrabold">
                {stk.ctaLabel || 'Accept Challenge'}
              </div>
            </div>
          );
        }

        if (stk.type === 'sports_moment') {
          return (
            <button
              key={stk.id}
              type="button"
              onClick={(e) => {
                stopBubble(e);
                if (stk.matchId) onNavigate(`/live/${stk.matchId}`);
              }}
              onPointerDown={stopBubble}
              style={wrapStyle}
              className="pointer-events-auto absolute w-[248px] rounded-2xl border border-amber-400/60 bg-gradient-to-br from-[#1F180D]/95 to-[#0F1420]/95 p-3.5 text-left text-white shadow-2xl"
            >
              <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-amber-400">
                <BadgeCheck className="h-3.5 w-3.5 text-[#0095F6]" />
                <span>Verified Sports Moment</span>
              </div>
              <p className="mt-1.5 text-base font-black leading-tight">{stk.title}</p>
              {stk.subtitle && <p className="mt-0.5 text-[11px] text-slate-300">{stk.subtitle}</p>}
            </button>
          );
        }

        if (stk.type === 'match_memory_card') {
          return (
            <div key={stk.id} onClick={stopBubble} onPointerDown={stopBubble} style={wrapStyle} className="pointer-events-auto absolute w-[238px] rounded-2xl border border-purple-400/50 bg-[#141224]/95 p-3.5 text-white shadow-2xl">
              <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-purple-300">
                <Bookmark className="h-3.5 w-3.5" />
                <span>Match Memory</span>
              </div>
              <p className="mt-1.5 text-sm font-black leading-snug">{stk.title}</p>
              {stk.subtitle && <p className="mt-0.5 text-[11px] text-slate-300 truncate">{stk.subtitle}</p>}
            </div>
          );
        }

        return null;
      })}

      {feedback && (
        <div className="pointer-events-none absolute top-[72px] left-1/2 z-40 -translate-x-1/2 px-3 max-w-[90%]">
          <div
            className={`rounded-full px-3.5 py-1.5 text-[11px] font-bold shadow-xl backdrop-blur-md border whitespace-nowrap ${
              feedback.type === 'error'
                ? 'bg-red-950/90 border-red-500/50 text-red-200'
                : 'bg-emerald-950/90 border-emerald-500/50 text-emerald-200'
            }`}
          >
            {feedback.message}
          </div>
        </div>
      )}
    </div>
  );
};
