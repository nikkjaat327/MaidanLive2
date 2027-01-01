import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import QRCode from "qrcode";
import { scrollTabIntoSmartView } from "../../utils/smartTabScroll.ts";
import { derivePlayerMilestones } from "../../utils/playerMilestones.ts";
import {
  Award,
  BadgeCheck,
  BarChart3,
  Briefcase,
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
} from "lucide-react";
import {
  extractApiError,
  resolveApiMediaUrl,
} from "../../services/api/httpClient.ts";
import { CACHE_POLICIES } from "../../cache/queryKeys.ts";
import { DetailPageSkeleton } from "../../components/common/LoadingSkeleton.tsx";
import { ErrorState } from "../../components/common/ErrorState.tsx";
import { OfflineState } from "../../components/common/OfflineState.tsx";
import { Modal } from "../../components/common/Modal.tsx";
import { AppImage } from "../../components/common/AppImage.tsx";
import { VideoThumbnail } from "../../components/common/VideoThumbnail.tsx";
import heroStadiumBanner from "../../assets/images/profile_stadium_banner_1797852696116.jpg";
import { SportCardBackdrop } from "../../components/players/SportCardBackdrop.tsx";
import { SharePlayerProfileModal } from "../../components/players/SharePlayerProfileModal.tsx";
import { InvitePlayerToTeamModal } from "../../components/players/InvitePlayerToTeamModal.tsx";
import { ShareContentModal } from "../../components/community/ShareContentModal.tsx";
import { useOnlineStatus } from "../../hooks/useOnlineStatus.ts";
import { useVerifiedPlayerDetailQuery } from "../../hooks/queries/usePlayersQueries.ts";
import { useScrollRestoration } from "../../hooks/useScrollRestoration.ts";
import { useLanguage } from "../../context/LanguageContext.tsx";
import { useAuth } from "../../hooks/useAuth.ts";
import { communityService } from "../../services/community/communityService.ts";
import { reelService } from "../../services/community/reelService.ts";
import { buildVerifiedPlayerUrl } from "../../utils/shareUrl.ts";
import type { PublicPlayerCardStats } from "../../types/index.ts";

type CardTabId =
  | "overview"
  | "stats"
  | "matches"
  | "tournaments"
  | "academies"
  | "achievements";

