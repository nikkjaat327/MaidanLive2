import { memo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  BellRing,
  Calendar,
  Check,
  EyeOff,
  Flame,
  Lock,
  Play,
  PlaySquare,
  Share2,
} from 'lucide-react';
import { LiveStreamData } from '../../types/index.ts';
import { CardGridSkeleton } from '../common/LoadingSkeleton.tsx';
import { EmptyState } from '../common/EmptyState.tsx';
import { TeamAvatar } from '../common/TeamAvatar.tsx';
import { useMatchReminders } from '../../utils/viewerPreferences.ts';
import { shareNativeOrWeb } from '../../services/native/fileAndShareService.ts';
import {
  getHeroScoreParts,
  getSportLabel,
  renderCardSportGlyph,
} from './homeHelpers.tsx';

interface RankedStreamItem {
  item: LiveStreamData;
  distanceKm: number | null;
}

interface HomeMatchesSectionProps {
  loading: boolean;
  authLoading: boolean;
  isAuthenticated: boolean;
  filteredReplays: RankedStreamItem[];
  upcoming: RankedStreamItem[];
  spoilerFree: boolean;
  sportShortcutIcons: Record<string, string>;
  isDarkArena: boolean;
  t: (key: string, fallback?: string) => string;
}

function formatMatchTime(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

function formatMatchDateShort(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

const ScoreboardMatchCard = memo(function ScoreboardMatchCard({
  stream,
  to,
  isReplay = false,
  spoilerFree,
  isDarkArena,
  t,
}: {
  stream: LiveStreamData;
  to: string;
  isReplay?: boolean;
  spoilerFree: boolean;
  isDarkArena: boolean;
  t: (key: string, fallback?: string) => string;
}) {
  const [copied, setCopied] = useState(false);
  const sportLabel = getSportLabel(stream.gameName, t);
  const scoreParts = getHeroScoreParts(stream, {
    hideScore: spoilerFree,
    hiddenLabel: t('home.scoreHidden', 'Hidden'),
  });
  const topMeta = [stream.roundName, stream.tournamentName, sportLabel]
    .filter(Boolean)
    .join(' · ');
  const footerSummary = [
    stream.matchTitle || sportLabel,
    stream.location || formatMatchDateShort(stream.endedAt || stream.matchDate || stream.startedAt),
  ]
    .filter(Boolean)
    .join(' · ');
  const displayTitle =
    stream.matchTitle || `${stream.teamAName || 'Team A'} vs ${stream.teamBName || 'Team B'}`;

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url =
      typeof window !== 'undefined' ? `${window.location.origin}${to}` : `https://maidanlive.app${to}`;
    const outcome = await shareNativeOrWeb({
      title: displayTitle,
      text: `${displayTitle}${stream.tournamentName ? ` · ${stream.tournamentName}` : ''} on MaidanLive`,
      url,
    });
    if (outcome === 'copied') {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <Link
      to={to}
      className={`block rounded-2xl border p-3.5 transition-colors ${
        isDarkArena
          ? 'bg-[#121927] border-white/10 hover:border-white/25'
          : 'bg-white border-slate-200/90 hover:border-orange-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
      }`}
    >
      {/* Top context line */}
      {topMeta && (
        <p
          className={`text-[11px] font-medium truncate mb-2.5 ${
            isDarkArena ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          {topMeta}
        </p>
      )}

      {/* Middle scoreboard row */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 min-w-0 flex-1">
          <div className="inline-flex items-center gap-1.5 min-w-0">
            <TeamAvatar
              name={stream.teamAName || 'Team A'}
              logoUrl={stream.teamALogo}
              size="xs"
            />
            <span
              className={`text-[13px] sm:text-sm font-bold truncate max-w-[96px] sm:max-w-[140px] ${
                isDarkArena ? 'text-white' : 'text-slate-900'
              }`}
            >
              {stream.teamAName || 'Team A'}
            </span>
            {scoreParts.masked ? (
              <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-orange-500">
                <EyeOff className="w-3 h-3" />
              </span>
            ) : (
              <span className="font-mono tabular-nums text-base sm:text-lg font-extrabold text-[#EA580C] leading-none">
                {scoreParts.teamAText}
              </span>
            )}
          </div>

          <span
            className={`text-[11px] font-medium lowercase ${
              isDarkArena ? 'text-slate-500' : 'text-slate-400'
            }`}
          >
            vs
          </span>

          <div className="inline-flex items-center gap-1.5 min-w-0">
            <TeamAvatar
              name={stream.teamBName || 'Team B'}
              logoUrl={stream.teamBLogo}
              size="xs"
            />
            <span
              className={`text-[13px] sm:text-sm font-bold truncate max-w-[96px] sm:max-w-[140px] ${
                isDarkArena ? 'text-white' : 'text-slate-900'
              }`}
            >
              {stream.teamBName || 'Team B'}
            </span>
            {scoreParts.masked ? (
              <span
                className={`text-[11px] font-medium ${
                  isDarkArena ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {t('home.scoreHidden', 'Hidden')}
              </span>
            ) : (
              <span
                className={`font-mono tabular-nums text-base sm:text-lg font-extrabold leading-none ${
                  isDarkArena ? 'text-white' : 'text-slate-900'
                }`}
              >
                {scoreParts.teamBText}
              </span>
            )}
          </div>
        </div>

        <span
          className={`shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-extrabold uppercase tracking-wider border ${
            isReplay
              ? isDarkArena
                ? 'bg-[#FF6B00]/15 text-[#FF9B54] border-[#FF6B00]/30'
                : 'bg-orange-50 text-[#EA580C] border-orange-200/80'
              : isDarkArena
              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25'
              : 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
          }`}
        >
          {isReplay && <Play className="w-2.5 h-2.5 fill-current" />}
          <span>{isReplay ? t('home.replayShort', 'REPLAY') : t('broadcast.ended', 'FINAL')}</span>
        </span>
      </div>

      {/* Footer hairline + summary + share */}
      <div
        className={`mt-3 pt-2.5 border-t flex items-center justify-between gap-2 ${
          isDarkArena ? 'border-white/10' : 'border-slate-100'
        }`}
      >
        <div
          className={`inline-flex items-center gap-1.5 min-w-0 text-[11px] ${
            isDarkArena ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          {isReplay ? (
            <PlaySquare className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
          ) : (
            <Flame className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
          )}
          <span className="truncate">{footerSummary}</span>
        </div>

        <button
          type="button"
          onClick={handleShare}
          aria-label={`Share ${displayTitle}`}
          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
            copied
              ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/15'
              : isDarkArena
              ? 'text-slate-400 hover:text-white hover:bg-white/10'
              : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
          }`}
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
        </button>
      </div>
    </Link>
  );
});

export const HomeMatchesSection = memo(function HomeMatchesSection({
  loading,
  authLoading,
  isAuthenticated,
  filteredReplays,
  upcoming,
  spoilerFree,
  sportShortcutIcons,
  isDarkArena,
  t,
}: HomeMatchesSectionProps) {
  const { isReminded, toggleReminder } = useMatchReminders();

  return (
    <>
      {/* Replays Section (Completed removed — covered by Highlights) */}
      <section aria-labelledby="replays-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="replays-heading"
            className={`font-display text-[17px] sm:text-xl font-extrabold tracking-tight ${
              isDarkArena ? 'text-white' : 'text-slate-900'
            }`}
          >
            {t('home.replays', 'Replays')}
          </h2>

          <Link
            to="/replays?tab=replays"
            className="inline-flex items-center gap-1 min-h-[36px] text-xs sm:text-sm font-semibold text-[#FF6B00] hover:underline whitespace-nowrap"
          >
            <span>{t('home.allReplays', 'All replays')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading || authLoading ? (
          <CardGridSkeleton count={2} />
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
          <div
            className={
              filteredReplays.length === 1
                ? 'w-full'
                : 'flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1 -mx-3 px-3 sm:mx-0 sm:px-0 md:grid md:grid-cols-2 md:gap-3 md:overflow-visible'
            }
          >
            {filteredReplays.slice(0, 6).map(({ item: stream }) => (
              <div
                key={stream.id}
                className={
                  filteredReplays.length === 1
                    ? 'w-full'
                    : 'w-[86vw] max-w-[380px] md:w-full md:max-w-none shrink-0 snap-start'
                }
              >
                <ScoreboardMatchCard
                  stream={stream}
                  to={`/live/${stream.id}?mode=replay`}
                  isReplay
                  spoilerFree={spoilerFree}
                  isDarkArena={isDarkArena}
                  t={t}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Upcoming Today Compact Rows */}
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
            to="/live?view=upcoming"
            className="inline-flex items-center gap-1 min-h-[36px] text-xs sm:text-sm font-semibold text-[#FF6B00] hover:underline whitespace-nowrap"
          >
            <span>{t('home.seeAll', 'See All')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="space-y-2.5 md:space-y-0 md:grid md:grid-cols-2 md:gap-3">
            {[1, 2].map((n) => (
              <div
                key={n}
                className={`h-[68px] rounded-2xl animate-pulse ${
                  isDarkArena ? 'bg-[#121927]' : 'bg-slate-200/75'
                }`}
              />
            ))}
          </div>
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
          <div
            className={
              upcoming.length === 1
                ? 'w-full'
                : 'flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1 -mx-3 px-3 sm:mx-0 sm:px-0 md:grid md:grid-cols-2 md:gap-3 md:overflow-visible'
            }
          >
            {upcoming.slice(0, 6).map(({ item: stream }) => {
              const reminded = isReminded(stream.id);
              const sportKey = stream.gameName || '';
              const sportIconUrl = sportShortcutIcons[sportKey];
              const matchTime = formatMatchTime(stream.matchDate || stream.startedAt);
              const metaLine = [
                stream.tournamentName || getSportLabel(stream.gameName, t),
                matchTime || formatMatchDateShort(stream.matchDate),
              ]
                .filter(Boolean)
                .join(' · ');
              const matchup =
                stream.teamAName && stream.teamBName
                  ? `${stream.teamAName} vs ${stream.teamBName}`
                  : stream.matchTitle || 'Upcoming Match';

              return (
                <Link
                  key={stream.id}
                  to={`/live/${stream.id}`}
                  className={`${
                    upcoming.length === 1
                      ? 'w-full'
                      : 'w-[86vw] max-w-[380px] md:w-full md:max-w-none shrink-0 snap-start'
                  } flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 transition-colors ${
                    isDarkArena
                      ? 'bg-[#121927] border-white/10 hover:border-white/25'
                      : 'bg-white border-slate-200/90 hover:border-orange-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className={`w-10 h-10 rounded-xl shrink-0 overflow-hidden flex items-center justify-center border ${
                        isDarkArena
                          ? 'bg-white/5 border-white/10'
                          : 'bg-slate-50 border-slate-200/70'
                      }`}
                    >
                      {sportIconUrl ? (
                        <img
                          src={sportIconUrl}
                          alt=""
                          aria-hidden="true"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        renderCardSportGlyph(stream.gameName)
                      )}
                    </div>
                    <div className="min-w-0">
                      {metaLine && (
                        <p
                          className={`text-[11px] font-medium truncate ${
                            isDarkArena ? 'text-slate-400' : 'text-slate-500'
                          }`}
                        >
                          {metaLine}
                        </p>
                      )}
                      <p
                        className={`text-[13px] sm:text-sm font-bold truncate ${
                          isDarkArena ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {matchup}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      void toggleReminder(stream);
                    }}
                    aria-pressed={reminded}
                    className={`shrink-0 min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                      reminded
                        ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                        : isDarkArena
                        ? 'bg-white/5 border-white/20 text-slate-100 hover:bg-white/10'
                        : 'bg-white border-slate-300 text-slate-800 hover:border-[#FF6B00] hover:text-[#EA580C]'
                    }`}
                  >
                    <span>
                      {reminded
                        ? t('home.reminded', 'Reminded')
                        : t('home.remindMe', 'Remind Me')}
                    </span>
                    {reminded ? (
                      <BellRing className="w-3.5 h-3.5" />
                    ) : (
                      <Bell className="w-3.5 h-3.5" />
                    )}
                  </button>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
});
