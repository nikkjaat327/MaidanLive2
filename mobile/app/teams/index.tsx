import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BadgeCheck,
  Bookmark,
  CheckCircle2,
  Lock,
  MapPin,
  Plus,
  Search,
  Share2,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Trophy,
  Users,
  X,
} from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { homeApi } from '../../src/services/homeApi';
import {
  MyTeamItem,
  TeamItem,
  getTeamMaxSquadSize,
  teamsApi,
} from '../../src/services/teamsApi';
import { extractApiError } from '../../src/api/client';
import { COLORS } from '../../src/theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../../src/theme/themedPalette';
import { SPORT_KEYS, formatCompactCount } from '../../src/utils/formatters';
import { TeamAvatar } from '../../src/components/home/TeamAvatar';
import { ImageCropUploadButtons } from '../../src/components/common/ImageCropUploadButton';
import { openLocationInMaps } from '../../src/utils/mapLink';

type TeamsTab = 'all' | 'verified' | 'my-teams' | 'following';
type AvailabilityFilter = '' | 'trials' | 'open-slots' | 'full';

const ORIGIN_BASE = (process.env.EXPO_PUBLIC_SOCKET_URL || '').trim().replace(/\/+$/, '');

function isTeamVerified(team: TeamItem): boolean {
  return Boolean(team.tournamentId || team.hasStartingLineup);
}

