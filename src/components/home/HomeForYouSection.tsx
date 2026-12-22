import { memo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Play, PlaySquare, RefreshCw } from 'lucide-react';
import { LiveStreamData } from '../../types/index.ts';
import type { ReelItem } from '../../services/community/reelService.ts';
import { resolveStreamThumbnailUrl } from '../../utils/youtube.ts';
import { ImagePlaceholder } from '../common/ImagePlaceholder.tsx';
import { VideoThumbnail } from '../common/VideoThumbnail.tsx';
import { formatCompactCount, getSportLabel } from './homeHelpers.tsx';

interface HomeForYouSectionProps {
  reelsLoading: boolean;
  reelsError?: boolean;
  onRetryReels?: () => void;
  reelsList: ReelItem[];
  skillReels: ReelItem[];
  highlightStreams: LiveStreamData[];
  selectedSport: string;
  isDarkArena: boolean;
  onClearSport: () => void;
  t: (key: string, fallback?: string) => string;
}

export const HomeForYouSection = memo(function HomeForYouSection({
  reelsLoading,
  reelsError = false,
  onRetryReels,
  reelsList,
  skillReels,
  highlightStreams,
  selectedSport,
  isDarkArena,
  onClearSport,
  t,
}: HomeForYouSectionProps) {
  const [forYouTab, setForYouTab] = useState<'reels' | 'highlights' | 'skills'>('reels');

  const tabs: Array<{ id: 'reels' | 'highlights' | 'skills'; label: string }> = [
    { id: 'reels', label: t('home.reels', 'Reels') },
    { id: 'highlights', label: t('home.highlights', 'Highlights') },
    { id: 'skills', label: t('home.skills', 'Skills') },
  ];

  const renderEmptyCard = (
    title: string,
    description: string,
    actions: React.ReactNode,
  ) => (
    <div
      className={`rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 border ${
        isDarkArena
          ? 'bg-[#121927] border-white/10 text-slate-100'
          : 'bg-white border-slate-200 text-slate-900'
      }`}
    >
      <div className="space-y-0.5 max-w-md">
        <p className="text-sm font-bold">{title}</p>
        <p className={`text-xs ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
          {description}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
    </div>
  );

  return (
    <section id="for-you-section" aria-labelledby="for-you-heading" className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2
          id="for-you-heading"
          className={`font-display text-[17px] sm:text-xl font-extrabold tracking-tight inline-flex items-center gap-2 ${
            isDarkArena ? 'text-white' : 'text-slate-900'
          }`}
        >
          <PlaySquare className="w-[18px] h-[18px] text-[#EF4444] shrink-0" />
          <span>{t('home.forYou', 'For You')}</span>
        </h2>

        <div
          role="tablist"
          aria-label={t('home.forYou', 'For You')}
          className="flex items-center gap-4 text-xs sm:text-sm font-semibold"
        >
          {tabs.map((tab) => {
            const active = forYouTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setForYouTab(tab.id)}
                className={`min-h-[38px] pb-1 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? isDarkArena
                      ? 'border-[#FF6B00] text-white font-bold'
                      : 'border-[#FF6B00] text-slate-900 font-bold'
                    : isDarkArena
                    ? 'border-transparent text-slate-400 hover:text-slate-200'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {forYouTab === 'highlights' ? (
        highlightStreams.length === 0 ? (
          renderEmptyCard(
            t('home.noHighlightsTitle', 'No match highlights yet'),
            selectedSport !== 'ALL'
              ? t(
                  'home.noHighlightsSportDesc',
                  'No highlights found for this sport right now. Switch to Reels or clear the filter.',
                )
              : t(
                  'home.noHighlightsDesc',
                  'Published match replays and highlights appear here automatically. Try Reels meanwhile.',
                ),
            <>
              <button
                type="button"
                onClick={() => setForYouTab('reels')}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                  isDarkArena
                    ? 'bg-white/10 hover:bg-white/15 text-white'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                }`}
              >
                {t('home.switchToReels', 'Switch to Reels')}
              </button>
              {selectedSport !== 'ALL' ? (
                <button
                  type="button"
                  onClick={onClearSport}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-bold cursor-pointer"
                >
                  {t('common.allSports', 'All Sports')}
                </button>
              ) : (
                <Link
                  to="/replays"
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-bold inline-flex items-center gap-1"
                >
                  <span>{t('home.browseReplays', 'Browse Replays')}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </>,
          )
        ) : (
          <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {highlightStreams.map((stream) => {
              const thumb = resolveStreamThumbnailUrl(stream, true);
              const countVal = stream.replayViewsCount ?? stream.totalViewsCount ?? 0;
              return (
                <Link
                  key={`hl-${stream.id}`}
                  to={
                    stream.replayVideoId || stream.replayPublished
                      ? `/live/${stream.id}?mode=replay`
                      : `/live/${stream.id}`
                  }
                  className="w-[31vw] min-w-[112px] max-w-[148px] sm:w-[152px] shrink-0 aspect-[9/14] rounded-2xl overflow-hidden bg-[#121927] border border-white/10 relative group"
                >
                  <ImagePlaceholder
                    src={thumb}
                    alt={stream.matchTitle || t('home.matchHighlights', 'Match Highlights')}
                    variant="video"
                    className="w-full h-full"
                    imgClassName="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                  <div className="absolute bottom-2 left-2.5 right-2 space-y-0.5">
                    <p className="text-[11px] font-semibold text-white line-clamp-1">
                      {stream.matchTitle || `${stream.teamAName} vs ${stream.teamBName}`}
                    </p>
                    <div className="inline-flex items-center gap-1 text-[11px] font-mono font-bold tabular-nums text-white/95">
                      <Play className="w-3 h-3 fill-white" />
                      <span>
                        {countVal > 0
                          ? formatCompactCount(countVal)
                          : getSportLabel(stream.gameName, t) || t('home.replays', 'Replays')}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )
      ) : (
        (() => {
          const items = forYouTab === 'skills' ? skillReels : reelsList;
          if (reelsLoading && items.length === 0) {
            return (
              <div className="flex gap-2.5 overflow-x-auto no-scrollbar">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className={`w-[31vw] min-w-[112px] max-w-[148px] sm:w-[152px] shrink-0 aspect-[9/14] rounded-2xl animate-pulse ${
                      isDarkArena ? 'bg-[#121927]' : 'bg-slate-200/70'
                    }`}
                  />
                ))}
              </div>
            );
          }
          if (reelsError && items.length === 0) {
            return renderEmptyCard(
              t('home.reelsLoadFailedTitle', 'Could not load clips right now'),
              t(
                'home.reelsLoadFailedDesc',
                'Check your connection and retry to fetch the latest sports clips.',
              ),
              <button
                type="button"
                onClick={onRetryReels}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{t('common.retry', 'Retry')}</span>
              </button>,
            );
          }
          if (items.length === 0) {
            return renderEmptyCard(
              forYouTab === 'skills'
                ? t('home.noSkillsTitle', 'No skills clips yet')
                : t('home.noReelsTitle', 'No reels uploaded yet'),
              selectedSport !== 'ALL'
                ? t(
                    'home.noClipsSportDesc',
                    'No clips for this sport yet. Clear the filter to explore all sports.',
                  )
                : t(
                    'home.noClipsDesc',
                    'Short vertical sports clips uploaded by athletes appear here.',
                  ),
              selectedSport !== 'ALL' ? (
                <button
                  type="button"
                  onClick={onClearSport}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-bold cursor-pointer"
                >
                  {t('common.allSports', 'All Sports')}
                </button>
              ) : (
                <Link
                  to="/skills"
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-bold inline-flex items-center gap-1"
                >
                  <span>{t('home.openSkills', 'Open Skills')}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              ),
            );
          }
          return (
            <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
              {items.map((reel) => {
                const metric = reel.viewsCount > 0 ? reel.viewsCount : reel.likesCount;
                return (
                  <Link
                    key={reel.id}
                    to={`/skills/${encodeURIComponent(reel.id)}`}
                    className="w-[31vw] min-w-[112px] max-w-[148px] sm:w-[152px] shrink-0 aspect-[9/14] rounded-2xl overflow-hidden bg-[#121927] border border-white/10 relative group"
                  >
                    <VideoThumbnail
                      videoUrl={reel.playbackUrl || reel.dataSaverUrl}
                      thumbnailUrl={reel.thumbnailUrl}
                      alt={reel.caption || `${reel.sportType || 'Sports'} skill clip`}
                      maxWidth={480}
                      loading="lazy"
                      className="w-full h-full"
                      imgClassName="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      fallbackClassName="bg-[#121927]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <div className="absolute bottom-2 left-2.5 right-2 flex items-center justify-between gap-1 text-white">
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold tabular-nums">
                        <Play className="w-3 h-3 fill-white" />
                        <span>{formatCompactCount(metric)}</span>
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          );
        })()
      )}
    </section>
  );
});
