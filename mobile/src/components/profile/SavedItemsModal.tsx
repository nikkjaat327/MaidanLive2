import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { router } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ResizeMode, Video } from 'expo-av';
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
} from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { resolveApiMediaUrl } from '../../api/client';
import { scrollTabIntoSmartView } from '../../utils/smartTabScroll';
import { communityApi, type SocialPostData } from '../../services/communityApi';
import { academiesApi, type AcademyData } from '../../services/academiesApi';
import { teamsApi } from '../../services/teamsApi';
import { TeamAvatar } from '../home/TeamAvatar';

type SavedFilterTab =
  | 'all'
  | 'posts'
  | 'clips'
  | 'tournaments'
  | 'academies'
  | 'teams';

const VIDEO_EXT_RE = /\.(mp4|mov|webm|m4v|mkv|avi|m3u8)(\?|#|$)/i;

function extractYouTubeId(url: string): string | null {
  const m = (url || '').match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/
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
    return { thumbUrl: '', videoUrl: '', isVideo: false, mediaCount: 0 };
  }
  const rawUrl = resolveApiMediaUrl(first.url || '');
  const rawThumb = resolveApiMediaUrl(first.thumbnailUrl || '');
  const isVideo = first.type === 'video' || VIDEO_EXT_RE.test(rawUrl);

  if (isVideo) {
    if (rawThumb && !VIDEO_EXT_RE.test(rawThumb)) {
      return { thumbUrl: rawThumb, videoUrl: rawUrl, isVideo: true, mediaCount: items.length };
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
    return { thumbUrl: '', videoUrl: rawUrl, isVideo: true, mediaCount: items.length };
  }

  return {
    thumbUrl: rawThumb || rawUrl,
    videoUrl: '',
    isVideo: false,
    mediaCount: items.length,
  };
}

function isClipPost(post: SocialPostData): boolean {
  if (post.category === 'MATCH_MEDIA') return true;
  return Boolean(post.mediaItems?.some((m) => m.type === 'video'));
}

function isTournamentPost(post: SocialPostData): boolean {
  return (
    Boolean(post.linkedTournament) ||
    post.category === 'TOURNAMENT_ANNOUNCEMENT'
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

  const [activeTab, setActiveTab] = useState<SavedFilterTab>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const tabScrollRef = useRef<ScrollView>(null);
  const tabScrollWidthRef = useRef(0);
  const tabContentWidthRef = useRef(0);
  const tabLayoutsRef = useRef<Record<string, { x: number; width: number }>>({});

  const ORDERED_TAB_IDS: SavedFilterTab[] = [
    'all',
    'posts',
    'clips',
    'tournaments',
    'academies',
    'teams',
  ];

  const scrollTabIntoView = useCallback((tabId: SavedFilterTab) => {
    scrollTabIntoSmartView(
      tabScrollRef,
      tabScrollWidthRef.current || 320,
      tabContentWidthRef.current,
      tabLayoutsRef.current,
      ORDERED_TAB_IDS,
      tabId,
      true
    );
  }, []);

  useEffect(() => {
    if (visible) setActiveTab('all');
  }, [visible]);

  const savedPostsQuery = useQuery({
    queryKey: ['savedHub', 'posts', user?.id || 'guest'],
    queryFn: () => communityApi.listPosts({ savedOnly: true, limit: 60 }),
    enabled: visible && Boolean(user),
    staleTime: 15_000,
  });

  const academyBookmarkIdsQuery = useQuery({
    queryKey: ['savedHub', 'academyIds', user?.id || 'guest'],
    queryFn: () => academiesApi.getMyBookmarks(),
    enabled: visible && Boolean(user),
    staleTime: 15_000,
  });

  const savedAcademiesQuery = useQuery({
    queryKey: [
      'savedHub',
      'academies',
      user?.id || 'guest',
      (academyBookmarkIdsQuery.data || []).join(','),
    ],
    queryFn: async () => {
      const ids = academyBookmarkIdsQuery.data || [];
      if (ids.length === 0) return [] as AcademyData[];
      const settled = await Promise.allSettled(
        ids.slice(0, 30).map((aid) => academiesApi.getAcademyDetail(aid))
      );
      return settled
        .filter(
          (r): r is PromiseFulfilledResult<AcademyData> => r.status === 'fulfilled'
        )
        .map((r) => r.value);
    },
    enabled: visible && Boolean(user) && Array.isArray(academyBookmarkIdsQuery.data),
    staleTime: 15_000,
  });

  const allTeamsQuery = useQuery({
    queryKey: ['teams', 'list'],
    queryFn: () => teamsApi.listTeams(),
    enabled: visible && Boolean(user),
    staleTime: 45_000,
  });

  const savedPosts = savedPostsQuery.data?.posts || [];
  const savedAcademies = savedAcademiesQuery.data || [];

  const followedTeamIds = useMemo(
    () => new Set(user?.followedTeamIds || []),
    [user?.followedTeamIds]
  );

  const savedTeams = useMemo(
    () => (allTeamsQuery.data || []).filter((t) => followedTeamIds.has(t.id)),
    [allTeamsQuery.data, followedTeamIds]
  );

  const clipPosts = useMemo(
    () => savedPosts.filter((p) => isClipPost(p)),
    [savedPosts]
  );
  const tournamentPosts = useMemo(
    () => savedPosts.filter((p) => isTournamentPost(p)),
    [savedPosts]
  );
  const regularPosts = useMemo(
    () => savedPosts.filter((p) => !isClipPost(p) && !isTournamentPost(p)),
    [savedPosts]
  );

  const totalCount = savedPosts.length + savedAcademies.length + savedTeams.length;
  const isLoading =
    savedPostsQuery.isLoading ||
    academyBookmarkIdsQuery.isLoading ||
    (Boolean(academyBookmarkIdsQuery.data?.length) && savedAcademiesQuery.isLoading);

  const tabs: Array<{
    id: SavedFilterTab;
    label: string;
    count: number;
    icon: typeof Bookmark;
  }> = [
    { id: 'all', label: tr('All', 'सभी'), count: totalCount, icon: Grid3x3 },
    { id: 'posts', label: tr('Posts', 'पोस्ट'), count: regularPosts.length, icon: Bookmark },
    { id: 'clips', label: tr('Clips', 'रील्स/क्लिप्स'), count: clipPosts.length, icon: Film },
    {
      id: 'tournaments',
      label: tr('Tournaments', 'टूर्नामेंट'),
      count: tournamentPosts.length,
      icon: Trophy,
    },
    {
      id: 'academies',
      label: tr('Academies', 'एकेडमी'),
      count: savedAcademies.length,
      icon: Building2,
    },
    { id: 'teams', label: tr('Teams', 'टीम्स'), count: savedTeams.length, icon: Users },
  ];

  const handleUnsavePost = async (postId: string) => {
    setBusyId(`post:${postId}`);
    try {
      await communityApi.toggleBookmark(postId);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['savedHub'] }),
        qc.invalidateQueries({ queryKey: ['community'] }),
        qc.invalidateQueries({ queryKey: ['profile'] }),
      ]);
    } finally {
      setBusyId(null);
    }
  };

  const handleUnsaveAcademy = async (academyId: string) => {
    setBusyId(`academy:${academyId}`);
    try {
      await academiesApi.toggleBookmark(academyId);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['savedHub'] }),
        qc.invalidateQueries({ queryKey: ['academyBookmarks'] }),
        qc.invalidateQueries({ queryKey: ['profile'] }),
      ]);
    } finally {
      setBusyId(null);
    }
  };

  const handleUnsaveTeam = async (teamId: string) => {
    setBusyId(`team:${teamId}`);
    try {
      const res = await teamsApi.unfollowTeam(teamId);
      if (user) {
        setUser({ ...user, followedTeamIds: res.followedTeamIds });
      }
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['teams'] }),
        qc.invalidateQueries({ queryKey: ['savedHub'] }),
      ]);
    } finally {
      setBusyId(null);
    }
  };

  const displayedPosts =
    activeTab === 'all'
      ? savedPosts
      : activeTab === 'posts'
      ? regularPosts
      : activeTab === 'clips'
      ? clipPosts
      : activeTab === 'tournaments'
      ? tournamentPosts
      : [];

  const showAcademies = activeTab === 'all' || activeTab === 'academies';
  const showTeams = activeTab === 'all' || activeTab === 'teams';
  const hasVisibleItems =
    displayedPosts.length > 0 ||
    (showAcademies && savedAcademies.length > 0) ||
    (showTeams && savedTeams.length > 0);

  const gridTileSize = Math.floor((Math.min(width, 520) - 32 - 12) / 3);

  const navigateTo = (route: string) => {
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
      onRequestClose={onClose}
    >
      <Pressable
        style={[styles.backdrop, { backgroundColor: colors.overlay }]}
        onPress={onClose}
      >
        <Pressable
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, borderColor: colors.borderStrong },
          ]}
          onPress={() => {}}
        >
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View style={styles.headerLeft}>
              <View style={[styles.headerIcon, { backgroundColor: colors.brandSoft }]}>
                <Bookmark size={18} color={colors.brand} fill={colors.brand} />
              </View>
              <View>
                <Text style={[styles.title, { color: colors.text }]}>
                  {tr('Saved', 'सेव किया गया')}
                </Text>
                <Text style={[styles.sub, { color: colors.muted }]}>
                  {tr(
                    `${totalCount} saved item${totalCount === 1 ? '' : 's'}`,
                    `${totalCount} आइटम सेव किए गए`
                  )}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.surfaceMuted }]}
              hitSlop={8}
            >
              <X size={18} color={colors.textBody} />
            </Pressable>
          </View>

          {/* Auto-scrolling Category Filter Tabs */}
          <View
            style={[
              styles.tabsOuter,
              { borderBottomColor: colors.border, backgroundColor: colors.surface },
            ]}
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
                      setActiveTab(tab.id);
                      scrollTabIntoView(tab.id);
                    }}
                    style={({ pressed }) => [
                      styles.tabChip,
                      {
                        backgroundColor: active
                          ? colors.brand
                          : isDark
                            ? 'rgba(255,255,255,0.06)'
                            : '#F1F5F9',
                        borderColor: active ? colors.brand : colors.border,
                      },
                      pressed && { opacity: 0.85 },
                    ]}
                  >
                    <Icon
                      size={14}
                      color={active ? '#FFFFFF' : colors.textBody}
                      strokeWidth={active ? 2.4 : 2}
                    />
                    <Text
                      style={[
                        styles.tabChipText,
                        { color: active ? '#FFFFFF' : colors.text },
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
                            ? 'rgba(255,255,255,0.24)'
                            : isDark
                              ? 'rgba(255,255,255,0.10)'
                              : '#E2E8F0',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.tabBadgeText,
                          { color: active ? '#FFFFFF' : colors.textBody },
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

          {/* Content */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}
          >
            {isLoading ? (
              <View style={styles.centerBox}>
                <ActivityIndicator size="small" color={colors.brand} />
              </View>
            ) : !hasVisibleItems ? (
              <View style={styles.emptyBox}>
                <View style={[styles.emptyIcon, { backgroundColor: colors.brandSoft }]}>
                  <Bookmark size={24} color={colors.brand} />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  {tr('Nothing saved here yet', 'यहाँ अभी कुछ भी सेव नहीं है')}
                </Text>
                <Text style={[styles.emptyDesc, { color: colors.muted }]}>
                  {tr(
                    'Tap the bookmark icon on posts, clips, academies, or teams to view them here.',
                    'पोस्ट, क्लिप्स, एकेडमी या टीम पर बुकमार्क आइकन दबाएं ताकि वे यहाँ दिखें।'
                  )}
                </Text>
                <Pressable
                  onPress={() =>
                    navigateTo(
                      activeTab === 'academies'
                        ? '/academies'
                        : activeTab === 'teams'
                        ? '/teams'
                        : '/updates'
                    )
                  }
                  style={[styles.ctaBtn, { backgroundColor: colors.brand }]}
                >
                  <Text style={styles.ctaBtnText}>
                    {activeTab === 'academies'
                      ? tr('Explore Academies', 'एकेडमी देखें')
                      : activeTab === 'teams'
                      ? tr('Explore Teams', 'टीम्स देखें')
                      : tr('Explore Updates', 'एक्सप्लोर देखें')}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <>
                {/* Instagram-style 3-column media grid */}
                {displayedPosts.length > 0 ? (
                  <View style={styles.section}>
                    {activeTab === 'all' ? (
                      <Text style={[styles.sectionTitle, { color: colors.muted }]}>
                        {tr('Posts & Clips', 'पोस्ट्स व क्लिप्स')} ({displayedPosts.length})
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
                              navigateTo(`/updates/${encodeURIComponent(post.id)}`)
                            }
                            style={[
                              styles.gridTile,
                              {
                                width: gridTileSize,
                                height: gridTileSize,
                                backgroundColor: isDark
                                  ? colors.surfaceElevated
                                  : colors.surfaceMuted,
                                borderColor: colors.border,
                              },
                            ]}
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
                                  style={[styles.gridTextTag, { color: colors.brand }]}
                                  numberOfLines={1}
                                >
                                  {post.category.replace(/_/g, ' ')}
                                </Text>
                                <Text
                                  style={[styles.gridTextBody, { color: colors.text }]}
                                  numberOfLines={3}
                                >
                                  {post.caption || post.author?.name || tr('Saved update', 'सेव पोस्ट')}
                                </Text>
                              </View>
                            )}
                            {clip ? (
                              <View style={styles.clipPill}>
                                <Play size={10} color="#FFFFFF" fill="#FFFFFF" />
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
                              hitSlop={6}
                              style={styles.unsaveDot}
                            >
                              {busy ? (
                                <ActivityIndicator size="small" color={colors.brand} />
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

                {/* Saved Academies */}
                {showAcademies && savedAcademies.length > 0 ? (
                  <View style={styles.section}>
                    {activeTab === 'all' ? (
                      <Text style={[styles.sectionTitle, { color: colors.muted }]}>
                        {tr('Saved Academies', 'सेव की गई एकेडमी')} ({savedAcademies.length})
                      </Text>
                    ) : null}
                    <View style={styles.rowList}>
                      {savedAcademies.map((ac) => {
                        const acId = String(ac.id || ac._id || '');
                        const busy = busyId === `academy:${acId}`;
                        return (
                          <Pressable
                            key={acId}
                            onPress={() =>
                              navigateTo(`/academies/${encodeURIComponent(acId)}`)
                            }
                            style={[
                              styles.entityCard,
                              {
                                backgroundColor: isDark
                                  ? colors.surfaceElevated
                                  : colors.surfaceMuted,
                                borderColor: colors.border,
                              },
                            ]}
                          >
                            <TeamAvatar
                              name={ac.name}
                              logoUrl={ac.coverImageUrl || ac.logoUrl}
                              size={42}
                            />
                            <View style={{ flex: 1, minWidth: 0 }}>
                              <Text
                                style={[styles.entityName, { color: colors.text }]}
                                numberOfLines={1}
                              >
                                {ac.name}
                              </Text>
                              <Text
                                style={[styles.entitySub, { color: colors.muted }]}
                                numberOfLines={1}
                              >
                                {[ac.city, ac.state].filter(Boolean).join(', ') ||
                                  tr('Sports Academy', 'स्पोर्ट्स एकेडमी')}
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
                            >
                              {busy ? (
                                <ActivityIndicator size="small" color={colors.brand} />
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

                {/* Saved / Followed Teams */}
                {showTeams && savedTeams.length > 0 ? (
                  <View style={styles.section}>
                    {activeTab === 'all' ? (
                      <Text style={[styles.sectionTitle, { color: colors.muted }]}>
                        {tr('Saved Teams', 'सेव की गई टीम्स')} ({savedTeams.length})
                      </Text>
                    ) : null}
                    <View style={styles.rowList}>
                      {savedTeams.map((team) => {
                        const busy = busyId === `team:${team.id}`;
                        return (
                          <Pressable
                            key={team.id}
                            onPress={() =>
                              navigateTo(`/teams/${encodeURIComponent(team.id)}`)
                            }
                            style={[
                              styles.entityCard,
                              {
                                backgroundColor: isDark
                                  ? colors.surfaceElevated
                                  : colors.surfaceMuted,
                                borderColor: colors.border,
                              },
                            ]}
                          >
                            <TeamAvatar
                              name={team.name}
                              logoUrl={team.logoUrl}
                              size={42}
                            />
                            <View style={{ flex: 1, minWidth: 0 }}>
                              <Text
                                style={[styles.entityName, { color: colors.text }]}
                                numberOfLines={1}
                              >
                                {team.name}
                              </Text>
                              <Text
                                style={[styles.entitySub, { color: colors.muted }]}
                                numberOfLines={1}
                              >
                                {team.sportType || tr('Team', 'टीम')}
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
                            >
                              {busy ? (
                                <ActivityIndicator size="small" color={colors.brand} />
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
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '88%',
    minHeight: '55%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  sub: {
    fontSize: 11.5,
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsOuter: {
    flexGrow: 0,
    flexShrink: 0,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tabsBar: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 8,
    alignItems: 'center',
  },
  tabChip: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 13,
    borderRadius: 999,
    borderWidth: 1,
  },
  tabChipText: {
    fontSize: 12.5,
    fontWeight: '700',
    lineHeight: 16,
  },
  tabBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  body: {
    padding: 16,
    paddingBottom: 32,
    gap: 18,
  },
  centerBox: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  emptyBox: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 10,
  },
  emptyIcon: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  emptyDesc: {
    fontSize: 12.5,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 18,
  },
  ctaBtn: {
    marginTop: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  ctaBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 11.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  gridTile: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  gridImg: {
    width: '100%',
    height: '100%',
  },
  gridTextTile: {
    flex: 1,
    padding: 8,
    justifyContent: 'space-between',
  },
  gridTextTag: {
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  gridTextBody: {
    fontSize: 10.5,
    fontWeight: '600',
    lineHeight: 14,
  },
  clipPill: {
    position: 'absolute',
    top: 6,
    left: 6,
    paddingHorizontal: 5,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(0,0,0,0.65)',
  },
  unsaveDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowList: {
    gap: 8,
  },
  entityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  entityName: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  entitySub: {
    fontSize: 11.5,
    marginTop: 1,
  },
  entityBookmarkBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
