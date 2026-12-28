import { useEffect, useState } from 'react';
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
import * as SecureStore from 'expo-secure-store';
import {
  AlertCircle,
  Building2,
  Clock,
  MapPin,
  Search as SearchIcon,
  ShieldCheck,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react-native';
import { searchApi } from '../src/services/searchApi';
import { extractApiError } from '../src/api/client';
import { COLORS } from '../src/theme/colors';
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
  | 'venues';

const RECENT_KEY = 'maidanlive_recent_searches_v1';

const TABS: Array<{ key: SearchTab; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'matches', label: 'Matches' },
  { key: 'tournaments', label: 'Events' },
  { key: 'teams', label: 'Teams' },
  { key: 'players', label: 'Players' },
  { key: 'users', label: 'Users' },
  { key: 'academies', label: 'Academies' },
  { key: 'venues', label: 'Venues' },
];

async function readRecent(): Promise<string[]> {
  try {
    const raw = await SecureStore.getItemAsync(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      : [];
  } catch {
    return [];
  }
}

async function writeRecent(list: string[]): Promise<void> {
  try {
    await SecureStore.setItemAsync(RECENT_KEY, JSON.stringify(list.slice(0, 6)));
  } catch {
    // Ignore storage errors
  }
}

export default function SearchScreen() {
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
    queryKey: ['global-search', debounced, activeTab],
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
      results.venues.length
    : 0;

  const clearRecent = () => {
    setRecent([]);
    void writeRecent([]);
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Search' }} />
      <View style={styles.container}>
        {/* Search Input */}
        <View style={styles.searchBlock}>
          <View style={styles.searchWrap}>
            <SearchIcon size={17} color={COLORS.textMuted} />
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Search matches, tournaments, teams, players..."
              placeholderTextColor={COLORS.textMuted}
              style={styles.searchInput}
              autoFocus
              returnKeyType="search"
              autoCorrect={false}
            />
            {input.length > 0 ? (
              <Pressable onPress={() => setInput('')} hitSlop={8}>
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
                    {tab.label}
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
                      <Text style={styles.sectionLabel}>Recent Searches</Text>
                    </View>
                    <Pressable onPress={clearRecent} hitSlop={8}>
                      <Text style={styles.clearLink}>Clear</Text>
                    </Pressable>
                  </View>
                  <View style={styles.recentChips}>
                    {recent.map((term) => (
                      <Pressable
                        key={term}
                        onPress={() => setInput(term)}
                        style={styles.recentChip}
                      >
                        <Text style={styles.recentChipText}>{term}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}

              <View style={styles.hintBox}>
                <SearchIcon size={24} color={COLORS.textMuted} />
                <Text style={styles.hintTitle}>Search MaidanLive</Text>
                <Text style={styles.hintDesc}>
                  Type at least 2 characters to search live matches, tournaments, teams, players, academies, and venues.
                </Text>
              </View>
            </View>
          ) : searchQuery.isPending && !results ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="small" color={COLORS.brand} />
              <Text style={styles.hintDesc}>Searching for "{debounced}"...</Text>
            </View>
          ) : searchQuery.isError ? (
            <View style={styles.centerBox}>
              <AlertCircle size={22} color={COLORS.live} />
              <Text style={styles.hintTitle}>Search failed</Text>
              <Text style={styles.hintDesc}>
                {extractApiError(searchQuery.error, 'Please try again.')}
              </Text>
            </View>
          ) : totalCount === 0 ? (
            <View style={styles.centerBox}>
              <SearchIcon size={24} color={COLORS.textMuted} />
              <Text style={styles.hintTitle}>No results for "{debounced}"</Text>
              <Text style={styles.hintDesc}>
                Try another team name, player handle, city, or tournament.
              </Text>
            </View>
          ) : (
            <View style={styles.resultsStack}>
              {results?.matches && results.matches.length > 0 ? (
                <View style={styles.group}>
                  <Text style={styles.groupTitle}>
                    Matches ({results.matches.length})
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
                    Tournaments ({results.tournaments.length})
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
                  {results.teams.map((tm, idx) => (
                    <View key={tm.id || tm._id || `tm-${idx}`} style={styles.rowCard}>
                      <TeamAvatar name={tm.name} logoUrl={tm.logoUrl} size={38} />
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={styles.rowTitle}>{tm.name}</Text>
                        <Text style={styles.rowSub}>
                          {[tm.sportType, tm.city].filter(Boolean).join(' · ') || 'Team'}
                        </Text>
                      </View>
                      <Users size={15} color={COLORS.textMuted} />
                    </View>
                  ))}
                </View>
              ) : null}

              {results?.players && results.players.length > 0 ? (
                <View style={styles.group}>
                  <Text style={styles.groupTitle}>
                    Players ({results.players.length})
                  </Text>
                  {results.players.map((pl, idx) => (
                    <View key={pl.id || pl._id || `pl-${idx}`} style={styles.rowCard}>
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
                    </View>
                  ))}
                </View>
              ) : null}

              {results?.users && results.users.length > 0 ? (
                <View style={styles.group}>
                  <Text style={styles.groupTitle}>Users ({results.users.length})</Text>
                  {results.users.map((u) => (
                    <View key={u.id} style={styles.rowCard}>
                      <TeamAvatar name={u.name} logoUrl={u.avatarUrl} size={38} />
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={styles.rowTitle}>{u.name}</Text>
                        <Text style={styles.rowSub}>
                          @{u.username}
                          {u.city ? ` · ${u.city}` : ''}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              ) : null}

              {results?.academies && results.academies.length > 0 ? (
                <View style={styles.group}>
                  <Text style={styles.groupTitle}>
                    Academies ({results.academies.length})
                  </Text>
                  {results.academies.map((ac) => (
                    <View key={ac.id} style={styles.rowCard}>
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
                    </View>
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
            </View>
          )}
        </ScrollView>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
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
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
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
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  recentChipText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '600',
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
