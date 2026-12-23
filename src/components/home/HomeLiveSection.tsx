import { memo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Film, Play, Radio } from 'lucide-react';
import { LiveStreamData } from '../../types/index.ts';
import { resolveStreamThumbnailUrl } from '../../utils/youtube.ts';
import { ImagePlaceholder } from '../common/ImagePlaceholder.tsx';
import { ErrorState } from '../common/ErrorState.tsx';
import { OfflineState } from '../common/OfflineState.tsx';
import {
  formatCompactCount,
  getHeroScoreParts,
  getSportLabel,
  renderCardSportGlyph,
} from './homeHelpers.tsx';

interface RankedStreamItem {
  item: LiveStreamData;
  distanceKm: number | null;
}

interface HomeLiveSectionProps {
  loading: boolean;
  isOnline: boolean;
  streamsCount: number;
  error: string | null;
  liveNow: RankedStreamItem[];
  fallbackHighlightCards: LiveStreamData[];
  selectedSport: string;
  spoilerFree: boolean;
  isDarkArena: boolean;
  onRetry: () => void;
  onClearSport: () => void;
  t: (key: string, fallback?: string) => string;
}

export const HomeLiveSection = memo(function HomeLiveSection({
  loading,
  isOnline,
  streamsCount,
  error,
  liveNow,
  fallbackHighlightCards,
  selectedSport,
  spoilerFree,
  isDarkArena,
  onRetry,
  onClearSport,
  t,
}: HomeLiveSectionProps) {
  const showHighlightsHeading =
    liveNow.length === 0 && (fallbackHighlightCards.length > 0 || selectedSport !== 'ALL');

  return (
    <section aria-labelledby="live-now-heading" className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2
          id="live-now-heading"
          className={`font-display text-[17px] sm:text-xl font-extrabold tracking-tight inline-flex items-center gap-2 ${
            isDarkArena ? 'text-white' : 'text-slate-900'
          }`}
        >
          {showHighlightsHeading ? (
            <>
              <Film className="w-[18px] h-[18px] text-[#FF6B00] shrink-0" />
              <span>{t('home.matchHighlights', 'Match Highlights')}</span>
            </>
          ) : (
            <>
              <Radio className="w-[18px] h-[18px] text-[#EF4444] shrink-0" />
              <span>{t('home.liveNow', 'Live Now')}</span>
            </>
          )}
        </h2>
        <Link
          to={
            liveNow.length === 0 && fallbackHighlightCards.length > 0
              ? '/replays?tab=highlights'
              : '/live?view=live'
          }
          className="inline-flex items-center gap-1 min-h-[36px] text-xs sm:text-sm font-semibold text-[#FF6B00] hover:underline whitespace-nowrap"
        >
          <span>{t('home.seeAll', 'See All')}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {loading ? (
        <div className="flex gap-3 overflow-x-auto no-scrollbar md:grid md:grid-cols-2 xl:grid-cols-3 md:gap-3.5 md:overflow-visible">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={`w-[86vw] max-w-[360px] md:w-full md:max-w-none shrink-0 h-[116px] sm:h-[128px] rounded-2xl animate-pulse ${
                isDarkArena ? 'bg-[#121927]' : 'bg-slate-200/75'
              }`}
            />
          ))}
        </div>
      ) : !isOnline && streamsCount === 0 ? (
        <OfflineState onRetry={onRetry} />
      ) : error && streamsCount === 0 ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : liveNow.length > 0 ? (
        <div
          className={
            liveNow.length === 1
              ? 'w-full'
              : 'flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1 -mx-3 px-3 sm:mx-0 sm:px-0 md:grid md:grid-cols-2 xl:grid-cols-3 md:gap-3.5 md:overflow-visible'
          }
        >
          {liveNow.map(({ item: stream }) => {
            const thumbUrl = resolveStreamThumbnailUrl(stream, false);
            const sportLabel = getSportLabel(stream.gameName, t);
            const cardTitle =
              stream.matchTitle ||
              `${stream.teamAName || 'Team A'} vs ${stream.teamBName || 'Team B'}`;
            const fullTitle =
              sportLabel && !cardTitle.toLowerCase().includes(sportLabel.toLowerCase())
                ? `${cardTitle} · ${sportLabel}`
                : cardTitle;
            const scoreParts = getHeroScoreParts(stream, {
              yetToBatLabel: t('home.yetToBat', 'Yet to bat'),
            });
            const showViewers =
              typeof stream.activeViewers === 'number' &&
              stream.viewerCountVisibility === 'public';

            return (
              <Link
                key={stream.id}
                to={`/live/${stream.id}`}
                className={`${
                  liveNow.length === 1
                    ? 'w-full'
                    : 'w-[86vw] max-w-[360px] md:w-full md:max-w-none shrink-0 snap-start'
                } h-[118px] sm:h-[132px] rounded-2xl overflow-hidden flex border shadow-sm group transition-colors ${
                  isDarkArena
                    ? 'bg-[#141D2E] border-white/10 hover:border-[#FF6B00]/50'
                    : 'bg-[#141D2E] border-slate-900/10 hover:border-[#FF6B00]/60'
                }`}
              >
                {/* Left Thumbnail */}
                <div className="relative w-[44%] sm:w-[45%] h-full shrink-0 overflow-hidden bg-slate-900">
                  <ImagePlaceholder
                    src={thumbUrl}
                    alt={fullTitle}
                    variant="video"
                    className="w-full h-full"
                    imgClassName="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-black/25" />

                  <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#DC2626] text-white text-[9px] font-extrabold uppercase tracking-wider shadow-xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    <span>{t('broadcast.live', 'LIVE')}</span>
                  </span>

                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="w-9 h-9 rounded-full bg-white/90 text-[#0F172A] flex items-center justify-center shadow-md group-hover:bg-[#FF6B00] group-hover:text-white transition-colors">
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </span>
                  </span>

                  <span className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-black/75 text-white font-mono text-[10px] font-bold tabular-nums leading-none">
                    {scoreParts.teamAText} - {scoreParts.teamBText}
                  </span>
                </div>

                {/* Right Dark Info Panel */}
                <div className="flex-1 min-w-0 p-3 sm:p-3.5 flex flex-col justify-between bg-[#141D2E] text-white">
                  <div className="space-y-1 min-w-0">
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#F87171]">
                      {t('broadcast.live', 'LIVE')}
                    </p>
                    <p className="text-[13px] sm:text-sm font-bold leading-snug text-white line-clamp-2">
                      {fullTitle}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300/90">
                    {showViewers ? (
                      <span className="inline-flex items-center gap-1 font-medium tabular-nums truncate">
                        <Eye className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>
                          {formatCompactCount(stream.activeViewers)}{' '}
                          {t('broadcast.viewers', 'watching')}
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 truncate">
                        {renderCardSportGlyph(stream.gameName)}
                        <span className="truncate">{stream.tournamentName || sportLabel}</span>
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : fallbackHighlightCards.length > 0 ? (
        <div
          className={
            fallbackHighlightCards.length === 1
              ? 'w-full'
              : 'flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1 -mx-3 px-3 sm:mx-0 sm:px-0 md:grid md:grid-cols-2 xl:grid-cols-3 md:gap-3.5 md:overflow-visible'
          }
        >
          {fallbackHighlightCards.map((stream) => {
            const thumbUrl = resolveStreamThumbnailUrl(stream, true);
            const sportLabel = getSportLabel(stream.gameName, t);
            const cardTitle =
              stream.matchTitle ||
              stream.tournamentName ||
              `${stream.teamAName || 'Team A'} vs ${stream.teamBName || 'Team B'}`;
            const fullTitle =
              sportLabel && !cardTitle.toLowerCase().includes(sportLabel.toLowerCase())
                ? `${cardTitle} · ${sportLabel}`
                : cardTitle;
            const scoreParts =
              stream.score && !spoilerFree
                ? getHeroScoreParts(stream, { yetToBatLabel: t('home.yetToBat', 'Yet to bat') })
                : null;
            const views = stream.replayViewsCount ?? stream.totalViewsCount ?? 0;
            const targetUrl =
              stream.replayVideoId || stream.replayPublished
                ? `/live/${stream.id}?mode=replay`
                : `/live/${stream.id}`;

            return (
              <Link
                key={`live-fallback-${stream.id}`}
                to={targetUrl}
                className={`${
                  fallbackHighlightCards.length === 1
                    ? 'w-full'
                    : 'w-[86vw] max-w-[360px] md:w-full md:max-w-none shrink-0 snap-start'
                } h-[118px] sm:h-[132px] rounded-2xl overflow-hidden flex border shadow-sm group transition-colors ${
                  isDarkArena
                    ? 'bg-[#141D2E] border-white/10 hover:border-[#FF6B00]/50'
                    : 'bg-[#141D2E] border-slate-900/10 hover:border-[#FF6B00]/60'
                }`}
              >
                {/* Left Thumbnail */}
                <div className="relative w-[44%] sm:w-[45%] h-full shrink-0 overflow-hidden bg-slate-900">
                  <ImagePlaceholder
                    src={thumbUrl}
                    alt={fullTitle}
                    variant="video"
                    className="w-full h-full"
                    imgClassName="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-black/25" />

                  <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-[#EA580C] text-white text-[9px] font-extrabold uppercase tracking-wider shadow-xs">
                    {t('home.highlightBadge', 'HIGHLIGHT')}
                  </span>

                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="w-9 h-9 rounded-full bg-white/90 text-[#0F172A] flex items-center justify-center shadow-md group-hover:bg-[#FF6B00] group-hover:text-white transition-colors">
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </span>
                  </span>

                  <span className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-black/75 text-white font-mono text-[10px] font-bold tabular-nums leading-none">
                    {spoilerFree && stream.score ? (
                      <span className="inline-flex items-center gap-0.5 font-sans">
                        <EyeOff className="w-2.5 h-2.5" />
                      </span>
                    ) : scoreParts ? (
                      `${scoreParts.teamAText} - ${scoreParts.teamBText}`
                    ) : (
                      t('home.replayShort', 'REPLAY')
                    )}
                  </span>
                </div>

                {/* Right Dark Info Panel */}
                <div className="flex-1 min-w-0 p-3 sm:p-3.5 flex flex-col justify-between bg-[#141D2E] text-white">
                  <div className="space-y-1 min-w-0">
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#FF8C38]">
                      {t('home.highlightBadge', 'HIGHLIGHT')}
                    </p>
                    <p className="text-[13px] sm:text-sm font-bold leading-snug text-white line-clamp-2">
                      {fullTitle}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300/90">
                    {views > 0 ? (
                      <span className="font-medium tabular-nums truncate">
                        {formatCompactCount(views)} {t('home.views', 'views')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 truncate">
                        {renderCardSportGlyph(stream.gameName)}
                        <span className="truncate">
                          {stream.tournamentName || sportLabel || t('home.matchHighlights', 'Match Highlights')}
                        </span>
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div
          className={`rounded-2xl p-5 border flex flex-wrap items-center justify-between gap-3 ${
            isDarkArena
              ? 'bg-[#121927] border-white/10 text-slate-100'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          <div className="space-y-0.5 max-w-md">
            <p className="text-sm font-bold">{t('home.noLiveTitle', 'No live matches right now')}</p>
            <p className={`text-xs ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
              {selectedSport !== 'ALL'
                ? t(
                    'home.noLiveSportDesc',
                    'No live matches or highlights for this sport right now. Clear the filter to see all action.',
                  )
                : t(
                    'home.noLiveDesc',
                    'Catch recent highlights or check back when the next match goes live.',
                  )}
            </p>
          </div>
          {selectedSport !== 'ALL' ? (
            <button
              type="button"
              onClick={onClearSport}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-bold shrink-0 cursor-pointer"
            >
              {t('common.allSports', 'All Sports')}
            </button>
          ) : (
            <Link
              to="/replays"
              className={`min-h-[42px] inline-flex items-center px-4 py-2 text-xs font-semibold rounded-xl shrink-0 ${
                isDarkArena
                  ? 'text-slate-100 bg-white/10 hover:bg-white/15'
                  : 'text-slate-700 bg-slate-100 hover:bg-slate-200'
              }`}
            >
              {t('home.browseReplays', 'Browse Replays')}
            </Link>
          )}
        </div>
      )}
    </section>
  );
});
