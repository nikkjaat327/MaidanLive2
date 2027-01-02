import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  AppState,
  type AppStateStatus,
  FlatList,
  type GestureResponderEvent,
  Image,
  Modal,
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
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { type AVPlaybackStatus, ResizeMode, Video } from "expo-av";
import { router, usePathname } from "expo-router";
import {
  AlertCircle,
  Bookmark,
  Download,
  Film,
  Heart,
  MessageCircle,
  Pause,
  Play,
  RefreshCw,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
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

export function ReelsScreenContent() {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const { width: screenWidth } = useWindowDimensions();
  const { user } = useAuth();
  const { tr } = useLanguage();
  const { dataSaver } = usePreferences();
  const qc = useQueryClient();
  const inPagerSlot = useIsInsidePagerSlot();
  const pager = usePrimaryPager();
  const pathname = usePathname() || "/";
  const isReelsFocused = inPagerSlot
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
  const [notice, setNotice] = useState<string | null>(null);
  const [commentsReel, setCommentsReel] = useState<ReelItem | null>(null);
  const [shareReel, setShareReel] = useState<ReelItem | null>(null);
  const [huddleSource, setHuddleSource] =
    useState<HuddleReshareSource | null>(null);
  const [activeVideo, setActiveVideo] = useState<{
    url: string;
    posterUrl?: string;
    title?: string;
  } | null>(null);

  const [overrides, setOverrides] = useState<Record<string, ReelOverride>>({});
  const [followBusyMap, setFollowBusyMap] = useState<Record<string, boolean>>(
    {},
  );
  const [expandedCaptions, setExpandedCaptions] = useState<
    Record<string, boolean>
  >({});
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadPct, setDownloadPct] = useState<number>(0);

  const [muted, setMuted] = useState(false);
  const [appActive, setAppActive] = useState(true);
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

  const showNotice = useCallback((msg: string) => {
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    setNotice(msg);
    noticeTimerRef.current = setTimeout(() => setNotice(null), 2800);
  }, []);

  useEffect(() => {
    void getStoredToken().then((tok) => setSignedIn(Boolean(tok)));
    void AsyncStorage.getItem("maidanlive_reels_muted_v1")
      .then((raw) => {
        if (raw === "true") setMuted(true);
      })
      .catch(() => {});
    const sub = AppState.addEventListener("change", (next: AppStateStatus) => {
      setAppActive(next === "active");
    });
    return () => {
      sub.remove();
      releasePagerLock();
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
      if (singleTapTimerRef.current) clearTimeout(singleTapTimerRef.current);
    };
  }, [releasePagerLock]);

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

  const feedQuery = useInfiniteQuery({
    queryKey: [
      "reels-tab",
      feedMode,
      appliedFilters.sport,
      appliedFilters.city,
      appliedFilters.language,
      appliedFilters.verifiedOnly,
      appliedFilters.durationRange,
    ],
    initialPageParam: null as string | null,
    enabled: !(feedMode === "following" && !signedIn),
    queryFn: ({ pageParam }) =>
      reelsApi.listReels({
        cursor: pageParam,
        limit: 8,
        feedMode,
        sportType: appliedFilters.sport,
        city: appliedFilters.city,
        language: appliedFilters.language,
        verifiedOnly: appliedFilters.verifiedOnly,
        durationRange: appliedFilters.durationRange,
      }),
    getNextPageParam: (lastPage) =>
      lastPage?.hasMore ? lastPage.nextCursor : undefined,
    staleTime: 25_000,
  });

  const reels = useMemo(() => {
    const seen = new Set<string>();
    const list: ReelItem[] = [];
    for (const page of feedQuery.data?.pages || []) {
      for (const r of page.reels || []) {
        if (!seen.has(r.id)) {
          seen.add(r.id);
          const ov = overrides[r.id];
          if (ov) {
            list.push({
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
            });
          } else {
            list.push(r);
          }
        }
      }
    }
    return list;
  }, [feedQuery.data, overrides]);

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
      await feedQuery.refetch();
    } finally {
      setRefreshing(false);
    }
  }, [feedQuery]);

  const handleToggleLike = useCallback(
    async (reel: ReelItem) => {
      const token = await getStoredToken();
      if (!token) {
        showNotice("Sign in from the Profile tab to like reels.");
        return;
      }
      const nextLiked = !reel.likedByMe;
      const nextCount = Math.max(
        0,
        (reel.likesCount || 0) + (nextLiked ? 1 : -1),
      );
      setOverrides((prev) => ({
        ...prev,
        [reel.id]: {
          ...prev[reel.id],
          likedByMe: nextLiked,
          likesCount: nextCount,
        },
      }));
      try {
        const res = await reelsApi.toggleLike(reel.id);
        setOverrides((prev) => ({
          ...prev,
          [reel.id]: {
            ...prev[reel.id],
            likedByMe: res.liked,
            likesCount: res.likesCount,
          },
        }));
      } catch (err) {
        setOverrides((prev) => ({
          ...prev,
          [reel.id]: {
            ...prev[reel.id],
            likedByMe: reel.likedByMe,
            likesCount: reel.likesCount,
          },
        }));
        showNotice(extractApiError(err, "Could not update like."));
      }
    },
    [showNotice],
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
      setOverrides((prev) => ({
        ...prev,
        [reel.id]: {
          ...prev[reel.id],
          bookmarkedByMe: !prevSaved,
          bookmarksCount: Math.max(0, prevCount + (prevSaved ? -1 : 1)),
        },
      }));
      try {
        const res = await reelsApi.toggleBookmark(reel.id);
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
          res.bookmarked ? "Saved to your collection." : "Removed from Saved.",
        );
      } catch (err) {
        setOverrides((prev) => ({
          ...prev,
          [reel.id]: {
            ...prev[reel.id],
            bookmarkedByMe: prevSaved,
            bookmarksCount: prevCount,
          },
        }));
        showNotice(extractApiError(err, "Could not update saved state."));
      }
    },
    [qc, showNotice],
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
        showNotice("Saved to Gallery with MAXVIU watermark!");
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

  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 60 }).current;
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

  const isLoading = feedQuery.isPending && reels.length === 0;
  const errorMessage =
    feedQuery.isError && reels.length === 0
      ? extractApiError(feedQuery.error, "Could not load reels.")
      : null;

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
    const isActiveSlide =
      index === activeIndex &&
      !activeVideo &&
      !huddleSource &&
      isReelsFocused;
    const isPaused = Boolean(pausedMap[item.id]);
    const isBuffering = Boolean(bufferingMap[item.id]);
    const hasVideoError = Boolean(videoErrMap[item.id]);
    const isSaved = Boolean(item.bookmarkedByMe);
    const isDownloadingThis = downloadingId === item.id;
    const downloadDisabled =
      item.allowDownload === false && item.authorUserId !== user?.id;
    const isOwnReel = Boolean(user?.id && item.authorUserId === user.id);
    const isFollowing = Boolean(item.author?.isFollowedByMe);
    const isFollowBusy = Boolean(followBusyMap[item.authorUserId]);
    const captionExpanded = Boolean(expandedCaptions[item.id]);
    const progress = progressMap[item.id] ?? 0;
    const cardHeight = stageHeight > 0 ? stageHeight : 560;
    const authorLabel = item.author?.username
      ? `@${item.author.username}`
      : item.author?.name || "Athlete";

    const handleStagePress = (e: GestureResponderEvent) => {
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
        // Double tap toggles Like / Unlike
        void handleToggleLike(item);
        return;
      }

      lastReelTapRef.current = { id: item.id, time: now };
      if (singleTapTimerRef.current) clearTimeout(singleTapTimerRef.current);
      singleTapTimerRef.current = setTimeout(() => {
        if (isDirectVideo) {
          setPausedMap((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
        } else {
          handleOpenVideo(item);
        }
      }, 240);
    };

    const handlePlaybackStatus = (status: AVPlaybackStatus) => {
      if (!status.isLoaded || !isActiveSlide) return;
      const dur = status.durationMillis || 0;
      const pos = status.positionMillis || 0;
      if (dur > 0) {
        const now = Date.now();
        if (now - lastProgressPushRef.current >= 120) {
          lastProgressPushRef.current = now;
          const pct = Math.max(0, Math.min(1, pos / dur));
          setProgressMap((prev) => ({ ...prev, [item.id]: pct }));
        }
      }
      if (status.isBuffering && bufferingMap[item.id] !== true) {
        setBufferingMap((prev) => ({ ...prev, [item.id]: true }));
      } else if (!status.isBuffering && bufferingMap[item.id]) {
        setBufferingMap((prev) => ({ ...prev, [item.id]: false }));
      }
    };

    return (
      <View style={[styles.reelSlide, { height: cardHeight }]}>
        {/* Crisp Full-Screen Video (Zero black cover/scrim!) */}
        {isDirectVideo && isActiveSlide && !hasVideoError ? (
          <Video
            source={{ uri: videoUrl }}
            posterSource={thumb ? { uri: thumb } : undefined}
            usePoster={Boolean(thumb)}
            style={StyleSheet.absoluteFill}
            resizeMode={ResizeMode.COVER}
            isLooping
            isMuted={muted}
            shouldPlay={!isPaused && appActive && isReelsFocused}
            progressUpdateIntervalMillis={140}
            onPlaybackStatusUpdate={handlePlaybackStatus}
            onLoadStart={() =>
              setBufferingMap((prev) => ({ ...prev, [item.id]: true }))
            }
            onReadyForDisplay={() =>
              setBufferingMap((prev) => ({ ...prev, [item.id]: false }))
            }
            onError={() => {
              setBufferingMap((prev) => ({ ...prev, [item.id]: false }));
              setVideoErrMap((prev) => ({ ...prev, [item.id]: true }));
            }}
          />
        ) : thumb ? (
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

        {/* Buffering Spinner */}
        {isDirectVideo && isActiveSlide && isBuffering && !hasVideoError ? (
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
          /* Single-tap Pause/Play, Double-tap Like/Unlike */
          <Pressable
            onPress={handleStagePress}
            style={styles.touchStage}
            accessibilityLabel={
              isDirectVideo
                ? "Toggle playback or double tap to like"
                : "Play reel video"
            }
          >
            {!isDirectVideo || isPaused ? (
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
        {isDirectVideo ? (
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
        {isDirectVideo && isPaused ? (
          <View pointerEvents="none" style={styles.pausedChip}>
            <Pause size={12} color={COLORS.white} />
            <Text style={styles.pausedChipText}>Paused</Text>
          </View>
        ) : null}

        {/* Bottom Creator Info + Right 5-Button Action Rail */}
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

            {item.caption ? (
              captionExpanded ? (
                <View style={styles.captionExpandedBox}>
                  <ScrollView
                    nestedScrollEnabled
                    showsVerticalScrollIndicator={false}
                    style={{ maxHeight: 140 }}
                  >
                    <Pressable
                      onPress={() =>
                        setExpandedCaptions((prev) => ({
                          ...prev,
                          [item.id]: false,
                        }))
                      }
                    >
                      <Text style={styles.caption}>{item.caption}</Text>
                      <Text style={styles.captionMoreLink}>
                        {tr("less", "कम")}
                      </Text>
                    </Pressable>
                  </ScrollView>
                </View>
              ) : (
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
              )
            ) : null}

            <Text style={styles.viewsText}>
              {formatCompactCount(item.viewsCount)} views
              {item.durationSeconds
                ? ` · ${Math.round(item.durationSeconds)}s`
                : ""}
            </Text>
          </View>

          {/* Exact Action Order: 1. Like, 2. Comment, 3. Share, 4. Save, 5. Download */}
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
              <Share2 size={24} color={COLORS.white} />
              <Text style={styles.railCount}>
                {formatCompactCount(item.sharesCount)}
              </Text>
            </Pressable>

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
                {isSaved ? tr("Saved", "सेव्ड") : tr("Save", "सेव")}
              </Text>
            </Pressable>

            <Pressable
              disabled={isDownloadingThis}
              onPress={() => void handleDownload(item)}
              style={[styles.railBtn, downloadDisabled && { opacity: 0.45 }]}
              hitSlop={6}
              accessibilityLabel="Download reel with watermark"
            >
              {isDownloadingThis ? (
                <ActivityIndicator size="small" color={COLORS.brand} />
              ) : (
                <Download size={23} color={COLORS.white} />
              )}
              <Text style={styles.railCount}>
                {isDownloadingThis
                  ? `${downloadPct}%`
                  : downloadDisabled
                    ? tr("Off", "बंद")
                    : tr("Download", "डाउनलोड")}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Bottom Playback Progress Indicator */}
        <View pointerEvents="none" style={styles.progressTrack}>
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
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <SwipeTabWrapper currentTab="skills">
        {/* Top Overlay Header — Preserved exact structure */}
        <View style={styles.topBar}>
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
        </View>

        {notice ? (
          <View style={styles.noticeToast}>
            <Text style={styles.noticeText}>{notice}</Text>
          </View>
        ) : null}

        {/* Full-height Paged Stage */}
        <View
          style={styles.stage}
          onLayout={(e) => {
            const h = Math.round(e.nativeEvent.layout.height);
            if (h > 0 && h !== stageHeight) setStageHeight(h);
          }}
        >
          {feedMode === "following" && !signedIn ? (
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
                {tr("Couldn't load reels", "रील्स लोड नहीं हो सकीं")}
              </Text>
              <Text style={styles.emptyDesc}>{errorMessage}</Text>
              <Pressable
                onPress={() => void feedQuery.refetch()}
                style={styles.retryBtn}
              >
                <RefreshCw size={14} color={COLORS.white} />
                <Text style={styles.retryBtnText}>
                  {tr("Retry", "पुनः प्रयास करें")}
                </Text>
              </Pressable>
            </View>
          ) : reels.length === 0 ? (
            <View style={styles.centerBox}>
              <Film size={26} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>
                {tr("No reels found", "कोई रील नहीं मिली")}
              </Text>
              <Text style={styles.emptyDesc}>
                {activeFilterCount === 0
                  ? tr(
                      "Pull down to refresh for newly uploaded clips.",
                      "नई अपलोड की गई क्लिप्स के लिए नीचे खींचकर रिफ्रेश करें।",
                    )
                  : tr(
                      "No reels match your current filters.",
                      "आपके फ़िल्टर से कोई रील मेल नहीं खाती।",
                    )}
              </Text>
              {activeFilterCount > 0 ? (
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
              data={reels}
              keyExtractor={(item) => item.id}
              renderItem={renderReel}
              pagingEnabled
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
              decelerationRate="fast"
              windowSize={3}
              initialNumToRender={2}
              maxToRenderPerBatch={2}
              removeClippedSubviews={Platform.OS === "android"}
              onScrollBeginDrag={lockPagerForVerticalDrag}
              onScrollEndDrag={releasePagerLock}
              onMomentumScrollEnd={releasePagerLock}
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
      backgroundColor: "rgba(0,0,0,0.42)",
      borderRadius: 10,
      borderWidth: 1,
      borderColor: "rgba(255,255,255,0.12)",
      paddingHorizontal: 10,
      paddingVertical: 7,
    },
    caption: {
      color: "#F8FAFC",
      fontSize: 13,
      lineHeight: 18,
      textShadowColor: "rgba(0,0,0,0.65)",
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 3,
    },
    captionMoreLink: {
      color: "#CBD5E1",
      fontSize: 11.5,
      fontWeight: "800",
      marginTop: 2,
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
    progressTrack: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      height: 3,
      backgroundColor: "rgba(255,255,255,0.22)",
      zIndex: 8,
    },
    progressFill: {
      height: "100%",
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
