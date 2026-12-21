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
          to={liveNow.length === 0 && fallbackHighlightCards.length > 0 ? '/replays' : '/live'}
          className="inline-flex items-center gap-1 min-h-[36px] text-xs sm:text-sm font-semibold text-[#FF6B00] hover:underline whitespace-nowrap"
        >
          <span>{t('home.seeAll', 'See All')}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {loading ? (
        <div className="flex gap-3 overflow-x-auto no-scrollbar">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={`w-[58vw] min-w-[205px] max-w-[248px] md:w-full md:max-w-none shrink-0 aspect-[16/11] rounded-2xl animate-pulse ${
                isDarkArena ? 'bg-[#121927]' : 'bg-slate-200/70'
              }`}
            />
          ))}
        </div>
      ) : !isOnline && streamsCount === 0 ? (
        <OfflineState onRetry={onRetry} />
      ) : error && streamsCount === 0 ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : liveNow.length > 0 ? (
        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 md:grid md:grid-cols-3 lg:grid-cols-4 md:gap-3 md:overflow-visible">
          {liveNow.map(({ item: stream }) => {
            const thumbUrl = resolveStreamThumbnailUrl(stream, false);
            const cardTitle =
              stream.tournamentName ||
              stream.matchTitle ||
              `${stream.teamAName || 'Team A'} vs ${stream.teamBName || 'Team B'}`;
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
                className="w-[62vw] min-w-[214px] max-w-[260px] md:w-auto md:max-w-none shrink-0 rounded-2xl overflow-hidden bg-[#121927] border border-white/10 relative aspect-[16/11] shadow-sm group block"
              >
                <ImagePlaceholder
                  src={thumbUrl}
                  alt={cardTitle}
                  variant="video"
                  className="w-full h-full"
                  imgClassName="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080C16]/95 via-[#080C16]/45 to-[#080C16]/20" />

                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="px-2 py-0.5 rounded-md bg-[#EF4444] text-white text-[10px] font-bold uppercase tracking-wider shrink-0">
                      {t('broadcast.live', 'LIVE')}
                    </span>
                    {showViewers && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/70 text-white font-mono text-[10px] font-semibold tabular-nums">
                        <Eye className="w-2.5 h-2.5 text-slate-200" />
                        <span>{formatCompactCount(stream.activeViewers)}</span>
                      </span>
                    )}
                  </div>
                  <span className="w-8 h-8 rounded-full bg-black/55 border border-white/80 text-white flex items-center justify-center shrink-0 group-hover:bg-[#FF6B00] group-hover:border-[#FF6B00] transition-colors">
                    <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                  </span>
                </div>

                <div className="absolute bottom-2.5 left-2.5 right-2.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <p className="text-xs font-bold text-white truncate leading-tight">
                      {cardTitle}
                    </p>
                    <span className="inline-flex items-center gap-1 text-[10px] text-slate-300 shrink-0">
                      {renderCardSportGlyph(stream.gameName)}
                    </span>
                  </div>

                  <div className="bg-[#0B111D]/88 backdrop-blur-xs border border-white/10 rounded-xl px-2.5 py-1.5 grid grid-cols-[1fr_auto_1fr] items-center gap-1.5">
                    <div className="min-w-0">
                      <p className="text-[10px] text-slate-300 truncate leading-tight">
                        {stream.teamAName || 'Team A'}
                      </p>
                      <p className="font-mono tabular-nums text-[11px] font-extrabold text-white truncate leading-tight">
                        {scoreParts.teamAText}
                        {scoreParts.teamASub && (
                          <span className="ml-1 font-sans font-normal text-[9px] text-slate-400">
                            {scoreParts.teamASub}
                          </span>
                        )}
                      </p>
                    </div>
                    <span className="h-5 w-px bg-white/15 shrink-0" aria-hidden="true" />
                    <div className="min-w-0 text-right">
                      <p className="text-[10px] text-slate-300 truncate leading-tight">
                        {stream.teamBName || 'Team B'}
                      </p>
                      <p className="font-mono tabular-nums text-[11px] font-extrabold text-white truncate leading-tight">
                        {scoreParts.teamBText}
                        {scoreParts.teamBSub && (
                          <span className="ml-1 font-sans font-normal text-[9px] text-slate-400">
                            {scoreParts.teamBSub}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : fallbackHighlightCards.length > 0 ? (
        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 md:grid md:grid-cols-3 lg:grid-cols-4 md:gap-3 md:overflow-visible">
          {fallbackHighlightCards.map((stream) => {
            const thumbUrl = resolveStreamThumbnailUrl(stream, true);
            const cardTitle =
              stream.matchTitle ||
              stream.tournamentName ||
              `${stream.teamAName || 'Team A'} vs ${stream.teamBName || 'Team B'}`;
            const scoreParts = stream.score && !spoilerFree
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
                className="w-[58vw] min-w-[205px] max-w-[248px] md:w-auto md:max-w-none shrink-0 rounded-2xl overflow-hidden bg-[#121927] border border-white/10 relative aspect-[16/10] shadow-sm group block"
              >
                <ImagePlaceholder
                  src={thumbUrl}
                  alt={cardTitle}
                  variant="video"
                  className="w-full h-full"
                  imgClassName="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080C16]/95 via-[#080C16]/40 to-[#080C16]/20" />

                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-md bg-[#FF6B00] text-white text-[10px] font-bold uppercase tracking-wider">
                    {t('home.highlightBadge', 'HIGHLIGHT')}
                  </span>
                  {views > 0 && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/70 text-white font-mono text-[10px] font-semibold tabular-nums">
                      <Eye className="w-2.5 h-2.5 text-slate-200" />
                      <span>{formatCompactCount(views)}</span>
                    </span>
                  )}
                </div>

                <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate leading-tight">
                      {cardTitle}
                    </p>
                    <p className="text-[11px] text-slate-200 truncate mt-0.5 inline-flex items-center gap-1 max-w-full font-mono tabular-nums">
                      {renderCardSportGlyph(stream.gameName)}
                      <span className="truncate font-sans">
                        {spoilerFree && stream.score ? (
                          <span className="inline-flex items-center gap-1 text-orange-200">
                            <EyeOff className="w-3 h-3 shrink-0" />
                            <span>{t('home.scoreHidden', 'Score Hidden')}</span>
                          </span>
                        ) : scoreParts ? (
                          <span className="font-mono">
                            {stream.teamAName || 'A'} {scoreParts.teamAText} -{' '}
                            {scoreParts.teamBText} {stream.teamBName || 'B'}
                          </span>
                        ) : (
                          getSportLabel(stream.gameName, t) || t('home.matchHighlights', 'Match Highlights')
                        )}
                      </span>
                    </p>
                  </div>
                  <span className="w-8 h-8 rounded-full bg-black/55 border border-white/80 text-white flex items-center justify-center shrink-0 group-hover:bg-[#FF6B00] group-hover:border-[#FF6B00] transition-colors">
                    <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                  </span>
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
