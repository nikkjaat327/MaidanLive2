import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Image,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { router } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ResizeMode, Video } from "expo-av";
import {
  Bookmark,
  Building2,
  Film,
  Grid3x3,
  Layers,
  Play,
  Trophy,
  Users,
  X,
} from "lucide-react-native";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";
import { resolveApiMediaUrl } from "../../api/client";
import { scrollTabIntoSmartView } from "../../utils/smartTabScroll";
import { communityApi, type SocialPostData } from "../../services/communityApi";
import { reelsApi } from "../../services/reelsApi";
import { academiesApi, type AcademyData } from "../../services/academiesApi";
import { teamsApi } from "../../services/teamsApi";
import { TeamAvatar } from "../home/TeamAvatar";
import { triggerLightHaptic } from "../../utils/haptics";

type SavedFilterTab =
  | "all"
  | "posts"
  | "clips"
  | "tournaments"
  | "academies"
  | "teams";

const VIDEO_EXT_RE = /\.(mp4|mov|webm|m4v|mkv|avi|m3u8)(\?|#|$)/i;

function extractYouTubeId(url: string): string | null {
  const m = (url || "").match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/,
  );
  return m?.[1] || null;
}

interface PostPreviewMedia {
  thumbUrl: string;
  videoUrl: string;
  isVideo: boolean;
  mediaCount: number;
}

