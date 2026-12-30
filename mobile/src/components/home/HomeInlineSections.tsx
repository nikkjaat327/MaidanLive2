import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { IndependentHorizontalScroll } from '../common/IndependentHorizontalScroll';
import { router } from 'expo-router';
import {
  Award,
  BadgeCheck,
  Building2,
  Calendar,
  ChevronRight,
  MapPin,
  Plus,
  Radio,
  Search,
  Shield,
  Trophy,
  Users,
} from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { resolveApiMediaUrl } from '../../api/client';
import { tournamentsApi } from '../../services/tournamentsApi';
import { teamsApi } from '../../services/teamsApi';
import { playersApi } from '../../services/playersApi';
import { academiesApi, formatAcademyFeeSummary } from '../../services/academiesApi';
import { leaderboardsApi } from '../../services/leaderboardsApi';
import { LiveStreamData } from '../../types/models';
import {
  SPORT_KEYS,
  formatCompactCount,
  formatTournamentDateRange,
} from '../../utils/formatters';
import { TeamAvatar } from './TeamAvatar';
import { MatchListRow } from './HomeCards';

export type HomeSectionKey =
  | 'for-you'
  | 'live'
  | 'tournaments'
  | 'teams'
  | 'players'
  | 'academies'
  | 'leaderboards';

