import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  ActivityIndicator,
  Animated,
  AppState,
  type AppStateStatus,
  BackHandler,
  FlatList,
  type GestureResponderEvent,
  Image,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system";
import * as MediaLibrary from "expo-media-library";
import { SafeAreaView } from "react-native-safe-area-context";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { type AVPlaybackStatus, ResizeMode, Video } from "expo-av";
import { router, usePathname } from "expo-router";
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Download,
  FastForward,
  Film,
  Flag,
  Gauge,
  Heart,
  Maximize2,
  MessageCircle,
  Minimize2,
  MoreHorizontal,
  Pause,
  Play,
  RefreshCw,
  Rewind,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react-native";
import { reelsApi, type ReelDurationFilter } from "../../src/services/reelsApi";
import { communityApi } from "../../src/services/communityApi";
import {
  extractApiError,
  getStoredToken,
  resolveApiMediaUrl,
} from "../../src/api/client";
import { ReelItem } from "../../src/types/models";
import { COLORS as BASE_COLORS } from "../../src/theme/colors";
import {
  useThemedColors,
  type LegacyThemedColors,
} from "../../src/theme/themedPalette";
import { formatCompactCount } from "../../src/utils/formatters";
import { TeamAvatar } from "../../src/components/home/TeamAvatar";
import { ReelCommentsSheet } from "../../src/components/reels/ReelCommentsSheet";
import {
  ShareToChatModal,
  type ShareToChatPayload,
} from "../../src/components/community/ShareToChatModal";
import {
  HuddleStudioModal,
  type HuddleReshareSource,
} from "../../src/components/community/HuddleStudioModal";
import { SwipeTabWrapper } from "../../src/components/layout/SwipeTabWrapper";
import {
  isPrimaryPathname,
  useIsInsidePagerSlot,
  usePrimaryPager,
} from "../../src/context/PrimaryPagerContext";
import { useAuth } from "../../src/context/AuthContext";
import { useLanguage } from "../../src/context/LanguageContext";
import { usePreferences } from "../../src/context/PreferencesContext";
import { triggerLightHaptic } from "../../src/utils/haptics";
import { VideoPlayerModal } from "../../src/components/common/InAppVideoPlayer";
import { CachedImage } from "../../src/components/common/CachedImage";
import { enqueueLatestAction, isInteractionActive } from "../../src/utils/interactionQueue";
import { getSocketClient, retainCommunityRoom } from "../../src/socket/client";

const SPEED_STEPS = [0.5, 0.75, 1, 2] as const;
const REPORT_REASONS: Array<{ key: string; label: string }> = [
  { key: "SPAM", label: "Spam or misleading" },
  { key: "HARASSMENT", label: "Harassment or bullying" },
  { key: "HATE_SPEECH", label: "Hate speech" },
  { key: "INAPPROPRIATE_MEDIA", label: "Inappropriate content" },
  { key: "IMPERSONATION", label: "Impersonation" },
  { key: "SCAM", label: "Scam or fraud" },
  { key: "OTHER", label: "Other" },
];
const FRAME_STEP_SECONDS = 1 / 30;

type FeedMode = "for-you" | "verified" | "following";

const SPORTS = [
  "ALL",
  "Cricket",
  "Kabaddi",
  "Football",
  "Volleyball",
  "Other",
] as const;

const LANGUAGES = [
  "ALL",
  "Hindi",
  "English",
  "Punjabi",
  "Haryanvi",
  "Tamil",
  "Telugu",
  "Marathi",
] as const;

const DURATION_OPTIONS: Array<{ key: ReelDurationFilter; label: string }> = [
  { key: "ALL", label: "Any" },
  { key: "short", label: "Under 15s" },
  { key: "medium", label: "15–45s" },
  { key: "long", label: "45s+" },
];

interface ReelFilterState {
  sport: string;
  city: string;
  language: string;
  verifiedOnly: boolean;
  durationRange: ReelDurationFilter;
}

const DEFAULT_FILTERS: ReelFilterState = {
  sport: "ALL",
  city: "",
  language: "ALL",
  verifiedOnly: false,
  durationRange: "ALL",
};

interface ReelOverride {
  likedByMe?: boolean;
  likesCount?: number;
  bookmarkedByMe?: boolean;
  bookmarksCount?: number;
  commentsCount?: number;
  sharesCount?: number;
  authorFollowed?: boolean;
}

