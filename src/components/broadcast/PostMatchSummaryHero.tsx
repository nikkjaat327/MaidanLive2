import { useMemo, useState } from 'react';
import { Award, Clock, Play, Share2, Sparkles, Trophy } from 'lucide-react';
import type {
  MatchHighlightData,
  NormalizedBroadcast,
  ScoreHistoryItem,
} from '../../types/index.ts';
import { TeamAvatar } from '../common/TeamAvatar.tsx';
import { ShareCardModal } from '../common/ShareCardModal.tsx';
import { buildMatchUrl } from '../../utils/shareUrl.ts';
import { formatTimestamp } from '../scoreboard/MatchHighlightsManager.tsx';

interface PostMatchSummaryHeroProps {
  broadcast: NormalizedBroadcast;
  highlights: MatchHighlightData[];
  history: ScoreHistoryItem[];
  topScorerName?: string;
  topScorerSummary?: string;
  onJumpHighlight?: (seconds: number) => void;
  onWatchReplay?: () => void;
}

export function PostMatchSummaryHero({
  broadcast,
  highlights,
  history,
  topScorerName,
  topScorerSummary,
  onJumpHighlight,
  onWatchReplay,
}: PostMatchSummaryHeroProps) {
  const [shareCardOpen, setShareCardOpen] = useState(false);

  const isCompletedOrEnded =
    broadcast.status === 'ENDED' || Boolean(broadcast.resultDeclared);

  const keyMilestones = useMemo(() => {
    if (!isCompletedOrEnded || highlights.length > 0) return [];
    return history
      .filter((h) => {
        if (h.reverted) return false;
        const txt = `${h.eventType || ''} ${h.action || ''}`.toUpperCase();
        return (
          txt.includes('6') ||
          txt.includes('SIX') ||
          txt.includes('WICKET') ||
          txt.includes('SUPER RAID') ||
          txt.includes('ALL OUT') ||
          txt.includes('GOAL') ||
          txt.includes('SET WON')
        );
      })
      .slice(0, 5);
  }, [isCompletedOrEnded, highlights.length, history]);

  if (!isCompletedOrEnded) return null;

  const mvpDisplay = broadcast.mvpName || topScorerName;
  const resultHeadline =
    broadcast.resultBannerText ||
    (broadcast.winnerName ? `${broadcast.winnerName} Won the Match` : 'Match Concluded');

  return (
    <>
    <section
      aria-label="Post-Match Summary"
      className="rounded-xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 border border-amber-500/35 p-4 sm:p-5 text-white shadow-xl space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-amber-400/15 border border-amber-400/35 text-amber-300 text-[11px] font-bold uppercase tracking-wider">
            <Trophy className="w-3.5 h-3.5" />
            <span>Final Match Summary</span>
          </div>
          <h2 className="font-display text-base sm:text-xl font-extrabold text-white">
            {resultHeadline}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShareCardOpen(true)}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white cursor-pointer transition-colors"
          >
            <Share2 className="w-3.5 h-3.5 text-amber-300" />
            <span>Share Result Card</span>
          </button>

          {broadcast.replayPublished && onWatchReplay && (
            <button
              type="button"
              onClick={onWatchReplay}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#EA580C] hover:bg-orange-600 text-xs font-bold text-white cursor-pointer transition-colors"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Watch Full Replay</span>
            </button>
          )}
        </div>
      </div>

      {/* Final Score Card Comparison */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {[broadcast.teamA, broadcast.teamB].map((tm, idx) => {
          const isWinner =
            Boolean(broadcast.winnerName) &&
            tm.name.trim().toLowerCase() === broadcast.winnerName.trim().toLowerCase();
          return (
            <div
              key={tm.id || tm.name || idx}
              className={`rounded-lg border px-3.5 py-2.5 flex items-center justify-between gap-3 ${
                isWinner
                  ? 'bg-emerald-950/40 border-emerald-400/50'
                  : 'bg-slate-900/70 border-slate-800'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <TeamAvatar name={tm.name} logoUrl={tm.logoUrl} size="sm" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">
                    {tm.name}
                    {isWinner && (
                      <span className="ml-1.5 text-[10px] font-extrabold text-emerald-300 uppercase">
                        Winner
                      </span>
                    )}
                  </p>
                  {tm.secondaryText && (
                    <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                      {tm.secondaryText}
                    </p>
                  )}
                </div>
              </div>
              <span className="font-mono tabular-nums text-lg sm:text-xl font-extrabold text-white shrink-0">
                {tm.primaryText}
              </span>
            </div>
          );
        })}
      </div>

      {/* MVP Spotlight + Highlight Chapters */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
        {mvpDisplay && (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/30 text-xs">
            <Award className="w-4 h-4 text-amber-400 shrink-0" />
            <div>
              <span className="text-amber-300 font-bold uppercase text-[10px] tracking-wider block leading-tight">
                Player of the Match
              </span>
              <span className="font-semibold text-white">
                {mvpDisplay}
                {topScorerSummary ? ` · ${topScorerSummary}` : ''}
              </span>
            </div>
          </div>
        )}

        {highlights.length > 0 && onJumpHighlight ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-[#EA580C]" />
              <span>Chapters</span>
            </span>
            {highlights.slice(0, 6).map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => onJumpHighlight(h.videoTimestampSeconds)}
                className="min-h-[32px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-[#EA580C] border border-white/15 text-[11px] font-semibold text-white transition cursor-pointer"
              >
                <Clock className="w-3 h-3 text-orange-300" />
                <span className="font-mono">{formatTimestamp(h.videoTimestampSeconds)}</span>
                <span className="truncate max-w-[110px]">{h.eventType}</span>
              </button>
            ))}
          </div>
        ) : (
          keyMilestones.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                <Sparkles className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>Key Moments</span>
              </span>
              {keyMilestones.map((m) => (
                <span
                  key={m._id}
                  className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] text-slate-200 truncate max-w-[180px]"
                >
                  {m.action}
                </span>
              ))}
            </div>
          )
        )}
      </div>
    </section>

    <ShareCardModal
      open={shareCardOpen}
      onClose={() => setShareCardOpen(false)}
      card={{
        type: 'MATCH_RESULT',
        title: broadcast.title,
        sport: broadcast.sport,
        tournamentName: broadcast.tournamentName || undefined,
        resultText: resultHeadline,
        winnerName: broadcast.winnerName || undefined,
        mvpName: mvpDisplay || undefined,
        teamAName: broadcast.teamA.name,
        teamBName: broadcast.teamB.name,
        teamAScore: broadcast.teamA.primaryText,
        teamBScore: broadcast.teamB.primaryText,
        teamASecondary: broadcast.teamA.secondaryText || undefined,
        teamBSecondary: broadcast.teamB.secondaryText || undefined,
        teamALogo: broadcast.teamA.logoUrl || undefined,
        teamBLogo: broadcast.teamB.logoUrl || undefined,
        shareUrl: buildMatchUrl(broadcast.id),
      }}
    />
    </>
  );
}
