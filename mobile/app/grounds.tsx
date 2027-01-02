import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, router } from 'expo-router';
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  ExternalLink,
  LocateFixed,
  MapPin,
  MessageCircle,
  Plus,
  Shield,
  Users,
  X,
} from 'lucide-react-native';
import { useTheme } from '../src/context/ThemeContext';
import { useLanguage } from '../src/context/LanguageContext';
import { useAuth } from '../src/context/AuthContext';
import { useToast } from '../src/context/ToastContext';
import { triggerLightHaptic } from '../src/utils/haptics';
import { scheduleMatchReminderNotifications } from '../src/utils/matchReminders';
import {
  detectCurrentLocation,
  type DetectedCurrentLocation,
} from '../src/utils/currentLocation';
import {
  groundsApi,
  type ChallengePostType,
  type GroundChallengeItem,
} from '../src/services/groundsApi';

const SPORTS = ['All', 'Cricket', 'Football', 'Kabaddi', 'Volleyball', 'Badminton'];

/* ───────────────────── helpers ───────────────────── */

function formatDate(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

function formatDateForApi(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatTimeForDisplay(d: Date): string {
  const h = d.getHours();
  const m = d.getMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(m).padStart(2, '0')} ${ampm}`;
}

function todayAt(hour: number, minute: number): Date {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return d;
}

/* ───────────────────── screen ───────────────────── */

export default function OpenGroundsScreen() {
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [typeFilter, setTypeFilter] = useState<'ALL' | ChallengePostType>('ALL');
  const [sportFilter, setSportFilter] = useState('All');
  const [cityFilter, setCityFilter] = useState('');
  const [items, setItems] = useState<GroundChallengeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [remindedIds, setRemindedIds] = useState<Record<string, boolean>>({});

  // Post modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [postType, setPostType] = useState<ChallengePostType>('OPPONENT_WANTED');
  const [sport, setSport] = useState('Cricket');
  const [city, setCity] = useState(user?.city || '');
  const [groundName, setGroundName] = useState('');
  const [currentLocation, setCurrentLocation] =
    useState<DetectedCurrentLocation | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);
  const [matchDate, setMatchDate] = useState<Date>(todayAt(18, 30));
  const [startTime, setStartTime] = useState<Date>(todayAt(18, 30));
  const [endTime, setEndTime] = useState<Date>(todayAt(21, 30));
  const [teamName, setTeamName] = useState('');
  const [spotsNeeded, setSpotsNeeded] = useState('2');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{
    location?: string;
    spotsNeeded?: string;
  }>({});

  // Date/time picker visibility
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);

  /* ────────── Auto-scroll sport chips state ────────── */

  // Filter row (on screen)
  const filterScrollRef = useRef<ScrollView>(null);
  const filterViewportW = useRef(0);
  const filterContentW = useRef(0);
  const filterChipLayouts = useRef<Record<string, { x: number; width: number }>>(
    {}
  );

  // Create modal sport picker
  const modalSportScrollRef = useRef<ScrollView>(null);
  const modalSportViewportW = useRef(0);
  const modalSportContentW = useRef(0);
  const modalSportChipLayouts = useRef<
    Record<string, { x: number; width: number }>
  >({});

  const emerald = (colors as any).emerald || '#059669';
  const emeraldSoft =
    (colors as any).emeraldSoft ||
    (isDark ? 'rgba(5,150,105,0.14)' : '#ECFDF5');
  const danger = (colors as any).danger || (isDark ? '#FCA5A5' : '#DC2626');
  const dangerSoft =
    (colors as any).dangerSoft ||
    (isDark ? 'rgba(220,38,38,0.14)' : '#FEF2F2');

  /* ────────── Auto-scroll sport chips ──────────
   * Shows the selected chip PLUS its immediate previous and next neighbors.
   * If near the ends of the list, we clamp so we still get the neighbor.
   */

  const scrollChipIntoView = useCallback(
    (
      key: string,
      allKeys: string[],
      scrollRef: React.RefObject<ScrollView>,
      viewportW: number,
      contentW: number,
      layouts: Record<string, { x: number; width: number }>
    ) => {
      const idx = allKeys.indexOf(key);
      if (idx < 0) return;

      const selected = layouts[key];
      if (!selected) return;

      // Include prev + next neighbors
      const neighborStart = idx > 0 ? layouts[allKeys[idx - 1]] : null;
      const neighborEnd =
        idx < allKeys.length - 1 ? layouts[allKeys[idx + 1]] : null;

      const targetLeft = neighborStart ? neighborStart.x : selected.x;
      const targetRight = neighborEnd
        ? neighborEnd.x + neighborEnd.width
        : selected.x + selected.width;

      const targetWidth = targetRight - targetLeft;

      // Compute scrollX so the neighbor group is centered in the viewport
      const centerOffset = (viewportW - targetWidth) / 2;
      let scrollX = targetLeft - centerOffset;

      // Clamp to content bounds
      const maxScroll = Math.max(0, contentW - viewportW);
      scrollX = Math.max(0, Math.min(maxScroll, scrollX));

      // If the whole neighbor group is wider than viewport, center the selected chip
      if (targetWidth > viewportW) {
        scrollX = selected.x + selected.width / 2 - viewportW / 2;
        scrollX = Math.max(0, Math.min(maxScroll, scrollX));
      }

      scrollRef.current?.scrollTo({ x: scrollX, animated: true });
    },
    []
  );

  const handleFilterSportChange = useCallback(
    (nextSport: string) => {
      triggerLightHaptic();
      setSportFilter(nextSport);
      scrollChipIntoView(
        nextSport,
        SPORTS,
        filterScrollRef,
        filterViewportW.current,
        filterContentW.current,
        filterChipLayouts.current
      );
    },
    [scrollChipIntoView]
  );

  const handleModalSportChange = useCallback(
    (nextSport: string) => {
      triggerLightHaptic();
      setSport(nextSport);
      const list = SPORTS.filter((s) => s !== 'All');
      scrollChipIntoView(
        nextSport,
        list,
        modalSportScrollRef,
        modalSportViewportW.current,
        modalSportContentW.current,
        modalSportChipLayouts.current
      );
    },
    [scrollChipIntoView]
  );

  /* ────────── data ────────── */

  const loadList = useCallback(
    async (quiet = false) => {
      if (!quiet) setLoading(true);
      try {
        const res = await groundsApi.listChallenges({
          type: typeFilter,
          sport: sportFilter,
          city: cityFilter,
        });
        setItems(res);
      } catch {
        showToast(
          tr('Could not load open grounds.', 'ओपन ग्राउंड्स लोड नहीं हो सके।'),
          'err'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [typeFilter, sportFilter, cityFilter, showToast, tr]
  );

  useEffect(() => {
    void loadList();
  }, [loadList]);

  /* ────────── create ────────── */

  const handleDetectLocation = async () => {
    if (locatingGps) return;
    triggerLightHaptic();
    setLocatingGps(true);
    try {
      const detected = await detectCurrentLocation();
      setCurrentLocation(detected);
      setErrors((prev) => ({ ...prev, location: undefined }));
      showToast(
        tr('Current location added!', 'करंट लोकेशन जुड़ गई!'),
        'ok'
      );
    } catch (err: any) {
      showToast(
        err?.message ||
          tr(
            'Could not detect current location.',
            'करंट लोकेशन नहीं मिल सकी।'
          ),
        'err'
      );
    } finally {
      setLocatingGps(false);
    }
  };

  const handleCreate = async () => {
    if (!user) {
      showToast(
        tr('Sign in to post an opening.', 'पोस्ट करने के लिए साइन इन करें।'),
        'info'
      );
      return;
    }

    const next: typeof errors = {};
    const hasManualLocation = Boolean(city.trim() || groundName.trim());
    const hasCurrentLocation = Boolean(currentLocation);
    if (!hasManualLocation && !hasCurrentLocation) {
      next.location = tr(
        'Enter city, ground/turf name, or add current location',
        'शहर, मैदान/टर्फ का नाम या करंट लोकेशन में से कोई एक जोड़ें'
      );
    }
    if (postType === 'NEED_PLAYERS') {
      const n = Number(spotsNeeded);
      if (!Number.isFinite(n) || n < 1 || n > 99) {
        next.spotsNeeded = tr('Enter 1–99 players', '1–99 खिलाड़ी दर्ज करें');
      }
    }
    setErrors(next);
    if (Object.keys(next).length > 0) {
      triggerLightHaptic();
      return;
    }

    triggerLightHaptic();
    setSubmitting(true);
    try {
      const dateStr = formatDateForApi(matchDate);
      const timeWindow = `${formatTimeForDisplay(startTime)} – ${formatTimeForDisplay(endTime)}`;
      const spots =
        postType === 'OPPONENT_WANTED'
          ? 1
          : Math.max(1, Math.min(99, Math.floor(Number(spotsNeeded) || 1)));

      const created = await groundsApi.createChallenge({
        postType,
        sport,
        city: city.trim(),
        groundName: groundName.trim(),
        latitude: currentLocation ? currentLocation.latitude : null,
        longitude: currentLocation ? currentLocation.longitude : null,
        locationLabel: currentLocation ? currentLocation.label : '',
        matchDate: dateStr,
        timeWindow,
        teamName: teamName.trim(),
        spotsNeeded: spots,
        notes: notes.trim(),
      });
      setItems((prev) => [created, ...prev]);
      setCreateOpen(false);
      setGroundName('');
      setCurrentLocation(null);
      setNotes('');
      setSpotsNeeded('2');
      setMatchDate(todayAt(18, 30));
      setStartTime(todayAt(18, 30));
      setEndTime(todayAt(21, 30));
      setErrors({});
      showToast(tr('Opening published!', 'पोस्ट प्रकाशित हुई!'), 'ok');
    } catch (err: any) {
      showToast(
        err?.response?.data?.error || tr('Could not publish.', 'पोस्ट नहीं हुई।'),
        'err'
      );
    } finally {
      setSubmitting(false);
    }
  };

  /* ────────── actions ────────── */

  const handleRequest = async (item: GroundChallengeItem) => {
    if (!user) {
      showToast(
        tr('Sign in to respond.', 'जवाब देने के लिए साइन इन करें।'),
        'info'
      );
      return;
    }
    triggerLightHaptic();
    setBusyId(item.id);
    try {
      const updated = await groundsApi.sendRequest(item.id);
      setItems((prev) => prev.map((x) => (x.id === item.id ? updated : x)));
      showToast(tr('Request sent!', 'रिक्वेस्ट भेजी गई!'), 'ok');
    } catch (err: any) {
      showToast(
        err?.response?.data?.error || tr('Could not send request.', 'रिक्वेस्ट नहीं गई।'),
        'err'
      );
    } finally {
      setBusyId('');
    }
  };

  const handleRespond = async (
    challengeId: string,
    reqUserId: string,
    action: 'ACCEPT' | 'DECLINE'
  ) => {
    triggerLightHaptic();
    setBusyId(`${challengeId}:${reqUserId}`);
    try {
      const updated = await groundsApi.respondRequest(challengeId, reqUserId, action);
      setItems((prev) => prev.map((x) => (x.id === challengeId ? updated : x)));
    } catch (err: any) {
      showToast(
        err?.response?.data?.error || tr('Could not process request.', 'कार्रवाई नहीं हो सकी।'),
        'err'
      );
    } finally {
      setBusyId('');
    }
  };

  const handleMessageUser = (targetUserId: string) => {
    if (!user) {
      showToast(
        tr('Sign in to message.', 'संदेश भेजने के लिए साइन इन करें।'),
        'info'
      );
      router.push('/login' as never);
      return;
    }
    triggerLightHaptic();
    router.push({ pathname: '/messages', params: { userId: targetUserId } } as never);
  };

  const handleRemind = async (item: GroundChallengeItem) => {
    triggerLightHaptic();
    const placeTitle =
      item.groundName || item.locationLabel || item.city || 'Pinned Location';
    const placeSub =
      item.city || item.locationLabel || tr('Current location', 'करंट लोकेशन');
    const res = await scheduleMatchReminderNotifications({
      id: `ground_${item.id}`,
      title: `${item.sport} at ${placeTitle}`,
      matchDate: item.matchDate,
      tournamentName: `${placeSub} · ${item.timeWindow}`,
    });
    if (res.scheduled) {
      setRemindedIds((prev) => ({ ...prev, [item.id]: true }));
      showToast(
        tr('Reminder scheduled before match time.', 'मैच से पहले रिमाइंडर सेट हुआ।'),
        'ok'
      );
    } else {
      showToast(
        res.reason || tr('Could not schedule notification.', 'रिमाइंडर सेट नहीं हो सका।'),
        'info'
      );
    }
  };

  /* ────────── date/time handlers ────────── */

  const onDateChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setShowDatePicker(false);
    if (event.type === 'set' && selected) {
      setMatchDate(selected);
    }
  };

  const onStartTimeChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setShowStartTimePicker(false);
    if (event.type === 'set' && selected) {
      setStartTime(selected);
      if (selected.getTime() >= endTime.getTime()) {
        setEndTime(new Date(selected.getTime() + 3 * 60 * 60 * 1000));
      }
    }
  };

  const onEndTimeChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setShowEndTimePicker(false);
    if (event.type === 'set' && selected) {
      setEndTime(selected);
    }
  };

  /* ────────── render ────────── */

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.bg }]}
      edges={['top']}
    >
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header */}
      <View
        style={[
          styles.header,
          { borderBottomColor: colors.border, backgroundColor: colors.surface },
        ]}
      >
        <Pressable
          onPress={() => router.back()}
          style={[styles.iconBtn, { backgroundColor: colors.surfaceMuted }]}
          hitSlop={10}
          accessibilityLabel="Back"
        >
          <ArrowLeft size={19} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            style={[styles.headerTitle, { color: colors.text }]}
            numberOfLines={1}
          >
            {tr('Open Grounds', 'ओपन ग्राउंड्स')}
          </Text>
          <Text
            style={[styles.headerSub, { color: colors.muted }]}
            numberOfLines={1}
          >
            {tr('Challenges · Fill-in players', 'चैलेंज · फ़िल-इन खिलाड़ी')}
          </Text>
        </View>
        <Pressable
          onPress={() => {
            triggerLightHaptic();
            setErrors({});
            setCreateOpen(true);
          }}
          style={({ pressed }) => [
            styles.postBtn,
            {
              backgroundColor: colors.brand,
              opacity: pressed ? 0.9 : 1,
            },
          ]}
          accessibilityLabel="Post new opening"
        >
          <Plus size={16} color="#FFFFFF" strokeWidth={2.6} />
          <Text style={styles.postBtnText}>{tr('Post', 'पोस्ट')}</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadList(true);
            }}
            tintColor={colors.brand}
          />
        }
      >
        {/* Type filter */}
        <View
          style={[styles.segWrap, { backgroundColor: colors.surfaceMuted }]}
        >
          {(
            [
              { id: 'ALL' as const, label: tr('All', 'सभी') },
              {
                id: 'OPPONENT_WANTED' as const,
                label: tr('Opponents', 'टीम चाहिए'),
              },
              { id: 'NEED_PLAYERS' as const, label: tr('Fill-Ins', 'खिलाड़ी') },
            ]
          ).map((t) => {
            const active = typeFilter === t.id;
            return (
              <Pressable
                key={t.id}
                onPress={() => {
                  triggerLightHaptic();
                  setTypeFilter(t.id);
                }}
                style={[
                  styles.segBtn,
                  active && { backgroundColor: colors.surface },
                ]}
              >
                <Text
                  style={[
                    styles.segText,
                    { color: active ? colors.text : colors.muted },
                  ]}
                  numberOfLines={1}
                >
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* City filter */}
        <View
          style={[
            styles.searchWrap,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <MapPin size={15} color={colors.muted} />
          <TextInput
            value={cityFilter}
            onChangeText={setCityFilter}
            placeholder={tr('Filter by city…', 'शहर से फ़िल्टर करें…')}
            placeholderTextColor={colors.muted}
            style={[styles.searchInput, { color: colors.text }]}
            returnKeyType="search"
            accessibilityLabel="Filter by city"
          />
        </View>

        {/* ═══════════ SPORT CHIPS (auto-scroll to selected + neighbors) ═══════════ */}
        <ScrollView
          ref={filterScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sportChipsRow}
          onLayout={(e) => {
            filterViewportW.current = e.nativeEvent.layout.width;
          }}
          onContentSizeChange={(w) => {
            filterContentW.current = w;
          }}
        >
          {SPORTS.map((s) => {
            const active = sportFilter === s;
            return (
              <Pressable
                key={s}
                onLayout={(e) => {
                  const { x, width } = e.nativeEvent.layout;
                  filterChipLayouts.current[s] = { x, width };
                }}
                onPress={() => handleFilterSportChange(s)}
                style={[
                  styles.sportChip,
                  {
                    borderColor: active ? colors.brand : colors.border,
                    backgroundColor: active ? colors.brand : colors.surface,
                  },
                ]}
                accessibilityLabel={s}
              >
                <Text
                  style={[
                    styles.sportChipText,
                    { color: active ? '#FFFFFF' : colors.text },
                  ]}
                  numberOfLines={1}
                >
                  {s}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* List */}
        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="small" color={colors.brand} />
            <Text style={[styles.centerText, { color: colors.muted }]}>
              {tr('Loading open grounds…', 'ओपन ग्राउंड्स लोड हो रहे हैं…')}
            </Text>
          </View>
        ) : items.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View
              style={[styles.emptyIcon, { backgroundColor: colors.brandSoft }]}
            >
              <Shield size={26} color={colors.brand} strokeWidth={2.2} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {tr('No open postings yet', 'अभी कोई ओपन पोस्ट नहीं है')}
            </Text>
            <Text style={[styles.emptySub, { color: colors.muted }]}>
              {tr(
                'Tap Post to find an opponent or fill-in players near you.',
                'अपने पास टीम या खिलाड़ी खोजने के लिए पोस्ट करें।'
              )}
            </Text>
            <Pressable
              onPress={() => {
                triggerLightHaptic();
                setErrors({});
                setCreateOpen(true);
              }}
              style={({ pressed }) => [
                styles.emptyCta,
                {
                  backgroundColor: colors.brand,
                  opacity: pressed ? 0.9 : 1,
                },
              ]}
            >
              <Plus size={15} color="#FFFFFF" strokeWidth={2.6} />
              <Text style={styles.emptyCtaText}>
                {tr('Post an Opening', 'पोस्ट बनाएं')}
              </Text>
            </Pressable>
          </View>
        ) : (
          items.map((item) => {
            const dateStr = formatDate(item.matchDate);
            const isFull = item.status === 'FULL' || item.spotsLeft === 0;
            const isClosed = item.status === 'CLOSED';
            const isOwner = item.isOwner;
            const hasCoords =
              typeof item.latitude === 'number' &&
              Number.isFinite(item.latitude) &&
              typeof item.longitude === 'number' &&
              Number.isFinite(item.longitude);
            const displayTitle =
              item.groundName ||
              item.locationLabel ||
              item.city ||
              tr('Pinned Location', 'पिन की गई लोकेशन');
            const displayLoc =
              item.city ||
              (item.groundName && item.locationLabel ? item.locationLabel : '') ||
              (hasCoords
                ? `${item.latitude!.toFixed(4)}, ${item.longitude!.toFixed(4)}`
                : tr('Location pinned', 'लोकेशन पिन की गई'));

            return (
              <View
                key={item.id}
                style={[
                  styles.card,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.rowBetween}>
                  <View style={styles.kickerRow}>
                    {item.postType === 'OPPONENT_WANTED' ? (
                      <Shield size={13} color={colors.brand} strokeWidth={2.2} />
                    ) : (
                      <Users size={13} color={colors.brand} strokeWidth={2.2} />
                    )}
                    <Text
                      style={[styles.kicker, { color: colors.muted }]}
                      numberOfLines={1}
                    >
                      {item.postType === 'OPPONENT_WANTED'
                        ? tr('Opponent Wanted', 'टीम चाहिए')
                        : tr('Need Players', 'खिलाड़ी चाहिए')}{' '}
                      · {item.sport}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.spotBadge,
                      {
                        backgroundColor: isClosed
                          ? colors.surfaceMuted
                          : isFull
                            ? colors.surfaceMuted
                            : emeraldSoft,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.spotText,
                        {
                          color: isClosed
                            ? colors.muted
                            : isFull
                              ? colors.muted
                              : emerald,
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {isClosed
                        ? tr('Closed', 'बंद')
                        : isFull
                          ? tr('Full', 'फुल')
                          : `${item.spotsLeft} ${tr('open', 'खुली')}`}
                    </Text>
                  </View>
                </View>

                <Text
                  style={[styles.cardTitle, { color: colors.text }]}
                  numberOfLines={2}
                >
                  {displayTitle}
                </Text>

                <View style={{ gap: 5 }}>
                  <Pressable
                    disabled={!hasCoords}
                    onPress={() => {
                      if (!hasCoords) return;
                      const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        `${item.latitude},${item.longitude}`
                      )}`;
                      void Linking.openURL(url).catch(() => {
                        showToast(
                          tr('Could not open map.', 'मैप नहीं खुल सका।'),
                          'err'
                        );
                      });
                    }}
                    style={styles.metaLine}
                    accessibilityLabel={
                      hasCoords ? 'Open pinned location in maps' : undefined
                    }
                  >
                    <MapPin size={13} color={colors.brand} />
                    <Text
                      style={[
                        styles.metaText,
                        { color: hasCoords ? colors.brand : colors.muted },
                      ]}
                      numberOfLines={1}
                    >
                      {displayLoc}
                    </Text>
                    {hasCoords ? (
                      <ExternalLink size={11} color={colors.brand} />
                    ) : null}
                  </Pressable>
                  <View style={styles.metaLine}>
                    <Calendar size={13} color={colors.muted} />
                    <Text
                      style={[styles.metaText, { color: colors.muted }]}
                      numberOfLines={1}
                    >
                      {dateStr}
                    </Text>
                  </View>
                  <View style={styles.metaLine}>
                    <Clock size={13} color={colors.muted} />
                    <Text
                      style={[styles.metaText, { color: colors.muted }]}
                      numberOfLines={1}
                    >
                      {item.timeWindow}
                    </Text>
                  </View>
                  <View style={styles.metaLine}>
                    <Users size={13} color={colors.muted} />
                    <Text
                      style={[styles.metaText, { color: colors.muted }]}
                      numberOfLines={1}
                    >
                      {item.teamName || item.creatorName}
                    </Text>
                  </View>
                </View>

                {item.notes ? (
                  <Text
                    style={[styles.noteText, { color: colors.text }]}
                    numberOfLines={3}
                  >
                    {item.notes}
                  </Text>
                ) : null}

                {isOwner ? (
                  <View
                    style={[styles.ownerWrap, { borderTopColor: colors.border }]}
                  >
                    {item.requests && item.requests.length > 0 ? (
                      item.requests.map((req) => (
                        <View key={req.userId} style={styles.reqRow}>
                          <View style={{ flex: 1, minWidth: 0 }}>
                            <Text
                              style={[styles.reqName, { color: colors.text }]}
                              numberOfLines={1}
                            >
                              {req.userName}
                            </Text>
                            <Text
                              style={[styles.reqSub, { color: colors.muted }]}
                              numberOfLines={1}
                            >
                              {req.status === 'PENDING'
                                ? tr('Pending response', 'जवाब बाकी')
                                : req.status === 'ACCEPTED'
                                  ? tr('Accepted', 'स्वीकार किया')
                                  : tr('Declined', 'अस्वीकार किया')}
                            </Text>
                          </View>

                          {req.status === 'PENDING' ? (
                            <View style={styles.reqActions}>
                              <Pressable
                                onPress={() => handleMessageUser(req.userId)}
                                style={[
                                  styles.miniBtn,
                                  { backgroundColor: colors.surfaceMuted },
                                ]}
                                accessibilityLabel="Message requester"
                              >
                                <MessageCircle size={14} color={colors.text} />
                              </Pressable>
                              <Pressable
                                disabled={busyId === `${item.id}:${req.userId}`}
                                onPress={() =>
                                  void handleRespond(item.id, req.userId, 'ACCEPT')
                                }
                                style={[
                                  styles.miniBtn,
                                  { backgroundColor: emerald },
                                ]}
                                accessibilityLabel="Accept request"
                              >
                                {busyId === `${item.id}:${req.userId}` ? (
                                  <ActivityIndicator
                                    size="small"
                                    color="#FFFFFF"
                                  />
                                ) : (
                                  <Check
                                    size={14}
                                    color="#FFFFFF"
                                    strokeWidth={2.8}
                                  />
                                )}
                              </Pressable>
                              <Pressable
                                disabled={busyId === `${item.id}:${req.userId}`}
                                onPress={() =>
                                  void handleRespond(
                                    item.id,
                                    req.userId,
                                    'DECLINE'
                                  )
                                }
                                style={[
                                  styles.miniBtn,
                                  { backgroundColor: dangerSoft },
                                ]}
                                accessibilityLabel="Decline request"
                              >
                                <X size={14} color={danger} strokeWidth={2.4} />
                              </Pressable>
                            </View>
                          ) : req.status === 'ACCEPTED' ? (
                            <Pressable
                              onPress={() => handleMessageUser(req.userId)}
                              style={[
                                styles.miniBtn,
                                { backgroundColor: colors.surfaceMuted },
                              ]}
                              accessibilityLabel="Message accepted player"
                            >
                              <MessageCircle size={14} color={colors.text} />
                            </Pressable>
                          ) : null}
                        </View>
                      ))
                    ) : (
                      <Text style={[styles.metaText, { color: colors.muted }]}>
                        {tr('No responses yet.', 'अभी कोई जवाब नहीं आया।')}
                      </Text>
                    )}

                    <Pressable
                      onPress={() => void handleRemind(item)}
                      style={({ pressed }) => [
                        styles.secondaryBtn,
                        {
                          borderColor: remindedIds[item.id]
                            ? emerald
                            : colors.border,
                          backgroundColor: remindedIds[item.id]
                            ? emeraldSoft
                            : colors.surfaceMuted,
                          opacity: pressed ? 0.85 : 1,
                        },
                      ]}
                    >
                      <Bell
                        size={14}
                        color={remindedIds[item.id] ? emerald : colors.text}
                        strokeWidth={2.2}
                      />
                      <Text
                        style={[
                          styles.secondaryBtnText,
                          {
                            color: remindedIds[item.id]
                              ? emerald
                              : colors.text,
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {remindedIds[item.id]
                          ? tr('Reminder Set', 'रिमाइंडर सेट')
                          : tr('Add Reminder', 'रिमाइंडर जोड़ें')}
                      </Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={{ gap: 8 }}>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <Pressable
                        onPress={() => handleMessageUser(item.createdBy)}
                        style={({ pressed }) => [
                          styles.secondaryBtn,
                          {
                            flex: 1,
                            borderColor: colors.border,
                            backgroundColor: colors.surfaceMuted,
                            opacity: pressed ? 0.85 : 1,
                          },
                        ]}
                      >
                        <MessageCircle
                          size={14}
                          color={colors.text}
                          strokeWidth={2.2}
                        />
                        <Text
                          style={[
                            styles.secondaryBtnText,
                            { color: colors.text },
                          ]}
                          numberOfLines={1}
                        >
                          {tr('Message Host', 'मेज़बान से चैट')}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => void handleRemind(item)}
                        style={({ pressed }) => [
                          styles.secondaryBtn,
                          {
                            borderColor: remindedIds[item.id]
                              ? emerald
                              : colors.border,
                            backgroundColor: remindedIds[item.id]
                              ? emeraldSoft
                              : colors.surfaceMuted,
                            paddingHorizontal: 14,
                            opacity: pressed ? 0.85 : 1,
                          },
                        ]}
                      >
                        <Bell
                          size={14}
                          color={remindedIds[item.id] ? emerald : colors.text}
                          strokeWidth={2.2}
                        />
                        <Text
                          style={[
                            styles.secondaryBtnText,
                            {
                              color: remindedIds[item.id]
                                ? emerald
                                : colors.text,
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {remindedIds[item.id]
                            ? tr('Set', 'सेट')
                            : tr('Remind', 'अलर्ट')}
                        </Text>
                      </Pressable>
                    </View>
                    <Pressable
                      disabled={
                        busyId === item.id ||
                        Boolean(item.myRequestStatus) ||
                        item.status !== 'OPEN'
                      }
                      onPress={() => void handleRequest(item)}
                      style={({ pressed }) => [
                        styles.actionBtn,
                        {
                          backgroundColor:
                            item.myRequestStatus === 'ACCEPTED'
                              ? emeraldSoft
                              : item.myRequestStatus || item.status !== 'OPEN'
                                ? colors.surfaceMuted
                                : colors.brand,
                          opacity: pressed ? 0.9 : 1,
                        },
                      ]}
                    >
                      {busyId === item.id ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <Text
                          style={[
                            styles.actionBtnText,
                            {
                              color:
                                item.myRequestStatus === 'ACCEPTED'
                                  ? emerald
                                  : item.myRequestStatus ||
                                      item.status !== 'OPEN'
                                    ? colors.muted
                                    : colors.white,
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {item.myRequestStatus === 'ACCEPTED'
                            ? tr('Confirmed', 'कन्फर्म')
                            : item.myRequestStatus === 'PENDING'
                              ? tr('Request Sent', 'रिक्वेस्ट भेजी गई')
                              : item.status !== 'OPEN'
                                ? tr('Closed', 'बंद')
                                : item.postType === 'OPPONENT_WANTED'
                                  ? tr('Send Challenge', 'चैलेंज भेजें')
                                  : tr('Join Spot', 'सीट लें')}
                        </Text>
                      )}
                    </Pressable>
                  </View>
                )}
              </View>
            );
          })
        )}
      </ScrollView>

      {/* ═══════════ CREATE MODAL ═══════════ */}
      <Modal
        visible={createOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCreateOpen(false)}
        statusBarTranslucent
      >
        <Pressable
          style={[
            styles.backdrop,
            { backgroundColor: colors.overlay || 'rgba(2,6,23,0.65)' },
          ]}
          onPress={() => setCreateOpen(false)}
        >
          <Pressable
            style={[
              styles.sheet,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong || colors.border,
              },
            ]}
            onPress={() => {}}
          >
            <View style={styles.handleWrap}>
              <View
                style={[
                  styles.handle,
                  { backgroundColor: colors.borderStrong || colors.border },
                ]}
              />
            </View>

            <View style={[styles.sheetHeader, { borderBottomColor: colors.border }]}>
              <View
                style={[styles.sheetIcon, { backgroundColor: colors.brandSoft }]}
              >
                <Shield size={18} color={colors.brand} strokeWidth={2.2} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text
                  style={[styles.sheetTitle, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {tr('Post Opening', 'नई पोस्ट')}
                </Text>
                <Text
                  style={[styles.sheetSub, { color: colors.muted }]}
                  numberOfLines={1}
                >
                  {tr('Find an opponent or fill-in players', 'टीम या खिलाड़ी खोजें')}
                </Text>
              </View>
              <Pressable
                onPress={() => setCreateOpen(false)}
                style={[styles.closeBtn, { backgroundColor: colors.surfaceMuted }]}
                hitSlop={10}
                accessibilityLabel="Close"
              >
                <X size={18} color={colors.muted} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.sheetBody}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View
                style={[styles.segWrap, { backgroundColor: colors.surfaceMuted }]}
              >
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    setPostType('OPPONENT_WANTED');
                  }}
                  style={[
                    styles.segBtn,
                    postType === 'OPPONENT_WANTED' && {
                      backgroundColor: colors.brand,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.segText,
                      {
                        color:
                          postType === 'OPPONENT_WANTED'
                            ? '#FFFFFF'
                            : colors.text,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {tr('Opponent', 'टीम चाहिए')}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    setPostType('NEED_PLAYERS');
                  }}
                  style={[
                    styles.segBtn,
                    postType === 'NEED_PLAYERS' && {
                      backgroundColor: colors.brand,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.segText,
                      {
                        color:
                          postType === 'NEED_PLAYERS'
                            ? '#FFFFFF'
                            : colors.text,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {tr('Fill-In Players', 'खिलाड़ी चाहिए')}
                  </Text>
                </Pressable>
              </View>

              <Text style={[styles.fieldLabel, { color: colors.textBody }]}>
                {tr('Sport', 'खेल')}
              </Text>

              {/* ═══════════ MODAL SPORT CHIPS (auto-scroll to selected + neighbors) ═══════════ */}
              <ScrollView
                ref={modalSportScrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.sportChipsRow}
                onLayout={(e) => {
                  modalSportViewportW.current = e.nativeEvent.layout.width;
                }}
                onContentSizeChange={(w) => {
                  modalSportContentW.current = w;
                }}
              >
                {SPORTS.filter((s) => s !== 'All').map((s) => {
                  const active = sport === s;
                  return (
                    <Pressable
                      key={s}
                      onLayout={(e) => {
                        const { x, width } = e.nativeEvent.layout;
                        modalSportChipLayouts.current[s] = { x, width };
                      }}
                      onPress={() => handleModalSportChange(s)}
                      style={[
                        styles.sportChip,
                        {
                          borderColor: active ? colors.brand : colors.border,
                          backgroundColor: active ? colors.brand : colors.surface,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.sportChipText,
                          { color: active ? '#FFFFFF' : colors.text },
                        ]}
                        numberOfLines={1}
                      >
                        {s}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <View style={styles.locationHeaderRow}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.fieldLabel, { color: colors.textBody }]}>
                    {tr('Location', 'लोकेशन')}{' '}
                    <Text style={{ color: danger }}>*</Text>
                  </Text>
                  <Text style={[styles.locationHint, { color: colors.muted }]}>
                    {tr(
                      'Add city, ground/turf name, or only current location.',
                      'शहर, मैदान/टर्फ का नाम या सिर्फ़ करंट लोकेशन जोड़ें।'
                    )}
                  </Text>
                </View>
                <Pressable
                  onPress={() => void handleDetectLocation()}
                  disabled={locatingGps}
                  style={({ pressed }) => [
                    styles.gpsActionBtn,
                    {
                      backgroundColor: currentLocation
                        ? emeraldSoft
                        : colors.brandSoft,
                      borderColor: currentLocation ? emerald : colors.brand,
                      opacity: locatingGps ? 0.7 : pressed ? 0.85 : 1,
                    },
                  ]}
                  hitSlop={6}
                  accessibilityLabel="Use current location"
                >
                  {locatingGps ? (
                    <ActivityIndicator
                      size="small"
                      color={currentLocation ? emerald : colors.brand}
                    />
                  ) : (
                    <LocateFixed
                      size={16}
                      color={currentLocation ? emerald : colors.brand}
                      strokeWidth={2.3}
                    />
                  )}
                  <Text
                    style={[
                      styles.gpsActionText,
                      { color: currentLocation ? emerald : colors.brand },
                    ]}
                    numberOfLines={1}
                  >
                    {locatingGps
                      ? tr('Locating…', 'खोज रहा…')
                      : currentLocation
                        ? tr('Updated', 'जुड़ गई')
                        : tr('Use GPS', 'करंट लोकेशन')}
                  </Text>
                </Pressable>
              </View>

              {currentLocation ? (
                <View
                  style={[
                    styles.pinnedLocRow,
                    { backgroundColor: emeraldSoft, borderColor: emerald },
                  ]}
                >
                  <MapPin size={14} color={emerald} />
                  <Text
                    style={[styles.pinnedLocText, { color: emerald }]}
                    numberOfLines={2}
                  >
                    {currentLocation.label}
                  </Text>
                  <Pressable
                    onPress={() => setCurrentLocation(null)}
                    hitSlop={8}
                    style={styles.clearLocBtn}
                    accessibilityLabel="Remove current location"
                  >
                    <X size={14} color={emerald} strokeWidth={2.4} />
                  </Pressable>
                </View>
              ) : null}

              <Text style={[styles.fieldLabel, { color: colors.textBody }]}>
                {tr('City', 'शहर')}{' '}
                <Text style={{ color: colors.muted }}>
                  ({tr('or use GPS', 'या GPS')})
                </Text>
              </Text>
              <TextInput
                value={city}
                onChangeText={(v) => {
                  setCity(v);
                  if (errors.location)
                    setErrors((p) => ({ ...p, location: undefined }));
                }}
                placeholder={tr('e.g. Noida', 'जैसे नोएडा')}
                placeholderTextColor={colors.muted}
                style={[
                  styles.input,
                  {
                    color: colors.text,
                    backgroundColor: colors.inputBg || colors.bg,
                    borderColor: errors.location ? danger : colors.border,
                  },
                ]}
              />

              <Text style={[styles.fieldLabel, { color: colors.textBody }]}>
                {tr('Ground / Turf Name', 'मैदान / टर्फ का नाम')}{' '}
                <Text style={{ color: colors.muted }}>
                  ({tr('optional if city or GPS added', 'वैकल्पिक')})
                </Text>
              </Text>
              <TextInput
                value={groundName}
                onChangeText={(v) => {
                  setGroundName(v);
                  if (errors.location)
                    setErrors((p) => ({ ...p, location: undefined }));
                }}
                placeholder={tr('e.g. Sector 62 Ground', 'जैसे सेक्टर 62 ग्राउंड')}
                placeholderTextColor={colors.muted}
                style={[
                  styles.input,
                  {
                    color: colors.text,
                    backgroundColor: colors.inputBg || colors.bg,
                    borderColor: errors.location ? danger : colors.border,
                  },
                ]}
              />
              {errors.location ? (
                <View style={styles.errorRow}>
                  <AlertCircle size={12} color={danger} />
                  <Text style={[styles.errorText, { color: danger }]}>
                    {errors.location}
                  </Text>
                </View>
              ) : null}

              <Text style={[styles.fieldLabel, { color: colors.textBody }]}>
                {tr('Match Date', 'मैच की तारीख')}
              </Text>
              <Pressable
                onPress={() => {
                  triggerLightHaptic();
                  setShowDatePicker(true);
                }}
                style={({ pressed }) => [
                  styles.pickerBtn,
                  {
                    backgroundColor: colors.inputBg || colors.bg,
                    borderColor: colors.border,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Calendar size={16} color={colors.brand} />
                <Text
                  style={[styles.pickerBtnText, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {formatDateForApi(matchDate)} · {formatDate(formatDateForApi(matchDate))}
                </Text>
                <ChevronRight size={16} color={colors.muted} />
              </Pressable>

              <Text style={[styles.fieldLabel, { color: colors.textBody }]}>
                {tr('Time Window', 'समय')}
              </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    setShowStartTimePicker(true);
                  }}
                  style={({ pressed }) => [
                    styles.pickerBtn,
                    styles.pickerBtnHalf,
                    {
                      backgroundColor: colors.inputBg || colors.bg,
                      borderColor: colors.border,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <Clock size={14} color={colors.brand} />
                  <Text
                    style={[styles.pickerBtnText, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {formatTimeForDisplay(startTime)}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    triggerLightHaptic();
                    setShowEndTimePicker(true);
                  }}
                  style={({ pressed }) => [
                    styles.pickerBtn,
                    styles.pickerBtnHalf,
                    {
                      backgroundColor: colors.inputBg || colors.bg,
                      borderColor: colors.border,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <Clock size={14} color={colors.brand} />
                  <Text
                    style={[styles.pickerBtnText, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {formatTimeForDisplay(endTime)}
                  </Text>
                </Pressable>
              </View>

              <Text style={[styles.fieldLabel, { color: colors.textBody }]}>
                {tr('Team Name', 'टीम का नाम')}{' '}
                <Text style={{ color: colors.muted }}>(optional)</Text>
              </Text>
              <TextInput
                value={teamName}
                onChangeText={setTeamName}
                placeholder={tr('Your team name', 'आपकी टीम का नाम')}
                placeholderTextColor={colors.muted}
                style={[
                  styles.input,
                  {
                    color: colors.text,
                    backgroundColor: colors.inputBg || colors.bg,
                    borderColor: colors.border,
                  },
                ]}
              />

              {postType === 'NEED_PLAYERS' ? (
                <>
                  <Text style={[styles.fieldLabel, { color: colors.textBody }]}>
                    {tr('Players Needed', 'कितने खिलाड़ी')}{' '}
                    <Text style={{ color: danger }}>*</Text>
                  </Text>
                  <TextInput
                    value={spotsNeeded}
                    onChangeText={(v) => {
                      const digits = v.replace(/[^0-9]/g, '');
                      setSpotsNeeded(digits);
                      if (errors.spotsNeeded)
                        setErrors((p) => ({ ...p, spotsNeeded: undefined }));
                    }}
                    keyboardType="number-pad"
                    maxLength={2}
                    placeholder={tr('e.g. 2, 5, 11', 'जैसे 2, 5, 11')}
                    placeholderTextColor={colors.muted}
                    style={[
                      styles.input,
                      {
                        color: colors.text,
                        backgroundColor: colors.inputBg || colors.bg,
                        borderColor: errors.spotsNeeded ? danger : colors.border,
                      },
                    ]}
                  />
                  {errors.spotsNeeded ? (
                    <View style={styles.errorRow}>
                      <AlertCircle size={12} color={danger} />
                      <Text style={[styles.errorText, { color: danger }]}>
                        {errors.spotsNeeded}
                      </Text>
                    </View>
                  ) : (
                    <Text style={[styles.helperText, { color: colors.muted }]}>
                      {tr(
                        'Type any number from 1 to 99.',
                        '1 से 99 तक कोई भी संख्या टाइप करें।'
                      )}
                    </Text>
                  )}
                </>
              ) : null}

              <Text style={[styles.fieldLabel, { color: colors.textBody }]}>
                {tr('Notes', 'नोट्स')}{' '}
                <Text style={{ color: colors.muted }}>(optional)</Text>
              </Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder={tr(
                  'Format / fee split / any message for the organizer…',
                  'फ़ॉर्मेट / शुल्क / संदेश…'
                )}
                placeholderTextColor={colors.muted}
                multiline
                maxLength={300}
                style={[
                  styles.input,
                  styles.textarea,
                  {
                    color: colors.text,
                    backgroundColor: colors.inputBg || colors.bg,
                    borderColor: colors.border,
                  },
                ]}
              />

              <View style={{ height: 8 }} />
            </ScrollView>

            <View
              style={[
                styles.sheetFooter,
                {
                  borderTopColor: colors.border,
                  backgroundColor: colors.surface,
                },
              ]}
            >
              <Pressable
                onPress={() => setCreateOpen(false)}
                disabled={submitting}
                style={({ pressed }) => [
                  styles.cancelBtn,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.border,
                    opacity: submitting ? 0.5 : pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Text style={[styles.cancelBtnText, { color: colors.text }]}>
                  {tr('Cancel', 'रद्द करें')}
                </Text>
              </Pressable>
              <Pressable
                disabled={submitting}
                onPress={() => void handleCreate()}
                style={({ pressed }) => [
                  styles.submitBtn,
                  {
                    backgroundColor: colors.brand,
                    opacity: submitting ? 0.7 : pressed ? 0.9 : 1,
                  },
                ]}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Check size={16} color="#FFFFFF" strokeWidth={2.6} />
                )}
                <Text style={styles.submitBtnText}>
                  {submitting
                    ? tr('Publishing…', 'पोस्ट हो रहा है…')
                    : tr('Publish Opening', 'प्रकाशित करें')}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>

        {showDatePicker ? (
          <DateTimePicker
            value={matchDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            minimumDate={new Date()}
            onChange={onDateChange}
          />
        ) : null}

        {showStartTimePicker ? (
          <DateTimePicker
            value={startTime}
            mode="time"
            is24Hour={false}
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={onStartTimeChange}
          />
        ) : null}

        {showEndTimePicker ? (
          <DateTimePicker
            value={endTime}
            mode="time"
            is24Hour={false}
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={onEndTimeChange}
          />
        ) : null}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '800', letterSpacing: 0.1 },
  headerSub: { fontSize: 11.5, marginTop: 1 },
  postBtn: {
    minHeight: 38,
    paddingHorizontal: 13,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  postBtnText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' },

  scrollContent: { padding: 14, gap: 12, paddingBottom: 40 },

  segWrap: { flexDirection: 'row', padding: 3, borderRadius: 12, gap: 4 },
  segBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  segText: { fontSize: 12.5, fontWeight: '700' },

  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 0 },

  sportChipsRow: { gap: 8, paddingVertical: 2 },
  sportChip: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sportChipText: { fontSize: 12.5, fontWeight: '700' },

  centerBox: { paddingVertical: 40, alignItems: 'center', gap: 10 },
  centerText: { fontSize: 12.5, fontWeight: '600' },

  emptyCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 28,
    gap: 10,
    alignItems: 'center',
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 15.5, fontWeight: '800', textAlign: 'center' },
  emptySub: {
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 8,
  },
  emptyCta: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  emptyCtaText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },

  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  kickerRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 },
  kicker: { fontSize: 11.5, fontWeight: '700', flexShrink: 1 },
  spotBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
  spotText: { fontSize: 11, fontWeight: '800', fontVariant: ['tabular-nums'] },
  cardTitle: { fontSize: 16, fontWeight: '800', letterSpacing: -0.1 },
  metaLine: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  metaText: { fontSize: 12.5, fontVariant: ['tabular-nums'], flexShrink: 1 },
  noteText: { fontSize: 12.5, lineHeight: 18 },

  ownerWrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
    gap: 8,
  },
  reqRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  reqName: { fontSize: 13, fontWeight: '700' },
  reqSub: { fontSize: 11, marginTop: 1 },
  reqActions: { flexDirection: 'row', gap: 6 },
  miniBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  secondaryBtn: {
    minHeight: 40,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  secondaryBtnText: { fontSize: 12.5, fontWeight: '700' },

  actionBtn: {
    minHeight: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 7,
  },
  actionBtnText: { fontSize: 13.5, fontWeight: '800', letterSpacing: 0.1 },

  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  handleWrap: { alignItems: 'center', paddingTop: 10, paddingBottom: 4 },
  handle: { width: 46, height: 5, borderRadius: 3 },

  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  sheetTitle: { fontSize: 16.5, fontWeight: '800', letterSpacing: 0.1 },
  sheetSub: { fontSize: 11.5, marginTop: 2 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },

  sheetBody: { padding: 16, gap: 10 },

  fieldLabel: { fontSize: 12.5, fontWeight: '700', marginTop: 2 },
  locationHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  locationHint: { fontSize: 11.5, marginTop: 2, lineHeight: 16 },
  gpsActionBtn: {
    minHeight: 36,
    paddingHorizontal: 11,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 0,
  },
  gpsActionText: { fontSize: 11.5, fontWeight: '800' },
  pinnedLocRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 11,
    borderWidth: 1,
  },
  pinnedLocText: { flex: 1, fontSize: 12, fontWeight: '700', lineHeight: 16 },
  clearLocBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  helperText: { fontSize: 11.5, marginTop: -2 },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: -2 },
  errorText: { fontSize: 11.5, fontWeight: '600', flex: 1 },

  input: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    fontSize: 14,
  },
  textarea: {
    minHeight: 84,
    textAlignVertical: 'top',
    paddingTop: 11,
    lineHeight: 19,
  },

  pickerBtn: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  pickerBtnHalf: { flex: 1, paddingHorizontal: 10 },
  pickerBtnText: { fontSize: 13.5, fontWeight: '700', flex: 1 },

  sheetFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  cancelBtn: {
    height: 46,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: { fontSize: 13.5, fontWeight: '700' },
  submitBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: 0.1,
  },
});