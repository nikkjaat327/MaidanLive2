import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRightLeft,
  ArrowUp,
  Award,
  Bell,
  BellPlus,
  BellRing,
  Calendar,
  Check,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  FastForward,
  Flag,
  Loader2,
  Lock,
  MapPin,
  Maximize2,
  Minimize2,
  Pause,
  PictureInPicture2,
  Play,
  Radio,
  Rewind,
  Share2,
  Sparkles,
  Sun,
  Trophy,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MaidanNative } from '../../services/native/maidanNativePlugin.ts';
import {
  FixtureData,
  LiveScoreData,
  LiveStreamData,
  MatchHighlightData,
  PlayerData,
  PlayerMatchStatRecord,
  ScoreHistoryItem,
  SponsorData,
  SponsorOverlayData,
  VenueData,
} from '../../types/index.ts';
import { normalizeBroadcast } from '../../utils/normalizeBroadcast.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import { scrollTabIntoSmartView } from '../../utils/smartTabScroll.ts';
import {
  ShareCardModal,
  type ShareCardPayload,
} from '../common/ShareCardModal.tsx';
import { useAuth } from '../../hooks/useAuth.ts';
import { platformOpsService } from '../../services/platformOps/platformOpsService.ts';
import { engagementService } from '../../services/engagement/engagementService.ts';
import { entityService } from '../../services/entities/entityService.ts';
import { tournamentWorkflowService } from '../../services/tournaments/tournamentWorkflowService.ts';
import {
  LiveStreamPlayer,
  type LiveStreamPlayerController,
  type PlayerPlaybackSignal,
  type PlayerPlaybackState,
} from './LiveStreamPlayer.tsx';
import {
  BroadcastPlayerControlsBar,
  formatClockTime,
} from './BroadcastPlayerControlsBar.tsx';
import { FullscreenStatsDrawer } from './FullscreenStatsDrawer.tsx';
import { RecentEventsStrip } from './RecentEventsStrip.tsx';
import { PostMatchSummaryHero } from './PostMatchSummaryHero.tsx';
import { LiveMatchesQuickStrip } from './LiveMatchesQuickStrip.tsx';
import { BroadcastScoreboard } from './BroadcastScoreboard.tsx';
import { BroadcastSportStrip } from './BroadcastSportStrip.tsx';
import { BroadcastResultBar } from './BroadcastResultBar.tsx';
import { LiveCommentaryFeed } from './LiveCommentaryFeed.tsx';
import { CommentaryFeedWidget } from './CommentaryFeedWidget.tsx';
import { ScoreboardSummary } from '../scoreboard/ScoreboardSummary.tsx';
import { ActivePlayersCard } from '../scoreboard/ActivePlayersCard.tsx';
import { MatchStatisticsWidget } from '../scoreboard/MatchStatisticsWidget.tsx';
import { MatchTimelineWidget } from '../scoreboard/MatchTimelineWidget.tsx';
import { CricketScorecardPanel } from '../scoreboard/CricketScorecardPanel.tsx';
import { MatchStatusBadge } from '../common/MatchStatusBadge.tsx';
import { StartingSoonGraphic } from '../streaming/StartingSoonGraphic.tsx';
import { SponsorOverlayBanner } from '../streaming/SponsorOverlayBanner.tsx';
import { MatchPredictionCard } from '../streaming/MatchPredictionCard.tsx';
import { LiveChatAndPollsPanel } from '../engagement/LiveChatAndPollsPanel.tsx';
import { LiveFanCheerBar } from '../engagement/LiveFanCheerBar.tsx';
import {
  getSportReactionMeta,
  type FanCheerReaction,
} from '../engagement/fanReactionMeta.ts';
import { getSocketClient } from '../../services/socket/socketClient.ts';
import { ShareButton } from '../common/ShareButton.tsx';
import { TeamAvatar } from '../common/TeamAvatar.tsx';
import { formatTimestamp } from '../scoreboard/MatchHighlightsManager.tsx';
import { buildMatchUrl } from '../../utils/shareUrl.ts';
import {
  KabaddiDetails,
  normalizeKabaddiDetails,
} from '../../utils/kabaddiScoring.ts';
import {
  CricketDetails,
  deriveCricketInningsScorecard,
  normalizeCricketDetails,
} from '../../utils/cricketScoring.ts';
import {
  mergeMatchRoster,
  type UnifiedMatchPlayer,
} from '../../utils/sportPositions.ts';
import { KabaddiWinnerScreen } from '../scoreboard/kabaddi/KabaddiWinnerScreen.tsx';
import { HotstarBroadcastOverlay } from '../obs/HotstarBroadcastOverlay.tsx';
import { BroadcastBrandLogoBug } from '../obs/ObsBrandMark.tsx';
import { BroadcastSponsorAdBanner } from '../obs/BroadcastSponsorAdBanner.tsx';
import { LiveMvpBroadcastOverlay } from '../obs/LiveMvpBroadcastOverlay.tsx';
import { TimeoutFullscreenSponsorAd } from '../obs/TimeoutFullscreenSponsorAd.tsx';
import { JioHotstarFullScoreboard } from '../obs/JioHotstarFullScoreboard.tsx';
import {
  normalizeOverlayConfig,
  resolveEffectiveOverlayConfig,
  resolveScoreboardVisibilityDecision,
  type OverlayOrientation,
} from '../../utils/overlayConfig.ts';
import {
  resolveMatchTimeoutState,
  resolveTimeoutOverlayDecision,
} from '../../utils/matchTimeout.ts';
import { useBroadcastEventQueue } from '../../hooks/useBroadcastEventQueue.ts';
import { BroadcastEventAnimationLayer } from '../obs/BroadcastEventAnimationLayer.tsx';
import { useImmersivePlayer } from '../../hooks/useImmersivePlayer.ts';
import { extractRecentImportantEvent } from '../../utils/mediaPlayerUtils.ts';
import { QuickMatchSwitcherModal } from './QuickMatchSwitcherModal.tsx';
import { ShareContentModal } from '../community/ShareContentModal.tsx';
import {
  getLowDataModePreference,
  useLowDataMode,
  useMatchReminders,
  useSpoilerFreeMode,
} from '../../utils/viewerPreferences.ts';
import {
  useFloatingCustomerPlayer,
  type FloatingCustomerStreamPayload,
} from '../../context/FloatingCustomerPlayerContext.tsx';

interface LiveBroadcastViewProps {
  stream: LiveStreamData;
  score: LiveScoreData | null;
  history: ScoreHistoryItem[];
  connected: boolean;
  resyncing?: boolean;
  highlights: MatchHighlightData[];
  sponsorOverlays: SponsorOverlayData[];
  prefetchedDetailBundle?: boolean;
  initialPublicSponsors?: SponsorData[];
  initialMatchStats?: PlayerMatchStatRecord[];
  initialLineupPlayers?: { teamA: PlayerData[]; teamB: PlayerData[] };
  initialUpcomingFixtures?: FixtureData[];
  wantsReplay?: boolean;
  startSeconds?: number | null;
  jumpKey?: number;
  switchingBanner?: boolean;
  isAuthenticated?: boolean;
  authLoading?: boolean;
  onJumpHighlight: (seconds: number) => void;
  onOpenReport: () => void;
}