function getPostPreview(post: SocialPostData): PostPreviewMedia {
  const items = post.mediaItems || [];
  const first = items[0];
  if (!first) {
    return { thumbUrl: "", videoUrl: "", isVideo: false, mediaCount: 0 };
  }
  const rawUrl = resolveApiMediaUrl(first.url || "");
  const rawThumb = resolveApiMediaUrl(first.thumbnailUrl || "");
  const isVideo = first.type === "video" || VIDEO_EXT_RE.test(rawUrl);

  if (isVideo) {
    if (rawThumb && !VIDEO_EXT_RE.test(rawThumb)) {
      return {
        thumbUrl: rawThumb,
        videoUrl: rawUrl,
        isVideo: true,
        mediaCount: items.length,
      };
    }
    const ytId = extractYouTubeId(rawUrl);
    if (ytId) {
      return {
        thumbUrl: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`,
        videoUrl: rawUrl,
        isVideo: true,
        mediaCount: items.length,
      };
    }
    return {
      thumbUrl: "",
      videoUrl: rawUrl,
      isVideo: true,
      mediaCount: items.length,
    };
  }

  return {
    thumbUrl: rawThumb || rawUrl,
    videoUrl: "",
    isVideo: false,
    mediaCount: items.length,
  };
}

function isClipPost(post: SocialPostData): boolean {
  if (post.category === "MATCH_MEDIA") return true;
  return Boolean(post.mediaItems?.some((m) => m.type === "video"));
}

function isTournamentPost(post: SocialPostData): boolean {
  return (
    Boolean(post.linkedTournament) ||
    post.category === "TOURNAMENT_ANNOUNCEMENT"
  );
}

export function SavedItemsModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { user, setUser } = useAuth();
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();
  const qc = useQueryClient();
  const { width } = useWindowDimensions();

  const [activeTab, setActiveTab] = useState<SavedFilterTab>("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const sheetH = Math.round(Dimensions.get("window").height * 0.88);
  const translateY = useRef(new Animated.Value(0)).current;
  const closingRef = useRef(false);

  useEffect(() => {
    if (visible) translateY.setValue(0);
  }, [visible, translateY]);

  const dismissWithSlide = () => {
    if (closingRef.current) return;
    closingRef.current = true;
    Animated.timing(translateY, {
      toValue: sheetH,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      closingRef.current = false;
      onClose();
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) =>
        g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx) * 1.2,
      onPanResponderMove: (_, g) => {
        if (g.dy > 0) translateY.setValue(g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > 100 || g.vy > 0.7) {
          dismissWithSlide();
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            friction: 7,
            tension: 90,
            useNativeDriver: true,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(translateY, {
          toValue: 0,
          friction: 7,
          tension: 90,
          useNativeDriver: true,
        }).start();
      },
    }),
  ).current;

  const tabScrollRef = useRef<ScrollView>(null);
  const tabScrollWidthRef = useRef(0);
  const tabContentWidthRef = useRef(0);
  const tabLayoutsRef = useRef<Record<string, { x: number; width: number }>>(
    {},
  );

  const ORDERED_TAB_IDS: SavedFilterTab[] = [
    "all",
    "posts",
    "clips",
    "tournaments",
    "academies",
    "teams",
  ];

  const scrollTabIntoView = useCallback((tabId: SavedFilterTab) => {
    scrollTabIntoSmartView(
      tabScrollRef,
      tabScrollWidthRef.current || 320,
      tabContentWidthRef.current,
      tabLayoutsRef.current,
      ORDERED_TAB_IDS,
      tabId,
      true,
    );
  }, []);

  useEffect(() => {
    if (visible) setActiveTab("all");
  }, [visible]);

  const savedPostsQuery = useQuery({
    queryKey: ["savedHub", "posts", user?.id || "guest"],
    queryFn: () => communityApi.listPosts({ savedOnly: true, limit: 60 }),
    enabled: visible && Boolean(user),
    staleTime: 15_000,
  });

  const savedReelsQuery = useQuery({
    queryKey: ["savedHub", "reels", user?.id || "guest"],
    queryFn: () => reelsApi.listSavedReels(40),
    enabled: visible && Boolean(user),
    staleTime: 15_000,
  });

  const academyBookmarkIdsQuery = useQuery({
    queryKey: ["savedHub", "academyIds", user?.id || "guest"],
    queryFn: () => academiesApi.getMyBookmarks(),
    enabled: visible && Boolean(user),
    staleTime: 15_000,
  });

  const savedAcademiesQuery = useQuery({
    queryKey: [
      "savedHub",
      "academies",
      user?.id || "guest",
      (academyBookmarkIdsQuery.data || []).join(","),
    ],
    queryFn: async () => {
      const ids = academyBookmarkIdsQuery.data || [];
      if (ids.length === 0) return [] as AcademyData[];
      const settled = await Promise.allSettled(
        ids.slice(0, 30).map((aid) => academiesApi.getAcademyDetail(aid)),
      );
      return settled
        .filter(
          (r): r is PromiseFulfilledResult<AcademyData> =>
            r.status === "fulfilled",
        )
        .map((r) => r.value);
    },
    enabled:
      visible && Boolean(user) && Array.isArray(academyBookmarkIdsQuery.data),
    staleTime: 15_000,
  });

  const allTeamsQuery = useQuery({
    queryKey: ["teams", "list"],
    queryFn: () => teamsApi.listTeams(),
    enabled: visible && Boolean(user),
    staleTime: 45_000,
  });

  const savedPosts = savedPostsQuery.data?.posts || [];
  const savedReels = savedReelsQuery.data || [];
  const savedAcademies = savedAcademiesQuery.data || [];

  const followedTeamIds = useMemo(
    () => new Set(user?.followedTeamIds || []),
    [user?.followedTeamIds],
  );

  const savedTeams = useMemo(
    () => (allTeamsQuery.data || []).filter((t) => followedTeamIds.has(t.id)),
    [allTeamsQuery.data, followedTeamIds],
  );

  const clipPosts = useMemo(
    () => savedPosts.filter((p) => isClipPost(p)),
    [savedPosts],
  );
  const tournamentPosts = useMemo(
    () => savedPosts.filter((p) => isTournamentPost(p)),
    [savedPosts],
  );
  const regularPosts = useMemo(
    () => savedPosts.filter((p) => !isClipPost(p) && !isTournamentPost(p)),
    [savedPosts],
  );

  const totalCount =
    savedPosts.length +
    savedReels.length +
    savedAcademies.length +
    savedTeams.length;
  const isLoading =
    savedPostsQuery.isLoading ||
    savedReelsQuery.isLoading ||
    academyBookmarkIdsQuery.isLoading ||
    (Boolean(academyBookmarkIdsQuery.data?.length) &&
      savedAcademiesQuery.isLoading);

  const tabs: Array<{
    id: SavedFilterTab;
    label: string;
    count: number;
    icon: typeof Bookmark;
  }> = [
    { id: "all", label: tr("All", "सभी"), count: totalCount, icon: Grid3x3 },
    {
      id: "posts",
      label: tr("Posts", "पोस्ट"),
      count: regularPosts.length,
      icon: Bookmark,
    },
    {
      id: "clips",
      label: tr("Clips", "रील्स/क्लिप्स"),
      count: clipPosts.length + savedReels.length,
      icon: Film,
    },
    {
      id: "tournaments",
      label: tr("Tournaments", "टूर्नामेंट"),
      count: tournamentPosts.length,
      icon: Trophy,
    },
    {
      id: "academies",
      label: tr("Academies", "एकेडमी"),
      count: savedAcademies.length,
      icon: Building2,
    },
    {
      id: "teams",
      label: tr("Teams", "टीम्स"),
      count: savedTeams.length,
      icon: Users,
    },
  ];

  const handleUnsavePost = async (postId: string) => {
    triggerLightHaptic();
    setBusyId(`post:${postId}`);
    try {
      await communityApi.toggleBookmark(postId);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["savedHub"] }),
        qc.invalidateQueries({ queryKey: ["community"] }),
        qc.invalidateQueries({ queryKey: ["profile"] }),
      ]);
    } finally {
      setBusyId(null);
    }
  };

  const handleUnsaveReel = async (reelId: string) => {
    triggerLightHaptic();
    setBusyId(`reel:${reelId}`);
    try {
      await reelsApi.toggleBookmark(reelId);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["savedHub", "reels"] }),
        qc.invalidateQueries({ queryKey: ["reels-tab"] }),
      ]);
    } finally {
      setBusyId(null);
    }
  };

  const handleUnsaveAcademy = async (academyId: string) => {
    triggerLightHaptic();
    setBusyId(`academy:${academyId}`);
    try {
      await academiesApi.toggleBookmark(academyId);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["savedHub"] }),
        qc.invalidateQueries({ queryKey: ["academyBookmarks"] }),
        qc.invalidateQueries({ queryKey: ["profile"] }),
      ]);
    } finally {
      setBusyId(null);
    }
  };

  const handleUnsaveTeam = async (teamId: string) => {
    triggerLightHaptic();
    setBusyId(`team:${teamId}`);
    try {
      const res = await teamsApi.unfollowTeam(teamId);
      if (user) setUser({ ...user, followedTeamIds: res.followedTeamIds });
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["teams"] }),
        qc.invalidateQueries({ queryKey: ["savedHub"] }),
      ]);
    } finally {
      setBusyId(null);
    }
  };

  const displayedPosts =
    activeTab === "all"
      ? savedPosts
      : activeTab === "posts"
      ? regularPosts
      : activeTab === "clips"
      ? clipPosts
      : activeTab === "tournaments"
      ? tournamentPosts
      : [];

  const showSavedReels = activeTab === "all" || activeTab === "clips";
  const showAcademies = activeTab === "all" || activeTab === "academies";
  const showTeams = activeTab === "all" || activeTab === "teams";
  const hasVisibleItems =
    displayedPosts.length > 0 ||
    (showSavedReels && savedReels.length > 0) ||
    (showAcademies && savedAcademies.length > 0) ||
    (showTeams && savedTeams.length > 0);

  const gridTileSize = Math.floor((Math.min(width, 520) - 32 - 12) / 3);

  const navigateTo = (route: string) => {
    triggerLightHaptic();
    onClose();
    setTimeout(() => {
      router.push(route as never);
    }, 60);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={dismissWithSlide}
      statusBarTranslucent
    >
      <Pressable
        style={[
          styles.backdrop,
          { backgroundColor: colors.overlay || "rgba(2,6,23,0.65)" },
        ]}
        onPress={dismissWithSlide}
      >
        <Animated.View
          style={[
            styles.sheet,
            {
              height: sheetH,
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong || colors.border,
              transform: [{ translateY }],
            },
          ]}
        >
          <View {...panResponder.panHandlers} style={styles.headerZone}>
            <View style={styles.handleWrap}>
              <View
                style={[
                  styles.handle,
                  { backgroundColor: colors.borderStrong || colors.border },
                ]}
              />
            </View>

            <View style={[styles.header, { borderBottomColor: colors.border }]}>
              <View
                style={[
                  styles.headerIcon,
                  { backgroundColor: colors.brandSoft },
                ]}
              >
                <Bookmark size={18} color={colors.brand} fill={colors.brand} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text
                  style={[styles.title, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {tr("Saved", "सेव किया गया")}
                </Text>
                <Text
                  style={[styles.sub, { color: colors.muted }]}
                  numberOfLines={1}
                >
                  {tr(
                    `${totalCount} saved item${totalCount === 1 ? "" : "s"}`,
                    `${totalCount} आइटम सेव किए गए`,
                  )}
                </Text>
              </View>
              <Pressable
                onPress={dismissWithSlide}
                style={[
                  styles.closeBtn,
                  { backgroundColor: colors.surfaceMuted },
                ]}
                hitSlop={10}
                accessibilityLabel="Close saved items"
              >
                <X size={18} color={colors.muted} />
              </Pressable>
            </View>
          </View>

          <View
            style={[styles.tabsOuter, { borderBottomColor: colors.border }]}
          >
            <ScrollView
              ref={tabScrollRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tabsBar}
              onLayout={(e) => {
                tabScrollWidthRef.current = e.nativeEvent.layout.width;
              }}
              onContentSizeChange={(w) => {
                tabContentWidthRef.current = w;
              }}
            >
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                const Icon = tab.icon;
                return (
                  <Pressable
                    key={tab.id}
                    onLayout={(e) => {
                      const { x, width: w } = e.nativeEvent.layout;
                      tabLayoutsRef.current[tab.id] = { x, width: w };
                    }}
                    onPress={() => {
                      triggerLightHaptic();
                      setActiveTab(tab.id);
                      scrollTabIntoView(tab.id);
                    }}
                    style={({ pressed }) => [
                      styles.tabChip,
                      {
                        backgroundColor: active
                          ? colors.brand
                          : colors.surfaceMuted,
                        borderColor: active ? colors.brand : colors.border,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                    accessibilityLabel={`${tab.label}, ${tab.count} items`}
                  >
                    <Icon
                      size={14}
                      color={active ? "#FFFFFF" : colors.textBody}
                      strokeWidth={active ? 2.4 : 2}
                    />
                    <Text
                      style={[
                        styles.tabChipText,
                        { color: active ? "#FFFFFF" : colors.text },
                      ]}
                      numberOfLines={1}
                    >
                      {tab.label}
                    </Text>
                    <View
                      style={[
                        styles.tabBadge,
                        {
                          backgroundColor: active
                            ? "rgba(255,255,255,0.24)"
                            : colors.bg,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.tabBadgeText,
                          { color: active ? "#FFFFFF" : colors.textBody },
                        ]}
                      >
                        {tab.count}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <ScrollView
            style={styles.scroll}
            showsVerticalScrollIndicator
            contentContainerStyle={styles.body}
          >
            {isLoading ? (
              <View style={styles.centerBox}>
                <ActivityIndicator size="small" color={colors.brand} />
                <Text style={[styles.centerText, { color: colors.muted }]}>
                  {tr(
                    "Loading saved items…",
                    "सेव किए गए आइटम लोड हो रहे हैं…",
                  )}
                </Text>
              </View>
            ) : !hasVisibleItems ? (
              <View style={styles.emptyBox}>
                <View
                  style={[
                    styles.emptyIcon,
                    { backgroundColor: colors.brandSoft },
                  ]}
                >
                  <Bookmark size={26} color={colors.brand} />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  {tr("Nothing saved here yet", "यहाँ अभी कुछ भी सेव नहीं है")}
                </Text>
                <Text style={[styles.emptyDesc, { color: colors.muted }]}>
                  {tr(
                    "Tap the bookmark icon on posts, clips, academies, or teams to view them here.",
                    "पोस्ट, क्लिप्स, एकेडमी या टीम पर बुकमार्क आइकन दबाएं ताकि वे यहाँ दिखें।",
                  )}
                </Text>
                <Pressable
                  onPress={() =>
                    navigateTo(
                      activeTab === "academies"
                        ? "/academies"
                        : activeTab === "teams"
                        ? "/teams"
                        : "/updates",
                    )
                  }
                  style={({ pressed }) => [
                    styles.ctaBtn,
                    {
                      backgroundColor: colors.brand,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text style={styles.ctaBtnText}>
                    {activeTab === "academies"
                      ? tr("Explore Academies", "एकेडमी देखें")
                      : activeTab === "teams"
                      ? tr("Explore Teams", "टीम्स देखें")
                      : tr("Explore Updates", "एक्सप्लोर देखें")}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <>
                {showSavedReels && savedReels.length > 0 ? (
                  <View style={styles.section}>
                    {activeTab === "all" ? (
                      <Text
                        style={[styles.sectionTitle, { color: colors.muted }]}
                      >
                        {tr("Saved Reels", "सेव की गई रील्स")} (
                        {savedReels.length})
                      </Text>
                    ) : null}
                    <View style={styles.grid}>
                      {savedReels.map((reel) => {
                        const thumb = resolveApiMediaUrl(reel.thumbnailUrl);
                        const busy = busyId === `reel:${reel.id}`;
                        return (
                          <Pressable
                            key={reel.id}
                            onPress={() => navigateTo("/(tabs)/reels")}
                            style={({ pressed }) => [
                              styles.gridTile,
                              {
                                width: gridTileSize,
                                height: gridTileSize,
                                backgroundColor: isDark
                                  ? colors.surfaceElevated
                                  : colors.surfaceMuted,
                                borderColor: colors.border,
                                opacity: pressed ? 0.85 : 1,
                              },
                            ]}
                          >
                            {thumb ? (
                              <Image
                                source={{ uri: thumb }}
                                style={styles.gridImg}
                                resizeMode="cover"
                              />
                            ) : (
                              <View
                                style={[
                                  styles.gridTextTile,
                                  { backgroundColor: colors.brandSoft },
                                ]}
                              >
                                <Film size={20} color={colors.brand} />
                                <Text
                                  style={[
                                    styles.gridTextBody,
                                    { color: colors.text },
                                  ]}
                                  numberOfLines={2}
                                >
                                  {reel.caption || reel.sportType || "Skill Reel"}
                                </Text>
                              </View>
                            )}
                            <View style={styles.clipPill}>
                              <Play
                                size={10}
                                color="#FFFFFF"
                                fill="#FFFFFF"
                              />
                            </View>
                            <Pressable
                              disabled={busy}
                              onPress={(e) => {
                                e.stopPropagation();
                                void handleUnsaveReel(reel.id);
                              }}
                              hitSlop={8}
                              style={[
                                styles.unsaveDot,
                                { backgroundColor: `${colors.surface}ee` },
                              ]}
                              accessibilityLabel="Remove reel from saved"
                            >
                              {busy ? (
                                <ActivityIndicator
                                  size="small"
                                  color={colors.brand}
                                />
                              ) : (
                                <Bookmark
                                  size={13}
                                  color={colors.brand}
                                  fill={colors.brand}
                                />
                              )}
                            </Pressable>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ) : null}

                {displayedPosts.length > 0 ? (
                  <View style={styles.section}>
                    {activeTab === "all" ? (
                      <Text
                        style={[styles.sectionTitle, { color: colors.muted }]}
                      >
                        {tr("Posts & Clips", "पोस्ट्स व क्लिप्स")} (
                        {displayedPosts.length})
                      </Text>
                    ) : null}
                    <View style={styles.grid}>
                      {displayedPosts.map((post) => {
                        const preview = getPostPreview(post);
                        const clip = preview.isVideo || isClipPost(post);
                        const busy = busyId === `post:${post.id}`;
                        return (
                          <Pressable
                            key={post.id}
                            onPress={() =>
                              navigateTo(
                                `/updates/${encodeURIComponent(post.id)}`,
                              )
                            }
                            style={({ pressed }) => [
                              styles.gridTile,
                              {
                                width: gridTileSize,
                                height: gridTileSize,
                                backgroundColor: isDark
                                  ? colors.surfaceElevated
                                  : colors.surfaceMuted,
                                borderColor: colors.border,
                                opacity: pressed ? 0.85 : 1,
                              },
                            ]}
                            accessibilityLabel={post.caption || "Saved post"}
                          >
                            {preview.thumbUrl ? (
                              <Image
                                source={{ uri: preview.thumbUrl }}
                                style={styles.gridImg}
                                resizeMode="cover"
                              />
                            ) : preview.isVideo && preview.videoUrl ? (
                              <Video
                                source={{ uri: preview.videoUrl }}
                                style={styles.gridImg}
                                resizeMode={ResizeMode.COVER}
                                shouldPlay={false}
                                isMuted
                                positionMillis={250}
                              />
                            ) : (
                              <View
                                style={[
                                  styles.gridTextTile,
                                  { backgroundColor: colors.brandSoft },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.gridTextTag,
                                    { color: colors.brand },
                                  ]}
                                  numberOfLines={1}
                                >
                                  {post.category.replace(/_/g, " ")}
                                </Text>
                                <Text
                                  style={[
                                    styles.gridTextBody,
                                    { color: colors.text },
                                  ]}
                                  numberOfLines={3}
                                >
                                  {post.caption ||
                                    post.author?.name ||
                                    tr("Saved update", "सेव पोस्ट")}
                                </Text>
                              </View>
                            )}

                            {clip ? (
                              <View style={styles.clipPill}>
                                <Play
                                  size={10}
                                  color="#FFFFFF"
                                  fill="#FFFFFF"
                                />
                              </View>
                            ) : preview.mediaCount > 1 ? (
                              <View style={styles.clipPill}>
                                <Layers size={10} color="#FFFFFF" />
                              </View>
                            ) : null}

                            <Pressable
                              disabled={busy}
                              onPress={(e) => {
                                e.stopPropagation();
                                void handleUnsavePost(post.id);
                              }}
                              hitSlop={8}
                              style={[
                                styles.unsaveDot,
                                { backgroundColor: `${colors.surface}ee` },
                              ]}
                              accessibilityLabel="Remove from saved"
                            >
                              {busy ? (
                                <ActivityIndicator
                                  size="small"
                                  color={colors.brand}
                                />
                              ) : (
                                <Bookmark
                                  size={13}
                                  color={colors.brand}
                                  fill={colors.brand}
                                />
                              )}
                            </Pressable>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ) : null}

                {showAcademies && savedAcademies.length > 0 ? (
                  <View style={styles.section}>
                    {activeTab === "all" ? (
                      <Text
                        style={[styles.sectionTitle, { color: colors.muted }]}
                      >
                        {tr("Saved Academies", "सेव की गई एकेडमी")} (
                        {savedAcademies.length})
                      </Text>
                    ) : null}
                    <View style={styles.rowList}>
                      {savedAcademies.map((ac) => {
                        const acId = String(ac.id || ac._id || "");
                        const busy = busyId === `academy:${acId}`;
                        return (
                          <Pressable
                            key={acId}
                            onPress={() =>
                              navigateTo(
                                `/academies/${encodeURIComponent(acId)}`,
                              )
                            }
                            style={({ pressed }) => [
                              styles.entityCard,
                              {
                                backgroundColor: isDark
                                  ? colors.surfaceElevated
                                  : colors.surfaceMuted,
                                borderColor: colors.border,
                                opacity: pressed ? 0.85 : 1,
                              },
                            ]}
                          >
                            <TeamAvatar
                              name={ac.name}
                              logoUrl={ac.coverImageUrl || ac.logoUrl}
                              size={44}
                            />
                            <View style={{ flex: 1, minWidth: 0 }}>
                              <Text
                                style={[
                                  styles.entityName,
                                  { color: colors.text },
                                ]}
                                numberOfLines={1}
                              >
                                {ac.name}
                              </Text>
                              <Text
                                style={[
                                  styles.entitySub,
                                  { color: colors.muted },
                                ]}
                                numberOfLines={1}
                              >
                                {[ac.city, ac.state]
                                  .filter(Boolean)
                                  .join(", ") ||
                                  tr("Sports Academy", "स्पोर्ट्स एकेडमी")}
                              </Text>
                            </View>
                            <Pressable
                              disabled={busy}
                              onPress={(e) => {
                                e.stopPropagation();
                                void handleUnsaveAcademy(acId);
                              }}
                              style={[
                                styles.entityBookmarkBtn,
                                { backgroundColor: colors.brandSoft },
                              ]}
                              accessibilityLabel="Remove from saved"
                              hitSlop={6}
                            >
                              {busy ? (
                                <ActivityIndicator
                                  size="small"
                                  color={colors.brand}
                                />
                              ) : (
                                <Bookmark
                                  size={16}
                                  color={colors.brand}
                                  fill={colors.brand}
                                />
                              )}
                            </Pressable>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ) : null}

                {showTeams && savedTeams.length > 0 ? (
                  <View style={styles.section}>
                    {activeTab === "all" ? (
                      <Text
                        style={[styles.sectionTitle, { color: colors.muted }]}
                      >
                        {tr("Saved Teams", "सेव की गई टीम्स")} (
                        {savedTeams.length})
                      </Text>
                    ) : null}
                    <View style={styles.rowList}>
                      {savedTeams.map((team) => {
                        const busy = busyId === `team:${team.id}`;
                        return (
                          <Pressable
                            key={team.id}
                            onPress={() =>
                              navigateTo(
                                `/teams/${encodeURIComponent(team.id)}`,
                              )
                            }
                            style={({ pressed }) => [
                              styles.entityCard,
                              {
                                backgroundColor: isDark
                                  ? colors.surfaceElevated
                                  : colors.surfaceMuted,
                                borderColor: colors.border,
                                opacity: pressed ? 0.85 : 1,
                              },
                            ]}
                          >
                            <TeamAvatar
                              name={team.name}
                              logoUrl={team.logoUrl}
                              size={44}
                            />
                            <View style={{ flex: 1, minWidth: 0 }}>
                              <Text
                                style={[
                                  styles.entityName,
                                  { color: colors.text },
                                ]}
                                numberOfLines={1}
                              >
                                {team.name}
                              </Text>
                              <Text
                                style={[
                                  styles.entitySub,
                                  { color: colors.muted },
                                ]}
                                numberOfLines={1}
                              >
                                {team.sportType || tr("Team", "टीम")}
                              </Text>
                            </View>
                            <Pressable
                              disabled={busy}
                              onPress={(e) => {
                                e.stopPropagation();
                                void handleUnsaveTeam(team.id);
                              }}
                              style={[
                                styles.entityBookmarkBtn,
                                { backgroundColor: colors.brandSoft },
                              ]}
                              accessibilityLabel="Remove from saved"
                              hitSlop={6}
                            >
                              {busy ? (
                                <ActivityIndicator
                                  size="small"
                                  color={colors.brand}
                                />
                              ) : (
                                <Bookmark
                                  size={16}
                                  color={colors.brand}
                                  fill={colors.brand}
                                />
                              )}
                            </Pressable>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ) : null}
              </>
            )}
          </ScrollView>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    overflow: "hidden",
  },
  headerZone: { flexShrink: 0 },
  handleWrap: { alignItems: "center", paddingTop: 10, paddingBottom: 4 },
  handle: { width: 46, height: 5, borderRadius: 3 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  title: { fontSize: 16.5, fontWeight: "800", letterSpacing: 0.1 },
  sub: { fontSize: 11.5, marginTop: 2 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  tabsOuter: {
    flexGrow: 0,
    flexShrink: 0,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tabsBar: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    alignItems: "center",
  },
  tabChip: {
    height: 38,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
  },
  tabChipText: { fontSize: 12.5, fontWeight: "700", lineHeight: 16 },
  tabBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  tabBadgeText: {
    fontSize: 10.5,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },

  scroll: { flex: 1 },
  body: { padding: 16, paddingBottom: 32, gap: 18 },

  centerBox: { paddingVertical: 48, alignItems: "center", gap: 12 },
  centerText: { fontSize: 12.5, fontWeight: "600" },

  emptyBox: {
    paddingVertical: 40,
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 20,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { fontSize: 15.5, fontWeight: "800", textAlign: "center" },
  emptyDesc: {
    fontSize: 13,
    textAlign: "center",
    maxWidth: 300,
    lineHeight: 19,
  },
  ctaBtn: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 999,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  ctaBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 0.1,
  },

  section: { gap: 11 },
  sectionTitle: {
    fontSize: 11.5,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },

  grid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  gridTile: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
  },
  gridImg: { width: "100%", height: "100%" },
  gridTextTile: {
    flex: 1,
    padding: 10,
    justifyContent: "space-between",
  },
  gridTextTag: {
    fontSize: 9.5,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  gridTextBody: { fontSize: 11, fontWeight: "600", lineHeight: 14 },
  clipPill: {
    position: "absolute",
    top: 7,
    left: 7,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 7,
    backgroundColor: "rgba(0,0,0,0.72)",
  },
  unsaveDot: {
    position: "absolute",
    top: 7,
    right: 7,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
  },

  rowList: { gap: 8 },
  entityCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 11,
    paddingRight: 12,
    borderRadius: 15,
    borderWidth: 1,
  },
  entityName: { fontSize: 14, fontWeight: "700" },
  entitySub: { fontSize: 12, marginTop: 2 },
  entityBookmarkBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
});
