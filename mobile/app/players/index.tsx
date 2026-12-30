import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  BadgeCheck,
  MapPin,
  QrCode,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  Users,
  X,
} from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import {
  PublicVerifiedPlayer,
  RosterPlayerItem,
  playersApi,
} from '../../src/services/playersApi';
import { extractApiError } from '../../src/api/client';
import { COLORS } from '../../src/theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../../src/theme/themedPalette';
import { SPORT_KEYS, formatCompactCount } from '../../src/utils/formatters';
import { TeamAvatar } from '../../src/components/home/TeamAvatar';
import { openLocationInMaps } from '../../src/utils/mapLink';

type PlayersTab = 'all' | 'verified' | 'rosters';

const AVAILABILITY_OPTIONS = [
  { value: '', label: 'Any Availability' },
  { value: 'AVAILABLE', label: 'Available Now' },
  { value: 'OPEN_TO_JOIN', label: 'Open to Join' },
  { value: 'LOOKING_FOR_TRIALS', label: 'Looking for Trials' },
];

export default function PlayersScreen() {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const { tr } = useLanguage();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<PlayersTab>('all');
  const [search, setSearch] = useState('');
  const [sportFilter, setSportFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');
  const [knownCities, setKnownCities] = useState<string[]>([]);
  const [filterOpen, setFilterOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const summaryQuery = useQuery({
    queryKey: ['players', 'my-summary', user?.id || 'guest'],
    queryFn: () => playersApi.getMyPlayerSummary(),
    enabled: Boolean(user),
    staleTime: 60_000,
  });

  const directoryQuery = useQuery({
    queryKey: [
      'players',
      'directory',
      activeTab,
      search.trim(),
      sportFilter,
      cityFilter,
      availabilityFilter,
    ],
    queryFn: () =>
      playersApi.listPublicVerifiedPlayers({
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(sportFilter ? { sport: sportFilter } : {}),
        ...(cityFilter ? { city: cityFilter } : {}),
        ...(availabilityFilter ? { availability: availabilityFilter } : {}),
        ...(activeTab === 'verified' ? { verifiedOnly: true } : {}),
        limit: 40,
      }),
    staleTime: 30_000,
  });

  const rosterQuery = useQuery({
    queryKey: ['players', 'rosters', search.trim(), sportFilter],
    queryFn: () =>
      playersApi.listRosterPlayers({
        ...(sportFilter ? { sportType: sportFilter } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      }),
    staleTime: 30_000,
  });

  const rawDirPlayers = directoryQuery.data?.players ?? [];
  const rosterPlayers = rosterQuery.data ?? [];

  useEffect(() => {
    if (!rawDirPlayers.length) return;
    setKnownCities((prev) => {
      const next = new Set(prev);
      let changed = false;
      for (const p of rawDirPlayers) {
        const c = (p.city || '').trim();
        if (c && !next.has(c)) {
          next.add(c);
          changed = true;
        }
      }
      return changed ? Array.from(next).sort((a, b) => a.localeCompare(b)) : prev;
    });
  }, [rawDirPlayers]);

  const { refetch: refetchDir } = directoryQuery;
  const { refetch: refetchRosters } = rosterQuery;
  const { refetch: refetchSummary } = summaryQuery;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        refetchDir(),
        refetchRosters(),
        ...(user ? [refetchSummary()] : []),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [refetchDir, refetchRosters, refetchSummary, user]);

  const allCount = directoryQuery.data?.allProfilesTotal ?? directoryQuery.data?.total ?? 0;
  const verifiedCount = directoryQuery.data?.verifiedTotal ?? 0;
  const mySummary = user ? summaryQuery.data ?? null : null;

  const activeModalCount = (cityFilter ? 1 : 0) + (availabilityFilter ? 1 : 0);

  const isLoading =
    activeTab === 'rosters'
      ? rosterQuery.isPending && rosterPlayers.length === 0
      : directoryQuery.isPending && rawDirPlayers.length === 0;

  const errorMsg =
    activeTab === 'rosters'
      ? rosterQuery.isError
        ? extractApiError(rosterQuery.error, 'Unable to load squad roster players.')
        : null
      : directoryQuery.isError
      ? extractApiError(directoryQuery.error, 'Unable to load players directory.')
      : null;

  const displayedDir = useMemo(() => {
    if (activeTab === 'verified') {
      return rawDirPlayers.filter((p) => Boolean(p.hasVerificationBadge || p.isVerifiedPlayer));
    }
    return rawDirPlayers;
  }, [rawDirPlayers, activeTab]);

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.brand}
            colors={[COLORS.brand]}
            progressBackgroundColor={COLORS.surface}
          />
        }
      >
        {/* Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.eyebrowRow}>
            <UserCheck size={13} color={COLORS.emerald} />
            <Text style={styles.eyebrow}>{tr('ATHLETES & PROFILES', 'खिलाड़ी और प्रोफ़ाइल')}</Text>
          </View>
          <Text style={styles.heroTitle}>{tr('Players Directory', 'खिलाड़ी डायरेक्टरी')}</Text>
          <Text style={styles.heroDesc}>
            {tr(
              'Discover verified athletes, unique Player IDs, and registered squad players.',
              'वेरिफाइड खिलाड़ी, यूनिक प्लेयर आईडी और रजिस्टर्ड स्क्वाड खिलाड़ी खोजें।'
            )}
          </Text>

          <View style={styles.statsRow}>
            <StatTile value={formatCompactCount(allCount)} label={tr('Profiles', 'प्रोफ़ाइल')} />
            <StatTile value={formatCompactCount(verifiedCount)} label={tr('Verified', 'वेरिफाइड')} />
            <StatTile value={formatCompactCount(rosterPlayers.length)} label={tr('Roster', 'रोस्टर')} />
          </View>
        </View>

        {/* My Player ID Banner */}
        {mySummary?.hasProfile ? (
          <Pressable
            onPress={() => router.push('/my-player-id')}
            style={styles.myIdCard}
          >
            <TeamAvatar
              name={mySummary.fullName || user?.name || 'Player'}
              logoUrl={mySummary.profilePhotoUrl}
              size={44}
            />
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <View style={styles.nameLine}>
                <Text style={styles.myIdName} numberOfLines={1}>
                  {mySummary.fullName || user?.name}
                </Text>
                {mySummary.hasVerificationBadge ? (
                  <BadgeCheck size={15} color={COLORS.emerald} />
                ) : null}
              </View>
              <Text style={styles.myIdSub}>
                {mySummary.uniquePlayerId
                  ? tr(`Player ID: ${mySummary.uniquePlayerId} · View Card`, `प्लेयर ID: ${mySummary.uniquePlayerId} · कार्ड देखें`)
                  : tr(`Status: ${mySummary.approvalStatus || 'Submitted'} · Manage`, `स्थिति: ${mySummary.approvalStatus || 'सबमिट'} · प्रबंधित करें`)}
              </Text>
            </View>
            <View style={styles.youChip}>
              <Text style={styles.youChipText}>{tr('YOU', 'आप')}</Text>
            </View>
          </Pressable>
        ) : user && summaryQuery.isSuccess ? (
          <Pressable
            onPress={() => router.push('/players/register')}
            style={styles.myIdCard}
          >
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Text style={styles.myIdName}>{tr('Get Your Verified Player ID', 'अपनी वेरिफाइड प्लेयर ID बनाएं')}</Text>
              <Text style={styles.myIdSub}>
                {tr(
                  'Register now for your permanent MLP-XXXXXXX profile.',
                  'अपनी स्थायी MLP-XXXXXXX प्रोफ़ाइल के लिए अभी रजिस्टर करें।'
                )}
              </Text>
            </View>
            <View style={styles.youChip}>
              <Text style={styles.youChipText}>{tr('REGISTER', 'रजिस्टर')}</Text>
            </View>
          </Pressable>
        ) : null}

        {/* Search + Filter */}
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Search size={16} color={COLORS.textMuted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder={tr('Search players, ID, sport or city...', 'खिलाड़ी, ID, खेल या शहर खोजें...')}
              placeholderTextColor={COLORS.textMuted}
              style={styles.searchInput}
              returnKeyType="search"
            />
            {search ? (
              <Pressable onPress={() => setSearch('')} hitSlop={8}>
                <X size={16} color={COLORS.textMuted} />
              </Pressable>
            ) : null}
          </View>
          <Pressable
            onPress={() => router.push('/qr-scanner')}
            style={styles.filterBtn}
            accessibilityLabel={tr('Scan Player QR Code', 'प्लेयर QR स्कैन करें')}
          >
            <QrCode size={17} color={COLORS.brand} />
          </Pressable>
          {activeTab !== 'rosters' ? (
            <Pressable
              onPress={() => setFilterOpen(true)}
              style={[
                styles.filterBtn,
                activeModalCount > 0 && styles.filterBtnActive,
              ]}
            >
              <SlidersHorizontal
                size={16}
                color={activeModalCount > 0 ? COLORS.white : COLORS.textPrimary}
              />
              {activeModalCount > 0 ? (
                <Text style={styles.filterBadge}>{activeModalCount}</Text>
              ) : null}
            </Pressable>
          ) : null}
        </View>

        {/* Sport Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sportRow}
        >
          <Pressable
            onPress={() => setSportFilter('')}
            style={[styles.sportChip, !sportFilter && styles.sportChipActive]}
          >
            <Text
              style={[
                styles.sportChipText,
                !sportFilter && styles.sportChipTextActive,
              ]}
            >
              {tr('All Sports', 'सभी खेल')}
            </Text>
          </Pressable>
          {SPORT_KEYS.map((sp) => {
            const active = sportFilter === sp;
            return (
              <Pressable
                key={sp}
                onPress={() => setSportFilter(active ? '' : sp)}
                style={[styles.sportChip, active && styles.sportChipActive]}
              >
                <Text
                  style={[
                    styles.sportChipText,
                    active && styles.sportChipTextActive,
                  ]}
                >
                  {sp}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Underline Tabs */}
        <View style={styles.tabsRow}>
          {(
            [
              { id: 'all', label: tr('All Profiles', 'सभी प्रोफ़ाइल') },
              { id: 'verified', label: tr('Verified', 'वेरिफाइड') },
              { id: 'rosters', label: tr('Squad Rosters', 'स्क्वाड रोस्टर') },
            ] as const
          ).map((t) => {
            const active = activeTab === t.id;
            return (
              <Pressable
                key={t.id}
                onPress={() => setActiveTab(t.id)}
                style={[styles.tabBtn, active && styles.tabBtnActive]}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Active filter chips */}
        {activeTab !== 'rosters' && activeModalCount > 0 ? (
          <View style={styles.activeChips}>
            {cityFilter ? (
              <Pressable onPress={() => setCityFilter('')} style={styles.activeChip}>
                <Text style={styles.activeChipText}>{cityFilter}</Text>
                <X size={12} color={COLORS.brand} />
              </Pressable>
            ) : null}
            {availabilityFilter ? (
              <Pressable
                onPress={() => setAvailabilityFilter('')}
                style={styles.activeChip}
              >
                <Text style={styles.activeChipText}>
                  {AVAILABILITY_OPTIONS.find((o) => o.value === availabilityFilter)?.label ||
                    availabilityFilter}
                </Text>
                <X size={12} color={COLORS.brand} />
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {/* Content */}
        {isLoading ? (
          <View style={styles.stateBox}>
            <ActivityIndicator size="small" color={COLORS.brand} />
            <Text style={styles.mutedText}>{tr('Loading players...', 'खिलाड़ी लोड हो रहे हैं...')}</Text>
          </View>
        ) : errorMsg ? (
          <View style={styles.stateBox}>
            <Users size={26} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>{tr('Could not load players', 'खिलाड़ी लोड नहीं हो सके')}</Text>
            <Text style={styles.mutedText}>{errorMsg}</Text>
            <Pressable
              onPress={() => void onRefresh()}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>{tr('Retry', 'पुनः प्रयास करें')}</Text>
            </Pressable>
          </View>
        ) : activeTab === 'rosters' ? (
          rosterPlayers.length === 0 ? (
            <View style={styles.stateBox}>
              <Users size={26} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>{tr('No roster players found', 'कोई रोस्टर खिलाड़ी नहीं मिला')}</Text>
              <Text style={styles.mutedText}>
                {tr(
                  'Try clearing your search or selecting another sport.',
                  'खोज साफ़ करें या दूसरा खेल चुनें।'
                )}
              </Text>
            </View>
          ) : (
            <View style={{ gap: 9 }}>
              {rosterPlayers.map((p) => (
                <RosterCard key={p.id} player={p} />
              ))}
            </View>
          )
        ) : displayedDir.length === 0 ? (
          <View style={styles.stateBox}>
            <ShieldCheck size={26} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>
              {activeTab === 'verified'
                ? tr('No verified players match your filters', 'फ़िल्टर से कोई वेरिफाइड खिलाड़ी नहीं मिला')
                : tr('No player profiles found', 'कोई खिलाड़ी प्रोफ़ाइल नहीं मिली')}
            </Text>
            <Text style={styles.mutedText}>
              {tr(
                'Try switching tabs or clearing your search and filters.',
                'टैब बदलें या अपनी खोज और फ़िल्टर साफ़ करें।'
              )}
            </Text>
          </View>
        ) : (
          <View style={{ gap: 9 }}>
            {displayedDir.map((p) => (
              <DirectoryPlayerCard key={p.id} player={p} />
            ))}
          </View>
        )}
      </ScrollView>

      {/* Filter Modal */}
      <Modal
        visible={filterOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setFilterOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setFilterOpen(false)} />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{tr('Filter Players', 'खिलाड़ी फ़िल्टर करें')}</Text>
              <Pressable onPress={() => setFilterOpen(false)} hitSlop={10}>
                <X size={20} color={COLORS.textSecondary} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.modalBody}>
              <Text style={styles.groupLabel}>{tr('Availability', 'उपलब्धता')}</Text>
              <View style={styles.chipGrid}>
                {AVAILABILITY_OPTIONS.map((opt) => (
                  <Pressable
                    key={opt.value || 'all'}
                    onPress={() => setAvailabilityFilter(opt.value)}
                    style={[
                      styles.selectChip,
                      availabilityFilter === opt.value && styles.selectChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.selectChipText,
                        availabilityFilter === opt.value && styles.selectChipTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {knownCities.length > 0 ? (
                <>
                  <Text style={styles.groupLabel}>{tr('City', 'शहर')}</Text>
                  <View style={styles.chipGrid}>
                    <Pressable
                      onPress={() => setCityFilter('')}
                      style={[styles.selectChip, !cityFilter && styles.selectChipActive]}
                    >
                      <Text
                        style={[
                          styles.selectChipText,
                          !cityFilter && styles.selectChipTextActive,
                        ]}
                      >
                        {tr('All Cities', 'सभी शहर')}
                      </Text>
                    </Pressable>
                    {knownCities.map((c) => (
                      <Pressable
                        key={c}
                        onPress={() => setCityFilter(cityFilter === c ? '' : c)}
                        style={[
                          styles.selectChip,
                          cityFilter === c && styles.selectChipActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.selectChipText,
                            cityFilter === c && styles.selectChipTextActive,
                          ]}
                        >
                          {c}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </>
              ) : null}
            </ScrollView>
            <View style={styles.modalFooter}>
              <Pressable
                onPress={() => {
                  setCityFilter('');
                  setAvailabilityFilter('');
                }}
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnText}>{tr('Reset', 'रीसेट')}</Text>
              </Pressable>
              <Pressable
                onPress={() => setFilterOpen(false)}
                style={[styles.primaryBtn, { flex: 1, marginTop: 0 }]}
              >
                <Text style={styles.primaryBtnText}>{tr('Apply', 'लागू करें')}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function DirectoryPlayerCard({ player }: { player: PublicVerifiedPlayer }) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const location =
    player.privacySettings?.showCity === false
      ? ''
      : [player.city, player.state].filter(Boolean).join(', ');
  const primarySport = player.sports?.[0];
  const availLabel =
    player.availabilityStatus === 'OPEN_TO_JOIN'
      ? 'Open to Join'
      : player.availabilityStatus === 'LOOKING_FOR_TRIALS'
      ? 'Looking for Trials'
      : '';

  const identifier = player.uniquePlayerId || player.id;
  return (
    <Pressable
      onPress={() =>
        router.push(`/verified-player/${encodeURIComponent(identifier)}`)
      }
      style={styles.playerCard}
      accessibilityRole="button"
    >
      <TeamAvatar name={player.fullName} logoUrl={player.profilePhotoUrl} size={48} />
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <View style={styles.nameLine}>
          <Text style={styles.playerName} numberOfLines={1}>
            {player.fullName}
          </Text>
          {player.hasVerificationBadge || player.isVerifiedPlayer ? (
            <BadgeCheck size={15} color={COLORS.emerald} />
          ) : null}
        </View>

        <Text style={styles.metaText} numberOfLines={1}>
          {[
            primarySport?.sportName,
            primarySport?.primaryRole,
            player.ageGroupLabel,
          ]
            .filter(Boolean)
            .join(' · ') || 'Athlete'}
        </Text>

        <View style={styles.tagRow}>
          {player.uniquePlayerId ? (
            <View style={styles.idTag}>
              <Text style={styles.idTagText}>{player.uniquePlayerId}</Text>
            </View>
          ) : null}
          {location ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                void openLocationInMaps(location);
              }}
              style={styles.inlineMeta}
              hitSlop={6}
            >
              <MapPin size={11} color={COLORS.textMuted} />
              <Text
                style={[styles.locText, { textDecorationLine: 'underline' }]}
                numberOfLines={1}
              >
                {location}
              </Text>
            </Pressable>
          ) : null}
          {availLabel ? (
            <View style={styles.availTag}>
              <Text style={styles.availTagText}>{availLabel}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

function RosterCard({ player }: { player: RosterPlayerItem }) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const teamName =
    typeof player.teamId === 'object' && player.teamId ? player.teamId.name || '' : '';
  return (
    <Pressable
      onPress={() => router.push(`/players/${player.id}`)}
      style={styles.playerCard}
      accessibilityRole="button"
    >
      <TeamAvatar name={player.name} logoUrl={player.avatarUrl} size={46} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <View style={styles.nameLine}>
          <Text style={styles.playerName} numberOfLines={1}>
            {player.name}
          </Text>
          {player.isVerified ? <BadgeCheck size={15} color={COLORS.emerald} /> : null}
        </View>
        <Text style={styles.metaText} numberOfLines={1}>
          {[player.sportType, player.position || player.role].filter(Boolean).join(' · ')}
        </Text>
        {teamName ? (
          <Text style={styles.teamSub} numberOfLines={1}>
            {teamName}
          </Text>
        ) : null}
      </View>
      {typeof player.jerseyNumber === 'number' ? (
        <View style={styles.jerseyBox}>
          <Text style={styles.jerseyText}>#{player.jerseyNumber}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

function StatTile({ value, label }: { value: string; label: string }) {
  const styles = useScreenStyles();
  return (
    <View style={styles.statTile}>
      <Text style={styles.statVal}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  scrollContent: { padding: 16, paddingBottom: 32, gap: 12 },
  heroCard: {
    backgroundColor: '#0E1526',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 8,
  },
  eyebrowRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  eyebrow: { color: COLORS.emerald, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  heroTitle: { color: COLORS.white, fontSize: 24, fontWeight: '800' },
  heroDesc: { color: '#CBD5E1', fontSize: 12, lineHeight: 17 },
  statsRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  statTile: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  statVal: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  statLabel: { color: '#94A3B8', fontSize: 10, fontWeight: '600', marginTop: 1 },
  myIdCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(16,185,129,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.3)',
    borderRadius: 14,
    padding: 11,
  },
  myIdName: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '800', flexShrink: 1 },
  myIdSub: { color: COLORS.emerald, fontSize: 11, fontWeight: '700' },
  youChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(16,185,129,0.2)',
  },
  youChipText: { color: COLORS.emerald, fontSize: 10, fontWeight: '800' },
  searchRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  searchBox: {
    flex: 1,
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: { flex: 1, color: COLORS.textPrimary, fontSize: 13 },
  filterBtn: {
    height: 44,
    minWidth: 44,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  filterBtnActive: { backgroundColor: COLORS.brand, borderColor: COLORS.brand },
  filterBadge: { color: COLORS.white, fontSize: 11, fontWeight: '800' },
  sportRow: { gap: 8 },
  sportChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sportChipActive: { backgroundColor: COLORS.brandSoft, borderColor: COLORS.brand },
  sportChipText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '700' },
  sportChipTextActive: { color: COLORS.brand },
  tabsRow: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabBtnActive: { borderBottomColor: COLORS.brand },
  tabText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '700' },
  tabTextActive: { color: COLORS.textPrimary },
  activeChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  activeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: COLORS.brandSoft,
    borderWidth: 1,
    borderColor: 'rgba(255,107,0,0.35)',
  },
  activeChipText: { color: COLORS.brand, fontSize: 11, fontWeight: '700' },
  playerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    padding: 12,
  },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  playerName: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '800', flexShrink: 1 },
  metaText: { color: COLORS.textSecondary, fontSize: 12 },
  teamSub: { color: COLORS.brand, fontSize: 11, fontWeight: '700' },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 2 },
  idTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  idTagText: {
    color: COLORS.textPrimary,
    fontSize: 10,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  inlineMeta: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  locText: { color: COLORS.textMuted, fontSize: 11 },
  availTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(16,185,129,0.14)',
  },
  availTagText: { color: COLORS.emerald, fontSize: 10, fontWeight: '700' },
  jerseyBox: {
    minWidth: 38,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 9,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  jerseyText: {
    color: COLORS.brand,
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  stateBox: {
    paddingVertical: 32,
    paddingHorizontal: 20,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { color: COLORS.textPrimary, fontSize: 15, fontWeight: '800', textAlign: 'center' },
  mutedText: { color: COLORS.textSecondary, fontSize: 12, textAlign: 'center', lineHeight: 18 },
  primaryBtn: {
    marginTop: 6,
    backgroundColor: COLORS.brand,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { color: COLORS.white, fontSize: 13, fontWeight: '800' },
  secondaryBtn: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: { color: COLORS.textPrimary, fontSize: 13, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '76%',
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  modalTitle: { color: COLORS.textPrimary, fontSize: 16, fontWeight: '800' },
  modalBody: { padding: 18, gap: 10 },
  groupLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    marginTop: 4,
  },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  selectChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  selectChipActive: { backgroundColor: COLORS.brandSoft, borderColor: COLORS.brand },
  selectChipText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '700' },
  selectChipTextActive: { color: COLORS.brand },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
  },
});
