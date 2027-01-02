import { useEffect, useState, useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Stack, router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import * as SecureStore from 'expo-secure-store';
import {
  AlertCircle,
  Award,
  Briefcase,
  Building2,
  Calendar,
  Clock,
  Flame,
  IdCard,
  MapPin,
  QrCode,
  Radio,
  Search as SearchIcon,
  ShieldCheck,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react-native';
import { searchApi } from '../src/services/searchApi';
import { useAuth } from '../src/context/AuthContext';
import { useLanguage } from '../src/context/LanguageContext';
import { extractApiError } from '../src/api/client';
import { COLORS } from '../src/theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../src/theme/themedPalette';
import { formatTournamentDateRange } from '../src/utils/formatters';
import { TeamAvatar } from '../src/components/home/TeamAvatar';
import { MatchListRow } from '../src/components/home/HomeCards';

type SearchTab =
  | 'all'
  | 'matches'
  | 'tournaments'
  | 'teams'
  | 'players'
  | 'users'
  | 'academies'
  | 'posts'
  | 'venues'
  | 'organizers';

const RECENT_KEY = 'maidanlive_recent_searches_v1';

const TABS: Array<{ key: SearchTab; label: string; hi: string }> = [
  { key: 'all', label: 'All', hi: 'सभी' },
  { key: 'matches', label: 'Matches', hi: 'मैच' },
  { key: 'tournaments', label: 'Events', hi: 'टूर्नामेंट' },
  { key: 'teams', label: 'Teams', hi: 'टीमें' },
  { key: 'players', label: 'Players', hi: 'खिलाड़ी' },
  { key: 'users', label: 'Users', hi: 'यूज़र्स' },
  { key: 'academies', label: 'Academies', hi: 'एकेडमी' },
  { key: 'posts', label: 'Posts', hi: 'पोस्ट' },
  { key: 'venues', label: 'Venues', hi: 'स्थान' },
  { key: 'organizers', label: 'Organizers', hi: 'आयोजक' },
];

async function readRecent(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(RECENT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        : [];
    }
    // One-time migration from SecureStore
    const legacy = await SecureStore.getItemAsync(RECENT_KEY);
    if (legacy) {
      const parsed = JSON.parse(legacy);
      if (Array.isArray(parsed)) {
        const clean = parsed.filter(
          (s): s is string => typeof s === 'string' && s.trim().length > 0
        );
        await AsyncStorage.setItem(RECENT_KEY, JSON.stringify(clean.slice(0, 6)));
        void SecureStore.deleteItemAsync(RECENT_KEY).catch(() => {});
        return clean;
      }
    }
    return [];
  } catch {
    return [];
  }
}

async function writeRecent(list: string[]): Promise<void> {
  try {
    await AsyncStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 6)));
  } catch {
    // Ignore storage errors
  }
}