/* ───────────────────────── LIVE INLINE ───────────────────────── */
export function InlineLiveSection({ streams }: { streams: LiveStreamData[] }) {
  const { colors } = useTheme();
  const [sport, setSport] = useState('ALL');
  const [mode, setMode] = useState<'ALL' | 'LIVE' | 'UPCOMING'>('ALL');

  const filtered = useMemo(() => {
    return streams.filter((s) => {
      if (mode === 'LIVE' && s.status !== 'LIVE') return false;
      if (mode === 'UPCOMING' && s.status !== 'UPCOMING') return false;
      if (mode === 'ALL' && s.status === 'ENDED') return false;
      if (sport !== 'ALL' && s.gameName !== sport && s.score?.sportType !== sport) {
        return false;
      }
      return true;
    });
  }, [streams, mode, sport]);

  const liveCount = useMemo(
    () => streams.filter((s) => s.status === 'LIVE').length,
    [streams]
  );

  return (
    <View style={styles.sectionWrap}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.heading, { color: colors.text }]}>Live & Upcoming</Text>
          <Text style={[styles.sub, { color: colors.muted }]}>
            {liveCount > 0 ? `${liveCount} live now` : 'No active live streams right now'}
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/(tabs)/live')}
          style={[
            styles.ghostBtn,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.ghostBtnText, { color: colors.brand }]}>Full View</Text>
        </Pressable>
      </View>

      <IndependentHorizontalScroll
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {(['ALL', 'LIVE', 'UPCOMING'] as const).map((k) => {
          const active = mode === k;
          return (
            <Pressable
              key={k}
              onPress={() => setMode(k)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.brand : colors.surface,
                  borderColor: active ? colors.brand : colors.border,
                },
              ]}
            >
              <Text
                style={[styles.chipText, { color: active ? '#FFFFFF' : colors.textBody }]}
              >
                {k === 'ALL' ? 'All Active' : k === 'LIVE' ? 'Live Now' : 'Upcoming'}
              </Text>
            </Pressable>
          );
        })}
        {['ALL', ...SPORT_KEYS].map((sp) => {
          const active = sport === sp;
          return (
            <Pressable
              key={`sp-${sp}`}
              onPress={() => setSport(sp)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.brandSoft : colors.surface,
                  borderColor: active ? colors.brandBorder : colors.border,
                },
              ]}
            >
              <Text
                style={[styles.chipText, { color: active ? colors.brand : colors.muted }]}
              >
                {sp === 'ALL' ? 'All Sports' : sp}
              </Text>
            </Pressable>
          );
        })}
      </IndependentHorizontalScroll>

      {filtered.length > 0 ? (
        <View style={styles.list}>
          {filtered.map((m) => (
            <MatchListRow
              key={m.id}
              stream={m}
              onPress={() => router.push(`/match/${m.id}`)}
            />
          ))}
        </View>
      ) : (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Radio size={24} color={colors.muted} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            No matches found
          </Text>
          <Text style={[styles.emptySub, { color: colors.muted }]}>
            Try switching filters or check completed replays.
          </Text>
          <Pressable
            onPress={() => router.push('/replays')}
            style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
          >
            <Text style={styles.primaryBtnText}>Browse Replays</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

/* ───────────────────────── TOURNAMENTS INLINE ───────────────────────── */
export function InlineTournamentsSection() {
  const { colors } = useTheme();
  const [status, setStatus] = useState<'ALL' | 'ONGOING' | 'UPCOMING' | 'COMPLETED'>('ALL');
  const [search, setSearch] = useState('');

  const q = useQuery({
    queryKey: ['tournaments', 'inline-home'],
    queryFn: () => tournamentsApi.listTournaments(),
    staleTime: 45_000,
  });

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (q.data || []).filter((t) => {
      if (status !== 'ALL' && t.status !== status) return false;
      if (term) {
        const hay = `${t.name} ${t.sportType || ''} ${t.location || ''}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [q.data, status, search]);

  return (
    <View style={styles.sectionWrap}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.heading, { color: colors.text }]}>Tournaments</Text>
          <Text style={[styles.sub, { color: colors.muted }]}>
            {filtered.length} competitions listed
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/tournament/create')}
          style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
        >
          <Plus size={14} color="#FFFFFF" />
          <Text style={styles.primaryBtnText}>Create</Text>
        </Pressable>
      </View>

      <View
        style={[
          styles.searchBox,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Search size={16} color={colors.muted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search tournaments, city or sport..."
          placeholderTextColor={colors.muted}
          style={[styles.searchInput, { color: colors.text }]}
        />
      </View>

      <IndependentHorizontalScroll
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {(['ALL', 'ONGOING', 'UPCOMING', 'COMPLETED'] as const).map((k) => {
          const active = status === k;
          return (
            <Pressable
              key={k}
              onPress={() => setStatus(k)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.brand : colors.surface,
                  borderColor: active ? colors.brand : colors.border,
                },
              ]}
            >
              <Text
                style={[styles.chipText, { color: active ? '#FFFFFF' : colors.textBody }]}
              >
                {k === 'ALL' ? 'All' : k.charAt(0) + k.slice(1).toLowerCase()}
              </Text>
            </Pressable>
          );
        })}
      </IndependentHorizontalScroll>

      {q.isPending ? (
        <ActivityIndicator color={colors.brand} style={{ marginVertical: 24 }} />
      ) : filtered.length > 0 ? (
        <View style={styles.list}>
          {filtered.map((item) => {
            const logo = resolveApiMediaUrl(item.logoUrl);
            const dateRange = formatTournamentDateRange(item.startDate, item.endDate);
            return (
              <Pressable
                key={item.id}
                onPress={() => router.push(`/tournament/${item.id}`)}
                style={[
                  styles.entityCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                {logo ? (
                  <Image source={{ uri: logo }} style={styles.entityLogo} />
                ) : (
                  <View
                    style={[
                      styles.entityLogo,
                      styles.logoCenter,
                      { backgroundColor: colors.brandSoft },
                    ]}
                  >
                    <Trophy size={20} color={colors.brand} />
                  </View>
                )}
                <View style={{ flex: 1, gap: 3 }}>
                  <View style={styles.titleRow}>
                    <Text
                      style={[styles.entityTitle, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {item.name}
                    </Text>
                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor:
                            item.status === 'ONGOING'
                              ? colors.liveSoft
                              : item.status === 'COMPLETED'
                                ? colors.surfaceMuted
                                : colors.emeraldSoft,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusBadgeText,
                          {
                            color:
                              item.status === 'ONGOING'
                                ? colors.live
                                : item.status === 'COMPLETED'
                                  ? colors.muted
                                  : colors.emerald,
                          },
                        ]}
                      >
                        {item.status}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.entityMeta, { color: colors.muted }]} numberOfLines={1}>
                    {item.sportType || 'Sports'}
                    {item.location ? ` · ${item.location}` : ''}
                  </Text>
                  {dateRange ? (
                    <View style={styles.metaLine}>
                      <Calendar size={12} color={colors.muted} />
                      <Text style={[styles.metaLineText, { color: colors.muted }]}>
                        {dateRange}
                      </Text>
                    </View>
                  ) : null}
                </View>
                <ChevronRight size={17} color={colors.muted} />
              </Pressable>
            );
          })}
        </View>
      ) : (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Trophy size={24} color={colors.muted} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            No tournaments match
          </Text>
          <Pressable
            onPress={() => router.push('/tournament/create')}
            style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
          >
            <Plus size={14} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>Host Tournament</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

/* ───────────────────────── TEAMS INLINE ───────────────────────── */
export function InlineTeamsSection() {
  const { colors } = useTheme();
  const [search, setSearch] = useState('');
  const [sport, setSport] = useState('ALL');

  const q = useQuery({
    queryKey: ['teams', 'inline-home'],
    queryFn: () => teamsApi.listTeams(),
    staleTime: 45_000,
  });

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (q.data || []).filter((t) => {
      if (sport !== 'ALL' && t.sportType !== sport) return false;
      if (term) {
        const hay = `${t.name} ${t.city || ''} ${t.sportType || ''}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [q.data, search, sport]);

  return (
    <View style={styles.sectionWrap}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.heading, { color: colors.text }]}>Teams</Text>
          <Text style={[styles.sub, { color: colors.muted }]}>
            {filtered.length} registered squads
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/teams/create' as never)}
          style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
        >
          <Plus size={14} color="#FFFFFF" />
          <Text style={styles.primaryBtnText}>Create Team</Text>
        </Pressable>
      </View>

      <View
        style={[
          styles.searchBox,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Search size={16} color={colors.muted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search teams or cities..."
          placeholderTextColor={colors.muted}
          style={[styles.searchInput, { color: colors.text }]}
        />
      </View>

      <IndependentHorizontalScroll
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {['ALL', ...SPORT_KEYS].map((sp) => {
          const active = sport === sp;
          return (
            <Pressable
              key={sp}
              onPress={() => setSport(sp)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.brand : colors.surface,
                  borderColor: active ? colors.brand : colors.border,
                },
              ]}
            >
              <Text
                style={[styles.chipText, { color: active ? '#FFFFFF' : colors.textBody }]}
              >
                {sp === 'ALL' ? 'All Sports' : sp}
              </Text>
            </Pressable>
          );
        })}
      </IndependentHorizontalScroll>

      {q.isPending ? (
        <ActivityIndicator color={colors.brand} style={{ marginVertical: 24 }} />
      ) : filtered.length > 0 ? (
        <View style={styles.list}>
          {filtered.slice(0, 30).map((team) => (
            <Pressable
              key={team.id}
              onPress={() => router.push(`/teams/${team.id}`)}
              style={[
                styles.entityCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <TeamAvatar name={team.name} logoUrl={team.logoUrl} size={46} />
              <View style={{ flex: 1, gap: 3 }}>
                <View style={styles.titleRow}>
                  <Text
                    style={[styles.entityTitle, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {team.name}
                  </Text>
                  {team.recruitingOpen ? (
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: colors.emeraldSoft },
                      ]}
                    >
                      <Text
                        style={[styles.statusBadgeText, { color: colors.emerald }]}
                      >
                        OPEN
                      </Text>
                    </View>
                  ) : null}
                </View>
                <Text style={[styles.entityMeta, { color: colors.muted }]} numberOfLines={1}>
                  {team.sportType || 'Sports'}
                  {team.city ? ` · ${team.city}` : ''}
                  {team.captainName ? ` · Capt: ${team.captainName}` : ''}
                </Text>
                <View style={styles.metaLine}>
                  <Users size={12} color={colors.muted} />
                  <Text style={[styles.metaLineText, { color: colors.muted }]}>
                    {team.playerCount ?? 0} players ·{' '}
                    {formatCompactCount(team.followersCount ?? 0)} followers
                  </Text>
                </View>
              </View>
              <ChevronRight size={17} color={colors.muted} />
            </Pressable>
          ))}
        </View>
      ) : (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Shield size={24} color={colors.muted} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No teams found</Text>
          <Pressable
            onPress={() => router.push('/teams?create=1')}
            style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
          >
            <Plus size={14} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>Create Your Team</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

/* ───────────────────────── PLAYERS INLINE ───────────────────────── */
export function InlinePlayersSection() {
  const { colors } = useTheme();
  const [search, setSearch] = useState('');
  const [sport, setSport] = useState('');

  const q = useQuery({
    queryKey: ['players', 'inline-home', search.trim(), sport],
    queryFn: () =>
      playersApi.listPublicVerifiedPlayers({
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(sport ? { sport } : {}),
        limit: 30,
      }),
    staleTime: 30_000,
  });

  const players = q.data?.players || [];

  return (
    <View style={styles.sectionWrap}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.heading, { color: colors.text }]}>Players</Text>
          <Text style={[styles.sub, { color: colors.muted }]}>
            Verified athletes & local stars
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/my-player-id')}
          style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
        >
          <BadgeCheck size={14} color="#FFFFFF" />
          <Text style={styles.primaryBtnText}>My ID</Text>
        </Pressable>
      </View>

      <View
        style={[
          styles.searchBox,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Search size={16} color={colors.muted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search players by name, city or ID..."
          placeholderTextColor={colors.muted}
          style={[styles.searchInput, { color: colors.text }]}
        />
      </View>

      <IndependentHorizontalScroll
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {['', ...SPORT_KEYS].map((sp) => {
          const active = sport === sp;
          return (
            <Pressable
              key={sp || 'all'}
              onPress={() => setSport(sp)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.brand : colors.surface,
                  borderColor: active ? colors.brand : colors.border,
                },
              ]}
            >
              <Text
                style={[styles.chipText, { color: active ? '#FFFFFF' : colors.textBody }]}
              >
                {sp || 'All Sports'}
              </Text>
            </Pressable>
          );
        })}
      </IndependentHorizontalScroll>

      {q.isPending ? (
        <ActivityIndicator color={colors.brand} style={{ marginVertical: 24 }} />
      ) : players.length > 0 ? (
        <View style={styles.list}>
          {players.map((p) => (
            <Pressable
              key={p.id}
              onPress={() => router.push(`/verified-player/${p.id}`)}
              style={[
                styles.entityCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <TeamAvatar name={p.fullName} logoUrl={p.profilePhotoUrl} size={46} />
              <View style={{ flex: 1, gap: 2 }}>
                <View style={styles.titleRow}>
                  <Text
                    style={[styles.entityTitle, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {p.fullName}
                  </Text>
                  {p.hasVerificationBadge || p.isVerifiedPlayer ? (
                    <BadgeCheck size={15} color={colors.emerald} />
                  ) : null}
                </View>
                <Text style={[styles.entityMeta, { color: colors.muted }]} numberOfLines={1}>
                  {p.sports?.[0]?.sportName || 'Athlete'}
                  {p.city ? ` · ${p.city}` : ''}
                </Text>
                {p.uniquePlayerId ? (
                  <Text style={[styles.metaLineText, { color: colors.brand }]}>
                    {p.uniquePlayerId}
                  </Text>
                ) : null}
              </View>
              <ChevronRight size={17} color={colors.muted} />
            </Pressable>
          ))}
        </View>
      ) : (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Users size={24} color={colors.muted} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            No players found
          </Text>
          <Pressable
            onPress={() => router.push('/players')}
            style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
          >
            <Text style={styles.primaryBtnText}>Open Directory</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

/* ───────────────────────── ACADEMIES INLINE ───────────────────────── */
export function InlineAcademiesSection() {
  const { colors } = useTheme();
  const [search, setSearch] = useState('');

  const q = useQuery({
    queryKey: ['academies', 'inline-home', search.trim()],
    queryFn: () =>
      academiesApi.listPublicAcademies({
        ...(search.trim() ? { search: search.trim() } : {}),
        limit: 24,
      }),
    staleTime: 45_000,
  });

  const academies = q.data?.academies || [];

  return (
    <View style={styles.sectionWrap}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.heading, { color: colors.text }]}>Sports Academies</Text>
          <Text style={[styles.sub, { color: colors.muted }]}>
            Coaching centers & trial programs
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/academies/register')}
          style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
        >
          <Plus size={14} color="#FFFFFF" />
          <Text style={styles.primaryBtnText}>Add Academy</Text>
        </Pressable>
      </View>

      <View
        style={[
          styles.searchBox,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Search size={16} color={colors.muted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search academies by name or city..."
          placeholderTextColor={colors.muted}
          style={[styles.searchInput, { color: colors.text }]}
        />
      </View>

      {q.isPending ? (
        <ActivityIndicator color={colors.brand} style={{ marginVertical: 24 }} />
      ) : academies.length > 0 ? (
        <View style={styles.list}>
          {academies.map((ac) => {
            const logo = resolveApiMediaUrl(ac.logoUrl || ac.coverImageUrl);
            const fees = formatAcademyFeeSummary(ac);
            return (
              <Pressable
                key={ac.id}
                onPress={() => router.push(`/academies/${ac.id}`)}
                style={[
                  styles.entityCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                {logo ? (
                  <Image source={{ uri: logo }} style={styles.entityLogo} />
                ) : (
                  <View
                    style={[
                      styles.entityLogo,
                      styles.logoCenter,
                      { backgroundColor: colors.brandSoft },
                    ]}
                  >
                    <Building2 size={20} color={colors.brand} />
                  </View>
                )}
                <View style={{ flex: 1, gap: 3 }}>
                  <View style={styles.titleRow}>
                    <Text
                      style={[styles.entityTitle, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {ac.name}
                    </Text>
                    {ac.admissionOpen ? (
                      <View
                        style={[
                          styles.statusBadge,
                          { backgroundColor: colors.emeraldSoft },
                        ]}
                      >
                        <Text
                          style={[styles.statusBadgeText, { color: colors.emerald }]}
                        >
                          OPEN
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <View style={styles.metaLine}>
                    <MapPin size={12} color={colors.muted} />
                    <Text
                      style={[styles.metaLineText, { color: colors.muted }]}
                      numberOfLines={1}
                    >
                      {[ac.city, ac.state].filter(Boolean).join(', ') || 'Location listed'}
                    </Text>
                  </View>
                  {fees ? (
                    <Text style={[styles.metaLineText, { color: colors.brand }]}>
                      {fees}
                    </Text>
                  ) : null}
                </View>
                <ChevronRight size={17} color={colors.muted} />
              </Pressable>
            );
          })}
        </View>
      ) : (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Building2 size={24} color={colors.muted} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            No academies found
          </Text>
          <Pressable
            onPress={() => router.push('/academies/register')}
            style={[styles.primaryBtn, { backgroundColor: colors.brand }]}
          >
            <Plus size={14} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>Register Academy</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

/* ───────────────────────── LEADERBOARD INLINE ───────────────────────── */
export function InlineLeaderboardSection() {
  const { colors } = useTheme();
  const [sport, setSport] = useState<'Cricket' | 'Kabaddi' | 'Football' | 'Volleyball'>(
    'Cricket'
  );
  const metricBySport: Record<string, { key: string; unit: string }> = {
    Cricket: { key: 'runs', unit: 'Runs' },
    Kabaddi: { key: 'totalKabaddiPoints', unit: 'Pts' },
    Football: { key: 'goals', unit: 'Goals' },
    Volleyball: { key: 'attackPoints', unit: 'Pts' },
  };
  const metric = metricBySport[sport];

  const q = useQuery({
    queryKey: ['leaderboards', 'inline-home', sport],
    queryFn: () =>
      leaderboardsApi.getLeaderboards({
        sportType: sport,
      }),
    staleTime: 45_000,
  });

  const rows = useMemo(() => {
    const entries = q.data?.entries || [];
    const getVal = (row: (typeof entries)[number]): number => {
      if (sport === 'Cricket') return Number(row.runs ?? 0);
      if (sport === 'Kabaddi') return Number(row.totalKabaddiPoints ?? 0);
      if (sport === 'Football') return Number(row.goals ?? 0);
      return Number(row.attackPoints ?? 0);
    };
    return [...entries]
      .sort((a, b) => getVal(b) - getVal(a))
      .slice(0, 15)
      .map((row) => ({
        id: row.playerId,
        name: row.playerName,
        avatarUrl: row.avatarUrl,
        teamName: row.teamName,
        value: getVal(row),
      }));
  }, [q.data, sport]);

  return (
    <View style={styles.sectionWrap}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.heading, { color: colors.text }]}>Leaderboard</Text>
          <Text style={[styles.sub, { color: colors.muted }]}>
            Top {sport} performers ({metric.unit})
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/leaderboards')}
          style={[
            styles.ghostBtn,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.ghostBtnText, { color: colors.brand }]}>Full Board</Text>
        </Pressable>
      </View>

      <IndependentHorizontalScroll
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {(['Cricket', 'Kabaddi', 'Football', 'Volleyball'] as const).map((sp) => {
          const active = sport === sp;
          return (
            <Pressable
              key={sp}
              onPress={() => setSport(sp)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.brand : colors.surface,
                  borderColor: active ? colors.brand : colors.border,
                },
              ]}
            >
              <Text
                style={[styles.chipText, { color: active ? '#FFFFFF' : colors.textBody }]}
              >
                {sp}
              </Text>
            </Pressable>
          );
        })}
      </IndependentHorizontalScroll>

      {q.isPending ? (
        <ActivityIndicator color={colors.brand} style={{ marginVertical: 24 }} />
      ) : rows.length > 0 ? (
        <View style={styles.list}>
          {rows.map((row, idx) => (
            <View
              key={`${row.id || row.name}-${idx}`}
              style={[
                styles.rankCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View
                style={[
                  styles.rankBadge,
                  {
                    backgroundColor:
                      idx === 0
                        ? '#FEF3C7'
                        : idx === 1
                          ? '#E2E8F0'
                          : idx === 2
                            ? '#FFEDD5'
                            : colors.surfaceMuted,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.rankNum,
                    {
                      color:
                        idx === 0
                          ? '#B45309'
                          : idx === 1
                            ? '#334155'
                            : idx === 2
                              ? '#C2410C'
                              : colors.muted,
                    },
                  ]}
                >
                  {idx + 1}
                </Text>
              </View>
              <TeamAvatar name={row.name} logoUrl={row.avatarUrl} size={40} />
              <View style={{ flex: 1 }}>
                <Text
                  style={[styles.entityTitle, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {row.name}
                </Text>
                <Text
                  style={[styles.entityMeta, { color: colors.muted }]}
                  numberOfLines={1}
                >
                  {row.teamName || sport}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.rankValue, { color: colors.brand }]}>
                  {row.value ?? 0}
                </Text>
                <Text style={[styles.rankUnit, { color: colors.muted }]}>
                  {metric.unit}
                </Text>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Award size={24} color={colors.muted} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            No rankings yet for {sport}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionWrap: {
    paddingHorizontal: 16,
    gap: 12,
    paddingBottom: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  heading: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  sub: {
    fontSize: 12.5,
    marginTop: 1,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 10,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  ghostBtn: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  ghostBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  chipRow: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  list: {
    gap: 10,
  },
  entityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  entityLogo: {
    width: 46,
    height: 46,
    borderRadius: 12,
  },
  logoCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  entityTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    flexShrink: 1,
  },
  entityMeta: {
    fontSize: 12,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaLineText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  statusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  rankCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  rankBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankNum: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  rankValue: {
    fontSize: 17,
    fontWeight: '800',
  },
  rankUnit: {
    fontSize: 10,
    fontWeight: '600',
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 28,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  emptySub: {
    fontSize: 12.5,
    textAlign: 'center',
  },
});
