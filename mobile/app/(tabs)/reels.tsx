import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  AppState,
  type AppStateStatus,
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import { useInfiniteQuery } from "@tanstack/react-query";
import { ResizeMode, Video } from "expo-av";
import {
  AlertCircle,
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
import { reelsApi } from "../../src/services/reelsApi";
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
import { usePathname } from "expo-router";
import { SwipeTabWrapper } from "../../src/components/layout/SwipeTabWrapper";
import {
  isPrimaryPathname,
  useIsInsidePagerSlot,
  usePrimaryPager,
} from "../../src/context/PrimaryPagerContext";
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

export function ReelsScreenContent() {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const { tr } = useLanguage();
  const { dataSaver } = usePreferences();
  const inPagerSlot = useIsInsidePagerSlot();
  const pager = usePrimaryPager();
  const pathname = usePathname() || "/";
  const isReelsFocused = inPagerSlot
    ? Boolean(pager?.isPagerVisible && pager?.activeIndex === 3)
    : isPrimaryPathname(pathname) === "skills";
  const [feedMode, setFeedMode] = useState<FeedMode>("for-you");
  const [sportFilter, setSportFilter] = useState<string>("ALL");
  const [filterOpen, setFilterOpen] = useState(false);
  const [stageHeight, setStageHeight] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [commentsReel, setCommentsReel] = useState<ReelItem | null>(null);
  const [activeVideo, setActiveVideo] = useState<{
    url: string;
    posterUrl?: string;
    title?: string;
  } | null>(null);
  const [overrides, setOverrides] = useState<
    Record<
      string,
      {
        likedByMe?: boolean;
        likesCount?: number;
        commentsCount?: number;
        sharesCount?: number;
      }
    >
  >({});
  const [muted, setMuted] = useState(false);
  const [appActive, setAppActive] = useState(true);
  const [pausedMap, setPausedMap] = useState<Record<string, boolean>>({});
  const [bufferingMap, setBufferingMap] = useState<Record<string, boolean>>({});
  const [videoErrMap, setVideoErrMap] = useState<Record<string, boolean>>({});
  const [burstReelId, setBurstReelId] = useState<string | null>(null);
  const burstScale = useRef(new Animated.Value(0.4)).current;
  const burstOpacity = useRef(new Animated.Value(0)).current;
  const lastReelTapRef = useRef<{ id: string; time: number }>({
    id: "",
    time: 0,
  });
  const singleTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const viewedIdsRef = useRef<Set<string>>(new Set());
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerHeartBurst = useCallback(
    (reelId: string) => {
      setBurstReelId(reelId);
      burstScale.setValue(0.4);
      burstOpacity.setValue(1);
      Animated.parallel([
        Animated.spring(burstScale, {
          toValue: 1.15,
          friction: 5,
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
        setBurstReelId((cur) => (cur === reelId ? null : cur));
      });
    },
    [burstScale, burstOpacity],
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
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
      if (singleTapTimerRef.current) clearTimeout(singleTapTimerRef.current);
    };
  }, []);

  const toggleMutedPersisted = useCallback(() => {
    triggerLightHaptic();
    setMuted((prev) => {
      const next = !prev;
      void AsyncStorage.setItem("maidanlive_reels_muted_v1", next ? "true" : "false").catch(
        () => {},
      );
      return next;
    });
  }, []);

  const feedQuery = useInfiniteQuery({
    queryKey: ["reels-tab", feedMode, sportFilter],
    initialPageParam: null as string | null,
    enabled: !(feedMode === "following" && !signedIn),
    queryFn: ({ pageParam }) =>
      reelsApi.listReels({
        cursor: pageParam,
        limit: 8,
        feedMode,
        sportType: sportFilter,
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
          list.push(ov ? { ...r, ...ov } : r);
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
    // Prefetch next reel thumbnail when Data Saver is off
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

  const handleShare = useCallback(async (reel: ReelItem) => {
    const url = resolveApiMediaUrl(reel.playbackUrl || reel.dataSaverUrl);
    try {
      await Share.share({
        title: reel.caption || `${reel.sportType} Reel`,
        message: `${
          reel.caption || `${reel.sportType} highlight`
        } · MaidanLive${url ? `\n${url}` : ""}`,
      });
      const nextShares = await reelsApi.recordShare(reel.id);
      if (nextShares !== null) {
        setOverrides((prev) => ({
          ...prev,
          [reel.id]: { ...prev[reel.id], sharesCount: nextShares },
        }));
      }
    } catch {
      // Share dismissed
    }
  }, []);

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
      index === activeIndex && !activeVideo && isReelsFocused;
    const isPaused = Boolean(pausedMap[item.id]);
    const isBuffering = Boolean(bufferingMap[item.id]);
    const hasVideoError = Boolean(videoErrMap[item.id]);
    const cardHeight = stageHeight > 0 ? stageHeight : 560;
    const authorLabel = item.author?.username
      ? `@${item.author.username}`
      : item.author?.name || "Athlete";

    const handleStagePress = () => {
      const now = Date.now();
      if (
        lastReelTapRef.current.id === item.id &&
        now - lastReelTapRef.current.time < 280
      ) {
        if (singleTapTimerRef.current) clearTimeout(singleTapTimerRef.current);
        lastReelTapRef.current = { id: "", time: 0 };
        triggerLightHaptic();
        triggerHeartBurst(item.id);
        if (!item.likedByMe) {
          void handleToggleLike(item);
        }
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

    return (
      <View style={[styles.reelSlide, { height: cardHeight }]}>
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
        <View style={styles.reelScrim} pointerEvents="none" />

        {/* Buffering Spinner */}
        {isDirectVideo && isActiveSlide && isBuffering && !hasVideoError ? (
          <View pointerEvents="none" style={styles.playOverlayBtn}>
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
            style={[styles.playOverlayBtn, { zIndex: 7 }]}
            accessibilityLabel={tr("Retry reel video", "रील फिर से चलाएं")}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                backgroundColor: "rgba(2,6,23,0.82)",
                paddingHorizontal: 14,
                paddingVertical: 10,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.22)",
              }}
            >
              <RefreshCw size={15} color={COLORS.white} />
              <Text
                style={{ color: COLORS.white, fontSize: 12, fontWeight: "800" }}
              >
                {tr("Tap to retry", "पुनः प्रयास करें")}
              </Text>
            </View>
          </Pressable>
        ) : (
          /* Single-tap Pause/Play, Double-tap Heart Like Burst */
          <Pressable
            onPress={handleStagePress}
            style={styles.playOverlayBtn}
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

        {/* Double-Tap Heart Burst */}
        {burstReelId === item.id ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.playOverlayBtn,
              {
                opacity: burstOpacity,
                transform: [{ scale: burstScale }],
                zIndex: 8,
              },
            ]}
          >
            <Image
              source={require("../../assets/neon-heart-burst.png")}
              style={{ width: 72, height: 72 }}
              resizeMode="contain"
            />
          </Animated.View>
        ) : null}

        {/* Mute Toggle for Inline Direct Video */}
        {isDirectVideo ? (
          <Pressable
            onPress={toggleMutedPersisted}
            style={{
              position: "absolute",
              top: 72,
              right: 16,
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: "rgba(15,23,42,0.6)",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 6,
            }}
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

        {/* Small Pause status indicator when paused inline */}
        {isDirectVideo && isPaused ? (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              top: 72,
              left: 16,
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 99,
              backgroundColor: "rgba(15,23,42,0.6)",
            }}
          >
            <Pause size={12} color={COLORS.white} />
            <Text
              style={{ color: COLORS.white, fontSize: 11, fontWeight: "700" }}
            >
              Paused
            </Text>
          </View>
        ) : null}

        {/* Bottom Info + Right Action Rail */}
        <View style={styles.bottomRow}>
          <View style={styles.authorBlock}>
            <View style={styles.authorLine}>
              <TeamAvatar
                name={item.author?.name || "Athlete"}
                logoUrl={item.author?.avatarUrl}
                size={34}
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
                <Text style={styles.authorSub}>
                  {[item.sportType, item.skillTag].filter(Boolean).join(" · ")}
                </Text>
              </View>
            </View>

            {item.caption ? (
              <Text style={styles.caption} numberOfLines={3}>
                {item.caption}
              </Text>
            ) : null}

            <Text style={styles.viewsText}>
              {formatCompactCount(item.viewsCount)} views
              {item.durationSeconds
                ? ` · ${Math.round(item.durationSeconds)}s`
                : ""}
            </Text>
          </View>

          <View style={styles.actionRail}>
            <Pressable
              onPress={() => void handleToggleLike(item)}
              style={styles.railBtn}
              accessibilityLabel="Like reel"
            >
              <Heart
                size={26}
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
              accessibilityLabel="Open comments"
            >
              <MessageCircle size={25} color={COLORS.white} />
              <Text style={styles.railCount}>
                {formatCompactCount(item.commentsCount)}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => void handleShare(item)}
              style={styles.railBtn}
              accessibilityLabel="Share reel"
            >
              <Share2 size={24} color={COLORS.white} />
              <Text style={styles.railCount}>
                {formatCompactCount(item.sharesCount)}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <SwipeTabWrapper currentTab="skills">
        {/* Top Overlay Header */}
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
            onPress={() => setFilterOpen(true)}
            style={[
              styles.filterBtn,
              sportFilter !== "ALL" && styles.filterBtnActive,
            ]}
            accessibilityLabel="Filter reels by sport"
          >
            <SlidersHorizontal
              size={17}
              color={sportFilter !== "ALL" ? COLORS.white : COLORS.textPrimary}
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
                {sportFilter === "ALL"
                  ? tr(
                      "Pull down to refresh for newly uploaded clips.",
                      "नई अपलोड की गई क्लिप्स के लिए नीचे खींचकर रिफ्रेश करें।",
                    )
                  : tr(
                      `No ${sportFilter} reels published yet.`,
                      `अभी ${sportFilter} की कोई रील नहीं है।`,
                    )}
              </Text>
              {sportFilter !== "ALL" ? (
                <Pressable
                  onPress={() => setSportFilter("ALL")}
                  style={styles.retryBtn}
                >
                  <Text style={styles.retryBtnText}>
                    {tr("All Sports", "सभी खेल")}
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
              showsVerticalScrollIndicator={false}
              decelerationRate="fast"
              windowSize={5}
              initialNumToRender={2}
              maxToRenderPerBatch={3}
              removeClippedSubviews={Platform.OS === "android"}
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

        {/* Comments Drawer Modal */}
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

        {/* Sport Filter Sheet */}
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
                  {tr(
                    "Filter Reels by Sport",
                    "खेल के अनुसार रील्स फ़िल्टर करें",
                  )}
                </Text>
                <Pressable onPress={() => setFilterOpen(false)} hitSlop={8}>
                  <X size={20} color={COLORS.textSecondary} />
                </Pressable>
              </View>
              <View style={styles.modalGrid}>
                {SPORTS.map((sp) => {
                  const active = sportFilter === sp;
                  return (
                    <Pressable
                      key={sp}
                      onPress={() => {
                        setSportFilter(sp);
                        setActiveIndex(0);
                        setFilterOpen(false);
                      }}
                      style={[
                        styles.modalOption,
                        active && styles.modalOptionActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.modalOptionText,
                          active && styles.modalOptionTextActive,
                        ]}
                      >
                        {sp === "ALL" ? "All Sports" : sp}
                      </Text>
                    </Pressable>
                  );
                })}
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
      paddingHorizontal: 16,
      paddingVertical: 12,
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
      paddingVertical: 9,
      borderRadius: 11,
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
    },
    modeBtnActive: {
      backgroundColor: COLORS.brandSoft,
      borderColor: COLORS.brand,
    },
    modeText: {
      color: COLORS.textSecondary,
      fontSize: 12,
      fontWeight: "700",
    },
    modeTextActive: {
      color: COLORS.brand,
    },
    filterBtn: {
      width: 42,
      height: 42,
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
      paddingVertical: 10,
    },
    noticeText: {
      color: COLORS.textPrimary,
      fontSize: 12,
      fontWeight: "600",
      textAlign: "center",
    },
    stage: {
      flex: 1,
      backgroundColor: COLORS.bg,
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
      backgroundColor: COLORS.surface,
      justifyContent: "flex-end",
      overflow: "hidden",
    },
    fallbackBg: {
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: COLORS.surfaceElevated,
    },
    reelScrim: {
      position: "absolute",
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      backgroundColor: "rgba(7,13,26,0.34)",
    },
    playOverlayBtn: {
      position: "absolute",
      alignSelf: "center",
      top: "38%",
      alignItems: "center",
      gap: 8,
    },
    playCircle: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: "rgba(7,13,26,0.72)",
      borderWidth: 2,
      borderColor: "rgba(255,255,255,0.75)",
      alignItems: "center",
      justifyContent: "center",
    },
    playCaptionRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      backgroundColor: "rgba(7,13,26,0.72)",
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 8,
    },
    playCaption: {
      color: COLORS.white,
      fontSize: 11,
      fontWeight: "700",
    },
    bottomRow: {
      flexDirection: "row",
      alignItems: "flex-end",
      justifyContent: "space-between",
      paddingHorizontal: 18,
      paddingBottom: 26,
      paddingTop: 22,
      gap: 16,
      backgroundColor: "rgba(7,13,26,0.68)",
    },
    authorBlock: {
      flex: 1,
      gap: 8,
    },
    authorLine: {
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
    },
    authorNameWrap: {
      flex: 1,
      gap: 1,
    },
    authorTitleLine: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
    },
    authorName: {
      color: BASE_COLORS.white,
      fontSize: 15,
      fontWeight: "800",
    },
    authorSub: {
      color: COLORS.brand,
      fontSize: 11,
      fontWeight: "700",
    },
    caption: {
      color: "#F8FAFC",
      fontSize: 13,
      lineHeight: 19,
    },
    viewsText: {
      color: "#E2E8F0",
      fontSize: 11,
      fontWeight: "700",
    },
    actionRail: {
      alignItems: "center",
      gap: 20,
      paddingBottom: 4,
    },
    railBtn: {
      alignItems: "center",
      gap: 5,
      minWidth: 42,
    },
    railCount: {
      color: COLORS.white,
      fontSize: 11,
      fontWeight: "700",
      fontVariant: ["tabular-nums"],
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
      padding: 22,
      paddingBottom: 34,
      gap: 18,
    },
    modalHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    modalTitle: {
      color: COLORS.textPrimary,
      fontSize: 16,
      fontWeight: "800",
    },
    modalGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 10,
    },
    modalOption: {
      width: "48%",
      paddingVertical: 13,
      borderRadius: 12,
      backgroundColor: COLORS.surfaceElevated,
      borderWidth: 1,
      borderColor: COLORS.border,
      alignItems: "center",
    },
    modalOptionActive: {
      backgroundColor: COLORS.brand,
      borderColor: COLORS.brand,
    },
    modalOptionText: {
      color: COLORS.textPrimary,
      fontSize: 13,
      fontWeight: "700",
    },
    modalOptionTextActive: {
      color: COLORS.white,
    },
  });

export default function ReelsScreenRoute() {
  const inPager = useIsInsidePagerSlot();
  if (!inPager) return null;
  return <ReelsScreenContent />;
}