function formatShortDate(raw?: string | null): string {
  if (!raw) return "—";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getInitials(name: string): string {
  const first = name.trim().charAt(0).toUpperCase();
  return first || "P";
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
    bestBowling: "—",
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
  const isHi = language === "hi";
  const navigate = useNavigate();
  const { customerUser } = useAuth();
  const { identifier = "" } = useParams();
  const isOnline = useOnlineStatus();
  const playerQuery = useVerifiedPlayerDetailQuery(identifier);
  const player = playerQuery.data || null;
  const loading = playerQuery.isLoading && !player;
  const error = playerQuery.isError
    ? extractApiError(
        playerQuery.error,
        isHi ? "खिलाड़ी प्रोफ़ाइल नहीं मिली।" : "Player profile not found.",
      )
    : null;

  const [activeTab, setActiveTab] = useState<CardTabId>("overview");
  const [careerFilter, setCareerFilter] = useState<string>("ALL");
  const [copiedId, setCopiedId] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [chatShareOpen, setChatShareOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [followStatus, setFollowStatus] = useState<
    "NONE" | "PENDING" | "ACCEPTED"
  >("NONE");
  const [followersCount, setFollowersCount] = useState<number>(0);
  const [followBusy, setFollowBusy] = useState(false);
  const [followError, setFollowError] = useState<string | null>(null);

  const playerReelsQuery = useQuery({
    queryKey: ["reels", "playerShowcase", player?.userId || ""],
    queryFn: () =>
      reelService.listReels(
        { authorId: player!.userId!, limit: 6 },
        Boolean(customerUser),
      ),
    enabled: Boolean(player?.userId),
    staleTime: CACHE_POLICIES.communityFeed.staleTime,
  });

  useScrollRestoration(`verified-player-${identifier}`, { ready: !loading });

  useEffect(() => {
    if (!player) return;
    setFollowStatus(player.followStatus || "NONE");
    setFollowersCount(Number(player.followersCount || 0));
  }, [player]);

  const publicUrl = useMemo(() => {
    if (!player) return "";
    return buildVerifiedPlayerUrl(player.uniquePlayerId || player.id);
  }, [player]);

  useEffect(() => {
    if (!publicUrl) return;
    let cancelled = false;
    QRCode.toDataURL(publicUrl, {
      width: 240,
      margin: 1,
      color: { dark: "#0F172A", light: "#FFFFFF" },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl("");
      });
    return () => {
      cancelled = true;
    };
  }, [publicUrl]);

  const cardStats = player?.cardStats || EMPTY_CARD_STATS;
  const primarySport = player?.sports?.[0];
  const primarySportKey = (primarySport?.sportName || "").toLowerCase();

  const sportFilterOptions = useMemo(() => {
    const registered = (player?.sports || [])
      .map((s) => s.sportName)
      .filter(Boolean);
    const played = [
      cardStats.cricket.matches > 0 ? "Cricket" : "",
      cardStats.kabaddi.matches > 0 ? "Kabaddi" : "",
      cardStats.football.matches > 0 ? "Football" : "",
      cardStats.volleyball.matches > 0 ? "Volleyball" : "",
    ].filter(Boolean);
    return Array.from(new Set([...registered, ...played]));
  }, [player?.sports, cardStats]);

  const effectiveCareerSport = useMemo(() => {
    if (careerFilter !== "ALL") return careerFilter.toLowerCase();
    if (cardStats.cricket.matches > 0 || primarySportKey.includes("cricket"))
      return "cricket";
    if (cardStats.kabaddi.matches > 0 || primarySportKey.includes("kabaddi"))
      return "kabaddi";
    if (cardStats.football.matches > 0 || primarySportKey.includes("football"))
      return "football";
    if (
      cardStats.volleyball.matches > 0 ||
      primarySportKey.includes("volleyball")
    )
      return "volleyball";
    return "cricket";
  }, [careerFilter, cardStats, primarySportKey]);

  const heroKpis = useMemo(() => {
    const base = [
      {
        label: isHi ? "टूर्नामेंट" : "Tournaments",
        value: cardStats.summary.tournamentsCount,
        icon: Trophy,
        accent: "text-amber-300",
        borderGlow: "border-amber-400/30",
        iconBg: "bg-amber-500/15",
      },
      {
        label: isHi ? "मैच" : "Matches",
        value: cardStats.summary.matchesCount,
        icon: BarChart3,
        accent: "text-sky-300",
        borderGlow: "border-sky-400/30",
        iconBg: "bg-sky-500/15",
      },
    ];
    if (primarySportKey.includes("kabaddi")) {
      return [
        ...base,
        {
          label: isHi ? "रेड पॉइंट्स" : "Raid Pts",
          value: cardStats.kabaddi.raidPoints,
          icon: Sparkles,
          accent: "text-purple-300",
          borderGlow: "border-indigo-400/30",
          iconBg: "bg-indigo-500/15",
        },
        {
          label: isHi ? "टैकल पॉइंट्स" : "Tackle Pts",
          value: cardStats.kabaddi.tacklePoints,
          icon: ShieldCheck,
          accent: "text-emerald-300",
          borderGlow: "border-emerald-400/30",
          iconBg: "bg-emerald-500/15",
        },
      ];
    }
    if (primarySportKey.includes("football")) {
      return [
        ...base,
        {
          label: isHi ? "गोल" : "Goals",
          value: cardStats.football.goals,
          icon: Sparkles,
          accent: "text-purple-300",
          borderGlow: "border-indigo-400/30",
          iconBg: "bg-indigo-500/15",
        },
        {
          label: isHi ? "असिस्ट" : "Assists",
          value: cardStats.football.assists,
          icon: Award,
          accent: "text-emerald-300",
          borderGlow: "border-emerald-400/30",
          iconBg: "bg-emerald-500/15",
        },
      ];
    }
    if (primarySportKey.includes("volleyball")) {
      return [
        ...base,
        {
          label: isHi ? "अटैक पॉइंट्स" : "Attack Pts",
          value: cardStats.volleyball.attackPoints,
          icon: Sparkles,
          accent: "text-purple-300",
          borderGlow: "border-indigo-400/30",
          iconBg: "bg-indigo-500/15",
        },
        {
          label: isHi ? "ब्लॉक पॉइंट्स" : "Block Pts",
          value: cardStats.volleyball.blockPoints,
          icon: ShieldCheck,
          accent: "text-emerald-300",
          borderGlow: "border-emerald-400/30",
          iconBg: "bg-emerald-500/15",
        },
      ];
    }
    return [
      ...base,
      {
        label: isHi ? "रन" : "Runs",
        value: cardStats.cricket.runs || cardStats.summary.runs,
        icon: Sparkles,
        accent: "text-purple-300",
        borderGlow: "border-indigo-400/30",
        iconBg: "bg-indigo-500/15",
      },
      {
        label: isHi ? "विकेट" : "Wickets",
        value: cardStats.cricket.wickets || cardStats.summary.wickets,
        icon: Award,
        accent: "text-emerald-300",
        borderGlow: "border-emerald-400/30",
        iconBg: "bg-emerald-500/15",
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
      navigate("/login");
      return;
    }
    setFollowBusy(true);
    setFollowError(null);
    try {
      const res = await communityService.toggleFollowUser(player.userId);
      setFollowStatus(res.followStatus);
      setFollowersCount(Number(res.followersCount ?? followersCount));
    } catch (err) {
      setFollowError(extractApiError(err, "Could not update follow status."));
    } finally {
      setFollowBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <DetailPageSkeleton />
      </div>
    );
  }

  if (error || !player) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-5">
        {!isOnline && !player ? (
          <OfflineState onRetry={() => void playerQuery.refetch()} />
        ) : (
          <ErrorState
            title={
              isHi ? "प्रोफ़ाइल उपलब्ध नहीं है" : "Player profile unavailable"
            }
            message={
              error ||
              (isHi
                ? "खिलाड़ी प्रोफ़ाइल नहीं मिली।"
                : "Player profile not found.")
            }
            onRetry={() => void playerQuery.refetch()}
          />
        )}
      </div>
    );
  }

  const isOwnCard = Boolean(
    customerUser?.id && player.userId && customerUser.id === player.userId,
  );
  const avatarSrc = resolveApiMediaUrl(player.profilePhotoUrl);
  const locationText =
    [player.city, player.state].filter(Boolean).join(", ") || player.country;
  const joinedLabel = formatShortDate(player.joinedAt || player.approvedAt);

  const tabs: Array<{ id: CardTabId; label: string; icon: typeof User }> = [
    { id: "overview", label: isHi ? "सारांश" : "Overview", icon: User },
    { id: "stats", label: isHi ? "आंकड़े" : "Stats", icon: BarChart3 },
    { id: "matches", label: isHi ? "मैच" : "Matches", icon: CalendarDays },
    {
      id: "tournaments",
      label: isHi ? "टूर्नामेंट" : "Tournaments",
      icon: Trophy,
    },
    {
      id: "academies",
      label: isHi ? "अकादमियां" : "Academies",
      icon: GraduationCap,
    },
    { id: "achievements", label: isHi ? "उपलब्धियां" : "Awards", icon: Medal },
  ];

  return (
    <div className="relative w-full max-w-5xl mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-7 space-y-4 sm:space-y-5 pb-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-64 bg-gradient-to-b from-indigo-500/10 via-transparent to-transparent"
      />

      {isOwnCard && (
        <div className="flex items-center justify-end gap-2">
          <Link
            to="/my-player-id"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-[11px] font-bold min-h-[36px] shadow-sm"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>{isHi ? "आईडी प्रबंधित करें" : "Manage ID"}</span>
          </Link>
        </div>
      )}

      {/* Unified Digital Player Card Shell */}
      <div className="rounded-3xl overflow-hidden shadow-xl shadow-slate-950/10 border border-slate-200 bg-white">
        {/* Dark Stadium Banner + Floating Emerald Sport-Specific Official Player Card */}
        <section className="relative overflow-hidden bg-[#0A1426] text-white px-3.5 pt-4 pb-4 sm:px-6 sm:pt-5 sm:pb-6 space-y-3.5">
          {/* Stadium floodlight backdrop matching reference */}
          <img
            src={heroStadiumBanner}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-60 sm:h-64 w-full object-cover object-right opacity-85"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#081224] via-[#0B172E]/80 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-[#081224]/30 via-transparent to-[#0A1426]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 -right-12 w-64 h-64 rounded-full bg-amber-500/20 blur-3xl"
          />

          {/* Top Bar: OFFICIAL PLAYER CARD + Role · Sport + Glass Action Icons */}
          <div className="relative flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-amber-400 leading-tight">
                {isHi ? "आधिकारिक प्लेयर कार्ड" : "Official Player Card"}
              </div>
              <div className="text-xs sm:text-sm font-semibold text-white/95 truncate mt-0.5">
                {primarySport
                  ? [
                      primarySport.playingRole || primarySport.playingPosition,
                      player.sports
                        .map((s) => s.sportName)
                        .filter(Boolean)
                        .join(" / "),
                    ]
                      .filter(Boolean)
                      .join(" · ")
                  : isHi
                    ? "पंजीकृत खिलाड़ी"
                    : "Registered Athlete"}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {(player.username || player.userId) && (
                <Link
                  to={
                    player.username
                      ? `/u/${encodeURIComponent(player.username)}`
                      : `/users/${encodeURIComponent(player.userId || "")}`
                  }
                  aria-label={
                    isHi ? "सोशल प्रोफ़ाइल देखें" : "View social profile"
                  }
                  className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-xl bg-white/15 border border-white/25 hover:bg-white/25 text-white text-xs font-bold backdrop-blur-sm transition-all active:scale-[.96] whitespace-nowrap"
                >
                  <User className="w-3.5 h-3.5 shrink-0" />
                  <span>{isHi ? "प्रोफ़ाइल" : "Profile"}</span>
                </Link>
              )}
              {!isOwnCard && player.userId && (
                <button
                  type="button"
                  disabled={followBusy}
                  onClick={() => void handleToggleFollow()}
                  aria-label={
                    followStatus === "ACCEPTED"
                      ? "Following player"
                      : "Follow player"
                  }
                  className={`w-9 h-9 rounded-xl border backdrop-blur-sm flex items-center justify-center transition-all active:scale-[.95] cursor-pointer ${
                    followStatus === "ACCEPTED"
                      ? "bg-rose-500/25 border-rose-400/60 text-rose-200"
                      : "bg-white/15 border-white/20 text-white hover:bg-white/25"
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${
                      followStatus === "ACCEPTED" ? "fill-rose-400" : ""
                    }`}
                  />
                </button>
              )}
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                aria-label="Share player profile"
                className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 backdrop-blur-sm hover:bg-white/25 flex items-center justify-center transition-all active:scale-[.95] cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setQrModalOpen(true)}
                aria-label="Show player QR code"
                className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 backdrop-blur-sm hover:bg-white/25 flex items-center justify-center transition-all active:scale-[.95] cursor-pointer"
              >
                <QrCode className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Floating Emerald Official Player Card with Single/Multi-Sport Background Silhouettes */}
          <div className="relative overflow-hidden rounded-[22px] border border-emerald-400/40 shadow-[0_14px_34px_rgba(0,0,0,0.45)] bg-[#022619]">
            <SportCardBackdrop sports={player.sports} />

            <div className="relative p-3.5 sm:p-5">
              <div className="flex items-start gap-3.5 sm:gap-5">
                {/* Left Portrait Square with Emerald Glow */}
                <div className="shrink-0">
                  <div className="w-[82px] h-[82px] sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-2 border-emerald-400/80 shadow-[0_0_20px_rgba(16,185,129,0.4)] bg-emerald-950/60 flex items-center justify-center">
                    {avatarSrc ? (
                      <img
                        src={avatarSrc}
                        alt={player.fullName}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <span className="font-display text-3xl sm:text-4xl font-extrabold text-white select-none">
                        {getInitials(player.fullName)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Right Identity Column matching attached screenshot */}
                <div className="flex-1 min-w-0 space-y-2">
                  {/* Copyable Player ID Shield Pill */}
                  {player.uniquePlayerId && (
                    <div>
                      <button
                        type="button"
                        onClick={() => void handleCopyPlayerId()}
                        className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#063A27]/85 border border-emerald-400/60 text-white font-mono text-[11px] sm:text-xs font-extrabold tabular-nums hover:bg-[#084C33]/90 transition-colors cursor-pointer backdrop-blur-sm"
                        title={isHi ? "प्लेयर आईडी कॉपी करें" : "Copy Player ID"}
                      >
                        <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>{player.uniquePlayerId}</span>
                        {copiedId ? (
                          <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-emerald-100/80 shrink-0" />
                        )}
                      </button>
                    </div>
                  )}

                  {/* Active ID / Verified Badge Pill */}
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#052E1F]/85 border border-emerald-300/25 text-[11px] sm:text-xs font-bold text-white backdrop-blur-sm">
                      <Briefcase className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      {player.hasVerificationBadge ? (
                        <span className="text-amber-300">
                          {isHi ? "सत्यापित खिलाड़ी" : "Verified"}
                        </span>
                      ) : (
                        <span>{isHi ? "सक्रिय आईडी" : "Active ID"}</span>
                      )}
                    </span>
                  </div>

                  {/* Player Full Name */}
                  <h1 className="font-display text-xl sm:text-3xl font-extrabold tracking-tight text-white break-words leading-tight drop-shadow-sm inline-flex flex-wrap items-center gap-1.5">
                    <span>{player.fullName}</span>
                    {player.hasVerificationBadge && (
                      <BadgeCheck
                        className="w-5 h-5 sm:w-6 sm:h-6 text-white fill-[#FF6B00] shrink-0"
                        aria-label="Verified Player"
                      />
                    )}
                  </h1>

                  {/* Sport Chip(s) + Jersey # + Open to Join Pill */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {player.sports.map((sp, idx) => (
                      <span
                        key={sp.id || `${sp.sportName}-${idx}`}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#053726]/85 border border-emerald-300/35 text-white text-[11px] font-bold backdrop-blur-sm"
                      >
                        {sp.sportName}
                      </span>
                    ))}
                    {primarySport?.jerseyNumber && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-white/15 border border-white/15 text-amber-300 font-mono text-[11px] font-extrabold tabular-nums">
                        #{primarySport.jerseyNumber}
                      </span>
                    )}
                    {player.availabilityStatus &&
                      player.availabilityStatus !== "NONE" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-300/60 text-emerald-100 text-[11px] font-semibold backdrop-blur-sm">
                          <Users className="w-3 h-3 shrink-0" />
                          <span>
                            {player.availabilityStatus === "OPEN_TO_JOIN"
                              ? isHi
                                ? "जुड़ने को उपलब्ध"
                                : "Open to Join"
                              : isHi
                                ? "ट्रायल्स की तलाश"
                                : "Looking for Trials"}
                          </span>
                        </span>
                      )}
                  </div>

                  {/* Location · Age · Joined Meta */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] sm:text-xs text-emerald-50/95 pt-0.5">
                    {locationText && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
                        <span>{locationText}</span>
                      </span>
                    )}
                    {!player.isMinor && typeof player.ageYears === "number" && (
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <CalendarDays className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
                        <span>
                          {isHi
                            ? `आयु: ${player.ageYears}`
                            : `Age: ${player.ageYears}`}
                        </span>
                      </span>
                    )}
                    {player.isMinor && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/25 border border-sky-300/40 text-sky-100 text-[10px] font-semibold">
                        <Shield className="w-3 h-3" />
                        <span>{player.ageGroupLabel}</span>
                      </span>
                    )}
                  </div>

                  <div className="text-[11px] sm:text-xs text-emerald-50/95 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
                    <span>
                      {isHi ? `शामिल: ${joinedLabel}` : `Joined: ${joinedLabel}`}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4 Colored-Glow Stat KPI Cards (2×2 grid on mobile, 4 across on lg+) */}
          <div className="relative grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {heroKpis.map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className={`rounded-2xl bg-[#0C1933]/95 border ${kpi.borderGlow} px-3.5 py-3 flex items-center gap-3 shadow-sm`}
                >
                  <div
                    className={`w-10 h-10 rounded-full ${kpi.iconBg} flex items-center justify-center shrink-0 ${kpi.accent}`}
                  >
                    <Icon className="w-[18px] h-[18px]" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-lg sm:text-xl font-extrabold text-white leading-tight tabular-nums">
                      {kpi.value.toLocaleString()}
                    </div>
                    <div className="text-[11px] sm:text-xs text-slate-300 truncate">
                      {kpi.label}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Content Body */}
        <div className="bg-slate-50/70 px-3.5 py-4 sm:px-6 sm:py-6 space-y-4 sm:space-y-5">
          {player.isMinor && (
            <div className="bg-sky-50 border border-sky-200 rounded-xl px-3.5 py-2.5 text-[11px] sm:text-xs text-sky-900 flex items-start gap-2">
              <Shield className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
              <span>
                {isHi
                  ? "नाबालिग सुरक्षा सक्रिय: सार्वजनिक युवा प्रोफ़ाइल पर संपर्क नंबर, ईमेल और सटीक आयु स्वतः छिपाए जाते हैं।"
                  : "Minor Protection Active: Contact details and exact age are automatically hidden on public youth profiles."}
              </span>
            </div>
          )}

          {followError && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2 text-xs font-medium text-red-700">
              {followError}
            </div>
          )}

          {/* Horizontal Scrollable Pill Tabs */}
          <div className="bg-white border border-slate-200 rounded-2xl p-1 shadow-sm overflow-x-auto no-scrollbar scroll-smooth touch-pan-x">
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
                    onClick={(e) => {
                      setActiveTab(tab.id);
                      scrollTabIntoSmartView(e.currentTarget);
                    }}
                    className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all active:scale-[.97] ${
                      active
                        ? "bg-[#4F46E5] text-white shadow-md shadow-indigo-600/20"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* TAB 1: OVERVIEW */}
          {activeTab === "overview" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Player Details Card */}
                <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-indigo-50 text-[#4F46E5] flex items-center justify-center shrink-0">
                      <User className="w-4 h-4" />
                    </span>
                    <h2 className="font-display text-sm sm:text-base font-bold text-slate-900">
                      {isHi ? "खिलाड़ी विवरण" : "Player Details"}
                    </h2>
                  </div>

                  <dl className="divide-y divide-slate-100 text-xs sm:text-sm">
                    <div className="py-2 flex items-center justify-between gap-3">
                      <dt className="text-slate-500">
                        {isHi ? "खेलने की भूमिका" : "Playing Role"}
                      </dt>
                      <dd className="font-semibold text-slate-900 text-right">
                        {primarySport?.playingRole ||
                          primarySport?.playingPosition ||
                          "Athlete"}
                      </dd>
                    </div>
                    <div className="py-2 flex items-center justify-between gap-3">
                      <dt className="text-slate-500">
                        {isHi ? "मुख्य खेल" : "Primary Sport"}
                      </dt>
                      <dd className="font-semibold text-slate-900 text-right">
                        {primarySport?.sportName || "—"}
                      </dd>
                    </div>
                    {primarySport?.battingStyle && (
                      <div className="py-2 flex items-center justify-between gap-3">
                        <dt className="text-slate-500">
                          {isHi ? "बल्लेबाज़ी शैली" : "Batting Style"}
                        </dt>
                        <dd className="font-semibold text-slate-900 text-right">
                          {primarySport.battingStyle}
                        </dd>
                      </div>
                    )}
                    {primarySport?.bowlingStyle && (
                      <div className="py-2 flex items-center justify-between gap-3">
                        <dt className="text-slate-500">
                          {isHi ? "गेंदबाज़ी शैली" : "Bowling Style"}
                        </dt>
                        <dd className="font-semibold text-slate-900 text-right">
                          {primarySport.bowlingStyle}
                        </dd>
                      </div>
                    )}
                    {primarySport?.preferredFoot && (
                      <div className="py-2 flex items-center justify-between gap-3">
                        <dt className="text-slate-500">
                          {isHi ? "पसंदीदा पैर" : "Preferred Foot"}
                        </dt>
                        <dd className="font-semibold text-slate-900 text-right">
                          {primarySport.preferredFoot}
                        </dd>
                      </div>
                    )}
                    {primarySport?.experienceLevel && (
                      <div className="py-2 flex items-center justify-between gap-3">
                        <dt className="text-slate-500">
                          {isHi ? "अनुभव स्तर" : "Experience Level"}
                        </dt>
                        <dd className="font-semibold text-slate-900 text-right">
                          {primarySport.experienceLevel}
                        </dd>
                      </div>
                    )}
                    <div className="py-2 flex items-center justify-between gap-3">
                      <dt className="text-slate-500">
                        {isHi ? "स्थान" : "Location"}
                      </dt>
                      <dd className="font-semibold text-slate-900 text-right">
                        {[player.city, player.state, player.country]
                          .filter(Boolean)
                          .join(", ")}
                      </dd>
                    </div>
                    {player.email && (
                      <div className="py-2 flex items-center justify-between gap-3">
                        <dt className="text-slate-500 inline-flex items-center gap-1">
                          <Mail className="w-3 h-3" />
                          {isHi ? "ईमेल" : "Email"}
                        </dt>
                        <dd className="font-semibold text-slate-900 text-right break-all">
                          {player.email}
                        </dd>
                      </div>
                    )}
                    {player.mobileNumber && (
                      <div className="py-2 flex items-center justify-between gap-3">
                        <dt className="text-slate-500 inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          {isHi ? "फ़ोन" : "Phone"}
                        </dt>
                        <dd className="font-mono font-semibold text-slate-900 text-right tabular-nums">
                          {player.mobileNumber}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>

                {/* Career Statistics Card */}
                <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-lg bg-indigo-50 text-[#4F46E5] flex items-center justify-center shrink-0">
                        <Sparkles className="w-4 h-4" />
                      </span>
                      <h2 className="font-display text-sm sm:text-base font-bold text-slate-900">
                        {isHi ? "करियर आंकड़े" : "Career Stats"}
                      </h2>
                    </div>

                    <select
                      aria-label={
                        isHi
                          ? "खेल के अनुसार आंकड़े फ़िल्टर करें"
                          : "Filter career stats by sport"
                      }
                      value={careerFilter}
                      onChange={(e) => setCareerFilter(e.target.value)}
                      className="min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-700"
                    >
                      <option value="ALL">
                        {isHi ? "सभी मैच" : "All Matches"}
                      </option>
                      {sportFilterOptions.map((sp) => (
                        <option key={sp} value={sp}>
                          {sp}
                        </option>
                      ))}
                    </select>
                  </div>

                  {effectiveCareerSport.includes("kabaddi") ? (
                    <>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center">
                          <div className="text-[10px] font-semibold text-slate-500">
                            {isHi ? "रेड" : "Raid Pts"}
                          </div>
                          <div className="font-display text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
                            {cardStats.kabaddi.raidPoints}
                          </div>
                        </div>
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center">
                          <div className="text-[10px] font-semibold text-slate-500">
                            {isHi ? "टैकल" : "Tackle Pts"}
                          </div>
                          <div className="font-display text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
                            {cardStats.kabaddi.tacklePoints}
                          </div>
                        </div>
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center">
                          <div className="text-[10px] font-semibold text-slate-500">
                            {isHi ? "मैच" : "Matches"}
                          </div>
                          <div className="font-display text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
                            {cardStats.kabaddi.matches}
                          </div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="rounded-xl bg-sky-50/90 border border-sky-100 px-3 py-2.5">
                          <div className="text-[11px] font-bold text-indigo-700 mb-0.5">
                            {isHi ? "रेडिंग" : "Raiding"}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 tabular-nums">
                            <span>
                              Total{" "}
                              <strong className="text-slate-900">
                                {cardStats.kabaddi.totalPoints}
                              </strong>
                            </span>
                            <span>
                              Bonus{" "}
                              <strong className="text-slate-900">
                                {cardStats.kabaddi.bonusPoints}
                              </strong>
                            </span>
                            <span>
                              Super Raids{" "}
                              <strong className="text-slate-900">
                                {cardStats.kabaddi.superRaids}
                              </strong>
                            </span>
                          </div>
                        </div>
                        <div className="rounded-xl bg-emerald-50/90 border border-emerald-100 px-3 py-2.5">
                          <div className="text-[11px] font-bold text-emerald-700 mb-0.5">
                            {isHi ? "डिफेंस" : "Defense"}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 tabular-nums">
                            <span>
                              Tackles{" "}
                              <strong className="text-slate-900">
                                {cardStats.kabaddi.tacklePoints}
                              </strong>
                            </span>
                            <span>
                              Super Tackles{" "}
                              <strong className="text-slate-900">
                                {cardStats.kabaddi.superTackles}
                              </strong>
                            </span>
                          </div>
                        </div>
                      </div>
                    </>
                  ) : effectiveCareerSport.includes("football") ? (
                    <>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center">
                          <div className="text-[10px] font-semibold text-slate-500">
                            {isHi ? "गोल" : "Goals"}
                          </div>
                          <div className="font-display text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
                            {cardStats.football.goals}
                          </div>
                        </div>
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center">
                          <div className="text-[10px] font-semibold text-slate-500">
                            {isHi ? "असिस्ट" : "Assists"}
                          </div>
                          <div className="font-display text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
                            {cardStats.football.assists}
                          </div>
                        </div>
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center">
                          <div className="text-[10px] font-semibold text-slate-500">
                            {isHi ? "मैच" : "Matches"}
                          </div>
                          <div className="font-display text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
                            {cardStats.football.matches}
                          </div>
                        </div>
                      </div>
                      <div className="rounded-xl bg-sky-50/90 border border-sky-100 px-3 py-2.5">
                        <div className="text-[11px] font-bold text-indigo-700 mb-0.5">
                          {isHi ? "आक्रमण और रक्षा" : "Attack & Goalkeeping"}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 tabular-nums">
                          <span>
                            Saves{" "}
                            <strong className="text-slate-900">
                              {cardStats.football.saves}
                            </strong>
                          </span>
                          <span>
                            Yellow{" "}
                            <strong className="text-slate-900">
                              {cardStats.football.yellowCards}
                            </strong>
                          </span>
                          <span>
                            Red{" "}
                            <strong className="text-slate-900">
                              {cardStats.football.redCards}
                            </strong>
                          </span>
                        </div>
                      </div>
                    </>
                  ) : effectiveCareerSport.includes("volleyball") ? (
                    <>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center">
                          <div className="text-[10px] font-semibold text-slate-500">
                            {isHi ? "अटैक" : "Attack"}
                          </div>
                          <div className="font-display text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
                            {cardStats.volleyball.attackPoints}
                          </div>
                        </div>
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center">
                          <div className="text-[10px] font-semibold text-slate-500">
                            {isHi ? "ब्लॉक" : "Block"}
                          </div>
                          <div className="font-display text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
                            {cardStats.volleyball.blockPoints}
                          </div>
                        </div>
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center">
                          <div className="text-[10px] font-semibold text-slate-500">
                            {isHi ? "मैच" : "Matches"}
                          </div>
                          <div className="font-display text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
                            {cardStats.volleyball.matches}
                          </div>
                        </div>
                      </div>
                      <div className="rounded-xl bg-emerald-50/90 border border-emerald-100 px-3 py-2.5">
                        <div className="text-[11px] font-bold text-emerald-700 mb-0.5">
                          {isHi ? "सर्विस" : "Serving"}
                        </div>
                        <div className="text-[11px] text-slate-600 tabular-nums">
                          Serve Aces{" "}
                          <strong className="text-slate-900">
                            {cardStats.volleyball.serveAces}
                          </strong>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center">
                          <div className="text-[10px] font-semibold text-slate-500">
                            {isHi ? "रन" : "Runs"}
                          </div>
                          <div className="font-display text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
                            {cardStats.cricket.runs.toLocaleString()}
                          </div>
                        </div>
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center">
                          <div className="text-[10px] font-semibold text-slate-500">
                            {isHi ? "विकेट" : "Wickets"}
                          </div>
                          <div className="font-display text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
                            {cardStats.cricket.wickets}
                          </div>
                        </div>
                        <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 text-center">
                          <div className="text-[10px] font-semibold text-slate-500">
                            {isHi ? "मैच" : "Matches"}
                          </div>
                          <div className="font-display text-lg font-extrabold text-slate-900 tabular-nums mt-0.5">
                            {cardStats.cricket.matches ||
                              cardStats.summary.matchesCount}
                          </div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="rounded-xl bg-sky-50/90 border border-sky-100 px-3 py-2.5">
                          <div className="text-[11px] font-bold text-indigo-700 mb-0.5">
                            {isHi ? "बल्लेबाज़ी" : "Batting"}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 tabular-nums">
                            <span>
                              Avg{" "}
                              <strong className="text-slate-900">
                                {cardStats.cricket.battingAverage}
                              </strong>
                            </span>
                            <span>
                              SR{" "}
                              <strong className="text-slate-900">
                                {cardStats.cricket.strikeRate}
                              </strong>
                            </span>
                            <span>
                              HS{" "}
                              <strong className="text-slate-900">
                                {cardStats.cricket.highestScore}
                              </strong>
                            </span>
                          </div>
                        </div>
                        <div className="rounded-xl bg-emerald-50/90 border border-emerald-100 px-3 py-2.5">
                          <div className="text-[11px] font-bold text-emerald-700 mb-0.5">
                            {isHi ? "गेंदबाज़ी" : "Bowling"}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 tabular-nums">
                            <span>
                              Avg{" "}
                              <strong className="text-slate-900">
                                {cardStats.cricket.bowlingAverage}
                              </strong>
                            </span>
                            <span>
                              Econ{" "}
                              <strong className="text-slate-900">
                                {cardStats.cricket.economy}
                              </strong>
                            </span>
                            <span>
                              BBI{" "}
                              <strong className="text-slate-900">
                                {cardStats.cricket.bestBowling}
                              </strong>
                            </span>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Academies + Achievements 2-col */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Academies Card */}
                <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-lg bg-indigo-50 text-[#4F46E5] flex items-center justify-center shrink-0">
                        <GraduationCap className="w-4 h-4" />
                      </span>
                      <h2 className="font-display text-sm sm:text-base font-bold text-slate-900">
                        {isHi ? "अकादमियां" : "Academies"}{" "}
                        <span className="text-slate-400 font-semibold text-xs">
                          ({player.linkedAcademies.length})
                        </span>
                      </h2>
                    </div>
                    {player.linkedAcademies.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveTab("academies")}
                        className="text-[11px] font-bold text-[#4F46E5] hover:underline"
                      >
                        {isHi ? "सभी" : "View all"}
                      </button>
                    )}
                  </div>

                  {player.linkedAcademies.length === 0 ? (
                    <p className="text-xs text-slate-500 py-1">
                      {isHi
                        ? "अभी कोई अकादमी संबद्ध नहीं है।"
                        : "No academy affiliations linked yet."}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {player.linkedAcademies.slice(0, 3).map((ac) => (
                        <Link
                          key={ac.id}
                          to={`/academies/${ac.id}`}
                          className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200/80 hover:border-indigo-300 hover:bg-slate-50/70 transition-colors"
                        >
                          <div className="w-9 h-9 rounded-lg bg-indigo-50 border border-indigo-100 overflow-hidden flex items-center justify-center shrink-0">
                            {ac.logoUrl ? (
                              <img
                                src={resolveApiMediaUrl(ac.logoUrl)}
                                alt={ac.name}
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Building2 className="w-4 h-4 text-indigo-600" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1">
                              <span className="font-bold text-xs text-slate-900 truncate">
                                {ac.name}
                              </span>
                              {ac.isVerified !== false && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {ac.joinedAt
                                ? `${
                                    isHi ? "शामिल" : "Joined"
                                  }: ${formatShortDate(ac.joinedAt)}`
                                : [ac.city, ac.state]
                                    .filter(Boolean)
                                    .join(", ")}
                            </div>
                          </div>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                {/* Achievements Card */}
                <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-lg bg-indigo-50 text-[#4F46E5] flex items-center justify-center shrink-0">
                        <Medal className="w-4 h-4" />
                      </span>
                      <h2 className="font-display text-sm sm:text-base font-bold text-slate-900">
                        {isHi ? "उपलब्धियां" : "Achievements"}
                      </h2>
                    </div>
                    {player.verifiedAchievements.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveTab("achievements")}
                        className="text-[11px] font-bold text-[#4F46E5] hover:underline"
                      >
                        {isHi ? "सभी" : "View all"}
                      </button>
                    )}
                  </div>

                  {player.verifiedAchievements.length === 0 ? (
                    <p className="text-xs text-slate-500 py-1">
                      {isHi
                        ? "इस प्रोफ़ाइल पर अभी तक कोई सत्यापित उपलब्धि प्रकाशित नहीं है।"
                        : "No verified achievements published yet."}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {player.verifiedAchievements.slice(0, 3).map((ach) => (
                        <div
                          key={ach.id}
                          className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50"
                        >
                          <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                            <Trophy className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-bold text-xs text-slate-900 truncate">
                              {ach.title}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {ach.level} · {ach.sportName} ·{" "}
                              <span className="tabular-nums">{ach.year}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Skill Reels Showcase */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-orange-50 text-[#FF6B00] flex items-center justify-center shrink-0">
                      <Film className="w-4 h-4" />
                    </span>
                    <h2 className="font-display text-sm sm:text-base font-bold text-slate-900">
                      {isHi ? "स्किल रील्स" : "Skill Reels"}
                      {playerReelsQuery.data?.reels?.length ? (
                        <span className="text-slate-400 font-semibold ml-1 text-xs tabular-nums">
                          ({playerReelsQuery.data.reels.length})
                        </span>
                      ) : null}
                    </h2>
                  </div>
                  <Link
                    to="/skills"
                    className="text-[11px] font-bold text-[#FF6B00] hover:underline"
                  >
                    {isHi ? "सभी देखें →" : "Explore →"}
                  </Link>
                </div>

                {playerReelsQuery.isPending ? (
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {Array.from({ length: 3 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="aspect-[9/16] rounded-xl bg-slate-100 animate-pulse"
                      />
                    ))}
                  </div>
                ) : (playerReelsQuery.data?.reels || []).length === 0 ? (
                  <p className="text-xs text-slate-500 py-1">
                    {isHi
                      ? "इस खिलाड़ी द्वारा अभी तक कोई स्किल वीडियो अपलोड नहीं किया गया है।"
                      : "No skill highlight reels uploaded yet."}
                  </p>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {(playerReelsQuery.data?.reels || []).map((reel) => (
                        <Link
                          key={reel.id}
                          to={`/skills/${reel.id}`}
                          className="group relative aspect-[9/16] rounded-xl overflow-hidden bg-slate-900 border border-slate-200 hover:border-[#FF6B00] transition-all"
                        >
                          <VideoThumbnail
                            videoUrl={reel.playbackUrl || reel.dataSaverUrl}
                            thumbnailUrl={reel.thumbnailUrl}
                            alt={
                              reel.caption || `${player.fullName} skill clip`
                            }
                            maxWidth={480}
                            className="w-full h-full"
                            imgClassName="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            fallbackClassName="bg-slate-900 text-slate-400"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                          <div className="absolute inset-x-1.5 bottom-1.5 text-white">
                            <p className="text-[10px] font-bold truncate">
                              {reel.skillTag || reel.sportType || "Skill"}
                            </p>
                          </div>
                        </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: STATS */}
          {activeTab === "stats" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {player.sports.map((sp, idx) => (
                  <div
                    key={`${sp.sportName}-${idx}`}
                    className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-2.5 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-slate-900">
                        {sp.sportName}
                      </h3>
                      {sp.jerseyNumber && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white font-mono text-[11px] font-bold tabular-nums">
                          #{sp.jerseyNumber}
                        </span>
                      )}
                    </div>
                    <dl className="grid grid-cols-2 gap-2.5 text-xs">
                      {sp.playingRole && (
                        <div>
                          <dt className="text-slate-500">Role</dt>
                          <dd className="font-semibold text-slate-800">
                            {sp.playingRole}
                          </dd>
                        </div>
                      )}
                      {sp.playingPosition && (
                        <div>
                          <dt className="text-slate-500">Position</dt>
                          <dd className="font-semibold text-slate-800">
                            {sp.playingPosition}
                          </dd>
                        </div>
                      )}
                      {sp.battingStyle && (
                        <div>
                          <dt className="text-slate-500">Batting</dt>
                          <dd className="font-semibold text-slate-800">
                            {sp.battingStyle}
                          </dd>
                        </div>
                      )}
                      {sp.bowlingStyle && (
                        <div>
                          <dt className="text-slate-500">Bowling</dt>
                          <dd className="font-semibold text-slate-800">
                            {sp.bowlingStyle}
                          </dd>
                        </div>
                      )}
                      {sp.preferredFoot && (
                        <div>
                          <dt className="text-slate-500">Foot</dt>
                          <dd className="font-semibold text-slate-800">
                            {sp.preferredFoot}
                          </dd>
                        </div>
                      )}
                      {sp.experienceLevel && (
                        <div>
                          <dt className="text-slate-500">Experience</dt>
                          <dd className="font-semibold text-slate-800">
                            {sp.experienceLevel}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>
                ))}
              </div>

              {(() => {
                const sportNamesLower = player.sports.map((s) =>
                  (s.sportName || "").toLowerCase(),
                );
                const showCricket =
                  sportNamesLower.some((s) => s.includes("cricket")) ||
                  cardStats.cricket.matches > 0;
                const showKabaddi =
                  sportNamesLower.some((s) => s.includes("kabaddi")) ||
                  cardStats.kabaddi.matches > 0;
                const showFootball =
                  sportNamesLower.some((s) => s.includes("football")) ||
                  cardStats.football.matches > 0;
                const showVolleyball =
                  sportNamesLower.some((s) => s.includes("volleyball")) ||
                  cardStats.volleyball.matches > 0;

                if (
                  !showCricket &&
                  !showKabaddi &&
                  !showFootball &&
                  !showVolleyball
                ) {
                  return null;
                }

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {showCricket && (
                      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-2 shadow-sm">
                        <h3 className="font-display text-sm font-bold text-slate-900">
                          {isHi ? "क्रिकेट आँकड़े" : "Cricket Totals"}
                        </h3>
                        <p className="text-[11px] text-slate-600 tabular-nums leading-relaxed">
                          Matches: <strong>{cardStats.cricket.matches}</strong>{" "}
                          · Runs: <strong>{cardStats.cricket.runs}</strong> ·
                          Avg:{" "}
                          <strong>{cardStats.cricket.battingAverage}</strong> ·
                          SR: <strong>{cardStats.cricket.strikeRate}</strong> ·
                          HS: <strong>{cardStats.cricket.highestScore}</strong>
                        </p>
                        <p className="text-[11px] text-slate-600 tabular-nums leading-relaxed">
                          Wickets: <strong>{cardStats.cricket.wickets}</strong>{" "}
                          · Bowl Avg:{" "}
                          <strong>{cardStats.cricket.bowlingAverage}</strong> ·
                          Econ: <strong>{cardStats.cricket.economy}</strong> ·
                          BBI: <strong>{cardStats.cricket.bestBowling}</strong>{" "}
                          · Catches:{" "}
                          <strong>{cardStats.cricket.catches}</strong>
                        </p>
                      </div>
                    )}

                    {(showKabaddi || showFootball || showVolleyball) && (
                      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-2 shadow-sm">
                        <h3 className="font-display text-sm font-bold text-slate-900">
                          {[
                            showKabaddi ? "Kabaddi" : "",
                            showFootball ? "Football" : "",
                            showVolleyball ? "Volleyball" : "",
                          ]
                            .filter(Boolean)
                            .join(", ")}{" "}
                          {isHi ? "आँकड़े" : "Totals"}
                        </h3>
                        {showKabaddi && (
                          <p className="text-[11px] text-slate-600 tabular-nums">
                            <strong>Kabaddi:</strong>{" "}
                            {cardStats.kabaddi.matches}M ·{" "}
                            {cardStats.kabaddi.raidPoints} Raid ·{" "}
                            {cardStats.kabaddi.tacklePoints} Tackle ·{" "}
                            {cardStats.kabaddi.superRaids} Super Raids
                          </p>
                        )}
                        {showFootball && (
                          <p className="text-[11px] text-slate-600 tabular-nums">
                            <strong>Football:</strong>{" "}
                            {cardStats.football.matches}M ·{" "}
                            {cardStats.football.goals} Goals ·{" "}
                            {cardStats.football.assists} Assists ·{" "}
                            {cardStats.football.saves} Saves
                          </p>
                        )}
                        {showVolleyball && (
                          <p className="text-[11px] text-slate-600 tabular-nums">
                            <strong>Volleyball:</strong>{" "}
                            {cardStats.volleyball.matches}M ·{" "}
                            {cardStats.volleyball.attackPoints} Attack ·{" "}
                            {cardStats.volleyball.blockPoints} Block ·{" "}
                            {cardStats.volleyball.serveAces} Aces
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
          {activeTab === "matches" && (
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-2.5 shadow-sm">
              <h2 className="font-display text-sm sm:text-base font-bold text-slate-900">
                {isHi
                  ? `मैच इतिहास (${cardStats.matchHistory.length})`
                  : `Match History (${cardStats.matchHistory.length})`}
              </h2>
              {cardStats.matchHistory.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">
                  {isHi
                    ? "अभी तक कोई रिकॉर्ड किया गया मैच उपलब्ध नहीं है।"
                    : "No recorded match performances yet."}
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {cardStats.matchHistory.map((m) => (
                    <Link
                      key={m.matchId}
                      to={`/match/${m.matchId}`}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 hover:bg-slate-50 px-2 rounded-xl transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-xs sm:text-sm text-slate-900">
                            {m.matchTitle || `${m.teamAName} vs ${m.teamBName}`}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">
                            {m.sportType}
                          </span>
                          {m.isMvp && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                              ★ MVP
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {[
                            m.tournamentName,
                            formatShortDate(m.matchDate),
                            m.resultDescription,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <div className="text-[11px] font-bold text-indigo-700 tabular-nums shrink-0">
                        {m.performanceSummary || m.status}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: TOURNAMENTS */}
          {activeTab === "tournaments" && (
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3 shadow-sm">
              <h2 className="font-display text-sm sm:text-base font-bold text-slate-900">
                {isHi
                  ? `टूर्नामेंट (${cardStats.tournaments.length})`
                  : `Tournaments (${cardStats.tournaments.length})`}
              </h2>
              {cardStats.tournaments.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">
                  {isHi
                    ? "अभी तक किसी टूर्नामेंट में भागीदारी दर्ज नहीं है।"
                    : "No tournament participations recorded yet."}
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {cardStats.tournaments.map((t) => (
                    <Link
                      key={t.id}
                      to={`/tournaments/${t.id}`}
                      className="border border-slate-200/90 rounded-xl p-3 flex items-center gap-3 hover:border-indigo-300 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 overflow-hidden">
                        {t.logoUrl ? (
                          <img
                            src={resolveApiMediaUrl(t.logoUrl)}
                            alt={t.name}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Trophy className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-xs text-slate-900 truncate">
                          {t.name}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {t.sportType}
                          {t.teamName ? ` · Team: ${t.teamName}` : ""}
                          {t.location ? ` · ${t.location}` : ""}
                        </div>
                      </div>
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold shrink-0">
                        {t.status}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: ACADEMIES */}
          {activeTab === "academies" && (
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3 shadow-sm">
              <h2 className="font-display text-sm sm:text-base font-bold text-slate-900">
                {isHi
                  ? `अकादमी संबद्धताएं (${player.linkedAcademies.length})`
                  : `Academy Affiliations (${player.linkedAcademies.length})`}
              </h2>
              {player.linkedAcademies.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">
                  {isHi
                    ? "कोई अकादमी संबद्ध नहीं है।"
                    : "No academy affiliations linked."}
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {player.linkedAcademies.map((ac) => (
                    <Link
                      key={ac.id}
                      to={`/academies/${ac.id}`}
                      className="border border-slate-200/90 rounded-xl p-3 flex items-center gap-3 hover:border-indigo-300 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0 overflow-hidden">
                        {ac.logoUrl ? (
                          <img
                            src={resolveApiMediaUrl(ac.logoUrl)}
                            alt={ac.name}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Building2 className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <span className="font-bold text-xs text-slate-900 truncate">
                            {ac.name}
                          </span>
                          {ac.isVerified !== false && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {[ac.city, ac.state].filter(Boolean).join(", ")}
                          {ac.joinedAt
                            ? ` · Joined ${formatShortDate(ac.joinedAt)}`
                            : ""}
                        </div>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 6: ACHIEVEMENTS */}
          {activeTab === "achievements" && (
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-sm sm:text-base font-bold text-slate-900">
                  {isHi
                    ? `सत्यापित उपलब्धियां (${player.verifiedAchievements.length})`
                    : `Verified Achievements (${player.verifiedAchievements.length})`}
                </h2>
                <span className="text-[11px] text-slate-500">
                  {isHi ? "MaidanLive द्वारा प्रमाणित" : "Proof-verified"}
                </span>
              </div>

              {(() => {
                const milestones = derivePlayerMilestones({
                  verified: Boolean(player.uniquePlayerId),
                  matchesCount: cardStats.summary.matchesCount,
                  tournamentsCount: cardStats.summary.tournamentsCount,
                  mvpAwards: cardStats.summary.mvpAwards,
                  runs: cardStats.summary.runs,
                  wickets: cardStats.summary.wickets,
                  goals: cardStats.summary.goals,
                  raidPoints: cardStats.summary.raidPoints,
                  achievementsCount: player.verifiedAchievements.length,
                });
                if (milestones.length === 0) return null;
                return (
                  <div className="space-y-2 pb-2 border-b border-slate-100">
                    <p className="text-[11px] font-bold text-slate-500">
                      {isHi ? "अर्जित माइलस्टोन" : "Earned Milestones"}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {milestones.map((m) => (
                        <div
                          key={m.id}
                          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 flex flex-col"
                        >
                          <span className="text-xs font-extrabold text-slate-900">{m.label}</span>
                          <span className="text-[11px] text-slate-500 font-mono tabular-nums">{m.detail}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {player.verifiedAchievements.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">
                  {isHi
                    ? "अभी तक कोई सत्यापित उपलब्धि प्रकाशित नहीं है।"
                    : "No verified achievements have been published yet."}
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {player.verifiedAchievements.map((ach) => (
                    <div
                      key={ach.id}
                      className="border border-amber-200 bg-amber-50/40 rounded-xl p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold">
                          <Award className="w-3 h-3" />
                          {ach.level}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 tabular-nums">
                          <CheckCircle2 className="w-3 h-3" />
                          {ach.year}
                        </span>
                      </div>
                      <h3 className="font-bold text-slate-900 text-xs">
                        {ach.title}
                      </h3>
                      <p className="text-[11px] font-medium text-slate-600">
                        {ach.sportName}
                        {ach.organizationOrTournament
                          ? ` · ${ach.organizationOrTournament}`
                          : ""}
                      </p>
                      {ach.description && (
                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          {ach.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Bottom Card Footer Action Bar */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
            {!isOwnCard && (player.userId || player.uniquePlayerId) && (
              <button
                type="button"
                onClick={() => setInviteOpen(true)}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition-all active:scale-[.97]"
              >
                <UserPlus className="w-4 h-4 text-[#FF6B00]" />
                <span>{isHi ? "टीम में आमंत्रित करें" : "Invite to Team"}</span>
              </button>
            )}

            {!isOwnCard && player.userId && (
              <button
                type="button"
                disabled={followBusy}
                onClick={() => void handleToggleFollow()}
                className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border transition-all active:scale-[.97] ${
                  followStatus === "ACCEPTED"
                    ? "bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100"
                    : followStatus === "PENDING"
                    ? "bg-amber-50 border-amber-300 text-amber-800"
                    : "bg-indigo-50 border-indigo-200 text-[#4F46E5] hover:bg-indigo-100"
                }`}
              >
                {followStatus === "ACCEPTED" ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>{isHi ? "फ़ॉलो कर रहे हैं" : "Following"}</span>
                  </>
                ) : followStatus === "PENDING" ? (
                  <span>{isHi ? "अनुरोध भेजा गया" : "Requested"}</span>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>{isHi ? "फ़ॉलो करें" : "Follow"}</span>
                  </>
                )}
                {followersCount > 0 && (
                  <span className="text-[11px] font-mono opacity-80 tabular-nums">
                    ({followersCount})
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setShareOpen(true)}
              aria-label={isHi ? "प्रोफ़ाइल शेयर करें" : "Share Profile"}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-xs font-bold transition-all active:scale-[.97]"
            >
              <Share2 className="w-4 h-4 text-[#4F46E5]" />
              <span className="hidden sm:inline">
                {isHi ? "शेयर करें" : "Share"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setQrModalOpen(true)}
              aria-label={isHi ? "QR देखें" : "View QR"}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-xs font-bold transition-all active:scale-[.97]"
            >
              <QrCode className="w-4 h-4 text-[#4F46E5]" />
              <span className="hidden sm:inline">{isHi ? "QR" : "QR"}</span>
            </button>

            {!isOwnCard && player.userId && (
              <button
                type="button"
                onClick={() =>
                  navigate(
                    customerUser
                      ? `/messages?userId=${encodeURIComponent(
                          player.userId || "",
                        )}`
                      : "/login",
                  )
                }
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white text-xs font-bold shadow-md shadow-orange-600/20 transition-all active:scale-[.97]"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{isHi ? "चैट" : "Chat"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setChatShareOpen(true)}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-orange-50 border border-orange-200 hover:bg-orange-100 text-[#EA580C] text-xs font-bold transition-all active:scale-[.97]"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isHi ? "चैट में भेजें" : "Send in Chat"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* QR Verification Modal */}
      <Modal
        open={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        title={
          isHi ? "डिजिटल प्लेयर कार्ड QR कोड" : "Digital Player Card QR Code"
        }
        subtitle={player.uniquePlayerId || player.fullName}
        maxWidthClass="max-w-sm"
      >
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="Player QR Code"
                className="w-52 h-52 object-contain"
              />
            ) : (
              <QrCode className="w-24 h-24 text-slate-400" />
            )}
          </div>
          <div className="space-y-1">
            <p className="font-bold text-slate-900 text-sm">
              {player.fullName}
            </p>
            {player.uniquePlayerId && (
              <p className="font-mono text-xs font-bold text-indigo-700 tabular-nums">
                {player.uniquePlayerId}
              </p>
            )}
            <p className="text-[11px] text-slate-500 break-all">{publicUrl}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setQrModalOpen(false);
              setShareOpen(true);
            }}
            className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-[#4F46E5] hover:bg-indigo-700 text-white text-xs font-bold transition-all active:scale-[.97]"
          >
            {isHi
              ? "पूर्ण कार्ड डाउनलोड / शेयर करें"
              : "Download / Share Full Card"}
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
          mode: "player",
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
