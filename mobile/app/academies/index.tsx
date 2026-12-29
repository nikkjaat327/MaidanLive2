import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import {
  BadgeCheck,
  BedDouble,
  Bookmark,
  Building2,
  Bus,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  GitCompare,
  HeartPulse,
  Home,
  IndianRupee,
  MapPin,
  Search,
  Share2,
  Shield,
  SlidersHorizontal,
  Trees,
  Utensils,
  Waves,
  X,
} from 'lucide-react-native';
import {
  academiesApi,
  ACADEMY_FACILITY_FILTERS,
  ACADEMY_SPORT_OPTIONS,
  formatAcademyFeeSummary,
  type AcademyData,
  type AcademyFacilityFilterKey,
} from '../../src/services/academiesApi';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { extractApiError, resolveApiMediaUrl } from '../../src/api/client';
import { BookTrialModal } from '../../src/components/academies/BookTrialModal';
import { COLORS } from '../../src/theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../../src/theme/themedPalette';

const ORIGIN_BASE = (process.env.EXPO_PUBLIC_SOCKET_URL || '').trim().replace(/\/+$/, '');
const PAGE_LIMIT = 12;

type SortOption = 'recent' | 'alpha' | 'location';

const SORT_OPTIONS: Array<{ value: SortOption; label: string; hi: string }> = [
  { value: 'recent', label: 'Most Recent', hi: 'नवीनतम' },
  { value: 'alpha', label: 'A → Z', hi: 'A → Z' },
  { value: 'location', label: 'Location', hi: 'स्थान' },
];

const GENDER_OPTIONS = ['', 'Boys', 'Girls'] as const;
const LEVEL_OPTIONS = ['', 'Beginner', 'Intermediate', 'Advanced'] as const;

function getFacilityIcon(key: AcademyFacilityFilterKey, color: string, size = 13) {
  switch (key) {
    case 'gymFitnessArea':
      return <Dumbbell size={size} color={color} />;
    case 'indoorTrainingArea':
      return <Home size={size} color={color} />;
    case 'outdoorGround':
      return <Trees size={size} color={color} />;
    case 'swimmingPool':
      return <Waves size={size} color={color} />;
    case 'medicalFirstAid':
      return <HeartPulse size={size} color={color} />;
    case 'transportAvailable':
      return <Bus size={size} color={color} />;
    case 'foodAvailable':
      return <Utensils size={size} color={color} />;
    case 'equipmentProvided':
      return <Shield size={size} color={color} />;
  }
}

function getAcademyCoverUrl(ac: AcademyData): string {
  const direct = resolveApiMediaUrl(ac.coverImageUrl);
  if (direct) return direct;
  const primary = (ac.images || []).find((img) => img.isPrimary)?.url;
  const first = primary || ac.images?.[0]?.url;
  return resolveApiMediaUrl(first);
}

