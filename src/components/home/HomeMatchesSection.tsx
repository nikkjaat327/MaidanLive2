import { memo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Lock, PlaySquare } from 'lucide-react';
import { LiveStreamData } from '../../types/index.ts';
import { StreamCard } from '../streaming/StreamCard.tsx';
import { CardGridSkeleton } from '../common/LoadingSkeleton.tsx';
import { EmptyState } from '../common/EmptyState.tsx';

interface RankedStreamItem {
  item: LiveStreamData;
  distanceKm: number | null;
}

interface HomeMatchesSectionProps {
  loading: boolean;
  authLoading: boolean;
  isAuthenticated: boolean;
  completed: RankedStreamItem[];
  filteredReplays: RankedStreamItem[];
  upcoming: RankedStreamItem[];
  isDarkArena: boolean;
  t: (key: string, fallback?: string) => string;
}

export const HomeMatchesSection = memo(function HomeMatchesSection({
  loading,
  authLoading,
  isAuthenticated,
  completed,
  filteredReplays,
  upcoming,
  isDarkArena,
  t,
}: HomeMatchesSectionProps) {
  const [resultsTab, setResultsTab] = useState<'completed' | 'replays'>('completed');

  return (
    <>
      {/* Merged Tabbed Section: Completed | Replays */}
      <section aria-labelledby="results-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-5">
            <h2 id="results-heading" className="sr-only">
              {t('home.resultsHeading', 'Completed & Replays')}
            </h2>
            <div
              role="tablist"
              aria-label={t('home.resultsHeading', 'Completed & Replays')}
              className="flex items-center gap-5"
            >
              {(
                [
                  { id: 'completed', label: t('home.completed', 'Completed') },
                  { id: 'replays', label: t('home.replays', 'Replays') },
                ] as const
              ).map((tab) => {
                const active = resultsTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setResultsTab(tab.id)}
                    className={`min-h-[40px] pb-1.5 border-b-2 font-display text-[17px] sm:text-xl font-extrabold tracking-tight transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? isDarkArena
                          ? 'border-[#FF6B00] text-white'
                          : 'border-[#FF6B00] text-slate-900'
                        : isDarkArena
                        ? 'border-transparent text-slate-500 hover:text-slate-300'
                        : 'border-transparent text-slate-400 hover:text-slate-700'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <Link
            to="/replays"
            className="inline-flex items-center gap-1 min-h-[36px] text-xs sm:text-sm font-semibold text-[#FF6B00] hover:underline whitespace-nowrap"
          >
            <span>
              {resultsTab === 'replays'
                ? t('home.allReplays', 'All replays')
                : t('home.seeAll', 'See All')}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {resultsTab === 'completed' ? (
          loading ? (
            <CardGridSkeleton count={3} />
          ) : completed.length === 0 ? (
            <EmptyState
              title={t('home.noCompletedTitle', 'No completed broadcasts yet')}
              description={t(
                'home.noCompletedDesc',
                'Finished matches and their preserved scoreboards appear here once streams end.',
              )}
            />
          ) : (
            <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-3 overflow-x-auto sm:overflow-visible no-scrollbar snap-x snap-mandatory pb-1 sm:pb-0 -mx-3 px-3 sm:mx-0 sm:px-0">
              {completed.slice(0, 6).map(({ item: stream, distanceKm }) => (
                <div
                  key={stream.id}
                  className="min-w-[82vw] max-w-[330px] sm:min-w-0 sm:max-w-none shrink-0 snap-start"
                >
                  <StreamCard stream={stream} to={`/live/${stream.id}`} distanceKm={distanceKm} />
                </div>
              ))}
            </div>
          )
        ) : loading || authLoading ? (
          <CardGridSkeleton count={3} />
        ) : !isAuthenticated ? (
          <EmptyState
            icon={<Lock className="w-6 h-6 text-[#EA580C]" />}
            title={t('home.signInReplaysTitle', 'Sign in to watch Match Replays & Highlights')}
            description={t(
              'home.signInReplaysDesc',
              'Live video streams, match highlights, and full replays are available to signed-in MaidanLive members.',
            )}
            action={
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Link
                  to="/login?next=%2Freplays"
                  className="min-h-[42px] inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-[#EA580C] rounded-xl hover:bg-orange-700"
                >
                  {t('nav.signIn', 'Sign In')}
                </Link>
                <Link
                  to="/register?next=%2Freplays"
                  className={`min-h-[42px] inline-flex items-center px-4 py-2 text-sm font-semibold rounded-xl ${
                    isDarkArena
                      ? 'text-white bg-white/10 hover:bg-white/15'
                      : 'text-slate-900 bg-slate-100 hover:bg-slate-200'
                  }`}
                >
                  {t('auth.createAccount', 'Create Account')}
                </Link>
              </div>
            }
          />
        ) : filteredReplays.length === 0 ? (
          <EmptyState
            icon={<PlaySquare className="w-6 h-6" />}
            title={t('replays.emptyTitle', 'No replays published yet')}
            description={t(
              'home.noReplaysDesc',
              'Verified full-match replays published by organizers will be available here.',
            )}
          />
        ) : (
          <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-3 overflow-x-auto sm:overflow-visible no-scrollbar snap-x snap-mandatory pb-1 sm:pb-0 -mx-3 px-3 sm:mx-0 sm:px-0">
            {filteredReplays.map(({ item: stream, distanceKm }) => (
              <div
                key={stream.id}
                className="min-w-[82vw] max-w-[330px] sm:min-w-0 sm:max-w-none shrink-0 snap-start"
              >
                <StreamCard
                  stream={stream}
                  to={`/live/${stream.id}?mode=replay`}
                  useReplayThumbnail
                  distanceKm={distanceKm}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Upcoming Streams Strip */}
      <section aria-labelledby="upcoming-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2
            id="upcoming-heading"
            className={`font-display text-[17px] sm:text-xl font-extrabold tracking-tight ${
              isDarkArena ? 'text-white' : 'text-slate-900'
            }`}
          >
            {t('home.upcomingToday', 'Upcoming Today')}
          </h2>
          <Link
            to="/live"
            className="inline-flex items-center gap-1 min-h-[36px] text-xs sm:text-sm font-semibold text-[#FF6B00] hover:underline whitespace-nowrap"
          >
            <span>{t('home.seeAll', 'See All')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <CardGridSkeleton count={3} />
        ) : upcoming.length === 0 ? (
          <EmptyState
            icon={<Calendar className="w-6 h-6" />}
            title={t('home.noUpcomingTitle', 'No upcoming streams scheduled')}
            description={t(
              'home.noUpcomingDesc',
              'Upcoming fixtures scheduled by organizers will appear here before kickoff or toss.',
            )}
          />
        ) : (
          <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-3 overflow-x-auto sm:overflow-visible no-scrollbar snap-x snap-mandatory pb-1 sm:pb-0 -mx-3 px-3 sm:mx-0 sm:px-0">
            {upcoming.slice(0, 6).map(({ item: stream, distanceKm }) => (
              <div
                key={stream.id}
                className="min-w-[82vw] max-w-[330px] sm:min-w-0 sm:max-w-none shrink-0 snap-start"
              >
                <StreamCard stream={stream} to={`/live/${stream.id}`} distanceKm={distanceKm} />
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
});