export default function SearchScreen() {
  const { user } = useAuth();
  const { COLORS } = useThemedColors();
  const { tr } = useLanguage();
  const styles = useScreenStyles();
  const [input, setInput] = useState('');
  const [debounced, setDebounced] = useState('');
  const [activeTab, setActiveTab] = useState<SearchTab>('all');
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    void readRecent().then(setRecent);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(input.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [input]);

  const searchQuery = useQuery({
    queryKey: ['global-search', user?.id || 'guest', debounced, activeTab],
    queryFn: ({ signal }) => searchApi.globalSearch(debounced, activeTab, signal),
    enabled: debounced.length >= 2,
    staleTime: 25_000,
  });

  useEffect(() => {
    if (!searchQuery.data || debounced.length < 2) return;
    setRecent((prev) => {
      const next = [
        debounced,
        ...prev.filter((s) => s.toLowerCase() !== debounced.toLowerCase()),
      ].slice(0, 6);
      void writeRecent(next);
      return next;
    });
  }, [searchQuery.data, debounced]);

  const results = debounced.length >= 2 ? searchQuery.data : null;

  const totalCount = results
    ? results.matches.length +
      results.tournaments.length +
      results.teams.length +
      results.players.length +
      results.users.length +
      results.academies.length +
      results.venues.length +
      results.posts.length +
      results.organizers.length
    : 0;

  const clearRecent = () => {
    void Haptics.selectionAsync().catch(() => {});
    setRecent([]);
    void writeRecent([]);
  };

  const removeRecentTerm = (term: string) => {
    void Haptics.selectionAsync().catch(() => {});
    setRecent((prev) => {
      const next = prev.filter((s) => s !== term);
      void writeRecent(next);
      return next;
    });
  };

  const quickActions = [
    { key: 'live', label: tr('Live Now', 'लाइव'), sub: tr('Active matches', 'चल रहे मैच'), icon: Radio, color: '#DC2626', route: '/(tabs)/live' },
    { key: 'qr', label: tr('Scan QR', 'QR स्कैन'), sub: tr('Player / Team ID', 'आईडी स्कैन'), icon: QrCode, color: COLORS.brand, route: '/qr-scanner' },
    { key: 'id', label: tr('My Player ID', 'मेरी प्लेयर आईडी'), sub: tr('Digital card', 'डिजिटल कार्ड'), icon: IdCard, color: '#0284C7', route: '/my-player-id' },
    { key: 'academies', label: tr('Academies', 'एकेडमी'), sub: tr('Trials & fees', 'ट्रायल और फीस'), icon: Building2, color: '#059669', route: '/academies' },
    { key: 'calendar', label: tr('Calendar', 'कैलेंडर'), sub: tr('Fixtures', 'आगामी मैच'), icon: Calendar, color: '#7C3AED', route: '/calendar' },
    { key: 'leaderboards', label: tr('Rankings', 'रैंकिंग'), sub: tr('Top performers', 'शीर्ष खिलाड़ी'), icon: Award, color: '#D97706', route: '/leaderboards' },
    { key: 'updates', label: tr('Updates', 'अपडेट्स'), sub: tr('Stories & posts', 'स्टोरी और पोस्ट'), icon: Flame, color: COLORS.brand, route: '/updates' },
    { key: 'following', label: tr('Following', 'फ़ॉलोइंग'), sub: tr('Your circle', 'आपका सर्कल'), icon: Users, color: '#0F766E', route: '/following' },
  ];

  return (
    <>
      <Stack.Screen options={{ title: tr('Search', 'खोजें') }} />
      <View style={styles.container}>
        {/* Search Input */}
        <View style={styles.searchBlock}>
          <View style={styles.searchWrap}>
            <SearchIcon size={17} color={COLORS.textMuted} />
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder={tr('Search matches, tournaments, teams, players...', 'मैच, टूर्नामेंट, टीमें, खिलाड़ी खोजें...')}
              placeholderTextColor={COLORS.textMuted}
              style={styles.searchInput}
              autoFocus
              returnKeyType="search"
              autoCorrect={false}
            />
            {input.length > 0 ? (
              <Pressable
                onPress={() => {
                  setInput('');
                  setDebounced('');
                }}
                hitSlop={8}
              >
                <X size={16} color={COLORS.textSecondary} />
              </Pressable>
            ) : null}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabsRow}
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => setActiveTab(tab.key)}
                  style={[styles.tabBtn, active && styles.tabBtnActive]}
                >
                  <Text style={[styles.tabText, active && styles.tabTextActive]}>
                    {tr(tab.label, tab.hi)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {debounced.length < 2 ? (
            <View style={styles.idleWrap}>
              {recent.length > 0 ? (
                <View style={styles.recentCard}>
                  <View style={styles.recentHeader}>
                    <View style={styles.inlineRow}>
                      <Clock size={14} color={COLORS.textMuted} />
                      <Text style={styles.sectionLabel}>{tr('Recent Searches', 'हालिया खोजें')}</Text>
                    </View>
                    <Pressable onPress={clearRecent} hitSlop={8}>
                      <Text style={styles.clearLink}>{tr('Clear', 'साफ़ करें')}</Text>
                    </Pressable>
                  </View>
                  <View style={styles.recentChips}>
                    {recent.map((term) => (
                      <View key={term} style={styles.recentChip}>
                        <Pressable
                          onPress={() => {
                            void Haptics.selectionAsync().catch(() => {});
                            setInput(term);
                          }}
                          style={styles.recentChipMain}
                        >
                          <Text style={styles.recentChipText}>{term}</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => removeRecentTerm(term)}
                          hitSlop={8}
                          accessibilityLabel={`Remove ${term}`}
                          style={styles.recentChipRemove}
                        >
                          <X size={12} color={COLORS.textMuted} />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}

              <View style={styles.quickSection}>
                <Text style={styles.sectionLabel}>
                  {tr('Quick Actions', 'त्वरित विकल्प')}
                </Text>
                <View style={styles.quickGrid}>
                  {quickActions.map((action) => {
                    const Icon = action.icon;
                    return (
                      <Pressable
                        key={action.key}
                        onPress={() => {
                          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                          router.push(action.route as never);
                        }}
                        style={styles.quickCard}
                      >
                        <View style={[styles.quickIconWrap, { backgroundColor: `${action.color}18` }]}>
                          <Icon size={18} color={action.color} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.quickTitle} numberOfLines={1}>
                            {action.label}
                          </Text>
                          <Text style={styles.quickSub} numberOfLines={1}>
                            {action.sub}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>
          ) : searchQuery.isPending && !results ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="small" color={COLORS.brand} />
              <Text style={styles.hintDesc}>{tr(`Searching for "${debounced}"...`, `"${debounced}" खोजा जा रहा है...`)}</Text>
            </View>
          ) : searchQuery.isError ? (
            <View style={styles.centerBox}>
              <AlertCircle size={22} color={COLORS.live} />
              <Text style={styles.hintTitle}>{tr('Search failed', 'खोज विफल रही')}</Text>
              <Text style={styles.hintDesc}>
                {extractApiError(searchQuery.error, tr('Please try again.', 'कृपया पुनः प्रयास करें।'))}
              </Text>
            </View>
          ) : totalCount === 0 ? (
            <View style={styles.centerBox}>
              <SearchIcon size={24} color={COLORS.textMuted} />
              <Text style={styles.hintTitle}>{tr(`No results for "${debounced}"`, `"${debounced}" के लिए कोई परिणाम नहीं`)}</Text>
              <Text style={styles.hintDesc}>
                {tr(
                  'Try another team name, player handle, city, or tournament.',
                  'कोई दूसरा टीम नाम, खिलाड़ी हैंडल, शहर या टूर्नामेंट आज़माएं।'
                )}
              </Text>
            </View>
          ) : (
            <View style={styles.resultsStack}>
              {results?.matches && results.matches.length > 0 ? (
                <View style={styles.group}>
                  <Text style={styles.groupTitle}>
                    {tr('Matches', 'मैच')} ({results.matches.length})
                  </Text>
                  {results.matches.map((m) => (
                    <MatchListRow
                      key={m.id}
                      stream={m}
                      onPress={() => router.push(`/match/${m.id}`)}
                    />
                  ))}
                </View>
              ) : null}

              {results?.tournaments && results.tournaments.length > 0 ? (
                <View style={styles.group}>
                  <Text style={styles.groupTitle}>
                    {tr('Tournaments', 'टूर्नामेंट')} ({results.tournaments.length})
                  </Text>
                  {results.tournaments.map((t) => (
                    <Pressable
                      key={t.id}
                      onPress={() => router.push(`/tournament/${t.id}`)}
                      style={styles.rowCard}
                    >
                      <View style={styles.iconCircle}>
                        <Trophy size={16} color={COLORS.brand} />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={styles.rowTitle} numberOfLines={1}>
                          {t.name}
                        </Text>
                        <Text style={styles.rowSub} numberOfLines={1}>
                          {[
                            t.sportType,
                            formatTournamentDateRange(t.startDate, t.endDate),
                            t.location,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              {results?.teams && results.teams.length > 0 ? (
                <View style={styles.group}>
                  <Text style={styles.groupTitle}>Teams ({results.teams.length})</Text>
                  {results.teams.map((tm, idx) => {
                    const teamId = tm.id || tm._id;
                    return (
                      <Pressable
                        key={teamId || `tm-${idx}`}
                        disabled={!teamId}
                        onPress={() => {
                          if (teamId) router.push(`/teams/${teamId}` as never);
                        }}
                        style={styles.rowCard}
                      >
                        <TeamAvatar name={tm.name} logoUrl={tm.logoUrl} size={38} />
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text style={styles.rowTitle}>{tm.name}</Text>
                          <Text style={styles.rowSub}>
                            {[tm.sportType, tm.city].filter(Boolean).join(' · ') || 'Team'}
                          </Text>
                        </View>
                        <Users size={15} color={COLORS.textMuted} />
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}

              {results?.players && results.players.length > 0 ? (
                <View style={styles.group}>
                  <Text style={styles.groupTitle}>
                    Players ({results.players.length})
                  </Text>
                  {results.players.map((pl, idx) => {
                    const playerKey = pl.uniquePlayerId || pl.id || pl._id;
                    return (
                      <Pressable
                        key={pl.id || pl._id || `pl-${idx}`}
                        disabled={!playerKey}
                        onPress={() => {
                          if (playerKey) {
                            router.push(`/verified-player/${encodeURIComponent(playerKey)}` as never);
                          }
                        }}
                        style={styles.rowCard}
                      >
                        <TeamAvatar name={pl.name} logoUrl={pl.photoUrl} size={38} />
                        <View style={{ flex: 1, gap: 2 }}>
                          <View style={styles.inlineRow}>
                            <Text style={styles.rowTitle} numberOfLines={1}>
                              {pl.name}
                            </Text>
                            {pl.isVerified ? (
                              <ShieldCheck size={13} color={COLORS.emerald} />
                            ) : null}
                          </View>
                          <Text style={styles.rowSub}>
                            {[pl.primaryRole, pl.city, pl.uniquePlayerId]
                              .filter(Boolean)
                              .join(' · ') || 'Player'}
                          </Text>
                        </View>
                        <UserCheck size={15} color={COLORS.textMuted} />
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}

              {results?.users && results.users.length > 0 ? (
                <View style={styles.group}>
                  <Text style={styles.groupTitle}>Users ({results.users.length})</Text>
                  {results.users.map((u) => {
                    const badgeLabel = u.isMutual
                      ? tr('Mutual', 'म्यूचुअल')
                      : u.isFollowedByMe || u.followStatus === 'ACCEPTED'
                        ? tr('Followed', 'फ़ॉलो किया')
                        : u.followStatus === 'PENDING'
                          ? tr('Requested', 'अनुरोधित')
                          : '';
                    return (
                      <Pressable
                        key={u.id}
                        onPress={() => {
                          const target = u.id || u.username;
                          if (target) {
                            router.push(`/users/${encodeURIComponent(target)}` as never);
                          }
                        }}
                        style={styles.rowCard}
                      >
                        <TeamAvatar name={u.name} logoUrl={u.avatarUrl} size={38} />
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text style={styles.rowTitle}>{u.name}</Text>
                          <Text style={styles.rowSub}>
                            @{u.username}
                            {u.city ? ` · ${u.city}` : ''}
                          </Text>
                        </View>
                        {badgeLabel ? (
                          <View
                            style={{
                              paddingHorizontal: 9,
                              paddingVertical: 4,
                              borderRadius: 8,
                              backgroundColor: u.isMutual
                                ? COLORS.brandSoft
                                : u.followStatus === 'PENDING'
                                  ? 'rgba(245,158,11,0.14)'
                                  : COLORS.emeraldSoft,
                              borderWidth: 1,
                              borderColor: u.isMutual
                                ? 'rgba(255,107,0,0.38)'
                                : u.followStatus === 'PENDING'
                                  ? 'rgba(245,158,11,0.4)'
                                  : 'rgba(16,185,129,0.35)',
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 10.5,
                                fontWeight: '800',
                                color: u.isMutual
                                  ? COLORS.brand
                                  : u.followStatus === 'PENDING'
                                    ? COLORS.amber
                                    : COLORS.emerald,
                              }}
                            >
                              {badgeLabel}
                            </Text>
                          </View>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}

              {results?.academies && results.academies.length > 0 ? (
                <View style={styles.group}>
                  <Text style={styles.groupTitle}>
                    Academies ({results.academies.length})
                  </Text>
                  {results.academies.map((ac) => (
                    <Pressable
                      key={ac.id}
                      onPress={() => router.push(`/academies/${encodeURIComponent(ac.id)}` as never)}
                      style={styles.rowCard}
                    >
                      <View style={styles.iconCircle}>
                        <Building2 size={16} color={COLORS.brand} />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={styles.rowTitle}>{ac.name}</Text>
                        <Text style={styles.rowSub}>
                          {[ac.city, ac.sports?.join(', ')].filter(Boolean).join(' · ') ||
                            'Sports Academy'}
                        </Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              {results?.venues && results.venues.length > 0 ? (
                <View style={styles.group}>
                  <Text style={styles.groupTitle}>Venues ({results.venues.length})</Text>
                  {results.venues.map((v, idx) => (
                    <View key={v.id || v._id || `v-${idx}`} style={styles.rowCard}>
                      <View style={styles.iconCircle}>
                        <MapPin size={16} color={COLORS.brand} />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={styles.rowTitle}>{v.name}</Text>
                        <Text style={styles.rowSub}>
                          {[v.city, v.address].filter(Boolean).join(' · ') || 'Venue'}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              ) : null}

              {results?.posts && results.posts.length > 0 ? (
                <View style={styles.group}>
                  <Text style={styles.groupTitle}>
                    {tr('Posts', 'पोस्ट')} ({results.posts.length})
                  </Text>
                  {results.posts.map((post) => (
                    <Pressable
                      key={post.id}
                      onPress={() => router.push(`/updates/${post.id}` as never)}
                      style={styles.rowCard}
                    >
                      <TeamAvatar
                        name={post.author?.name || 'Post'}
                        logoUrl={post.author?.avatarUrl}
                        size={38}
                      />
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={styles.rowTitle} numberOfLines={1}>
                          {post.caption || tr('Community Update', 'कम्युनिटी अपडेट')}
                        </Text>
                        <Text style={styles.rowSub} numberOfLines={1}>
                          {[post.author?.name, post.sportType].filter(Boolean).join(' · ')}
                        </Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              {results?.organizers && results.organizers.length > 0 ? (
                <View style={styles.group}>
                  <Text style={styles.groupTitle}>
                    {tr('Organizers', 'आयोजक')} ({results.organizers.length})
                  </Text>
                  {results.organizers.map((org) => (
                    <Pressable
                      key={org.id}
                      onPress={() => router.push(`/users/${org.id}` as never)}
                      style={styles.rowCard}
                    >
                      <View style={styles.quickIconWrap}>
                        <Briefcase size={18} color={COLORS.brand} />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={styles.rowTitle} numberOfLines={1}>
                          {org.organizationName || org.name}
                        </Text>
                        <Text style={styles.rowSub} numberOfLines={1}>
                          {[org.name, org.city].filter(Boolean).join(' · ') || 'Organizer'}
                        </Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
          )}
        </ScrollView>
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
  searchBlock: {
    paddingTop: 12,
    paddingBottom: 10,
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  searchWrap: {
    marginHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 14,
    paddingVertical: 0,
  },
  tabsRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  tabBtn: {
    minHeight: 38,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 9,
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabBtnActive: {
    backgroundColor: COLORS.brand,
    borderColor: COLORS.brand,
  },
  tabText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  tabTextActive: {
    color: COLORS.white,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  idleWrap: {
    gap: 16,
  },
  recentCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  recentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  clearLink: {
    color: COLORS.brand,
    fontSize: 12,
    fontWeight: '700',
  },
  recentChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  recentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 9,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  recentChipMain: {
    paddingLeft: 11,
    paddingRight: 6,
    paddingVertical: 8,
  },
  recentChipRemove: {
    paddingRight: 9,
    paddingLeft: 3,
    paddingVertical: 8,
  },
  recentChipText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  quickSection: {
    gap: 10,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickCard: {
    width: '48.5%',
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceElevated,
  },
  quickTitle: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  quickSub: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 1,
  },
  hintBox: {
    paddingVertical: 38,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 8,
  },
  centerBox: {
    paddingVertical: 48,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 8,
  },
  hintTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  hintDesc: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  resultsStack: {
    gap: 20,
  },
  group: {
    gap: 9,
  },
  groupTitle: {
    color: COLORS.brand,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    padding: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: COLORS.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    flexShrink: 1,
  },
  rowSub: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
});