function buildSafeMapsUrl(ac: AcademyData): string {
  const raw = (ac.googleMapsUrl || '').trim();
  if (/^https?:\/\//i.test(raw)) return raw;
  const q = [ac.name, ac.fullAddress || `${ac.city}, ${ac.state}`]
    .filter(Boolean)
    .join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

function buildAcademyShareUrl(id: string): string {
  if (!ORIGIN_BASE) return '';
  return `${ORIGIN_BASE}/academies/${encodeURIComponent(id)}`;
}

export default function AcademyDirectoryScreen() {
  const { COLORS } = useThemedColors();
  const { tr } = useLanguage();
  const styles = useScreenStyles();
  const { user } = useAuth();
  const qc = useQueryClient();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sport, setSport] = useState('');
  const [city, setCity] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [hostelOnly, setHostelOnly] = useState(false);
  const [admissionOpenOnly, setAdmissionOpenOnly] = useState(false);
  const [genderBatch, setGenderBatch] = useState('');
  const [ageGroup, setAgeGroup] = useState('');
  const [level, setLevel] = useState('');
  const [maxFee, setMaxFee] = useState('');
  const [facilities, setFacilities] = useState<AcademyFacilityFilterKey[]>([]);
  const [sort, setSort] = useState<SortOption>('recent');
  const [savedOnly, setSavedOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [filterOpen, setFilterOpen] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [trialAcademy, setTrialAcademy] = useState<AcademyData | null>(null);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [bookmarkBusyId, setBookmarkBusyId] = useState<string | null>(null);

  // Draft state for filter modal
  const [draftSport, setDraftSport] = useState('');
  const [draftCity, setDraftCity] = useState('');
  const [draftState, setDraftState] = useState('');
  const [draftHostel, setDraftHostel] = useState(false);
  const [draftAdmission, setDraftAdmission] = useState(false);
  const [draftGender, setDraftGender] = useState('');
  const [draftAge, setDraftAge] = useState('');
  const [draftLevel, setDraftLevel] = useState('');
  const [draftMaxFee, setDraftMaxFee] = useState('');
  const [draftFacilities, setDraftFacilities] = useState<AcademyFacilityFilterKey[]>([]);
  const [draftSort, setDraftSort] = useState<SortOption>('recent');
  const [draftSavedOnly, setDraftSavedOnly] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    if (!user && savedOnly) setSavedOnly(false);
  }, [user, savedOnly]);

  const parsedMaxFee = useMemo(() => {
    const n = Number(maxFee.replace(/[^\d]/g, ''));
    return Number.isFinite(n) && n > 0 ? n : undefined;
  }, [maxFee]);

  const listQuery = useQuery({
    queryKey: [
      'academies',
      'directory',
      {
        search: debouncedSearch,
        sport,
        city,
        state: stateFilter,
        hostel: hostelOnly,
        admissionOpen: admissionOpenOnly,
        genderBatch,
        ageGroup,
        level,
        maxFee: parsedMaxFee,
        facilities,
        sort,
        page,
      },
    ],
    queryFn: () =>
      academiesApi.listPublicAcademies({
        search: debouncedSearch || undefined,
        sport: sport || undefined,
        city: city.trim() || undefined,
        state: stateFilter.trim() || undefined,
        hostel: hostelOnly || undefined,
        admissionOpen: admissionOpenOnly || undefined,
        genderBatch: genderBatch || undefined,
        ageGroup: ageGroup.trim() || undefined,
        level: level || undefined,
        maxFee: parsedMaxFee,
        facilities: facilities.length ? facilities : undefined,
        sort,
        page,
        limit: PAGE_LIMIT,
      }),
  });

  const bookmarksQuery = useQuery({
    queryKey: ['academies', 'bookmarks', user?.id || 'guest'],
    queryFn: () => academiesApi.getMyBookmarks(),
    enabled: Boolean(user),
  });

  const mySummaryQuery = useQuery({
    queryKey: ['academies', 'me-summary', user?.id || 'guest'],
    queryFn: () => academiesApi.getMySummary(),
    enabled: Boolean(user),
  });

  const bookmarkedIds = useMemo(
    () => new Set(bookmarksQuery.data || []),
    [bookmarksQuery.data]
  );

  const rawAcademies = listQuery.data?.academies || [];
  const displayedAcademies = useMemo(() => {
    if (!savedOnly) return rawAcademies;
    return rawAcademies.filter((ac) => bookmarkedIds.has(ac.id));
  }, [rawAcademies, savedOnly, bookmarkedIds]);

  const compareAcademies = useMemo(
    () => rawAcademies.filter((ac) => compareIds.includes(ac.id)),
    [rawAcademies, compareIds]
  );

  const total = listQuery.data?.total || 0;
  const totalPages = listQuery.data?.totalPages || 1;

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (sport) count += 1;
    if (city.trim()) count += 1;
    if (stateFilter.trim()) count += 1;
    if (hostelOnly) count += 1;
    if (admissionOpenOnly) count += 1;
    if (genderBatch) count += 1;
    if (ageGroup.trim()) count += 1;
    if (level) count += 1;
    if (parsedMaxFee) count += 1;
    if (savedOnly) count += 1;
    if (sort !== 'recent') count += 1;
    count += facilities.length;
    return count;
  }, [
    sport,
    city,
    stateFilter,
    hostelOnly,
    admissionOpenOnly,
    genderBatch,
    ageGroup,
    level,
    parsedMaxFee,
    savedOnly,
    sort,
    facilities.length,
  ]);

  const openFilterModal = () => {
    setDraftSport(sport);
    setDraftCity(city);
    setDraftState(stateFilter);
    setDraftHostel(hostelOnly);
    setDraftAdmission(admissionOpenOnly);
    setDraftGender(genderBatch);
    setDraftAge(ageGroup);
    setDraftLevel(level);
    setDraftMaxFee(maxFee);
    setDraftFacilities([...facilities]);
    setDraftSort(sort);
    setDraftSavedOnly(savedOnly);
    setFilterOpen(true);
  };

  const applyFilters = () => {
    setSport(draftSport);
    setCity(draftCity);
    setStateFilter(draftState);
    setHostelOnly(draftHostel);
    setAdmissionOpenOnly(draftAdmission);
    setGenderBatch(draftGender);
    setAgeGroup(draftAge);
    setLevel(draftLevel);
    setMaxFee(draftMaxFee);
    setFacilities(draftFacilities);
    setSort(draftSort);
    setSavedOnly(Boolean(user) && draftSavedOnly);
    setPage(1);
    setFilterOpen(false);
  };

  const clearAllFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSport('');
    setCity('');
    setStateFilter('');
    setHostelOnly(false);
    setAdmissionOpenOnly(false);
    setGenderBatch('');
    setAgeGroup('');
    setLevel('');
    setMaxFee('');
    setFacilities([]);
    setSort('recent');
    setSavedOnly(false);
    setPage(1);
  };

  const toggleDraftFacility = (key: AcademyFacilityFilterKey) => {
    setDraftFacilities((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) {
        setBanner({ type: 'err', text: 'You can compare up to 3 academies at once.' });
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleToggleBookmark = async (ac: AcademyData) => {
    if (!user) {
      setBanner({ type: 'err', text: 'Sign in to bookmark and save academies.' });
      return;
    }
    setBookmarkBusyId(ac.id);
    setBanner(null);
    const key = ['academies', 'bookmarks', user.id];
    const prev = qc.getQueryData<string[]>(key) || [];
    const wasBookmarked = prev.includes(ac.id);
    qc.setQueryData<string[]>(
      key,
      wasBookmarked ? prev.filter((id) => id !== ac.id) : [...prev, ac.id]
    );
    try {
      const res = await academiesApi.toggleBookmark(ac.id);
      qc.setQueryData<string[]>(key, (curr: string[] = []) => {
        const has = curr.includes(ac.id);
        if (res.bookmarked && !has) return [...curr, ac.id];
        if (!res.bookmarked && has) return curr.filter((id) => id !== ac.id);
        return curr;
      });
    } catch (err) {
      qc.setQueryData<string[]>(key, prev);
      setBanner({
        type: 'err',
        text: extractApiError(err, 'Could not update bookmark.'),
      });
    } finally {
      setBookmarkBusyId(null);
    }
  };

  const handleShare = async (ac: AcademyData) => {
    const url = buildAcademyShareUrl(ac.id);
    try {
      await Share.share({
        title: ac.name,
        message: url
          ? `Check out ${ac.name} (${ac.city}, ${ac.state}) on MaidanLive\n${url}`
          : `Check out ${ac.name} (${ac.city}, ${ac.state}) on MaidanLive`,
      });
    } catch {
      // Dismissed
    }
  };

  const handleOpenMaps = async (ac: AcademyData) => {
    const url = buildSafeMapsUrl(ac);
    if (!/^https?:\/\//i.test(url)) return;
    try {
      await Linking.openURL(url);
    } catch {
      setBanner({ type: 'err', text: 'Could not open maps on this device.' });
    }
  };

  const onRefresh = useCallback(async () => {
    await Promise.all([
      listQuery.refetch(),
      user ? bookmarksQuery.refetch() : Promise.resolve(),
      user ? mySummaryQuery.refetch() : Promise.resolve(),
    ]);
  }, [listQuery, bookmarksQuery, mySummaryQuery, user]);

  const ownedCount = mySummaryQuery.data?.ownedCount || 0;
  const unreadEnquiries = mySummaryQuery.data?.unreadEnquiries || 0;

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={listQuery.isRefetching && !listQuery.isLoading}
            onRefresh={() => void onRefresh()}
            tintColor={COLORS.brand}
            colors={[COLORS.brand]}
            progressBackgroundColor={COLORS.surface}
          />
        }
      >
        {/* Hero Banner */}
        <View style={styles.hero}>
          <View style={styles.heroTopRow}>
            <View style={styles.eyebrowRow}>
              <Building2 size={13} color={COLORS.brand} />
              <Text style={styles.eyebrow}>{tr('TRAINING CENTERS', 'प्रशिक्षण केंद्र')}</Text>
            </View>
            {user && ownedCount > 0 ? (
              <Pressable
                onPress={() => router.push('/my-academy')}
                style={styles.ownerBadge}
                hitSlop={6}
              >
                <Text style={styles.ownerBadgeText}>
                  {ownedCount} {tr('Managed', 'प्रबंधित')}
                  {unreadEnquiries > 0 ? ` · ${unreadEnquiries} ${tr('unread', 'अपठित')}` : ''}
                </Text>
              </Pressable>
            ) : null}
          </View>
          <Text style={styles.heroTitle}>{tr('Sports Academy Directory', 'स्पोर्ट्स एकेडमी डायरेक्टरी')}</Text>
          <Text style={styles.heroSubtitle}>
            {tr(
              'Discover verified coaching centers, compare fees and facilities, and book trial sessions directly.',
              'सत्यापित कोचिंग सेंटर खोजें, फ़ीस और सुविधाओं की तुलना करें और सीधे ट्रायल बुक करें।'
            )}
          </Text>
          <View style={styles.heroStatsRow}>
            <View style={styles.heroStatItem}>
              <Text style={styles.heroStatValue}>{total}</Text>
              <Text style={styles.heroStatLabel}>{tr('Verified', 'सत्यापित')}</Text>
            </View>
            <View style={styles.heroStatDivider} />
            <View style={styles.heroStatItem}>
              <Text style={styles.heroStatValue}>{tr('Direct', 'सीधा')}</Text>
              <Text style={styles.heroStatLabel}>{tr('Trial Booking', 'ट्रायल बुकिंग')}</Text>
            </View>
            <View style={styles.heroStatDivider} />
            <View style={styles.heroStatItem}>
              <Text style={styles.heroStatValue}>{tr('Compare', 'तुलना')}</Text>
              <Text style={styles.heroStatLabel}>{tr('Up to 3', '3 तक')}</Text>
            </View>
          </View>
          <Pressable
            onPress={() => router.push('/academies/register')}
            style={[styles.secondaryBtn, { height: 38, marginTop: 4 }]}
          >
            <Text style={[styles.secondaryBtnText, { fontSize: 12.5 }]}>
              {tr('Register Your Academy', 'अपनी एकेडमी रजिस्टर करें')}
            </Text>
          </Pressable>
        </View>

        {/* Feedback Banner */}
        {banner ? (
          <Pressable
            onPress={() => setBanner(null)}
            style={[
              styles.banner,
              banner.type === 'ok' ? styles.bannerOk : styles.bannerErr,
            ]}
          >
            <Text style={styles.bannerText}>{banner.text}</Text>
            <X size={15} color={COLORS.textSecondary} />
          </Pressable>
        ) : null}

        {/* Search + Filter Row */}
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Search size={16} color={COLORS.textMuted} />
            <TextInput
              value={searchInput}
              onChangeText={setSearchInput}
              placeholder={tr('Search academy, city, sport...', 'एकेडमी, शहर, खेल खोजें...')}
              placeholderTextColor={COLORS.textMuted}
              returnKeyType="search"
              style={styles.searchInput}
            />
            {searchInput ? (
              <Pressable onPress={() => setSearchInput('')} hitSlop={8}>
                <X size={15} color={COLORS.textMuted} />
              </Pressable>
            ) : null}
          </View>
          <Pressable onPress={openFilterModal} style={styles.filterBtn}>
            <SlidersHorizontal size={16} color={COLORS.textPrimary} />
            {activeFilterCount > 0 ? (
              <View style={styles.filterCountBadge}>
                <Text style={styles.filterCountText}>{activeFilterCount}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>

        {/* Quick Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickChipsRow}
        >
          <Pressable
            onPress={() => {
              setAdmissionOpenOnly((v) => !v);
              setPage(1);
            }}
            style={[styles.qChip, admissionOpenOnly && styles.qChipActive]}
          >
            <Text style={[styles.qChipText, admissionOpenOnly && styles.qChipTextActive]}>
              {tr('Admissions Open', 'प्रवेश खुला')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setHostelOnly((v) => !v);
              setPage(1);
            }}
            style={[styles.qChip, hostelOnly && styles.qChipActive]}
          >
            <BedDouble
              size={13}
              color={hostelOnly ? COLORS.brand : COLORS.textSecondary}
            />
            <Text style={[styles.qChipText, hostelOnly && styles.qChipTextActive]}>
              {tr('Hostel', 'हॉस्टल')}
            </Text>
          </Pressable>
          {user ? (
            <Pressable
              onPress={() => setSavedOnly((v) => !v)}
              style={[styles.qChip, savedOnly && styles.qChipActive]}
            >
              <Bookmark
                size={13}
                color={savedOnly ? COLORS.brand : COLORS.textSecondary}
              />
              <Text style={[styles.qChipText, savedOnly && styles.qChipTextActive]}>
                {tr('Saved', 'सेव्ड')} ({bookmarkedIds.size})
              </Text>
            </Pressable>
          ) : null}
          {ACADEMY_SPORT_OPTIONS.map((sp) => {
            const active = sport === sp;
            return (
              <Pressable
                key={sp}
                onPress={() => {
                  setSport(active ? '' : sp);
                  setPage(1);
                }}
                style={[styles.qChip, active && styles.qChipActive]}
              >
                <Text style={[styles.qChipText, active && styles.qChipTextActive]}>
                  {sp}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Active Compare Strip */}
        {compareIds.length > 0 ? (
          <View style={styles.compareBar}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
              <GitCompare size={16} color={COLORS.brand} />
              <Text style={styles.compareBarText}>
                {compareIds.length} / 3 {tr('selected for comparison', 'तुलना के लिए चयनित')}
              </Text>
            </View>
            <Pressable onPress={() => setCompareIds([])} hitSlop={8}>
              <Text style={styles.clearLink}>{tr('Clear', 'साफ़ करें')}</Text>
            </Pressable>
            <Pressable
              onPress={() => setCompareOpen(true)}
              style={[
                styles.compareOpenBtn,
                compareIds.length < 2 && { opacity: 0.6 },
              ]}
              disabled={compareIds.length < 2}
            >
              <Text style={styles.compareOpenText}>{tr('Compare', 'तुलना करें')}</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Content States */}
        {listQuery.isLoading ? (
          <View style={styles.stateCard}>
            <ActivityIndicator size="small" color={COLORS.brand} />
            <Text style={styles.stateText}>{tr('Loading sports academies...', 'स्पोर्ट्स एकेडमी लोड हो रही हैं...')}</Text>
          </View>
        ) : listQuery.isError ? (
          <View style={styles.stateCard}>
            <Text style={styles.stateTitle}>{tr('Unable to load academies', 'एकेडमी लोड नहीं हो सकीं')}</Text>
            <Text style={styles.stateText}>
              {extractApiError(listQuery.error, tr('Please check your connection and try again.', 'कृपया अपना कनेक्शन जांचें और फिर प्रयास करें।'))}
            </Text>
            <Pressable onPress={() => void listQuery.refetch()} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>{tr('Retry', 'पुनः प्रयास करें')}</Text>
            </Pressable>
          </View>
        ) : displayedAcademies.length === 0 ? (
          <View style={styles.stateCard}>
            <Building2 size={28} color={COLORS.textMuted} />
            <Text style={styles.stateTitle}>{tr('No academies found', 'कोई एकेडमी नहीं मिली')}</Text>
            <Text style={styles.stateText}>
              {savedOnly
                ? tr('No bookmarked academies match the current page and filters.', 'मौजूदा फ़िल्टर में कोई बुकमार्क एकेडमी नहीं मिली।')
                : tr('Try adjusting your search or clearing active filters.', 'अपनी खोज बदलकर या फ़िल्टर साफ़ करके देखें।')}
            </Text>
            {activeFilterCount > 0 || debouncedSearch ? (
              <Pressable onPress={clearAllFilters} style={styles.secondaryBtn}>
                <Text style={styles.secondaryBtnText}>{tr('Clear Filters', 'फ़िल्टर साफ़ करें')}</Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <View style={styles.listWrap}>
            {displayedAcademies.map((ac) => {
              const coverUrl = getAcademyCoverUrl(ac);
              const logoUrl = resolveApiMediaUrl(ac.logoUrl);
              const isBookmarked = bookmarkedIds.has(ac.id);
              const isCompared = compareIds.includes(ac.id);
              const enabledFacilities = ACADEMY_FACILITY_FILTERS.filter((f) =>
                Boolean(ac.facilities?.[f.key])
              );
              const visibleFacilities = enabledFacilities.slice(0, 3);
              const extraFacilities = enabledFacilities.length - visibleFacilities.length;
              const sportsList = ac.sports || [];

              return (
                <View key={ac.id} style={styles.card}>
                  {/* Cover Strip */}
                  <Pressable
                    onPress={() =>
                      router.push(`/academies/${encodeURIComponent(ac.id)}`)
                    }
                    style={styles.coverWrap}
                  >
                    {coverUrl ? (
                      <Image
                        source={{ uri: coverUrl }}
                        style={styles.coverImg}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.coverFallback}>
                        <Building2 size={30} color={COLORS.textMuted} />
                      </View>
                    )}

                    {/* Badges Overlay */}
                    <View style={styles.coverBadgeRow}>
                      <View
                        style={[
                          styles.statusTag,
                          ac.admissionOpen ? styles.statusOpen : styles.statusClosed,
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusTagText,
                            ac.admissionOpen
                              ? { color: COLORS.emerald }
                              : { color: COLORS.textSecondary },
                          ]}
                        >
                          {ac.admissionOpen ? 'ADMISSIONS OPEN' : 'CLOSED'}
                        </Text>
                      </View>
                      {ac.facilities?.hostelAvailable ? (
                        <View style={styles.hostelTag}>
                          <BedDouble size={11} color={COLORS.white} />
                          <Text style={styles.hostelTagText}>HOSTEL</Text>
                        </View>
                      ) : null}
                    </View>

                    {/* Logo Overlay */}
                    <View style={styles.logoWrap}>
                      {logoUrl ? (
                        <Image
                          source={{ uri: logoUrl }}
                          style={styles.logoImg}
                          resizeMode="cover"
                        />
                      ) : (
                        <Text style={styles.logoInitial}>
                          {(ac.name || 'A').trim().charAt(0).toUpperCase()}
                        </Text>
                      )}
                    </View>
                  </Pressable>

                  {/* Body */}
                  <View style={styles.cardBody}>
                    <View style={styles.titleRow}>
                      <View style={{ flex: 1, gap: 3 }}>
                        <Pressable
                          onPress={() =>
                            router.push(`/academies/${encodeURIComponent(ac.id)}`)
                          }
                          style={styles.nameLine}
                        >
                          <Text style={styles.academyName} numberOfLines={1}>
                            {ac.name}
                          </Text>
                          {ac.approvalStatus === 'APPROVED' ? (
                            <BadgeCheck size={16} color={COLORS.emerald} />
                          ) : null}
                        </Pressable>
                        <Pressable
                          onPress={() => void handleOpenMaps(ac)}
                          style={styles.locationRow}
                          hitSlop={6}
                        >
                          <MapPin size={12} color={COLORS.textMuted} />
                          <Text style={styles.locationText} numberOfLines={1}>
                            {[ac.city, ac.state].filter(Boolean).join(', ') ||
                              'Location on map'}
                          </Text>
                        </Pressable>
                      </View>

                      <Pressable
                        onPress={() => void handleToggleBookmark(ac)}
                        disabled={bookmarkBusyId === ac.id}
                        style={[
                          styles.bookmarkBtn,
                          isBookmarked && styles.bookmarkBtnActive,
                        ]}
                        hitSlop={8}
                      >
                        <Bookmark
                          size={17}
                          color={isBookmarked ? COLORS.brand : COLORS.textSecondary}
                          fill={isBookmarked ? COLORS.brand : 'transparent'}
                        />
                      </Pressable>
                    </View>

                    {/* Sports Chips */}
                    <View style={styles.chipWrap}>
                      {sportsList.length > 0 ? (
                        <>
                          {sportsList.slice(0, 3).map((sp, idx) => (
                            <View key={`${sp.sportName}-${idx}`} style={styles.sportChip}>
                              <Text style={styles.sportChipText}>{sp.sportName}</Text>
                            </View>
                          ))}
                          {sportsList.length > 3 ? (
                            <Text style={styles.moreText}>+{sportsList.length - 3}</Text>
                          ) : null}
                        </>
                      ) : (
                        <View style={styles.sportChip}>
                          <Text style={styles.sportChipText}>Multi-Sport</Text>
                        </View>
                      )}
                    </View>

                    {/* Facilities Row */}
                    {visibleFacilities.length > 0 ? (
                      <View style={styles.facilitiesRow}>
                        {visibleFacilities.map((fac) => (
                          <View key={fac.key} style={styles.facilityItem}>
                            {getFacilityIcon(fac.key, COLORS.textMuted, 12)}
                            <Text style={styles.facilityLabel}>{fac.shortLabel}</Text>
                          </View>
                        ))}
                        {extraFacilities > 0 ? (
                          <Text style={styles.moreText}>+{extraFacilities} more</Text>
                        ) : null}
                      </View>
                    ) : null}
                  </View>

                  {/* Utility Footer */}
                  <View style={styles.utilityBar}>
                    <View style={styles.feeWrap}>
                      <IndianRupee size={12} color={COLORS.emerald} />
                      <Text style={styles.feeText} numberOfLines={1}>
                        {formatAcademyFeeSummary(ac)}
                      </Text>
                    </View>
                    <View style={styles.utilityActions}>
                      {ac.approvalStatus === 'APPROVED' && ac.admissionOpen ? (
                        <Pressable
                          onPress={() => setTrialAcademy(ac)}
                          style={styles.utilBtn}
                          hitSlop={6}
                        >
                          <Calendar size={13} color={COLORS.brand} />
                          <Text style={[styles.utilBtnText, { color: COLORS.brand }]}>
                            Trial
                          </Text>
                        </Pressable>
                      ) : null}

                      <Pressable
                        onPress={() => toggleCompare(ac.id)}
                        style={styles.utilBtn}
                        hitSlop={6}
                      >
                        <View
                          style={[
                            styles.checkbox,
                            isCompared && styles.checkboxChecked,
                          ]}
                        >
                          {isCompared ? <Check size={10} color={COLORS.white} /> : null}
                        </View>
                        <Text
                          style={[
                            styles.utilBtnText,
                            isCompared && { color: COLORS.brand },
                          ]}
                        >
                          Compare
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => void handleShare(ac)}
                        style={styles.utilBtn}
                        hitSlop={6}
                      >
                        <Share2 size={13} color={COLORS.textSecondary} />
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            })}

            {/* Pagination */}
            {totalPages > 1 ? (
              <View style={styles.paginationRow}>
                <Pressable
                  disabled={page <= 1}
                  onPress={() => setPage((p) => Math.max(1, p - 1))}
                  style={[styles.pageBtn, page <= 1 && { opacity: 0.4 }]}
                >
                  <ChevronLeft size={16} color={COLORS.textPrimary} />
                  <Text style={styles.pageBtnText}>Prev</Text>
                </Pressable>
                <Text style={styles.pageMeta}>
                  Page {page} of {totalPages}
                </Text>
                <Pressable
                  disabled={page >= totalPages}
                  onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
                  style={[styles.pageBtn, page >= totalPages && { opacity: 0.4 }]}
                >
                  <Text style={styles.pageBtnText}>Next</Text>
                  <ChevronRight size={16} color={COLORS.textPrimary} />
                </Pressable>
              </View>
            ) : null}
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
              <Text style={styles.modalTitle}>{tr('Filter Academies', 'एकेडमी फ़िल्टर करें')}</Text>
              <Pressable
                onPress={() => setFilterOpen(false)}
                style={styles.closeBtn}
                hitSlop={8}
              >
                <X size={18} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.modalBody}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.fieldLabel}>{tr('Sort By', 'क्रमबद्ध करें')}</Text>
              <View style={styles.chipWrap}>
                {SORT_OPTIONS.map((opt) => {
                  const active = draftSort === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => setDraftSort(opt.value)}
                      style={[styles.mChip, active && styles.mChipActive]}
                    >
                      <Text
                        style={[styles.mChipText, active && styles.mChipTextActive]}
                      >
                        {tr(opt.label, opt.hi)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Sport</Text>
              <View style={styles.chipWrap}>
                <Pressable
                  onPress={() => setDraftSport('')}
                  style={[styles.mChip, !draftSport && styles.mChipActive]}
                >
                  <Text
                    style={[styles.mChipText, !draftSport && styles.mChipTextActive]}
                  >
                    All
                  </Text>
                </Pressable>
                {ACADEMY_SPORT_OPTIONS.map((sp) => {
                  const active = draftSport === sp;
                  return (
                    <Pressable
                      key={sp}
                      onPress={() => setDraftSport(sp)}
                      style={[styles.mChip, active && styles.mChipActive]}
                    >
                      <Text
                        style={[styles.mChipText, active && styles.mChipTextActive]}
                      >
                        {sp}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.twoCol}>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.fieldLabel}>City</Text>
                  <TextInput
                    value={draftCity}
                    onChangeText={setDraftCity}
                    placeholder="e.g. Jaipur"
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.input}
                  />
                </View>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.fieldLabel}>State</Text>
                  <TextInput
                    value={draftState}
                    onChangeText={setDraftState}
                    placeholder="e.g. Rajasthan"
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.input}
                  />
                </View>
              </View>

              <Text style={styles.fieldLabel}>Gender Batch</Text>
              <View style={styles.chipWrap}>
                {GENDER_OPTIONS.map((g) => {
                  const active = draftGender === g;
                  return (
                    <Pressable
                      key={g || 'any'}
                      onPress={() => setDraftGender(g)}
                      style={[styles.mChip, active && styles.mChipActive]}
                    >
                      <Text
                        style={[styles.mChipText, active && styles.mChipTextActive]}
                      >
                        {g || 'Any'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Skill Level</Text>
              <View style={styles.chipWrap}>
                {LEVEL_OPTIONS.map((lvl) => {
                  const active = draftLevel === lvl;
                  return (
                    <Pressable
                      key={lvl || 'any'}
                      onPress={() => setDraftLevel(lvl)}
                      style={[styles.mChip, active && styles.mChipActive]}
                    >
                      <Text
                        style={[styles.mChipText, active && styles.mChipTextActive]}
                      >
                        {lvl || 'Any'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.twoCol}>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.fieldLabel}>Age Group</Text>
                  <TextInput
                    value={draftAge}
                    onChangeText={setDraftAge}
                    placeholder="e.g. U-14, Senior"
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.input}
                  />
                </View>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.fieldLabel}>Max Fee (₹/mo)</Text>
                  <TextInput
                    value={draftMaxFee}
                    onChangeText={setDraftMaxFee}
                    placeholder="e.g. 3000"
                    placeholderTextColor={COLORS.textMuted}
                    keyboardType="numeric"
                    style={styles.input}
                  />
                </View>
              </View>

              <View style={styles.switchCard}>
                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>Admissions Open Only</Text>
                  <Switch
                    value={draftAdmission}
                    onValueChange={setDraftAdmission}
                    trackColor={{ false: COLORS.surfaceMuted, true: COLORS.brand }}
                    thumbColor={COLORS.white}
                  />
                </View>
                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>Hostel Available</Text>
                  <Switch
                    value={draftHostel}
                    onValueChange={setDraftHostel}
                    trackColor={{ false: COLORS.surfaceMuted, true: COLORS.brand }}
                    thumbColor={COLORS.white}
                  />
                </View>
                {user ? (
                  <View style={styles.switchRow}>
                    <Text style={styles.switchLabel}>Saved / Bookmarked Only</Text>
                    <Switch
                      value={draftSavedOnly}
                      onValueChange={setDraftSavedOnly}
                      trackColor={{ false: COLORS.surfaceMuted, true: COLORS.brand }}
                      thumbColor={COLORS.white}
                    />
                  </View>
                ) : null}
              </View>

              <Text style={styles.fieldLabel}>Facilities</Text>
              <View style={styles.chipWrap}>
                {ACADEMY_FACILITY_FILTERS.map((fac) => {
                  const active = draftFacilities.includes(fac.key);
                  return (
                    <Pressable
                      key={fac.key}
                      onPress={() => toggleDraftFacility(fac.key)}
                      style={[styles.mChip, active && styles.mChipActive]}
                    >
                      {getFacilityIcon(
                        fac.key,
                        active ? COLORS.brand : COLORS.textSecondary,
                        13
                      )}
                      <Text
                        style={[styles.mChipText, active && styles.mChipTextActive]}
                      >
                        {fac.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <Pressable
                onPress={() => {
                  clearAllFilters();
                  setFilterOpen(false);
                }}
                style={[styles.secondaryBtn, { flex: 1 }]}
              >
                <Text style={styles.secondaryBtnText}>{tr('Reset All', 'सभी रीसेट करें')}</Text>
              </Pressable>
              <Pressable onPress={applyFilters} style={[styles.primaryBtn, { flex: 1.5 }]}>
                <Text style={styles.primaryBtnText}>{tr('Apply Filters', 'फ़िल्टर लागू करें')}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Compare Modal */}
      <Modal
        visible={compareOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCompareOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setCompareOpen(false)} />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Compare Academies</Text>
                <Text style={styles.modalSubtitle}>
                  Side-by-side overview of fees, hostel & facilities
                </Text>
              </View>
              <Pressable
                onPress={() => setCompareOpen(false)}
                style={styles.closeBtn}
                hitSlop={8}
              >
                <X size={18} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            <ScrollView horizontal contentContainerStyle={styles.compareScroll}>
              <View>
                {/* Header Row */}
                <View style={[styles.cmpRow, styles.cmpHeader]}>
                  <Text style={[styles.cmpAttr, styles.cmpHeaderText]}>Attribute</Text>
                  {compareAcademies.map((ac) => (
                    <Text
                      key={ac.id}
                      style={[styles.cmpCell, styles.cmpHeaderName]}
                      numberOfLines={2}
                    >
                      {ac.name}
                    </Text>
                  ))}
                </View>

                <CompareRow
                  label="Location"
                  values={compareAcademies.map((ac) =>
                    [ac.city, ac.state].filter(Boolean).join(', ')
                  )}
                />
                <CompareRow
                  label="Admissions"
                  values={compareAcademies.map((ac) =>
                    ac.admissionOpen ? 'Open' : 'Closed'
                  )}
                />
                <CompareRow
                  label="Sports"
                  values={compareAcademies.map(
                    (ac) => ac.sports?.map((s) => s.sportName).join(', ') || 'General'
                  )}
                />
                <CompareRow
                  label="Fee Summary"
                  bold
                  values={compareAcademies.map((ac) => formatAcademyFeeSummary(ac))}
                />
                <CompareRow
                  label="Hostel"
                  values={compareAcademies.map((ac) =>
                    ac.facilities?.hostelAvailable
                      ? `Yes${
                          ac.hostelDetails?.hostelFee
                            ? ` (₹${ac.hostelDetails.hostelFee.toLocaleString('en-IN')})`
                            : ''
                        }`
                      : 'No'
                  )}
                />
                <CompareRow
                  label="Coaches"
                  values={compareAcademies.map((ac) =>
                    String(ac.coaches?.length || 0)
                  )}
                />
                <CompareRow
                  label="Facilities"
                  values={compareAcademies.map((ac) => {
                    const labels = ACADEMY_FACILITY_FILTERS.filter((f) =>
                      Boolean(ac.facilities?.[f.key])
                    ).map((f) => f.shortLabel);
                    return labels.join(', ') || 'Standard Ground';
                  })}
                />

                {/* Action Row */}
                <View style={styles.cmpRow}>
                  <Text style={styles.cmpAttr}>Trial</Text>
                  {compareAcademies.map((ac) => (
                    <View key={ac.id} style={styles.cmpCell}>
                      {ac.approvalStatus === 'APPROVED' && ac.admissionOpen ? (
                        <Pressable
                          onPress={() => {
                            setCompareOpen(false);
                            setTrialAcademy(ac);
                          }}
                          style={styles.cmpTrialBtn}
                        >
                          <Calendar size={12} color={COLORS.white} />
                          <Text style={styles.cmpTrialBtnText}>Book Trial</Text>
                        </Pressable>
                      ) : (
                        <Text style={styles.cmpMuted}>—</Text>
                      )}
                    </View>
                  ))}
                </View>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Book Trial Modal */}
      <BookTrialModal
        visible={Boolean(trialAcademy)}
        academy={trialAcademy}
        onClose={() => setTrialAcademy(null)}
        onBooked={(thread) => {
          setBanner({
            type: 'ok',
            text: `Trial request sent to ${thread.academyName}. Track confirmation under Enquiries.`,
          });
        }}
      />
    </View>
  );
}

function CompareRow({
  label,
  values,
  bold = false,
}: {
  label: string;
  values: string[];
  bold?: boolean;
}) {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  return (
    <View style={styles.cmpRow}>
      <Text style={styles.cmpAttr}>{label}</Text>
      {values.map((val, i) => (
        <Text
          key={i}
          style={[
            styles.cmpCell,
            bold && { fontWeight: '800', color: COLORS.emerald },
          ]}
        >
          {val}
        </Text>
      ))}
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
  hero: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: 18,
    padding: 16,
    gap: 8,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  eyebrow: {
    color: COLORS.brand,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  ownerBadge: {
    backgroundColor: COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.35)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  ownerBadgeText: {
    color: COLORS.emerald,
    fontSize: 10.5,
    fontWeight: '800',
  },
  heroTitle: {
    color: COLORS.textPrimary,
    fontSize: 21,
    fontWeight: '800',
  },
  heroSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    lineHeight: 18,
  },
  heroStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
  },
  heroStatItem: {
    flex: 1,
    alignItems: 'center',
    gap: 1,
  },
  heroStatValue: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  heroStatLabel: {
    color: COLORS.textMuted,
    fontSize: 10.5,
    fontWeight: '600',
  },
  heroStatDivider: {
    width: StyleSheet.hairlineWidth,
    height: 24,
    backgroundColor: COLORS.border,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
  },
  bannerOk: {
    backgroundColor: COLORS.emeraldSoft,
    borderColor: 'rgba(16,185,129,0.4)',
  },
  bannerErr: {
    backgroundColor: COLORS.liveSoft,
    borderColor: 'rgba(239,68,68,0.4)',
  },
  bannerText: {
    color: COLORS.textPrimary,
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 10,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 13.5,
    paddingVertical: 0,
  },
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterCountBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  filterCountText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '800',
  },
  quickChipsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  qChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  qChipActive: {
    backgroundColor: COLORS.brandSoft,
    borderColor: COLORS.brand,
  },
  qChipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  qChipTextActive: {
    color: COLORS.brand,
  },
  compareBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.brand,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  compareBarText: {
    color: COLORS.textPrimary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  clearLink: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  compareOpenBtn: {
    backgroundColor: COLORS.brand,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  compareOpenText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },
  stateCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    gap: 10,
  },
  stateTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  stateText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  listWrap: {
    gap: 14,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    overflow: 'hidden',
  },
  coverWrap: {
    height: 126,
    backgroundColor: COLORS.surfaceElevated,
    position: 'relative',
  },
  coverImg: {
    width: '100%',
    height: '100%',
  },
  coverFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceMuted,
  },
  coverBadgeRow: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    gap: 6,
  },
  statusTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusOpen: {
    backgroundColor: 'rgba(11,17,32,0.86)',
    borderColor: 'rgba(16,185,129,0.55)',
  },
  statusClosed: {
    backgroundColor: 'rgba(11,17,32,0.86)',
    borderColor: COLORS.borderStrong,
  },
  statusTagText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  hostelTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,107,0,0.9)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  hostelTagText: {
    color: COLORS.white,
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  logoWrap: {
    position: 'absolute',
    bottom: -18,
    left: 14,
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 2,
    borderColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  logoInitial: {
    color: COLORS.brand,
    fontSize: 18,
    fontWeight: '800',
  },
  cardBody: {
    paddingHorizontal: 14,
    paddingTop: 24,
    paddingBottom: 12,
    gap: 9,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  academyName: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
    flexShrink: 1,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    flexShrink: 1,
  },
  bookmarkBtn: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookmarkBtnActive: {
    backgroundColor: COLORS.brandSoft,
    borderColor: 'rgba(255,107,0,0.45)',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  sportChip: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  sportChipText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  moreText: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  facilitiesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
  },
  facilityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  facilityLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  utilityBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: COLORS.surfaceElevated,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
  },
  feeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    flex: 1,
  },
  feeText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },
  utilityActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  utilBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  utilBtnText: {
    color: COLORS.textSecondary,
    fontSize: 11.5,
    fontWeight: '700',
  },
  checkbox: {
    width: 15,
    height: 15,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: COLORS.brand,
    borderColor: COLORS.brand,
  },
  paginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingTop: 4,
  },
  pageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  pageBtnText: {
    color: COLORS.textPrimary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  pageMeta: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2,6,23,0.78)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '88%',
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderColor: COLORS.borderStrong,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  modalSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    padding: 18,
    gap: 10,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
  },
  fieldLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  mChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  mChipActive: {
    backgroundColor: COLORS.brandSoft,
    borderColor: COLORS.brand,
  },
  mChipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  mChipTextActive: {
    color: COLORS.brand,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  input: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: COLORS.textPrimary,
    fontSize: 13,
  },
  switchCard: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginTop: 6,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  switchLabel: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  primaryBtn: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 13.5,
    fontWeight: '800',
  },
  secondaryBtn: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: COLORS.textPrimary,
    fontSize: 13.5,
    fontWeight: '700',
  },
  compareScroll: {
    padding: 16,
    paddingBottom: 28,
  },
  cmpRow: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
    paddingVertical: 11,
    alignItems: 'center',
  },
  cmpHeader: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderStrong,
  },
  cmpAttr: {
    width: 100,
    paddingRight: 10,
    color: COLORS.textMuted,
    fontSize: 11.5,
    fontWeight: '700',
  },
  cmpHeaderText: {
    textTransform: 'uppercase',
    fontSize: 10.5,
  },
  cmpCell: {
    width: 150,
    paddingHorizontal: 8,
    color: COLORS.textPrimary,
    fontSize: 12,
    lineHeight: 16,
  },
  cmpHeaderName: {
    fontWeight: '800',
    fontSize: 13,
  },
  cmpMuted: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  cmpTrialBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.brand,
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 7,
    alignSelf: 'flex-start',
  },
  cmpTrialBtnText: {
    color: COLORS.white,
    fontSize: 11.5,
    fontWeight: '800',
  },
});