function buildGoogleMapsUrl(venue: VenueData | null, fallbackLocation?: string): string | null {
  if (venue && typeof venue.latitude === 'number' && typeof venue.longitude === 'number') {
    return `https://www.google.com/maps/search/?api=1&query=${venue.latitude},${venue.longitude}`;
  }
  const query = venue
    ? [venue.name, venue.address, venue.city, venue.state].filter(Boolean).join(', ')
    : fallbackLocation?.trim();
  if (!query) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

type DetailTab =
  | 'commentary'
  | 'scorecard'
  | 'raids'
  | 'stats'
  | 'lineups'
  | 'chat'
  | 'highlights'
  | 'fixtures'
  | 'info';

export function LiveBroadcastView({
  stream,
  score,
  history,
  connected,
  resyncing = false,
  highlights,
  sponsorOverlays,
  prefetchedDetailBundle = false,
  initialPublicSponsors,
  initialMatchStats,
  initialLineupPlayers,
  initialUpcomingFixtures,
  wantsReplay = false,
  startSeconds = null,
  jumpKey = 0,
  switchingBanner = false,
  isAuthenticated,
  authLoading = false,
  onJumpHighlight,
  onOpenReport,
}: LiveBroadcastViewProps) {
  const { t, language } = useLanguage();
  const { isDarkArena } = useCustomerTheme();
  const isHi = language === 'hi';
  const location = useLocation();
  const navigate = useNavigate();
  const { customerUser, adminUser, updateCustomerUser } = useAuth();
  const resolvedAuth = isAuthenticated ?? Boolean(customerUser || adminUser);
  const canPlayVideo = resolvedAuth && !stream.playbackLocked;
  const returnPath = `${location.pathname}${location.search}`;
  const [fullscreenNotice, setFullscreenNotice] = useState<string | null>(null);
  const playerControllerRef = useRef<LiveStreamPlayerController | null>(null);
  const [playbackState, setPlaybackState] = useState<PlayerPlaybackState>({
    playing: false,
    muted: false,
    volume: 100,
    currentTime: 0,
    duration: 0,
    ready: false,
    liveEdgeOffsetSeconds: 0,
    atLiveEdge: true,
  });
  const [fullscreenDrawerOpen, setFullscreenDrawerOpen] = useState(false);
  const [seekPulseSide, setSeekPulseSide] = useState<'left' | 'right' | null>(null);
  const [seekPulseAccumSeconds, setSeekPulseAccumSeconds] = useState(10);
  const [centerPulseKind, setCenterPulseKind] = useState<'play' | 'pause' | null>(null);
  const lastStageTapRef = useRef<{ time: number; side: 'left' | 'center' | 'right' } | null>(null);
  const seekBurstTimerRef = useRef<number | null>(null);
  const singleTapTimerRef = useRef<number | null>(null);
  const centerPulseTimerRef = useRef<number | null>(null);

  // JioHotstar-style stage brightness/volume/seek/pinch gestures + floating match cheers overlay
  const isNativeBrightness = useMemo(() => Capacitor.isNativePlatform(), []);
  const [stageBrightnessPct, setStageBrightnessPct] = useState(100);
  const [stageVolumePct, setStageVolumePct] = useState(100);
  const [zoomScale, setZoomScale] = useState(1);
  const [gestureHud, setGestureHud] = useState<{
    kind: 'brightness' | 'volume';
    value: number;
  } | null>(null);
  const [seekPreviewHud, setSeekPreviewHud] = useState<{
    targetSec: number;
    deltaSec: number;
    liveBehindSec: number;
  } | null>(null);
  const [stageCheerParticles, setStageCheerParticles] = useState<
    Array<{ id: string; emoji: string; offsetX: number }>
  >([]);
  const gestureHudTimerRef = useRef<number | null>(null);
  const suppressGestureClickRef = useRef(false);
  const pinchRef = useRef<{
    active: boolean;
    startDist: number;
    startScale: number;
  } | null>(null);
  const stageDragRef = useRef<{
    active: boolean;
    mode: 'pending' | 'brightness' | 'volume' | 'seek';
    side: 'brightness' | 'volume' | 'center';
    startX: number;
    startY: number;
    startVal: number;
    startTime: number;
    stageWidth: number;
    stageHeight: number;
    triggered: boolean;
    previewTargetSec: number;
  } | null>(null);
  const lastTouchInteractionRef = useRef<number>(0);

  const {
    stageRef,
    controlsVisible,
    touchLocked,
    lockedHintVisible,
    isNativeFullscreen,
    isExpandedFallback,
    isFullscreenActive,
    isCssLandscapeFallback,
    viewportWidth,
    viewportHeight,
    layout,
    showControlsTemporarily,
    toggleControls,
    notifyUserInteraction,
    pauseAutoHide,
    resumeAutoHide,
    toggleTouchLock,
    showLockedHintBriefly,
    exitFullscreen,
    toggleFullscreen,
  } = useImmersivePlayer({
    autoHideMs: 5000,
    initiallyVisible: true,
    isPaused: Boolean(
      playbackState.ready &&
        !playbackState.playing &&
        !playbackState.buffering &&
        !playbackState.unstarted
    ),
    onFullscreenFallbackNotice: setFullscreenNotice,
  });

  useEffect(() => {
    if (!isFullscreenActive) {
      setFullscreenDrawerOpen(false);
      setZoomScale(1);
    }
  }, [isFullscreenActive]);

  useEffect(() => {
    if (!isNativeBrightness) return;
    let active = true;
    MaidanNative.getScreenBrightness()
      .then((res) => {
        if (!active) return;
        if (typeof res?.brightness === 'number' && res.brightness > 0) {
          setStageBrightnessPct(Math.max(10, Math.min(100, Math.round(res.brightness * 100))));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
      MaidanNative.resetScreenBrightness().catch(() => {});
    };
  }, [isNativeBrightness]);

  const applyBrightness = useCallback(
    (pct: number) => {
      const minPct = isNativeBrightness ? 10 : 35;
      const clamped = Math.max(minPct, Math.min(100, Math.round(pct)));
      setStageBrightnessPct(clamped);
      if (isNativeBrightness) {
        MaidanNative.setScreenBrightness({ brightness: clamped / 100 }).catch(() => {});
      }
    },
    [isNativeBrightness]
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (fullscreenDrawerOpen && isFullscreenActive) {
      document.documentElement.dataset.fullscreenDrawerOpen = 'true';
    } else {
      delete document.documentElement.dataset.fullscreenDrawerOpen;
    }
    return () => {
      delete document.documentElement.dataset.fullscreenDrawerOpen;
    };
  }, [fullscreenDrawerOpen, isFullscreenActive]);

  useEffect(() => {
    const onCloseDrawer = () => setFullscreenDrawerOpen(false);
    window.addEventListener('maidanlive:close-fullscreen-drawer', onCloseDrawer);
    return () => {
      window.removeEventListener('maidanlive:close-fullscreen-drawer', onCloseDrawer);
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
      }
      if (seekBurstTimerRef.current) {
        window.clearTimeout(seekBurstTimerRef.current);
      }
      if (gestureHudTimerRef.current) {
        window.clearTimeout(gestureHudTimerRef.current);
      }
      if (centerPulseTimerRef.current) {
        window.clearTimeout(centerPulseTimerRef.current);
      }
    };
  }, []);

  const kabaddiDetails = useMemo<KabaddiDetails | null>(() => {
    const sport = score?.sportType || stream.gameName;
    if (sport !== 'Kabaddi') return null;
    return normalizeKabaddiDetails(score?.sportSpecificDetails);
  }, [score?.sportType, score?.sportSpecificDetails, stream.gameName]);

  const [kabaddiNowMs, setKabaddiNowMs] = useState<number>(() => Date.now());
  const kabaddiClockRunning = Boolean(
    kabaddiDetails &&
      !kabaddiDetails.matchCompleted &&
      (kabaddiDetails.clock.status === 'RUNNING' ||
        kabaddiDetails.clock.status === 'EXTRA_TIME' ||
        kabaddiDetails.clock.status === 'BREAK' ||
        kabaddiDetails.clock.timeoutActive ||
        kabaddiDetails.clock.raidRunning ||
        kabaddiDetails.doOrDie.active)
  );

  useEffect(() => {
    if (!kabaddiClockRunning) return;
    setKabaddiNowMs(Date.now());
    const id = window.setInterval(() => setKabaddiNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [kabaddiClockRunning]);

  const broadcast = useMemo(
    () => normalizeBroadcast(stream, score, kabaddiNowMs),
    [stream, score, kabaddiNowMs]
  );

  const normalizedOverlayConfig = useMemo(
    () => normalizeOverlayConfig(stream.overlayConfig),
    [stream.overlayConfig]
  );
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const w = Math.round(rect.width);
        const h = Math.round(rect.height);
        setStageSize((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [stageRef, isFullscreenActive, isCssLandscapeFallback, broadcast.id]);

  const isPortraitViewport = layout.viewportOrientation === 'portrait' && !isFullscreenActive;
  const playerOrientation: OverlayOrientation = useMemo(() => {
    if (isFullscreenActive) {
      if (!isCssLandscapeFallback && stageSize.height > stageSize.width) {
        return 'portrait';
      }
      return 'landscape';
    }
    return isPortraitViewport ? 'portrait' : 'landscape';
  }, [isFullscreenActive, isCssLandscapeFallback, stageSize.width, stageSize.height, isPortraitViewport]);

  const resolvedPlayerOverlayConfig = useMemo(
    () =>
      resolveEffectiveOverlayConfig(normalizedOverlayConfig, {
        orientation: playerOrientation,
        destination: 'viewer',
      }),
    [normalizedOverlayConfig, playerOrientation]
  );

  const stageCanvasGeometry = useMemo(() => {
    const measuredW =
      stageSize.width > 0
        ? stageSize.width
        : isFullscreenActive
          ? Math.max(viewportWidth, 800)
          : Math.min(viewportWidth, 960);
    const measuredH =
      stageSize.height > 0
        ? stageSize.height
        : Math.round((measuredW * 9) / 16);
    const stageIsVertical = measuredH > measuredW;
    const scale = stageIsVertical
      ? Math.max(0.28, measuredW / 1080)
      : Math.max(0.36, measuredW / 1920);
    return {
      canvasW: Math.max(320, Math.round(measuredW / scale)),
      canvasH: Math.max(200, Math.round(measuredH / scale)),
      scale,
    };
  }, [stageSize.width, stageSize.height, isFullscreenActive, viewportWidth]);
  const timeoutInfo = useMemo(
    () => resolveMatchTimeoutState(stream, score, kabaddiNowMs),
    [stream, score, kabaddiNowMs]
  );
  const timeoutDecision = useMemo(
    () => resolveTimeoutOverlayDecision(normalizedOverlayConfig, timeoutInfo),
    [normalizedOverlayConfig, timeoutInfo]
  );

  const {
    activeItem: activeEventItem,
    isExiting: isEventExiting,
    eventPhase,
  } = useBroadcastEventQueue({
    matchId: broadcast.id,
    overlayConfig: normalizedOverlayConfig,
  });

  const kabaddiActiveRaids = useMemo(
    () => (kabaddiDetails ? kabaddiDetails.raidTimeline.filter((r) => !r.reverted) : []),
    [kabaddiDetails]
  );

  const storageKey = `maidanlive_sb_vis_${broadcast.id || broadcast.youtubeVideoId}`;

  const [scoreboardVisible, setScoreboardVisible] = useState<boolean>(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved === 'true') return true;
      if (saved === 'false') return false;
    } catch {
      // Ignore storage error
    }
    return broadcast.scoreboardVisibleByDefault;
  });

  const [showUpcomingPreview, setShowUpcomingPreview] = useState(false);
  const { lowDataMode, setLowDataMode } = useLowDataMode();
  const [videoDisabled, setVideoDisabled] = useState<boolean>(() => getLowDataModePreference());
  const toggleScoreOnlyMode = useCallback(
    (force?: boolean) => {
      const next = typeof force === 'boolean' ? force : !videoDisabled;
      setVideoDisabled(next);
      setLowDataMode(next);
    },
    [setLowDataMode, videoDisabled]
  );
  const handleEnableVideo = useCallback(() => {
    toggleScoreOnlyMode(false);
  }, [toggleScoreOnlyMode]);
  const handleControllerReady = useCallback((ctrl: LiveStreamPlayerController | null) => {
    playerControllerRef.current = ctrl;
  }, []);
  const handleShowUpcomingPreview = useCallback(() => setShowUpcomingPreview(true), []);
  const handleCloseFullscreenDrawer = useCallback(() => setFullscreenDrawerOpen(false), []);
  const handleOpenSwitcher = useCallback(() => setSwitcherOpen(true), []);
  const handleCloseSwitcher = useCallback(() => setSwitcherOpen(false), []);
  const handleCloseChatShare = useCallback(() => setChatShareOpen(false), []);
  const [playerSignal, setPlayerSignal] = useState<PlayerPlaybackSignal>('ok');
  const userPickedTabRef = useRef(false);
  const stageSentinelRef = useRef<HTMLDivElement | null>(null);
  const [isScrolledPastStage, setIsScrolledPastStage] = useState(false);
  const [miniDismissed, setMiniDismissed] = useState(false);
  const [desktopChatOpen, setDesktopChatOpen] = useState(true);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [chatShareOpen, setChatShareOpen] = useState(false);
  const [statusCardOpen, setStatusCardOpen] = useState(false);
  const handleCloseStatusCard = useCallback(() => setStatusCardOpen(false), []);
  const [revealedSpoiler, setRevealedSpoiler] = useState(false);
  const [recapCopied, setRecapCopied] = useState(false);
  const [highlightFilter, setHighlightFilter] = useState<'all' | 'wickets_goals' | 'boundaries' | 'turning'>('all');
  const { spoilerFree } = useSpoilerFreeMode();
  const { isReminded, toggleReminder } = useMatchReminders();
  const [activeTab, setActiveTab] = useState<DetailTab>(() =>
    broadcast.sport === 'Cricket' ? 'scorecard' : 'commentary'
  );
  useEffect(() => {
    userPickedTabRef.current = false;
    setRevealedSpoiler(false);
    setHighlightFilter('all');
    setMiniDismissed(false);
    setActiveTab(broadcast.sport === 'Cricket' ? 'scorecard' : 'commentary');
  }, [broadcast.id]);
  useEffect(() => {
    if (!userPickedTabRef.current && broadcast.sport === 'Cricket' && activeTab === 'commentary') {
      setActiveTab('scorecard');
    }
  }, [broadcast.sport, activeTab]);

  useEffect(() => {
    const el = stageSentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        const scrolledPast = !entry.isIntersecting;
        setIsScrolledPastStage(scrolledPast);
        if (!scrolledPast) {
          setMiniDismissed(false);
        }
      },
      { threshold: 0.15 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [broadcast.id]);
  const [publicSponsors, setPublicSponsors] = useState<SponsorData[]>(
    () => initialPublicSponsors || []
  );
  const [matchStats, setMatchStats] = useState<PlayerMatchStatRecord[]>(
    () => initialMatchStats || []
  );

  const recentImportantEvent = useMemo(
    () => extractRecentImportantEvent(history, broadcast.sport),
    [history, broadcast.sport]
  );
  const [visibleRecentEventKey, setVisibleRecentEventKey] = useState<string | null>(null);
  useEffect(() => {
    if (!recentImportantEvent) {
      setVisibleRecentEventKey(null);
      return;
    }
    setVisibleRecentEventKey(recentImportantEvent.key);
    const id = window.setTimeout(() => setVisibleRecentEventKey(null), 4500);
    return () => window.clearTimeout(id);
  }, [recentImportantEvent]);

  const [lineupPlayers, setLineupPlayers] = useState<{ teamA: PlayerData[]; teamB: PlayerData[] }>(
    () => initialLineupPlayers || { teamA: [], teamB: [] }
  );

  const mergedRoster = useMemo(
    () => mergeMatchRoster(stream, [...lineupPlayers.teamA, ...lineupPlayers.teamB]),
    [stream, lineupPlayers]
  );

  const kabaddiStatRows = useMemo(() => {
    if (!kabaddiDetails) return [];
    const byPlayerId = new Map<string, PlayerMatchStatRecord>();
    for (const st of matchStats) {
      const pObj = typeof st.playerId === 'object' && st.playerId ? st.playerId : null;
      const pId = pObj?._id || (typeof st.playerId === 'string' ? st.playerId : '');
      if (pId) byPlayerId.set(pId, st);
    }
    const rows: Array<{
      id: string;
      playerId: string;
      name: string;
      jersey?: number | string | null;
      position?: string;
      teamName: string;
      isMvp: boolean;
      raidPoints: number;
      tacklePoints: number;
      bonusPoints: number;
      superRaids: number;
      superTackles: number;
      outCount: number;
      revivals: number;
    }> = [];
    const seenKeys = new Set<string>();
    const appendSide = (
      courtPlayers: KabaddiDetails['courtPlayersA'],
      rosterPlayers: UnifiedMatchPlayer[],
      teamName: string
    ) => {
      for (const cp of courtPlayers) {
        const db = byPlayerId.get(cp.playerId);
        const nameKey = `${teamName}:${cp.name.trim().toLowerCase()}`;
        seenKeys.add(nameKey);
        if (cp.playerId) seenKeys.add(`id:${cp.playerId}`);
        rows.push({
          id: cp.playerId || `${teamName}-${cp.name}`,
          playerId: cp.playerId,
          name: cp.name,
          jersey: cp.jerseyNumber,
          position: cp.role || '',
          teamName,
          isMvp: Boolean(db?.isMvp),
          raidPoints: Math.max(cp.stats.raidPoints || 0, db?.raidPoints || 0),
          tacklePoints: Math.max(cp.stats.tacklePoints || 0, db?.tacklePoints || 0),
          bonusPoints: Math.max(cp.stats.bonusPoints || 0, db?.bonusPoints || 0),
          superRaids: cp.stats.superRaids || 0,
          superTackles: cp.stats.superTackles || 0,
          outCount: cp.stats.outCount || 0,
          revivals: cp.stats.revivals || 0,
        });
      }
      for (const rp of rosterPlayers) {
        const nameKey = `${teamName}:${rp.name.trim().toLowerCase()}`;
        if (seenKeys.has(nameKey) || (rp.dbPlayerId && seenKeys.has(`id:${rp.dbPlayerId}`))) {
          continue;
        }
        seenKeys.add(nameKey);
        const db = rp.dbPlayerId ? byPlayerId.get(rp.dbPlayerId) : undefined;
        rows.push({
          id: rp.id,
          playerId: rp.dbPlayerId || '',
          name: rp.name,
          jersey: rp.jerseyNumber,
          position: rp.position || '',
          teamName,
          isMvp: Boolean(db?.isMvp),
          raidPoints: db?.raidPoints || 0,
          tacklePoints: db?.tacklePoints || 0,
          bonusPoints: db?.bonusPoints || 0,
          superRaids: 0,
          superTackles: 0,
          outCount: 0,
          revivals: 0,
        });
      }
    };
    appendSide(kabaddiDetails.courtPlayersA, mergedRoster.teamA, stream.teamAName || 'Team A');
    appendSide(kabaddiDetails.courtPlayersB, mergedRoster.teamB, stream.teamBName || 'Team B');
    for (const st of matchStats) {
      const pObj = typeof st.playerId === 'object' && st.playerId ? st.playerId : null;
      const tObj = typeof st.teamId === 'object' && st.teamId ? st.teamId : null;
      const pId = pObj?._id || (typeof st.playerId === 'string' ? st.playerId : '');
      if (pId && seenKeys.has(`id:${pId}`)) continue;
      const tName = tObj?.shortName || tObj?.name || '—';
      const pName = pObj?.name || 'Player';
      if (seenKeys.has(`${tName}:${pName.toLowerCase()}`)) continue;
      rows.push({
        id: st.id || pId || `stat_${rows.length}`,
        playerId: pId,
        name: pName,
        teamName: tName,
        isMvp: Boolean(st.isMvp),
        raidPoints: st.raidPoints || 0,
        tacklePoints: st.tacklePoints || 0,
        bonusPoints: st.bonusPoints || 0,
        superRaids: 0,
        superTackles: 0,
        outCount: 0,
        revivals: 0,
      });
    }
    return rows.sort(
      (a, b) =>
        b.raidPoints + b.tacklePoints + b.bonusPoints - (a.raidPoints + a.tacklePoints + a.bonusPoints)
    );
  }, [kabaddiDetails, matchStats, mergedRoster, stream.teamAName, stream.teamBName]);

  const cricketPlayerStatRows = useMemo(() => {
    if (broadcast.sport !== 'Cricket') return [];
    const d = normalizeCricketDetails(
      (score?.sportSpecificDetails || {}) as Partial<CricketDetails>
    );
    const teamAName = stream.teamAName || 'Team A';
    const teamBName = stream.teamBName || 'Team B';
    const card1 = deriveCricketInningsScorecard(d, 1, teamAName, teamBName);
    const card2 = deriveCricketInningsScorecard(d, 2, teamAName, teamBName);

    interface CricketStatRow {
      key: string;
      playerId: string;
      name: string;
      jersey?: number | null;
      position?: string;
      teamName: string;
      runs: number;
      balls: number;
      fours: number;
      sixes: number;
      strikeRate: string;
      onStrike: boolean;
      overs: string;
      wickets: number;
      runsConceded: number;
      economy: string;
      isMvp: boolean;
      statusNote: string;
    }

    const rowMap = new Map<string, CricketStatRow>();
    const ensureRow = (
      name: string,
      teamName: string,
      opts?: { playerId?: string; jersey?: number | null; position?: string }
    ): CricketStatRow => {
      const k = `${teamName.toLowerCase()}::${name.trim().toLowerCase()}`;
      let row = rowMap.get(k);
      if (!row) {
        row = {
          key: k,
          playerId: opts?.playerId || '',
          name: name.trim(),
          jersey: opts?.jersey ?? null,
          position: opts?.position || '',
          teamName,
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          strikeRate: '0.0',
          onStrike: false,
          overs: '—',
          wickets: 0,
          runsConceded: 0,
          economy: '—',
          isMvp: false,
          statusNote: 'Squad',
        };
        rowMap.set(k, row);
      } else {
        if (!row.playerId && opts?.playerId) row.playerId = opts.playerId;
        if (row.jersey == null && opts?.jersey != null) row.jersey = opts.jersey;
        if (!row.position && opts?.position) row.position = opts.position;
      }
      return row;
    };

    // Seed with full drafted/DB rosters first so jersey numbers & positions populate
    for (const p of mergedRoster.teamA) {
      ensureRow(p.name, teamAName, {
        playerId: p.dbPlayerId || '',
        jersey: p.jerseyNumber ?? null,
        position: p.position || '',
      });
    }
    for (const p of mergedRoster.teamB) {
      ensureRow(p.name, teamBName, {
        playerId: p.dbPlayerId || '',
        jersey: p.jerseyNumber ?? null,
        position: p.position || '',
      });
    }

    // Apply live batting & bowling stats from both innings
    for (const card of [card1, card2]) {
      for (const b of card.batting) {
        const row = ensureRow(b.name, card.battingTeamName);
        row.runs += b.runs;
        row.balls += b.balls;
        row.fours += b.fours;
        row.sixes += b.sixes;
        row.strikeRate = row.balls > 0 ? ((row.runs / row.balls) * 100).toFixed(1) : '0.0';
        row.onStrike = row.onStrike || b.onStrike;
        row.statusNote = b.isOut ? b.dismissalText : b.onStrike ? 'Batting *' : 'Not out';
      }
      for (const bw of card.bowling) {
        const row = ensureRow(bw.name, card.bowlingTeamName);
        row.overs = bw.overs;
        row.wickets += bw.wickets;
        row.runsConceded += bw.runsConceded;
        row.economy = bw.economy;
        if (row.statusNote === 'Squad') row.statusNote = 'Bowled';
      }
    }

    // Merge verified PlayerMatchStat overrides (MVP, DB IDs, any manually saved rows)
    for (const st of matchStats) {
      const pObj = typeof st.playerId === 'object' && st.playerId ? st.playerId : null;
      const tObj = typeof st.teamId === 'object' && st.teamId ? st.teamId : null;
      const pId = pObj?._id || (typeof st.playerId === 'string' ? st.playerId : '');
      const tName = tObj?.name || tObj?.shortName || teamAName;
      const pName = pObj?.name || '';
      if (!pName) continue;
      const row = ensureRow(pName, tName, { playerId: pId });
      if (st.isMvp) row.isMvp = true;
      if ((st.runs || 0) > row.runs) row.runs = st.runs;
      if ((st.ballsFaced || 0) > row.balls) row.balls = st.ballsFaced;
      if ((st.fours || 0) > row.fours) row.fours = st.fours;
      if ((st.sixes || 0) > row.sixes) row.sixes = st.sixes;
      if ((st.wickets || 0) > row.wickets) row.wickets = st.wickets;
      if (row.balls > 0) row.strikeRate = ((row.runs / row.balls) * 100).toFixed(1);
    }

    return Array.from(rowMap.values()).sort((a, b) => {
      const aAct = a.runs + a.balls + a.wickets * 20 + (a.overs !== '—' ? 5 : 0);
      const bAct = b.runs + b.balls + b.wickets * 20 + (b.overs !== '—' ? 5 : 0);
      return bAct - aAct;
    });
  }, [broadcast.sport, score?.sportSpecificDetails, mergedRoster, matchStats, stream.teamAName, stream.teamBName]);

  const generalSportStatRows = useMemo(() => {
    if (broadcast.sport === 'Cricket' || broadcast.sport === 'Kabaddi') return [];
    const teamAName = stream.teamAName || 'Team A';
    const teamBName = stream.teamBName || 'Team B';

    interface GeneralStatRow {
      id: string;
      playerId: string;
      name: string;
      jersey?: number | null;
      position?: string;
      teamName: string;
      goals: number;
      assists: number;
      yellowCards: number;
      redCards: number;
      attackPoints: number;
      blockPoints: number;
      serveAces: number;
      pointsScored: number;
      isMvp: boolean;
    }

    const rowMap = new Map<string, GeneralStatRow>();
    const ensure = (
      name: string,
      teamName: string,
      opts?: { playerId?: string; jersey?: number | null; position?: string }
    ): GeneralStatRow => {
      const key = `${teamName.toLowerCase()}::${name.trim().toLowerCase()}`;
      let row = rowMap.get(key);
      if (!row) {
        row = {
          id: opts?.playerId || key,
          playerId: opts?.playerId || '',
          name: name.trim(),
          jersey: opts?.jersey ?? null,
          position: opts?.position || '',
          teamName,
          goals: 0,
          assists: 0,
          yellowCards: 0,
          redCards: 0,
          attackPoints: 0,
          blockPoints: 0,
          serveAces: 0,
          pointsScored: 0,
          isMvp: false,
        };
        rowMap.set(key, row);
      } else {
        if (!row.playerId && opts?.playerId) row.playerId = opts.playerId;
        if (row.jersey == null && opts?.jersey != null) row.jersey = opts.jersey;
        if (!row.position && opts?.position) row.position = opts.position;
      }
      return row;
    };

    for (const p of mergedRoster.teamA) {
      ensure(p.name, teamAName, {
        playerId: p.dbPlayerId || '',
        jersey: p.jerseyNumber ?? null,
        position: p.position || '',
      });
    }
    for (const p of mergedRoster.teamB) {
      ensure(p.name, teamBName, {
        playerId: p.dbPlayerId || '',
        jersey: p.jerseyNumber ?? null,
        position: p.position || '',
      });
    }

    // Derive live events from ScoreHistory for active players
    for (const h of history) {
      if (h.reverted || h.entryType === 'UNDO') continue;
      const tName = h.teamSide === 'B' ? teamBName : teamAName;
      if (h.playerName) {
        const r = ensure(h.playerName, tName);
        const ev = String(h.eventType || '').toUpperCase();
        if (ev === 'GOAL' || ev === 'PENALTY_GOAL') r.goals += 1;
        if (ev === 'YELLOW_CARD') r.yellowCards += 1;
        if (ev === 'RED_CARD') r.redCards += 1;
        if (ev.includes('ATTACK') || ev.includes('SPIKE')) r.attackPoints += 1;
        if (ev.includes('BLOCK')) r.blockPoints += 1;
        if (ev.includes('ACE') || ev.includes('SERVE')) r.serveAces += 1;
        r.pointsScored += Math.max(0, Number(h.pointsAwarded || 0));
      }
      if (h.assistPlayerName) {
        const aRow = ensure(h.assistPlayerName, tName);
        aRow.assists += 1;
      }
    }

    for (const st of matchStats) {
      const pObj = typeof st.playerId === 'object' && st.playerId ? st.playerId : null;
      const tObj = typeof st.teamId === 'object' && st.teamId ? st.teamId : null;
      const pId = pObj?._id || (typeof st.playerId === 'string' ? st.playerId : '');
      const pName = pObj?.name || '';
      if (!pName) continue;
      const tName = tObj?.name || tObj?.shortName || teamAName;
      const r = ensure(pName, tName, { playerId: pId });
      r.isMvp = Boolean(st.isMvp);
      r.goals = Math.max(r.goals, st.goals || 0);
      r.assists = Math.max(r.assists, st.assists || 0);
      r.yellowCards = Math.max(r.yellowCards, st.yellowCards || 0);
      r.redCards = Math.max(r.redCards, st.redCards || 0);
      r.attackPoints = Math.max(r.attackPoints, st.attackPoints || 0);
      r.blockPoints = Math.max(r.blockPoints, st.blockPoints || 0);
      r.serveAces = Math.max(r.serveAces, st.serveAces || 0);
    }

    return Array.from(rowMap.values()).sort(
      (a, b) =>
        b.goals * 10 +
        b.assists * 5 +
        b.pointsScored +
        b.attackPoints +
        b.blockPoints +
        b.serveAces -
        (a.goals * 10 + a.assists * 5 + a.pointsScored + a.attackPoints + a.blockPoints + a.serveAces)
    );
  }, [broadcast.sport, history, matchStats, mergedRoster, stream.teamAName, stream.teamBName]);

  const [upcomingFixtures, setUpcomingFixtures] = useState<FixtureData[]>(
    () => initialUpcomingFixtures || []
  );
  const [followBusyId, setFollowBusyId] = useState<string | null>(null);
  const [followFeedback, setFollowFeedback] = useState<string | null>(null);

  const activeVideoId =
    wantsReplay && broadcast.replayPublished && broadcast.replayVideoId
      ? broadcast.replayVideoId
      : broadcast.youtubeVideoId;

  const {
    floatingStream,
    dismissedStreamId,
    openFloatingPlayer,
    updateFloatingPlayer,
  } = useFloatingCustomerPlayer();

  const floatingPayload = useMemo<FloatingCustomerStreamPayload | null>(() => {
    const provider = wantsReplay && broadcast.replayPublished ? 'youtube' : broadcast.activeProvider;
    const validFeed =
      provider === 'mediamtx'
        ? Boolean(broadcast.mediamtxPlaybackUrl || broadcast.mediamtxWebrtcUrl)
        : /^[a-zA-Z0-9_-]{11}$/.test((activeVideoId || '').trim());
    if (!broadcast.id || !validFeed) return null;
    const scoreSummary = `${broadcast.teamA.shortName || broadcast.teamA.name} ${broadcast.teamA.primaryText} vs ${broadcast.teamB.shortName || broadcast.teamB.name} ${broadcast.teamB.primaryText}`;
    return {
      id: broadcast.id,
      title: broadcast.title,
      sport: broadcast.sport,
      status: broadcast.status,
      provider,
      youtubeVideoId: activeVideoId,
      mediamtxPlaybackUrl: broadcast.mediamtxPlaybackUrl,
      mediamtxWebrtcUrl: broadcast.mediamtxWebrtcUrl,
      scoreSummary,
    };
  }, [
    broadcast.id,
    broadcast.title,
    broadcast.sport,
    broadcast.status,
    broadcast.activeProvider,
    broadcast.mediamtxPlaybackUrl,
    broadcast.mediamtxWebrtcUrl,
    broadcast.teamA.shortName,
    broadcast.teamA.name,
    broadcast.teamA.primaryText,
    broadcast.teamB.shortName,
    broadcast.teamB.name,
    broadcast.teamB.primaryText,
    activeVideoId,
    wantsReplay,
    broadcast.replayPublished,
  ]);

  const floatingSyncRef = useRef<{
    payload: FloatingCustomerStreamPayload | null;
    canFloat: boolean;
    dismissedId: string | null;
    activeFloatingId: string | null;
    updateFn: (p: FloatingCustomerStreamPayload) => void;
  }>({
    payload: null,
    canFloat: false,
    dismissedId: null,
    activeFloatingId: null,
    updateFn: updateFloatingPlayer,
  });

  const canAutoFloatNow = Boolean(
    canPlayVideo &&
      !videoDisabled &&
      floatingPayload &&
      (broadcast.status === 'LIVE' || playbackState.playing || floatingStream?.id === broadcast.id)
  );

  floatingSyncRef.current = {
    payload: floatingPayload,
    canFloat: canAutoFloatNow,
    dismissedId: dismissedStreamId,
    activeFloatingId: floatingStream?.id || null,
    updateFn: updateFloatingPlayer,
  };

  useEffect(() => {
    if (floatingStream?.id === broadcast.id && floatingPayload && canPlayVideo && !videoDisabled) {
      updateFloatingPlayer(floatingPayload);
    }
  }, [floatingStream?.id, broadcast.id, floatingPayload, canPlayVideo, videoDisabled, updateFloatingPlayer]);

  useEffect(() => {
    return () => {
      const st = floatingSyncRef.current;
      if (st.canFloat && st.payload && st.dismissedId !== st.payload.id) {
        st.updateFn(st.payload);
      }
    };
  }, [broadcast.id]);

  // Keep stage volume indicator synced when player state updates
  useEffect(() => {
    if (typeof playbackState.volume === 'number') {
      setStageVolumePct(playbackState.muted ? 0 : playbackState.volume);
    }
  }, [playbackState.volume, playbackState.muted]);

  // Real-time Socket.IO Floating Match Cheers inside the video stage (never simulated)
  const stageReactionMeta = useMemo(
    () => getSportReactionMeta(broadcast.sport, isHi),
    [broadcast.sport, isHi]
  );
  const stageReactionMetaRef = useRef(stageReactionMeta);
  stageReactionMetaRef.current = stageReactionMeta;

  useEffect(() => {
    if (!broadcast.id || broadcast.status !== 'LIVE') {
      setStageCheerParticles([]);
      return;
    }
    const socket = getSocketClient();
    const onStageCheerBurst = (payload: {
      streamId?: string;
      reaction?: FanCheerReaction;
    }) => {
      if (payload?.streamId !== broadcast.id || !payload.reaction) return;
      const meta = stageReactionMetaRef.current.find((r) => r.key === payload.reaction);
      if (!meta) return;
      const pid = `st_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const offsetX = Math.round((Math.random() - 0.5) * 44);
      setStageCheerParticles((prev) => [...prev.slice(-17), { id: pid, emoji: meta.emoji, offsetX }]);
      window.setTimeout(() => {
        setStageCheerParticles((prev) => prev.filter((p) => p.id !== pid));
      }, 1300);
    };
    socket.on('match:cheer_burst', onStageCheerBurst);
    return () => {
      socket.off('match:cheer_burst', onStageCheerBurst);
    };
  }, [broadcast.id, broadcast.status]);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved === 'true') setScoreboardVisible(true);
      else if (saved === 'false') setScoreboardVisible(false);
      else setScoreboardVisible(broadcast.scoreboardVisibleByDefault);
    } catch {
      setScoreboardVisible(broadcast.scoreboardVisibleByDefault);
    }
  }, [storageKey, broadcast.scoreboardVisibleByDefault]);

  useEffect(() => {
    if (initialPublicSponsors) setPublicSponsors(initialPublicSponsors);
  }, [initialPublicSponsors]);

  useEffect(() => {
    if (initialMatchStats) setMatchStats(initialMatchStats);
  }, [initialMatchStats]);

  useEffect(() => {
    if (initialLineupPlayers) setLineupPlayers(initialLineupPlayers);
  }, [initialLineupPlayers]);

  useEffect(() => {
    if (initialUpcomingFixtures) setUpcomingFixtures(initialUpcomingFixtures);
  }, [initialUpcomingFixtures]);

  // Load live_match sponsors, match player stats, lineups, and upcoming fixtures (when not prefetched by /detail bundle)
  useEffect(() => {
    if (!broadcast.id || prefetchedDetailBundle) return;
    platformOpsService
      .listPublicSponsors({
        placement: 'live_match',
        liveStreamId: broadcast.id,
        tournamentId: broadcast.tournamentId || undefined,
      })
      .then((list) => {
        setPublicSponsors(list);
        list.forEach((sp) => platformOpsService.trackSponsorImpression(sp.id));
      })
      .catch(() => {});

    platformOpsService
      .listMatchPlayerStats(broadcast.id)
      .then(setMatchStats)
      .catch(() => setMatchStats([]));

    if (broadcast.teamA.id || broadcast.teamB.id) {
      Promise.all([
        broadcast.teamA.id
          ? entityService.listPlayers({ teamId: broadcast.teamA.id }).catch(() => [])
          : Promise.resolve([]),
        broadcast.teamB.id
          ? entityService.listPlayers({ teamId: broadcast.teamB.id }).catch(() => [])
          : Promise.resolve([]),
      ]).then(([teamA, teamB]) =>
        setLineupPlayers({
          teamA,
          teamB,
        })
      );
    }

    if (broadcast.tournamentId) {
      tournamentWorkflowService
        .listFixtures(broadcast.tournamentId)
        .then((fxList) =>
          setUpcomingFixtures(
            fxList.filter((f) => f.status === 'SCHEDULED' || f.status === 'LIVE').slice(0, 6)
          )
        )
        .catch(() => setUpcomingFixtures([]));
    }
  }, [broadcast.id, broadcast.tournamentId, broadcast.teamA.id, broadcast.teamB.id, prefetchedDetailBundle]);

  const toggleScoreboard = useCallback(() => {
    setScoreboardVisible((prev) => {
      const next = !prev;
      try {
        sessionStorage.setItem(storageKey, String(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, [storageKey]);

  async function handleToggleFollow(teamId: string, teamName: string) {
    if (!customerUser) {
      setFollowFeedback('Sign in on the Player Portal to follow teams.');
      return;
    }
    const followedSet = new Set(customerUser.followedTeamIds || []);
    const isFollowing = followedSet.has(teamId);
    try {
      setFollowBusyId(teamId);
      const res = isFollowing
        ? await engagementService.unfollowTeam(teamId)
        : await engagementService.followTeam(teamId);
      updateCustomerUser({ ...customerUser, followedTeamIds: res.followedTeamIds });
      setFollowFeedback(isFollowing ? `Unfollowed ${teamName}.` : `Following ${teamName}!`);
      window.setTimeout(() => setFollowFeedback(null), 2500);
    } catch {
      setFollowFeedback('Unable to update follow status.');
    } finally {
      setFollowBusyId(null);
    }
  }

  const venueObj = typeof stream.venueId === 'object' && stream.venueId ? stream.venueId : null;
  const mapsUrl = buildGoogleMapsUrl(venueObj, stream.location);
  const followedIds = new Set(customerUser?.followedTeamIds || []);

  // Show viewer count ONLY if public or signed-in admin
  const canSeeViewers =
    typeof broadcast.activeViewers === 'number' &&
    (broadcast.viewerCountVisibility === 'public' || Boolean(adminUser));

  // Merge deduplicated match partners (overlays + placement sponsors)
  const partnerSponsors: SponsorData[] = [];
  const seenSp = new Set<string>();
  for (const ov of sponsorOverlays) {
    const sp = ov.sponsor || (typeof ov.sponsorId === 'object' ? ov.sponsorId : null);
    if (sp && sp.id && !seenSp.has(sp.id)) {
      seenSp.add(sp.id);
      partnerSponsors.push(sp);
    }
  }
  for (const sp of publicSponsors) {
    if (sp.id && !seenSp.has(sp.id)) {
      seenSp.add(sp.id);
      partnerSponsors.push(sp);
    }
  }

  const canQuickScore = Boolean(
    adminUser &&
      (adminUser.role === 'SUPER_ADMIN' ||
        adminUser.role === 'ADMIN' ||
        adminUser.permissions?.manageScores ||
        stream.authorizedScorerId === adminUser.id ||
        stream.backupScorerId === adminUser.id)
  );

  const activePlayerProvider =
    wantsReplay && broadcast.replayPublished ? 'youtube' : broadcast.activeProvider;
  const isLiveStream = broadcast.status === 'LIVE' && !wantsReplay;
  const hasReconnectingAlert =
    !connected || resyncing || playerSignal === 'error' || playerSignal === 'reconnecting';
  const showDockedMiniPlayer =
    isScrolledPastStage && !miniDismissed && !isFullscreenActive && canPlayVideo && !videoDisabled;
  const showHud = controlsVisible && !showDockedMiniPlayer;
  const isReplaySpoilerHidden = Boolean(
    (wantsReplay || broadcast.status === 'ENDED') && spoilerFree && !revealedSpoiler
  );
  const matchReminded = isReminded(broadcast.id);
  const playerVisibilityDecision = useMemo(
    () =>
      resolveScoreboardVisibilityDecision({
        config: normalizedOverlayConfig,
        showScoreboardOnYoutube: broadcast.showScoreboardOnYoutube,
        orientation: playerOrientation,
        videoDisabled,
        viewerLocalVisible: scoreboardVisible,
      }),
    [
      normalizedOverlayConfig,
      broadcast.showScoreboardOnYoutube,
      playerOrientation,
      videoDisabled,
      scoreboardVisible,
    ]
  );
  const playerAdminVisibilityDecision = useMemo(
    () =>
      resolveScoreboardVisibilityDecision({
        config: normalizedOverlayConfig,
        showScoreboardOnYoutube: broadcast.showScoreboardOnYoutube,
        orientation: playerOrientation,
        videoDisabled,
        viewerLocalVisible: true,
      }),
    [normalizedOverlayConfig, broadcast.showScoreboardOnYoutube, playerOrientation, videoDisabled]
  );
  const hasBottomScoreboardOverlay = Boolean(
    canPlayVideo &&
      !videoDisabled &&
      playerVisibilityDecision.viewerVisible &&
      !resolvedPlayerOverlayConfig.obsBox?.enabled &&
      (!resolvedPlayerOverlayConfig.position ||
        resolvedPlayerOverlayConfig.position.startsWith('bottom'))
  );

  const postMatchTopPerformer = useMemo(() => {
    if (broadcast.sport === 'Cricket' && cricketPlayerStatRows.length > 0) {
      const top = cricketPlayerStatRows[0];
      return {
        name: top.name,
        summary: top.wickets > 0 ? `${top.runs} (${top.balls}) · ${top.wickets}w` : `${top.runs} runs (${top.balls}b)`,
      };
    }
    if (broadcast.sport === 'Kabaddi' && kabaddiStatRows.length > 0) {
      const top = kabaddiStatRows[0];
      const totalPts = top.raidPoints + top.tacklePoints + top.bonusPoints;
      return {
        name: top.name,
        summary: `${totalPts} pts (${top.raidPoints}R · ${top.tacklePoints}T)`,
      };
    }
    if (generalSportStatRows.length > 0) {
      const top = generalSportStatRows[0];
      const detail =
        broadcast.sport === 'Football'
          ? `${top.goals}G · ${top.assists}A`
          : broadcast.sport === 'Volleyball'
            ? `${top.attackPoints} Atk · ${top.serveAces} Ace`
            : `${top.pointsScored} pts`;
      return { name: top.name, summary: detail };
    }
    return { name: undefined, summary: undefined };
  }, [broadcast.sport, cricketPlayerStatRows, kabaddiStatRows, generalSportStatRows]);

  const showGestureHudTemporarily = useCallback(
    (kind: 'brightness' | 'volume', value: number) => {
      setGestureHud({ kind, value });
      if (gestureHudTimerRef.current) {
        window.clearTimeout(gestureHudTimerRef.current);
      }
      gestureHudTimerRef.current = window.setTimeout(() => {
        setGestureHud(null);
      }, 850);
    },
    []
  );

  const triggerCenterPlayPause = useCallback(() => {
    const nextKind: 'play' | 'pause' = playbackState.playing ? 'pause' : 'play';
    playerControllerRef.current?.togglePlay();
    setCenterPulseKind(nextKind);
    if (centerPulseTimerRef.current) {
      window.clearTimeout(centerPulseTimerRef.current);
    }
    centerPulseTimerRef.current = window.setTimeout(() => {
      setCenterPulseKind(null);
    }, 650);
    showControlsTemporarily();
  }, [playbackState.playing, showControlsTemporarily]);

  useEffect(() => {
    if (!canPlayVideo || videoDisabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === ' ' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        triggerCenterPlayPause();
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        void toggleFullscreen();
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        playerControllerRef.current?.toggleMute();
        showControlsTemporarily();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canPlayVideo, videoDisabled, triggerCenterPlayPause, toggleFullscreen, showControlsTemporarily]);

  useEffect(() => {
    if (videoDisabled && isNativeBrightness) {
      MaidanNative.resetScreenBrightness().catch(() => {});
    }
  }, [videoDisabled, isNativeBrightness]);

  const seekMin = isLiveStream ? playbackState.seekableStart || 0 : 0;
  const seekMax =
    isLiveStream && (playbackState.seekableEnd || 0) > 0
      ? playbackState.seekableEnd || playbackState.duration
      : playbackState.duration;
  const seekSpan = Math.max(0, seekMax - seekMin);
  const canSeekStage = Boolean(
    playbackState.isSeekable && seekSpan > 0 && (!isLiveStream || seekSpan > 15)
  );

  const handleStagePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== 'mouse') {
        lastTouchInteractionRef.current = Date.now();
      }
      if (videoDisabled || showDockedMiniPlayer || touchLocked || pinchRef.current?.active) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      // Avoid capturing OS edge navigation / status-bar swipes in fullscreen
      if (isFullscreenActive && typeof window !== 'undefined') {
        if (
          e.clientX < 18 ||
          e.clientX > window.innerWidth - 18 ||
          e.clientY < 18 ||
          e.clientY > window.innerHeight - 18
        ) {
          stageDragRef.current = null;
          return;
        }
      }

      const rect = e.currentTarget.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const xRatio = isCssLandscapeFallback
        ? (e.clientY - rect.top) / rect.height
        : (e.clientX - rect.left) / rect.width;
      const side: 'brightness' | 'volume' | 'center' =
        xRatio < 0.35 ? 'brightness' : xRatio > 0.65 ? 'volume' : 'center';

      stageDragRef.current = {
        active: true,
        mode: 'pending',
        side,
        startX: e.clientX,
        startY: e.clientY,
        startVal: side === 'brightness' ? stageBrightnessPct : stageVolumePct,
        startTime: playbackState.currentTime,
        stageWidth: Math.max(200, isCssLandscapeFallback ? rect.height : rect.width),
        stageHeight: Math.max(140, isCssLandscapeFallback ? rect.width : rect.height),
        triggered: false,
        previewTargetSec: playbackState.currentTime,
      };
    },
    [
      videoDisabled,
      showDockedMiniPlayer,
      touchLocked,
      isFullscreenActive,
      isCssLandscapeFallback,
      stageBrightnessPct,
      stageVolumePct,
      playbackState.currentTime,
    ]
  );

  const handleStagePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (pinchRef.current?.active) {
        stageDragRef.current = null;
        return;
      }
      const drag = stageDragRef.current;
      if (!drag || !drag.active) return;

      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      // In 90deg CW rotated landscape fallback: horizontal = +dy, vertical upward = +dx
      const videoHorizDelta = isCssLandscapeFallback ? dy : dx;
      const videoVertUpDelta = isCssLandscapeFallback ? dx : -dy;

      if (drag.mode === 'pending') {
        if (
          canSeekStage &&
          Math.abs(videoHorizDelta) >= 14 &&
          Math.abs(videoHorizDelta) > Math.abs(videoVertUpDelta) * 1.25
        ) {
          drag.mode = 'seek';
          drag.triggered = true;
          suppressGestureClickRef.current = true;
          pauseAutoHide();
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore
          }
        } else if (
          (drag.side === 'brightness' || drag.side === 'volume') &&
          Math.abs(videoVertUpDelta) >= 14 &&
          Math.abs(videoVertUpDelta) > Math.abs(videoHorizDelta) * 1.25
        ) {
          drag.mode = drag.side;
          drag.triggered = true;
          suppressGestureClickRef.current = true;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore
          }
        } else {
          return;
        }
      }

      if (drag.mode === 'seek') {
        const scrubWindow = Math.min(seekSpan, Math.max(90, seekSpan * 0.45));
        const offsetSec = (videoHorizDelta / drag.stageWidth) * scrubWindow;
        const targetSec = Math.round(
          Math.max(seekMin, Math.min(seekMax, drag.startTime + offsetSec))
        );
        drag.previewTargetSec = targetSec;
        setSeekPreviewHud({
          targetSec,
          deltaSec: Math.round(targetSec - drag.startTime),
          liveBehindSec: Math.max(0, Math.round(seekMax - targetSec)),
        });
        return;
      }

      const deltaPct = Math.round((videoVertUpDelta / (drag.stageHeight * 0.7)) * 100);
      if (drag.mode === 'brightness') {
        const minPct = isNativeBrightness ? 10 : 35;
        const nextBrightness = Math.max(minPct, Math.min(100, drag.startVal + deltaPct));
        applyBrightness(nextBrightness);
        showGestureHudTemporarily('brightness', nextBrightness);
      } else if (drag.mode === 'volume') {
        const nextVolume = Math.max(0, Math.min(100, drag.startVal + deltaPct));
        setStageVolumePct(nextVolume);
        playerControllerRef.current?.setVolume(nextVolume);
        showGestureHudTemporarily('volume', nextVolume);
      }
    },
    [
      isCssLandscapeFallback,
      canSeekStage,
      seekSpan,
      seekMin,
      seekMax,
      isNativeBrightness,
      applyBrightness,
      pauseAutoHide,
      showGestureHudTemporarily,
    ]
  );

  const handleStagePointerEnd = useCallback(
    (e: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
      const drag = stageDragRef.current;
      stageDragRef.current = null;
      if (drag?.triggered) {
        try {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        } catch {
          // ignore
        }
        if (drag.mode === 'seek') {
          setSeekPreviewHud(null);
          if (!cancelled) {
            playerControllerRef.current?.seekTo(drag.previewTargetSec);
          }
          resumeAutoHide();
          notifyUserInteraction();
        }
        window.setTimeout(() => {
          suppressGestureClickRef.current = false;
        }, 220);
      }
    },
    [notifyUserInteraction, resumeAutoHide]
  );

  const handleStageTouchStart = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      lastTouchInteractionRef.current = Date.now();
      if (!isFullscreenActive || touchLocked || videoDisabled) return;
      if (e.touches.length === 2) {
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
        stageDragRef.current = null;
        setSeekPreviewHud(null);
        pinchRef.current = {
          active: true,
          startDist: Math.max(10, dist),
          startScale: zoomScale,
        };
        suppressGestureClickRef.current = true;
      }
    },
    [isFullscreenActive, touchLocked, videoDisabled, zoomScale]
  );

  const handleStageTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      const pinch = pinchRef.current;
      if (!pinch?.active || e.touches.length !== 2) return;
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      const rawScale = pinch.startScale * (dist / pinch.startDist);
      const nextScale = rawScale < 1.04 ? 1 : Math.min(1.75, Math.round(rawScale * 100) / 100);
      setZoomScale(nextScale);
    },
    []
  );

  const handleStageTouchEnd = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (pinchRef.current?.active && e.touches.length < 2) {
      pinchRef.current = null;
      window.setTimeout(() => {
        suppressGestureClickRef.current = false;
      }, 220);
    }
  }, []);

  const handleStageGestureClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      e.stopPropagation();
      if (touchLocked) {
        showLockedHintBriefly();
        return;
      }
      if (suppressGestureClickRef.current) {
        suppressGestureClickRef.current = false;
        return;
      }

      const rect = e.currentTarget.getBoundingClientRect();
      const ratio = isCssLandscapeFallback
        ? rect.height > 0
          ? (e.clientY - rect.top) / rect.height
          : 0.5
        : rect.width > 0
          ? (e.clientX - rect.left) / rect.width
          : 0.5;
      const side: 'left' | 'center' | 'right' =
        ratio < 0.35 ? 'left' : ratio > 0.65 ? 'right' : 'center';
      const now = Date.now();
      const prev = lastStageTapRef.current;

      // Double-tap center toggles Play/Pause (JioHotstar style)
      if (side === 'center' && prev && prev.side === 'center' && now - prev.time < 300) {
        if (singleTapTimerRef.current) {
          window.clearTimeout(singleTapTimerRef.current);
          singleTapTimerRef.current = null;
        }
        lastStageTapRef.current = null;
        triggerCenterPlayPause();
        return;
      }

      // Double-tap left/right seeks ±10s on VOD & DVR-enabled Live streams
      if (
        canSeekStage &&
        (side === 'left' || side === 'right') &&
        prev &&
        prev.side === side &&
        now - prev.time < 320
      ) {
        if (singleTapTimerRef.current) {
          window.clearTimeout(singleTapTimerRef.current);
          singleTapTimerRef.current = null;
        }
        lastStageTapRef.current = { time: now, side };
        const delta = side === 'left' ? -10 : 10;
        playerControllerRef.current?.seekBy(delta);
        setSeekPulseAccumSeconds((prevAmt) => (seekPulseSide === side ? prevAmt + 10 : 10));
        setSeekPulseSide(side);
        notifyUserInteraction();
        if (seekBurstTimerRef.current) {
          window.clearTimeout(seekBurstTimerRef.current);
        }
        seekBurstTimerRef.current = window.setTimeout(() => {
          setSeekPulseSide(null);
          setSeekPulseAccumSeconds(10);
          lastStageTapRef.current = null;
        }, 700);
        return;
      }

      lastStageTapRef.current = { time: now, side };
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
      }
      singleTapTimerRef.current = window.setTimeout(() => {
        toggleControls();
        singleTapTimerRef.current = null;
      }, 200);
    },
    [
      touchLocked,
      showLockedHintBriefly,
      isCssLandscapeFallback,
      canSeekStage,
      notifyUserInteraction,
      seekPulseSide,
      toggleControls,
      triggerCenterPlayPause,
    ]
  );

  return (
    <div className="space-y-4">
      {/* 1. PERSISTENT VIDEO STAGE (Desktop side-by-side with Live Chat & Polls like JioHotstar / YouTube Live) */}
      <div
        className={
          isFullscreenActive
            ? ''
            : broadcast.chatEnabled && desktopChatOpen
              ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-4 lg:items-start'
              : ''
        }
      >
      <div
        className={
          isFullscreenActive
            ? 'relative z-[70] bg-black'
            : 'relative isolate z-10 bg-slate-950 lg:rounded-xl overflow-hidden border-y lg:border border-slate-800 shadow-lg'
        }
      >
        <div
          ref={stageSentinelRef}
          className={`relative w-full bg-slate-950 transition-all ${
            videoDisabled ? 'min-h-[176px] sm:min-h-[205px]' : 'aspect-video'
          }`}
        >
          {showDockedMiniPlayer && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-300 text-xs px-4 text-center bg-slate-950">
              <Radio className="w-5 h-5 text-[#EA580C]" />
              <span className="font-semibold">Playing in corner mini-player</span>
              <button
                type="button"
                onClick={() => stageSentinelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
              >
                Dock Video Back Here
              </button>
            </div>
          )}
          <div
            ref={stageRef}
            onPointerDownCapture={(e) => {
              if (e.pointerType !== 'mouse') {
                lastTouchInteractionRef.current = Date.now();
              }
            }}
            onPointerMove={(e) => {
              if (
                e.pointerType === 'mouse' &&
                Date.now() - lastTouchInteractionRef.current > 900 &&
                !touchLocked
              ) {
                showControlsTemporarily();
              }
            }}
            onClick={(e) => {
              const targetEl = e.target as HTMLElement | null;
              if (
                targetEl?.closest(
                  '[data-player-gesture-layer], [data-player-hud-root], [data-player-bottom-bar], button, a, input, [role="slider"]'
                )
              ) {
                return;
              }
              if (touchLocked) {
                showLockedHintBriefly();
                return;
              }
              if (activePlayerProvider === 'mediamtx' || videoDisabled || broadcast.status === 'UPCOMING') {
                toggleControls();
              }
            }}
            className={
              isExpandedFallback
                ? 'fixed inset-0 z-[70] bg-black flex items-center justify-center overflow-hidden'
                : isNativeFullscreen
                  ? 'relative w-full h-full bg-black flex items-center justify-center overflow-hidden'
                  : showDockedMiniPlayer
                    ? 'fixed bottom-[4.75rem] lg:bottom-5 right-3 sm:right-5 z-40 w-[236px] sm:w-[288px] lg:w-[340px] aspect-video bg-black rounded-xl overflow-hidden shadow-2xl ring-2 ring-[#EA580C]/85 border border-slate-700'
                    : 'relative isolate z-10 w-full h-full bg-black'
            }
          >
            {showDockedMiniPlayer && (
              <>
                <div className="absolute top-1.5 right-1.5 z-45 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      stageSentinelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    aria-label="Return to full video player"
                    title="Return to player"
                    className="h-7 w-7 rounded-md bg-slate-950/85 hover:bg-slate-900 text-white border border-white/20 inline-flex items-center justify-center cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMiniDismissed(true);
                    }}
                    aria-label="Minimize video dock"
                    title="Hide mini-player"
                    className="h-7 w-7 rounded-md bg-slate-950/85 hover:bg-slate-900 text-white border border-white/20 inline-flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div
                  onClick={(e) => {
                    e.stopPropagation();
                    stageSentinelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="absolute inset-x-0 bottom-0 z-40 bg-gradient-to-t from-black/95 via-black/75 to-transparent px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-white cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1 truncate">
                    <span className="h-1.5 w-1.5 rounded-full bg-red-500 shrink-0" />
                    <span className="truncate font-sans font-bold">
                      {broadcast.teamA.shortName || broadcast.teamA.name} {broadcast.teamA.primaryText}
                    </span>
                  </span>
                  <span className="text-slate-400">vs</span>
                  <span className="truncate font-sans font-bold text-right">
                    {broadcast.teamB.shortName || broadcast.teamB.name} {broadcast.teamB.primaryText}
                  </span>
                </div>
              </>
            )}
            <div
              style={
                isCssLandscapeFallback
                  ? {
                      width: viewportHeight > 0 ? `${viewportHeight}px` : '100dvh',
                      height: viewportWidth > 0 ? `${viewportWidth}px` : '100dvw',
                    }
                  : undefined
              }
              className={
                isCssLandscapeFallback
                  ? 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-90 bg-black overflow-hidden'
                  : 'relative w-full h-full'
              }
            >
            {canPlayVideo ? (
              <div
                style={
                  zoomScale > 1.01
                    ? { transform: `scale(${zoomScale})`, transformOrigin: 'center center' }
                    : undefined
                }
                className="relative w-full h-full transition-transform duration-75"
              >
                <LiveStreamPlayer
                  provider={activePlayerProvider}
                  youtubeVideoId={activeVideoId}
                  mediamtxPlaybackUrl={broadcast.mediamtxPlaybackUrl}
                  mediamtxWebrtcUrl={broadcast.mediamtxWebrtcUrl}
                  title={broadcast.title}
                  isLiveStream={isLiveStream}
                  startSeconds={startSeconds}
                  jumpKey={jumpKey}
                  lowDataMode={lowDataMode}
                  videoDisabled={videoDisabled}
                  controlsVisible={showHud}
                  useNativeYtControls={false}
                  onEnableVideo={handleEnableVideo}
                  switchingBanner={switchingBanner}
                  onPlaybackHealthChange={setPlayerSignal}
                  onPlaybackStateChange={setPlaybackState}
                  onControllerReady={handleControllerReady}
                />

                {broadcast.status === 'UPCOMING' && !showUpcomingPreview && !videoDisabled && (
                  <StartingSoonGraphic
                    stream={stream}
                    onShowPreview={handleShowUpcomingPreview}
                  />
                )}
              </div>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white z-10">
                {authLoading ? (
                  <div className="flex flex-col items-center gap-2 text-slate-300">
                    <Loader2 className="w-7 h-7 animate-spin text-[#EA580C]" />
                    <span className="text-xs font-medium">Checking session...</span>
                  </div>
                ) : (
                  <div className="max-w-md space-y-3">
                    <div className="mx-auto h-12 w-12 rounded-full bg-[#EA580C]/15 border border-[#EA580C]/40 flex items-center justify-center">
                      <Lock className="w-5 h-5 text-[#EA580C]" />
                    </div>
                    <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                      {wantsReplay && broadcast.replayPublished
                        ? 'Sign In Required to Watch Replay'
                        : 'Sign In Required for Live Stream'}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      Sign in with your MaidanLive account to watch live video streams, match highlights, and full-match replays.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                      <Link
                        to={`/login?next=${encodeURIComponent(returnPath)}`}
                        className="min-h-[40px] inline-flex items-center px-4 py-2 rounded-lg bg-[#EA580C] text-white text-xs sm:text-sm font-semibold hover:bg-orange-600 transition-colors"
                      >
                        Sign In to Watch
                      </Link>
                      <Link
                        to={`/register?next=${encodeURIComponent(returnPath)}`}
                        className="min-h-[40px] inline-flex items-center px-4 py-2 rounded-lg bg-white/10 border border-white/20 text-white text-xs sm:text-sm font-semibold hover:bg-white/20 transition-colors"
                      >
                        Create Account
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Web Software Brightness Dim Layer (Native Android uses WindowManager screenBrightness) */}
            {canPlayVideo && !videoDisabled && !isNativeBrightness && stageBrightnessPct < 100 && (
              <div
                aria-hidden="true"
                style={{ opacity: (100 - stageBrightnessPct) / 100 }}
                className="pointer-events-none absolute inset-0 z-14 bg-black"
              />
            )}

            {/* Vertical Swipe Brightness & Volume HUD Pill */}
            {gestureHud && canPlayVideo && !videoDisabled && (
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute top-1/2 -translate-y-1/2 z-35 ${
                  gestureHud.kind === 'brightness' ? 'left-4 sm:left-6' : 'right-4 sm:right-6'
                }`}
              >
                <div className="px-2.5 py-3 rounded-2xl bg-slate-950/90 border border-white/20 backdrop-blur-md text-white shadow-2xl flex flex-col items-center gap-1.5">
                  {gestureHud.kind === 'brightness' ? (
                    <Sun className="w-4 h-4 text-amber-400" />
                  ) : gestureHud.value === 0 ? (
                    <VolumeX className="w-4 h-4 text-red-400" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-[#EA580C]" />
                  )}
                  <div className="w-1.5 h-20 rounded-full bg-white/20 overflow-hidden flex flex-col justify-end">
                    <div
                      style={{ height: `${gestureHud.value}%` }}
                      className={`w-full rounded-full ${
                        gestureHud.kind === 'brightness' ? 'bg-amber-400' : 'bg-[#EA580C]'
                      }`}
                    />
                  </div>
                  <span className="font-mono text-[10px] font-bold tabular-nums">
                    {gestureHud.value}%
                  </span>
                  <span className="text-[9px] font-semibold uppercase tracking-wider text-white/70">
                    {gestureHud.kind === 'brightness'
                      ? isNativeBrightness
                        ? 'Screen'
                        : 'Video'
                      : 'Volume'}
                  </span>
                </div>
              </div>
            )}

            {/* Horizontal Scrub Preview HUD */}
            {seekPreviewHud && canPlayVideo && !videoDisabled && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-35 flex items-center justify-center"
              >
                <div className="px-4 py-2 rounded-2xl bg-slate-950/90 border border-white/20 backdrop-blur-md text-white shadow-2xl flex flex-col items-center gap-0.5">
                  <span className="font-mono text-sm font-extrabold tabular-nums">
                    {isLiveStream
                      ? seekPreviewHud.liveBehindSec > 3
                        ? `-${seekPreviewHud.liveBehindSec}s behind live`
                        : 'LIVE EDGE'
                      : formatClockTime(seekPreviewHud.targetSec)}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-orange-300">
                    {seekPreviewHud.deltaSec >= 0 ? `+${seekPreviewHud.deltaSec}s` : `${seekPreviewHud.deltaSec}s`}
                  </span>
                </div>
              </div>
            )}

            {/* Interactive Tap, Double-Tap ±10s Seek, Horizontal Seek, Edge Swipe & Pinch Gesture Layer */}
            {canPlayVideo &&
              !videoDisabled &&
              !showDockedMiniPlayer &&
              !(broadcast.status === 'UPCOMING' && !showUpcomingPreview) && (
                <div
                  data-player-gesture-layer="true"
                  aria-hidden="true"
                  onPointerDown={handleStagePointerDown}
                  onPointerMove={handleStagePointerMove}
                  onPointerUp={(e) => handleStagePointerEnd(e, false)}
                  onPointerCancel={(e) => handleStagePointerEnd(e, true)}
                  onTouchStart={handleStageTouchStart}
                  onTouchMove={handleStageTouchMove}
                  onTouchEnd={handleStageTouchEnd}
                  onClick={handleStageGestureClick}
                  className={`absolute inset-0 z-15 cursor-pointer select-none ${
                    isFullscreenActive || touchLocked ? 'touch-none' : ''
                  }`}
                >
                  {canSeekStage && seekPulseSide === 'left' && (
                    <div className="pointer-events-none absolute inset-y-0 left-0 w-1/3 flex items-center justify-center bg-white/10 animate-pulse">
                      <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-black/75 text-white font-mono text-xs font-bold backdrop-blur-sm">
                        <Rewind className="w-4 h-4" />
                        <span>-{seekPulseAccumSeconds}s</span>
                      </div>
                    </div>
                  )}
                  {canSeekStage && seekPulseSide === 'right' && (
                    <div className="pointer-events-none absolute inset-y-0 right-0 w-1/3 flex items-center justify-center bg-white/10 animate-pulse">
                      <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-black/75 text-white font-mono text-xs font-bold backdrop-blur-sm">
                        <span>+{seekPulseAccumSeconds}s</span>
                        <FastForward className="w-4 h-4" />
                      </div>
                    </div>
                  )}
                  {centerPulseKind && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <div className="h-14 w-14 rounded-full bg-black/65 border border-white/20 backdrop-blur-md text-white flex items-center justify-center shadow-2xl">
                        {centerPulseKind === 'pause' ? (
                          <Pause className="w-6 h-6 fill-current" />
                        ) : (
                          <Play className="w-6 h-6 fill-current ml-0.5" />
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

            {/* Real-Time Socket.IO Floating Match Cheers Overlay */}
            {canPlayVideo &&
              !videoDisabled &&
              !showDockedMiniPlayer &&
              stageCheerParticles.length > 0 && (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute right-4 sm:right-6 z-29 h-32 w-24 overflow-visible ${
                    hasBottomScoreboardOverlay ? 'bottom-16' : 'bottom-12'
                  }`}
                >
                  {stageCheerParticles.map((p) => (
                    <span
                      key={p.id}
                      style={{ left: `calc(50% + ${p.offsetX}px)` }}
                      className="absolute bottom-0 text-xl sm:text-2xl ml-cheer-float select-none drop-shadow-md"
                    >
                      {p.emoji}
                    </span>
                  ))}
                </div>
              )}

            {/* Subtle Reconnecting Indicator ONLY when telemetry/video is degraded */}
            {canPlayVideo && !videoDisabled && !showHud && hasReconnectingAlert && (
              <div className="pointer-events-none absolute top-3 left-3 z-30 inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-300 drop-shadow safe-pt safe-px">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                <span>{!connected ? 'Reconnecting...' : 'Syncing...'}</span>
              </div>
            )}

            {/* Subtle Real-Time Match Highlight Toast (from genuine score history) */}
            {canPlayVideo &&
              !activeEventItem &&
              recentImportantEvent &&
              visibleRecentEventKey === recentImportantEvent.key && (
                <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-30 max-w-[85vw]">
                  <div
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border backdrop-blur-md shadow-xl text-xs font-semibold ${
                      recentImportantEvent.accent === 'red'
                        ? 'bg-red-950/90 border-red-400/50 text-red-100'
                        : recentImportantEvent.accent === 'emerald'
                          ? 'bg-emerald-950/90 border-emerald-400/50 text-emerald-100'
                          : recentImportantEvent.accent === 'amber'
                            ? 'bg-amber-950/90 border-amber-400/50 text-amber-100'
                            : recentImportantEvent.accent === 'sky'
                              ? 'bg-sky-950/90 border-sky-400/50 text-sky-100'
                              : 'bg-slate-950/90 border-orange-400/50 text-orange-100'
                    }`}
                  >
                    <span className="font-display font-extrabold uppercase tracking-wider">
                      {recentImportantEvent.label}
                    </span>
                    <span className="text-white/90 truncate max-w-[180px] sm:max-w-[260px]">
                      {recentImportantEvent.detail}
                    </span>
                  </div>
                </div>
              )}

            {/* Top HUD title, viewers & controls are rendered cleanly inside BroadcastPlayerControlsBar */}

            {/* Single Fullscreen Button when in Score-Only Mode (cleanly clear of center banner) */}
            {canPlayVideo && videoDisabled && !showDockedMiniPlayer && (
              <button
                type="button"
                data-player-fullscreen-button="true"
                onClick={(e) => {
                  e.stopPropagation();
                  void toggleFullscreen();
                }}
                aria-label={isFullscreenActive ? 'Exit fullscreen' : 'Enter fullscreen'}
                title={isFullscreenActive ? 'Exit fullscreen' : 'Fullscreen'}
                className="absolute bottom-2.5 right-2.5 z-30 h-9 w-9 inline-flex items-center justify-center rounded-full bg-black/60 hover:bg-black/85 text-white border border-white/20 backdrop-blur-md transition cursor-pointer"
              >
                {isFullscreenActive ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>
            )}

            {/* Unified Real-Time Scoreboard Overlay — Admin Preview is Single Source of Truth (with strict OBS duplicate prevention) */}
            {playerVisibilityDecision.viewerVisible &&
              !timeoutDecision.isAnyTakeoverActive &&
              canPlayVideo &&
              !(broadcast.status === 'UPCOMING' && !showUpcomingPreview) && (
                <div className="pointer-events-none absolute inset-0 z-25 overflow-hidden flex items-center justify-center">
                  <div
                    style={{
                      width: stageCanvasGeometry.canvasW,
                      height: stageCanvasGeometry.canvasH,
                      transform: `scale(${stageCanvasGeometry.scale})`,
                      transformOrigin: 'center center',
                    }}
                    className="shrink-0 relative bg-transparent overflow-hidden pointer-events-none"
                  >
                    <HotstarBroadcastOverlay
                      stream={stream}
                      score={score}
                      config={resolvedPlayerOverlayConfig}
                      isPortrait={playerOrientation === 'portrait'}
                      activeEventItem={activeEventItem}
                      isEventExiting={isEventExiting}
                      eventPhase={eventPhase}
                      destination="viewer"
                    />
                  </div>
                </div>
              )}

            {/* Brand Logo Bug inside Viewer Video Stage */}
            <BroadcastBrandLogoBug
              config={normalizedOverlayConfig}
              variant="responsive"
              zIndex={22}
            />

            {/* 1-Button Live Sponsor Advertisement inside Viewer Video Stage */}
            <BroadcastSponsorAdBanner
              config={normalizedOverlayConfig}
              variant="responsive"
              zIndex={23}
              suppress={timeoutDecision.isAnyTakeoverActive}
            />

            {/* Featured Live MVP Broadcast Overlay */}
            <LiveMvpBroadcastOverlay
              stream={stream}
              score={score}
              config={normalizedOverlayConfig}
              variant="responsive"
              zIndex={24}
              suppress={timeoutDecision.isAnyTakeoverActive}
            />

            {/* Sponsor Overlay Strip */}
            {sponsorOverlays.length > 0 && (
              <div
                className={`pointer-events-none absolute z-20 ${
                  !stream.scoreboardPosition || stream.scoreboardPosition === 'BOTTOM'
                    ? 'top-2 left-2.5 max-w-[65%]'
                    : 'bottom-2 right-2.5 max-w-[75%] flex justify-end'
                }`}
              >
                <SponsorOverlayBanner
                  overlays={sponsorOverlays}
                  suppress={timeoutDecision.isAnyTakeoverActive}
                />
              </div>
            )}

            {/* JioHotstar Full Scoreboard & Fullscreen Timeout Sponsor Ad inside Video Stage */}
            {canPlayVideo && !videoDisabled && (
              <>
                <JioHotstarFullScoreboard
                  stream={stream}
                  score={score}
                  config={normalizedOverlayConfig}
                  timeoutInfo={timeoutInfo}
                  variant="responsive"
                  zIndex={27}
                  visible={timeoutDecision.showFullScoreboard}
                />
                <TimeoutFullscreenSponsorAd
                  stream={stream}
                  score={score}
                  config={normalizedOverlayConfig}
                  timeoutInfo={timeoutInfo}
                  fallbackSponsorOverlays={sponsorOverlays}
                  variant="responsive"
                  zIndex={28}
                  visible={timeoutDecision.showFullscreenSponsorAd}
                />
                <BroadcastEventAnimationLayer
                  activeItem={activeEventItem}
                  isExiting={isEventExiting}
                  overlayConfig={normalizedOverlayConfig}
                  variant="responsive"
                  zIndex={34}
                />
              </>
            )}

            {/* Hotstar-Style Full Interactive Overlay HUD (Top bar, Brightness/Volume bars, Center controls, Timeline, Go Live) */}
            {canPlayVideo && !videoDisabled && !showDockedMiniPlayer && (
              <BroadcastPlayerControlsBar
                visible={showHud}
                touchLocked={touchLocked}
                lockedHintVisible={lockedHintVisible}
                isLiveStream={isLiveStream}
                isFullscreenActive={isFullscreenActive}
                isCompactStage={layout.isCompactStage}
                useNativeControls={false}
                title={broadcast.title}
                subtitle={`${broadcast.sport} · ${broadcast.teamA.shortName || broadcast.teamA.name} ${broadcast.teamA.primaryText} vs ${broadcast.teamB.primaryText} ${broadcast.teamB.shortName || broadcast.teamB.name}`}
                activeViewers={broadcast.activeViewers}
                canSeeViewers={canSeeViewers}
                playbackState={playbackState}
                controller={playerControllerRef.current}
                highlights={highlights}
                hasScoreboardBottomOverlay={hasBottomScoreboardOverlay}
                scoreboardVisible={scoreboardVisible}
                canToggleScoreboard={
                  canPlayVideo &&
                  !videoDisabled &&
                  playerAdminVisibilityDecision.viewerVisible
                }
                brightnessPct={stageBrightnessPct}
                isNativeBrightness={isNativeBrightness}
                zoomScale={zoomScale}
                canOpenMiniPlayer={Boolean(floatingPayload)}
                onBrightnessChange={applyBrightness}
                onResetZoom={() => setZoomScale(1)}
                onBack={() => {
                  if (isFullscreenActive) {
                    void exitFullscreen();
                  } else {
                    navigate(-1);
                  }
                }}
                onToggleFullscreen={toggleFullscreen}
                onToggleTouchLock={toggleTouchLock}
                onToggleScoreboard={toggleScoreboard}
                onOpenMatchCenter={() => setFullscreenDrawerOpen(true)}
                onOpenMiniPlayer={() => {
                  if (floatingPayload) {
                    openFloatingPlayer(floatingPayload);
                    navigate('/');
                  }
                }}
                onUserInteraction={notifyUserInteraction}
                onPauseAutoHide={pauseAutoHide}
                onResumeAutoHide={resumeAutoHide}
              />
            )}

            {/* Fullscreen Quick-Stats & Live Chat Slide-Out Drawer */}
            {isFullscreenActive && (
              <FullscreenStatsDrawer
                open={fullscreenDrawerOpen}
                onClose={handleCloseFullscreenDrawer}
                stream={stream}
                score={score}
                history={history}
                chatEnabled={broadcast.chatEnabled}
              />
            )}
            </div>
          </div>
        </div>

        {/* Footer Strip below stage */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-slate-900 text-[11px] text-slate-300 border-t border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <span className="truncate">
              {fullscreenNotice ||
                (broadcast.activeProvider === 'mediamtx'
                  ? isLiveStream
                    ? 'Streaming via MaidanLive Direct Feed (Low-Latency HLS / WebRTC).'
                    : 'MaidanLive Replay playback · Double-tap sides for ±10s or drag timeline.'
                  : isLiveStream
                    ? !broadcast.showScoreboardOnYoutube
                      ? 'Adaptive YouTube Live playback · Tap video for HUD controls · Live scoreboard active.'
                      : 'Adaptive YouTube Live playback · Tap video for HUD controls or open fullscreen.'
                    : 'Replay playback · Double-tap sides for ±10s or drag timeline.')}
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {canQuickScore && (
              <Link
                to={`/admin/scoreboard/${broadcast.id}`}
                className="text-orange-400 hover:text-orange-300 font-semibold whitespace-nowrap"
              >
                Open Scorer Console
              </Link>
            )}
            {broadcast.chatEnabled && !isFullscreenActive && (
              <button
                type="button"
                onClick={() => setDesktopChatOpen((v) => !v)}
                className="hidden lg:inline-flex items-center gap-1 text-slate-300 hover:text-white font-semibold whitespace-nowrap cursor-pointer"
              >
                <span>
                  {desktopChatOpen
                    ? isHi
                      ? 'बड़ा वीडियो'
                      : 'Theater Mode'
                    : isHi
                      ? 'चैट दिखाएं'
                      : 'Show Chat'}
                </span>
              </button>
            )}
            {canPlayVideo && activeVideoId && (
              <a
                href={`https://www.youtube.com/watch?v=${activeVideoId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-white hover:text-orange-400 font-semibold whitespace-nowrap"
              >
                <span>Watch on YouTube</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>
      </div>
      {broadcast.chatEnabled && desktopChatOpen && !isFullscreenActive && (
        <aside className="hidden lg:flex lg:flex-col h-[460px] xl:h-[520px] rounded-xl overflow-hidden border border-slate-200 bg-white shadow-sm">
          <LiveChatAndPollsPanel
            streamId={broadcast.id}
            chatEnabled={broadcast.chatEnabled}
            sport={broadcast.sport}
          />
        </aside>
      )}
      </div>

      {/* Sticky Top Score Strip when scrolled far down past video player */}
      {isScrolledPastStage && !isFullscreenActive && !isReplaySpoilerHidden && (
        <div className="sticky top-14 md:top-16 z-25 mx-0 rounded-none lg:rounded-xl bg-slate-950/95 backdrop-blur-md border-y lg:border border-slate-800 px-3.5 py-2 text-white shadow-lg flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 text-xs">
            <MatchStatusBadge stream={stream} score={score} dark compact />
            <span className="font-display font-bold truncate">
              {broadcast.teamA.shortName || broadcast.teamA.name}{' '}
              <span className="font-mono text-orange-300">{broadcast.teamA.primaryText}</span>
            </span>
            <span className="text-slate-500">vs</span>
            <span className="font-display font-bold truncate">
              {broadcast.teamB.shortName || broadcast.teamB.name}{' '}
              <span className="font-mono text-orange-300">{broadcast.teamB.primaryText}</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {miniDismissed && canPlayVideo && !videoDisabled && (
              <button
                type="button"
                onClick={() => setMiniDismissed(false)}
                className="min-h-[30px] px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white cursor-pointer"
              >
                Mini Player
              </button>
            )}
            <button
              type="button"
              onClick={() => stageSentinelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="min-h-[30px] inline-flex items-center gap-1 px-2.5 rounded-lg bg-[#EA580C] hover:bg-orange-600 text-[11px] font-bold text-white cursor-pointer"
            >
              <ArrowUp className="w-3 h-3" />
              <span>Video</span>
            </button>
          </div>
        </div>
      )}

      {/* 2. CONTAINER/ORIENTATION-AWARE SCOREBOARD -> SPORT STRIP -> RECENT -> FAN CHEERS -> SUMMARY */}
      <div className="px-3 lg:px-0 space-y-3">
        {(!connected || resyncing) && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between gap-2 rounded-lg border border-amber-300/70 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900"
          >
            <span className="inline-flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600 shrink-0" />
              <span>
                {!connected
                  ? isHi
                    ? 'लाइव स्कोर फ़ीड से पुनः कनेक्ट हो रहा है...'
                    : 'Reconnecting to live score feed...'
                  : isHi
                    ? 'नवीनतम स्कोर सिंक हो रहा है...'
                    : 'Syncing latest score...'}
              </span>
            </span>
          </div>
        )}
        {isReplaySpoilerHidden ? (
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <EyeOff className="w-4 h-4 text-[#EA580C] shrink-0" />
              <div>
                <p className="text-xs sm:text-sm font-bold text-slate-900">
                  {isHi ? 'स्पॉइलर-फ्री मोड चालू है' : 'Spoiler-Free Mode Active'}
                </p>
                <p className="text-[11px] text-slate-500">
                  {isHi
                    ? 'रीप्ले देखते समय अंतिम स्कोर और परिणाम छुपाए गए हैं।'
                    : 'Final score and match result are hidden while you watch the replay.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setRevealedSpoiler(true)}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{isHi ? 'स्कोर दिखाएं' : 'Reveal Score'}</span>
            </button>
          </div>
        ) : (
          <>
            {(wantsReplay || broadcast.status === 'ENDED') && spoilerFree && revealedSpoiler && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-600 inline-flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-[#EA580C]" />
                  {isHi ? 'स्पॉइलर-फ्री स्कोर अभी दिख रहा है' : 'Spoiler-free score revealed'}
                </span>
                <button
                  type="button"
                  onClick={() => setRevealedSpoiler(false)}
                  className="text-xs font-semibold text-slate-900 hover:text-[#EA580C] cursor-pointer whitespace-nowrap"
                >
                  {isHi ? 'फिर छुपाएं' : 'Hide Score'}
                </button>
              </div>
            )}
            <div className="-mx-3 lg:mx-0 space-y-2.5 lg:space-y-3">
              {scoreboardVisible &&
                normalizedOverlayConfig.viewerVisible !== false &&
                !(normalizedOverlayConfig.mode === 'hidden' && !normalizedOverlayConfig.visible) &&
                !playerVisibilityDecision.viewerVisible && (
                <BroadcastScoreboard
                  broadcast={broadcast}
                  layoutMode={layout.scoreboardMode}
                  hideSubStrip
                  activeEventItem={activeEventItem}
                  isEventExiting={isEventExiting}
                  eventPhase={eventPhase}
                  overlayConfig={resolvedPlayerOverlayConfig}
                />
              )}
              <BroadcastSportStrip broadcast={broadcast} />
              <RecentEventsStrip stream={stream} score={score} history={history} />
              {(score?.tossWinner || broadcast.status === 'ENDED' || broadcast.status === 'LIVE') && (
                <div className="mx-3 lg:mx-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <p className="text-xs font-medium text-slate-700 truncate">
                    {score?.tossWinner
                      ? `Toss: ${score.tossWinner === 'A' ? broadcast.teamA.name : broadcast.teamB.name}${score.tossDecision ? ` elected to ${score.tossDecision}` : ' won toss'}`
                      : `${broadcast.teamA.name} vs ${broadcast.teamB.name} · ${broadcast.sport}`}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const tossLine = score?.tossWinner
                        ? `Toss: ${score.tossWinner === 'A' ? broadcast.teamA.name : broadcast.teamB.name}${score.tossDecision ? ` (${score.tossDecision})` : ''}`
                        : '';
                      const summary = [
                        broadcast.tournamentName || 'MaidanLive Match Recap',
                        `${broadcast.teamA.name} ${broadcast.teamA.primaryText || ''}`.trim() +
                          ' vs ' +
                          `${broadcast.teamB.primaryText || ''} ${broadcast.teamB.name}`.trim(),
                        tossLine,
                        score?.finalSummary || score?.resultDescription || '',
                      ]
                        .filter(Boolean)
                        .join('\n');
                      void navigator.clipboard?.writeText(summary).catch(() => {});
                      setRecapCopied(true);
                      window.setTimeout(() => setRecapCopied(false), 2000);
                    }}
                    className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-800 cursor-pointer transition"
                  >
                    {recapCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
                    <span>{recapCopied ? (isHi ? 'कॉपी हुआ' : 'Copied Recap') : (isHi ? 'सारांश कॉपी' : 'Copy Recap')}</span>
                  </button>
                </div>
              )}
            </div>
            <LiveFanCheerBar streamId={broadcast.id} sport={broadcast.sport} />
            <LiveMatchesQuickStrip
              currentMatchId={broadcast.id}
              onOpenModal={handleOpenSwitcher}
            />
            <PostMatchSummaryHero
              broadcast={broadcast}
              highlights={highlights}
              history={history}
              topScorerName={postMatchTopPerformer.name}
              topScorerSummary={postMatchTopPerformer.summary}
              onJumpHighlight={onJumpHighlight}
              onWatchReplay={
                broadcast.replayPublished && !wantsReplay
                  ? () => navigate(`/live/${broadcast.id}?replay=1`)
                  : undefined
              }
            />
            <div className="-mx-3 lg:mx-0 space-y-3">
              <ScoreboardSummary stream={stream} score={score} variant="detail" fullWidthMobile />
              <BroadcastResultBar broadcast={broadcast} />
            </div>
            {broadcast.sport === 'Kabaddi' && kabaddiDetails?.matchCompleted && (
              <div className="flex justify-center">
                <KabaddiWinnerScreen inline stream={stream} score={score} details={kabaddiDetails} />
              </div>
            )}
          </>
        )}

        {/* Match Header & One-Hand Quick Action Rail */}
        {(() => {
          const matchShareCard: ShareCardPayload =
            wantsReplay && broadcast.replayPublished
              ? {
                  type: 'REPLAY',
                  title: broadcast.title,
                  sport: broadcast.sport,
                  tournamentName: broadcast.tournamentName,
                  resultText: broadcast.resultDeclared
                    ? broadcast.resultBannerText || 'Match Completed'
                    : undefined,
                  winnerName: broadcast.winnerName,
                  teamAName: broadcast.teamA.name,
                  teamBName: broadcast.teamB.name,
                  teamAScore: broadcast.teamA.primaryText,
                  teamBScore: broadcast.teamB.primaryText,
                  teamASecondary: broadcast.teamA.secondaryText,
                  teamBSecondary: broadcast.teamB.secondaryText,
                  teamALogo: broadcast.teamA.logoUrl,
                  teamBLogo: broadcast.teamB.logoUrl,
                  shareUrl: buildMatchUrl(broadcast.id, true),
                }
              : broadcast.resultDeclared
                ? {
                    type: 'MATCH_RESULT',
                    title: broadcast.title,
                    sport: broadcast.sport,
                    tournamentName: broadcast.tournamentName,
                    resultText: broadcast.resultBannerText || 'Match Completed',
                    winnerName: broadcast.winnerName,
                    mvpName: broadcast.mvpName,
                    teamAName: broadcast.teamA.name,
                    teamBName: broadcast.teamB.name,
                    teamAScore: broadcast.teamA.primaryText,
                    teamBScore: broadcast.teamB.primaryText,
                    teamASecondary: broadcast.teamA.secondaryText,
                    teamBSecondary: broadcast.teamB.secondaryText,
                    teamALogo: broadcast.teamA.logoUrl,
                    teamBLogo: broadcast.teamB.logoUrl,
                    shareUrl: buildMatchUrl(broadcast.id),
                  }
                : broadcast.status === 'UPCOMING' &&
                    (!score || (score.teamAScore === 0 && score.teamBScore === 0))
                  ? {
                      type: 'UPCOMING_MATCH',
                      title: broadcast.title,
                      sport: broadcast.sport,
                      tournamentName: broadcast.tournamentName,
                      scheduledText: broadcast.matchDate
                        ? new Date(broadcast.matchDate).toLocaleString()
                        : isHi
                          ? 'आगामी मैच'
                          : 'Upcoming Match',
                      venueName: broadcast.venueName,
                      teamAName: broadcast.teamA.name,
                      teamBName: broadcast.teamB.name,
                      teamALogo: broadcast.teamA.logoUrl,
                      teamBLogo: broadcast.teamB.logoUrl,
                      shareUrl: buildMatchUrl(broadcast.id),
                    }
                  : {
                      type: 'LIVE_SCORE',
                      title: broadcast.title,
                      sport: broadcast.sport,
                      tournamentName: broadcast.tournamentName,
                      statusLabel: broadcast.centerMeta.statusLabel,
                      teamAName: broadcast.teamA.name,
                      teamBName: broadcast.teamB.name,
                      teamAScore: broadcast.teamA.primaryText,
                      teamBScore: broadcast.teamB.primaryText,
                      teamASecondary: broadcast.teamA.secondaryText,
                      teamBSecondary: broadcast.teamB.secondaryText,
                      teamALogo: broadcast.teamA.logoUrl,
                      teamBLogo: broadcast.teamB.logoUrl,
                      venueName: broadcast.venueName,
                      shareUrl: buildMatchUrl(broadcast.id),
                    };

          const railBtnBase =
            'min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer';
          const railBtnIdle = isDarkArena
            ? 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100';

          return (
            <div
              className={`border rounded-2xl p-3.5 sm:p-4 space-y-3 ${
                isDarkArena
                  ? 'bg-[#121927] border-white/10'
                  : 'bg-white border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
              }`}
            >
              <div className="min-w-0 space-y-1.5">
                <div
                  className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-xs ${
                    isDarkArena ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  <MatchStatusBadge stream={stream} score={score} />
                  <span className="font-bold text-[#FF6B00] uppercase tracking-wide">
                    {broadcast.sport}
                  </span>
                  {broadcast.tournamentName && (
                    <>
                      <span aria-hidden="true">·</span>
                      <Link
                        to={
                          broadcast.tournamentId
                            ? `/tournaments/${broadcast.tournamentId}`
                            : '/tournaments'
                        }
                        className={`inline-flex items-center gap-1 font-medium transition-colors hover:text-[#FF6B00] ${
                          isDarkArena ? 'text-slate-200' : 'text-slate-700'
                        }`}
                      >
                        <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span className="truncate max-w-[200px] sm:max-w-none">
                          {broadcast.tournamentName}
                        </span>
                      </Link>
                    </>
                  )}
                  {broadcast.roundName && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{broadcast.roundName}</span>
                    </>
                  )}
                </div>
                <h1
                  className={`font-display text-lg sm:text-2xl font-extrabold leading-snug tracking-tight ${
                    isDarkArena ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {broadcast.title}
                </h1>
              </div>

              {/* Single-line Swipeable Quick Action Rail (44px thumb targets) */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar touch-pan-x -mx-3.5 px-3.5 sm:mx-0 sm:px-0 pb-0.5">
                <button
                  type="button"
                  data-status-card-cta="true"
                  onClick={() => setStatusCardOpen(true)}
                  className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{isHi ? 'स्टेटस कार्ड' : 'Status Card'}</span>
                </button>

                {canPlayVideo &&
                  playerAdminVisibilityDecision.viewerVisible &&
                  !videoDisabled && (
                    <button
                      type="button"
                      onClick={() => toggleScoreboard()}
                      aria-pressed={scoreboardVisible}
                      className={`${railBtnBase} ${railBtnIdle}`}
                    >
                      {scoreboardVisible ? (
                        <EyeOff className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      ) : (
                        <Eye className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                      )}
                      <span>
                        {scoreboardVisible
                          ? t('broadcast.hideScore')
                          : t('broadcast.score')}
                      </span>
                    </button>
                  )}

                {canPlayVideo && (
                  <button
                    type="button"
                    data-low-data-toggle="true"
                    onClick={() => toggleScoreOnlyMode()}
                    aria-pressed={videoDisabled}
                    className={`${railBtnBase} ${
                      videoDisabled
                        ? isDarkArena
                          ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                          : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : railBtnIdle
                    }`}
                  >
                    {videoDisabled ? (
                      <Video className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    ) : (
                      <VideoOff className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                    )}
                    <span>
                      {videoDisabled
                        ? isHi
                          ? 'वीडियो चलाएं'
                          : 'Resume Video'
                        : isHi
                          ? 'डेटा सेवर'
                          : 'Low-Data'}
                    </span>
                  </button>
                )}

                {broadcast.status === 'UPCOMING' && (
                  <button
                    type="button"
                    onClick={() => void toggleReminder(stream)}
                    aria-pressed={matchReminded}
                    className={`${railBtnBase} ${
                      matchReminded
                        ? isDarkArena
                          ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                          : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : railBtnIdle
                    }`}
                  >
                    {matchReminded ? (
                      <BellRing className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    ) : (
                      <Bell className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                    )}
                    <span>
                      {matchReminded
                        ? isHi
                          ? 'अलर्ट चालू'
                          : 'Alert On'
                        : isHi
                          ? 'याद दिलाएं'
                          : 'Remind Me'}
                    </span>
                  </button>
                )}

                {canPlayVideo && !videoDisabled && floatingPayload && (
                  <button
                    type="button"
                    onClick={() => {
                      openFloatingPlayer(floatingPayload);
                      navigate('/');
                    }}
                    className={`${railBtnBase} ${railBtnIdle}`}
                  >
                    <PictureInPicture2 className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                    <span>{isHi ? 'मिनी-प्लेयर' : 'Mini-Player'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setSwitcherOpen(true)}
                  className={`${railBtnBase} ${railBtnIdle}`}
                >
                  <ArrowRightLeft className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                  <span>{isHi ? 'लाइव बदलें' : 'Switch Live'}</span>
                </button>

                <ShareButton
                  title={broadcast.title}
                  text={`Watch ${broadcast.sport} ${wantsReplay && broadcast.replayPublished ? 'replay' : 'live'} on MaidanLive`}
                  url={buildMatchUrl(
                    broadcast.id,
                    Boolean(wantsReplay && broadcast.replayPublished)
                  )}
                  compact
                  onSendInChat={() => setChatShareOpen(true)}
                  shareCard={matchShareCard}
                />

                <button
                  type="button"
                  onClick={onOpenReport}
                  className={`${railBtnBase} ${railBtnIdle}`}
                >
                  <Flag className="w-3.5 h-3.5 text-red-500 shrink-0" />
                  <span>{isHi ? 'रिपोर्ट' : 'Report'}</span>
                </button>
              </div>

              {(broadcast.venueName || broadcast.matchDate) && (
                <div
                  className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs pt-0.5 ${
                    isDarkArena ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {broadcast.venueName && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>{broadcast.venueName}</span>
                      {mapsUrl && (
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 text-[#FF6B00] font-semibold hover:underline ml-1"
                        >
                          {isHi ? 'मैप' : 'Map'} <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </span>
                  )}
                  {broadcast.matchDate && (
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="w-3.5 h-3.5 shrink-0" />
                      <span>{new Date(broadcast.matchDate).toLocaleString()}</span>
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })()}

        {/* Fan Prediction Poll Card */}
        {stream.status !== 'ENDED' && stream.teamAName && stream.teamBName && (
          <MatchPredictionCard stream={stream} />
        )}

        {/* Active Players Overview Card (Cricket) */}
        {broadcast.sport === 'Cricket' && (
          <div className="-mx-3 sm:mx-0">
            <ActivePlayersCard matchId={broadcast.id} stream={stream} score={score} fullWidthMobile />
          </div>
        )}

        {/* Match Statistics (Live Cumulative Data) */}
        <div className="-mx-3 sm:mx-0">
          <MatchStatisticsWidget
            matchId={broadcast.id}
            stream={stream}
            score={score}
            history={history}
            fullWidthMobile
          />
        </div>

        {/* Match Timeline (Last 5 Major Events) & Live Commentary Feed */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
          <MatchTimelineWidget
            matchId={broadcast.id}
            history={history}
            teamAName={broadcast.teamA.name}
            teamBName={broadcast.teamB.name}
          />
          <CommentaryFeedWidget
            matchId={broadcast.id}
            history={history}
            canBroadcast={Boolean(adminUser)}
          />
        </div>

        {/* 3. MATCH CENTER TABS (Auto-scrolling underline tab bar on mobile & desktop) */}
        <div
          className={`sticky top-14 lg:static z-20 -mx-3 px-3 backdrop-blur-sm lg:backdrop-blur-none sm:mx-0 sm:px-0 flex flex-nowrap items-center gap-1 overflow-x-auto no-scrollbar scroll-smooth touch-pan-x border-b ${
            isDarkArena
              ? 'bg-[#0B1220]/95 lg:bg-transparent border-white/10'
              : 'bg-white/95 lg:bg-transparent border-slate-200'
          }`}
        >
          {[
            ...(broadcast.sport === 'Cricket'
              ? [{ id: 'scorecard' as const, label: isHi ? 'स्कोरकार्ड' : 'Scorecard' }]
              : []),
            { id: 'commentary' as const, label: `${isHi ? 'कमेंट्री' : 'Commentary'} (${history.length})` },
            ...(broadcast.sport === 'Kabaddi' &&
            kabaddiDetails?.viewerDisplaySettings.showRaidHistory !== false
              ? [
                  {
                    id: 'raids' as const,
                    label: `${isHi ? 'रेड' : 'Raids'} (${kabaddiActiveRaids.length})`,
                  },
                ]
              : []),
            {
              id: 'stats' as const,
              label: `${isHi ? 'आँकड़े' : 'Stats'} (${
                broadcast.sport === 'Kabaddi'
                  ? kabaddiStatRows.length
                  : broadcast.sport === 'Cricket'
                    ? cricketPlayerStatRows.length
                    : generalSportStatRows.length
              })`,
            },
            {
              id: 'lineups' as const,
              label: `${isHi ? 'लाइनअप' : 'Lineups'} (${mergedRoster.teamA.length + mergedRoster.teamB.length})`,
            },
            { id: 'chat' as const, label: isHi ? 'लाइव चैट' : 'Live Chat' },
            ...(broadcast.highlightsEnabled && (!resolvedAuth || highlights.length > 0)
              ? [
                  {
                    id: 'highlights' as const,
                    label: resolvedAuth
                      ? `${isHi ? 'हाइलाइट्स' : 'Highlights'} (${highlights.length})`
                      : isHi
                        ? 'हाइलाइट्स'
                        : 'Highlights',
                  },
                ]
              : []),
            ...(upcomingFixtures.length > 0
              ? [{ id: 'fixtures' as const, label: `${isHi ? 'आगामी मैच' : 'Upcoming'} (${upcomingFixtures.length})` }]
              : []),
            { id: 'info' as const, label: isHi ? 'टीमें व पार्टनर' : 'Info' },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={(e) => {
                  userPickedTabRef.current = true;
                  setActiveTab(tab.id);
                  scrollTabIntoSmartView(e.currentTarget);
                }}
                aria-selected={isActive}
                className={`relative min-h-[44px] px-3.5 py-2 text-xs font-bold whitespace-nowrap tabular-nums transition-colors cursor-pointer shrink-0 ${
                  isActive
                    ? 'text-[#FF6B00]'
                    : isDarkArena
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{tab.label}</span>
                {isActive && (
                  <span className="ml-tab-underline absolute inset-x-2 bottom-0 h-[2.5px] rounded-full bg-[#FF6B00]" />
                )}
              </button>
            );
          })}
        </div>

        {activeTab === 'commentary' && (
          <LiveCommentaryFeed
            history={history}
            onOpenChat={() => {
              userPickedTabRef.current = true;
              setActiveTab('chat');
            }}
            onOpenStatusCard={() => setStatusCardOpen(true)}
          />
        )}

        {activeTab === 'scorecard' && broadcast.sport === 'Cricket' && (
          <div className="-mx-3 sm:mx-0">
            <CricketScorecardPanel
              stream={stream}
              score={score}
              lineupPlayers={mergedRoster}
              fullWidthMobile
            />
          </div>
        )}

        {activeTab === 'raids' && broadcast.sport === 'Kabaddi' && kabaddiDetails && (
          <div
            className={`-mx-3 sm:mx-0 border-y sm:border rounded-none sm:rounded-xl p-3.5 sm:p-4 space-y-3 ${
              isDarkArena
                ? 'bg-[#121927] border-white/10'
                : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                className={`font-display text-sm font-bold ${
                  isDarkArena ? 'text-white' : 'text-slate-900'
                }`}
              >
                {isHi ? 'कबड्डी रेड और एक्शन टाइमलाइन' : 'Kabaddi Raid & Action Timeline'}
              </h2>
              <span
                className={`font-mono tabular-nums text-xs ${
                  isDarkArena ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {kabaddiActiveRaids.length} {isHi ? 'इवेंट' : 'events'}
              </span>
            </div>
            {kabaddiActiveRaids.length === 0 ? (
              <div className="py-6 text-center space-y-3">
                <p
                  className={`text-sm font-medium ${
                    isDarkArena ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  {isHi
                    ? 'अभी तक कोई रेड या मैच इवेंट दर्ज नहीं हुआ है।'
                    : 'No raids or match events logged yet.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      userPickedTabRef.current = true;
                      setActiveTab('chat');
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold hover:bg-[#EA580C] cursor-pointer"
                  >
                    {isHi ? 'लाइव चैट खोलें' : 'Join Live Chat'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusCardOpen(true)}
                    className={`min-h-[40px] px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                      isDarkArena
                        ? 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {isHi ? 'स्टेटस कार्ड बनाएं' : 'Create Status Card'}
                  </button>
                </div>
              </div>
            ) : (
              <div
                className={`divide-y ${
                  isDarkArena ? 'divide-white/10' : 'divide-slate-100'
                }`}
              >
                {kabaddiActiveRaids.map((raid) => {
                  const sideName =
                    raid.team === 'A'
                      ? stream.teamAName || 'Team A'
                      : stream.teamBName || 'Team B';
                  return (
                    <div
                      key={raid.id}
                      className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`font-mono tabular-nums font-bold ${
                              isDarkArena ? 'text-slate-400' : 'text-slate-500'
                            }`}
                          >
                            {raid.half}
                            {raid.clockText ? ` · ${raid.clockText}` : ''}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded font-semibold ${
                              isDarkArena
                                ? 'bg-white/10 text-slate-100'
                                : 'bg-slate-100 text-slate-800'
                            }`}
                          >
                            {sideName}
                          </span>
                          <span
                            className={`font-bold ${
                              isDarkArena ? 'text-white' : 'text-slate-900'
                            }`}
                          >
                            {raid.eventType.replace(/_/g, ' ')}
                          </span>
                          {raid.isDoOrDie && (
                            <span className="px-1.5 py-0.5 rounded bg-red-500/20 text-red-500 font-bold text-[10px]">
                              DO OR DIE
                            </span>
                          )}
                          {raid.isSuperRaid && (
                            <span className="px-1.5 py-0.5 rounded bg-orange-500/20 text-[#FF6B00] font-bold text-[10px]">
                              SUPER RAID
                            </span>
                          )}
                          {raid.isSuperTackle && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-500 font-bold text-[10px]">
                              SUPER TACKLE
                            </span>
                          )}
                          {raid.isAllOut && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-500 font-bold text-[10px]">
                              ALL OUT
                            </span>
                          )}
                        </div>
                        {raid.description && (
                          <p className={isDarkArena ? 'text-slate-300' : 'text-slate-600'}>
                            {raid.description}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums">
                        {raid.points !== 0 && (
                          <span className="px-2 py-0.5 rounded bg-[#FF6B00]/15 text-[#FF6B00] font-bold">
                            +{raid.points}
                          </span>
                        )}
                        <span
                          className={`font-bold ${
                            isDarkArena ? 'text-slate-100' : 'text-slate-700'
                          }`}
                        >
                          {raid.scoreSnapshot}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'stats' && (
          <div
            className={`-mx-3 sm:mx-0 border-y sm:border rounded-none sm:rounded-xl p-3.5 sm:p-4 space-y-3 ${
              isDarkArena
                ? 'bg-[#121927] border-white/10'
                : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                className={`font-display text-sm font-bold ${
                  isDarkArena ? 'text-white' : 'text-slate-900'
                }`}
              >
                {isHi ? 'मैच खिलाड़ी आँकड़े' : 'Match Player Statistics'}
              </h2>
            </div>
            {postMatchTopPerformer.name && (
              <div
                className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border ${
                  isDarkArena
                    ? 'bg-amber-500/10 border-amber-400/30'
                    : 'bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-full bg-amber-500/20 border border-amber-400/50 flex items-center justify-center shrink-0">
                    <Trophy className="w-4 h-4 text-amber-500" />
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`text-[10px] font-extrabold uppercase tracking-wider ${
                        isDarkArena ? 'text-amber-300' : 'text-amber-700'
                      }`}
                    >
                      {isHi ? 'सर्वश्रेष्ठ खिलाड़ी' : 'Top Performer'}
                    </p>
                    <p
                      className={`text-sm font-bold truncate ${
                        isDarkArena ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      {postMatchTopPerformer.name}
                    </p>
                  </div>
                </div>
                <span className="font-mono tabular-nums text-xs font-extrabold text-[#EA580C] shrink-0">
                  {postMatchTopPerformer.summary}
                </span>
              </div>
            )}
            {broadcast.sport === 'Kabaddi' && kabaddiDetails ? (
              !kabaddiDetails.viewerDisplaySettings.showPlayerStats ? (
                <p
                  className={`text-sm py-4 text-center ${
                    isDarkArena ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {isHi
                    ? 'आयोजक द्वारा खिलाड़ी आँकड़े बंद किए गए हैं।'
                    : 'Player statistics are disabled by the match organizer.'}
                </p>
              ) : kabaddiStatRows.length === 0 ? (
                <p
                  className={`text-sm py-4 text-center ${
                    isDarkArena ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {isHi
                    ? 'इस कबड्डी मैच के लिए अभी कोई खिलाड़ी आँकड़े दर्ज नहीं हैं।'
                    : 'No player statistics recorded for this Kabaddi match yet.'}
                </p>
              ) : (
                <>
                  {/* Mobile scannable stat cards */}
                  <div className="md:hidden space-y-2">
                    {kabaddiStatRows.map((row) => (
                      <div
                        key={`mob-${row.id}`}
                        className={`rounded-xl border p-3 flex items-center justify-between gap-3 ${
                          isDarkArena
                            ? 'border-white/10 bg-white/5'
                            : 'border-slate-200 bg-slate-50/70'
                        }`}
                      >
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-bold truncate ${
                              isDarkArena ? 'text-white' : 'text-slate-900'
                            }`}
                          >
                            {row.jersey != null ? `#${row.jersey} ` : ''}
                            {row.name}
                            {row.isMvp && (
                              <span
                                className={`ml-1.5 text-[10px] font-extrabold ${
                                  isDarkArena ? 'text-amber-400' : 'text-amber-700'
                                }`}
                              >
                                POTM
                              </span>
                            )}
                          </p>
                          <p
                            className={`text-[11px] truncate ${
                              isDarkArena ? 'text-slate-400' : 'text-slate-500'
                            }`}
                          >
                            {row.teamName}
                          </p>
                        </div>
                        <div className="flex items-center gap-2.5 font-mono tabular-nums text-[11px] shrink-0">
                          <div className="text-center">
                            <span
                              className={`block font-extrabold ${
                                isDarkArena ? 'text-white' : 'text-slate-900'
                              }`}
                            >
                              {row.raidPoints}
                            </span>
                            <span
                              className={`text-[9px] ${
                                isDarkArena ? 'text-slate-400' : 'text-slate-500'
                              }`}
                            >
                              R
                            </span>
                          </div>
                          <div className="text-center">
                            <span
                              className={`block font-bold ${
                                isDarkArena ? 'text-slate-200' : 'text-slate-800'
                              }`}
                            >
                              {row.tacklePoints}
                            </span>
                            <span
                              className={`text-[9px] ${
                                isDarkArena ? 'text-slate-400' : 'text-slate-500'
                              }`}
                            >
                              T
                            </span>
                          </div>
                          <div className="text-center">
                            <span
                              className={`block font-bold ${
                                isDarkArena ? 'text-slate-300' : 'text-slate-700'
                              }`}
                            >
                              {row.bonusPoints}
                            </span>
                            <span
                              className={`text-[9px] ${
                                isDarkArena ? 'text-slate-400' : 'text-slate-500'
                              }`}
                            >
                              B
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr
                          className={`border-b ${
                            isDarkArena
                              ? 'border-white/10 bg-white/5 text-slate-300'
                              : 'border-slate-200 bg-slate-50 text-slate-600'
                          }`}
                        >
                          <th className="py-2.5 px-3">{isHi ? 'खिलाड़ी' : 'Player'}</th>
                          <th className="py-2.5 px-3">{isHi ? 'टीम' : 'Team'}</th>
                          <th className="py-2.5 px-3 font-mono">{isHi ? 'रेड' : 'Raid'}</th>
                          <th className="py-2.5 px-3 font-mono">{isHi ? 'टैकल' : 'Tackle'}</th>
                          <th className="py-2.5 px-3 font-mono">{isHi ? 'बोनस' : 'Bonus'}</th>
                          <th className="py-2.5 px-3 font-mono">SR/ST</th>
                          <th className="py-2.5 px-3 font-mono">Out/Rev</th>
                        </tr>
                      </thead>
                      <tbody
                        className={`divide-y ${
                          isDarkArena ? 'divide-white/10' : 'divide-slate-100'
                        }`}
                      >
                        {kabaddiStatRows.map((row) => (
                          <tr
                            key={row.id}
                            className={isDarkArena ? 'hover:bg-white/5' : 'hover:bg-slate-50'}
                          >
                            <td
                              className={`py-2.5 px-3 font-semibold ${
                                isDarkArena ? 'text-white' : 'text-slate-900'
                              }`}
                            >
                              {row.playerId && /^[a-f\d]{24}$/i.test(row.playerId) ? (
                                <Link
                                  to={`/players/${row.playerId}`}
                                  className="hover:text-[#FF6B00]"
                                >
                                  {row.jersey != null ? `#${row.jersey} ` : ''}
                                  {row.name}
                                </Link>
                              ) : (
                                <span>
                                  {row.jersey != null ? `#${row.jersey} ` : ''}
                                  {row.name}
                                </span>
                              )}
                              {row.position && (
                                <span
                                  className={`ml-1.5 text-[11px] font-normal ${
                                    isDarkArena ? 'text-slate-400' : 'text-slate-500'
                                  }`}
                                >
                                  ({row.position})
                                </span>
                              )}
                              {row.isMvp && (
                                <span
                                  className={`ml-1.5 text-[10px] font-bold ${
                                    isDarkArena ? 'text-amber-400' : 'text-amber-700'
                                  }`}
                                >
                                  POTM
                                </span>
                              )}
                            </td>
                            <td
                              className={`py-2.5 px-3 ${
                                isDarkArena ? 'text-slate-300' : 'text-slate-600'
                              }`}
                            >
                              {row.teamName}
                            </td>
                            <td
                              className={`py-2.5 px-3 font-mono tabular-nums font-bold ${
                                isDarkArena ? 'text-white' : 'text-slate-900'
                              }`}
                            >
                              {row.raidPoints}
                            </td>
                            <td
                              className={`py-2.5 px-3 font-mono tabular-nums ${
                                isDarkArena ? 'text-slate-200' : 'text-slate-800'
                              }`}
                            >
                              {row.tacklePoints}
                            </td>
                            <td
                              className={`py-2.5 px-3 font-mono tabular-nums ${
                                isDarkArena ? 'text-slate-200' : 'text-slate-800'
                              }`}
                            >
                              {row.bonusPoints}
                            </td>
                            <td
                              className={`py-2.5 px-3 font-mono tabular-nums ${
                                isDarkArena ? 'text-slate-300' : 'text-slate-700'
                              }`}
                            >
                              {row.superRaids}/{row.superTackles}
                            </td>
                            <td
                              className={`py-2.5 px-3 font-mono tabular-nums ${
                                isDarkArena ? 'text-slate-300' : 'text-slate-700'
                              }`}
                            >
                              {row.outCount}/{row.revivals}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )
            ) : broadcast.sport === 'Cricket' ? (
              cricketPlayerStatRows.length === 0 ? (
                <p
                  className={`text-sm py-4 text-center ${
                    isDarkArena ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {isHi
                    ? 'इस क्रिकेट मैच के लिए अभी कोई खिलाड़ी आँकड़े दर्ज नहीं हैं।'
                    : 'No player statistics recorded for this Cricket match yet.'}
                </p>
              ) : (
                <>
                  {/* Mobile scannable stat cards */}
                  <div className="md:hidden space-y-2">
                    {cricketPlayerStatRows.map((row) => (
                      <div
                        key={`mob-${row.key}`}
                        className={`rounded-xl border p-3 flex items-center justify-between gap-3 ${
                          isDarkArena
                            ? 'border-white/10 bg-white/5'
                            : 'border-slate-200 bg-slate-50/70'
                        }`}
                      >
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-bold truncate ${
                              isDarkArena ? 'text-white' : 'text-slate-900'
                            }`}
                          >
                            {row.jersey != null ? `#${row.jersey} ` : ''}
                            {row.name}
                            {row.onStrike && <span className="text-[#FF6B00] ml-0.5">*</span>}
                            {row.isMvp && (
                              <span
                                className={`ml-1.5 text-[10px] font-extrabold ${
                                  isDarkArena ? 'text-amber-400' : 'text-amber-700'
                                }`}
                              >
                                POTM
                              </span>
                            )}
                          </p>
                          <p
                            className={`text-[11px] truncate ${
                              isDarkArena ? 'text-slate-400' : 'text-slate-500'
                            }`}
                          >
                            {[row.teamName, row.statusNote].filter(Boolean).join(' · ')}
                          </p>
                        </div>
                        <div className="text-right font-mono tabular-nums shrink-0">
                          <p
                            className={`text-xs font-extrabold ${
                              isDarkArena ? 'text-white' : 'text-slate-900'
                            }`}
                          >
                            {row.runs}{' '}
                            <span
                              className={`font-normal ${
                                isDarkArena ? 'text-slate-400' : 'text-slate-500'
                              }`}
                            >
                              ({row.balls})
                            </span>
                          </p>
                          <p
                            className={`text-[10px] ${
                              isDarkArena ? 'text-slate-400' : 'text-slate-500'
                            }`}
                          >
                            {row.overs !== '—'
                              ? `${row.overs}-${row.runsConceded}-${row.wickets}`
                              : `SR ${row.strikeRate}`}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr
                          className={`border-b ${
                            isDarkArena
                              ? 'border-white/10 bg-white/5 text-slate-300'
                              : 'border-slate-200 bg-slate-50 text-slate-600'
                          }`}
                        >
                          <th className="py-2.5 px-3">{isHi ? 'खिलाड़ी' : 'Player'}</th>
                          <th className="py-2.5 px-3">{isHi ? 'टीम' : 'Team'}</th>
                          <th className="py-2.5 px-3 font-mono text-right">R (B)</th>
                          <th className="py-2.5 px-3 font-mono text-right">4s/6s</th>
                          <th className="py-2.5 px-3 font-mono text-right">SR</th>
                          <th className="py-2.5 px-3 font-mono text-right">
                            {isHi ? 'बॉलिंग (O-R-W)' : 'Bowling (O-R-W)'}
                          </th>
                        </tr>
                      </thead>
                      <tbody
                        className={`divide-y ${
                          isDarkArena ? 'divide-white/10' : 'divide-slate-100'
                        }`}
                      >
                        {cricketPlayerStatRows.map((row) => (
                          <tr
                            key={row.key}
                            className={isDarkArena ? 'hover:bg-white/5' : 'hover:bg-slate-50'}
                          >
                            <td className="py-2.5 px-3">
                              <div
                                className={`font-semibold ${
                                  isDarkArena ? 'text-white' : 'text-slate-900'
                                }`}
                              >
                                {row.playerId && /^[a-f\d]{24}$/i.test(row.playerId) ? (
                                  <Link
                                    to={`/players/${row.playerId}`}
                                    className="hover:text-[#FF6B00]"
                                  >
                                    {row.jersey != null ? `#${row.jersey} ` : ''}
                                    {row.name}
                                  </Link>
                                ) : (
                                  <span>
                                    {row.jersey != null ? `#${row.jersey} ` : ''}
                                    {row.name}
                                  </span>
                                )}
                                {row.onStrike && (
                                  <span className="text-[#FF6B00] font-bold ml-0.5">*</span>
                                )}
                                {row.isMvp && (
                                  <span
                                    className={`ml-1.5 text-[10px] font-bold ${
                                      isDarkArena ? 'text-amber-400' : 'text-amber-700'
                                    }`}
                                  >
                                    POTM
                                  </span>
                                )}
                              </div>
                              <div
                                className={`text-[11px] ${
                                  isDarkArena ? 'text-slate-400' : 'text-slate-500'
                                }`}
                              >
                                {[row.position, row.statusNote].filter(Boolean).join(' · ')}
                              </div>
                            </td>
                            <td
                              className={`py-2.5 px-3 ${
                                isDarkArena ? 'text-slate-300' : 'text-slate-600'
                              }`}
                            >
                              {row.teamName}
                            </td>
                            <td className="py-2.5 px-3 font-mono tabular-nums text-right">
                              <strong className={isDarkArena ? 'text-white' : 'text-slate-900'}>
                                {row.runs}
                              </strong>{' '}
                              <span className={isDarkArena ? 'text-slate-400' : 'text-slate-500'}>
                                ({row.balls})
                              </span>
                            </td>
                            <td
                              className={`py-2.5 px-3 font-mono tabular-nums text-right ${
                                isDarkArena ? 'text-slate-300' : 'text-slate-700'
                              }`}
                            >
                              {row.fours}/{row.sixes}
                            </td>
                            <td
                              className={`py-2.5 px-3 font-mono tabular-nums text-right ${
                                isDarkArena ? 'text-slate-300' : 'text-slate-700'
                              }`}
                            >
                              {row.strikeRate}
                            </td>
                            <td
                              className={`py-2.5 px-3 font-mono tabular-nums text-right ${
                                isDarkArena ? 'text-slate-200' : 'text-slate-800'
                              }`}
                            >
                              {row.overs !== '—'
                                ? `${row.overs}-${row.runsConceded}-${row.wickets}`
                                : row.wickets > 0
                                  ? `${row.wickets}w`
                                  : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )
            ) : generalSportStatRows.length === 0 ? (
              <p
                className={`text-sm py-4 text-center ${
                  isDarkArena ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {isHi
                  ? 'इस मैच के लिए अभी कोई खिलाड़ी आँकड़े दर्ज नहीं हैं।'
                  : 'No player statistics recorded for this match yet.'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr
                      className={`border-b ${
                        isDarkArena
                          ? 'border-white/10 bg-white/5 text-slate-300'
                          : 'border-slate-200 bg-slate-50 text-slate-600'
                      }`}
                    >
                      <th className="py-2.5 px-3">{isHi ? 'खिलाड़ी' : 'Player'}</th>
                      <th className="py-2.5 px-3">{isHi ? 'टीम' : 'Team'}</th>
                      {broadcast.sport === 'Football' ? (
                        <>
                          <th className="py-2.5 px-3 font-mono text-right">
                            {isHi ? 'गोल' : 'Goals'}
                          </th>
                          <th className="py-2.5 px-3 font-mono text-right">
                            {isHi ? 'असिस्ट' : 'Assists'}
                          </th>
                          <th className="py-2.5 px-3 font-mono text-right">
                            {isHi ? 'कार्ड' : 'Cards'}
                          </th>
                        </>
                      ) : broadcast.sport === 'Volleyball' ? (
                        <>
                          <th className="py-2.5 px-3 font-mono text-right">
                            {isHi ? 'अटैक' : 'Attack'}
                          </th>
                          <th className="py-2.5 px-3 font-mono text-right">
                            {isHi ? 'ब्लॉक' : 'Block'}
                          </th>
                          <th className="py-2.5 px-3 font-mono text-right">
                            {isHi ? 'एस' : 'Aces'}
                          </th>
                        </>
                      ) : (
                        <th className="py-2.5 px-3 font-mono text-right">
                          {isHi ? 'अंक' : 'Points'}
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody
                    className={`divide-y ${
                      isDarkArena ? 'divide-white/10' : 'divide-slate-100'
                    }`}
                  >
                    {generalSportStatRows.map((row) => (
                      <tr
                        key={row.id}
                        className={isDarkArena ? 'hover:bg-white/5' : 'hover:bg-slate-50'}
                      >
                        <td
                          className={`py-2.5 px-3 font-semibold ${
                            isDarkArena ? 'text-white' : 'text-slate-900'
                          }`}
                        >
                          {row.playerId && /^[a-f\d]{24}$/i.test(row.playerId) ? (
                            <Link
                              to={`/players/${row.playerId}`}
                              className="hover:text-[#FF6B00]"
                            >
                              {row.jersey != null ? `#${row.jersey} ` : ''}
                              {row.name}
                            </Link>
                          ) : (
                            <span>
                              {row.jersey != null ? `#${row.jersey} ` : ''}
                              {row.name}
                            </span>
                          )}
                          {row.position && (
                            <span
                              className={`ml-1.5 text-[11px] font-normal ${
                                isDarkArena ? 'text-slate-400' : 'text-slate-500'
                              }`}
                            >
                              ({row.position})
                            </span>
                          )}
                          {row.isMvp && (
                            <span
                              className={`ml-1.5 text-[10px] font-bold ${
                                isDarkArena ? 'text-amber-400' : 'text-amber-700'
                              }`}
                            >
                              POTM
                            </span>
                          )}
                        </td>
                        <td
                          className={`py-2.5 px-3 ${
                            isDarkArena ? 'text-slate-300' : 'text-slate-600'
                          }`}
                        >
                          {row.teamName}
                        </td>
                        {broadcast.sport === 'Football' ? (
                          <>
                            <td
                              className={`py-2.5 px-3 font-mono tabular-nums text-right font-bold ${
                                isDarkArena ? 'text-white' : 'text-slate-900'
                              }`}
                            >
                              {row.goals}
                            </td>
                            <td
                              className={`py-2.5 px-3 font-mono tabular-nums text-right ${
                                isDarkArena ? 'text-slate-200' : 'text-slate-800'
                              }`}
                            >
                              {row.assists}
                            </td>
                            <td
                              className={`py-2.5 px-3 font-mono tabular-nums text-right ${
                                isDarkArena ? 'text-slate-300' : 'text-slate-700'
                              }`}
                            >
                              Y:{row.yellowCards} R:{row.redCards}
                            </td>
                          </>
                        ) : broadcast.sport === 'Volleyball' ? (
                          <>
                            <td
                              className={`py-2.5 px-3 font-mono tabular-nums text-right font-bold ${
                                isDarkArena ? 'text-white' : 'text-slate-900'
                              }`}
                            >
                              {row.attackPoints}
                            </td>
                            <td
                              className={`py-2.5 px-3 font-mono tabular-nums text-right ${
                                isDarkArena ? 'text-slate-200' : 'text-slate-800'
                              }`}
                            >
                              {row.blockPoints}
                            </td>
                            <td
                              className={`py-2.5 px-3 font-mono tabular-nums text-right ${
                                isDarkArena ? 'text-slate-300' : 'text-slate-700'
                              }`}
                            >
                              {row.serveAces}
                            </td>
                          </>
                        ) : (
                          <td
                            className={`py-2.5 px-3 font-mono tabular-nums text-right font-bold ${
                              isDarkArena ? 'text-white' : 'text-slate-900'
                            }`}
                          >
                            {row.pointsScored}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'lineups' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { team: broadcast.teamA, roster: mergedRoster.teamA },
              { team: broadcast.teamB, roster: mergedRoster.teamB },
            ].map((side, idx) => (
              <div
                key={side.team.id || idx}
                className={`border rounded-xl p-4 space-y-3 ${
                  isDarkArena
                    ? 'bg-[#121927] border-white/10'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div
                  className={`flex items-center gap-2.5 border-b pb-2.5 ${
                    isDarkArena ? 'border-white/10' : 'border-slate-100'
                  }`}
                >
                  <TeamAvatar name={side.team.name} logoUrl={side.team.logoUrl} size="sm" />
                  <h3
                    className={`font-display text-sm font-bold truncate ${
                      isDarkArena ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {side.team.name}
                  </h3>
                  <span
                    className={`ml-auto text-xs font-mono tabular-nums shrink-0 ${
                      isDarkArena ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {side.roster.length} {isHi ? 'खिलाड़ी' : 'players'}
                  </span>
                </div>
                {side.roster.length === 0 ? (
                  <div className="py-4 text-center space-y-2">
                    <p className={`text-xs ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                      {isHi
                        ? 'इस टीम की स्क्वाड सूची अभी प्रकाशित नहीं हुई है।'
                        : 'Squad list not published yet.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        userPickedTabRef.current = true;
                        setActiveTab('info');
                      }}
                      className="text-xs font-semibold text-[#FF6B00] hover:underline cursor-pointer"
                    >
                      {isHi ? 'टीम जानकारी देखें' : 'View Team Info'}
                    </button>
                  </div>
                ) : (
                  <div className={`divide-y ${isDarkArena ? 'divide-white/10' : 'divide-slate-100'}`}>
                    {side.roster.map((p) => {
                      const hasDbProfile = Boolean(
                        p.dbPlayerId && /^[a-f\d]{24}$/i.test(p.dbPlayerId)
                      );
                      const label = (
                        <>
                          <span
                            className={`font-medium truncate ${
                              isDarkArena ? 'text-slate-100' : 'text-slate-900'
                            }`}
                          >
                            {p.jerseyNumber != null ? `#${p.jerseyNumber} ` : ''}
                            {p.name}
                          </span>
                          <span
                            className={`shrink-0 ${
                              isDarkArena ? 'text-slate-400' : 'text-slate-500'
                            }`}
                          >
                            {p.position || (isHi ? 'खिलाड़ी' : 'Player')}
                          </span>
                        </>
                      );
                      return hasDbProfile ? (
                        <Link
                          key={p.id}
                          to={`/players/${p.dbPlayerId}`}
                          className={`py-2 flex items-center justify-between gap-2 text-xs px-1 rounded transition-colors ${
                            isDarkArena ? 'hover:bg-white/5' : 'hover:bg-slate-50'
                          }`}
                        >
                          {label}
                        </Link>
                      ) : (
                        <div
                          key={p.id}
                          className="py-2 flex items-center justify-between gap-2 text-xs px-1"
                        >
                          {label}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {activeTab === 'fixtures' && (
          <div
            className={`border rounded-xl p-4 space-y-3 ${
              isDarkArena
                ? 'bg-[#121927] border-white/10'
                : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                className={`font-display text-sm font-bold ${
                  isDarkArena ? 'text-white' : 'text-slate-900'
                }`}
              >
                {isHi ? 'टूर्नामेंट शेड्यूल' : 'Tournament Schedule'}
              </h2>
              {broadcast.tournamentId && (
                <Link
                  to={`/tournaments/${broadcast.tournamentId}`}
                  className="text-xs font-semibold text-[#FF6B00] hover:underline whitespace-nowrap"
                >
                  {isHi ? 'पूरा टूर्नामेंट' : 'Full Tournament'}
                </Link>
              )}
            </div>
            <div className={`divide-y ${isDarkArena ? 'divide-white/10' : 'divide-slate-100'}`}>
              {upcomingFixtures.map((fx) => (
                <div key={fx.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p
                      className={`font-semibold truncate ${
                        isDarkArena ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      {fx.teamAName || 'TBD'} vs {fx.teamBName || 'TBD'}
                    </p>
                    <p
                      className={`mt-0.5 tabular-nums ${
                        isDarkArena ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      {fx.roundName || `${isHi ? 'राउंड' : 'Round'} ${fx.roundNumber}`}
                      {fx.scheduledAt ? ` · ${new Date(fx.scheduledAt).toLocaleString()}` : ''}
                    </p>
                  </div>
                  <span
                    className={`font-semibold shrink-0 ${
                      isDarkArena ? 'text-slate-300' : 'text-slate-600'
                    }`}
                  >
                    {fx.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'chat' && (
          <LiveChatAndPollsPanel
            streamId={broadcast.id}
            chatEnabled={broadcast.chatEnabled}
            sport={broadcast.sport}
          />
        )}

        {activeTab === 'highlights' && (
          <div
            className={`border rounded-xl p-4 space-y-3 ${
              isDarkArena
                ? 'bg-[#121927] border-white/10'
                : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                className={`font-display text-sm font-bold inline-flex items-center gap-2 ${
                  isDarkArena ? 'text-white' : 'text-slate-900'
                }`}
              >
                <Sparkles className="w-4 h-4 text-[#FF6B00]" />
                <span>{isHi ? 'मैच के मुख्य पल' : 'Key Match Moments'}</span>
              </h2>
              {resolvedAuth && (
                <span
                  className={`text-xs font-mono tabular-nums ${
                    isDarkArena ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {highlights.length} {isHi ? 'क्लिप' : 'clips'}
                </span>
              )}
            </div>
            {!resolvedAuth ? (
              <div
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isDarkArena
                    ? 'bg-white/5 border-white/10'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <Lock className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
                  <p className={`text-xs sm:text-sm ${isDarkArena ? 'text-slate-200' : 'text-slate-700'}`}>
                    {isHi
                      ? 'मैच हाइलाइट टाइमस्टैम्प देखने और सीधे खास पलों पर जाने के लिए साइन इन करें।'
                      : 'Sign in as a Player to view match highlight timestamps and jump straight to key moments.'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    to={`/login?next=${encodeURIComponent(returnPath)}`}
                    className={`min-h-[40px] inline-flex items-center px-3.5 py-1.5 rounded-xl text-xs font-semibold ${
                      isDarkArena
                        ? 'bg-white text-slate-950 hover:bg-slate-100'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {isHi ? 'साइन इन' : 'Sign In'}
                  </Link>
                  <Link
                    to={`/register?next=${encodeURIComponent(returnPath)}`}
                    className="min-h-[40px] inline-flex items-center px-3.5 py-1.5 rounded-xl bg-[#FF6B00] text-white text-xs font-semibold hover:bg-[#EA580C]"
                  >
                    {isHi ? 'रजिस्टर करें' : 'Register'}
                  </Link>
                </div>
              </div>
            ) : (() => {
              const bucketOf = (h: MatchHighlightData): 'wickets_goals' | 'boundaries' | 'turning' => {
                const txt = `${h.eventType || ''} ${h.description || ''}`.toLowerCase();
                if (/(wicket|out|bowled|caught|lbw|stump|run\s*out|goal|penalty\s*goal|raid\s*out|super\s*tackle)/.test(txt)) {
                  return 'wickets_goals';
                }
                if (/(six|four|boundary|\b4\b|\b6\b|three[\s-]*point|dunk|smash|ace)/.test(txt)) {
                  return 'boundaries';
                }
                return 'turning';
              };
              const counts = { all: highlights.length, wickets_goals: 0, boundaries: 0, turning: 0 };
              for (const h of highlights) counts[bucketOf(h)] += 1;
              const filtered =
                highlightFilter === 'all'
                  ? highlights
                  : highlights.filter((h) => bucketOf(h) === highlightFilter);
              const filterChips: { id: 'all' | 'wickets_goals' | 'boundaries' | 'turning'; label: string; count: number }[] = [
                { id: 'all', label: isHi ? 'सभी' : 'All', count: counts.all },
                { id: 'wickets_goals', label: isHi ? 'विकेट / गोल' : 'Wickets / Goals', count: counts.wickets_goals },
                { id: 'boundaries', label: isHi ? 'बाउंड्री' : 'Boundaries', count: counts.boundaries },
                { id: 'turning', label: isHi ? 'मुख्य पल' : 'Turning Points', count: counts.turning },
              ];
              return (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                    {filterChips.map((chip) => {
                      const active = highlightFilter === chip.id;
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          onClick={() => setHighlightFilter(chip.id)}
                          className={`whitespace-nowrap shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer inline-flex items-center gap-1.5 ${
                            active
                              ? 'bg-[#FF6B00] border-[#FF6B00] text-white'
                              : isDarkArena
                                ? 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span>{chip.label}</span>
                          <span className={`font-mono tabular-nums text-[11px] ${active ? 'text-white/85' : isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                            {chip.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {filtered.length === 0 ? (
                    <p className={`text-xs ${isDarkArena ? 'text-slate-400' : 'text-slate-500'}`}>
                      {isHi ? 'इस फ़िल्टर में कोई हाइलाइट नहीं है।' : 'No highlights match this filter yet.'}
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {filtered.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => onJumpHighlight(h.videoTimestampSeconds)}
                          className={`min-h-[40px] inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                            isDarkArena
                              ? 'bg-white/5 border-white/10 hover:border-[#FF6B00]/60 text-slate-100'
                              : 'bg-slate-50 border-slate-200 hover:bg-orange-50 hover:border-orange-300 text-slate-900'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900 text-white font-mono tabular-nums text-[11px]">
                            <Clock className="w-3 h-3 text-orange-400" />
                            {formatTimestamp(h.videoTimestampSeconds)}
                          </span>
                          <span className="font-semibold">{h.eventType}</span>
                          {h.playerName && (
                            <span className={isDarkArena ? 'text-slate-400' : 'text-slate-600'}>
                              ({h.playerName})
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {activeTab === 'info' && (
          <div className="space-y-4">
            {followFeedback && (
              <div className="p-2.5 rounded-lg bg-slate-900 text-white text-xs">{followFeedback}</div>
            )}

            <div
              className={`border rounded-xl p-4 space-y-3 ${
                isDarkArena
                  ? 'bg-[#121927] border-white/10'
                  : 'bg-white border-slate-200'
              }`}
            >
              <h2
                className={`font-display text-sm font-bold ${
                  isDarkArena ? 'text-white' : 'text-slate-900'
                }`}
              >
                {isHi ? 'भाग लेने वाली टीमें' : 'Participating Teams'}
              </h2>
              <div className="flex flex-wrap gap-3">
                {[broadcast.teamA, broadcast.teamB].map((tm, i) => (
                  <div
                    key={tm.id || tm.name || i}
                    className={`flex items-center gap-2.5 border rounded-xl px-3 py-2 ${
                      isDarkArena
                        ? 'bg-white/5 border-white/10'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <TeamAvatar name={tm.name} logoUrl={tm.logoUrl} size="sm" />
                    {tm.id ? (
                      <Link
                        to={`/teams/${tm.id}`}
                        className={`text-sm font-semibold hover:text-[#FF6B00] ${
                          isDarkArena ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {tm.name}
                      </Link>
                    ) : (
                      <span
                        className={`text-sm font-semibold ${
                          isDarkArena ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {tm.name}
                      </span>
                    )}
                    {tm.id && (
                      <button
                        type="button"
                        disabled={followBusyId === tm.id}
                        onClick={() => handleToggleFollow(tm.id!, tm.name)}
                        className={`ml-1 min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                          followedIds.has(tm.id)
                            ? isDarkArena
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-emerald-100 text-emerald-800'
                            : isDarkArena
                              ? 'bg-white/10 text-slate-100 hover:bg-white/15'
                              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {followedIds.has(tm.id) ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <BellPlus className="w-3 h-3" />
                        )}
                        <span>
                          {followedIds.has(tm.id)
                            ? isHi
                              ? 'फ़ॉलो कर रहे हैं'
                              : 'Following'
                            : isHi
                              ? 'फ़ॉलो करें'
                              : 'Follow'}
                        </span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {stream.matchDescription && (
                <p
                  className={`text-sm leading-relaxed pt-1 ${
                    isDarkArena ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  {stream.matchDescription}
                </p>
              )}
            </div>

            {partnerSponsors.length > 0 && (
              <div
                className={`border rounded-xl p-4 space-y-3 ${
                  isDarkArena
                    ? 'bg-[#121927] border-white/10'
                    : 'bg-white border-slate-200'
                }`}
              >
                <p
                  className={`text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 ${
                    isDarkArena ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  <Award className="w-3.5 h-3.5 text-amber-500" />
                  <span>{isHi ? 'आधिकारिक ब्रॉडकास्ट पार्टनर' : 'Official Broadcast Partners'}</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {partnerSponsors.map((sp) => (
                    <a
                      key={sp.id}
                      href={sp.websiteUrl || undefined}
                      target={sp.websiteUrl ? '_blank' : undefined}
                      rel="noopener noreferrer"
                      onClick={() => platformOpsService.trackSponsorClick(sp.id)}
                      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition-colors ${
                        isDarkArena
                          ? 'bg-white/5 border-white/10 hover:border-[#FF6B00]/50'
                          : 'bg-slate-50 border-slate-200 hover:border-orange-300'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {sp.logoUrl && (
                          <img
                            src={sp.logoUrl}
                            alt={sp.name}
                            className="w-9 h-9 rounded-lg object-contain bg-white border border-slate-200 p-1 shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-bold truncate ${
                              isDarkArena ? 'text-white' : 'text-slate-900'
                            }`}
                          >
                            {sp.name}
                          </p>
                          <p
                            className={`text-[11px] truncate ${
                              isDarkArena ? 'text-slate-400' : 'text-slate-500'
                            }`}
                          >
                            {sp.tagline || sp.sponsorshipType}
                          </p>
                        </div>
                      </div>
                      {sp.websiteUrl && (
                        <span className="text-[11px] font-semibold text-[#FF6B00] shrink-0">
                          {sp.ctaText || (isHi ? 'देखें' : 'Visit')}
                        </span>
                      )}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <QuickMatchSwitcherModal
        open={switcherOpen}
        currentMatchId={broadcast.id}
        onClose={handleCloseSwitcher}
      />

      <ShareContentModal
        open={chatShareOpen}
        onClose={handleCloseChatShare}
        payload={{
          mode: 'match',
          matchId: broadcast.id,
          matchTitle: broadcast.title,
          gameName: broadcast.sport,
        }}
      />

      <ShareCardModal
        open={statusCardOpen}
        onClose={handleCloseStatusCard}
        initialFormat="status_9_16"
        onSendInChat={() => setChatShareOpen(true)}
        card={
          wantsReplay && broadcast.replayPublished
            ? {
                type: 'REPLAY',
                title: broadcast.title,
                sport: broadcast.sport,
                tournamentName: broadcast.tournamentName,
                resultText: broadcast.resultDeclared
                  ? broadcast.resultBannerText || 'Match Completed'
                  : undefined,
                winnerName: broadcast.winnerName,
                teamAName: broadcast.teamA.name,
                teamBName: broadcast.teamB.name,
                teamAScore: broadcast.teamA.primaryText,
                teamBScore: broadcast.teamB.primaryText,
                teamASecondary: broadcast.teamA.secondaryText,
                teamBSecondary: broadcast.teamB.secondaryText,
                teamALogo: broadcast.teamA.logoUrl,
                teamBLogo: broadcast.teamB.logoUrl,
                shareUrl: buildMatchUrl(broadcast.id, true),
              }
            : broadcast.resultDeclared
              ? {
                  type: 'MATCH_RESULT',
                  title: broadcast.title,
                  sport: broadcast.sport,
                  tournamentName: broadcast.tournamentName,
                  resultText: broadcast.resultBannerText || 'Match Completed',
                  winnerName: broadcast.winnerName,
                  mvpName: broadcast.mvpName,
                  teamAName: broadcast.teamA.name,
                  teamBName: broadcast.teamB.name,
                  teamAScore: broadcast.teamA.primaryText,
                  teamBScore: broadcast.teamB.primaryText,
                  teamASecondary: broadcast.teamA.secondaryText,
                  teamBSecondary: broadcast.teamB.secondaryText,
                  teamALogo: broadcast.teamA.logoUrl,
                  teamBLogo: broadcast.teamB.logoUrl,
                  shareUrl: buildMatchUrl(broadcast.id),
                }
              : broadcast.status === 'UPCOMING' &&
                  (!score || (score.teamAScore === 0 && score.teamBScore === 0))
                ? {
                    type: 'UPCOMING_MATCH',
                    title: broadcast.title,
                    sport: broadcast.sport,
                    tournamentName: broadcast.tournamentName,
                    scheduledText: broadcast.matchDate
                      ? new Date(broadcast.matchDate).toLocaleString()
                      : isHi
                        ? 'आगामी मैच'
                        : 'Upcoming Match',
                    venueName: broadcast.venueName,
                    teamAName: broadcast.teamA.name,
                    teamBName: broadcast.teamB.name,
                    teamALogo: broadcast.teamA.logoUrl,
                    teamBLogo: broadcast.teamB.logoUrl,
                    shareUrl: buildMatchUrl(broadcast.id),
                  }
                : {
                    type: 'LIVE_SCORE',
                    title: broadcast.title,
                    sport: broadcast.sport,
                    tournamentName: broadcast.tournamentName,
                    statusLabel: broadcast.centerMeta.statusLabel,
                    teamAName: broadcast.teamA.name,
                    teamBName: broadcast.teamB.name,
                    teamAScore: broadcast.teamA.primaryText,
                    teamBScore: broadcast.teamB.primaryText,
                    teamASecondary: broadcast.teamA.secondaryText,
                    teamBSecondary: broadcast.teamB.secondaryText,
                    teamALogo: broadcast.teamA.logoUrl,
                    teamBLogo: broadcast.teamB.logoUrl,
                    venueName: broadcast.venueName,
                    shareUrl: buildMatchUrl(broadcast.id),
                  }
        }
      />
    </div>
  );
}