export default function TeamsScreen() {
  const { COLORS } = useThemedColors();
  const { tr } = useLanguage();
  const styles = useScreenStyles();
  const { user, setUser } = useAuth();
  const qc = useQueryClient();
  const { create: createParam } = useLocalSearchParams<{ create?: string }>();

  const [activeTab, setActiveTab] = useState<TeamsTab>('all');
  const [search, setSearch] = useState('');
  const [sportFilter, setSportFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState<AvailabilityFilter>('');
  const [lineupOnly, setLineupOnly] = useState(false);

  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  useEffect(() => {
    if (createParam === '1') {
      if (user) {
        setCreateModalOpen(true);
      } else {
        router.push('/login');
      }
    }
  }, [createParam, user]);
  const [creatingTeam, setCreatingTeam] = useState(false);
  const [busyFollowId, setBusyFollowId] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [createDraft, setCreateDraft] = useState({
    name: '',
    shortName: '',
    sportType: 'Cricket',
    city: '',
    captainName: '',
    bio: '',
    logoUrl: '',
  });

  const allTeamsQuery = useQuery({
    queryKey: ['teams', 'list'],
    queryFn: () => teamsApi.listTeams(),
    staleTime: 45_000,
  });

  const tournamentsQuery = useQuery({
    queryKey: ['teams', 'tournaments'],
    queryFn: () => homeApi.getTournaments(),
    staleTime: 60_000,
  });

  const streamsQuery = useQuery({
    queryKey: ['teams', 'streams'],
    queryFn: () => homeApi.getStreams(),
    staleTime: 30_000,
  });

  const myTeamsQuery = useQuery({
    queryKey: ['teams', 'my', user?.id || 'guest'],
    queryFn: () => teamsApi.getMyTeams(),
    enabled: Boolean(user),
    staleTime: 30_000,
  });

  const allTeams = allTeamsQuery.data ?? [];
  const tournamentsCount = (tournamentsQuery.data ?? []).length;
  const liveMatchesCount = useMemo(
    () => (streamsQuery.data ?? []).filter((s) => s.status === 'LIVE').length,
    [streamsQuery.data]
  );
  const myTeams = user ? myTeamsQuery.data?.teams ?? [] : [];

  const { refetch: refetchTeams } = allTeamsQuery;
  const { refetch: refetchMyTeams } = myTeamsQuery;
  const { refetch: refetchTournaments } = tournamentsQuery;
  const { refetch: refetchStreams } = streamsQuery;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setBannerError(null);
    try {
      await Promise.all([
        refetchTeams(),
        refetchTournaments(),
        refetchStreams(),
        ...(user ? [refetchMyTeams()] : []),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [refetchTeams, refetchTournaments, refetchStreams, refetchMyTeams, user]);

  const followedIds = useMemo(
    () => new Set(user?.followedTeamIds || []),
    [user?.followedTeamIds]
  );

  const cityOptions = useMemo(() => {
    const set = new Set<string>();
    for (const t of allTeams) {
      if (t.city?.trim()) set.add(t.city.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [allTeams]);

  const filteredTeams = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allTeams.filter((team) => {
      if (sportFilter && team.sportType !== sportFilter) return false;
      if (cityFilter && (team.city || '').trim().toLowerCase() !== cityFilter.toLowerCase()) {
        return false;
      }
      if (lineupOnly && !team.hasStartingLineup) return false;
      const count = team.playerCount ?? 0;
      const maxSquad = getTeamMaxSquadSize(team);
      const slotsLeft = team.slotsAvailable ?? Math.max(0, maxSquad - count);
      if (availabilityFilter === 'trials' && !team.recruitingOpen) return false;
      if (availabilityFilter === 'open-slots' && slotsLeft <= 0) return false;
      if (availabilityFilter === 'full' && slotsLeft > 0) return false;

      if (q) {
        const tourName =
          typeof team.tournamentId === 'object' && team.tournamentId
            ? team.tournamentId.name || ''
            : '';
        const hay =
          `${team.name} ${team.shortName || ''} ${team.city || ''} ${team.sportType || ''} ${team.captainName || ''} ${tourName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allTeams, search, sportFilter, cityFilter, availabilityFilter, lineupOnly]);

  const verifiedTeams = useMemo(
    () => filteredTeams.filter((t) => isTeamVerified(t)),
    [filteredTeams]
  );
  const followingTeams = useMemo(
    () => filteredTeams.filter((t) => followedIds.has(t.id)),
    [filteredTeams, followedIds]
  );

  const displayedTeams =
    activeTab === 'verified'
      ? verifiedTeams
      : activeTab === 'following'
      ? followingTeams
      : filteredTeams;

  const activeModalFilterCount =
    (cityFilter ? 1 : 0) + (availabilityFilter ? 1 : 0) + (lineupOnly ? 1 : 0);

  const handleShareTeam = async (team: TeamItem) => {
    const url = ORIGIN_BASE ? `${ORIGIN_BASE}/teams/${team.id}` : '';
    try {
      await Share.share({
        title: `${team.name} · MaidanLive`,
        message: url
          ? `${team.name} (${team.sportType || 'Squad'}) · MaidanLive\n${url}`
          : `${team.name} (${team.sportType || 'Squad'}) · MaidanLive`,
      });
    } catch {
      // Dismissed
    }
  };

  const handleFollowToggle = async (team: TeamItem) => {
    if (!user) {
      router.push('/login');
      return;
    }
    if (busyFollowId === team.id) return;

    const prevIds = user.followedTeamIds || [];
    const isFollowing = followedIds.has(team.id);
    const nextIds = isFollowing
      ? prevIds.filter((id) => id !== team.id)
      : Array.from(new Set([...prevIds, team.id]));
    const delta = isFollowing ? -1 : 1;
    const prevList = qc.getQueryData<TeamItem[]>(['teams', 'list']);

    setBannerError(null);
    setUser({ ...user, followedTeamIds: nextIds });
    qc.setQueryData<TeamItem[]>(['teams', 'list'], (old: TeamItem[] | undefined) =>
      Array.isArray(old)
        ? old.map((tm) =>
            tm.id === team.id
              ? { ...tm, followersCount: Math.max(0, (tm.followersCount || 0) + delta) }
              : tm
          )
        : old
    );

    try {
      setBusyFollowId(team.id);
      const res = isFollowing
        ? await teamsApi.unfollowTeam(team.id)
        : await teamsApi.followTeam(team.id);
      setUser({ ...user, followedTeamIds: res.followedTeamIds });
      qc.setQueryData<TeamItem[]>(['teams', 'list'], (old: TeamItem[] | undefined) =>
        Array.isArray(old)
          ? old.map((tm) =>
              tm.id === team.id ? { ...tm, followersCount: res.followersCount } : tm
            )
          : old
      );
    } catch (err) {
      setUser({ ...user, followedTeamIds: prevIds });
      if (prevList) qc.setQueryData(['teams', 'list'], prevList);
      setBannerError(extractApiError(err, 'Unable to update follow status.'));
    } finally {
      setBusyFollowId(null);
    }
  };

  const openCreateModal = () => {
    if (!user) {
      router.push('/login');
      return;
    }
    setBannerError(null);
    setCreateDraft((prev) => ({
      ...prev,
      captainName: prev.captainName || user.name || '',
    }));
    setCreateModalOpen(true);
  };

  const handleCreateTeam = async () => {
    if (createDraft.name.trim().length < 2) {
      setBannerError('Enter a team name (at least 2 characters).');
      return;
    }
    try {
      setCreatingTeam(true);
      setBannerError(null);
      const res = await teamsApi.createMyTeam({
        name: createDraft.name.trim(),
        shortName: createDraft.shortName.trim().toUpperCase() || undefined,
        sportType: createDraft.sportType,
        city: createDraft.city.trim() || undefined,
        captainName: createDraft.captainName.trim() || undefined,
        bio: createDraft.bio.trim() || undefined,
        logoUrl: createDraft.logoUrl || undefined,
      });
      setCreateModalOpen(false);
      setCreateDraft({
        name: '',
        shortName: '',
        sportType: 'Cricket',
        city: '',
        captainName: user?.name || '',
        bio: '',
        logoUrl: '',
      });
      setBannerSuccess(`${res.team.name} created successfully.`);
      setActiveTab('my-teams');
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['teams', 'my'] }),
        qc.invalidateQueries({ queryKey: ['teams', 'list'] }),
      ]);
    } catch (err) {
      setBannerError(extractApiError(err, 'Unable to create team right now.'));
    } finally {
      setCreatingTeam(false);
    }
  };

  const loadingAll = allTeamsQuery.isPending && allTeams.length === 0;
  const loadError = allTeamsQuery.isError
    ? extractApiError(allTeamsQuery.error, 'Unable to load teams.')
    : null;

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
          <View style={styles.heroTopRow}>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={styles.heroEyebrowRow}>
                <Users size={13} color={COLORS.emerald} />
                <Text style={styles.heroEyebrow}>{tr('SQUADS & CLUBS', 'स्क्वाड और क्लब')}</Text>
              </View>
              <Text style={styles.heroTitle}>{tr('Teams', 'टीमें')}</Text>
              <Text style={styles.heroDesc}>
                {tr(
                  'Registered squads and clubs competing across MaidanLive broadcasts.',
                  'MaidanLive पर प्रतिस्पर्धा करने वाली पंजीकृत टीमें और क्लब।'
                )}
              </Text>
            </View>
            <Pressable onPress={openCreateModal} style={styles.createBtn}>
              <Plus size={15} color={COLORS.white} />
              <Text style={styles.createBtnText}>{tr('Create', 'बनाएं')}</Text>
            </Pressable>
          </View>

          <View style={styles.statsRow}>
            <StatTile value={formatCompactCount(allTeams.length)} label={tr('Teams', 'टीमें')} />
            <StatTile value={formatCompactCount(tournamentsCount)} label={tr('Tournaments', 'टूर्नामेंट')} />
            <StatTile value={formatCompactCount(liveMatchesCount)} label={tr('Live Now', 'अभी लाइव')} />
          </View>
        </View>

        {/* Search + Filter */}
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Search size={16} color={COLORS.textMuted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder={tr('Search teams by name, city or sport...', 'नाम, शहर या खेल से टीम खोजें...')}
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
            onPress={() => setFilterModalOpen(true)}
            style={[
              styles.filterBtn,
              activeModalFilterCount > 0 && styles.filterBtnActive,
            ]}
          >
            <SlidersHorizontal
              size={16}
              color={activeModalFilterCount > 0 ? COLORS.white : COLORS.textPrimary}
            />
            {activeModalFilterCount > 0 ? (
              <Text style={styles.filterBadge}>{activeModalFilterCount}</Text>
            ) : null}
          </Pressable>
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
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
        >
          {(
            [
              { id: 'all', label: `${tr('All', 'सभी')} (${filteredTeams.length})` },
              { id: 'verified', label: tr('Verified', 'सत्यापित') },
              { id: 'my-teams', label: tr('My Teams', 'मेरी टीमें') },
              { id: 'following', label: tr('Following', 'फ़ॉलोइंग') },
            ] as const
          ).map((t) => {
            const active = activeTab === t.id;
            return (
              <Pressable
                key={t.id}
                onPress={() => setActiveTab(t.id)}
                style={[styles.tabItem, active && styles.tabItemActive]}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Banners */}
        {bannerError ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{bannerError}</Text>
            <Pressable onPress={() => setBannerError(null)} hitSlop={8}>
              <X size={15} color="#FCA5A5" />
            </Pressable>
          </View>
        ) : null}
        {bannerSuccess ? (
          <View style={styles.okBanner}>
            <Text style={styles.okBannerText}>{bannerSuccess}</Text>
            <Pressable onPress={() => setBannerSuccess(null)} hitSlop={8}>
              <X size={15} color="#6EE7B7" />
            </Pressable>
          </View>
        ) : null}

        {/* Active filter chips */}
        {activeModalFilterCount > 0 && activeTab !== 'my-teams' ? (
          <View style={styles.activeChipsWrap}>
            {cityFilter ? (
              <FilterChip label={cityFilter} onClear={() => setCityFilter('')} />
            ) : null}
            {availabilityFilter ? (
              <FilterChip
                label={
                  availabilityFilter === 'trials'
                    ? 'Open for Trials'
                    : availabilityFilter === 'open-slots'
                    ? 'Slots Open'
                    : 'Squad Full'
                }
                onClear={() => setAvailabilityFilter('')}
              />
            ) : null}
            {lineupOnly ? (
              <FilterChip
                label="Published Lineup"
                onClear={() => setLineupOnly(false)}
              />
            ) : null}
          </View>
        ) : null}

        {/* Tab Content */}
        {activeTab === 'my-teams' ? (
          !user ? (
            <GuestGateCard
              title={tr('View Your Teams', 'अपनी टीमें देखें')}
              desc={tr('Sign in to create squads and manage teams you joined on MaidanLive.', 'टीम बनाने और शामिल टीमों को मैनेज करने के लिए साइन इन करें।')}
            />
          ) : myTeamsQuery.isPending && myTeams.length === 0 ? (
            <LoadingBox label={tr('Loading your teams...', 'आपकी टीमें लोड हो रही हैं...')} />
          ) : myTeamsQuery.isError && myTeams.length === 0 ? (
            <ErrorBox
              message={extractApiError(myTeamsQuery.error, tr('Unable to load your teams.', 'आपकी टीमें लोड नहीं हो सकीं।'))}
              onRetry={() => void refetchMyTeams()}
            />
          ) : myTeams.length === 0 ? (
            <EmptyBox
              icon={<Shield size={26} color={COLORS.textMuted} />}
              title={tr('No teams yet', 'अभी कोई टीम नहीं')}
              desc={tr('Create your own squad to invite players and register for tournaments.', 'खिलाड़ियों को आमंत्रित करने और टूर्नामेंट में शामिल होने के लिए अपनी टीम बनाएं।')}
              actionLabel={tr('Create Team', 'टीम बनाएं')}
              onAction={openCreateModal}
            />
          ) : (
            <View style={{ gap: 12 }}>
              <View style={styles.mySummaryCard}>
                <View>
                  <Text style={styles.mySummaryEyebrow}>{tr('COMMAND CENTER', 'कमांड सेंटर')}</Text>
                  <Text style={styles.mySummaryTitle}>{tr('My Teams', 'मेरी टीमें')} ({myTeams.length})</Text>
                </View>
                <View style={styles.mySummaryStat}>
                  <Text style={styles.mySummaryStatVal}>
                    {myTeams.filter((t) => Boolean(t.hasStartingLineup)).length}
                  </Text>
                  <Text style={styles.mySummaryStatLabel}>{tr('Lineup Ready', 'लाइनअप तैयार')}</Text>
                </View>
              </View>
              {myTeams.map((team) => (
                <MyTeamCard key={team.id} team={team} />
              ))}
            </View>
          )
        ) : activeTab === 'following' && !user ? (
          <GuestGateCard
            title={tr('Followed Teams', 'फ़ॉलो की गई टीमें')}
            desc={tr('Sign in to bookmark and follow squads for live match updates.', 'लाइव मैच अपडेट के लिए टीमों को बुकमार्क व फ़ॉलो करने के लिए साइन इन करें।')}
          />
        ) : loadingAll ? (
          <LoadingBox label={tr('Loading registered teams...', 'पंजीकृत टीमें लोड हो रही हैं...')} />
        ) : loadError && allTeams.length === 0 ? (
          <ErrorBox message={loadError} onRetry={() => void refetchTeams()} />
        ) : displayedTeams.length === 0 ? (
          <EmptyBox
            icon={<Users size={26} color={COLORS.textMuted} />}
            title={
              activeTab === 'following'
                ? tr('No followed teams yet', 'अभी कोई फ़ॉलो की गई टीम नहीं')
                : activeTab === 'verified'
                ? tr('No verified teams found', 'कोई सत्यापित टीम नहीं मिली')
                : tr('No teams found', 'कोई टीम नहीं मिली')
            }
            desc={
              activeTab === 'following'
                ? tr('Tap the bookmark icon on any team card to pin it here.', 'किसी भी टीम को यहाँ पिन करने के लिए बुकमार्क आइकन दबाएं।')
                : tr('Try clearing your search or filters to view registered squads.', 'पंजीकृत टीमें देखने के लिए खोज या फ़िल्टर साफ़ करें।')
            }
          />
        ) : (
          <View style={{ gap: 10 }}>
            {displayedTeams.map((team) => (
              <TeamCard
                key={team.id}
                team={team}
                isFollowed={followedIds.has(team.id)}
                busyFollow={busyFollowId === team.id}
                onFollow={() => void handleFollowToggle(team)}
                onShare={() => void handleShareTeam(team)}
              />
            ))}
          </View>
        )}
      </ScrollView>

      {/* Filter Modal */}
      <Modal
        visible={filterModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setFilterModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setFilterModalOpen(false)}
          />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{tr('Filter Teams', 'टीमें फ़िल्टर करें')}</Text>
              <Pressable onPress={() => setFilterModalOpen(false)} hitSlop={10}>
                <X size={20} color={COLORS.textSecondary} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.modalBody}>
              <Text style={styles.groupLabel}>Squad Availability</Text>
              <View style={styles.chipGrid}>
                {(
                  [
                    { value: '', label: 'All Squads' },
                    { value: 'trials', label: 'Open for Trials' },
                    { value: 'open-slots', label: 'Slots Available' },
                    { value: 'full', label: 'Squad Full' },
                  ] as const
                ).map((opt) => (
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

              <Text style={styles.groupLabel}>Lineup Status</Text>
              <Pressable
                onPress={() => setLineupOnly((v) => !v)}
                style={[styles.toggleRow, lineupOnly && styles.toggleRowActive]}
              >
                <Text style={styles.toggleRowText}>Published Lineup Only</Text>
                {lineupOnly ? <CheckCircle2 size={16} color={COLORS.brand} /> : null}
              </Pressable>

              {cityOptions.length > 0 ? (
                <>
                  <Text style={styles.groupLabel}>City</Text>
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
                        All Cities
                      </Text>
                    </Pressable>
                    {cityOptions.map((c) => (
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
                  setLineupOnly(false);
                }}
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnText}>Reset</Text>
              </Pressable>
              <Pressable
                onPress={() => setFilterModalOpen(false)}
                style={[styles.primaryBtn, { flex: 1 }]}
              >
                <Text style={styles.primaryBtnText}>
                  Show {filteredTeams.length} Teams
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Create Team Modal */}
      <Modal
        visible={createModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCreateModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setCreateModalOpen(false)}
          />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{tr('Create New Team', 'नई टीम बनाएं')}</Text>
              <Pressable onPress={() => setCreateModalOpen(false)} hitSlop={10}>
                <X size={20} color={COLORS.textSecondary} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.modalBody}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 }}>
                <TeamAvatar
                  name={createDraft.name || 'Team'}
                  logoUrl={createDraft.logoUrl || undefined}
                  size={56}
                />
                <View style={{ flex: 1 }}>
                  <ImageCropUploadButtons
                    label="Team Logo (optional)"
                    aspect={[1, 1]}
                    target="community_avatar"
                    compact
                    onUploaded={(res) =>
                      setCreateDraft((d) => ({ ...d, logoUrl: res.url }))
                    }
                  />
                </View>
              </View>

              <Text style={styles.groupLabel}>Team Name *</Text>
              <TextInput
                value={createDraft.name}
                onChangeText={(v) => setCreateDraft((d) => ({ ...d, name: v }))}
                placeholder="e.g. Rampur Strikers"
                placeholderTextColor={COLORS.textMuted}
                style={styles.input}
              />

              <Text style={styles.groupLabel}>Sport *</Text>
              <View style={styles.chipGrid}>
                {SPORT_KEYS.map((sp) => (
                  <Pressable
                    key={sp}
                    onPress={() => setCreateDraft((d) => ({ ...d, sportType: sp }))}
                    style={[
                      styles.selectChip,
                      createDraft.sportType === sp && styles.selectChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.selectChipText,
                        createDraft.sportType === sp && styles.selectChipTextActive,
                      ]}
                    >
                      {sp}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.groupLabel}>Short Code (Optional)</Text>
              <TextInput
                value={createDraft.shortName}
                onChangeText={(v) =>
                  setCreateDraft((d) => ({ ...d, shortName: v.toUpperCase().slice(0, 8) }))
                }
                placeholder="e.g. RPS"
                placeholderTextColor={COLORS.textMuted}
                autoCapitalize="characters"
                style={styles.input}
              />

              <Text style={styles.groupLabel}>City / Village</Text>
              <TextInput
                value={createDraft.city}
                onChangeText={(v) => setCreateDraft((d) => ({ ...d, city: v }))}
                placeholder="e.g. Meerut"
                placeholderTextColor={COLORS.textMuted}
                style={styles.input}
              />

              <Text style={styles.groupLabel}>Captain Name</Text>
              <TextInput
                value={createDraft.captainName}
                onChangeText={(v) => setCreateDraft((d) => ({ ...d, captainName: v }))}
                placeholder="Captain full name"
                placeholderTextColor={COLORS.textMuted}
                style={styles.input}
              />

              <Text style={styles.groupLabel}>Team Bio (Optional)</Text>
              <TextInput
                value={createDraft.bio}
                onChangeText={(v) => setCreateDraft((d) => ({ ...d, bio: v }))}
                placeholder="Tell players about your squad or home ground..."
                placeholderTextColor={COLORS.textMuted}
                multiline
                style={[styles.input, { height: 78, textAlignVertical: 'top', paddingTop: 10 }]}
              />
            </ScrollView>
            <View style={styles.modalFooter}>
              <Pressable
                onPress={() => setCreateModalOpen(false)}
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleCreateTeam()}
                disabled={creatingTeam || createDraft.name.trim().length < 2}
                style={[
                  styles.primaryBtn,
                  { flex: 1 },
                  (creatingTeam || createDraft.name.trim().length < 2) && { opacity: 0.6 },
                ]}
              >
                {creatingTeam ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Text style={styles.primaryBtnText}>Create Team</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function TeamCard({
  team,
  isFollowed,
  busyFollow,
  onFollow,
  onShare,
}: {
  team: TeamItem;
  isFollowed: boolean;
  busyFollow: boolean;
  onFollow: () => void;
  onShare: () => void;
}) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const verified = isTeamVerified(team);
  const maxSquad = getTeamMaxSquadSize(team);
  const tourName =
    typeof team.tournamentId === 'object' && team.tournamentId
      ? team.tournamentId.name || ''
      : '';
  const secondTag = team.shortName || tourName || `${team.playerCount ?? 0}/${maxSquad}`;

  return (
    <Pressable
      onPress={() => router.push(`/teams/${team.id}`)}
      style={styles.teamCard}
      accessibilityRole="button"
    >
      <View style={styles.teamRow}>
        <TeamAvatar name={team.name} logoUrl={team.logoUrl} size={52} />
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <View style={styles.teamNameLine}>
            <Text style={styles.teamName} numberOfLines={1}>
              {team.name}
            </Text>
            {verified ? <BadgeCheck size={15} color={COLORS.brand} /> : null}
          </View>
          <View style={styles.metaLine}>
            {team.city ? (
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  void openLocationInMaps(team.city!);
                }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 }}
                hitSlop={6}
              >
                <MapPin size={12} color={COLORS.textMuted} />
                <Text
                  style={[styles.metaText, { textDecorationLine: 'underline' }]}
                  numberOfLines={1}
                >
                  {team.city}
                </Text>
              </Pressable>
            ) : team.captainName ? (
              <Text style={styles.metaText} numberOfLines={1}>
                Capt. {team.captainName}
              </Text>
            ) : (
              <Text style={styles.metaText}>{team.sportType || 'Squad'}</Text>
            )}
          </View>
        </View>

        <View style={styles.cardIcons}>
          <Pressable onPress={onShare} style={styles.iconBtn} hitSlop={6}>
            <Share2 size={15} color={COLORS.textSecondary} />
          </Pressable>
          <Pressable
            onPress={onFollow}
            disabled={busyFollow}
            style={[styles.iconBtn, isFollowed && styles.iconBtnActive]}
            hitSlop={6}
          >
            <Bookmark
              size={15}
              color={isFollowed ? COLORS.brand : COLORS.textSecondary}
              fill={isFollowed ? COLORS.brand : 'none'}
            />
          </Pressable>
        </View>
      </View>

      <View style={styles.tagsRow}>
        {team.sportType ? (
          <View style={styles.tag}>
            <Text style={styles.tagText}>{team.sportType}</Text>
          </View>
        ) : null}
        <View style={styles.tag}>
          <Trophy size={11} color={COLORS.textMuted} />
          <Text style={styles.tagText} numberOfLines={1}>
            {secondTag}
          </Text>
        </View>
        {team.recruitingOpen ? (
          <View style={[styles.tag, styles.tagEmerald]}>
            <Text style={[styles.tagText, { color: COLORS.emerald }]}>Open Trials</Text>
          </View>
        ) : team.hasStartingLineup ? (
          <View style={styles.tag}>
            <Text style={styles.tagText}>Lineup Set</Text>
          </View>
        ) : null}
        {typeof team.followersCount === 'number' ? (
          <Text style={styles.fansText}>
            {formatCompactCount(team.followersCount)} fans
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

function MyTeamCard({ team }: { team: MyTeamItem }) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const maxSquad = getTeamMaxSquadSize(team);
  const current = Math.max(team.playerCount ?? 0, team.memberCount ?? 0);
  const pct = maxSquad > 0 ? Math.min(100, Math.round((current / maxSquad) * 100)) : 0;

  return (
    <Pressable
      onPress={() => router.push(`/teams/${team.id}`)}
      style={styles.myTeamCard}
      accessibilityRole="button"
    >
      <View style={styles.teamRow}>
        <TeamAvatar name={team.name} logoUrl={team.logoUrl} size={48} />
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text style={styles.teamName} numberOfLines={1}>
            {team.name}
          </Text>
          <Text style={styles.metaText} numberOfLines={1}>
            {[team.sportType, team.city, team.tournamentName].filter(Boolean).join(' · ')}
          </Text>
        </View>
        <View style={styles.roleBadge}>
          <Text style={styles.roleBadgeText}>
            {String(team.myRoleInTeam || 'PLAYER').replace(/_/g, ' ')}
          </Text>
        </View>
      </View>

      <View style={styles.myChips}>
        <View style={styles.tag}>
          <ShieldCheck size={12} color={team.hasStartingLineup ? COLORS.emerald : COLORS.textMuted} />
          <Text style={styles.tagText}>
            {team.hasStartingLineup
              ? `${team.lineupLabel || 'Lineup'} · ${team.lineupCount || 0}`
              : 'Lineup pending'}
          </Text>
        </View>
        {team.recruitingOpen ? (
          <View style={[styles.tag, styles.tagEmerald]}>
            <Text style={[styles.tagText, { color: COLORS.emerald }]}>Trials Open</Text>
          </View>
        ) : null}
      </View>

      <View style={{ gap: 5 }}>
        <View style={styles.capRow}>
          <Text style={styles.capLabel}>Squad Capacity</Text>
          <Text style={styles.capVal}>
            {current}/{maxSquad}
          </Text>
        </View>
        <View style={styles.capTrack}>
          <View
            style={[
              styles.capFill,
              { width: `${pct}%` },
              current >= maxSquad && { backgroundColor: COLORS.live },
            ]}
          />
        </View>
      </View>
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

function FilterChip({ label, onClear }: { label: string; onClear: () => void }) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  return (
    <Pressable onPress={onClear} style={styles.activeChip}>
      <Text style={styles.activeChipText}>{label}</Text>
      <X size={12} color={COLORS.brand} />
    </Pressable>
  );
}

function GuestGateCard({ title, desc }: { title: string; desc: string }) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  return (
    <View style={styles.stateBox}>
      <View style={styles.lockCircle}>
        <Lock size={20} color={COLORS.brand} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.mutedText}>{desc}</Text>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
        <Pressable onPress={() => router.push('/login')} style={styles.primaryBtn}>
          <Text style={styles.primaryBtnText}>Sign In</Text>
        </Pressable>
        <Pressable onPress={() => router.push('/register')} style={styles.secondaryBtn}>
          <Text style={styles.secondaryBtnText}>Create Account</Text>
        </Pressable>
      </View>
    </View>
  );
}

function LoadingBox({ label }: { label: string }) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  return (
    <View style={styles.stateBox}>
      <ActivityIndicator size="small" color={COLORS.brand} />
      <Text style={styles.mutedText}>{label}</Text>
    </View>
  );
}

function ErrorBox({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  return (
    <View style={styles.stateBox}>
      <Users size={26} color={COLORS.textMuted} />
      <Text style={styles.emptyTitle}>Something went wrong</Text>
      <Text style={styles.mutedText}>{message}</Text>
      <Pressable onPress={onRetry} style={[styles.primaryBtn, { marginTop: 4 }]}>
        <Text style={styles.primaryBtnText}>Retry</Text>
      </Pressable>
    </View>
  );
}

function EmptyBox({
  icon,
  title,
  desc,
  actionLabel,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const styles = useScreenStyles();
  return (
    <View style={styles.stateBox}>
      {icon}
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.mutedText}>{desc}</Text>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} style={[styles.primaryBtn, { marginTop: 6 }]}>
          <Text style={styles.primaryBtnText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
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
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 12,
  },
  heroCard: {
    backgroundColor: '#0E1526',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  heroEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  heroEyebrow: {
    color: COLORS.emerald,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  heroTitle: {
    color: COLORS.white,
    fontSize: 25,
    fontWeight: '800',
  },
  heroDesc: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.brand,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  createBtnText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statTile: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: COLORS.border,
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
  statLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 1,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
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
  searchInput: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 13,
  },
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
  filterBtnActive: {
    backgroundColor: COLORS.brand,
    borderColor: COLORS.brand,
  },
  filterBadge: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
  },
  sportRow: {
    gap: 8,
  },
  sportChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sportChipActive: {
    backgroundColor: COLORS.brandSoft,
    borderColor: COLORS.brand,
  },
  sportChipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  sportChipTextActive: {
    color: COLORS.brand,
  },
  tabsRow: {
    gap: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  tabItem: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabItemActive: {
    borderBottomColor: COLORS.brand,
  },
  tabText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  tabTextActive: {
    color: COLORS.textPrimary,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: COLORS.liveSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.35)',
  },
  errorBannerText: {
    flex: 1,
    color: '#FCA5A5',
    fontSize: 12,
  },
  okBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(16,185,129,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.35)',
  },
  okBannerText: {
    flex: 1,
    color: '#6EE7B7',
    fontSize: 12,
    fontWeight: '600',
  },
  activeChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  activeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: COLORS.brandSoft,
    borderWidth: 1,
    borderColor: 'rgba(255,107,0,0.35)',
  },
  activeChipText: {
    color: COLORS.brand,
    fontSize: 11,
    fontWeight: '700',
  },
  teamCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 12,
    gap: 10,
  },
  teamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  teamNameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  teamName: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '800',
    flexShrink: 1,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    flexShrink: 1,
  },
  cardIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnActive: {
    backgroundColor: COLORS.brandSoft,
    borderColor: 'rgba(255,107,0,0.45)',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: 160,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tagEmerald: {
    backgroundColor: 'rgba(16,185,129,0.12)',
    borderColor: 'rgba(16,185,129,0.3)',
  },
  tagText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    flexShrink: 1,
  },
  fansText: {
    marginLeft: 'auto',
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  mySummaryCard: {
    backgroundColor: '#0E1526',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mySummaryEyebrow: {
    color: COLORS.brand,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  mySummaryTitle: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: '800',
    marginTop: 2,
  },
  mySummaryStat: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 7,
    alignItems: 'center',
  },
  mySummaryStatVal: {
    color: COLORS.emerald,
    fontSize: 16,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  mySummaryStatLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '600',
  },
  myTeamCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 13,
    gap: 10,
  },
  roleBadge: {
    backgroundColor: COLORS.brandSoft,
    borderWidth: 1,
    borderColor: 'rgba(255,107,0,0.4)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  roleBadgeText: {
    color: COLORS.brand,
    fontSize: 10,
    fontWeight: '800',
  },
  myChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  capRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  capLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  capVal: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  capTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.09)',
    overflow: 'hidden',
  },
  capFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.brand,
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
  lockCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  mutedText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  primaryBtn: {
    backgroundColor: COLORS.brand,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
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
  secondaryBtnText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '84%',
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
  modalTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  modalBody: {
    padding: 18,
    gap: 10,
  },
  groupLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    marginTop: 4,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  selectChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  selectChipActive: {
    backgroundColor: COLORS.brandSoft,
    borderColor: COLORS.brand,
  },
  selectChipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  selectChipTextActive: {
    color: COLORS.brand,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  toggleRowActive: {
    backgroundColor: COLORS.brandSoft,
    borderColor: COLORS.brand,
  },
  toggleRowText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  input: {
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.textPrimary,
    fontSize: 13,
  },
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
