import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Award,
  BarChart3,
  Building2,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Film,
  GraduationCap,
  Heart,
  Mail,
  MapPin,
  Medal,
  MessageCircle,
  Phone,
  Play,
  QrCode,
  Send,
  Share2,
  Shield,
  ShieldCheck,
  Sparkles,
  Trophy,
  User,
  UserPlus,
  Users,
} from 'lucide-react';
import { extractApiError, resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { CACHE_POLICIES } from '../../cache/queryKeys.ts';
import { DetailPageSkeleton } from '../../components/common/LoadingSkeleton.tsx';
import { ErrorState } from '../../components/common/ErrorState.tsx';
import { OfflineState } from '../../components/common/OfflineState.tsx';
import { Modal } from '../../components/common/Modal.tsx';
import { SharePlayerProfileModal } from '../../components/players/SharePlayerProfileModal.tsx';
import { InvitePlayerToTeamModal } from '../../components/players/InvitePlayerToTeamModal.tsx';
import { ShareContentModal } from '../../components/community/ShareContentModal.tsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';
import { useVerifiedPlayerDetailQuery } from '../../hooks/queries/usePlayersQueries.ts';
import { useScrollRestoration } from '../../hooks/useScrollRestoration.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useAuth } from '../../hooks/useAuth.ts';
import { communityService } from '../../services/community/communityService.ts';
import { reelService } from '../../services/community/reelService.ts';
import { buildVerifiedPlayerUrl } from '../../utils/shareUrl.ts';
import type { PublicPlayerCardStats } from '../../types/index.ts';

type CardTabId = 'overview' | 'stats' | 'matches' | 'tournaments' | 'academies' | 'achievements';

function formatShortDate(raw?: string | null): string {
  if (!raw) return '—';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function getInitials(name: string): string {
  const first = name.trim().charAt(0).toUpperCase();
  return first || 'P';
}

const EMPTY_CARD_STATS: PublicPlayerCardStats = {
  summary: {
    tournamentsCount: 0,
    matchesCount: 0,
    mvpAwards: 0,
    runs: 0,
    wickets: 0,
    raidPoints: 0,
    tacklePoints: 0,
    goals: 0,
    assists: 0,
    attackPoints: 0,
    blockPoints: 0,
  },
  cricket: {
    matches: 0,
    runs: 0,
    ballsFaced: 0,
    fours: 0,
    sixes: 0,
    highestScore: 0,
    battingAverage: 0,
    strikeRate: 0,
    wickets: 0,
    oversBowledBalls: 0,
    runsConceded: 0,
    bowlingAverage: 0,
    economy: 0,
    bestBowling: '—',
    catches: 0,
  },
  kabaddi: {
    matches: 0,
    raidPoints: 0,
    tacklePoints: 0,
    bonusPoints: 0,
    superRaids: 0,
    superTackles: 0,
    totalPoints: 0,
  },
  football: {
    matches: 0,
    goals: 0,
    assists: 0,
    saves: 0,
    yellowCards: 0,
    redCards: 0,
  },
  volleyball: {
    matches: 0,
    attackPoints: 0,
    blockPoints: 0,
    serveAces: 0,
  },
  matchHistory: [],
  tournaments: [],
};

export function VerifiedPlayerProfilePage() {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const navigate = useNavigate();
  const { customerUser } = useAuth();
  const { identifier = '' } = useParams();
  const isOnline = useOnlineStatus();
  const playerQuery = useVerifiedPlayerDetailQuery(identifier);
  const player = playerQuery.data || null;
  const loading = playerQuery.isLoading && !player;
  const error = playerQuery.isError
    ? extractApiError(
        playerQuery.error,
        isHi ? 'खिलाड़ी प्रोफ़ाइल नहीं मिली।' : 'Player profile not found.'
      )
    : null;

  const [activeTab, setActiveTab] = useState<CardTabId>('overview');
  const [careerFilter, setCareerFilter] = useState<string>('ALL');
  const [copiedId, setCopiedId] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [chatShareOpen, setChatShareOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [followStatus, setFollowStatus] = useState<'NONE' | 'PENDING' | 'ACCEPTED'>('NONE');
  const [followersCount, setFollowersCount] = useState<number>(0);
  const [followBusy, setFollowBusy] = useState(false);
  const [followError, setFollowError] = useState<string | null>(null);

  const playerReelsQuery = useQuery({
    queryKey: ['reels', 'playerShowcase', player?.userId || ''],
    queryFn: () =>
      reelService.listReels(
        { authorId: player!.userId!, limit: 6 },
        Boolean(customerUser)
      ),
    enabled: Boolean(player?.userId),
    staleTime: CACHE_POLICIES.communityFeed.staleTime,
  });

  useScrollRestoration(`verified-player-${identifier}`, { ready: !loading });

  useEffect(() => {
    if (!player) return;
    setFollowStatus(player.followStatus || 'NONE');
    setFollowersCount(Number(player.followersCount || 0));
  }, [player]);

  const publicUrl = useMemo(() => {
    if (!player) return '';
    return buildVerifiedPlayerUrl(player.uniquePlayerId || player.id);
  }, [player]);

  useEffect(() => {
    if (!publicUrl) return;
    let cancelled = false;
    QRCode.toDataURL(publicUrl, {
      width: 240,
      margin: 1,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [publicUrl]);

  const cardStats = player?.cardStats || EMPTY_CARD_STATS;
  const primarySport = player?.sports?.[0];
  const primarySportKey = (primarySport?.sportName || '').toLowerCase();

  const sportFilterOptions = useMemo(() => {
    const registered = (player?.sports || []).map((s) => s.sportName).filter(Boolean);
    const played = [
      cardStats.cricket.matches > 0 ? 'Cricket' : '',
      cardStats.kabaddi.matches > 0 ? 'Kabaddi' : '',
      cardStats.football.matches > 0 ? 'Football' : '',
      cardStats.volleyball.matches > 0 ? 'Volleyball' : '',
    ].filter(Boolean);
    return Array.from(new Set([...registered, ...played]));
  }, [player?.sports, cardStats]);

  const effectiveCareerSport = useMemo(() => {
    if (careerFilter !== 'ALL') return careerFilter.toLowerCase();
    if (cardStats.cricket.matches > 0 || primarySportKey.includes('cricket')) return 'cricket';
    if (cardStats.kabaddi.matches > 0 || primarySportKey.includes('kabaddi')) return 'kabaddi';
    if (cardStats.football.matches > 0 || primarySportKey.includes('football')) return 'football';
    if (cardStats.volleyball.matches > 0 || primarySportKey.includes('volleyball')) return 'volleyball';
    return 'cricket';
  }, [careerFilter, cardStats, primarySportKey]);

  const heroKpis = useMemo(() => {
    const base = [
      {
        label: isHi ? 'टूर्नामेंट' : 'Tournaments',
        value: cardStats.summary.tournamentsCount,
        icon: Trophy,
        accent: 'text-amber-300',
        borderGlow: 'border-amber-400/35',
        iconBg: 'bg-amber-500/15',
      },
      {
        label: isHi ? 'मैच' : 'Matches',
        value: cardStats.summary.matchesCount,
        icon: BarChart3,
        accent: 'text-sky-300',
        borderGlow: 'border-sky-400/35',
        iconBg: 'bg-sky-500/15',
      },
    ];
    if (primarySportKey.includes('kabaddi')) {
      return [
        ...base,
        {
          label: isHi ? 'रेड पॉइंट्स' : 'Raid Pts',
          value: cardStats.kabaddi.raidPoints,
          icon: Sparkles,
          accent: 'text-purple-300',
          borderGlow: 'border-indigo-400/35',
          iconBg: 'bg-indigo-500/15',
        },
        {
          label: isHi ? 'टैकल पॉइंट्स' : 'Tackle Pts',
          value: cardStats.kabaddi.tacklePoints,
          icon: ShieldCheck,
          accent: 'text-emerald-300',
          borderGlow: 'border-emerald-400/35',
          iconBg: 'bg-emerald-500/15',
        },
      ];
    }
    if (primarySportKey.includes('football')) {
      return [
        ...base,
        {
          label: isHi ? 'गोल' : 'Goals',
          value: cardStats.football.goals,
          icon: Sparkles,
          accent: 'text-purple-300',
          borderGlow: 'border-indigo-400/35',
          iconBg: 'bg-indigo-500/15',
        },
        {
          label: isHi ? 'असिस्ट' : 'Assists',
          value: cardStats.football.assists,
          icon: Award,
          accent: 'text-emerald-300',
          borderGlow: 'border-emerald-400/35',
          iconBg: 'bg-emerald-500/15',
        },
      ];
    }
    if (primarySportKey.includes('volleyball')) {
      return [
        ...base,
        {
          label: isHi ? 'अटैक पॉइंट्स' : 'Attack Pts',
          value: cardStats.volleyball.attackPoints,
          icon: Sparkles,
          accent: 'text-purple-300',
          borderGlow: 'border-indigo-400/35',
          iconBg: 'bg-indigo-500/15',
        },
        {
          label: isHi ? 'ब्लॉक पॉइंट्स' : 'Block Pts',
          value: cardStats.volleyball.blockPoints,
          icon: ShieldCheck,
          accent: 'text-emerald-300',
          borderGlow: 'border-emerald-400/35',
          iconBg: 'bg-emerald-500/15',
        },
      ];
    }
    return [
      ...base,
      {
        label: isHi ? 'रन' : 'Runs',
        value: cardStats.cricket.runs || cardStats.summary.runs,
        icon: Sparkles,
        accent: 'text-purple-300',
        borderGlow: 'border-indigo-400/35',
        iconBg: 'bg-indigo-500/15',
      },
      {
        label: isHi ? 'विकेट' : 'Wickets',
        value: cardStats.cricket.wickets || cardStats.summary.wickets,
        icon: Award,
        accent: 'text-emerald-300',
        borderGlow: 'border-emerald-400/35',
        iconBg: 'bg-emerald-500/15',
      },
    ];
  }, [cardStats, primarySportKey, isHi]);

  const handleCopyPlayerId = async () => {
    const code = player?.uniquePlayerId || player?.id;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleToggleFollow = async () => {
    if (!player?.userId) return;
    if (!customerUser) {
      navigate('/login');
      return;
    }
    setFollowBusy(true);
    setFollowError(null);
    try {
      const res = await communityService.toggleFollowUser(player.userId);
      setFollowStatus(res.followStatus);
      setFollowersCount(Number(res.followersCount ?? followersCount));
    } catch (err) {
      setFollowError(extractApiError(err, 'Could not update follow status.'));
    } finally {
      setFollowBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-8">
        <DetailPageSkeleton />
      </div>
    );
  }

  if (error || !player) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-5">
        <Link
          to="/players"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          {isHi ? 'खिलाड़ी निर्देशिका पर वापस जाएं' : 'Back to Players Directory'}
        </Link>
        {!isOnline && !player ? (
          <OfflineState onRetry={() => void playerQuery.refetch()} />
        ) : (
          <ErrorState
            title={isHi ? 'प्रोफ़ाइल उपलब्ध नहीं है' : 'Player profile unavailable'}
            message={error || (isHi ? 'खिलाड़ी प्रोफ़ाइल नहीं मिली।' : 'Player profile not found.')}
            onRetry={() => void playerQuery.refetch()}
          />
        )}
      </div>
    );
  }

  const isOwnCard = Boolean(customerUser?.id && player.userId && customerUser.id === player.userId);
  const avatarSrc = resolveApiMediaUrl(player.profilePhotoUrl);
  const locationText = [player.city, player.state].filter(Boolean).join(', ') || player.country;
  const joinedLabel = formatShortDate(player.joinedAt || player.approvedAt);

  const tabs: Array<{ id: CardTabId; label: string; icon: typeof User }> = [
    { id: 'overview', label: isHi ? 'सारांश' : 'Overview', icon: User },
    { id: 'stats', label: isHi ? 'आंकड़े' : 'Stats', icon: BarChart3 },
    { id: 'matches', label: isHi ? 'मैच इतिहास' : 'Match History', icon: CalendarDays },
    { id: 'tournaments', label: isHi ? 'टूर्नामेंट' : 'Tournaments', icon: Trophy },
    { id: 'academies', label: isHi ? 'अकादमियां' : 'Academies', icon: GraduationCap },
    { id: 'achievements', label: isHi ? 'उपलब्धियां' : 'Achievements', icon: Medal },
  ];

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-5">
      {/* Top Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/players"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isHi ? 'खिलाड़ी निर्देशिका' : 'Back to Players'}</span>
        </Link>

        {isOwnCard && (
          <Link
            to="/my-player-id"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold min-h-[40px]"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>{isHi ? 'मेरी प्लेयर आईडी प्रबंधित करें' : 'Manage My Player ID'}</span>
          </Link>
        )}
      </div>

      {/* Unified Digital Player Card Shell */}
      <div className="rounded-3xl overflow-hidden shadow-xl border border-slate-200 bg-white">
        {/* Dark Navy-Indigo Stadium Hero Section (Image 4) */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#0A1329] via-[#101D3D] to-[#081224] text-white px-5 py-5 sm:px-8 sm:py-7">
          {/* Subtle stadium floodlight radial glows */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/3 w-96 h-96 rounded-full bg-indigo-500/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 right-8 w-80 h-80 rounded-full bg-blue-500/15 blur-3xl"
          />

          {/* Sport-matched subtle right-side athlete silhouette */}
          {primarySportKey.includes('kabaddi') ? (
            <svg
              aria-hidden="true"
              viewBox="0 0 240 160"
              className="pointer-events-none absolute right-2 top-16 w-56 h-40 sm:w-72 sm:h-48 opacity-[0.12] text-indigo-300"
              fill="currentColor"
            >
              <circle cx="82" cy="44" r="13" />
              <circle cx="154" cy="40" r="13" />
              <path d="M68 62c12-4 28-2 38 7l24-8 14 14-24 14 16 42-14 6-18-36-20 12-16 32-14-6 18-38-14-24z" />
              <path d="M168 58l24 28-12 10-16-18-8 30 16 36-14 6-18-38-8 24-14-4 14-48c4-14 18-24 36-26z" />
            </svg>
          ) : primarySportKey.includes('football') ? (
            <svg
              aria-hidden="true"
              viewBox="0 0 200 180"
              className="pointer-events-none absolute right-4 top-14 w-48 h-44 sm:w-60 sm:h-52 opacity-[0.12] text-indigo-300"
              fill="currentColor"
            >
              <circle cx="105" cy="36" r="14" />
              <path d="M98 54c-12 4-22 14-26 26l-14 22 12 8 14-18 10 20-26 36 14 8 24-30 18 18 12-12-20-24 10-22 22 10 6-14-28-14z" />
              <circle cx="52" cy="146" r="11" />
            </svg>
          ) : primarySportKey.includes('volleyball') ? (
            <svg
              aria-hidden="true"
              viewBox="0 0 200 180"
              className="pointer-events-none absolute right-4 top-14 w-48 h-44 sm:w-60 sm:h-52 opacity-[0.12] text-indigo-300"
              fill="currentColor"
            >
              <circle cx="104" cy="44" r="13" />
              <circle cx="136" cy="24" r="10" />
              <path d="M96 60c-14 6-24 18-28 32l14 6 12-20 10 28-12 42 15 4 12-34 18 32 14-8-22-46 14-22 14 14 10-10-22-22-31 4z" />
            </svg>
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 180 180"
              className="pointer-events-none absolute right-4 top-14 w-44 h-44 sm:w-56 sm:h-56 opacity-[0.12] text-indigo-300"
              fill="currentColor"
            >
              <circle cx="96" cy="40" r="14" />
              <path d="M90 58c-10 3-18 12-20 23l-6 29 14 4 6-24 8 18-12 42 15 4 13-39 14 39 15-4-16-49c3-14-4-29-17-37l21-15 24-21-7-8-24 19-28 9z" />
              <path d="M126 30l30-16 4 7-30 16z" />
            </svg>
          )}

          {/* Top Bar: MaidanLive Logo + Always-Visible Top-Right Action Icons */}
          <div className="relative flex items-center justify-between gap-3 mb-5">
            <div className="inline-flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#EA580C] flex items-center justify-center shadow-sm">
                <Play className="w-3 h-3 fill-white text-white ml-0.5" />
              </span>
              <span className="font-display font-extrabold text-base sm:text-lg tracking-tight">
                MaidanLive
              </span>
            </div>

            <div className="flex items-center gap-2">
              {!isOwnCard && player.userId && (
                <button
                  type="button"
                  disabled={followBusy}
                  onClick={() => void handleToggleFollow()}
                  aria-label={followStatus === 'ACCEPTED' ? 'Following player' : 'Follow player'}
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
                    followStatus === 'ACCEPTED'
                      ? 'bg-rose-500/20 border-rose-400/60 text-rose-300'
                      : 'bg-white/10 border-white/15 text-white hover:bg-white/20'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${followStatus === 'ACCEPTED' ? 'fill-rose-400' : ''}`} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                aria-label="Share player profile"
                className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 hover:bg-white/20 flex items-center justify-center transition-colors"
              >
                <Share2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setQrModalOpen(true)}
                aria-label="Show player QR code"
                className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 hover:bg-white/20 flex items-center justify-center transition-colors"
              >
                <QrCode className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Main Hero Identity + Actions + 4 KPI Cards */}
          <div className="relative space-y-5">
            <div className="flex items-start gap-4 sm:gap-6">
              {/* Rounded-Square Purple-Indigo Portrait + Overlapping Emerald Badge */}
              <div className="relative self-start shrink-0 pb-3">
                <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl overflow-hidden border-2 border-indigo-300/70 bg-gradient-to-br from-indigo-500 via-indigo-600 to-blue-800 shadow-[0_0_24px_rgba(99,102,241,0.3)] flex items-center justify-center">
                  {avatarSrc ? (
                    <img
                      src={avatarSrc}
                      alt={player.fullName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="font-display text-4xl sm:text-5xl font-extrabold text-white">
                      {getInitials(player.fullName)}
                    </span>
                  )}
                </div>

                <div className="absolute -bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap">
                  {player.isIdentityVerified ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold shadow-md border border-emerald-400/60">
                      <span>{isHi ? 'सत्यापित' : 'Verified'}</span>
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-600/95 text-white text-[11px] font-bold shadow-md border border-emerald-300/50">
                      <ShieldCheck className="w-3 h-3" />
                      <span>{isHi ? 'सक्रिय आईडी' : 'Active ID'}</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Player Name, Role Pill, Age, Location, Joined */}
              <div className="flex-1 min-w-0 space-y-2 pt-0.5">
                <div>
                  <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white break-words leading-tight">
                    {player.fullName}
                  </h1>
                  {primarySport && (
                    <div className="mt-1 flex items-center gap-2 flex-wrap text-sm sm:text-base text-slate-200 font-medium">
                      {(primarySport.playingRole || primarySport.playingPosition) && (
                        <span>
                          {primarySport.playingRole || primarySport.playingPosition} •
                        </span>
                      )}
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-indigo-500/30 border border-indigo-400/50 text-indigo-100 text-xs font-semibold">
                        {primarySport.sportName}
                      </span>
                      {primarySport.jerseyNumber && (
                        <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-white/10 text-amber-300 tabular-nums">
                          #{primarySport.jerseyNumber}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Age | Location */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs sm:text-sm text-slate-200">
                  {!player.isMinor && typeof player.ageYears === 'number' && (
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <CalendarDays className="w-4 h-4 text-indigo-300 shrink-0" />
                      {isHi ? `आयु: ${player.ageYears}` : `Age: ${player.ageYears}`}
                    </span>
                  )}
                  {!player.isMinor && typeof player.ageYears === 'number' && locationText && (
                    <span className="text-slate-500">|</span>
                  )}
                  {locationText && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-rose-400 shrink-0" />
                      {locationText}
                    </span>
                  )}
                </div>

                {/* Joined Date */}
                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-200">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-sky-400 shrink-0" />
                    {isHi ? `शामिल: ${joinedLabel}` : `Joined: ${joinedLabel}`}
                  </span>
                  {player.isMinor && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-200 text-[11px] font-semibold">
                      <Shield className="w-3 h-3" />
                      <span>{player.ageGroupLabel}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Player ID Pill + Availability Badge */}
            <div className="flex flex-wrap items-center gap-2.5">
              {player.uniquePlayerId && (
                <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#0B1733]/90 border border-white/10">
                  <span className="text-xs font-medium text-slate-300">
                    {isHi ? 'प्लेयर आईडी' : 'Player ID'}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyPlayerId()}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white text-slate-900 font-mono text-xs font-extrabold tabular-nums shadow-xs hover:bg-slate-100 transition-colors"
                    title={isHi ? 'प्लेयर आईडी कॉपी करें' : 'Copy Player ID'}
                  >
                    <span>{player.uniquePlayerId}</span>
                    {copiedId ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-indigo-600" />
                    )}
                  </button>
                </div>
              )}

              {player.availabilityStatus && player.availabilityStatus !== 'NONE' && (
                <div className="inline-flex flex-col sm:flex-row sm:items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/60 text-emerald-200 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                    <Users className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {player.availabilityStatus === 'OPEN_TO_JOIN'
                        ? isHi
                          ? 'टीम से जुड़ने को उपलब्ध'
                          : 'Open to Join Team'
                        : isHi
                          ? 'ट्रायल्स की तलाश में'
                          : 'Looking for Trials'}
                    </span>
                  </span>
                  {player.availabilityNote && (
                    <span className="text-slate-200/90 sm:border-l sm:border-emerald-400/35 sm:pl-2">
                      {player.availabilityNote}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* 4 Colored-Glow Stat KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              {heroKpis.map((kpi) => {
                const Icon = kpi.icon;
                return (
                  <div
                    key={kpi.label}
                    className={`rounded-2xl bg-[#0B1733]/90 border ${kpi.borderGlow} px-3.5 py-3 flex items-center gap-3`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl ${kpi.iconBg} flex items-center justify-center shrink-0 ${kpi.accent}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-lg sm:text-xl font-extrabold text-white leading-tight tabular-nums">
                        {kpi.value.toLocaleString()}
                      </div>
                      <div className="text-[11px] text-slate-300 truncate">{kpi.label}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* White Content Body with Pill Tab Navigation */}
        <div className="bg-slate-50/70 px-4 py-5 sm:px-7 sm:py-6 space-y-5">
          {player.isMinor && (
            <div className="bg-sky-50 border border-sky-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-sky-900 flex items-center gap-2.5">
              <Shield className="w-4 h-4 text-sky-600 shrink-0" />
              <span>
                {isHi
                  ? 'नाबालिग सुरक्षा सक्रिय: सार्वजनिक युवा प्रोफ़ाइल पर संपर्क नंबर, ईमेल और सटीक आयु स्वतः छिपाए जाते हैं।'
                  : 'Minor Protection Active: Contact details and exact age are automatically hidden on public youth profiles.'}
              </span>
            </div>
          )}

          {followError && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-medium text-red-700">
              {followError}
            </div>
          )}

          {/* Horizontal Scrollable Tabs */}
          <div className="bg-white border border-slate-200 rounded-2xl p-1.5 shadow-2xs overflow-x-auto">
            <div className="flex items-center gap-1 min-w-max">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[#4F46E5] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Player Details Card */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-4">
                  <div className="flex items-center gap-2.5">
                    <User className="w-5 h-5 text-[#4F46E5]" />
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      {isHi ? 'खिलाड़ी विवरण' : 'Player Details'}
                    </h2>
                  </div>

                  <dl className="divide-y divide-slate-100 text-sm">
                    <div className="py-2.5 flex items-center justify-between gap-4">
                      <dt className="text-slate-500">{isHi ? 'खेलने की भूमिका' : 'Playing Role'}</dt>
                      <dd className="font-semibold text-slate-900 text-right">
                        {primarySport?.playingRole || primarySport?.playingPosition || 'Athlete'}
                      </dd>
                    </div>
                    <div className="py-2.5 flex items-center justify-between gap-4">
                      <dt className="text-slate-500">{isHi ? 'मुख्य खेल' : 'Primary Sport'}</dt>
                      <dd className="font-semibold text-slate-900 text-right">
                        {primarySport?.sportName || '—'}
                      </dd>
                    </div>
                    {primarySport?.battingStyle && (
                      <div className="py-2.5 flex items-center justify-between gap-4">
                        <dt className="text-slate-500">{isHi ? 'बल्लेबाज़ी शैली' : 'Batting Style'}</dt>
                        <dd className="font-semibold text-slate-900 text-right">
                          {primarySport.battingStyle}
                        </dd>
                      </div>
                    )}
                    {primarySport?.bowlingStyle && (
                      <div className="py-2.5 flex items-center justify-between gap-4">
                        <dt className="text-slate-500">{isHi ? 'गेंदबाज़ी शैली' : 'Bowling Style'}</dt>
                        <dd className="font-semibold text-slate-900 text-right">
                          {primarySport.bowlingStyle}
                        </dd>
                      </div>
                    )}
                    {primarySport?.preferredFoot && (
                      <div className="py-2.5 flex items-center justify-between gap-4">
                        <dt className="text-slate-500">{isHi ? 'पसंदीदा पैर' : 'Preferred Foot'}</dt>
                        <dd className="font-semibold text-slate-900 text-right">
                          {primarySport.preferredFoot}
                        </dd>
                      </div>
                    )}
                    {primarySport?.experienceLevel && (
                      <div className="py-2.5 flex items-center justify-between gap-4">
                        <dt className="text-slate-500">{isHi ? 'अनुभव स्तर' : 'Experience Level'}</dt>
                        <dd className="font-semibold text-slate-900 text-right">
                          {primarySport.experienceLevel}
                        </dd>
                      </div>
                    )}
                    <div className="py-2.5 flex items-center justify-between gap-4">
                      <dt className="text-slate-500">{isHi ? 'स्थान' : 'Location'}</dt>
                      <dd className="font-semibold text-slate-900 text-right">
                        {[player.city, player.state, player.country].filter(Boolean).join(', ')}
                      </dd>
                    </div>
                    {player.email && (
                      <div className="py-2.5 flex items-center justify-between gap-4">
                        <dt className="text-slate-500 inline-flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5" />
                          {isHi ? 'ईमेल' : 'Email'}
                        </dt>
                        <dd className="font-semibold text-slate-900 text-right break-all">
                          {player.email}
                        </dd>
                      </div>
                    )}
                    {player.mobileNumber && (
                      <div className="py-2.5 flex items-center justify-between gap-4">
                        <dt className="text-slate-500 inline-flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5" />
                          {isHi ? 'फ़ोन' : 'Phone'}
                        </dt>
                        <dd className="font-mono font-semibold text-slate-900 text-right tabular-nums">
                          {player.mobileNumber}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>

                {/* Career Statistics Card */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Sparkles className="w-5 h-5 text-[#4F46E5]" />
                      <h2 className="font-display text-lg font-bold text-slate-900">
                        {isHi ? 'करियर आंकड़े' : 'Career Statistics'}
                      </h2>
                    </div>

                    <select
                      aria-label={isHi ? 'खेल के अनुसार आंकड़े फ़िल्टर करें' : 'Filter career stats by sport'}
                      value={careerFilter}
                      onChange={(e) => setCareerFilter(e.target.value)}
                      className="min-h-[36px] px-3 py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700"
                    >
                      <option value="ALL">{isHi ? 'सभी मैच' : 'All Matches'}</option>
                      {sportFilterOptions.map((sp) => (
                        <option key={sp} value={sp}>
                          {sp}
                        </option>
                      ))}
                    </select>
                  </div>

                  {effectiveCareerSport.includes('kabaddi') ? (
                    <>
                      <div className="grid grid-cols-3 gap-2.5">
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                          <div className="text-xs text-slate-500">{isHi ? 'रेड पॉइंट्स' : 'Raid Pts'}</div>
                          <div className="font-display text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                            {cardStats.kabaddi.raidPoints}
                          </div>
                        </div>
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                          <div className="text-xs text-slate-500">{isHi ? 'टैकल पॉइंट्स' : 'Tackle Pts'}</div>
                          <div className="font-display text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                            {cardStats.kabaddi.tacklePoints}
                          </div>
                        </div>
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                          <div className="text-xs text-slate-500">{isHi ? 'मैच' : 'Matches'}</div>
                          <div className="font-display text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                            {cardStats.kabaddi.matches}
                          </div>
                        </div>
                      </div>
                      <div className="space-y-2.5">
                        <div className="rounded-xl bg-sky-50/90 border border-sky-100 px-4 py-3">
                          <div className="text-xs font-bold text-indigo-700 mb-1">
                            {isHi ? 'रेडिंग' : 'Raiding'}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
                            <span>
                              Total Pts <strong className="text-slate-900">{cardStats.kabaddi.totalPoints}</strong>
                            </span>
                            <span>
                              Bonus <strong className="text-slate-900">{cardStats.kabaddi.bonusPoints}</strong>
                            </span>
                            <span>
                              Super Raids <strong className="text-slate-900">{cardStats.kabaddi.superRaids}</strong>
                            </span>
                          </div>
                        </div>
                        <div className="rounded-xl bg-emerald-50/90 border border-emerald-100 px-4 py-3">
                          <div className="text-xs font-bold text-emerald-700 mb-1">
                            {isHi ? 'डिफेंस' : 'Defense'}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
                            <span>
                              Tackles <strong className="text-slate-900">{cardStats.kabaddi.tacklePoints}</strong>
                            </span>
                            <span>
                              Super Tackles <strong className="text-slate-900">{cardStats.kabaddi.superTackles}</strong>
                            </span>
                          </div>
                        </div>
                      </div>
                    </>
                  ) : effectiveCareerSport.includes('football') ? (
                    <>
                      <div className="grid grid-cols-3 gap-2.5">
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                          <div className="text-xs text-slate-500">{isHi ? 'गोल' : 'Goals'}</div>
                          <div className="font-display text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                            {cardStats.football.goals}
                          </div>
                        </div>
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                          <div className="text-xs text-slate-500">{isHi ? 'असिस्ट' : 'Assists'}</div>
                          <div className="font-display text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                            {cardStats.football.assists}
                          </div>
                        </div>
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                          <div className="text-xs text-slate-500">{isHi ? 'मैच' : 'Matches'}</div>
                          <div className="font-display text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                            {cardStats.football.matches}
                          </div>
                        </div>
                      </div>
                      <div className="space-y-2.5">
                        <div className="rounded-xl bg-sky-50/90 border border-sky-100 px-4 py-3">
                          <div className="text-xs font-bold text-indigo-700 mb-1">
                            {isHi ? 'आक्रमण और रक्षा' : 'Attack & Goalkeeping'}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
                            <span>
                              Saves <strong className="text-slate-900">{cardStats.football.saves}</strong>
                            </span>
                            <span>
                              Yellow <strong className="text-slate-900">{cardStats.football.yellowCards}</strong>
                            </span>
                            <span>
                              Red <strong className="text-slate-900">{cardStats.football.redCards}</strong>
                            </span>
                          </div>
                        </div>
                      </div>
                    </>
                  ) : effectiveCareerSport.includes('volleyball') ? (
                    <>
                      <div className="grid grid-cols-3 gap-2.5">
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                          <div className="text-xs text-slate-500">{isHi ? 'अटैक' : 'Attack Pts'}</div>
                          <div className="font-display text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                            {cardStats.volleyball.attackPoints}
                          </div>
                        </div>
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                          <div className="text-xs text-slate-500">{isHi ? 'ब्लॉक' : 'Block Pts'}</div>
                          <div className="font-display text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                            {cardStats.volleyball.blockPoints}
                          </div>
                        </div>
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                          <div className="text-xs text-slate-500">{isHi ? 'मैच' : 'Matches'}</div>
                          <div className="font-display text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                            {cardStats.volleyball.matches}
                          </div>
                        </div>
                      </div>
                      <div className="rounded-xl bg-emerald-50/90 border border-emerald-100 px-4 py-3">
                        <div className="text-xs font-bold text-emerald-700 mb-1">
                          {isHi ? 'सर्विस' : 'Serving'}
                        </div>
                        <div className="text-xs text-slate-600 tabular-nums">
                          Serve Aces <strong className="text-slate-900">{cardStats.volleyball.serveAces}</strong>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="grid grid-cols-3 gap-2.5">
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                          <div className="text-xs text-slate-500">{isHi ? 'रन' : 'Runs'}</div>
                          <div className="font-display text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                            {cardStats.cricket.runs.toLocaleString()}
                          </div>
                        </div>
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                          <div className="text-xs text-slate-500">{isHi ? 'विकेट' : 'Wickets'}</div>
                          <div className="font-display text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                            {cardStats.cricket.wickets}
                          </div>
                        </div>
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                          <div className="text-xs text-slate-500">{isHi ? 'मैच' : 'Matches'}</div>
                          <div className="font-display text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                            {cardStats.cricket.matches || cardStats.summary.matchesCount}
                          </div>
                        </div>
                      </div>
                      <div className="space-y-2.5">
                        <div className="rounded-xl bg-sky-50/90 border border-sky-100 px-4 py-3">
                          <div className="text-xs font-bold text-indigo-700 mb-1">
                            {isHi ? 'बल्लेबाज़ी' : 'Batting'}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
                            <span>
                              Avg <strong className="text-slate-900">{cardStats.cricket.battingAverage}</strong>
                            </span>
                            <span>
                              SR <strong className="text-slate-900">{cardStats.cricket.strikeRate}</strong>
                            </span>
                            <span>
                              HS <strong className="text-slate-900">{cardStats.cricket.highestScore}</strong>
                            </span>
                          </div>
                        </div>
                        <div className="rounded-xl bg-emerald-50/90 border border-emerald-100 px-4 py-3">
                          <div className="text-xs font-bold text-emerald-700 mb-1">
                            {isHi ? 'गेंदबाज़ी' : 'Bowling'}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
                            <span>
                              Avg <strong className="text-slate-900">{cardStats.cricket.bowlingAverage}</strong>
                            </span>
                            <span>
                              Econ <strong className="text-slate-900">{cardStats.cricket.economy}</strong>
                            </span>
                            <span>
                              BBI <strong className="text-slate-900">{cardStats.cricket.bestBowling}</strong>
                            </span>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Bottom 2-Col Overview Row: Academies + Achievements */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Academies Card */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <GraduationCap className="w-5 h-5 text-[#4F46E5]" />
                      <h2 className="font-display text-lg font-bold text-slate-900">
                        {isHi ? 'अकादमियां' : 'Academies'}{' '}
                        <span className="text-slate-400 font-semibold">
                          ({player.linkedAcademies.length})
                        </span>
                      </h2>
                    </div>
                    {player.linkedAcademies.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('academies')}
                        className="text-xs font-semibold text-[#4F46E5] hover:underline"
                      >
                        {isHi ? 'सभी देखें' : 'View all'}
                      </button>
                    )}
                  </div>

                  {player.linkedAcademies.length === 0 ? (
                    <p className="text-sm text-slate-500 py-2">
                      {isHi ? 'अभी कोई अकादमी संबद्ध नहीं है।' : 'No academy affiliations linked yet.'}
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {player.linkedAcademies.slice(0, 3).map((ac) => (
                        <Link
                          key={ac.id}
                          to={`/academies/${ac.id}`}
                          className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-slate-50/70 transition-colors"
                        >
                          <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 overflow-hidden flex items-center justify-center shrink-0">
                            {ac.logoUrl ? (
                              <img
                                src={resolveApiMediaUrl(ac.logoUrl)}
                                alt={ac.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Building2 className="w-5 h-5 text-indigo-600" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-sm text-slate-900 truncate">{ac.name}</span>
                              {ac.isVerified !== false && (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              )}
                            </div>
                            <div className="text-xs text-slate-500">
                              {ac.joinedAt
                                ? `${isHi ? 'शामिल' : 'Joined'}: ${formatShortDate(ac.joinedAt)}`
                                : [ac.city, ac.state].filter(Boolean).join(', ')}
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                {/* Achievements Card */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Medal className="w-5 h-5 text-[#4F46E5]" />
                      <h2 className="font-display text-lg font-bold text-slate-900">
                        {isHi ? 'उपलब्धियां' : 'Achievements'}
                      </h2>
                    </div>
                    {player.verifiedAchievements.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('achievements')}
                        className="text-xs font-semibold text-[#4F46E5] hover:underline"
                      >
                        {isHi ? 'सभी देखें' : 'View all'}
                      </button>
                    )}
                  </div>

                  {player.verifiedAchievements.length === 0 ? (
                    <p className="text-sm text-slate-500 py-2">
                      {isHi
                        ? 'इस प्रोफ़ाइल पर अभी तक कोई सत्यापित उपलब्धि प्रकाशित नहीं है।'
                        : 'No verified achievements published on this profile yet.'}
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {player.verifiedAchievements.slice(0, 3).map((ach) => (
                        <div
                          key={ach.id}
                          className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/40"
                        >
                          <div className="w-9 h-9 rounded-lg bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                            <Trophy className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-sm text-slate-900 truncate">
                              {ach.title}
                            </div>
                            <div className="text-xs text-slate-500 truncate">
                              {ach.level} · {ach.sportName} · <span className="tabular-nums">{ach.year}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Skill Reels Showcase */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Film className="w-5 h-5 text-[#EA580C]" />
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      {isHi ? 'स्किल रील्स शोकेस' : 'Skill Reels Showcase'}
                      {playerReelsQuery.data?.reels?.length ? (
                        <span className="text-slate-400 font-semibold ml-1.5 tabular-nums">
                          ({playerReelsQuery.data.reels.length})
                        </span>
                      ) : null}
                    </h2>
                  </div>
                  <Link
                    to="/skills"
                    className="text-xs font-semibold text-[#EA580C] hover:underline"
                  >
                    {isHi ? 'स्किल्स फ़ीड देखें' : 'Explore Skills Feed →'}
                  </Link>
                </div>

                {playerReelsQuery.isPending ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                    {Array.from({ length: 3 }).map((_, idx) => (
                      <div key={idx} className="aspect-[9/16] rounded-xl bg-slate-100 animate-pulse" />
                    ))}
                  </div>
                ) : (playerReelsQuery.data?.reels || []).length === 0 ? (
                  <p className="text-sm text-slate-500 py-1">
                    {isHi
                      ? 'इस खिलाड़ी द्वारा अभी तक कोई स्किल वीडियो अपलोड नहीं किया गया है।'
                      : 'No skill highlight reels uploaded by this athlete yet.'}
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                    {(playerReelsQuery.data?.reels || []).map((reel) => {
                      const thumbSrc = resolveApiMediaUrl(reel.thumbnailUrl);
                      return (
                        <Link
                          key={reel.id}
                          to={`/skills/${reel.id}`}
                          className="group relative aspect-[9/16] rounded-xl overflow-hidden bg-slate-900 border border-slate-200 hover:border-[#EA580C] transition-colors"
                        >
                          {thumbSrc ? (
                            <img
                              src={thumbSrc}
                              alt={reel.caption || `${player.fullName} skill clip`}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-white/30">
                              <Film className="w-7 h-7" />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                          <div className="absolute inset-x-2 bottom-2 space-y-0.5 text-white">
                            <p className="text-[11px] font-bold truncate">
                              {reel.skillTag || reel.sportType || 'Skill Clip'}
                            </p>
                            <p className="text-[10px] text-white/80 tabular-nums truncate">
                              {[reel.sportType, `${(reel.viewsCount || 0).toLocaleString()} views`]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: FULL MULTI-SPORT STATS */}
          {activeTab === 'stats' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {player.sports.map((sp, idx) => (
                  <div
                    key={`${sp.sportName}-${idx}`}
                    className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-bold text-slate-900">
                        {sp.sportName}
                      </h3>
                      {sp.jerseyNumber && (
                        <span className="px-2.5 py-0.5 rounded bg-slate-900 text-white font-mono text-xs font-bold tabular-nums">
                          #{sp.jerseyNumber}
                        </span>
                      )}
                    </div>
                    <dl className="grid grid-cols-2 gap-3 text-sm">
                      {sp.playingRole && (
                        <div>
                          <dt className="text-xs text-slate-500">Role</dt>
                          <dd className="font-semibold text-slate-800">{sp.playingRole}</dd>
                        </div>
                      )}
                      {sp.playingPosition && (
                        <div>
                          <dt className="text-xs text-slate-500">Position</dt>
                          <dd className="font-semibold text-slate-800">{sp.playingPosition}</dd>
                        </div>
                      )}
                      {sp.battingStyle && (
                        <div>
                          <dt className="text-xs text-slate-500">Batting</dt>
                          <dd className="font-semibold text-slate-800">{sp.battingStyle}</dd>
                        </div>
                      )}
                      {sp.bowlingStyle && (
                        <div>
                          <dt className="text-xs text-slate-500">Bowling</dt>
                          <dd className="font-semibold text-slate-800">{sp.bowlingStyle}</dd>
                        </div>
                      )}
                      {sp.preferredFoot && (
                        <div>
                          <dt className="text-xs text-slate-500">Foot</dt>
                          <dd className="font-semibold text-slate-800">{sp.preferredFoot}</dd>
                        </div>
                      )}
                      {sp.experienceLevel && (
                        <div>
                          <dt className="text-xs text-slate-500">Experience</dt>
                          <dd className="font-semibold text-slate-800">{sp.experienceLevel}</dd>
                        </div>
                      )}
                    </dl>
                  </div>
                ))}
              </div>

              {(() => {
                const sportNamesLower = player.sports.map((s) => (s.sportName || '').toLowerCase());
                const showCricket =
                  sportNamesLower.some((s) => s.includes('cricket')) || cardStats.cricket.matches > 0;
                const showKabaddi =
                  sportNamesLower.some((s) => s.includes('kabaddi')) || cardStats.kabaddi.matches > 0;
                const showFootball =
                  sportNamesLower.some((s) => s.includes('football')) || cardStats.football.matches > 0;
                const showVolleyball =
                  sportNamesLower.some((s) => s.includes('volleyball')) || cardStats.volleyball.matches > 0;

                if (!showCricket && !showKabaddi && !showFootball && !showVolleyball) {
                  return null;
                }

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {showCricket && (
                      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
                        <h3 className="font-display font-bold text-slate-900">
                          {isHi ? 'क्रिकेट आँकड़े' : 'Cricket Totals'}
                        </h3>
                        <p className="text-xs text-slate-600 tabular-nums leading-relaxed">
                          Matches: <strong>{cardStats.cricket.matches}</strong> · Runs: <strong>{cardStats.cricket.runs}</strong> · Avg: <strong>{cardStats.cricket.battingAverage}</strong> · SR: <strong>{cardStats.cricket.strikeRate}</strong> · HS: <strong>{cardStats.cricket.highestScore}</strong>
                        </p>
                        <p className="text-xs text-slate-600 tabular-nums leading-relaxed">
                          Wickets: <strong>{cardStats.cricket.wickets}</strong> · Bowl Avg: <strong>{cardStats.cricket.bowlingAverage}</strong> · Econ: <strong>{cardStats.cricket.economy}</strong> · BBI: <strong>{cardStats.cricket.bestBowling}</strong> · Catches: <strong>{cardStats.cricket.catches}</strong>
                        </p>
                      </div>
                    )}

                    {(showKabaddi || showFootball || showVolleyball) && (
                      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
                        <h3 className="font-display font-bold text-slate-900">
                          {[
                            showKabaddi ? 'Kabaddi' : '',
                            showFootball ? 'Football' : '',
                            showVolleyball ? 'Volleyball' : '',
                          ]
                            .filter(Boolean)
                            .join(', ')}{' '}
                          {isHi ? 'आँकड़े' : 'Totals'}
                        </h3>
                        {showKabaddi && (
                          <p className="text-xs text-slate-600 tabular-nums">
                            <strong>Kabaddi:</strong> {cardStats.kabaddi.matches}M · {cardStats.kabaddi.raidPoints} Raid · {cardStats.kabaddi.tacklePoints} Tackle · {cardStats.kabaddi.superRaids} Super Raids
                          </p>
                        )}
                        {showFootball && (
                          <p className="text-xs text-slate-600 tabular-nums">
                            <strong>Football:</strong> {cardStats.football.matches}M · {cardStats.football.goals} Goals · {cardStats.football.assists} Assists · {cardStats.football.saves} Saves
                          </p>
                        )}
                        {showVolleyball && (
                          <p className="text-xs text-slate-600 tabular-nums">
                            <strong>Volleyball:</strong> {cardStats.volleyball.matches}M · {cardStats.volleyball.attackPoints} Attack · {cardStats.volleyball.blockPoints} Block · {cardStats.volleyball.serveAces} Aces
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* TAB 3: MATCH HISTORY */}
          {activeTab === 'matches' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {isHi ? `मैच इतिहास (${cardStats.matchHistory.length})` : `Match History (${cardStats.matchHistory.length})`}
              </h2>
              {cardStats.matchHistory.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">
                  {isHi
                    ? 'अभी तक कोई रिकॉर्ड किया गया मैच उपलब्ध नहीं है।'
                    : 'No recorded match performances yet.'}
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {cardStats.matchHistory.map((m) => (
                    <Link
                      key={m.matchId}
                      to={`/match/${m.matchId}`}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50 px-2 rounded-xl transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-sm text-slate-900">
                            {m.matchTitle || `${m.teamAName} vs ${m.teamBName}`}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-semibold">
                            {m.sportType}
                          </span>
                          {m.isMvp && (
                            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[11px] font-bold">
                              ★ MVP
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {[m.tournamentName, formatShortDate(m.matchDate), m.resultDescription]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                      <div className="text-xs font-bold text-indigo-700 tabular-nums shrink-0">
                        {m.performanceSummary || m.status}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: TOURNAMENTS */}
          {activeTab === 'tournaments' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {isHi ? `टूर्नामेंट (${cardStats.tournaments.length})` : `Tournaments (${cardStats.tournaments.length})`}
              </h2>
              {cardStats.tournaments.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">
                  {isHi ? 'अभी तक किसी टूर्नामेंट में भागीदारी दर्ज नहीं है।' : 'No tournament participations recorded yet.'}
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {cardStats.tournaments.map((t) => (
                    <Link
                      key={t.id}
                      to={`/tournaments/${t.id}`}
                      className="border border-slate-200 rounded-xl p-4 flex items-center gap-3.5 hover:border-indigo-300 transition-colors"
                    >
                      <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 overflow-hidden">
                        {t.logoUrl ? (
                          <img src={resolveApiMediaUrl(t.logoUrl)} alt={t.name} className="w-full h-full object-cover" />
                        ) : (
                          <Trophy className="w-5 h-5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-sm text-slate-900 truncate">{t.name}</div>
                        <div className="text-xs text-slate-500 truncate">
                          {t.sportType}
                          {t.teamName ? ` · Team: ${t.teamName}` : ''}
                          {t.location ? ` · ${t.location}` : ''}
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-semibold shrink-0">
                        {t.status}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: ACADEMIES */}
          {activeTab === 'academies' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {isHi ? `अकादमी संबद्धताएं (${player.linkedAcademies.length})` : `Academy Affiliations (${player.linkedAcademies.length})`}
              </h2>
              {player.linkedAcademies.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">
                  {isHi ? 'कोई अकादमी संबद्ध नहीं है।' : 'No academy affiliations linked.'}
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {player.linkedAcademies.map((ac) => (
                    <Link
                      key={ac.id}
                      to={`/academies/${ac.id}`}
                      className="border border-slate-200 rounded-xl p-4 flex items-center gap-3.5 hover:border-indigo-300 transition-colors"
                    >
                      <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0 overflow-hidden">
                        {ac.logoUrl ? (
                          <img src={resolveApiMediaUrl(ac.logoUrl)} alt={ac.name} className="w-full h-full object-cover" />
                        ) : (
                          <Building2 className="w-5 h-5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-slate-900 truncate">{ac.name}</span>
                          {ac.isVerified !== false && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {[ac.city, ac.state].filter(Boolean).join(', ')}
                          {ac.joinedAt ? ` · Joined ${formatShortDate(ac.joinedAt)}` : ''}
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 6: ACHIEVEMENTS */}
          {activeTab === 'achievements' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {isHi
                    ? `सत्यापित उपलब्धियां (${player.verifiedAchievements.length})`
                    : `Verified Achievements (${player.verifiedAchievements.length})`}
                </h2>
                <span className="text-xs text-slate-500">
                  {isHi ? 'MaidanLive द्वारा प्रमाणित' : 'Proof-verified by MaidanLive'}
                </span>
              </div>

              {player.verifiedAchievements.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">
                  {isHi
                    ? 'अभी तक कोई सत्यापित उपलब्धि प्रकाशित नहीं है।'
                    : 'No verified achievements have been published on this profile yet.'}
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {player.verifiedAchievements.map((ach) => (
                    <div
                      key={ach.id}
                      className="border border-amber-200 bg-amber-50/30 rounded-xl p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-amber-100 text-amber-800 text-xs font-bold">
                          <Award className="w-3.5 h-3.5" />
                          {ach.level}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 tabular-nums">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {ach.year}
                        </span>
                      </div>
                      <h3 className="font-bold text-slate-900 text-sm">{ach.title}</h3>
                      <p className="text-xs font-medium text-slate-600">
                        {ach.sportName}
                        {ach.organizationOrTournament ? ` · ${ach.organizationOrTournament}` : ''}
                      </p>
                      {ach.description && (
                        <p className="text-xs text-slate-500 leading-relaxed">{ach.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Bottom Card Footer Action Bar */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            {!isOwnCard && (player.userId || player.uniquePlayerId) && (
              <button
                type="button"
                onClick={() => setInviteOpen(true)}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold transition-colors shadow-xs"
              >
                <UserPlus className="w-4 h-4 text-[#EA580C]" />
                <span>{isHi ? 'टीम में आमंत्रित करें' : 'Invite to Team'}</span>
              </button>
            )}

            {!isOwnCard && player.userId && (
              <button
                type="button"
                disabled={followBusy}
                onClick={() => void handleToggleFollow()}
                className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-bold border transition-colors ${
                  followStatus === 'ACCEPTED'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                    : followStatus === 'PENDING'
                      ? 'bg-amber-50 border-amber-300 text-amber-800'
                      : 'bg-indigo-50 border-indigo-300 text-[#4F46E5] hover:bg-indigo-100'
                }`}
              >
                {followStatus === 'ACCEPTED' ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>{isHi ? 'फ़ॉलो कर रहे हैं' : 'Following'}</span>
                  </>
                ) : followStatus === 'PENDING' ? (
                  <span>{isHi ? 'अनुरोध भेजा गया' : 'Requested'}</span>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>{isHi ? 'फ़ॉलो करें' : 'Follow'}</span>
                  </>
                )}
                {followersCount > 0 && (
                  <span className="text-xs font-mono opacity-80 tabular-nums">({followersCount})</span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-sm font-semibold transition-colors"
            >
              <Share2 className="w-4 h-4 text-[#4F46E5]" />
              <span>{isHi ? 'प्रोफ़ाइल शेयर करें' : 'Share Profile'}</span>
            </button>

            <button
              type="button"
              onClick={() => setQrModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-sm font-semibold transition-colors"
            >
              <QrCode className="w-4 h-4 text-[#4F46E5]" />
              <span>{isHi ? 'QR देखें' : 'View QR'}</span>
            </button>

            {!isOwnCard && player.userId && (
              <button
                type="button"
                onClick={() =>
                  navigate(
                    customerUser
                      ? `/messages?userId=${encodeURIComponent(player.userId || '')}`
                      : '/login'
                  )
                }
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-semibold transition-colors shadow-xs"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{isHi ? 'चैट' : 'Chat'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setChatShareOpen(true)}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-orange-50 border border-orange-200 hover:bg-orange-100 text-[#EA580C] text-sm font-semibold transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>{isHi ? 'चैट में भेजें' : 'Send in Chat'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Enlarged QR Verification Modal */}
      <Modal
        open={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        title={isHi ? 'डिजिटल प्लेयर कार्ड QR कोड' : 'Digital Player Card QR Code'}
        subtitle={player.uniquePlayerId || player.fullName}
        maxWidthClass="max-w-sm"
      >
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
            {qrDataUrl ? (
              <img src={qrDataUrl} alt="Player QR Code" className="w-56 h-56 object-contain" />
            ) : (
              <QrCode className="w-24 h-24 text-slate-400" />
            )}
          </div>
          <div className="space-y-1">
            <p className="font-bold text-slate-900">{player.fullName}</p>
            {player.uniquePlayerId && (
              <p className="font-mono text-xs font-bold text-indigo-700 tabular-nums">
                {player.uniquePlayerId}
              </p>
            )}
            <p className="text-xs text-slate-500 break-all">{publicUrl}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setQrModalOpen(false);
              setShareOpen(true);
            }}
            className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#4F46E5] hover:bg-indigo-700 text-white text-sm font-bold"
          >
            {isHi ? 'पूर्ण कार्ड डाउनलोड / शेयर करें' : 'Download / Share Full Card'}
          </button>
        </div>
      </Modal>

      <SharePlayerProfileModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        player={player}
      />

      <ShareContentModal
        open={chatShareOpen}
        onClose={() => setChatShareOpen(false)}
        payload={{
          mode: 'player',
          playerProfileId: player.id,
          uniquePlayerId: player.uniquePlayerId || player.id,
          fullName: player.fullName,
        }}
      />

      <InvitePlayerToTeamModal
        open={inviteOpen}
        player={{
          userId: player.userId,
          uniquePlayerId: player.uniquePlayerId,
          name: player.fullName,
          avatarUrl: avatarSrc,
          sportHint: primarySport?.sportName,
          city: locationText,
        }}
        onClose={() => setInviteOpen(false)}
      />
    </div>
  );
}
