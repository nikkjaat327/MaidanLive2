import { memo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Building2,
  EyeOff,
  Heart,
  Play,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { LiveStreamData } from '../../types/index.ts';
import { platformOpsService } from '../../services/platformOps/platformOpsService.ts';
import { RecentMatchEntry } from '../../utils/recentlyWatched.ts';
import { formatDistanceKm } from '../../utils/geoDistance.ts';
import { ImagePlaceholder } from '../common/ImagePlaceholder.tsx';
import { MatchStatusBadge } from '../common/MatchStatusBadge.tsx';
import { getSportLabel } from './homeHelpers.tsx';

interface HomeQuickActionsProps {
  hasCustomerUser: boolean;
  hasAdminUser: boolean;
  playerSummary: any;
  academySummary: any;
  myTeams: any[];
  isDarkArena: boolean;
  t: (key: string, fallback?: string) => string;
}

export const HomeQuickActions = memo(function HomeQuickActions({
  hasCustomerUser,
  hasAdminUser,
  playerSummary,
  academySummary,
  myTeams,
  isDarkArena,
  t,
}: HomeQuickActionsProps) {
  if (!hasCustomerUser && !hasAdminUser) return null;

  const hasCards =
    (hasCustomerUser && Boolean(playerSummary)) ||
    (hasCustomerUser && academySummary && academySummary.ownedCount > 0) ||
    (hasCustomerUser && myTeams.length > 0) ||
    hasAdminUser;

  if (!hasCards) return null;

  const cardClass = `min-h-[56px] border rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors ${
    isDarkArena
      ? 'bg-[#121927] border-white/10 hover:border-white/25 text-white'
      : 'bg-white border-slate-200 hover:border-orange-300 text-slate-900'
  }`;

  return (
    <section aria-label="Quick Actions" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
      {hasCustomerUser && playerSummary && (
        <Link
          to={playerSummary.isApproved ? '/my-player-id' : '/players/register'}
          className={cardClass}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                isDarkArena ? 'bg-[#FF6B00]/15 text-[#FF6B00]' : 'bg-orange-50 text-[#EA580C]'
              }`}
            >
              {playerSummary.hasProfile ? (
                <BadgeCheck className="w-4 h-4" />
              ) : (
                <UserPlus className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold truncate">
                {playerSummary.hasProfile
                  ? t('home.myPlayerId', 'My Player ID')
                  : t('home.registerPlayer', 'Register as Player')}
              </p>
              <p className={`text-[11px] truncate ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                {playerSummary.hasProfile
                  ? playerSummary.uniquePlayerId
                    ? `${playerSummary.uniquePlayerId} · ${playerSummary.approvalStatus || 'Verified'}`
                    : `${playerSummary.approvalStatus || 'Pending review'}`
                  : t('home.getPlayerIdDesc', 'Get your verified MaidanLive Player ID')}
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
        </Link>
      )}

      {hasCustomerUser && academySummary && academySummary.ownedCount > 0 && (
        <Link to="/my-academy" className={cardClass}>
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                isDarkArena ? 'bg-sky-500/15 text-sky-400' : 'bg-sky-50 text-sky-600'
              }`}
            >
              <Building2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-bold truncate">{t('home.myAcademy', 'My Academy')}</p>
                {academySummary.unreadEnquiries > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold leading-none tabular-nums">
                    {academySummary.unreadEnquiries}
                  </span>
                )}
              </div>
              <p className={`text-[11px] truncate ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                {academySummary.academies?.[0]?.name || `${academySummary.ownedCount}`}
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
        </Link>
      )}

      {hasCustomerUser && myTeams.length > 0 && (
        <Link to="/teams" className={cardClass}>
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                isDarkArena ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-50 text-emerald-600'
              }`}
            >
              <Users className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold truncate">
                {t('home.myTeams', 'My Teams')} ({myTeams.length})
              </p>
              <p className={`text-[11px] truncate ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                {myTeams[0]?.name || t('home.manageSquadsDesc', 'Manage squads & invites')}
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
        </Link>
      )}

      {hasAdminUser && (
        <Link to="/admin" className={cardClass}>
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                isDarkArena ? 'bg-amber-500/15 text-amber-400' : 'bg-amber-50 text-amber-600'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold truncate">{t('nav.admin', 'Admin Portal')}</p>
              <p className={`text-[11px] truncate ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                {t('home.adminOpsDesc', 'Control room & tournament ops')}
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
        </Link>
      )}
    </section>
  );
});

interface HomeFollowedTeamsProps {
  loading: boolean;
  hasCustomerUser: boolean;
  matches: LiveStreamData[];
  spoilerFree: boolean;
  isDarkArena: boolean;
  t: (key: string, fallback?: string) => string;
}

export const HomeFollowedTeams = memo(function HomeFollowedTeams({
  loading,
  hasCustomerUser,
  matches,
  spoilerFree,
  isDarkArena,
  t,
}: HomeFollowedTeamsProps) {
  if (matches.length > 0) {
    return (
      <section aria-label={t('home.yourFollowedTeams', 'Your Followed Teams')} className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2
            className={`font-display text-base sm:text-lg font-extrabold inline-flex items-center gap-2 ${
              isDarkArena ? 'text-white' : 'text-slate-900'
            }`}
          >
            <Heart className="w-4 h-4 text-[#FF6B00]" />
            <span>{t('home.yourFollowedTeams', 'Your Followed Teams')}</span>
          </h2>
          <Link
            to="/following"
            className="text-xs font-semibold text-[#FF6B00] hover:underline whitespace-nowrap"
          >
            {t('home.manageFollowing', 'Manage Following')}
          </Link>
        </div>
        <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-1">
          {matches.map((fm) => {
            const hideScore = spoilerFree && fm.status === 'ENDED';
            return (
              <Link
                key={`fol-${fm.id}`}
                to={`/live/${fm.id}`}
                className={`min-w-[224px] max-w-[264px] shrink-0 border rounded-2xl p-3 flex flex-col justify-between gap-1.5 transition-colors ${
                  isDarkArena
                    ? 'bg-[#121927] border-white/10 hover:border-white/25'
                    : 'bg-white border-slate-200 hover:border-orange-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase text-[#FF6B00]">
                    {getSportLabel(fm.gameName, t) || 'Match'}
                  </span>
                  <MatchStatusBadge stream={fm} score={fm.score} dark={isDarkArena} compact />
                </div>
                <p className={`text-xs font-bold truncate ${isDarkArena ? 'text-white' : 'text-slate-900'}`}>
                  {fm.matchTitle || `${fm.teamAName || 'Team A'} vs ${fm.teamBName || 'Team B'}`}
                </p>
                {hideScore ? (
                  <p className={`inline-flex items-center gap-1 text-[11px] font-semibold ${isDarkArena ? 'text-orange-300' : 'text-[#EA580C]'}`}>
                    <EyeOff className="w-3 h-3" />
                    <span>{t('home.scoreHidden', 'Score Hidden')}</span>
                  </p>
                ) : fm.score ? (
                  <p className={`font-mono tabular-nums text-xs font-semibold ${isDarkArena ? 'text-slate-200' : 'text-slate-700'}`}>
                    {fm.teamAName || 'A'} {fm.score.teamAScore} - {fm.score.teamBScore} {fm.teamBName || 'B'}
                  </p>
                ) : (
                  <p className={`text-[11px] truncate ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                    {fm.matchDate
                      ? new Date(fm.matchDate).toLocaleString()
                      : t('home.scheduled', 'Scheduled')}
                  </p>
                )}
              </Link>
            );
          })}
        </div>
      </section>
    );
  }

  if (!loading && !hasCustomerUser) {
    return (
      <div
        className={`border rounded-2xl px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 ${
          isDarkArena ? 'bg-[#121927] border-white/10' : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Heart className="w-4 h-4 text-[#FF6B00] shrink-0" />
          <p className={`text-xs sm:text-sm ${isDarkArena ? 'text-slate-300' : 'text-slate-600'}`}>
            {t(
              'home.followTeamsHint',
              'Follow your favorite local teams to pin their live scores & get match-start alerts.',
            )}
          </p>
        </div>
        <Link
          to="/teams"
          className={`min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-semibold shrink-0 ${
            isDarkArena ? 'bg-[#FF6B00] hover:bg-[#EA580C]' : 'bg-slate-900 hover:bg-slate-800'
          }`}
        >
          <span>{t('home.browseTeams', 'Browse Teams')}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    );
  }

  return null;
});

interface HomeContinueWatchingProps {
  recentMatches: RecentMatchEntry[];
  onClearHistory: () => void;
  isDarkArena: boolean;
  t: (key: string, fallback?: string) => string;
}

export const HomeContinueWatching = memo(function HomeContinueWatching({
  recentMatches,
  onClearHistory,
  isDarkArena,
  t,
}: HomeContinueWatchingProps) {
  if (recentMatches.length === 0) return null;

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2
          className={`font-display text-[17px] sm:text-xl font-extrabold tracking-tight ${
            isDarkArena ? 'text-white' : 'text-slate-900'
          }`}
        >
          {t('home.continueWatching', 'Continue Watching')}
        </h2>
        <button
          type="button"
          onClick={onClearHistory}
          className={`min-h-[36px] text-xs font-medium cursor-pointer ${
            isDarkArena ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          {t('home.clearHistory', 'Clear history')}
        </button>
      </div>
      <div
        className={
          recentMatches.length === 1
            ? 'w-full'
            : 'flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1 -mx-3 px-3 sm:mx-0 sm:px-0 md:grid md:grid-cols-2 md:gap-3 md:overflow-visible'
        }
      >
        {recentMatches.slice(0, 6).map((m) => {
          const progress =
            typeof m.progressPercent === 'number'
              ? Math.max(0, Math.min(100, Math.round(m.progressPercent)))
              : m.status === 'ENDED'
              ? 100
              : 12;

          return (
            <Link
              key={m.id}
              to={`/live/${m.id}`}
              className={`${
                recentMatches.length === 1
                  ? 'w-full'
                  : 'w-[86vw] max-w-[380px] md:w-full md:max-w-none shrink-0 snap-start'
              } border rounded-2xl px-4 py-3.5 transition-colors flex items-center justify-between gap-4 group ${
                isDarkArena
                  ? 'bg-[#121927] border-white/10 hover:border-[#FF6B00]/50'
                  : 'bg-white border-slate-200/90 hover:border-orange-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
              }`}
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <span className="block text-[10px] font-extrabold text-[#EA580C] uppercase tracking-[0.06em]">
                  {getSportLabel(m.sport, t)}
                </span>
                <p
                  className={`text-[13px] sm:text-sm font-bold line-clamp-1 ${
                    isDarkArena ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {m.title}
                </p>
                <div className="flex items-center gap-2.5 pt-0.5">
                  <div
                    role="progressbar"
                    aria-valuenow={progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${m.title} watch progress`}
                    className={`flex-1 h-1.5 rounded-full overflow-hidden ${
                      isDarkArena ? 'bg-white/10' : 'bg-slate-200/85'
                    }`}
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#EA580C] to-[#FF6B00] transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <span
                    className={`text-[11px] font-semibold font-mono tabular-nums shrink-0 ${
                      isDarkArena ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {progress}%
                  </span>
                </div>
              </div>

              <span
                aria-hidden="true"
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  isDarkArena
                    ? 'text-slate-100 group-hover:bg-[#FF6B00] group-hover:text-white'
                    : 'text-[#1E293B] group-hover:bg-[#FF6B00] group-hover:text-white'
                }`}
              >
                <Play className="w-4 h-4 fill-current ml-0.5" />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
});

interface HomeTodaysMatchesProps {
  loading: boolean;
  todaysMatches: Array<{ item: LiveStreamData; distanceKm: number | null }>;
  spoilerFree: boolean;
  isDarkArena: boolean;
  t: (key: string, fallback?: string) => string;
}

export const HomeTodaysMatches = memo(function HomeTodaysMatches({
  loading,
  todaysMatches,
  spoilerFree,
  isDarkArena,
  t,
}: HomeTodaysMatchesProps) {
  if (loading || todaysMatches.length === 0) return null;

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2
          className={`font-display text-[17px] sm:text-xl font-extrabold tracking-tight ${
            isDarkArena ? 'text-white' : 'text-slate-900'
          }`}
        >
          {t('home.todaysMatches', "Today's Matches")}
        </h2>
        <Link
          to="/calendar"
          className="inline-flex items-center gap-1 min-h-[36px] text-xs font-semibold text-[#FF6B00] hover:underline"
        >
          <span>{t('home.fullSchedule', 'Full schedule')}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {todaysMatches.map(({ item: m, distanceKm }) => {
          const hideScore = spoilerFree && m.status === 'ENDED';
          return (
            <Link
              key={`today-${m.id}`}
              to={`/live/${m.id}`}
              className={`border rounded-2xl p-3.5 transition-colors space-y-2 ${
                isDarkArena
                  ? 'bg-[#121927] border-white/10 hover:border-white/25'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[11px] font-bold uppercase ${isDarkArena ? 'text-slate-400' : 'text-slate-600'}`}>
                  {getSportLabel(m.gameName, t) || 'Match'}
                  {distanceKm !== null ? ` · ${formatDistanceKm(distanceKm)}` : ''}
                </span>
                <MatchStatusBadge stream={m} score={m.score} dark={isDarkArena} compact />
              </div>
              <p className={`text-sm font-semibold truncate ${isDarkArena ? 'text-white' : 'text-slate-900'}`}>
                {m.matchTitle || `${m.teamAName || 'Team A'} vs ${m.teamBName || 'Team B'}`}
              </p>
              {hideScore ? (
                <p className={`inline-flex items-center gap-1 text-[11px] font-semibold ${isDarkArena ? 'text-orange-300' : 'text-[#EA580C]'}`}>
                  <EyeOff className="w-3 h-3" />
                  <span>{t('home.scoreHidden', 'Score Hidden')}</span>
                </p>
              ) : m.score ? (
                <div className="space-y-0.5">
                  <p className={`font-mono text-xs font-bold tabular-nums ${isDarkArena ? 'text-slate-200' : 'text-slate-700'}`}>
                    {m.score.teamAScore} - {m.score.teamBScore}
                  </p>
                  {m.score.sportType === 'Cricket' &&
                    (m.score.sportSpecificDetails?.batsman1 || m.score.sportSpecificDetails?.bowler) && (
                      <p className={`text-[11px] truncate ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                        {[
                          m.score.sportSpecificDetails?.batsman1
                            ? `${m.score.sportSpecificDetails.batsman1}*`
                            : '',
                          m.score.sportSpecificDetails?.batsman2 || '',
                        ]
                          .filter(Boolean)
                          .join(' & ')}
                        {m.score.sportSpecificDetails?.bowler
                          ? ` · ${m.score.sportSpecificDetails.bowler}`
                          : ''}
                      </p>
                    )}
                </div>
              ) : null}
            </Link>
          );
        })}
      </div>
    </section>
  );
});

