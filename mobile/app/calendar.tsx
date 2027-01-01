import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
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
  Calendar as CalendarIcon,
  Filter,
  MapPin,
  RefreshCw,
  Share2,
  X,
} from 'lucide-react-native';
import { homeApi } from '../src/services/homeApi';
import { useLanguage } from '../src/context/LanguageContext';
import { extractApiError } from '../src/api/client';
import { getSocketClient, retainFeedRoom } from '../src/socket/client';
import { LiveStreamData } from '../src/types/models';
import { COLORS } from '../src/theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../src/theme/themedPalette';
import {
  SPORT_KEYS,
  formatMatchTime,
  getHeroScoreParts,
} from '../src/utils/formatters';
import {
  STANDARD_MATCH_STATUSES,
  StandardMatchStatus,
  getMatchStatusStyle,
  resolveMatchStatus,
} from '../src/utils/matchStatus';
import {
  cancelMatchReminderNotifications,
  loadSavedMatchReminders,
  saveMatchReminders,
  scheduleMatchReminderNotifications,
} from '../src/utils/matchReminders';
import { useToast } from '../src/context/ToastContext';
import { triggerLightHaptic } from '../src/utils/haptics';
import { openLocationInMaps } from '../src/utils/mapLink';
import {
  LiveBroadcastCard,
  UpcomingFixtureCard,
  shareMatchStream,
} from '../src/components/live/LiveMatchCards';
import { TeamAvatar } from '../src/components/home/TeamAvatar';

type DateRangeTab = 'all' | 'today' | 'tomorrow' | 'weekend' | 'upcoming' | 'custom';

const DATE_TABS: { id: DateRangeTab; label: string; hi: string }[] = [
  { id: 'all', label: 'All Dates', hi: 'सभी तारीखें' },
  { id: 'today', label: 'Today', hi: 'आज' },
  { id: 'tomorrow', label: 'Tomorrow', hi: 'कल' },
  { id: 'weekend', label: 'This Weekend', hi: 'वीकेंड' },
  { id: 'upcoming', label: 'Upcoming', hi: 'आगामी' },
  { id: 'custom', label: 'Pick Date', hi: 'तारीख चुनें' },
];

function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function buildQuickDates(days = 14): { key: string; weekday: string; day: string; month: string }[] {
  const now = new Date();
  const items = [];
  for (let i = -3; i < days - 3; i += 1) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    items.push({
      key: toLocalDateKey(d),
      weekday: d.toLocaleDateString(undefined, { weekday: 'short' }),
      day: String(d.getDate()),
      month: d.toLocaleDateString(undefined, { month: 'short' }),
    });
  }
  return items;
}

