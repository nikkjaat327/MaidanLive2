import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightLeft, Radio } from 'lucide-react';
import type { LiveStreamData } from '../../types/index.ts';
import { liveStreamService } from '../../services/liveStream/liveStreamService.ts';
import { getSocketClient, retainFeedRoom } from '../../services/socket/socketClient.ts';
import { formatCricketOvers } from '../../utils/cricketScoring.ts';

interface LiveMatchesQuickStripProps {
  currentMatchId: string;
  onOpenModal?: () => void;
}

function compactScoreLabel(m: LiveStreamData): string {
  const sc = m.score;
  if (!sc) return 'LIVE';
  if (sc.sportType === 'Cricket' && sc.sportSpecificDetails) {
    const d = sc.sportSpecificDetails;
    const isB = d.battingTeam === 'B';
    const runs = isB ? d.teamBRuns ?? sc.teamBScore : d.teamARuns ?? sc.teamAScore;
    const wkts = isB ? d.teamBWickets ?? 0 : d.teamAWickets ?? 0;
    const balls = isB ? d.teamBBalls ?? 0 : d.teamABalls ?? 0;
    return `${runs}/${wkts} (${formatCricketOvers(balls)})`;
  }
  return `${sc.teamAScore}-${sc.teamBScore}`;
}

export function LiveMatchesQuickStrip({
  currentMatchId,
  onOpenModal,
}: LiveMatchesQuickStripProps) {
  const [liveMatches, setLiveMatches] = useState<LiveStreamData[]>([]);

  const loadLive = useCallback(async () => {
    try {
      const list = await liveStreamService.listStreams();
      setLiveMatches(
        list.filter((item) => item.status === 'LIVE' && (item.id || item._id) !== currentMatchId)
      );
    } catch {
      // Non-blocking quick strip
    }
  }, [currentMatchId]);

  useEffect(() => {
    loadLive();
    const socket = getSocketClient();
    const releaseFeed = retainFeedRoom();

    const onRefresh = () => {
      void loadLive();
    };
    const onScoreUpdated = (payload: any) => {
      const id = payload?.streamId || payload?.liveStreamId;
      if (!id) return;
      setLiveMatches((prev) =>
        prev.map((m) =>
          (m.id || m._id) === id ? { ...m, score: payload.score ?? payload } : m
        )
      );
    };

    socket.on('live:started', onRefresh);
    socket.on('live:ended', onRefresh);
    socket.on('live:deleted', onRefresh);
    socket.on('live:score_updated', onScoreUpdated);
    return () => {
      releaseFeed();
      socket.off('live:started', onRefresh);
      socket.off('live:ended', onRefresh);
      socket.off('live:deleted', onRefresh);
      socket.off('live:score_updated', onScoreUpdated);
    };
  }, [loadLive]);

  if (liveMatches.length === 0) return null;

  return (
    <div
      data-live-quick-strip="true"
      className="rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 flex items-center gap-2 overflow-x-auto text-xs text-white"
    >
      <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-red-400 shrink-0 pr-1">
        <Radio className="w-3.5 h-3.5 animate-pulse" />
        <span>Live Courts</span>
      </div>
      <div className="flex items-center gap-2">
        {liveMatches.slice(0, 6).map((m) => {
          const mid = m.id || m._id || '';
          const title = `${m.teamAName || 'A'} vs ${m.teamBName || 'B'}`;
          return (
            <Link
              key={mid}
              to={`/live/${mid}`}
              className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-950/90 hover:bg-slate-800 border border-slate-700/80 hover:border-[#EA580C]/70 transition whitespace-nowrap shrink-0"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
              <span className="font-semibold text-white max-w-[140px] truncate">{title}</span>
              <span className="font-mono tabular-nums text-[11px] font-bold text-orange-300">
                {compactScoreLabel(m)}
              </span>
            </Link>
          );
        })}
        {onOpenModal && liveMatches.length > 4 && (
          <button
            type="button"
            onClick={onOpenModal}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-slate-200 whitespace-nowrap cursor-pointer"
          >
            <ArrowRightLeft className="w-3 h-3" />
            <span>All ({liveMatches.length})</span>
          </button>
        )}
      </div>
    </div>
  );
}