export function ReelsScreenContent({
  initialReelId,
  authorId,
  standalone = false,
}: {
  initialReelId?: string;
  authorId?: string;
  standalone?: boolean;
} = {}) {
  const requestedReelId = (initialReelId || "").trim();
  const scopedAuthorId = standalone && authorId ? authorId.trim() : "";
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const { width: screenWidth } = useWindowDimensions();
  const { user } = useAuth();
  const viewerScope = user?.id || "guest";
  const prevViewerScopeRef = useRef<string>(viewerScope);
  const { tr } = useLanguage();
  const { dataSaver } = usePreferences();
  const qc = useQueryClient();
  const inPagerSlot = useIsInsidePagerSlot();
  const pager = usePrimaryPager();
  const pathname = usePathname() || "/";
  const isReelsFocused = standalone
    ? true
    : inPagerSlot
      ? Boolean(pager?.isPagerVisible && pager?.activeIndex === 3)
      : isPrimaryPathname(pathname) === "skills";

  const [feedMode, setFeedMode] = useState<FeedMode>("for-you");
  const [appliedFilters, setAppliedFilters] =
    useState<ReelFilterState>(DEFAULT_FILTERS);
  const [draftFilters, setDraftFilters] =
    useState<ReelFilterState>(DEFAULT_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);

  const [stageHeight, setStageHeight] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [notice, setNotice] = useState<{
    message: string;
    undoLabel?: string;
    onUndo?: () => void;
  } | null>(null);
  const [commentsReel, setCommentsReel] = useState<ReelItem | null>(null);
  const [shareReel, setShareReel] = useState<ReelItem | null>(null);
  const [menuReel, setMenuReel] = useState<ReelItem | null>(null);
  const [reportReel, setReportReel] = useState<ReelItem | null>(null);
  const [reportReason, setReportReason] = useState("SPAM");
  const [reportDetails, setReportDetails] = useState("");
  const [reportBusy, setReportBusy] = useState(false);
  const [huddleSource, setHuddleSource] =
    useState<HuddleReshareSource | null>(null);
  const [activeVideo, setActiveVideo] = useState<{
    url: string;
    posterUrl?: string;
    title?: string;
  } | null>(null);

  const [overrides, setOverrides] = useState<Record<string, ReelOverride>>({});
  const [hiddenReelIds, setHiddenReelIds] = useState<Set<string>>(new Set());
  const [feedbackMap, setFeedbackMap] = useState<
    Record<string, "INTERESTED" | "NOT_INTERESTED" | null>
  >({});
  const [followBusyMap, setFollowBusyMap] = useState<Record<string, boolean>>(
    {},
  );
  const [expandedCaptions, setExpandedCaptions] = useState<
    Record<string, boolean>
  >({});
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadPct, setDownloadPct] = useState<number>(0);

  const [muted, setMuted] = useState(false);
  const [muteReady, setMuteReady] = useState(false);
  const [appActive, setAppActive] = useState(true);
  const [autoScroll, setAutoScroll] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [holdIndicator, setHoldIndicator] = useState<
    null | "forward-2x" | "rewind-2x"
  >(null);
  const [cleanViewActive, setCleanViewActive] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [frameHintShown, setFrameHintShown] = useState(false);
  const [pausedMap, setPausedMap] = useState<Record<string, boolean>>({});
  const [bufferingMap, setBufferingMap] = useState<Record<string, boolean>>({});
  const [videoErrMap, setVideoErrMap] = useState<Record<string, boolean>>({});
  const [progressMap, setProgressMap] = useState<Record<string, number>>({});

  // Tap-coordinate heart burst (Instagram-style)
  const [burstState, setBurstState] = useState<{
    reelId: string;
    x: number;
    y: number;
    seq: number;
  } | null>(null);
  const burstScale = useRef(new Animated.Value(0.35)).current;
  const burstOpacity = useRef(new Animated.Value(0)).current;
  const burstSeqRef = useRef(0);
  const lastReelTapRef = useRef<{ id: string; time: number }>({
    id: "",
    time: 0,
  });
  const singleTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastProgressPushRef = useRef<number>(0);
  const viewedIdsRef = useRef<Set<string>>(new Set());
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flatListRef = useRef<FlatList<ReelItem> | null>(null);
  const videoRefsMap = useRef<Record<string, Video | null>>({});
  const durationMsMap = useRef<Record<string, number>>({});
  const positionMsMap = useRef<Record<string, number>>({});
  const rewindTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rewindSeekingRef = useRef(false);
  const frameSeekingRef = useRef(false);
  const frameStepActiveRef = useRef(false);
  const frameStepClearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrubbingRef = useRef(false);
  const scrubSeekingRef = useRef(false);
  const scrubClearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bufferingDelayTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const videoReadyMapRef = useRef<Record<string, boolean>>({});
  const holdIndicatorRef = useRef<null | "forward-2x" | "rewind-2x">(null);
  const holdActiveRef = useRef(false);
  const seekBarWidthRef = useRef(1);
  const initialScrollDoneRef = useRef(false);
  const prevActiveReelIdRef = useRef<string | null>(null);
  const wasReelsFocusedRef = useRef(isReelsFocused);

  // Draggable -1F / +1F frame-step controls (move together, reset on resume/reel change)
  const frameBtnPan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const frameBtnOffsetRef = useRef({ x: 0, y: 0 });
  const [draggingFrameBtns, setDraggingFrameBtns] = useState(false);

  const resetFrameBtnPosition = useCallback(() => {
    frameBtnOffsetRef.current = { x: 0, y: 0 };
    frameBtnPan.stopAnimation();
    frameBtnPan.setValue({ x: 0, y: 0 });
  }, [frameBtnPan]);

  const frameBtnPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > 6 || Math.abs(g.dy) > 6,
        onMoveShouldSetPanResponderCapture: (_, g) =>
          Math.abs(g.dx) > 6 || Math.abs(g.dy) > 6,
        onPanResponderGrant: () => {
          setDraggingFrameBtns(true);
          pager?.setSwipeLock("reels-frame-drag", true);
          frameBtnPan.setOffset({
            x: frameBtnOffsetRef.current.x,
            y: frameBtnOffsetRef.current.y,
          });
          frameBtnPan.setValue({ x: 0, y: 0 });
        },
        onPanResponderMove: (_, g) => {
          const maxX = Math.max(80, screenWidth * 0.34);
          const maxY = Math.max(120, (stageHeight || 560) * 0.34);
          const nextTotalX = Math.max(
            -maxX,
            Math.min(maxX, frameBtnOffsetRef.current.x + g.dx),
          );
          const nextTotalY = Math.max(
            -maxY,
            Math.min(maxY, frameBtnOffsetRef.current.y + g.dy),
          );
          frameBtnPan.setValue({
            x: nextTotalX - frameBtnOffsetRef.current.x,
            y: nextTotalY - frameBtnOffsetRef.current.y,
          });
        },
        onPanResponderRelease: (_, g) => {
          const maxX = Math.max(80, screenWidth * 0.34);
          const maxY = Math.max(120, (stageHeight || 560) * 0.34);
          const finalX = Math.max(
            -maxX,
            Math.min(maxX, frameBtnOffsetRef.current.x + g.dx),
          );
          const finalY = Math.max(
            -maxY,
            Math.min(maxY, frameBtnOffsetRef.current.y + g.dy),
          );
          frameBtnPan.flattenOffset();
          frameBtnPan.setValue({ x: finalX, y: finalY });
          frameBtnOffsetRef.current = { x: finalX, y: finalY };
          setDraggingFrameBtns(false);
          pager?.setSwipeLock("reels-frame-drag", false);
        },
        onPanResponderTerminate: () => {
          frameBtnPan.flattenOffset();
          frameBtnPan.setValue({
            x: frameBtnOffsetRef.current.x,
            y: frameBtnOffsetRef.current.y,
          });
          setDraggingFrameBtns(false);
          pager?.setSwipeLock("reels-frame-drag", false);
        },
      }),
    [frameBtnPan, pager, screenWidth, stageHeight],
  );

  const activeFilterCount =
    (appliedFilters.sport !== "ALL" ? 1 : 0) +
    (appliedFilters.city.trim() ? 1 : 0) +
    (appliedFilters.language !== "ALL" ? 1 : 0) +
    (appliedFilters.verifiedOnly ? 1 : 0) +
    (appliedFilters.durationRange !== "ALL" ? 1 : 0);

  const releasePagerLock = useCallback(() => {
    pager?.setSwipeLock("reels-vertical-drag", false);
  }, [pager]);

  const lockPagerForVerticalDrag = useCallback(() => {
    pager?.setSwipeLock("reels-vertical-drag", true);
  }, [pager]);

  const triggerHeartBurstAt = useCallback(
    (reelId: string, x: number, y: number) => {
      burstSeqRef.current += 1;
      const seq = burstSeqRef.current;
      const safeX = Math.max(40, Math.min(screenWidth - 40, x));
      const maxH = stageHeight > 0 ? stageHeight : 560;
      const safeY = Math.max(80, Math.min(maxH - 120, y));
      setBurstState({ reelId, x: safeX, y: safeY, seq });
      burstScale.setValue(0.35);
      burstOpacity.setValue(1);
      Animated.parallel([
        Animated.spring(burstScale, {
          toValue: 1.18,
          friction: 5,
          tension: 120,
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.delay(220),
          Animated.timing(burstOpacity, {
            toValue: 0,
            duration: 280,
            useNativeDriver: true,
          }),
        ]),
      ]).start(() => {
        setBurstState((cur) => (cur && cur.seq === seq ? null : cur));
      });
    },
    [burstScale, burstOpacity, screenWidth, stageHeight],
  );

  const showNotice = useCallback(
    (
      message: string,
      options?: { undoLabel?: string; onUndo?: () => void; durationMs?: number },
    ) => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
      setNotice({
        message,
        undoLabel: options?.undoLabel,
        onUndo: options?.onUndo,
      });
      noticeTimerRef.current = setTimeout(
        () => setNotice(null),
        options?.durationMs ?? 2800,
      );
    },
    [],
  );

  const clearDelayedBuffering = useCallback((reelId: string) => {
    const t = bufferingDelayTimersRef.current[reelId];
    if (t) {
      clearTimeout(t);
      delete bufferingDelayTimersRef.current[reelId];
    }
  }, []);

  const scheduleDelayedBuffering = useCallback(
    (reelId: string, delayMs = 650) => {
      if (
        scrubbingRef.current ||
        holdIndicatorRef.current === "rewind-2x" ||
        frameStepActiveRef.current
      ) {
        return;
      }
      if (bufferingDelayTimersRef.current[reelId]) return;
      bufferingDelayTimersRef.current[reelId] = setTimeout(() => {
        delete bufferingDelayTimersRef.current[reelId];
        if (
          scrubbingRef.current ||
          holdIndicatorRef.current === "rewind-2x" ||
          frameStepActiveRef.current
        ) {
          return;
        }
        setBufferingMap((prev) => (prev[reelId] ? prev : { ...prev, [reelId]: true }));
      }, delayMs);
    },
    [],
  );

  const stopHoldGesture = useCallback(() => {
    holdActiveRef.current = false;
    holdIndicatorRef.current = null;
    rewindSeekingRef.current = false;
    if (rewindTimerRef.current) {
      clearInterval(rewindTimerRef.current);
      rewindTimerRef.current = null;
    }
    setHoldIndicator(null);
    setCleanViewActive(false);
  }, []);

  useEffect(() => {
    void getStoredToken().then((tok) => setSignedIn(Boolean(tok)));
    void AsyncStorage.getItem("maidanlive_reels_muted_v1")
      .then((raw) => {
        if (raw === "true") setMuted(true);
      })
      .catch(() => {})
      .finally(() => setMuteReady(true));
    const sub = AppState.addEventListener("change", (next: AppStateStatus) => {
      setAppActive(next === "active");
    });
    return () => {
      sub.remove();
      releasePagerLock();
      pager?.setSwipeLock("reels-frame-drag", false);
      pager?.setSwipeLock("reels-fullscreen", false);
      pager?.setIsReelsFullscreen(false);
      stopHoldGesture();
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
      if (singleTapTimerRef.current) clearTimeout(singleTapTimerRef.current);
      if (frameStepClearTimerRef.current) clearTimeout(frameStepClearTimerRef.current);
      if (scrubClearTimerRef.current) clearTimeout(scrubClearTimerRef.current);
      Object.values(bufferingDelayTimersRef.current).forEach((timer) => {
        clearTimeout(timer);
      });
      bufferingDelayTimersRef.current = {};
    };
  }, [pager, releasePagerLock, stopHoldGesture]);

  useEffect(() => {
    setSignedIn(Boolean(user));
  }, [user]);

  const toggleMutedPersisted = useCallback(() => {
    triggerLightHaptic();
    setMuted((prev) => {
      const next = !prev;
      void AsyncStorage.setItem(
        "maidanlive_reels_muted_v1",
        next ? "true" : "false",
      ).catch(() => {});
      return next;
    });
  }, []);

  useEffect(() => {
    if (prevViewerScopeRef.current !== viewerScope) {
      prevViewerScopeRef.current = viewerScope;
      setOverrides({});
      setHiddenReelIds(new Set());
      setFeedbackMap({});
      viewedIdsRef.current.clear();
      setCommentsReel(null);
      setShareReel(null);
      setMenuReel(null);
      setReportReel(null);
    }
  }, [viewerScope]);

  const deepLinkReelQuery = useQuery({
    queryKey: ["reel-detail", viewerScope, requestedReelId],
    enabled: Boolean(requestedReelId),
    queryFn: () => reelsApi.getReelById(requestedReelId),
    retry: false,
    staleTime: 25_000,
  });

  const isAuthorMismatch = Boolean(
    standalone &&
      scopedAuthorId &&
      deepLinkReelQuery.data &&
      deepLinkReelQuery.data.authorUserId &&
      String(deepLinkReelQuery.data.authorUserId).trim() !== scopedAuthorId,
  );

  const feedQuery = useInfiniteQuery({
    queryKey: [
      "reels-tab",
      viewerScope,
      scopedAuthorId || null,
      scopedAuthorId ? "author" : feedMode,
      scopedAuthorId ? "ALL" : appliedFilters.sport,
      scopedAuthorId ? "" : appliedFilters.city,
      scopedAuthorId ? "ALL" : appliedFilters.language,
      scopedAuthorId ? false : appliedFilters.verifiedOnly,
      scopedAuthorId ? "ALL" : appliedFilters.durationRange,
    ],
    initialPageParam: null as string | null,
    enabled: scopedAuthorId ? true : !(feedMode === "following" && !signedIn),
    queryFn: ({ pageParam }) =>
      reelsApi.listReels({
        cursor: pageParam,
        limit: 8,
        authorId: scopedAuthorId || undefined,
        feedMode: scopedAuthorId ? "for-you" : feedMode,
        sportType: scopedAuthorId ? undefined : appliedFilters.sport,
        city: scopedAuthorId ? undefined : appliedFilters.city,
        language: scopedAuthorId ? undefined : appliedFilters.language,
        verifiedOnly: scopedAuthorId ? undefined : appliedFilters.verifiedOnly,
        durationRange: scopedAuthorId ? undefined : appliedFilters.durationRange,
      }),
    getNextPageParam: (lastPage) =>
      lastPage?.hasMore ? lastPage.nextCursor : undefined,
    staleTime: 25_000,
  });

  const reels = useMemo(() => {
    const seen = new Set<string>();
    const list: ReelItem[] = [];
    const applyOverride = (r: ReelItem): ReelItem => {
      const ov = overrides[r.id];
      if (!ov) return r;
      return {
        ...r,
        ...ov,
        author: r.author
          ? {
              ...r.author,
              isFollowedByMe:
                typeof ov.authorFollowed === "boolean"
                  ? ov.authorFollowed
                  : r.author.isFollowedByMe,
            }
          : null,
      };
    };

    if (isAuthorMismatch) {
      return [];
    }

    const target = deepLinkReelQuery.data;
    if (
      target &&
      target.id &&
      !seen.has(target.id) &&
      !hiddenReelIds.has(target.id)
    ) {
      seen.add(target.id);
      list.push(applyOverride(target));
    } else if (standalone && requestedReelId && !hiddenReelIds.has(requestedReelId)) {
      for (const page of feedQuery.data?.pages || []) {
        const match = (page.reels || []).find(
          (r) =>
            r.id === requestedReelId &&
            (!scopedAuthorId || String(r.authorUserId || "").trim() === scopedAuthorId),
        );
        if (match) {
          seen.add(match.id);
          list.push(applyOverride(match));
          break;
        }
      }
    }

    for (const page of feedQuery.data?.pages || []) {
      for (const r of page.reels || []) {
        if (!seen.has(r.id) && !hiddenReelIds.has(r.id)) {
          seen.add(r.id);
          list.push(applyOverride(r));
        }
      }
    }
    return list;
  }, [
    deepLinkReelQuery.data,
    feedQuery.data,
    overrides,
    hiddenReelIds,
    standalone,
    requestedReelId,
    scopedAuthorId,
    isAuthorMismatch,
  ]);

  // Sync full-screen mode with global bottom bar & horizontal pager lock; always exit on blur
  useEffect(() => {
    if (!isReelsFocused && isFullscreen) {
      setIsFullscreen(false);
    }
    const activeFull = isFullscreen && isReelsFocused;
    pager?.setIsReelsFullscreen(activeFull);
    pager?.setSwipeLock("reels-fullscreen", activeFull);
  }, [isFullscreen, isReelsFocused, pager]);

  // Android hardware back button exits full-screen first before navigating away
  useEffect(() => {
    if (!isFullscreen || !isReelsFocused) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (
        commentsReel ||
        shareReel ||
        menuReel ||
        reportReel ||
        filterOpen ||
        activeVideo ||
        huddleSource
      ) {
        return false;
      }
      setIsFullscreen(false);
      return true;
    });
    return () => sub.remove();
  }, [
    isFullscreen,
    isReelsFocused,
    commentsReel,
    shareReel,
    menuReel,
    reportReel,
    filterOpen,
    activeVideo,
    huddleSource,
  ]);

  // Keep the active reel aligned when stageHeight changes (e.g., entering/exiting full screen)
  useEffect(() => {
    if (stageHeight <= 0 || reels.length === 0) return;
    if (activeIndex > 0 && activeIndex < reels.length) {
      try {
        flatListRef.current?.scrollToOffset({
          offset: activeIndex * stageHeight,
          animated: false,
        });
      } catch {
        // ignore if list not yet laid out
      }
    }
  }, [stageHeight]);

  const currentReelId = reels[activeIndex]?.id ?? null;

  // Fix 1: Reset speed, drag locks, and previous reel playback ONLY when active reel ID changes
  useEffect(() => {
    const prevId = prevActiveReelIdRef.current;
    if (prevId === currentReelId) return;

    setPlaybackSpeed(1);
    stopHoldGesture();
    resetFrameBtnPosition();
    setDraggingFrameBtns(false);
    pager?.setSwipeLock("reels-frame-drag", false);

    if (prevId) {
      const prevVideo = videoRefsMap.current[prevId];
      if (prevVideo) {
        void prevVideo.stopAsync().catch(() => {});
        void prevVideo.setPositionAsync(0).catch(() => {});
      }
      positionMsMap.current[prevId] = 0;
      clearDelayedBuffering(prevId);
      setPausedMap((prev) => (prev[prevId] ? { ...prev, [prevId]: false } : prev));
      setProgressMap((prev) => (prev[prevId] ? { ...prev, [prevId]: 0 } : prev));
      setBufferingMap((prev) => (prev[prevId] ? { ...prev, [prevId]: false } : prev));
      setExpandedCaptions((prev) =>
        prev[prevId] ? { ...prev, [prevId]: false } : prev,
      );
    }
    prevActiveReelIdRef.current = currentReelId;
  }, [
    currentReelId,
    pager,
    stopHoldGesture,
    resetFrameBtnPosition,
    clearDelayedBuffering,
  ]);

  // Fix 2: Clear active reel playback & UI state when leaving the Reels tab
  useEffect(() => {
    const wasFocused = wasReelsFocusedRef.current;
    wasReelsFocusedRef.current = isReelsFocused;
    if (!wasFocused || isReelsFocused) return;

    setPlaybackSpeed(1);
    stopHoldGesture();
    resetFrameBtnPosition();
    setDraggingFrameBtns(false);
    pager?.setSwipeLock("reels-frame-drag", false);

    if (currentReelId) {
      const curVideo = videoRefsMap.current[currentReelId];
      if (curVideo) {
        void curVideo.stopAsync().catch(() => {});
        void curVideo.setPositionAsync(0).catch(() => {});
      }
      positionMsMap.current[currentReelId] = 0;
      clearDelayedBuffering(currentReelId);
      setPausedMap((prev) =>
        prev[currentReelId] ? { ...prev, [currentReelId]: false } : prev,
      );
      setProgressMap((prev) =>
        prev[currentReelId] ? { ...prev, [currentReelId]: 0 } : prev,
      );
      setBufferingMap((prev) =>
        prev[currentReelId] ? { ...prev, [currentReelId]: false } : prev,
      );
      setExpandedCaptions((prev) =>
        prev[currentReelId] ? { ...prev, [currentReelId]: false } : prev,
      );
    }
  }, [
    isReelsFocused,
    currentReelId,
    pager,
    stopHoldGesture,
    resetFrameBtnPosition,
    clearDelayedBuffering,
  ]);

  // Real-time Socket.IO sync for reel likes, saves, comments, and deletions
  useEffect(() => {
    const release = retainCommunityRoom();
    const socket = getSocketClient();
    const lastVersions = new Map<string, number>();
    const acceptEventVersion = (key: string, version?: number): boolean => {
      if (typeof version !== "number" || !Number.isFinite(version)) return true;
      const prev = lastVersions.get(key) ?? 0;
      if (version < prev) return false;
      lastVersions.set(key, version);
      return true;
    };

    const onReelLiked = (payload: {
      reelId?: string;
      likesCount?: number;
      version?: number;
    }) => {
      if (
        !payload?.reelId ||
        typeof payload.likesCount !== "number" ||
        isInteractionActive(`reel-like:${payload.reelId}`) ||
        !acceptEventVersion(`like:${payload.reelId}`, payload.version)
      ) {
        return;
      }
      setOverrides((prev) => ({
        ...prev,
        [payload.reelId!]: {
          ...prev[payload.reelId!],
          likesCount: payload.likesCount!,
        },
      }));
    };

    const onReelBookmarked = (payload: {
      reelId?: string;
      bookmarksCount?: number;
      version?: number;
    }) => {
      if (
        !payload?.reelId ||
        typeof payload.bookmarksCount !== "number" ||
        isInteractionActive(`reel-bookmark:${payload.reelId}`) ||
        !acceptEventVersion(`bookmark:${payload.reelId}`, payload.version)
      ) {
        return;
      }
      setOverrides((prev) => ({
        ...prev,
        [payload.reelId!]: {
          ...prev[payload.reelId!],
          bookmarksCount: payload.bookmarksCount!,
        },
      }));
    };

    const onReelCommented = (payload: {
      reelId?: string;
      commentsCount?: number;
      version?: number;
    }) => {
      if (
        !payload?.reelId ||
        typeof payload.commentsCount !== "number" ||
        !acceptEventVersion(`comment:${payload.reelId}`, payload.version)
      ) {
        return;
      }
      setOverrides((prev) => ({
        ...prev,
        [payload.reelId!]: {
          ...prev[payload.reelId!],
          commentsCount: payload.commentsCount!,
        },
      }));
    };

    const onReelDeleted = (payload: { reelId?: string }) => {
      if (!payload?.reelId) return;
      setHiddenReelIds((prev) => {
        if (prev.has(payload.reelId!)) return prev;
        const next = new Set(prev);
        next.add(payload.reelId!);
        return next;
      });
      setCommentsReel((curr) => (curr?.id === payload.reelId ? null : curr));
    };

    socket.on("community:reel:liked", onReelLiked);
    socket.on("community:reel:bookmarked", onReelBookmarked);
    socket.on("community:reel:commented", onReelCommented);
    socket.on("community:reel:deleted", onReelDeleted);

    return () => {
      release();
      socket.off("community:reel:liked", onReelLiked);
      socket.off("community:reel:bookmarked", onReelBookmarked);
      socket.off("community:reel:commented", onReelCommented);
      socket.off("community:reel:deleted", onReelDeleted);
    };
  }, []);

  // Reset initial scroll guard if requestedReelId changes
  useEffect(() => {
    initialScrollDoneRef.current = false;
    setActiveIndex(0);
  }, [requestedReelId]);

  // Native deep link scroll to requested initialReelId
  useEffect(() => {
    if (!requestedReelId || initialScrollDoneRef.current || reels.length === 0) {
      return;
    }
    const targetIdx = reels.findIndex((r) => r.id === requestedReelId);
    if (targetIdx >= 0) {
      initialScrollDoneRef.current = true;
      setActiveIndex(targetIdx);
      if (targetIdx > 0 && stageHeight > 0) {
        flatListRef.current?.scrollToIndex({
          index: targetIdx,
          animated: false,
        });
      }
    }
  }, [requestedReelId, reels, stageHeight]);

  useEffect(() => {
    const current = reels[activeIndex];
    if (current && !viewedIdsRef.current.has(current.id)) {
      viewedIdsRef.current.add(current.id);
      void reelsApi.recordView(current.id);
    }
    // Preload next reel thumbnail when Data Saver is off
    if (!dataSaver) {
      const nextReel = reels[activeIndex + 1];
      const nextThumb = nextReel?.thumbnailUrl
        ? resolveApiMediaUrl(nextReel.thumbnailUrl) || nextReel.thumbnailUrl
        : "";
      if (nextThumb && /^https?:\/\//i.test(nextThumb)) {
        void Image.prefetch(nextThumb).catch(() => {});
      }
    }
  }, [activeIndex, reels, dataSaver]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        feedQuery.refetch(),
        ...(requestedReelId ? [deepLinkReelQuery.refetch()] : []),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [deepLinkReelQuery, feedQuery, requestedReelId]);

  const handleStandaloneBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/reels" as never);
    }
  }, []);

  const applyDesiredLike = useCallback(
    async (reel: ReelItem, desiredLiked: boolean) => {
      const token = await getStoredToken();
      if (!token) {
        showNotice("Sign in from the Profile tab to like reels.");
        return;
      }
      const prevLiked = Boolean(reel.likedByMe);
      const prevCount = Number(reel.likesCount || 0);
      const nextCount =
        desiredLiked === prevLiked
          ? prevCount
          : Math.max(0, prevCount + (desiredLiked ? 1 : -1));

      setOverrides((prev) => ({
        ...prev,
        [reel.id]: {
          ...prev[reel.id],
          likedByMe: desiredLiked,
          likesCount: nextCount,
        },
      }));

      enqueueLatestAction(
        `reel:like:${reel.id}`,
        () => reelsApi.setLike(reel.id, desiredLiked),
        {
          onSuccess: (res) => {
            setOverrides((prev) => ({
              ...prev,
              [reel.id]: {
                ...prev[reel.id],
                likedByMe: res.liked,
                likesCount: res.likesCount,
              },
            }));
          },
          onError: (err) => {
            setOverrides((prev) => ({
              ...prev,
              [reel.id]: {
                ...prev[reel.id],
                likedByMe: prevLiked,
                likesCount: prevCount,
              },
            }));
            showNotice(extractApiError(err, "Could not update like."));
          },
        },
      );
    },
    [showNotice],
  );

  const handleToggleLike = useCallback(
    (reel: ReelItem) => {
      void applyDesiredLike(reel, !reel.likedByMe);
    },
    [applyDesiredLike],
  );

  const handleToggleSave = useCallback(
    async (reel: ReelItem) => {
      const token = await getStoredToken();
      if (!token) {
        showNotice("Sign in from the Profile tab to save reels.");
        return;
      }
      triggerLightHaptic();
      const prevSaved = Boolean(reel.bookmarkedByMe);
      const prevCount = Number(reel.bookmarksCount || 0);
      const nextSaved = !prevSaved;
      const nextCount = Math.max(0, prevCount + (nextSaved ? 1 : -1));
      setOverrides((prev) => ({
        ...prev,
        [reel.id]: {
          ...prev[reel.id],
          bookmarkedByMe: nextSaved,
          bookmarksCount: nextCount,
        },
      }));
      enqueueLatestAction(
        `reel:bookmark:${reel.id}`,
        () => reelsApi.setBookmark(reel.id, nextSaved),
        {
          onSuccess: (res) => {
            setOverrides((prev) => ({
              ...prev,
              [reel.id]: {
                ...prev[reel.id],
                bookmarkedByMe: res.bookmarked,
                bookmarksCount: res.bookmarksCount,
              },
            }));
            void qc.invalidateQueries({ queryKey: ["savedHub", "reels"] });
            showNotice(
              res.bookmarked
                ? "Saved to your collection."
                : "Removed from Saved.",
            );
          },
          onError: (err) => {
            setOverrides((prev) => ({
              ...prev,
              [reel.id]: {
                ...prev[reel.id],
                bookmarkedByMe: prevSaved,
                bookmarksCount: prevCount,
              },
            }));
            showNotice(extractApiError(err, "Could not update saved state."));
          },
        },
      );
    },
    [qc, showNotice],
  );

  const handleCycleSpeed = useCallback(() => {
    triggerLightHaptic();
    setPlaybackSpeed((curr) => {
      const idx = SPEED_STEPS.indexOf(curr as (typeof SPEED_STEPS)[number]);
      const next = SPEED_STEPS[(idx + 1) % SPEED_STEPS.length];
      showNotice(`Speed: ${next}x`, { durationMs: 1200 });
      return next;
    });
  }, [showNotice]);

  const handleFeedback = useCallback(
    async (reel: ReelItem, value: "INTERESTED" | "NOT_INTERESTED") => {
      const token = await getStoredToken();
      if (!token) {
        showNotice("Sign in from the Profile tab to customize your feed.");
        return;
      }
      setMenuReel(null);
      setFeedbackMap((prev) => ({ ...prev, [reel.id]: value }));
      if (value === "NOT_INTERESTED") {
        setHiddenReelIds((prev) => new Set(prev).add(reel.id));
        showNotice("We'll show fewer videos like this.", {
          undoLabel: "Undo",
          durationMs: 4200,
          onUndo: () => {
            setHiddenReelIds((prev) => {
              const next = new Set(prev);
              next.delete(reel.id);
              return next;
            });
            setFeedbackMap((prev) => ({ ...prev, [reel.id]: null }));
            void reelsApi.setFeedback(reel.id, "NONE").catch(() => {});
          },
        });
      } else {
        showNotice("Got it! We'll show more like this.");
      }
      try {
        await reelsApi.setFeedback(reel.id, value);
      } catch (err) {
        showNotice(extractApiError(err, "Could not save preference."));
      }
    },
    [showNotice],
  );

  const handleSubmitReelReport = useCallback(async () => {
    if (!reportReel || reportBusy) return;
    const token = await getStoredToken();
    if (!token) {
      showNotice("Sign in to report videos.");
      return;
    }
    setReportBusy(true);
    try {
      await communityApi.submitContentReport({
        targetType: "reel",
        targetId: reportReel.id,
        reason: reportReason,
        details: reportDetails.trim() || undefined,
      });
      setReportReel(null);
      setReportDetails("");
      setReportReason("SPAM");
      showNotice("Report submitted. Our team will review it.");
    } catch (err) {
      showNotice(extractApiError(err, "Could not submit report."));
    } finally {
      setReportBusy(false);
    }
  }, [reportBusy, reportDetails, reportReason, reportReel, showNotice]);

  const handleConfirmDeleteReel = useCallback(
    (reel: ReelItem) => {
      setMenuReel(null);
      Alert.alert(
        "Delete Skill Video",
        "Are you sure you want to permanently delete this video?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Delete",
            style: "destructive",
            onPress: () => {
              void reelsApi
                .deleteReel(reel.id)
                .then(() => {
                  setHiddenReelIds((prev) => new Set(prev).add(reel.id));
                  showNotice("Skill video deleted.");
                })
                .catch((err) => {
                  showNotice(extractApiError(err, "Could not delete video."));
                });
            },
          },
        ],
      );
    },
    [showNotice],
  );

  const handleSeekToFraction = useCallback(
    (reelId: string, frac: number) => {
      const clamped = Math.max(0, Math.min(1, frac));
      const dur = durationMsMap.current[reelId] || 0;
      const vRef = videoRefsMap.current[reelId];
      scrubbingRef.current = true;
      clearDelayedBuffering(reelId);
      setBufferingMap((prev) => (prev[reelId] ? { ...prev, [reelId]: false } : prev));
      if (scrubClearTimerRef.current) {
        clearTimeout(scrubClearTimerRef.current);
      }
      setProgressMap((prev) => ({ ...prev, [reelId]: clamped }));
      if (dur > 0 && vRef) {
        const targetMs = Math.round(dur * clamped);
        positionMsMap.current[reelId] = targetMs;
        if (!scrubSeekingRef.current) {
          scrubSeekingRef.current = true;
          void vRef
            .setPositionAsync(targetMs, {
              toleranceMillisBefore: 200,
              toleranceMillisAfter: 200,
            })
            .catch(() => {})
            .finally(() => {
              scrubSeekingRef.current = false;
            });
        }
      }
      scrubClearTimerRef.current = setTimeout(() => {
        scrubbingRef.current = false;
      }, 400);
    },
    [clearDelayedBuffering],
  );

  const handleStepFrame = useCallback(
    (reelId: string, deltaFrames: number) => {
      const vRef = videoRefsMap.current[reelId];
      const dur = durationMsMap.current[reelId] || 0;
      const cur = positionMsMap.current[reelId] || 0;
      const nextMs = Math.max(
        0,
        Math.min(
          dur > 0 ? dur : cur + 5000,
          Math.round(cur + deltaFrames * FRAME_STEP_SECONDS * 1000),
        ),
      );
      positionMsMap.current[reelId] = nextMs;
      if (dur > 0) {
        setProgressMap((prev) => ({ ...prev, [reelId]: nextMs / dur }));
      }
      // Suppress buffering spinner while stepping frames smoothly
      frameStepActiveRef.current = true;
      setBufferingMap((prev) => (prev[reelId] ? { ...prev, [reelId]: false } : prev));
      if (frameStepClearTimerRef.current) {
        clearTimeout(frameStepClearTimerRef.current);
      }
      if (vRef && !frameSeekingRef.current) {
        frameSeekingRef.current = true;
        void vRef
          .setPositionAsync(nextMs, {
            toleranceMillisBefore: 120,
            toleranceMillisAfter: 120,
          })
          .catch(() => {})
          .finally(() => {
            frameSeekingRef.current = false;
            frameStepClearTimerRef.current = setTimeout(() => {
              frameStepActiveRef.current = false;
            }, 220);
          });
      } else {
        frameStepClearTimerRef.current = setTimeout(() => {
          frameStepActiveRef.current = false;
        }, 220);
      }
      if (!frameHintShown) {
        setFrameHintShown(true);
        showNotice("Stepping nearest decodable frame (~30fps)", {
          durationMs: 2200,
        });
      }
    },
    [frameHintShown, showNotice],
  );

  const handleToggleFollow = useCallback(
    async (reel: ReelItem) => {
      const authorId = reel.authorUserId;
      if (!authorId || followBusyMap[authorId]) return;
      const token = await getStoredToken();
      if (!token) {
        showNotice("Sign in from the Profile tab to follow creators.");
        return;
      }
      triggerLightHaptic();
      setFollowBusyMap((prev) => ({ ...prev, [authorId]: true }));
      const prevFollowed = Boolean(reel.author?.isFollowedByMe);
      setOverrides((prev) => {
        const next = { ...prev };
        for (const r of reels) {
          if (r.authorUserId === authorId) {
            next[r.id] = { ...next[r.id], authorFollowed: !prevFollowed };
          }
        }
        return next;
      });
      try {
        const res = await communityApi.toggleFollowUser(authorId);
        const nowFollowed = res.followStatus === "ACCEPTED";
        setOverrides((prev) => {
          const next = { ...prev };
          for (const r of reels) {
            if (r.authorUserId === authorId) {
              next[r.id] = { ...next[r.id], authorFollowed: nowFollowed };
            }
          }
          return next;
        });
        showNotice(
          nowFollowed
            ? `Following ${reel.author?.username ? `@${reel.author.username}` : reel.author?.name || "creator"}.`
            : res.followStatus === "PENDING"
              ? "Follow request sent."
              : "Unfollowed creator.",
        );
      } catch (err) {
        setOverrides((prev) => {
          const next = { ...prev };
          for (const r of reels) {
            if (r.authorUserId === authorId) {
              next[r.id] = { ...next[r.id], authorFollowed: prevFollowed };
            }
          }
          return next;
        });
        showNotice(extractApiError(err, "Could not update follow status."));
      } finally {
        setFollowBusyMap((prev) => ({ ...prev, [authorId]: false }));
      }
    },
    [followBusyMap, reels, showNotice],
  );

  const handleDownload = useCallback(
    async (reel: ReelItem) => {
      if (downloadingId) return;
      if (reel.allowDownload === false && reel.authorUserId !== user?.id) {
        showNotice("Downloads are turned off by the creator.");
        return;
      }
      if (Platform.OS === "web") {
        showNotice("Use the web app download button to save on desktop.");
        return;
      }
      triggerLightHaptic();
      setDownloadingId(reel.id);
      setDownloadPct(0);
      showNotice("Preparing watermarked download...");
      try {
        const perm = await MediaLibrary.requestPermissionsAsync();
        if (!perm.granted) {
          showNotice("Storage permission is required to save videos.");
          return;
        }
        const token = await getStoredToken();
        const url = reelsApi.getDownloadUrl(reel.id);
        const safeName = `maxviu-skill-${reel.id.slice(-8)}-${Date.now()}.mp4`;
        const fileUri = `${FileSystem.cacheDirectory || ""}${safeName}`;
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;

        const resumable = FileSystem.createDownloadResumable(
          url,
          fileUri,
          { headers },
          (prog) => {
            if (prog.totalBytesExpectedToWrite > 0) {
              const pct = Math.min(
                100,
                Math.round(
                  (prog.totalBytesWritten / prog.totalBytesExpectedToWrite) *
                    100,
                ),
              );
              setDownloadPct(pct);
            }
          },
        );
        const result = await resumable.downloadAsync();
        if (!result || result.status !== 200) {
          if (result?.status === 403) {
            showNotice("Creator has disabled downloads for this Skill.");
          } else {
            showNotice("Download failed. Please try again.");
          }
          await FileSystem.deleteAsync(fileUri, { idempotent: true }).catch(
            () => {},
          );
          return;
        }
        await MediaLibrary.saveToLibraryAsync(result.uri);
        await FileSystem.deleteAsync(result.uri, { idempotent: true }).catch(
          () => {},
        );
        showNotice("Downloaded", { durationMs: 2200 });
      } catch (err) {
        showNotice(extractApiError(err, "Could not download video."));
      } finally {
        setDownloadingId(null);
        setDownloadPct(0);
      }
    },
    [downloadingId, showNotice, user?.id],
  );

  const handleOpenCreatorProfile = useCallback((reel: ReelItem) => {
    const uid = reel.authorUserId || reel.author?.id;
    if (!uid) return;
    triggerLightHaptic();
    router.push(`/users/${encodeURIComponent(uid)}` as never);
  }, []);

  const handleAddReelToHuddle = useCallback(
    (reel: ReelItem) => {
      if (!user) {
        showNotice("Sign in from the Profile tab to share to your Huddle.");
        return;
      }
      const mediaUrl = resolveApiMediaUrl(
        reel.playbackUrl || reel.dataSaverUrl,
      );
      if (!mediaUrl) {
        showNotice("Video preview unavailable.");
        return;
      }
      setShareReel(null);
      setHuddleSource({
        mediaType: "video",
        mediaUrl,
        thumbnailUrl: resolveApiMediaUrl(reel.thumbnailUrl) || "",
        caption: reel.caption || "",
        sportType: reel.sportType || "",
        durationSeconds: reel.durationSeconds ?? null,
        creatorUserId: reel.authorUserId,
        creatorName: reel.author?.name || "Athlete",
        creatorUsername: reel.author?.username || "",
        creatorAvatarUrl: reel.author?.avatarUrl || "",
      });
    },
    [showNotice, user],
  );

  const handleOpenVideo = useCallback(
    (reel: ReelItem) => {
      const videoUrl = resolveApiMediaUrl(
        reel.playbackUrl || reel.dataSaverUrl,
      );
      if (/^https?:\/\//i.test(videoUrl)) {
        setActiveVideo({
          url: videoUrl,
          posterUrl: resolveApiMediaUrl(reel.thumbnailUrl) || undefined,
          title: reel.caption || `${reel.sportType} Reel`,
        });
      } else {
        showNotice("Video link is unavailable for this reel.");
      }
    },
    [showNotice],
  );

  const handleShareRecorded = useCallback(async (reelId: string) => {
    const nextShares = await reelsApi.recordShare(reelId);
    if (nextShares !== null) {
      setOverrides((prev) => ({
        ...prev,
        [reelId]: { ...prev[reelId], sharesCount: nextShares },
      }));
    }
  }, []);

  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 50 }).current;
  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: Array<{ index: number | null }> }) => {
      if (
        viewableItems.length > 0 &&
        typeof viewableItems[0].index === "number"
      ) {
        setActiveIndex(viewableItems[0].index);
      }
    },
  ).current;

  const hasTargetReel = Boolean(
    requestedReelId && reels.some((r) => r.id === requestedReelId),
  );
  const deepLinkTargetHidden = Boolean(
    requestedReelId && hiddenReelIds.has(requestedReelId),
  );
  const deepLinkTargetPending = Boolean(
    standalone &&
      requestedReelId &&
      deepLinkReelQuery.isPending &&
      !hasTargetReel &&
      !deepLinkTargetHidden,
  );
  const authorMismatchError = isAuthorMismatch
    ? tr(
        "This skill video does not belong to the requested creator profile.",
        "यह स्किल वीडियो अनुरोधित क्रिएटर प्रोफ़ाइल से संबंधित नहीं है।",
      )
    : null;
  const deepLinkTargetError =
    authorMismatchError ||
    (standalone &&
    requestedReelId &&
    deepLinkReelQuery.isError &&
    !hasTargetReel &&
    !deepLinkTargetHidden
      ? extractApiError(
          deepLinkReelQuery.error,
          "This skill video is unavailable.",
        )
      : null);

  const isLoading =
    !isAuthorMismatch &&
    (deepLinkTargetPending || (feedQuery.isPending && reels.length === 0));
  const errorMessage =
    deepLinkTargetError ||
    (feedQuery.isError && reels.length === 0
      ? extractApiError(feedQuery.error, "Could not load reels.")
      : null);

  const scopedAuthorLabel = useMemo(() => {
    if (!scopedAuthorId) return "";
    const first = reels[0];
    if (first?.author?.username) return `@${first.author.username}`;
    if (first?.author?.name) return first.author.name;
    return tr("Skills", "स्किल्स");
  }, [reels, scopedAuthorId, tr]);

  const activeShareReel = useMemo(() => {
    if (!shareReel) return null;
    return reels.find((r) => r.id === shareReel.id) || shareReel;
  }, [reels, shareReel]);

  const sharePayload: ShareToChatPayload | null = useMemo(() => {
    if (!activeShareReel) return null;
    const shareUrl = resolveApiMediaUrl(
      activeShareReel.playbackUrl || activeShareReel.dataSaverUrl,
    );
    const authorHandle = activeShareReel.author?.username
      ? `@${activeShareReel.author.username}`
      : activeShareReel.author?.name || "Athlete";
    return {
      messageType: "text",
      title:
        activeShareReel.caption ||
        `${activeShareReel.sportType || "Skill"} by ${authorHandle}`,
      subtitle: `${authorHandle} · MAXVIU Skills`,
      shareUrl,
      textFallback: `${activeShareReel.caption || `${activeShareReel.sportType || "Skill"} highlight`} · ${authorHandle}`,
    };
  }, [activeShareReel]);

  const renderReel = ({ item, index }: { item: ReelItem; index: number }) => {
    const thumb = resolveApiMediaUrl(item.thumbnailUrl);
    const chosenRaw =
      dataSaver && item.dataSaverUrl
        ? item.dataSaverUrl
        : item.playbackUrl || item.dataSaverUrl;
    const videoUrl = resolveApiMediaUrl(chosenRaw);
    const isDirectVideo =
      Boolean(videoUrl) &&
      /^https?:\/\//i.test(videoUrl) &&
      !/youtube\.com|youtu\.be/i.test(videoUrl);
    const isAnyOverlayOpen = Boolean(
      activeVideo || huddleSource || commentsReel || shareReel || menuReel || reportReel || filterOpen,
    );
    const isActiveSlide =
      index === activeIndex &&
      !activeVideo &&
      !huddleSource &&
      isReelsFocused;
    const isNearbySlide =
      Math.abs(index - activeIndex) <= 1 &&
      !activeVideo &&
      !huddleSource &&
      isReelsFocused;
    const isPaused = Boolean(pausedMap[item.id]);
    const isBuffering = Boolean(bufferingMap[item.id]);
    const hasVideoError = Boolean(videoErrMap[item.id]);
    const hideAllOverlays = cleanViewActive && isActiveSlide;
    const isSaved = Boolean(item.bookmarkedByMe);
    const isOwnReel = Boolean(user?.id && item.authorUserId === user.id);
    const isFollowing = Boolean(item.author?.isFollowedByMe);
    const isFollowBusy = Boolean(followBusyMap[item.authorUserId]);
    const captionExpanded = Boolean(expandedCaptions[item.id]);
    const progress = progressMap[item.id] ?? 0;
    const cardHeight = stageHeight > 0 ? stageHeight : 560;
    const authorLabel = item.author?.username
      ? `@${item.author.username}`
      : item.author?.name || "Athlete";
    const effectiveRate =
      holdIndicator === "forward-2x" ? 2 : playbackSpeed;

    const handleStagePress = (e: GestureResponderEvent) => {
      if (holdActiveRef.current) return;
      const now = Date.now();
      const tapX = e.nativeEvent?.locationX ?? screenWidth / 2;
      const tapY = e.nativeEvent?.locationY ?? cardHeight / 2;

      if (
        lastReelTapRef.current.id === item.id &&
        now - lastReelTapRef.current.time < 280
      ) {
        if (singleTapTimerRef.current) clearTimeout(singleTapTimerRef.current);
        lastReelTapRef.current = { id: "", time: 0 };
        triggerLightHaptic();
        triggerHeartBurstAt(item.id, tapX, tapY);
        // Double-tap is LIKE ONLY (never unlikes)
        void applyDesiredLike(item, true);
        return;
      }

      lastReelTapRef.current = { id: item.id, time: now };
      if (singleTapTimerRef.current) clearTimeout(singleTapTimerRef.current);
      singleTapTimerRef.current = setTimeout(() => {
        if (isDirectVideo) {
          setPausedMap((prev) => {
            const nextPaused = !prev[item.id];
            if (!nextPaused) {
              // Reset dragged -1F / +1F position once video resumes
              resetFrameBtnPosition();
            }
            return { ...prev, [item.id]: nextPaused };
          });
        } else {
          handleOpenVideo(item);
        }
      }, 240);
    };

    const handleStageLongPress = (e: GestureResponderEvent) => {
      if (!isDirectVideo) return;
      const x = e.nativeEvent?.locationX ?? screenWidth / 2;
      const ratio = x / Math.max(1, screenWidth);
      const isCenterZone = ratio >= 0.33 && ratio <= 0.66;
      // Disable tap-and-hold -2x / 2x speed zones while paused; allow center hold for three-dot menu
      if (isPaused && !isCenterZone) return;
      if (isCenterZone) {
        holdActiveRef.current = true;
        triggerLightHaptic();
        setMenuReel(item);
        return;
      }
      holdActiveRef.current = true;
      triggerLightHaptic();
      if (ratio > 0.66) {
        holdIndicatorRef.current = "forward-2x";
        setHoldIndicator("forward-2x");
        return;
      }
      // Left zone: smooth 2x backward rewind-seek with coalesced seeks & no spinner
      holdIndicatorRef.current = "rewind-2x";
      setHoldIndicator("rewind-2x");
      setBufferingMap((prev) => (prev[item.id] ? { ...prev, [item.id]: false } : prev));
      if (rewindTimerRef.current) clearInterval(rewindTimerRef.current);
      rewindSeekingRef.current = false;
      rewindTimerRef.current = setInterval(() => {
        const vRef = videoRefsMap.current[item.id];
        const dur = durationMsMap.current[item.id] || 0;
        const cur = positionMsMap.current[item.id] || 0;
        const nextMs = Math.max(0, cur - 260);
        positionMsMap.current[item.id] = nextMs;
        if (dur > 0) {
          setProgressMap((prev) => ({ ...prev, [item.id]: nextMs / dur }));
        }
        if (vRef && !rewindSeekingRef.current) {
          rewindSeekingRef.current = true;
          void vRef
            .setPositionAsync(nextMs, {
              toleranceMillisBefore: 350,
              toleranceMillisAfter: 350,
            })
            .catch(() => {})
            .finally(() => {
              rewindSeekingRef.current = false;
            });
        }
        if (nextMs <= 0) {
          stopHoldGesture();
        }
      }, 130);
    };

    const handlePlaybackStatus = (status: AVPlaybackStatus) => {
      if (!status.isLoaded || !isActiveSlide) return;
      const dur = status.durationMillis || 0;
      const pos = status.positionMillis || 0;
      if (dur > 0) durationMsMap.current[item.id] = dur;
      if (holdIndicatorRef.current !== "rewind-2x" && !frameStepActiveRef.current) {
        positionMsMap.current[item.id] = pos;
      }
      if (dur > 0 && holdIndicatorRef.current !== "rewind-2x") {
        const now = Date.now();
        if (now - lastProgressPushRef.current >= 120) {
          lastProgressPushRef.current = now;
          const pct = Math.max(0, Math.min(1, pos / dur));
          setProgressMap((prev) => ({ ...prev, [item.id]: pct }));
        }
      }
      if (status.didJustFinish && autoScroll && !isAnyOverlayOpen && appActive) {
        const nextIdx = index + 1;
        if (nextIdx < reels.length) {
          setActiveIndex(nextIdx);
          flatListRef.current?.scrollToIndex({ index: nextIdx, animated: true });
        }
      }
      const suppressBuffering =
        holdIndicatorRef.current === "rewind-2x" ||
        frameStepActiveRef.current ||
        scrubbingRef.current ||
        isPaused;
      if (!suppressBuffering && status.isBuffering && videoReadyMapRef.current[item.id]) {
        scheduleDelayedBuffering(item.id, 650);
      } else if (!status.isBuffering || suppressBuffering) {
        clearDelayedBuffering(item.id);
        if (bufferingMap[item.id]) {
          setBufferingMap((prev) => ({ ...prev, [item.id]: false }));
        }
      }
    };

    const renderRichCaptionTokens = (text: string) => {
      const parts = text.split(/([@#][a-zA-Z0-9._]+)/g);
      return parts.map((part, idx) => {
        if (part.startsWith("@") && part.length > 1) {
          return (
            <Text
              key={`${part}-${idx}`}
              style={styles.captionTokenHighlight}
              onPress={() => {
                triggerLightHaptic();
                handleOpenCreatorProfile(item);
              }}
            >
              {part}
            </Text>
          );
        }
        if (part.startsWith("#") && part.length > 1) {
          return (
            <Text
              key={`${part}-${idx}`}
              style={styles.captionTokenHighlight}
              onPress={() => {
                triggerLightHaptic();
                showNotice(`${part}`, { durationMs: 1400 });
              }}
            >
              {part}
            </Text>
          );
        }
        return <Text key={`t-${idx}`}>{part}</Text>;
      });
    };

    return (
      <View style={[styles.reelSlide, { height: cardHeight }]}>
        {/* Keep crisp poster mounted underneath so switching slides never flashes or jumps */}
        {thumb ? (
          <CachedImage
            uri={thumb}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
        ) : (
          <View style={[StyleSheet.absoluteFill, styles.fallbackBg]}>
            <Film size={44} color={COLORS.textMuted} />
          </View>
        )}

        {/* Pre-mount adjacent reels (prev/active/next) for instant zero-loader scroll */}
        {isDirectVideo && isNearbySlide && muteReady && !hasVideoError ? (
          <Video
            ref={(ref) => {
              videoRefsMap.current[item.id] = ref;
            }}
            source={{ uri: videoUrl }}
            style={StyleSheet.absoluteFill}
            resizeMode={ResizeMode.COVER}
            isLooping={!autoScroll}
            isMuted={muted}
            rate={effectiveRate}
            shouldCorrectPitch
            shouldPlay={isActiveSlide && !isPaused && appActive && isReelsFocused}
            progressUpdateIntervalMillis={140}
            onPlaybackStatusUpdate={handlePlaybackStatus}
            onReadyForDisplay={() => {
              videoReadyMapRef.current[item.id] = true;
              clearDelayedBuffering(item.id);
              setBufferingMap((prev) => (prev[item.id] ? { ...prev, [item.id]: false } : prev));
            }}
            onError={() => {
              clearDelayedBuffering(item.id);
              setBufferingMap((prev) => ({ ...prev, [item.id]: false }));
              if (isActiveSlide) {
                setVideoErrMap((prev) => ({ ...prev, [item.id]: true }));
              }
            }}
          />
        ) : null}

        {/* Buffering Spinner (delayed, never on scroll mount / scrub / rewind / frame-step / clean-view) */}
        {isDirectVideo &&
        isActiveSlide &&
        isBuffering &&
        !hasVideoError &&
        !hideAllOverlays &&
        holdIndicator !== "rewind-2x" &&
        !frameStepActiveRef.current &&
        !scrubbingRef.current ? (
          <View pointerEvents="none" style={styles.centerOverlay}>
            <ActivityIndicator size="large" color={COLORS.brand} />
          </View>
        ) : null}

        {/* Retry Chip on Failed Reel */}
        {hasVideoError ? (
          <Pressable
            onPress={() => {
              triggerLightHaptic();
              setVideoErrMap((prev) => ({ ...prev, [item.id]: false }));
              setBufferingMap((prev) => ({ ...prev, [item.id]: true }));
            }}
            style={[styles.centerOverlay, { zIndex: 7 }]}
            accessibilityLabel={tr("Retry reel video", "रील फिर से चलाएं")}
          >
            <View style={styles.retryVideoPill}>
              <RefreshCw size={15} color={COLORS.white} />
              <Text style={styles.retryVideoText}>
                {tr("Tap to retry", "पुनः प्रयास करें")}
              </Text>
            </View>
          </Pressable>
        ) : (
          /* Single-tap Pause/Play, Double-tap Like-only, Hold Zones (disabled when paused) */
          <Pressable
            onPress={handleStagePress}
            onLongPress={handleStageLongPress}
            delayLongPress={260}
            onPressOut={stopHoldGesture}
            style={styles.touchStage}
            accessibilityLabel={
              isDirectVideo
                ? "Tap to pause, double tap to like, hold left or right to scrub"
                : "Play reel video"
            }
          >
            {!isDirectVideo ? (
              <View style={styles.playCircle}>
                <Play
                  size={28}
                  color={COLORS.white}
                  fill={COLORS.white}
                  style={{ marginLeft: 3 }}
                />
              </View>
            ) : null}
          </Pressable>
        )}

        {/* Grouped Draggable -1F / Play / +1F Controls (shown when paused; all move together, reset on resume) */}
        {isDirectVideo && isPaused && !hasVideoError && isActiveSlide ? (
          <Animated.View
            {...frameBtnPanResponder.panHandlers}
            style={[
              styles.pausedControlsFloating,
              {
                transform: frameBtnPan.getTranslateTransform(),
              },
            ]}
          >
            <Pressable
              onPress={() => handleStepFrame(item.id, -1)}
              style={({ pressed }) => [
                styles.frameStepBtn,
                pressed && styles.frameStepBtnPressed,
              ]}
              hitSlop={6}
              accessibilityLabel="Step back one frame"
            >
              <ChevronLeft size={15} color={COLORS.white} />
              <Text style={styles.frameStepText}>-1F</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                triggerLightHaptic();
                resetFrameBtnPosition();
                setDraggingFrameBtns(false);
                pager?.setSwipeLock("reels-frame-drag", false);
                setPausedMap((prev) => ({ ...prev, [item.id]: false }));
              }}
              style={({ pressed }) => [
                styles.playStepBtn,
                pressed && styles.playStepBtnPressed,
              ]}
              hitSlop={6}
              accessibilityLabel="Resume video playback"
            >
              <Play
                size={28}
                color={COLORS.white}
                fill={COLORS.white}
                style={{ marginLeft: 3 }}
              />
            </Pressable>
            <Pressable
              onPress={() => handleStepFrame(item.id, 1)}
              style={({ pressed }) => [
                styles.frameStepBtn,
                pressed && styles.frameStepBtnPressed,
              ]}
              hitSlop={6}
              accessibilityLabel="Step forward one frame"
            >
              <Text style={styles.frameStepText}>+1F</Text>
              <ChevronRight size={15} color={COLORS.white} />
            </Pressable>
          </Animated.View>
        ) : null}

        {/* Temporary Hold Speed / Rewind Chip */}
        {holdIndicator && isActiveSlide ? (
          <View pointerEvents="none" style={styles.holdChip}>
            {holdIndicator === "forward-2x" ? (
              <>
                <FastForward size={13} color={COLORS.white} />
                <Text style={styles.holdChipText}>2x Speed</Text>
              </>
            ) : (
              <>
                <Rewind size={13} color={COLORS.white} />
                <Text style={styles.holdChipText}>2x Rewind</Text>
              </>
            )}
          </View>
        ) : null}

        {/* Double-Tap Heart Burst exactly at tap coordinates */}
        {burstState && burstState.reelId === item.id ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.tapBurst,
              {
                left: burstState.x - 44,
                top: burstState.y - 44,
                opacity: burstOpacity,
                transform: [{ scale: burstScale }],
              },
            ]}
          >
            <Image
              source={require("../../assets/neon-heart-burst.png")}
              style={{ width: 88, height: 88 }}
              resizeMode="contain"
            />
          </Animated.View>
        ) : null}

        {/* Audio Mute / Unmute Toggle */}
        {isDirectVideo && !hideAllOverlays ? (
          <Pressable
            onPress={toggleMutedPersisted}
            style={styles.muteBtn}
            hitSlop={8}
            accessibilityLabel={muted ? "Unmute reel" : "Mute reel"}
          >
            {muted ? (
              <VolumeX size={18} color={COLORS.white} />
            ) : (
              <Volume2 size={18} color={COLORS.white} />
            )}
          </Pressable>
        ) : null}

        {/* Small Pause Chip */}
        {isDirectVideo && isPaused && !hideAllOverlays ? (
          <View pointerEvents="none" style={styles.pausedChip}>
            <Pause size={12} color={COLORS.white} />
            <Text style={styles.pausedChipText}>Paused</Text>
          </View>
        ) : null}

        {/* Expanded Description Overlay: fixed username header at top, maxHeight 70%, scrollable body below */}
        {captionExpanded && !hideAllOverlays && item.caption ? (
          <Pressable
            onPress={() =>
              setExpandedCaptions((prev) => ({ ...prev, [item.id]: false }))
            }
            style={styles.fullDescBackdrop}
          >
            <Pressable
              onPress={(e) => e.stopPropagation()}
              style={styles.fullDescCard}
            >
              <View style={styles.fullDescHeader}>
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    handleOpenCreatorProfile(item);
                  }}
                  style={styles.fullDescUsernameWrap}
                >
                  <Text style={styles.fullDescUsername} numberOfLines={1}>
                    {authorLabel}
                  </Text>
                  {item.author?.isVerifiedPlayer ? (
                    <ShieldCheck size={14} color={COLORS.brand} />
                  ) : null}
                </Pressable>
                <Pressable
                  onPress={() =>
                    setExpandedCaptions((prev) => ({ ...prev, [item.id]: false }))
                  }
                  hitSlop={10}
                >
                  <Text style={styles.fullDescClose}>{tr("Close", "बंद करें")}</Text>
                </Pressable>
              </View>
              <ScrollView
                nestedScrollEnabled
                showsVerticalScrollIndicator={false}
                style={styles.fullDescScroll}
                contentContainerStyle={styles.fullDescScrollContent}
              >
                <Text style={styles.fullDescText}>
                  {renderRichCaptionTokens(item.caption)}
                </Text>
              </ScrollView>
            </Pressable>
          </Pressable>
        ) : null}

        {/* Bottom Creator Info + Right Action Rail */}
        {!hideAllOverlays ? (
        <View style={styles.bottomRow}>
          <View style={styles.authorBlock}>
            <View style={styles.authorLine}>
              <Pressable
                onPress={() => handleOpenCreatorProfile(item)}
                style={styles.authorProfileTap}
                accessibilityLabel={`Open ${authorLabel} profile`}
              >
                <TeamAvatar
                  name={item.author?.name || "Athlete"}
                  logoUrl={item.author?.avatarUrl}
                  size={36}
                />
                <View style={styles.authorNameWrap}>
                  <View style={styles.authorTitleLine}>
                    <Text style={styles.authorName} numberOfLines={1}>
                      {authorLabel}
                    </Text>
                    {item.author?.isVerifiedPlayer ? (
                      <ShieldCheck size={14} color={COLORS.brand} />
                    ) : null}
                  </View>
                  <Text style={styles.authorSub} numberOfLines={1}>
                    {[item.sportType, item.skillTag]
                      .filter(Boolean)
                      .join(" · ") || "Skill"}
                  </Text>
                </View>
              </Pressable>

              {!isOwnReel && item.authorUserId ? (
                <Pressable
                  disabled={isFollowBusy}
                  onPress={() => void handleToggleFollow(item)}
                  style={[
                    styles.followPill,
                    isFollowing && styles.followPillActive,
                  ]}
                  hitSlop={6}
                >
                  <Text style={styles.followPillText}>
                    {isFollowBusy
                      ? "…"
                      : isFollowing
                        ? tr("Following", "फ़ॉलो किया")
                        : tr("Follow", "फ़ॉलो")}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {item.caption && !captionExpanded ? (
              <Pressable
                onPress={() => {
                  if (item.caption.length > 36) {
                    setExpandedCaptions((prev) => ({
                      ...prev,
                      [item.id]: true,
                    }));
                  }
                }}
              >
                <Text style={styles.caption} numberOfLines={1}>
                  {item.caption}
                </Text>
                {item.caption.length > 36 ? (
                  <Text style={styles.captionMoreLink}>
                    {tr("more", "और")}
                  </Text>
                ) : null}
              </Pressable>
            ) : null}

            <Text style={styles.viewsText}>
              {formatCompactCount(item.viewsCount)} views
              {item.durationSeconds
                ? ` · ${Math.round(item.durationSeconds)}s`
                : ""}
            </Text>
          </View>

          {/* Exact Action Order: 1. Like, 2. Comment, 3. Share (Post Send icon), 4. Slow Motion (icon-only), 5. Save (+ unique count), 6. Three-Dot Menu */}
          <View style={styles.actionRail}>
            <Pressable
              onPress={() => void handleToggleLike(item)}
              style={styles.railBtn}
              hitSlop={6}
              accessibilityLabel="Like reel"
            >
              <Heart
                size={27}
                color={item.likedByMe ? COLORS.live : COLORS.white}
                fill={item.likedByMe ? COLORS.live : "transparent"}
              />
              <Text style={styles.railCount}>
                {formatCompactCount(item.likesCount)}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setCommentsReel(item)}
              style={styles.railBtn}
              hitSlop={6}
              accessibilityLabel="Open comments"
            >
              <MessageCircle size={26} color={COLORS.white} />
              <Text style={styles.railCount}>
                {formatCompactCount(item.commentsCount)}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                triggerLightHaptic();
                setShareReel(item);
              }}
              style={styles.railBtn}
              hitSlop={6}
              accessibilityLabel="Share reel"
            >
              <Send size={24} color={COLORS.white} />
              <Text style={styles.railCount}>
                {formatCompactCount(item.sharesCount)}
              </Text>
            </Pressable>

            {isDirectVideo ? (
              <Pressable
                onPress={handleCycleSpeed}
                style={styles.railBtn}
                hitSlop={6}
                accessibilityLabel="Cycle playback speed"
              >
                <Gauge
                  size={23}
                  color={playbackSpeed !== 1 ? COLORS.brand : COLORS.white}
                />
                {playbackSpeed !== 1 ? (
                  <Text style={[styles.railCount, { color: COLORS.brand }]}>
                    {playbackSpeed}x
                  </Text>
                ) : null}
              </Pressable>
            ) : null}

            <Pressable
              onPress={() => void handleToggleSave(item)}
              style={styles.railBtn}
              hitSlop={6}
              accessibilityLabel={isSaved ? "Remove from saved" : "Save reel"}
            >
              <Bookmark
                size={24}
                color={isSaved ? COLORS.brand : COLORS.white}
                fill={isSaved ? COLORS.brand : "transparent"}
              />
              <Text style={styles.railCount}>
                {formatCompactCount(item.bookmarksCount || 0)}
              </Text>
            </Pressable>

            {/* Exit Full Screen icon directly below Save — visible ONLY when fullscreen is active */}
            {isFullscreen ? (
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  setIsFullscreen(false);
                }}
                style={styles.exitFullscreenRailBtn}
                hitSlop={6}
                accessibilityLabel="Exit full screen"
              >
                <Minimize2 size={20} color={COLORS.white} />
              </Pressable>
            ) : null}

            <Pressable
              onPress={() => {
                triggerLightHaptic();
                setMenuReel(item);
              }}
              style={styles.railBtn}
              hitSlop={6}
              accessibilityLabel="More options"
            >
              <MoreHorizontal size={24} color={COLORS.white} />
            </Pressable>
          </View>
        </View>
        ) : null}

        {/* Interactive Tap/Drag-to-Seek Progress Bar (isolated from video taps, hidden during clean view) */}
        {!hideAllOverlays ? (
        <View
          onLayout={(e) => {
            seekBarWidthRef.current = Math.max(1, e.nativeEvent.layout.width);
          }}
          onStartShouldSetResponder={() => isDirectVideo}
          onMoveShouldSetResponder={() => isDirectVideo}
          onResponderGrant={(e) => {
            const x = e.nativeEvent.locationX || 0;
            handleSeekToFraction(item.id, x / seekBarWidthRef.current);
          }}
          onResponderMove={(e) => {
            const x = e.nativeEvent.locationX || 0;
            handleSeekToFraction(item.id, x / seekBarWidthRef.current);
          }}
          onResponderRelease={() => {
            if (scrubClearTimerRef.current) clearTimeout(scrubClearTimerRef.current);
            scrubClearTimerRef.current = setTimeout(() => {
              scrubbingRef.current = false;
            }, 350);
          }}
          onResponderTerminate={() => {
            if (scrubClearTimerRef.current) clearTimeout(scrubClearTimerRef.current);
            scrubClearTimerRef.current = setTimeout(() => {
              scrubbingRef.current = false;
            }, 350);
          }}
          style={styles.progressTouchWrap}
        >
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.round(Math.max(0, Math.min(1, progress)) * 100)}%`,
                  backgroundColor: COLORS.brand,
                },
              ]}
            />
          </View>
        </View>
        ) : null}
      </View>
    );
  };

  return (
    <SafeAreaView
      style={styles.container}
      edges={isFullscreen ? [] : ["top"]}
    >
      <SwipeTabWrapper currentTab="skills" enabled={!standalone}>
        {/* Top Overlay Header — hidden smoothly during center tap-and-hold clean view or Full Screen */}
        {!isFullscreen ? (
        <View style={[styles.topBar, cleanViewActive && { opacity: 0 }]}>
          {standalone ? (
            <Pressable
              onPress={handleStandaloneBack}
              style={styles.standaloneBackBtn}
              hitSlop={8}
              accessibilityLabel="Go back"
            >
              <ArrowLeft size={20} color={COLORS.white} />
            </Pressable>
          ) : null}
          {scopedAuthorId ? (
            <View style={{ flex: 1, justifyContent: "center" }}>
              <Text style={styles.standaloneHeaderTitle} numberOfLines={1}>
                {scopedAuthorLabel}
              </Text>
            </View>
          ) : (
            <>
              <View style={styles.modeTabs}>
                {(
                  [
                    { key: "for-you", label: tr("For You", "आपके लिए") },
                    { key: "verified", label: tr("Verified", "सत्यापित") },
                    { key: "following", label: tr("Following", "फ़ॉलोइंग") },
                  ] as const
                ).map((tab) => {
                  const active = feedMode === tab.key;
                  return (
                    <Pressable
                      key={tab.key}
                      onPress={() => {
                        setFeedMode(tab.key);
                        setActiveIndex(0);
                      }}
                      style={[styles.modeBtn, active && styles.modeBtnActive]}
                    >
                      <Text
                        style={[styles.modeText, active && styles.modeTextActive]}
                      >
                        {tab.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Pressable
                onPress={() => {
                  setDraftFilters(appliedFilters);
                  setFilterOpen(true);
                }}
                style={[
                  styles.filterBtn,
                  activeFilterCount > 0 && styles.filterBtnActive,
                ]}
                accessibilityLabel="Filter reels"
              >
                <SlidersHorizontal
                  size={17}
                  color={
                    activeFilterCount > 0 ? COLORS.white : COLORS.textPrimary
                  }
                />
              </Pressable>
            </>
          )}
        </View>
        ) : null}

        {/* Top Download Progress Bar */}
        {downloadingId ? (
          <View pointerEvents="none" style={styles.downloadTopBanner}>
            <View style={styles.downloadTopRow}>
              <Text style={styles.downloadTopText}>
                {tr("Downloading...", "डाउनलोड हो रहा है...")}{" "}
                {downloadPct > 0 ? `${downloadPct}%` : ""}
              </Text>
            </View>
            <View style={styles.downloadTopTrack}>
              <View
                style={[
                  styles.downloadTopFill,
                  { width: `${downloadPct > 0 ? downloadPct : 18}%` },
                ]}
              />
            </View>
          </View>
        ) : null}

        {/* Full-height Paged Stage */}
        <View
          style={styles.stage}
          onLayout={(e) => {
            const h = Math.round(e.nativeEvent.layout.height);
            if (h > 0 && (stageHeight === 0 || Math.abs(h - stageHeight) > 4)) {
              setStageHeight(h);
            }
          }}
        >
          {!scopedAuthorId && feedMode === "following" && !signedIn ? (
            <View style={styles.centerBox}>
              <Film size={28} color={COLORS.brand} />
              <Text style={styles.emptyTitle}>
                {tr(
                  "Sign in to view Following",
                  "फ़ॉलोइंग देखने के लिए साइन इन करें",
                )}
              </Text>
              <Text style={styles.emptyDesc}>
                {tr(
                  "Switch to For You or Verified to browse reels publicly.",
                  "पब्लिक रील्स देखने के लिए आपके लिए या सत्यापित पर जाएं।",
                )}
              </Text>
            </View>
          ) : isLoading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="small" color={COLORS.brand} />
              <Text style={styles.emptyDesc}>
                {tr("Loading reels...", "रील्स लोड हो रही हैं...")}
              </Text>
            </View>
          ) : errorMessage ? (
            <View style={styles.centerBox}>
              <AlertCircle size={24} color={COLORS.live} />
              <Text style={styles.emptyTitle}>
                {deepLinkTargetError
                  ? tr("Video unavailable", "वीडियो उपलब्ध नहीं है")
                  : tr("Couldn't load reels", "रील्स लोड नहीं हो सकीं")}
              </Text>
              <Text style={styles.emptyDesc}>{errorMessage}</Text>
              <View style={{ flexDirection: "row", gap: 10 }}>
                {standalone ? (
                  <Pressable
                    onPress={handleStandaloneBack}
                    style={[
                      styles.retryBtn,
                      {
                        backgroundColor: "rgba(255,255,255,0.14)",
                        borderWidth: 1,
                        borderColor: "rgba(255,255,255,0.22)",
                      },
                    ]}
                  >
                    <ArrowLeft size={14} color={COLORS.white} />
                    <Text style={styles.retryBtnText}>
                      {tr("Go Back", "वापस जाएं")}
                    </Text>
                  </Pressable>
                ) : null}
                {!isAuthorMismatch ? (
                  <Pressable
                    onPress={() => {
                      if (deepLinkTargetError) {
                        void deepLinkReelQuery.refetch();
                      }
                      void feedQuery.refetch();
                    }}
                    style={styles.retryBtn}
                  >
                    <RefreshCw size={14} color={COLORS.white} />
                    <Text style={styles.retryBtnText}>
                      {tr("Retry", "पुनः प्रयास करें")}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : reels.length === 0 ? (
            <View style={styles.centerBox}>
              <Film size={26} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>
                {tr("No reels found", "कोई रील नहीं मिली")}
              </Text>
              <Text style={styles.emptyDesc}>
                {standalone
                  ? tr(
                      "This creator doesn't have any visible skill videos right now.",
                      "इस क्रिएटर के पास अभी कोई दृश्यमान स्किल वीडियो नहीं है।",
                    )
                  : activeFilterCount === 0
                    ? tr(
                        "Pull down to refresh for newly uploaded clips.",
                        "नई अपलोड की गई क्लिप्स के लिए नीचे खींचकर रिफ्रेश करें।",
                      )
                    : tr(
                        "No reels match your current filters.",
                        "आपके फ़िल्टर से कोई रील मेल नहीं खाती।",
                      )}
              </Text>
              {standalone ? (
                <Pressable
                  onPress={handleStandaloneBack}
                  style={styles.retryBtn}
                >
                  <ArrowLeft size={14} color={COLORS.white} />
                  <Text style={styles.retryBtnText}>
                    {tr("Go Back", "वापस जाएं")}
                  </Text>
                </Pressable>
              ) : activeFilterCount > 0 ? (
                <Pressable
                  onPress={() => {
                    setAppliedFilters(DEFAULT_FILTERS);
                    setActiveIndex(0);
                  }}
                  style={styles.retryBtn}
                >
                  <Text style={styles.retryBtnText}>
                    {tr("Reset Filters", "फ़िल्टर रीसेट करें")}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : (
            <FlatList
              ref={flatListRef}
              data={reels}
              keyExtractor={(item) => item.id}
              renderItem={renderReel}
              snapToInterval={stageHeight > 0 ? stageHeight : 560}
              snapToAlignment="start"
              disableIntervalMomentum
              nestedScrollEnabled
              scrollEnabled={!draggingFrameBtns}
              showsVerticalScrollIndicator={false}
              decelerationRate="fast"
              windowSize={5}
              initialNumToRender={3}
              maxToRenderPerBatch={3}
              removeClippedSubviews={false}
              onScrollBeginDrag={lockPagerForVerticalDrag}
              onScrollEndDrag={releasePagerLock}
              onMomentumScrollEnd={(e) => {
                releasePagerLock();
                const h = stageHeight > 0 ? stageHeight : 560;
                const y = e.nativeEvent?.contentOffset?.y ?? 0;
                const nextIdx = Math.max(
                  0,
                  Math.min(reels.length - 1, Math.round(y / h)),
                );
                if (nextIdx !== activeIndex) {
                  setActiveIndex(nextIdx);
                }
              }}
              getItemLayout={(_, index) => {
                const h = stageHeight > 0 ? stageHeight : 560;
                return { length: h, offset: h * index, index };
              }}
              onViewableItemsChanged={onViewableItemsChanged}
              viewabilityConfig={viewabilityConfig}
              onEndReached={() => {
                if (feedQuery.hasNextPage && !feedQuery.isFetchingNextPage) {
                  void feedQuery.fetchNextPage();
                }
              }}
              onEndReachedThreshold={0.4}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  tintColor={COLORS.brand}
                  colors={[COLORS.brand]}
                />
              }
            />
          )}
        </View>

        {/* Comments Bottom Sheet */}
        <ReelCommentsSheet
          reel={commentsReel}
          onClose={() => setCommentsReel(null)}
          onCommentsCountChange={(reelId, nextCount) => {
            setOverrides((prev) => ({
              ...prev,
              [reelId]: { ...prev[reelId], commentsCount: nextCount },
            }));
            setCommentsReel((prev) =>
              prev && prev.id === reelId
                ? { ...prev, commentsCount: nextCount }
                : prev,
            );
          }}
        />

        {/* Upgraded 3-Section Share Sheet */}
        <ShareToChatModal
          visible={Boolean(activeShareReel)}
          payload={sharePayload}
          onClose={() => setShareReel(null)}
          onShared={() => {
            if (activeShareReel) void handleShareRecorded(activeShareReel.id);
          }}
          onAddToHuddle={
            activeShareReel
              ? () => handleAddReelToHuddle(activeShareReel)
              : undefined
          }
          isSaved={Boolean(activeShareReel?.bookmarkedByMe)}
          onToggleSave={
            activeShareReel
              ? () => void handleToggleSave(activeShareReel)
              : undefined
          }
          downloading={Boolean(
            activeShareReel && downloadingId === activeShareReel.id,
          )}
          downloadDisabled={Boolean(
            activeShareReel &&
              activeShareReel.allowDownload === false &&
              activeShareReel.authorUserId !== user?.id,
          )}
          onDownload={
            activeShareReel
              ? () => void handleDownload(activeShareReel)
              : undefined
          }
        />

        {/* Add Reel to Huddle Studio */}
        <HuddleStudioModal
          open={Boolean(huddleSource)}
          reshareSource={huddleSource}
          onClose={() => setHuddleSource(null)}
          onCreated={() => {
            setHuddleSource(null);
            showNotice("Shared to your Huddle!");
          }}
        />

        {/* Multi-Criteria Filter Bottom Sheet */}
        <Modal
          visible={filterOpen}
          transparent
          animationType="slide"
          onRequestClose={() => setFilterOpen(false)}
        >
          <Pressable
            style={styles.modalOverlay}
            onPress={() => setFilterOpen(false)}
          >
            <Pressable style={styles.modalSheet} onPress={() => {}}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {tr("Filter Skills", "स्किल्स फ़िल्टर करें")}
                </Text>
                <Pressable onPress={() => setFilterOpen(false)} hitSlop={8}>
                  <X size={20} color={COLORS.textSecondary} />
                </Pressable>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ gap: 16, paddingBottom: 8 }}
                style={{ maxHeight: 420 }}
              >
                {/* Sport */}
                <View style={styles.filterGroup}>
                  <Text style={styles.filterLabel}>
                    {tr("Sport", "खेल")}
                  </Text>
                  <View style={styles.chipWrap}>
                    {SPORTS.map((sp) => {
                      const active = draftFilters.sport === sp;
                      return (
                        <Pressable
                          key={sp}
                          onPress={() =>
                            setDraftFilters((p) => ({ ...p, sport: sp }))
                          }
                          style={[
                            styles.filterChip,
                            active && styles.filterChipActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.filterChipText,
                              active && styles.filterChipTextActive,
                            ]}
                          >
                            {sp === "ALL" ? "All" : sp}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* City */}
                <View style={styles.filterGroup}>
                  <Text style={styles.filterLabel}>
                    {tr("City", "शहर")}
                  </Text>
                  <TextInput
                    value={draftFilters.city}
                    onChangeText={(city) =>
                      setDraftFilters((p) => ({ ...p, city }))
                    }
                    placeholder={tr("e.g. Jaipur, Delhi", "उदा. जयपुर, दिल्ली")}
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.cityInput}
                  />
                </View>

                {/* Language */}
                <View style={styles.filterGroup}>
                  <Text style={styles.filterLabel}>
                    {tr("Language", "भाषा")}
                  </Text>
                  <View style={styles.chipWrap}>
                    {LANGUAGES.map((lang) => {
                      const active = draftFilters.language === lang;
                      return (
                        <Pressable
                          key={lang}
                          onPress={() =>
                            setDraftFilters((p) => ({ ...p, language: lang }))
                          }
                          style={[
                            styles.filterChip,
                            active && styles.filterChipActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.filterChipText,
                              active && styles.filterChipTextActive,
                            ]}
                          >
                            {lang === "ALL" ? "All" : lang}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* Duration */}
                <View style={styles.filterGroup}>
                  <Text style={styles.filterLabel}>
                    {tr("Video Duration", "वीडियो अवधि")}
                  </Text>
                  <View style={styles.chipWrap}>
                    {DURATION_OPTIONS.map((opt) => {
                      const active = draftFilters.durationRange === opt.key;
                      return (
                        <Pressable
                          key={opt.key}
                          onPress={() =>
                            setDraftFilters((p) => ({
                              ...p,
                              durationRange: opt.key,
                            }))
                          }
                          style={[
                            styles.filterChip,
                            active && styles.filterChipActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.filterChipText,
                              active && styles.filterChipTextActive,
                            ]}
                          >
                            {opt.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* Verified Creators Toggle */}
                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.filterLabel}>
                      {tr("Verified Creators Only", "केवल सत्यापित क्रिएटर्स")}
                    </Text>
                    <Text style={styles.switchHint}>
                      {tr(
                        "Show clips from verified players only.",
                        "केवल वेरिफाइड खिलाड़ियों की क्लिप्स दिखाएं।",
                      )}
                    </Text>
                  </View>
                  <Switch
                    value={draftFilters.verifiedOnly}
                    onValueChange={(v) =>
                      setDraftFilters((p) => ({ ...p, verifiedOnly: v }))
                    }
                    trackColor={{
                      false: COLORS.borderStrong,
                      true: COLORS.brand,
                    }}
                    thumbColor={COLORS.white}
                  />
                </View>
              </ScrollView>

              <View style={styles.filterActions}>
                <Pressable
                  onPress={() => {
                    setDraftFilters(DEFAULT_FILTERS);
                    setAppliedFilters(DEFAULT_FILTERS);
                    setActiveIndex(0);
                    setFilterOpen(false);
                  }}
                  style={styles.resetBtn}
                >
                  <Text style={styles.resetBtnText}>
                    {tr("Reset", "रीसेट")}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setAppliedFilters(draftFilters);
                    setActiveIndex(0);
                    setFilterOpen(false);
                  }}
                  style={styles.applyBtn}
                >
                  <Text style={styles.applyBtnText}>
                    {tr("Apply", "लागू करें")}
                  </Text>
                </Pressable>
              </View>
            </Pressable>
          </Pressable>
        </Modal>

        {/* Floating Bottom-Center Semi-Transparent Toast (Zero layout shift!) */}
        {notice ? (
          <View pointerEvents="box-none" style={styles.floatingToastWrap}>
            <View style={styles.floatingToast}>
              <Text style={styles.floatingToastText}>{notice.message}</Text>
              {notice.undoLabel && notice.onUndo ? (
                <Pressable
                  onPress={() => {
                    const fn = notice.onUndo;
                    setNotice(null);
                    fn?.();
                  }}
                  hitSlop={8}
                >
                  <Text style={styles.floatingToastUndo}>
                    {notice.undoLabel}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        ) : null}

        {/* Three-Dot Menu Bottom Sheet */}
        <Modal
          visible={Boolean(menuReel)}
          transparent
          animationType="slide"
          onRequestClose={() => setMenuReel(null)}
        >
          <Pressable
            style={styles.modalOverlay}
            onPress={() => setMenuReel(null)}
          >
            <Pressable style={styles.modalSheet} onPress={() => {}}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {tr("Video Options", "वीडियो विकल्प")}
                </Text>
                <Pressable onPress={() => setMenuReel(null)} hitSlop={8}>
                  <X size={20} color={COLORS.textSecondary} />
                </Pressable>
              </View>

              {menuReel ? (
                <View style={{ gap: 6 }}>
                  <Pressable
                    onPress={() => {
                      triggerLightHaptic();
                      setMenuReel(null);
                      setIsFullscreen((prev) => !prev);
                    }}
                    style={styles.menuActionRow}
                  >
                    {isFullscreen ? (
                      <Minimize2 size={19} color={COLORS.brand} />
                    ) : (
                      <Maximize2 size={19} color={COLORS.textPrimary} />
                    )}
                    <Text style={styles.menuRowText}>
                      {isFullscreen
                        ? tr("Exit Full Screen", "फ़ुल स्क्रीन बंद करें")
                        : tr("Full Screen", "फ़ुल स्क्रीन")}
                    </Text>
                  </Pressable>

                  <View style={styles.menuRow}>
                    <Text style={styles.menuRowText}>
                      {tr("Auto-scroll to next video", "ऑटो-स्क्रॉल")}
                    </Text>
                    <Switch
                      value={autoScroll}
                      onValueChange={setAutoScroll}
                      trackColor={{
                        false: COLORS.borderStrong,
                        true: COLORS.brand,
                      }}
                      thumbColor={COLORS.white}
                    />
                  </View>

                  <Pressable
                    disabled={downloadingId === menuReel.id}
                    onPress={() => {
                      const target = menuReel;
                      setMenuReel(null);
                      void handleDownload(target);
                    }}
                    style={[
                      styles.menuActionRow,
                      menuReel.allowDownload === false &&
                        menuReel.authorUserId !== user?.id && { opacity: 0.45 },
                    ]}
                  >
                    {downloadingId === menuReel.id ? (
                      <ActivityIndicator size="small" color={COLORS.brand} />
                    ) : (
                      <Download size={19} color={COLORS.textPrimary} />
                    )}
                    <Text style={styles.menuRowText}>
                      {downloadingId === menuReel.id
                        ? `Downloading ${downloadPct}%`
                        : menuReel.allowDownload === false &&
                            menuReel.authorUserId !== user?.id
                          ? tr("Download turned off", "डाउनलोड बंद है")
                          : tr("Download with watermark", "वॉटरमार्क के साथ डाउनलोड")}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => void handleFeedback(menuReel, "INTERESTED")}
                    style={styles.menuActionRow}
                  >
                    <ThumbsUp
                      size={19}
                      color={
                        feedbackMap[menuReel.id] === "INTERESTED"
                          ? COLORS.brand
                          : COLORS.textPrimary
                      }
                    />
                    <Text style={styles.menuRowText}>
                      {tr("Interested", "रुचि है")}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() =>
                      void handleFeedback(menuReel, "NOT_INTERESTED")
                    }
                    style={styles.menuActionRow}
                  >
                    <ThumbsDown size={19} color={COLORS.textPrimary} />
                    <Text style={styles.menuRowText}>
                      {tr("Not Interested", "रुचि नहीं है")}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      const target = menuReel;
                      setMenuReel(null);
                      setReportReel(target);
                    }}
                    style={styles.menuActionRow}
                  >
                    <Flag size={19} color={COLORS.live} />
                    <Text style={[styles.menuRowText, { color: COLORS.live }]}>
                      {tr("Report video", "वीडियो रिपोर्ट करें")}
                    </Text>
                  </Pressable>

                  {user?.id &&
                  (menuReel.authorUserId === user.id ||
                    ["ADMIN", "SUPER_ADMIN", "MODERATOR"].includes(
                      user.role || "",
                    )) ? (
                    <Pressable
                      onPress={() => handleConfirmDeleteReel(menuReel)}
                      style={styles.menuActionRow}
                    >
                      <Trash2 size={19} color={COLORS.live} />
                      <Text
                        style={[styles.menuRowText, { color: COLORS.live }]}
                      >
                        {tr("Delete video", "वीडियो हटाएं")}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </Pressable>
          </Pressable>
        </Modal>

        {/* Report Video Sheet (7 reasons + optional note) */}
        <Modal
          visible={Boolean(reportReel)}
          transparent
          animationType="slide"
          onRequestClose={() => setReportReel(null)}
        >
          <Pressable
            style={styles.modalOverlay}
            onPress={() => setReportReel(null)}
          >
            <Pressable style={styles.modalSheet} onPress={() => {}}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {tr("Report Video", "वीडियो रिपोर्ट करें")}
                </Text>
                <Pressable onPress={() => setReportReel(null)} hitSlop={8}>
                  <X size={20} color={COLORS.textSecondary} />
                </Pressable>
              </View>
              <View style={styles.chipWrap}>
                {REPORT_REASONS.map((r) => {
                  const active = reportReason === r.key;
                  return (
                    <Pressable
                      key={r.key}
                      onPress={() => setReportReason(r.key)}
                      style={[
                        styles.filterChip,
                        active && styles.filterChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          active && styles.filterChipTextActive,
                        ]}
                      >
                        {r.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <TextInput
                value={reportDetails}
                onChangeText={setReportDetails}
                placeholder={tr("Optional notes...", "वैकल्पिक विवरण...")}
                placeholderTextColor={COLORS.textMuted}
                multiline
                maxLength={600}
                style={[styles.cityInput, { height: 78, textAlignVertical: "top", paddingTop: 10 }]}
              />
              <Pressable
                disabled={reportBusy}
                onPress={() => void handleSubmitReelReport()}
                style={[styles.applyBtn, { flex: 0, height: 46 }]}
              >
                <Text style={styles.applyBtnText}>
                  {reportBusy ? "Submitting..." : tr("Submit Report", "रिपोर्ट भेजें")}
                </Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>

        <VideoPlayerModal
          visible={Boolean(activeVideo)}
          url={activeVideo?.url || ""}
          posterUrl={activeVideo?.posterUrl}
          title={activeVideo?.title}
          loop
          onClose={() => setActiveVideo(null)}
        />
      </SwipeTabWrapper>
    </SafeAreaView>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: COLORS.bg,
    },
    topBar: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      paddingHorizontal: 14,
      paddingVertical: 10,
      backgroundColor: COLORS.bg,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: COLORS.border,
    },
    modeTabs: {
      flex: 1,
      flexDirection: "row",
      gap: 7,
    },
    modeBtn: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 11,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
    },
    modeBtnActive: {
      backgroundColor: COLORS.brand,
      borderColor: COLORS.brand,
    },
    modeText: {
      color: COLORS.textSecondary,
      fontSize: 12,
      fontWeight: "700",
    },
    modeTextActive: {
      color: COLORS.white,
    },
    filterBtn: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
      alignItems: "center",
      justifyContent: "center",
    },
    filterBtnActive: {
      backgroundColor: COLORS.brand,
      borderColor: COLORS.brand,
    },
    noticeToast: {
      backgroundColor: COLORS.surfaceElevated,
      borderBottomWidth: 1,
      borderBottomColor: COLORS.brand,
      paddingHorizontal: 16,
      paddingVertical: 9,
    },
    noticeText: {
      color: COLORS.textPrimary,
      fontSize: 12,
      fontWeight: "700",
      textAlign: "center",
    },
    stage: {
      flex: 1,
      backgroundColor: "#000000",
    },
    centerBox: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      padding: 30,
      gap: 12,
      backgroundColor: COLORS.bg,
    },
    emptyTitle: {
      color: COLORS.textPrimary,
      fontSize: 18,
      fontWeight: "800",
    },
    emptyDesc: {
      color: COLORS.textSecondary,
      fontSize: 13,
      textAlign: "center",
      lineHeight: 19,
    },
    retryBtn: {
      marginTop: 6,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: COLORS.brand,
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 10,
    },
    retryBtnText: {
      color: COLORS.white,
      fontSize: 13,
      fontWeight: "700",
    },
    reelSlide: {
      width: "100%",
      backgroundColor: "#000000",
      justifyContent: "flex-end",
      overflow: "hidden",
    },
    fallbackBg: {
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: COLORS.surfaceElevated,
    },
    touchStage: {
      ...StyleSheet.absoluteFillObject,
      alignItems: "center",
      justifyContent: "center",
      zIndex: 2,
    },
    centerOverlay: {
      ...StyleSheet.absoluteFillObject,
      alignItems: "center",
      justifyContent: "center",
      zIndex: 5,
    },
    retryVideoPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: "rgba(2,6,23,0.82)",
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.22)",
    },
    retryVideoText: {
      color: "#FFFFFF",
      fontSize: 12,
      fontWeight: "800",
    },
    playCircle: {
      width: 68,
      height: 68,
      borderRadius: 34,
      backgroundColor: "rgba(7,13,26,0.52)",
      borderWidth: 1.5,
      borderColor: "rgba(255,255,255,0.75)",
      alignItems: "center",
      justifyContent: "center",
    },
    tapBurst: {
      position: "absolute",
      width: 88,
      height: 88,
      alignItems: "center",
      justifyContent: "center",
      zIndex: 9,
    },
    muteBtn: {
      position: "absolute",
      top: 16,
      right: 16,
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: "rgba(7,13,26,0.52)",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.2)",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 6,
    },
    pausedChip: {
      position: "absolute",
      top: 16,
      left: 16,
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 99,
      backgroundColor: "rgba(7,13,26,0.55)",
      zIndex: 6,
    },
    pausedChipText: {
      color: "#FFFFFF",
      fontSize: 11,
      fontWeight: "700",
    },
    bottomRow: {
      flexDirection: "row",
      alignItems: "flex-end",
      justifyContent: "space-between",
      paddingHorizontal: 16,
      paddingBottom: 18,
      gap: 14,
      zIndex: 6,
    },
    authorBlock: {
      flex: 1,
      gap: 7,
      paddingBottom: 2,
    },
    authorLine: {
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
    },
    authorProfileTap: {
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
      flexShrink: 1,
    },
    authorNameWrap: {
      flexShrink: 1,
      gap: 1,
    },
    authorTitleLine: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
    },
    authorName: {
      color: BASE_COLORS.white,
      fontSize: 14.5,
      fontWeight: "800",
      textShadowColor: "rgba(0,0,0,0.65)",
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 4,
    },
    authorSub: {
      color: COLORS.brand,
      fontSize: 11,
      fontWeight: "700",
      textShadowColor: "rgba(0,0,0,0.7)",
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 3,
    },
    followPill: {
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.8)",
      backgroundColor: "rgba(7,13,26,0.38)",
    },
    followPillActive: {
      borderColor: COLORS.brand,
      backgroundColor: "rgba(255,107,0,0.22)",
    },
    followPillText: {
      color: "#FFFFFF",
      fontSize: 11.5,
      fontWeight: "800",
    },
    captionExpandedBox: {
      backgroundColor: "transparent",
    },
    fullDescBackdrop: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: "rgba(0,0,0,0.05)",
      zIndex: 28,
      justifyContent: "flex-end",
      paddingHorizontal: 16,
      paddingTop: 48,
      paddingBottom: 92,
    },
    fullDescCard: {
      maxHeight: "70%",
      paddingRight: 52,
    },
    fullDescHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      paddingBottom: 6,
    },
    fullDescUsernameWrap: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      flexShrink: 1,
    },
    fullDescScroll: {
      flexGrow: 0,
    },
    fullDescScrollContent: {
      paddingBottom: 4,
    },
    fullDescText: {
      color: "#FFFFFF",
      fontSize: 13.5,
      lineHeight: 20,
      textShadowColor: "rgba(0,0,0,0.88)",
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 6,
    },
    fullDescUsername: {
      color: "#FFFFFF",
      fontSize: 14,
      fontWeight: "800",
      textShadowColor: "rgba(0,0,0,0.92)",
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 6,
    },
    captionTokenHighlight: {
      color: "#FDBA74",
      fontWeight: "800",
      textShadowColor: "rgba(0,0,0,0.92)",
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 6,
    },
    fullDescClose: {
      color: "#FFFFFF",
      fontSize: 12,
      fontWeight: "800",
      textShadowColor: "rgba(0,0,0,0.9)",
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 5,
    },
    caption: {
      color: "#F8FAFC",
      fontSize: 13,
      lineHeight: 18,
      textShadowColor: "rgba(0,0,0,0.75)",
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 4,
    },
    captionMoreLink: {
      color: "#CBD5E1",
      fontSize: 11.5,
      fontWeight: "800",
      marginTop: 2,
      textShadowColor: "rgba(0,0,0,0.8)",
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 4,
    },
    viewsText: {
      color: "#E2E8F0",
      fontSize: 11,
      fontWeight: "700",
      textShadowColor: "rgba(0,0,0,0.65)",
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 3,
    },
    actionRail: {
      alignItems: "center",
      gap: 17,
      paddingBottom: 2,
    },
    railBtn: {
      alignItems: "center",
      gap: 3,
      minWidth: 44,
    },
    railCount: {
      color: "#FFFFFF",
      fontSize: 10.5,
      fontWeight: "700",
      fontVariant: ["tabular-nums"],
      textShadowColor: "rgba(0,0,0,0.75)",
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 3,
    },
    progressTouchWrap: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      height: 22,
      justifyContent: "flex-end",
      zIndex: 10,
    },
    progressTrack: {
      width: "100%",
      height: 3.5,
      backgroundColor: "rgba(255,255,255,0.22)",
    },
    progressFill: {
      height: "100%",
    },
    standaloneBackBtn: {
      width: 34,
      height: 34,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(2,6,23,0.6)",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.18)",
      marginRight: 6,
    },
    standaloneHeaderTitle: {
      color: COLORS.white,
      fontSize: 15,
      fontWeight: "700",
      textShadowColor: "rgba(0,0,0,0.65)",
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 3,
    },
    pausedControlsRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 18,
    },
    pausedControlsFloating: {
      position: "absolute",
      alignSelf: "center",
      top: "43%",
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      zIndex: 14,
    },
    frameStepBtn: {
      width: 56,
      height: 56,
      borderRadius: 28,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 1,
      backgroundColor: "rgba(2,6,23,0.44)",
      borderWidth: 1.5,
      borderColor: "rgba(255,255,255,0.42)",
    },
    frameStepBtnPressed: {
      backgroundColor: "rgba(255,107,0,0.42)",
      borderColor: "#FFFFFF",
    },
    frameStepText: {
      color: "#FFFFFF",
      fontSize: 12,
      fontWeight: "800",
    },
    playStepBtn: {
      width: 66,
      height: 66,
      borderRadius: 33,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(2,6,23,0.58)",
      borderWidth: 2,
      borderColor: "rgba(255,255,255,0.82)",
    },
    playStepBtnPressed: {
      backgroundColor: "rgba(255,107,0,0.85)",
      borderColor: "#FFFFFF",
    },
    exitFullscreenRailBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "rgba(255,107,0,0.92)",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.3)",
    },
    downloadTopBanner: {
      paddingHorizontal: 14,
      paddingTop: 4,
      paddingBottom: 6,
      backgroundColor: "rgba(2,6,23,0.9)",
      borderBottomWidth: 1,
      borderBottomColor: "rgba(255,255,255,0.08)",
      zIndex: 30,
    },
    downloadTopRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 4,
    },
    downloadTopText: {
      color: "#FFFFFF",
      fontSize: 11.5,
      fontWeight: "700",
    },
    downloadTopTrack: {
      height: 3.5,
      borderRadius: 99,
      backgroundColor: "rgba(255,255,255,0.18)",
      overflow: "hidden",
    },
    downloadTopFill: {
      height: "100%",
      borderRadius: 99,
      backgroundColor: COLORS.brand,
    },
    holdChip: {
      position: "absolute",
      top: 16,
      alignSelf: "center",
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: "rgba(2,6,23,0.72)",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.2)",
      zIndex: 12,
    },
    holdChipText: {
      color: "#FFFFFF",
      fontSize: 12,
      fontWeight: "800",
    },
    floatingToastWrap: {
      position: "absolute",
      left: 16,
      right: 16,
      bottom: 34,
      alignItems: "center",
      zIndex: 40,
    },
    floatingToast: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 999,
      backgroundColor: "rgba(15,23,42,0.82)",
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.16)",
      maxWidth: "94%",
    },
    floatingToastText: {
      color: "#FFFFFF",
      fontSize: 12.5,
      fontWeight: "700",
      flexShrink: 1,
    },
    floatingToastUndo: {
      color: COLORS.brand,
      fontSize: 12.5,
      fontWeight: "900",
    },
    menuRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 10,
      paddingHorizontal: 4,
    },
    menuActionRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: 12,
      paddingHorizontal: 4,
    },
    menuRowText: {
      color: COLORS.textPrimary,
      fontSize: 14,
      fontWeight: "700",
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(2,6,23,0.72)",
      justifyContent: "flex-end",
    },
    modalSheet: {
      backgroundColor: COLORS.surface,
      borderTopLeftRadius: 26,
      borderTopRightRadius: 26,
      borderTopWidth: 1,
      borderColor: COLORS.borderStrong,
      padding: 20,
      paddingBottom: 30,
      gap: 14,
    },
    modalHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    modalTitle: {
      color: COLORS.textPrimary,
      fontSize: 16.5,
      fontWeight: "800",
    },
    filterGroup: {
      gap: 8,
    },
    filterLabel: {
      color: COLORS.textPrimary,
      fontSize: 13,
      fontWeight: "700",
    },
    chipWrap: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    filterChip: {
      paddingHorizontal: 13,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: COLORS.surfaceElevated,
      borderWidth: 1,
      borderColor: COLORS.border,
    },
    filterChipActive: {
      backgroundColor: COLORS.brand,
      borderColor: COLORS.brand,
    },
    filterChipText: {
      color: COLORS.textPrimary,
      fontSize: 12.5,
      fontWeight: "700",
    },
    filterChipTextActive: {
      color: "#FFFFFF",
    },
    cityInput: {
      height: 44,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: COLORS.border,
      backgroundColor: COLORS.surfaceElevated,
      color: COLORS.textPrimary,
      paddingHorizontal: 13,
      fontSize: 13.5,
    },
    switchRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingTop: 4,
    },
    switchHint: {
      color: COLORS.textMuted,
      fontSize: 11.5,
      marginTop: 2,
    },
    filterActions: {
      flexDirection: "row",
      gap: 10,
      paddingTop: 6,
    },
    resetBtn: {
      flex: 1,
      height: 44,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: COLORS.borderStrong,
      alignItems: "center",
      justifyContent: "center",
    },
    resetBtnText: {
      color: COLORS.textPrimary,
      fontSize: 13.5,
      fontWeight: "700",
    },
    applyBtn: {
      flex: 2,
      height: 44,
      borderRadius: 12,
      backgroundColor: COLORS.brand,
      alignItems: "center",
      justifyContent: "center",
    },
    applyBtnText: {
      color: "#FFFFFF",
      fontSize: 13.5,
      fontWeight: "800",
    },
  });

export default function ReelsScreenRoute() {
  const inPager = useIsInsidePagerSlot();
  if (!inPager) return null;
  return <ReelsScreenContent />;
}