export default function CalendarScreen() {
  const { COLORS } = useThemedColors();
  const { tr } = useLanguage();
  const { showToast } = useToast();
  const styles = useScreenStyles();
  const [dateTab, setDateTab] = useState<DateRangeTab>('all');
  const [customDate, setCustomDate] = useState(() => toLocalDateKey(new Date()));
  const [sportFilter, setSportFilter] = useState('');
  const [tournamentFilter, setTournamentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<StandardMatchStatus | ''>('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [reminders, setReminders] = useState<string[]>([]);

  const quickDates = useMemo(() => buildQuickDates(14), []);

  useEffect(() => {
    void loadSavedMatchReminders().then(setReminders);
  }, []);

  const streamsQuery = useQuery({
    queryKey: ['calendar', 'streams'],
    queryFn: () => homeApi.getStreams({ limit: 100 }),
    staleTime: 25_000,
  });

  const tournamentsQuery = useQuery({
    queryKey: ['calendar', 'tournaments'],
    queryFn: () => homeApi.getTournaments(),
    staleTime: 60_000,
  });

  const { refetch: refetchStreams } = streamsQuery;
  const { refetch: refetchTournaments } = tournamentsQuery;

  const toggleReminder = useCallback(
    (id: string) => {
      triggerLightHaptic();
      const targetStream = (streamsQuery.data ?? []).find((s) => s.id === id);
      const isRemoving = reminders.includes(id);
      const next = isRemoving ? reminders.filter((x) => x !== id) : [id, ...reminders];
      setReminders(next);
      void saveMatchReminders(next);

      if (isRemoving) {
        void cancelMatchReminderNotifications(id);
        showToast(tr('Match reminder removed.', 'मैच रिमाइंडर हटा दिया गया।'), 'ok', 2000);
        return;
      }

      if (targetStream) {
        const title =
          targetStream.matchTitle ||
          [targetStream.teamAName, targetStream.teamBName].filter(Boolean).join(' vs ') ||
          'Upcoming Match';
        void scheduleMatchReminderNotifications({
          id: targetStream.id,
          title,
          matchDate: targetStream.matchDate,
          tournamentName: targetStream.tournamentName,
        }).then((res) => {
          if (res.scheduled) {
            showToast(
              tr('Alert set for 15 min before kickoff!', 'किक-ऑफ से 15 मिनट पहले अलर्ट सेट!'),
              'ok',
              2400
            );
          } else {
            showToast(res.reason || tr('Reminder saved.', 'रिमाइंडर सहेजा गया।'), 'ok', 2400);
          }
        });
      }
    },
    [reminders, streamsQuery.data, showToast, tr]
  );

  useEffect(() => {
    const socket = getSocketClient();
    const releaseFeed = retainFeedRoom();
    let hasConnectedOnce = socket.connected;

    const handleConnect = () => {
      if (hasConnectedOnce) void refetchStreams();
      hasConnectedOnce = true;
    };
    const handleUpdate = () => {
      void refetchStreams();
    };

    socket.on('connect', handleConnect);
    socket.on('stream:updated', handleUpdate);
    socket.on('stream:status', handleUpdate);
    socket.on('score:updated', handleUpdate);

    return () => {
      releaseFeed();
      socket.off('connect', handleConnect);
      socket.off('stream:updated', handleUpdate);
      socket.off('stream:status', handleUpdate);
      socket.off('score:updated', handleUpdate);
    };
  }, [refetchStreams]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const [streamsRes] = await Promise.all([refetchStreams(), refetchTournaments()]);
      const latestStreams = streamsRes.data ?? [];
      if (latestStreams.length > 0 && reminders.length > 0) {
        const upcomingSaved = latestStreams.filter(
          (s) => reminders.includes(s.id) && s.matchDate && new Date(s.matchDate).getTime() > Date.now()
        );
        await Promise.all(
          upcomingSaved.slice(0, 12).map((s) => {
            const title =
              s.matchTitle ||
              [s.teamAName, s.teamBName].filter(Boolean).join(' vs ') ||
              'Upcoming Match';
            return scheduleMatchReminderNotifications({
              id: s.id,
              title,
              matchDate: s.matchDate,
              tournamentName: s.tournamentName,
            });
          })
        );
        if (upcomingSaved.length > 0) {
          showToast(
            tr(
              `Fixtures & ${upcomingSaved.length} alert(s) synced`,
              `फ़िक्स्चर और ${upcomingSaved.length} अलर्ट सिंक हो गए`
            ),
            'ok',
            2200
          );
        }
      }
    } finally {
      setRefreshing(false);
    }
  }, [refetchStreams, refetchTournaments, reminders, showToast, tr]);

  const streams = streamsQuery.data ?? [];
  const tournaments = tournamentsQuery.data ?? [];
  const loading = streamsQuery.isPending && streams.length === 0;
  const errorMsg = streamsQuery.isError
    ? extractApiError(streamsQuery.error, 'Unable to load match schedule.')
    : null;

  const filteredStreams = useMemo(() => {
    const now = new Date();
    const todayKey = toLocalDateKey(now);
    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    const tomorrowKey = toLocalDateKey(tomorrow);

    const weekendKeys = new Set<string>();
    for (let i = 0; i < 7; i += 1) {
      const candidate = new Date(now);
      candidate.setDate(now.getDate() + i);
      const dayOfWeek = candidate.getDay();
      if (dayOfWeek === 0 || dayOfWeek === 6) {
        weekendKeys.add(toLocalDateKey(candidate));
      }
      if (weekendKeys.size >= 2 && dayOfWeek === 0) break;
    }

    return streams
      .filter((s) => {
        if (sportFilter && s.gameName !== sportFilter) return false;
        if (tournamentFilter && String(s.tournamentId || '') !== tournamentFilter) return false;

        const stdStatus = resolveMatchStatus(s, s.score || null);
        if (statusFilter && stdStatus !== statusFilter) return false;

        const dateSrc = s.matchDate || s.startedAt || s.createdAt;
        const parsed = dateSrc ? new Date(dateSrc) : null;
        const key = parsed && !Number.isNaN(parsed.getTime()) ? toLocalDateKey(parsed) : '';

        if (dateTab === 'today') return key === todayKey || s.status === 'LIVE';
        if (dateTab === 'tomorrow') return key === tomorrowKey;
        if (dateTab === 'weekend') return Boolean(key && weekendKeys.has(key));
        if (dateTab === 'upcoming') {
          return (
            stdStatus === 'UPCOMING' ||
            stdStatus === 'LIVE' ||
            Boolean(parsed && parsed >= now)
          );
        }
        if (dateTab === 'custom') {
          return key === customDate.trim();
        }
        return true;
      })
      .sort((a, b) => {
        const ta = new Date(a.matchDate || a.startedAt || a.createdAt || 0).getTime();
        const tb = new Date(b.matchDate || b.startedAt || b.createdAt || 0).getTime();
        return tb - ta;
      });
  }, [streams, dateTab, customDate, sportFilter, tournamentFilter, statusFilter]);

  const activeFilterCount =
    (sportFilter ? 1 : 0) + (tournamentFilter ? 1 : 0) + (statusFilter ? 1 : 0);
  const hasActiveFilters = activeFilterCount > 0 || dateTab !== 'all';

  const resetAllFilters = () => {
    setSportFilter('');
    setTournamentFilter('');
    setStatusFilter('');
    setDateTab('all');
  };

  const selectedTournamentName = useMemo(
    () => tournaments.find((tr) => tr.id === tournamentFilter)?.name || '',
    [tournaments, tournamentFilter]
  );

  const renderMatchItem = ({ item }: { item: LiveStreamData }) => {
    const stdStatus = resolveMatchStatus(item, item.score || null);
    const goMatch = () => router.push(`/match/${item.id}`);

    if (stdStatus === 'LIVE') {
      return <LiveBroadcastCard stream={item} onPress={goMatch} />;
    }
    if (stdStatus === 'UPCOMING') {
      return (
        <UpcomingFixtureCard
          stream={item}
          reminded={reminders.includes(item.id)}
          onToggleReminder={() => toggleReminder(item.id)}
          onPress={goMatch}
        />
      );
    }
    return <CalendarMatchCard stream={item} status={stdStatus} onPress={goMatch} />;
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {/* Controls Header */}
      <View style={styles.topControls}>
        <Text style={styles.subtitle}>
          {tr(
            'Browse live, upcoming, and completed matches by day, sport, or tournament.',
            'दिन, खेल या टूर्नामेंट के अनुसार लाइव, आगामी और समाप्त मैच देखें।'
          )}
        </Text>

        {/* Date Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabRow}
        >
          {DATE_TABS.map((tab) => {
            const active = dateTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => setDateTab(tab.id)}
                style={[styles.dateTab, active && styles.dateTabActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.dateTabText, active && styles.dateTabTextActive]}>
                  {tr(tab.label, tab.hi)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Custom Date Picker Strip */}
        {dateTab === 'custom' ? (
          <View style={styles.customDateWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.quickDateRow}
            >
              {quickDates.map((d) => {
                const selected = customDate === d.key;
                return (
                  <Pressable
                    key={d.key}
                    onPress={() => setCustomDate(d.key)}
                    style={[styles.dayCell, selected && styles.dayCellActive]}
                  >
                    <Text style={[styles.dayWeekday, selected && styles.dayTextActive]}>
                      {d.weekday}
                    </Text>
                    <Text style={[styles.dayNum, selected && styles.dayTextActive]}>
                      {d.day}
                    </Text>
                    <Text style={[styles.dayMonth, selected && styles.dayTextActive]}>
                      {d.month}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <View style={styles.dateInputRow}>
              <Text style={styles.dateInputLabel}>Date (YYYY-MM-DD):</Text>
              <TextInput
                value={customDate}
                onChangeText={setCustomDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={COLORS.textMuted}
                style={styles.dateInput}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
          </View>
        ) : null}

        {/* Filter Bar */}
        <View style={styles.filterBar}>
          <Pressable
            onPress={() => setFiltersOpen(true)}
            style={[styles.filterBtn, activeFilterCount > 0 && styles.filterBtnActive]}
          >
            <Filter
              size={14}
              color={activeFilterCount > 0 ? COLORS.white : COLORS.brand}
            />
            <Text
              style={[
                styles.filterBtnText,
                activeFilterCount > 0 && styles.filterBtnTextActive,
              ]}
            >
              {tr('Filters', 'फ़िल्टर')}{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </Text>
          </Pressable>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.activeChipsRow}
          >
            {sportFilter ? (
              <ActiveFilterChip label={sportFilter} onClear={() => setSportFilter('')} />
            ) : null}
            {selectedTournamentName ? (
              <ActiveFilterChip
                label={selectedTournamentName}
                onClear={() => setTournamentFilter('')}
              />
            ) : null}
            {statusFilter ? (
              <ActiveFilterChip
                label={statusFilter}
                onClear={() => setStatusFilter('')}
              />
            ) : null}
          </ScrollView>

          {hasActiveFilters ? (
            <Pressable onPress={resetAllFilters} hitSlop={8}>
              <Text style={styles.resetText}>{tr('Reset', 'रीसेट')}</Text>
            </Pressable>
          ) : null}
        </View>

        {tournamentsQuery.isError ? (
          <Pressable
            onPress={() => void refetchTournaments()}
            style={styles.retryInline}
          >
            <RefreshCw size={12} color={COLORS.amber} />
            <Text style={styles.retryInlineText}>
              {tr('Could not load tournaments. Tap to retry.', 'टूर्नामेंट लोड नहीं हो सके। फिर कोशिश करने के लिए टैप करें।')}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* Main Content */}
      {errorMsg && streams.length > 0 ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>{errorMsg}</Text>
          <Pressable onPress={() => void onRefresh()}>
            <Text style={styles.errorRetry}>{tr('Retry', 'पुनः प्रयास')}</Text>
          </Pressable>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="small" color={COLORS.brand} />
          <Text style={styles.mutedText}>{tr('Loading match schedule...', 'मैच शेड्यूल लोड हो रहा है...')}</Text>
        </View>
      ) : errorMsg && streams.length === 0 ? (
        <View style={styles.center}>
          <CalendarIcon size={28} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>{tr('Could not load schedule', 'शेड्यूल लोड नहीं हो सका')}</Text>
          <Text style={styles.mutedText}>{errorMsg}</Text>
          <Pressable onPress={() => void onRefresh()} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>{tr('Retry', 'पुनः प्रयास करें')}</Text>
          </Pressable>
        </View>
      ) : filteredStreams.length === 0 ? (
        <View style={styles.center}>
          <CalendarIcon size={28} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>{tr('No matches match your schedule filters', 'आपके फ़िल्टर से कोई मैच नहीं मिला')}</Text>
          <Text style={styles.mutedText}>
            {tr(
              'Try switching the date range or clearing the sport, tournament, or status filters.',
              'तारीख बदलकर देखें या खेल, टूर्नामेंट या स्टेटस फ़िल्टर साफ़ करें।'
            )}
          </Text>
          {hasActiveFilters ? (
            <Pressable onPress={resetAllFilters} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>{tr('Reset Filters', 'फ़िल्टर रीसेट करें')}</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => router.push('/(tabs)/live')}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>{tr('Browse Live Matches', 'लाइव मैच देखें')}</Text>
            </Pressable>
          )}
        </View>
      ) : (
        <FlatList
          data={filteredStreams}
          keyExtractor={(item) => item.id}
          renderItem={renderMatchItem}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={COLORS.brand}
              colors={[COLORS.brand]}
              progressBackgroundColor={COLORS.surface}
            />
          }
          ListHeaderComponent={
            <Text style={styles.countLabel}>
              {filteredStreams.length} {filteredStreams.length === 1 ? 'match' : 'matches'}
            </Text>
          }
        />
      )}

      {/* Filter Modal */}
      <Modal
        visible={filtersOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setFiltersOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setFiltersOpen(false)} />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter Schedule</Text>
              <Pressable onPress={() => setFiltersOpen(false)} hitSlop={10}>
                <X size={20} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.modalBody}>
              {/* Sport */}
              <Text style={styles.filterGroupLabel}>Sport</Text>
              <View style={styles.chipGrid}>
                <SelectChip
                  label="All Sports"
                  selected={!sportFilter}
                  onPress={() => setSportFilter('')}
                />
                {SPORT_KEYS.map((sp) => (
                  <SelectChip
                    key={sp}
                    label={sp}
                    selected={sportFilter === sp}
                    onPress={() => setSportFilter(sportFilter === sp ? '' : sp)}
                  />
                ))}
              </View>

              {/* Status */}
              <Text style={styles.filterGroupLabel}>Match Status</Text>
              <View style={styles.chipGrid}>
                <SelectChip
                  label="All Statuses"
                  selected={!statusFilter}
                  onPress={() => setStatusFilter('')}
                />
                {STANDARD_MATCH_STATUSES.map((st) => (
                  <SelectChip
                    key={st}
                    label={st}
                    selected={statusFilter === st}
                    onPress={() => setStatusFilter(statusFilter === st ? '' : st)}
                  />
                ))}
              </View>

              {/* Tournament */}
              <Text style={styles.filterGroupLabel}>Tournament</Text>
              {tournamentsQuery.isPending && tournaments.length === 0 ? (
                <ActivityIndicator size="small" color={COLORS.brand} />
              ) : (
                <View style={styles.chipGrid}>
                  <SelectChip
                    label="All Tournaments"
                    selected={!tournamentFilter}
                    onPress={() => setTournamentFilter('')}
                  />
                  {tournaments.map((tr) => (
                    <SelectChip
                      key={tr.id}
                      label={tr.name}
                      selected={tournamentFilter === tr.id}
                      onPress={() =>
                        setTournamentFilter(tournamentFilter === tr.id ? '' : tr.id)
                      }
                    />
                  ))}
                </View>
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              <Pressable
                onPress={() => {
                  setSportFilter('');
                  setTournamentFilter('');
                  setStatusFilter('');
                }}
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnText}>Clear</Text>
              </Pressable>
              <Pressable
                onPress={() => setFiltersOpen(false)}
                style={[styles.primaryBtn, { flex: 1, marginTop: 0 }]}
              >
                <Text style={styles.primaryBtnText}>
                  Show {filteredStreams.length} Matches
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function CalendarMatchCard({
  stream,
  status,
  onPress,
}: {
  stream: LiveStreamData;
  status: StandardMatchStatus;
  onPress: () => void;
}) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const stStyle = getMatchStatusStyle(status);
  const score = getHeroScoreParts(stream);
  const dateLabel = formatMatchTime(stream.matchDate || stream.startedAt || stream.createdAt);
  const cardTitle =
    stream.tournamentName ||
    stream.matchTitle ||
    `${stream.teamAName || 'Team A'} vs ${stream.teamBName || 'Team B'}`;

  return (
    <Pressable onPress={onPress} style={styles.matchCard} accessibilityRole="button">
      <View style={styles.matchCardTop}>
        <View style={styles.matchMetaLeft}>
          <View
            style={[
              styles.statusPill,
              { backgroundColor: stStyle.bg, borderColor: stStyle.border },
            ]}
          >
            <Text style={[styles.statusPillText, { color: stStyle.text }]}>
              {stStyle.shortLabel}
            </Text>
          </View>
          {stream.gameName ? (
            <Text style={styles.sportTag}>{stream.gameName}</Text>
          ) : null}
        </View>
        <Text style={styles.dateText}>{dateLabel}</Text>
      </View>

      <Text style={styles.matchCardTitle} numberOfLines={1}>
        {cardTitle}
      </Text>

      <View style={styles.teamsScoreBox}>
        <View style={styles.teamRow}>
          <View style={styles.teamLeft}>
            <TeamAvatar name={stream.teamAName || 'Team A'} logoUrl={stream.teamALogo} size={26} />
            <Text style={styles.teamName} numberOfLines={1}>
              {stream.teamAName || 'Team A'}
            </Text>
          </View>
          <View style={styles.scoreRight}>
            <Text style={styles.scoreText}>{score.teamAText}</Text>
            {score.teamASub ? <Text style={styles.scoreSub}>{score.teamASub}</Text> : null}
          </View>
        </View>

        <View style={styles.teamRow}>
          <View style={styles.teamLeft}>
            <TeamAvatar name={stream.teamBName || 'Team B'} logoUrl={stream.teamBLogo} size={26} />
            <Text style={styles.teamName} numberOfLines={1}>
              {stream.teamBName || 'Team B'}
            </Text>
          </View>
          <View style={styles.scoreRight}>
            <Text style={styles.scoreText}>{score.teamBText}</Text>
            {score.teamBSub ? <Text style={styles.scoreSub}>{score.teamBSub}</Text> : null}
          </View>
        </View>
      </View>

      {stream.score?.finalSummary || stream.score?.resultDescription ? (
        <Text style={styles.resultText} numberOfLines={2}>
          {stream.score.finalSummary || stream.score.resultDescription}
        </Text>
      ) : null}

      <View style={styles.matchCardFooter}>
        <View style={styles.locationWrap}>
          {stream.location ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                void openLocationInMaps(stream.location!);
              }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 }}
              hitSlop={6}
            >
              <MapPin size={12} color={COLORS.textMuted} />
              <Text
                style={[styles.locationText, { textDecorationLine: 'underline' }]}
                numberOfLines={1}
              >
                {stream.location}
              </Text>
            </Pressable>
          ) : null}
        </View>
        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            void shareMatchStream(stream);
          }}
          style={styles.shareBtn}
          hitSlop={6}
        >
          <Share2 size={13} color={COLORS.textSecondary} />
          <Text style={styles.shareBtnText}>Share</Text>
        </Pressable>
      </View>
    </Pressable>
  );
}

