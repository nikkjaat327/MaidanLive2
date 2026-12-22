import { memo, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, BellRing, Eye, Lock, ShieldAlert, Trophy } from 'lucide-react';
import { LiveStreamData } from '../../types/index.ts';
import { TeamAvatar } from '../common/TeamAvatar.tsx';
import { ImagePlaceholder } from '../common/ImagePlaceholder.tsx';
import { MatchStatusBadge } from '../common/MatchStatusBadge.tsx';
import { ShareButton } from '../common/ShareButton.tsx';
import { ShareCardPayload } from '../common/ShareCardModal.tsx';
import { MatchPredictionCard } from './MatchPredictionCard.tsx';
import { formatCricketOvers, getCricketCreaseSummary, computeCricketChaseState, normalizeCricketDetails } from '../../utils/cricketScoring.ts';
import { buildMatchUrl } from '../../utils/shareUrl.ts';
import { formatDistanceKm } from '../../utils/geoDistance.ts';
import { useMatchReminders, useSpoilerFreeMode } from '../../utils/viewerPreferences.ts';
import { resolveStreamThumbnailUrl } from '../../utils/youtube.ts';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';

interface StreamCardProps {
  stream: LiveStreamData;
  to?: string;
  onSelect?: () => void;
  useReplayThumbnail?: boolean;
  showShare?: boolean;
  distanceKm?: number | null;
}

