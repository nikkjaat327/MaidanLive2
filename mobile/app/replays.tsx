import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Stack, router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Film,
  Lock,
  LogIn,
  Play,
  RefreshCw,
  Search,
  X,
} from 'lucide-react-native';
import { homeApi } from '../src/services/homeApi';
import { useAuth } from '../src/context/AuthContext';
import { usePreferences } from '../src/context/PreferencesContext';
import { useLanguage } from '../src/context/LanguageContext';
import { extractApiError } from '../src/api/client';
import { CachedImage } from '../src/components/common/CachedImage';
import { LiveStreamData } from '../src/types/models';
import { COLORS } from '../src/theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../src/theme/themedPalette';
import {
  getHeroScoreParts,
  resolveStreamThumbnailUrl,
} from '../src/utils/formatters';
import { TeamAvatar } from '../src/components/home/TeamAvatar';
import { SportGlyph } from '../src/components/home/SportGlyph';

type ArchiveTab = 'highlights' | 'replays';
const SPORTS = ['ALL', 'Cricket', 'Kabaddi', 'Football', 'Volleyball', 'Other'] as const;

export default function ReplaysScreen() {
  const { COLORS } = useThemedColors();
  const { tr } = useLanguage();
  const styles = useScreenStyles();
  const { user, loading: authLoading } = useAuth();
  const { spoilerFree, toggleSpoilerFree } = usePreferences();
  const isAuthenticated = Boolean(user);

  const [activeTab, setActiveTab] = useState<ArchiveTab>('highlights');
  const [sportFilter, setSportFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const streamsQuery = useQuery({
    queryKey: ['streams', 'archive'],
    queryFn: () => homeApi.getStreams(),
    staleTime: 30_000,
  });

  const replaysQuery = useQuery({
    queryKey: ['replays', sportFilter],
    queryFn: () => homeApi.getReplays(sportFilter),
    enabled: !authLoading && isAuthenticated,
    staleTime: 30_000,
  });

  const allStreams = streamsQuery.data ?? [];
  const replays = isAuthenticated ? replaysQuery.data ?? [] : [];

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        streamsQuery.refetch(),
        isAuthenticated ? replaysQuery.refetch() : Promise.resolve(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [streamsQuery, replaysQuery, isAuthenticated]);

  const completedList = useMemo(() => {
    return allStreams
      .filter((s) => s.status === 'ENDED')
      .sort((a, b) => {
        const aTime =
          new Date(a.endedAt || a.matchDate || a.startedAt || a.createdAt || 0).getTime() || 0;
        const bTime =
          new Date(b.endedAt || b.matchDate || b.startedAt || b.createdAt || 0).getTime() || 0;
        return bTime - aTime;
      });
  }, [allStreams]);

  const highlightsList = useMemo(() => {
    const merged = new Map<string, LiveStreamData>();
    for (const r of replays) merged.set(r.id, r);
    for (const c of completedList) {
      if (!merged.has(c.id)) merged.set(c.id, c);
    }
    return Array.from(merged.values()).sort((a, b) => {
      const aTime =
        new Date(a.endedAt || a.matchDate || a.startedAt || a.createdAt || 0).getTime() || 0;
      const bTime =
        new Date(b.endedAt || b.matchDate || b.startedAt || b.createdAt || 0).getTime() || 0;
      return bTime - aTime;
    });
  }, [replays, completedList]);

  const matchesFilter = useCallback(
    (item: LiveStreamData) => {
      if (sportFilter !== 'ALL') {
        const sp = item.gameName || item.score?.sportType || '';
        if (sp !== sportFilter) return false;
      }
      const q = search.trim().toLowerCase();
      if (!q) return true;
      const hay = [
        item.matchTitle,
        item.teamAName,
        item.teamBName,
        item.tournamentName,
        item.location,
        item.gameName,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    },
    [sportFilter, search]
  );

  const visibleItems = useMemo(() => {
    const base = activeTab === 'replays' ? replays : highlightsList;
    return base.filter(matchesFilter);
  }, [activeTab, replays, highlightsList, matchesFilter]);

  const isLoading =
    activeTab === 'replays'
      ? authLoading || (isAuthenticated && replaysQuery.isPending && replays.length === 0)
      : streamsQuery.isPending && allStreams.length === 0;

  const errorMessage =
    activeTab === 'replays' && isAuthenticated && replaysQuery.isError && replays.length === 0
      ? extractApiError(replaysQuery.error, 'Unable to load replays.')
      : activeTab === 'highlights' && streamsQuery.isError && allStreams.length === 0
      ? extractApiError(streamsQuery.error, 'Unable to load completed matches.')
      : null;

  const renderCard = ({ item }: { item: LiveStreamData }) => {
    const thumb = resolveStreamThumbnailUrl(item, true);
    const score = getHeroScoreParts(item);
    const sportName = item.gameName || item.score?.sportType || 'Match';

    return (
      <Pressable
        onPress={() => router.push(`/match/${item.id}`)}
        style={styles.card}
        accessibilityRole="button"
      >
        <View style={styles.thumbWrap}>
          {thumb ? (
            <CachedImage uri={thumb} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : (
            <View style={[StyleSheet.absoluteFill, styles.thumbFallback]}>
              <Film size={26} color={COLORS.textMuted} />
            </View>
          )}
          <View style={styles.thumbBadge}>
            <Play size={10} color={COLORS.white} fill={COLORS.white} />
            <Text style={styles.thumbBadgeText}>REPLAY</Text>
          </View>
        </View>

        <View style={styles.cardBody}>
          <View style={styles.metaRow}>
            <SportGlyph sport={sportName} size={14} />
            <Text style={styles.metaText} numberOfLines={1}>
              {item.tournamentName || sportName}
            </Text>
          </View>

          <View style={styles.teamRow}>
            <View style={styles.teamLeft}>
              <TeamAvatar name={item.teamAName} logoUrl={item.teamALogo} size={22} />
              <Text style={styles.teamName} numberOfLines={1}>
                {item.teamAName}
              </Text>
            </View>
            <Text style={styles.scoreText}>{spoilerFree ? '•••' : score.teamAText}</Text>
          </View>

          <View style={styles.teamRow}>
            <View style={styles.teamLeft}>
              <TeamAvatar name={item.teamBName} logoUrl={item.teamBLogo} size={22} />
              <Text style={styles.teamName} numberOfLines={1}>
                {item.teamBName}
              </Text>
            </View>
            <Text style={styles.scoreText}>{spoilerFree ? '•••' : score.teamBText}</Text>
          </View>

          <Text style={styles.footerText} numberOfLines={1}>
            {spoilerFree
              ? tr('Scores hidden · Tap to watch', 'स्कोर छुपा है · देखने के लिए टैप करें')
              : item.score?.finalSummary || item.location || tr('Completed match', 'पूरा हुआ मैच')}
          </Text>
        </View>
      </Pressable>
    );
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: tr('Replays & Highlights', 'रीप्ले और हाइलाइट्स'),
          headerRight: () => (
            <Pressable
              onPress={toggleSpoilerFree}
              style={[styles.spoilerBtn, spoilerFree && styles.spoilerBtnActive]}
              hitSlop={8}
            >
              {spoilerFree ? (
                <EyeOff size={14} color={COLORS.white} />
              ) : (
                <Eye size={14} color={COLORS.textSecondary} />
              )}
              <Text style={[styles.spoilerText, spoilerFree && { color: COLORS.white }]}>
                {spoilerFree ? tr('Hidden', 'छुपा हुआ') : tr('Scores', 'स्कोर')}
              </Text>
            </Pressable>
          ),
        }}
      />

      <View style={styles.container}>
        <View style={styles.controls}>
          <View style={styles.tabsRow}>
            {([
              { key: 'highlights', label: `${tr('Highlights', 'हाइलाइट्स')} (${highlightsList.length})` },
              { key: 'replays', label: `${tr('Full Replays', 'पूरे रीप्ले')}${isAuthenticated ? ` (${replays.length})` : ''}` },
            ] as const).map((tab) => {
              const active = activeTab === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => setActiveTab(tab.key)}
                  style={[styles.tabBtn, active && styles.tabBtnActive]}
                >
                  <Text style={[styles.tabText, active && styles.tabTextActive]}>
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.searchWrap}>
            <Search size={16} color={COLORS.textMuted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder={tr('Search teams, match, tournament...', 'टीम, मैच, टूर्नामेंट खोजें...')}
              placeholderTextColor={COLORS.textMuted}
              style={styles.searchInput}
              autoCorrect={false}
            />
            {search.length > 0 ? (
              <Pressable onPress={() => setSearch('')} hitSlop={8}>
                <X size={16} color={COLORS.textSecondary} />
              </Pressable>
            ) : null}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.sportsRow}
          >
            {SPORTS.map((sp) => {
              const active = sportFilter === sp;
              return (
                <Pressable
                  key={sp}
                  onPress={() => setSportFilter(sp)}
                  style={[styles.sportChip, active && styles.sportChipActive]}
                >
                  <Text
                    style={[
                      styles.sportChipText,
                      active && styles.sportChipTextActive,
                    ]}
                  >
                    {sp === 'ALL' ? 'All Sports' : sp}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {activeTab === 'replays' && !authLoading && !isAuthenticated ? (
          <View style={styles.centerBox}>
            <View style={styles.lockIcon}>
              <Lock size={22} color={COLORS.brand} />
            </View>
            <Text style={styles.emptyTitle}>Sign in to watch full replays</Text>
            <Text style={styles.centerText}>
              Full replay archives require a MaidanLive account.
            </Text>
            <Pressable onPress={() => router.push('/login')} style={styles.primaryBtn}>
              <LogIn size={15} color={COLORS.white} />
              <Text style={styles.primaryBtnText}>Sign In</Text>
            </Pressable>
          </View>
        ) : isLoading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="small" color={COLORS.brand} />
            <Text style={styles.centerText}>Loading archive...</Text>
          </View>
        ) : errorMessage ? (
          <View style={styles.centerBox}>
            <AlertCircle size={24} color={COLORS.live} />
            <Text style={styles.emptyTitle}>Couldn't load replays</Text>
            <Text style={styles.centerText}>{errorMessage}</Text>
            <Pressable onPress={() => void onRefresh()} style={styles.primaryBtn}>
              <RefreshCw size={14} color={COLORS.white} />
              <Text style={styles.primaryBtnText}>Retry</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={visibleItems}
            keyExtractor={(item) => item.id}
            renderItem={renderCard}
            contentContainerStyle={styles.listContent}
            ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={COLORS.brand}
                colors={[COLORS.brand]}
                progressBackgroundColor={COLORS.surface}
              />
            }
            ListEmptyComponent={
              <View style={styles.centerBox}>
                <Film size={26} color={COLORS.textMuted} />
                <Text style={styles.emptyTitle}>No replays found</Text>
                <Text style={styles.centerText}>
                  {sportFilter !== 'ALL' || search.trim()
                    ? 'Try clearing your sport or search filter.'
                    : 'Completed matches and published replays will appear here.'}
                </Text>
              </View>
            }
          />
        )}
      </View>
    </>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  spoilerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  spoilerBtnActive: {
    backgroundColor: COLORS.brand,
    borderColor: COLORS.brand,
  },
  spoilerText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  controls: {
    paddingTop: 12,
    paddingBottom: 10,
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: COLORS.brandSoft,
    borderColor: COLORS.brand,
  },
  tabText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  tabTextActive: {
    color: COLORS.brand,
  },
  searchWrap: {
    marginHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
  },
  searchInput: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 13,
    paddingVertical: 0,
  },
  sportsRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  sportChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sportChipActive: {
    backgroundColor: COLORS.brand,
    borderColor: COLORS.brand,
  },
  sportChipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  sportChipTextActive: {
    color: COLORS.white,
  },
  listContent: {
    padding: 16,
    paddingBottom: 28,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    overflow: 'hidden',
  },
  thumbWrap: {
    height: 152,
    backgroundColor: COLORS.surfaceMuted,
  },
  thumbFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(7,13,26,0.8)',
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  thumbBadgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  cardBody: {
    padding: 13,
    gap: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    flexShrink: 1,
  },
  teamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  teamLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  teamName: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    flexShrink: 1,
  },
  scoreText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  footerText: {
    color: COLORS.textMuted,
    fontSize: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
    paddingTop: 8,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 10,
  },
  lockIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  centerText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
  primaryBtn: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.brand,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 11,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
});