function ActiveFilterChip({ label, onClear }: { label: string; onClear: () => void }) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  return (
    <Pressable onPress={onClear} style={styles.activeChip}>
      <Text style={styles.activeChipText} numberOfLines={1}>
        {label}
      </Text>
      <X size={12} color={COLORS.brand} />
    </Pressable>
  );
}

function SelectChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const styles = useScreenStyles();
  return (
    <Pressable
      onPress={onPress}
      style={[styles.selectChip, selected && styles.selectChipActive]}
    >
      <Text
        style={[styles.selectChipText, selected && styles.selectChipTextActive]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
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
  topControls: {
    paddingTop: 10,
    paddingBottom: 10,
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.bg,
  },
  subtitle: {
    paddingHorizontal: 16,
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  tabRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  dateTab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dateTabActive: {
    backgroundColor: COLORS.brand,
    borderColor: COLORS.brand,
  },
  dateTabText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  dateTabTextActive: {
    color: COLORS.white,
  },
  customDateWrap: {
    gap: 8,
  },
  quickDateRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  dayCell: {
    width: 52,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    gap: 1,
  },
  dayCellActive: {
    backgroundColor: COLORS.brand,
    borderColor: COLORS.brand,
  },
  dayWeekday: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  dayNum: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  dayMonth: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '600',
  },
  dayTextActive: {
    color: COLORS.white,
  },
  dateInputRow: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dateInputLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  dateInput: {
    flex: 1,
    height: 36,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.textPrimary,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  filterBar: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterBtnActive: {
    backgroundColor: COLORS.brand,
    borderColor: COLORS.brand,
  },
  filterBtnText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  filterBtnTextActive: {
    color: COLORS.white,
  },
  activeChipsRow: {
    gap: 6,
    alignItems: 'center',
  },
  activeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: 150,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.brandSoft,
    borderWidth: 1,
    borderColor: 'rgba(255,107,0,0.35)',
  },
  activeChipText: {
    color: COLORS.brand,
    fontSize: 11,
    fontWeight: '700',
    flexShrink: 1,
  },
  resetText: {
    color: COLORS.brand,
    fontSize: 12,
    fontWeight: '700',
  },
  retryInline: {
    marginHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: 'rgba(245,158,11,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.3)',
  },
  retryInlineText: {
    color: COLORS.amber,
    fontSize: 11,
    fontWeight: '600',
  },
  errorBanner: {
    marginHorizontal: 16,
    marginTop: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: COLORS.liveSoft,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.35)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  errorBannerText: {
    flex: 1,
    color: '#FCA5A5',
    fontSize: 12,
  },
  errorRetry: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 10,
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
    lineHeight: 19,
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 12,
  },
  countLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 2,
  },
  primaryBtn: {
    marginTop: 6,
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
    paddingHorizontal: 18,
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
  matchCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 13,
    gap: 9,
  },
  matchCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  matchMetaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  statusPill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusPillText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  sportTag: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  dateText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  matchCardTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  teamsScoreBox: {
    gap: 7,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 10,
  },
  teamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  teamLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  teamName: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  scoreRight: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  scoreText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  scoreSub: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '600',
  },
  resultText: {
    color: COLORS.emerald,
    fontSize: 12,
    fontWeight: '700',
  },
  matchCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
    paddingTop: 8,
  },
  locationWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minWidth: 0,
  },
  locationText: {
    color: COLORS.textMuted,
    fontSize: 11,
    flexShrink: 1,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  shareBtnText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '78%',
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
    gap: 12,
  },
  filterGroupLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: 4,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  selectChip: {
    maxWidth: '100%',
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