interface HomeSponsorsProps {
  sponsors: any[];
  isDarkArena: boolean;
  t: (key: string, fallback?: string) => string;
}

export const HomeSponsors = memo(function HomeSponsors({
  sponsors,
  isDarkArena,
  t,
}: HomeSponsorsProps) {
  if (sponsors.length === 0) return null;

  return (
    <section className="space-y-3">
      <p
        className={`text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 ${
          isDarkArena ? 'text-slate-400' : 'text-slate-500'
        }`}
      >
        <Award className="w-3.5 h-3.5 text-[#FF6B00]" />
        <span>{t('home.featuredSponsors', 'Featured Community Sponsors')}</span>
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {sponsors.map((sp) => (
          <a
            key={sp.id}
            href={sp.websiteUrl || undefined}
            target={sp.websiteUrl ? '_blank' : undefined}
            rel="noopener noreferrer"
            onClick={() => platformOpsService.trackSponsorClick(sp.id)}
            className={`border rounded-2xl p-3.5 flex items-center justify-between gap-3 transition-colors ${
              isDarkArena
                ? 'bg-[#121927] border-white/10 hover:border-white/25'
                : 'bg-white border-slate-200 hover:border-orange-300'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <ImagePlaceholder
                src={sp.logoUrl}
                alt={sp.name}
                variant="tournament"
                className={`w-11 h-11 rounded-xl border shrink-0 ${
                  isDarkArena ? 'border-white/10' : 'border-slate-200'
                }`}
                imgClassName="w-full h-full object-contain bg-slate-50 p-1"
              />
              <div className="min-w-0">
                <p className={`text-sm font-bold truncate ${isDarkArena ? 'text-white' : 'text-slate-900'}`}>
                  {sp.name}
                </p>
                <p className={`text-xs truncate ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                  {sp.tagline || sp.sponsorshipType}
                </p>
              </div>
            </div>
            {sp.websiteUrl && (
              <span className="text-xs font-semibold text-[#FF6B00] shrink-0">
                {sp.ctaText || t('home.learnMore', 'Learn More')}
              </span>
            )}
          </a>
        ))}
      </div>
    </section>
  );
});