export const StreamCard = memo(function StreamCard({
  stream,
  to,
  onSelect,
  useReplayThumbnail = false,
  showShare = true,
  distanceKm = null,
}: StreamCardProps) {
  const [scorePulseKey, setScorePulseKey] = useState(0);
  const [revealedSpoiler, setRevealedSpoiler] = useState(false);
  const prevScoreSigRef = useRef<string>('');
  const { spoilerFree } = useSpoilerFreeMode();
  const { isReminded, toggleReminder } = useMatchReminders();
  const { isDarkArena } = useCustomerTheme();

  const isReplay = useReplayThumbnail || Boolean(stream.replayPublished && stream.status === 'ENDED');
  const spoilerProtected =
    spoilerFree && !revealedSpoiler && (isReplay || stream.status === 'ENDED');
  const isUpcoming = stream.status === 'UPCOMING';
  const reminded = isReminded(stream.id);

  const thumbUrl = resolveStreamThumbnailUrl(stream, Boolean(useReplayThumbnail || isReplay));
  const isLocked = Boolean(stream.playbackLocked);

  const hasTeams = Boolean(stream.teamAName || stream.teamBName);
  const displayTitle =
    stream.matchTitle ||
    (stream.teamAName && stream.teamBName
      ? `${stream.teamAName} vs ${stream.teamBName}`
      : stream.teamAName || stream.teamBName || 'Live Sports Broadcast');

  const metaParts = [
    stream.gameName || null,
    stream.tournamentName || null,
    stream.location || null,
  ].filter(Boolean);

  const score = stream.score;
  const isCricket = score?.sportType === 'Cricket';
  const cricketDetails = isCricket ? score?.sportSpecificDetails : null;
  const cricketCrease =
    isCricket && cricketDetails
      ? getCricketCreaseSummary(
          cricketDetails,
          stream.teamAName || 'Team A',
          stream.teamBName || 'Team B'
        )
      : null;
  const hasCricketCrease = Boolean(
    cricketCrease &&
      (cricketCrease.batsman1 || cricketCrease.batsman2 || cricketCrease.bowler)
  );

  const teamAScoreText =
    isCricket && cricketDetails
      ? `${cricketDetails.teamARuns ?? score?.teamAScore ?? 0}/${cricketDetails.teamAWickets ?? 0}`
      : String(score?.teamAScore ?? 0);
  const teamBScoreText =
    isCricket && cricketDetails
      ? `${cricketDetails.teamBRuns ?? score?.teamBScore ?? 0}/${cricketDetails.teamBWickets ?? 0}`
      : String(score?.teamBScore ?? 0);
  const teamASec =
    isCricket && cricketDetails ? `${formatCricketOvers(cricketDetails.teamABalls ?? 0)} ov` : undefined;
  const teamBSec =
    isCricket && cricketDetails ? `${formatCricketOvers(cricketDetails.teamBBalls ?? 0)} ov` : undefined;

  const scoreSig = score ? `${teamAScoreText}|${teamBScoreText}` : '';
  useEffect(() => {
    if (!scoreSig) return;
    if (prevScoreSigRef.current && prevScoreSigRef.current !== scoreSig) {
      setScorePulseKey((k) => k + 1);
    }
    prevScoreSigRef.current = scoreSig;
  }, [scoreSig]);

  const canonicalUrl = buildMatchUrl(stream.id, useReplayThumbnail);
  const hasResult = Boolean(score?.resultStatus && score.resultStatus !== 'NOT_DECLARED');

  const shareCardPayload: ShareCardPayload = isReplay
    ? {
        type: 'REPLAY',
        title: displayTitle,
        sport: stream.gameName || 'Sports',
        tournamentName: stream.tournamentName || undefined,
        resultText: hasResult ? score?.resultDescription || score?.winnerTeamName : undefined,
        winnerName: score?.winnerTeamName || undefined,
        teamAName: stream.teamAName || 'Team A',
        teamBName: stream.teamBName || 'Team B',
        teamAScore: teamAScoreText,
        teamBScore: teamBScoreText,
        teamASecondary: teamASec,
        teamBSecondary: teamBSec,
        teamALogo: stream.teamALogo,
        teamBLogo: stream.teamBLogo,
        shareUrl: canonicalUrl,
      }
    : hasResult
      ? {
          type: 'MATCH_RESULT',
          title: displayTitle,
          sport: stream.gameName || 'Sports',
          tournamentName: stream.tournamentName || undefined,
          resultText: score?.resultDescription || score?.winnerTeamName || 'Match Completed',
          winnerName: score?.winnerTeamName || undefined,
          mvpName: score?.mvpPlayerName || undefined,
          teamAName: stream.teamAName || 'Team A',
          teamBName: stream.teamBName || 'Team B',
          teamAScore: teamAScoreText,
          teamBScore: teamBScoreText,
          teamASecondary: teamASec,
          teamBSecondary: teamBSec,
          teamALogo: stream.teamALogo,
          teamBLogo: stream.teamBLogo,
          shareUrl: canonicalUrl,
        }
      : stream.status === 'UPCOMING' && (!score || (score.teamAScore === 0 && score.teamBScore === 0))
        ? {
            type: 'UPCOMING_MATCH',
            title: displayTitle,
            sport: stream.gameName || 'Sports',
            tournamentName: stream.tournamentName || undefined,
            scheduledText: stream.matchDate ? new Date(stream.matchDate).toLocaleString() : 'Upcoming Fixture',
            venueName: stream.location || undefined,
            teamAName: stream.teamAName || 'Team A',
            teamBName: stream.teamBName || 'Team B',
            teamALogo: stream.teamALogo,
            teamBLogo: stream.teamBLogo,
            shareUrl: canonicalUrl,
          }
        : {
            type: 'LIVE_SCORE',
            title: displayTitle,
            sport: stream.gameName || 'Sports',
            tournamentName: stream.tournamentName || undefined,
            statusLabel: score?.matchStatus || stream.status || 'LIVE',
            teamAName: stream.teamAName || 'Team A',
            teamBName: stream.teamBName || 'Team B',
            teamAScore: teamAScoreText,
            teamBScore: teamBScoreText,
            teamASecondary: teamASec,
            teamBSecondary: teamBSec,
            teamALogo: stream.teamALogo,
            teamBLogo: stream.teamBLogo,
            venueName: stream.location || undefined,
            shareUrl: canonicalUrl,
          };

  let matchContextPill: string | null = null;
  if (!spoilerProtected && !hasResult && score) {
    if (isCricket && cricketDetails) {
      const chase = computeCricketChaseState(
        normalizeCricketDetails(cricketDetails),
        stream.teamAName || 'Team A',
        stream.teamBName || 'Team B'
      );
      if (chase.target > 0 && !chase.isMatchCompleted) {
        matchContextPill = `${chase.chaseSummaryText}${chase.rrr !== null ? ` · RRR ${chase.rrr}` : ''}`;
      } else if (chase.isInningsBreak) {
        matchContextPill = `Innings Break · Target ${chase.target}`;
      } else if (stream.status === 'LIVE') {
        matchContextPill = `CRR ${chase.crr} · ${cricketDetails.battingTeam === 'B' ? stream.teamBName || 'Team B' : stream.teamAName || 'Team A'} batting`;
      }
    } else if (score.sportType === 'Kabaddi' && score.sportSpecificDetails) {
      const kd = score.sportSpecificDetails;
      const halfLabel = kd.clock?.halfLabel || kd.half || '';
      const raiderSide =
        kd.activeRaidingTeam === 'A'
          ? stream.teamAName
          : kd.activeRaidingTeam === 'B'
            ? stream.teamBName
            : '';
      matchContextPill = [halfLabel, raiderSide ? `Raid: ${raiderSide}` : ''].filter(Boolean).join(' · ') || null;
    } else if (score.sportType === 'Football' && score.sportSpecificDetails) {
      const fd = score.sportSpecificDetails;
      const mins = String(fd.timerMinutes ?? 0).padStart(2, '0');
      const secs = String(fd.timerSeconds ?? 0).padStart(2, '0');
      matchContextPill = [fd.half || 'Live', `${mins}:${secs}`].filter(Boolean).join(' · ');
    } else if (score.sportType === 'Volleyball' && score.sportSpecificDetails) {
      const vd = score.sportSpecificDetails;
      matchContextPill = `Sets ${vd.teamASetsWon ?? 0}-${vd.teamBSetsWon ?? 0} · Set ${vd.currentSet ?? 1}/${vd.bestOfSets ?? 3}`;
    } else if (score.matchStatus && score.matchStatus !== 'Live') {
      matchContextPill = score.matchStatus;
    }
  }

  const showWatchingPill =
    typeof stream.activeViewers === 'number' && stream.viewerCountVisibility === 'public';

  const statusBorderClass =
    stream.status === 'LIVE'
      ? 'border-l-4 border-l-red-500'
      : stream.status === 'UPCOMING'
        ? 'border-l-4 border-l-amber-400'
        : '';

  const showPredictionCard =
    !useReplayThumbnail &&
    stream.status !== 'ENDED' &&
    Boolean(stream.teamAName && stream.teamBName) &&
    !spoilerProtected;

  const content = (
    <article className="group flex flex-col flex-1">
      <div className="relative aspect-video bg-[#111827] overflow-hidden">
        {isLocked ? (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-[#111827] text-slate-300">
            <span className="h-10 w-10 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center">
              <Lock className="w-4.5 h-4.5 text-[#EA580C]" />
            </span>
            <span className="text-[11px] font-semibold text-slate-300">
              Sign in as Player to watch
            </span>
          </div>
        ) : (
          <ImagePlaceholder
            src={thumbUrl}
            alt={displayTitle}
            variant="video"
            className="w-full h-full"
            imgClassName="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
        <div className="absolute top-3 left-3 flex items-center gap-2">
          {useReplayThumbnail ? (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded bg-slate-900/90 text-slate-100 text-[11px] font-bold uppercase tracking-wider border border-white/15">
              REPLAY
            </span>
          ) : (
            <MatchStatusBadge stream={stream} score={score} dark compact />
          )}
          {(stream.activeStreamingProvider || stream.streamingProvider) === 'mediamtx' &&
            stream.status === 'LIVE' && (
              <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-950/90 text-orange-300 text-[10px] font-bold uppercase tracking-wider">
                DIRECT
              </span>
            )}
        </div>
        {showWatchingPill && !showShare && (
          <div className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-slate-950/85 text-white font-mono text-[11px] font-semibold tabular-nums">
            {stream.activeViewers} watching
          </div>
        )}
        {score && !spoilerProtected && (
          <div
            key={scorePulseKey}
            className={`absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs font-mono tabular-nums ${
              scorePulseKey > 0 ? 'ml-score-pulse' : ''
            }`}
          >
            <span className="font-semibold truncate">
              {stream.teamAName || 'Team A'}:{' '}
              {isCricket && cricketDetails
                ? `${cricketDetails.teamARuns ?? score.teamAScore}/${cricketDetails.teamAWickets ?? 0} (${formatCricketOvers(cricketDetails.teamABalls ?? 0)})`
                : score.teamAScore}
            </span>
            <span className="font-semibold truncate ml-2">
              {stream.teamBName || 'Team B'}:{' '}
              {isCricket && cricketDetails
                ? `${cricketDetails.teamBRuns ?? score.teamBScore}/${cricketDetails.teamBWickets ?? 0} (${formatCricketOvers(cricketDetails.teamBBalls ?? 0)})`
                : score.teamBScore}
            </span>
          </div>
        )}
        {spoilerProtected && (
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white/90 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-orange-400" />
              <span>Spoiler-Free · Score hidden</span>
            </span>
          </div>
        )}
      </div>

      <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-2.5 sm:gap-3">
        <div>
          {(metaParts.length > 0 || distanceKm !== null) && (
            <div
              className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-xs mb-1.5 ${
                isDarkArena ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              {metaParts.map((part, idx) => (
                <span key={idx} className="inline-flex items-center gap-2">
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <span>{part}</span>
                </span>
              ))}
              {distanceKm !== null && (
                <span
                  className={`px-1.5 py-0.5 rounded border text-[10px] font-bold font-mono tabular-nums shrink-0 ${
                    isDarkArena
                      ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  }`}
                >
                  {formatDistanceKm(distanceKm)} away
                </span>
              )}
            </div>
          )}

          <h3
            className={`text-[15px] sm:text-base font-semibold leading-snug line-clamp-2 group-hover:text-[#FF6B00] transition-colors ${
              isDarkArena ? 'text-white' : 'text-slate-900'
            }`}
          >
            {displayTitle}
          </h3>

          {spoilerProtected ? (
            <div
              className={`mt-2 flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] ${
                isDarkArena
                  ? 'bg-white/5 border-white/10 text-slate-300'
                  : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              <span>Result &amp; final score masked</span>
              <span className="font-semibold text-[#FF6B00]">Tap Reveal</span>
            </div>
          ) : (
            <>
              {score?.resultStatus && score.resultStatus !== 'NOT_DECLARED' && (
                <div
                  className={`mt-2 inline-flex items-center gap-1.5 text-xs font-semibold ${
                    isDarkArena ? 'text-amber-300' : 'text-amber-800'
                  }`}
                >
                  <Trophy
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isDarkArena ? 'text-amber-400' : 'text-amber-600'
                    }`}
                  />
                  <span className="truncate">
                    {score.resultDescription || score.winnerTeamName}
                  </span>
                </div>
              )}
              {matchContextPill && (
                <div
                  className={`mt-2 px-2.5 py-1 rounded-md border text-[11px] font-semibold truncate ${
                    isDarkArena
                      ? 'bg-[#FF6B00]/15 border-[#FF6B00]/30 text-[#FF9B54]'
                      : 'bg-orange-50/90 border-orange-200/80 text-[#C2410C]'
                  }`}
                >
                  {matchContextPill}
                </div>
              )}
            </>
          )}

          {!spoilerProtected && hasCricketCrease && cricketCrease && (
            <div
              className={`mt-2.5 rounded-lg border px-2.5 py-1.5 text-[11px] space-y-1 ${
                isDarkArena
                  ? 'bg-white/5 border-white/10'
                  : 'bg-slate-50 border-slate-200/80'
              }`}
            >
              {(cricketCrease.batsman1 || cricketCrease.batsman2) && (
                <div
                  className={`flex flex-wrap items-center gap-x-2.5 gap-y-0.5 ${
                    isDarkArena ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider ${
                      isDarkArena ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    Bat
                  </span>
                  {cricketCrease.batsman1 && (
                    <span
                      className={`font-mono tabular-nums font-semibold ${
                        isDarkArena ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      <span className="font-sans text-[#FF6B00]">
                        {cricketCrease.batsman1.name}*
                      </span>{' '}
                      {cricketCrease.batsman1.runs} ({cricketCrease.batsman1.balls})
                    </span>
                  )}
                  {cricketCrease.batsman2 && (
                    <span
                      className={`font-mono tabular-nums ${
                        isDarkArena ? 'text-slate-300' : 'text-slate-700'
                      }`}
                    >
                      <span className="font-sans font-medium">
                        {cricketCrease.batsman2.name}
                      </span>{' '}
                      {cricketCrease.batsman2.runs} ({cricketCrease.batsman2.balls})
                    </span>
                  )}
                </div>
              )}
              {cricketCrease.bowler && (
                <div
                  className={`flex items-center justify-between gap-2 ${
                    isDarkArena ? 'text-slate-300' : 'text-slate-700'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                        isDarkArena ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      Bowl
                    </span>
                    <span
                      className={`font-medium truncate ${
                        isDarkArena ? 'text-slate-100' : 'text-slate-800'
                      }`}
                    >
                      {cricketCrease.bowler.name}
                    </span>
                  </span>
                  <span
                    className={`font-mono tabular-nums shrink-0 ${
                      isDarkArena ? 'text-slate-300' : 'text-slate-700'
                    }`}
                  >
                    {cricketCrease.bowler.overs}-{cricketCrease.bowler.maidens}-
                    {cricketCrease.bowler.runsConceded}-{cricketCrease.bowler.wickets}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {hasTeams && (
          <div
            className={`flex items-center justify-between gap-2 pt-2 border-t ${
              isDarkArena ? 'border-white/10' : 'border-slate-100'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {stream.teamAName && (
                <>
                  <TeamAvatar name={stream.teamAName} logoUrl={stream.teamALogo} size="sm" />
                  <span
                    className={`text-xs font-medium truncate ${
                      isDarkArena ? 'text-slate-200' : 'text-slate-700'
                    }`}
                  >
                    {stream.teamAName}
                  </span>
                </>
              )}
            </div>
            {stream.teamAName && stream.teamBName && (
              <span
                className={`text-xs font-medium shrink-0 ${
                  isDarkArena ? 'text-slate-500' : 'text-slate-400'
                }`}
              >
                vs
              </span>
            )}
            <div className="flex items-center gap-2 min-w-0 justify-end">
              {stream.teamBName && (
                <>
                  <span
                    className={`text-xs font-medium truncate ${
                      isDarkArena ? 'text-slate-200' : 'text-slate-700'
                    }`}
                  >
                    {stream.teamBName}
                  </span>
                  <TeamAvatar name={stream.teamBName} logoUrl={stream.teamBLogo} size="sm" />
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </article>
  );

  const shareOverlay =
    showShare || isUpcoming || spoilerProtected ? (
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
        {showWatchingPill && (
          <span className="pointer-events-none px-2 py-0.5 rounded-md bg-slate-950/85 text-white font-mono text-[11px] font-semibold tabular-nums">
            {stream.activeViewers} watching
          </span>
        )}
        {spoilerProtected && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setRevealedSpoiler(true);
            }}
            aria-label="Reveal hidden score"
            title="Reveal final score for this match"
            className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950/92 hover:bg-slate-900 border border-white/20 text-white text-[11px] font-semibold"
          >
            <Eye className="w-3.5 h-3.5 text-orange-400" />
            <span>Reveal</span>
          </button>
        )}
        {isUpcoming && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              void toggleReminder(stream);
            }}
            aria-pressed={reminded}
            aria-label={reminded ? 'Remove match start reminder' : 'Set match start reminder'}
            title={reminded ? 'Match alert active' : 'Notify me when match starts'}
            className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
              reminded
                ? 'bg-[#EA580C] border-orange-400 text-white'
                : 'bg-slate-950/90 hover:bg-slate-900 border-white/20 text-white'
            }`}
          >
            {reminded ? <BellRing className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{reminded ? 'Alert On' : 'Remind'}</span>
          </button>
        )}
        {showShare && !spoilerProtected && (
          <ShareButton
            variant="card-icon"
            title={displayTitle}
            text={`${stream.gameName || 'Sports'} on MaidanLive`}
            url={canonicalUrl}
            shareCard={shareCardPayload}
          />
        )}
      </div>
    ) : null;

  const cardShellClass = `relative h-full border rounded-xl overflow-hidden transition-colors flex flex-col ${
    isDarkArena
      ? 'bg-[#121927] border-white/10 hover:border-white/20'
      : 'bg-white border-slate-200 hover:border-slate-300'
  } ${statusBorderClass}`;

  if (to) {
    return (
      <div className={cardShellClass}>
        <Link
          to={to}
          className="flex flex-col flex-1 focus-visible:outline-2 focus-visible:outline-emerald-600"
        >
          {content}
        </Link>
        {showPredictionCard && <MatchPredictionCard stream={stream} compact />}
        {shareOverlay}
      </div>
    );
  }

  if (onSelect) {
    return (
      <div className={cardShellClass}>
        <button
          type="button"
          onClick={onSelect}
          className="flex flex-col flex-1 w-full text-left focus-visible:outline-2 focus-visible:outline-emerald-600"
        >
          {content}
        </button>
        {showPredictionCard && <MatchPredictionCard stream={stream} compact />}
        {shareOverlay}
      </div>
    );
  }

  return (
    <div className={cardShellClass}>
      {content}
      {showPredictionCard && <MatchPredictionCard stream={stream} compact />}
      {shareOverlay}
    </div>
  );
});
