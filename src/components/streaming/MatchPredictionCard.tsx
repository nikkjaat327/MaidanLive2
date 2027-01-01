import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Flame, Loader2, Trophy } from 'lucide-react';
import type { LiveStreamData, PollData, PredictionStreakData } from '../../types/index.ts';
import { engagementService } from '../../services/engagement/engagementService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { getSocketClient } from '../../services/socket/socketClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';

interface MatchPredictionCardProps {
  stream: LiveStreamData;
  initialPoll?: PollData | null;
  compact?: boolean;
}

export function MatchPredictionCard({
  stream,
  initialPoll,
  compact = false,
}: MatchPredictionCardProps) {
  const { customerUser } = useAuth();
  const { isDarkArena } = useCustomerTheme();
  const [poll, setPoll] = useState<PollData | null>(
    () => initialPoll ?? stream.predictionPoll ?? null
  );
  const [votingOptionId, setVotingOptionId] = useState<string | null>(null);
  const [authRequiredPrompt, setAuthRequiredPrompt] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [streak, setStreak] = useState<PredictionStreakData | null>(null);

  useEffect(() => {
    if (!customerUser?.id) {
      setStreak(null);
      return;
    }
    let active = true;
    engagementService
      .getMyPredictionStreak()
      .then((res) => {
        if (active) setStreak(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [customerUser?.id, poll?.correctOptionId]);

  useEffect(() => {
    if (initialPoll !== undefined) {
      setPoll(initialPoll);
    } else if (stream.predictionPoll !== undefined) {
      setPoll(stream.predictionPoll ?? null);
    }
  }, [initialPoll, stream.predictionPoll]);

  useEffect(() => {
    const socket = getSocketClient();
    const handlePollUpdated = (payload: { streamId?: string; poll?: PollData }) => {
      if (!payload?.poll) return;
      const matchesStream = payload.streamId === stream.id || payload.poll.liveStreamId === stream.id;
      if (!matchesStream || !payload.poll.isPredictionPoll) return;
      setPoll((prev) => ({
        ...payload.poll!,
        // Preserve this viewer's voted selection if backend broadcast omits per-user field
        userVotedOptionId: payload.poll!.userVotedOptionId ?? prev?.userVotedOptionId ?? null,
      }));
    };
    socket.on('poll:updated', handlePollUpdated);
    return () => {
      socket.off('poll:updated', handlePollUpdated);
    };
  }, [stream.id]);

  const options = useMemo(() => {
    if (poll?.options && poll.options.length >= 2) {
      return poll.options.slice(0, 2);
    }
    return [
      { id: 'opt_team_a', label: stream.teamAName || 'Team A', votes: 0 },
      { id: 'opt_team_b', label: stream.teamBName || 'Team B', votes: 0 },
    ];
  }, [poll, stream.teamAName, stream.teamBName]);

  if (!stream.teamAName && !stream.teamBName) {
    return null;
  }

  const totalVotes =
    poll?.totalVotes ?? options.reduce((acc, opt) => acc + (opt.votes || 0), 0);
  const userVotedId = poll?.userVotedOptionId || null;
  const isClosed = poll?.status === 'CLOSED' || stream.status === 'ENDED';
  const showResults = Boolean(userVotedId || isClosed || totalVotes > 0);

  async function handleVote(idx: number, optionId: string) {
    if (isClosed || userVotedId || votingOptionId) return;
    if (!customerUser) {
      setAuthRequiredPrompt(true);
      setErrorMsg(null);
      return;
    }

    try {
      setVotingOptionId(optionId);
      setErrorMsg(null);
      setAuthRequiredPrompt(false);
      const side = idx === 0 ? 'A' : 'B';
      const updated = await engagementService.votePredictionPoll(stream.id, {
        ...(poll?.id ? { optionId } : { side }),
      });
      setPoll(updated);
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 401) {
        setAuthRequiredPrompt(true);
      } else if (status === 409) {
        try {
          const fresh = await engagementService.getPredictionPoll(stream.id);
          if (fresh) setPoll(fresh);
        } catch {
          // ignore refresh error
        }
      } else {
        setErrorMsg(extractApiError(err, 'Unable to record prediction right now.'));
      }
    } finally {
      setVotingOptionId(null);
    }
  }

  return (
    <div
      className={
        compact
          ? `border-t px-3.5 sm:px-4 py-2.5 sm:py-3 space-y-2 ${
              isDarkArena
                ? 'border-white/10 bg-[#0D1420]'
                : 'border-slate-100 bg-slate-50/70'
            }`
          : `border rounded-xl p-4 space-y-3 ${
              isDarkArena
                ? 'bg-[#121927] border-white/10'
                : 'bg-white border-slate-200'
            }`
      }
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${
            isDarkArena ? 'text-[#FF8A33]' : 'text-[#C2410C]'
          }`}
        >
          <Flame className="w-3.5 h-3.5 text-[#FF6B00]" />
          <span>Who Will Win?</span>
        </span>
        <div className="flex items-center gap-2">
          {streak && streak.totalResolved > 0 && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                isDarkArena
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              }`}
            >
              <Trophy className="w-2.5 h-2.5" />
              <span>
                {streak.currentStreak > 0
                  ? `${streak.currentStreak} streak · `
                  : ''}
                {streak.correctPicks}/{streak.totalResolved}
              </span>
            </span>
          )}
          <span
            className={`text-[11px] font-mono tabular-nums ${
              isDarkArena ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            {totalVotes} vote{totalVotes === 1 ? '' : 's'}
            {isClosed ? ' · Closed' : ''}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {options.map((opt, idx) => {
          const pct = totalVotes > 0 ? Math.round(((opt.votes || 0) / totalVotes) * 100) : 0;
          const isPicked = userVotedId === opt.id;
          const isWinner = Boolean(poll?.correctOptionId && poll.correctOptionId === opt.id);
          const isVoting = votingOptionId === opt.id;
          const disabled = Boolean(userVotedId || isClosed || votingOptionId);

          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                void handleVote(idx, opt.id);
              }}
              aria-pressed={isPicked}
              className={`relative overflow-hidden min-h-[40px] px-2.5 py-2 rounded-lg border text-left transition-colors ${
                isWinner
                  ? isDarkArena
                    ? 'border-emerald-400 bg-emerald-500/15 text-white'
                    : 'border-emerald-600 bg-emerald-50 text-slate-900'
                  : isPicked
                  ? isDarkArena
                    ? 'border-[#FF6B00] bg-[#FF6B00]/15 text-white'
                    : 'border-[#EA580C] bg-orange-50 text-slate-900'
                  : disabled
                    ? isDarkArena
                      ? 'border-white/10 bg-white/5 text-slate-200'
                      : 'border-slate-200 bg-white text-slate-700'
                    : isDarkArena
                      ? 'border-white/15 bg-white/5 hover:border-[#FF6B00] hover:bg-[#FF6B00]/10 text-white cursor-pointer'
                      : 'border-slate-200 bg-white hover:border-[#EA580C] hover:bg-orange-50/40 text-slate-900 cursor-pointer'
              }`}
            >
              {showResults && (
                <div
                  className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                    isWinner
                      ? isDarkArena
                        ? 'bg-emerald-500/25'
                        : 'bg-emerald-200/70'
                      : isPicked
                      ? isDarkArena
                        ? 'bg-[#FF6B00]/25'
                        : 'bg-orange-200/60'
                      : isDarkArena
                        ? 'bg-white/10'
                        : 'bg-slate-200/55'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              )}
              <div className="relative z-10 flex items-center justify-between gap-1.5 text-xs">
                <span className="font-semibold truncate inline-flex items-center gap-1 min-w-0">
                  {isVoting && <Loader2 className="w-3 h-3 animate-spin text-[#FF6B00] shrink-0" />}
                  {isWinner ? (
                    <Trophy className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  ) : isPicked ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                  ) : null}
                  <span className="truncate">{opt.label}</span>
                </span>
                {showResults && (
                  <span
                    className={`font-mono text-[11px] font-bold tabular-nums shrink-0 ${
                      isWinner
                        ? isDarkArena
                          ? 'text-emerald-300'
                          : 'text-emerald-800'
                        : isDarkArena
                        ? 'text-slate-100'
                        : 'text-slate-700'
                    }`}
                  >
                    {pct}%
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {poll?.correctOptionId && userVotedId && (
        <p
          className={`text-[11px] font-semibold ${
            userVotedId === poll.correctOptionId
              ? isDarkArena
                ? 'text-emerald-300'
                : 'text-emerald-700'
              : isDarkArena
              ? 'text-slate-400'
              : 'text-slate-600'
          }`}
        >
          {userVotedId === poll.correctOptionId
            ? 'Spot on! Your prediction matched the winner.'
            : 'Match result decided — better luck on the next call.'}
        </p>
      )}

      {authRequiredPrompt && (
        <div
          className={`flex items-center justify-between gap-2 text-[11px] pt-0.5 ${
            isDarkArena ? 'text-slate-300' : 'text-slate-600'
          }`}
        >
          <span>Sign in to lock in your prediction</span>
          <Link
            to={`/login?next=${encodeURIComponent(`/live/${stream.id}`)}`}
            onClick={(e) => e.stopPropagation()}
            className="font-bold text-[#FF6B00] hover:underline shrink-0"
          >
            Sign In →
          </Link>
        </div>
      )}

      {errorMsg && (
        <p className={`text-[11px] ${isDarkArena ? 'text-red-300' : 'text-red-600'}`}>
          {errorMsg}
        </p>
      )}
    </div>
  );
}
