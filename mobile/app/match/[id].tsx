import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  ExternalLink,
  Eye,
  EyeOff,
  MoreVertical,
  PictureInPicture2,
  Play,
  Radio,
  RefreshCw,
  Share2,
  Wifi,
  X,
} from 'lucide-react-native';
import { matchApi } from '../../src/services/matchApi';
import { homeApi } from '../../src/services/homeApi';
import { extractApiError } from '../../src/api/client';
import { getSocketClient, retainMatchRoom } from '../../src/socket/client';
import {
  LiveScoreData,
  LiveStreamData,
  ScoreHistoryItem,
  SponsorData,
} from '../../src/types/models';
import { COLORS } from '../../src/theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../../src/theme/themedPalette';
import { useLanguage } from '../../src/context/LanguageContext';
import {
  formatCompactCount,
  getHeroScoreParts,
  resolveStreamThumbnailUrl,
} from '../../src/utils/formatters';
import { shareMatchStream } from '../../src/components/live/LiveMatchCards';
import {
  HighlightsSection,
  LiveScoreboardCard,
  MatchInfoSection,
  resolveYouTubeWatchUrl,
  SquadsSection,
  StatsSection,
  TimelineSection,
} from '../../src/components/match/MatchDetailSections';
import { MatchSponsorCarousel } from '../../src/components/match/MatchSponsorCarousel';
import {
  InAppVideoPlayer,
  type VideoMomentMarker,
} from '../../src/components/common/InAppVideoPlayer';
import { useMiniPlayer } from '../../src/context/MiniPlayerContext';
import { usePreferences } from '../../src/context/PreferencesContext';
import { triggerLightHaptic } from '../../src/utils/haptics';

type DetailTab = 'timeline' | 'stats' | 'squads' | 'highlights' | 'info';

export default function LiveMatchDetailScreen() {
  const { COLORS } = useThemedColors();
  const { tr } = useLanguage();
  const styles = useScreenStyles();
  const { minimizeStream, closeMiniPlayer } = useMiniPlayer();
  const { spoilerFree, setSpoilerFree, dataSaver, setDataSaver } = usePreferences();
  const { id, autoplay, start } = useLocalSearchParams<{
    id: string;
    autoplay?: string;
    start?: string;
  }>();
  const matchId = typeof id === 'string' ? id : '';

  const [activeTab, setActiveTab] = useState<DetailTab>('timeline');
  const [refreshing, setRefreshing] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [playerActive, setPlayerActive] = useState(autoplay === '1');
  const [menuOpen, setMenuOpen] = useState(false);
  const [revealedScore, setRevealedScore] = useState(false);
  const [seekSeconds, setSeekSeconds] = useState<number | undefined>(() => {
    const parsed = Number(start);
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : undefined;
  });
  const scrollRef = useRef<ScrollView | null>(null);

  useEffect(() => {
    if (matchId) closeMiniPlayer();
  }, [matchId, closeMiniPlayer]);

  const [liveStreamOverride, setLiveStreamOverride] = useState<LiveStreamData | null>(null);
  const [liveScoreOverride, setLiveScoreOverride] = useState<LiveScoreData | null>(null);
  const [liveHistoryOverride, setLiveHistoryOverride] = useState<ScoreHistoryItem[] | null>(null);
  const trackedSponsorsRef = useRef<Set<string>>(new Set());

  const detailQuery = useQuery({
    queryKey: ['match-detail', matchId],
    queryFn: () => matchApi.getMatchDetail(matchId),
    enabled: Boolean(matchId),
    staleTime: 15_000,
  });

  const bundle = detailQuery.data;
  const stream = liveStreamOverride || bundle?.stream || null;
  const score = liveScoreOverride || bundle?.score || stream?.score || null;
  const history = liveHistoryOverride || bundle?.history || [];
  const highlights = bundle?.highlights || [];
  const playerStats = bundle?.playerStats || [];
  const lineupPlayers = bundle?.lineupPlayers || { teamA: [], teamB: [] };

  // Merge real admin sponsors from the match bundle (NEVER mock data)
  const publicSponsors = useMemo<SponsorData[]>(() => {
    const list = Array.isArray(bundle?.publicSponsors) ? bundle!.publicSponsors : [];
    const seen = new Set<string>();
    const deduped: SponsorData[] = [];
    for (const sp of list) {
      const spId = String(sp?.id || sp?._id || '');
      if (!spId || seen.has(spId)) continue;
      if (sp.isActive === false || sp.isPublished === false) continue;
      seen.add(spId);
      deduped.push({ ...sp, id: spId });
    }
    return deduped;
  }, [bundle?.publicSponsors]);

  useEffect(() => {
    if (!bundle?.stream) return;
    setLiveStreamOverride(bundle.stream);
    if (bundle.score) setLiveScoreOverride(bundle.score);
    setLiveHistoryOverride(bundle.history || []);
  }, [bundle]);

  const handleSponsorImpression = useCallback((sponsorId: string) => {
    if (!sponsorId || trackedSponsorsRef.current.has(sponsorId)) return;
    trackedSponsorsRef.current.add(sponsorId);
    void homeApi.trackSponsorImpression(sponsorId);
  }, []);

  const refetchRef = useRef(detailQuery.refetch);
  refetchRef.current = detailQuery.refetch;

  useEffect(() => {
    if (!matchId) return;
    const socket = getSocketClient();
    const releaseRoom = retainMatchRoom(matchId);
    setSocketConnected(socket.connected);

    const isSameMatch = (payload: any) =>
      !payload ||
      (!payload.liveStreamId && !payload.streamId && !payload.id) ||
      String(payload.liveStreamId || payload.streamId || payload.id) === matchId;

    const handleConnect = () => {
      setSocketConnected(true);
      void refetchRef.current();
    };
    const handleDisconnect = () => setSocketConnected(false);

    const handleScoreUpdated = (payload: any) => {
      if (!isSameMatch(payload)) return;
      const incomingScore = payload?.score || (payload?.teamAScore != null ? payload : null);
      if (incomingScore) setLiveScoreOverride(incomingScore);
      if (payload?.historyItem) {
        setLiveHistoryOverride((prev) => [payload.historyItem, ...(prev || [])]);
      } else if (!incomingScore) {
        void refetchRef.current();
      }
    };

    const handleCommentaryAdded = (payload: any) => {
      if (!isSameMatch(payload)) return;
      if (payload?.entry) {
        setLiveHistoryOverride((prev) => [payload.entry, ...(prev || [])]);
      } else {
        void refetchRef.current();
      }
    };

    const handleCommentaryDeleted = (payload: any) => {
      if (!isSameMatch(payload)) return;
      const delId = payload?.commentaryId || payload?.id;
      if (delId) {
        setLiveHistoryOverride((prev) =>
          (prev || []).filter((item) => item._id !== delId)
        );
      } else {
        void refetchRef.current();
      }
    };

    const handleTimelineRefresh = (payload: any) => {
      if (isSameMatch(payload)) void refetchRef.current();
    };

    const handleViewersUpdated = (payload: any) => {
      if (!isSameMatch(payload)) return;
      const viewers =
        typeof payload?.activeViewers === 'number'
          ? payload.activeViewers
          : typeof payload?.count === 'number'
          ? payload.count
          : null;
      if (viewers !== null) {
        setLiveStreamOverride((prev) =>
          prev
            ? {
                ...prev,
                activeViewers: viewers,
                viewerCountVisibility:
                  payload?.viewerCountVisibility || prev.viewerCountVisibility,
              }
            : prev
        );
      }
    };

    const handleStreamUpdated = (payload: any) => {
      if (!isSameMatch(payload)) return;
      if (payload?.stream) {
        setLiveStreamOverride((prev) => ({ ...(prev || {}), ...payload.stream }));
      } else {
        void refetchRef.current();
      }
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('score:updated', handleScoreUpdated);
    socket.on('score:event:created', handleScoreUpdated);
    socket.on('score:event:corrected', handleScoreUpdated);
    socket.on('kabaddi:state', handleScoreUpdated);
    socket.on('commentary:added', handleCommentaryAdded);
    socket.on('commentary:deleted', handleCommentaryDeleted);
    socket.on('match:timeline:updated', handleTimelineRefresh);
    socket.on('match:result:declared', handleTimelineRefresh);
    socket.on('match:result:updated', handleTimelineRefresh);
    socket.on('stream:viewers', handleViewersUpdated);
    socket.on('viewer:count_updated', handleViewersUpdated);
    socket.on('live:updated', handleStreamUpdated);
    socket.on('live:started', handleStreamUpdated);
    socket.on('live:ended', handleStreamUpdated);

    return () => {
      releaseRoom();
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('score:updated', handleScoreUpdated);
      socket.off('score:event:created', handleScoreUpdated);
      socket.off('score:event:corrected', handleScoreUpdated);
      socket.off('kabaddi:state', handleScoreUpdated);
      socket.off('commentary:added', handleCommentaryAdded);
      socket.off('commentary:deleted', handleCommentaryDeleted);
      socket.off('match:timeline:updated', handleTimelineRefresh);
      socket.off('match:result:declared', handleTimelineRefresh);
      socket.off('match:result:updated', handleTimelineRefresh);
      socket.off('stream:viewers', handleViewersUpdated);
      socket.off('viewer:count_updated', handleViewersUpdated);
      socket.off('live:updated', handleStreamUpdated);
      socket.off('live:started', handleStreamUpdated);
      socket.off('live:ended', handleStreamUpdated);
    };
  }, [matchId]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await detailQuery.refetch();
    } finally {
      setRefreshing(false);
    }
  }, [detailQuery]);

  const headerTitle = stream
    ? `${stream.teamAName} vs ${stream.teamBName}`
    : tr('Match Detail', 'मैच विवरण');

  const headerSubtitle = stream?.tournamentName || stream?.gameName || '';

  if (detailQuery.isPending && !stream) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.centerState}>
          <ActivityIndicator size="small" color={COLORS.brand} />
          <Text style={styles.stateText}>{tr('Loading match room...', 'मैच लोड हो रहा है...')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if ((detailQuery.isError || !stream) && !stream) {
    const errText = extractApiError(
      detailQuery.error,
      tr('Unable to load this match. It may have been removed.', 'यह मैच लोड नहीं हो सका।')
    );
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.headerIconBtn} hitSlop={8}>
            <ArrowLeft size={21} color="#FFFFFF" />
          </Pressable>
          <Text style={styles.headerTitle}>{headerTitle}</Text>
        </View>
        <View style={styles.centerState}>
          <AlertCircle size={24} color={COLORS.live} />
          <Text style={styles.errorTitle}>{tr('Match unavailable', 'मैच उपलब्ध नहीं है')}</Text>
          <Text style={styles.stateText}>{errText}</Text>
          <Pressable
            onPress={() => void detailQuery.refetch()}
            style={styles.retryBtn}
          >
            <RefreshCw size={14} color={COLORS.white} />
            <Text style={styles.retryBtnText}>{tr('Retry', 'पुनः प्रयास')}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const activeStream = stream!;
  const isLive = activeStream.status === 'LIVE';
  const isEnded = activeStream.status === 'ENDED';
  const thumb = resolveStreamThumbnailUrl(activeStream, isEnded);
  const watchUrl = resolveYouTubeWatchUrl(activeStream, isEnded);
  const showViewers =
    isLive &&
    typeof activeStream.activeViewers === 'number' &&
    activeStream.activeViewers > 0 &&
    activeStream.viewerCountVisibility === 'public';

  const shouldHideScore = spoilerFree && isEnded && !revealedScore;
  const heroScore = getHeroScoreParts({ ...activeStream, score });
  const liveScorePillText = shouldHideScore
    ? ''
    : score
    ? `${activeStream.teamAName} ${heroScore.teamAText} – ${heroScore.teamBText} ${activeStream.teamBName}`
    : '';

  const momentMarkers: VideoMomentMarker[] = highlights
    .filter((h) => typeof h.videoTimestampSeconds === 'number' && h.videoTimestampSeconds >= 0)
    .map((h, idx) => ({
      id: String(h.id || h._id || `m-${idx}`),
      label: h.eventType || h.description || 'Moment',
      seconds: h.videoTimestampSeconds,
      kind: h.eventType,
    }));

  const handleMinimizeToFloating = () => {
    if (!watchUrl) return;
    triggerLightHaptic();
    minimizeStream({
      matchId: activeStream.id || matchId,
      url: watchUrl,
      title: headerTitle,
      subtitle: headerSubtitle,
      posterUrl: thumb || undefined,
      isLive,
      startSeconds: seekSeconds,
      paused: false,
      muted: false,
      scoreText: liveScorePillText || undefined,
    });
    setPlayerActive(false);
  };

  const tabs: Array<{ key: DetailTab; label: string }> = [
    { key: 'timeline', label: `${tr('Events', 'इवेंट्स')} (${history.length})` },
    {
      key: 'stats',
      label: playerStats.length > 0 ? `${tr('Stats', 'आँकड़े')} (${playerStats.length})` : tr('Stats', 'आँकड़े'),
    },
    {
      key: 'squads',
      label: tr('Squads', 'स्क्वाड'),
    },
    {
      key: 'highlights',
      label: highlights.length > 0 ? `${tr('Highlights', 'हाइलाइट्स')} (${highlights.length})` : tr('Highlights', 'हाइलाइट्स'),
    },
    { key: 'info', label: tr('Info', 'जानकारी') },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Custom Header matching reference screenshot */}
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.headerIconBtn}
          hitSlop={8}
          accessibilityLabel={tr('Go back', 'वापस जाएं')}
        >
          <ArrowLeft size={21} color="#FFFFFF" />
        </Pressable>

        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {headerTitle}
          </Text>
          {headerSubtitle ? (
            <Text style={styles.headerSubtitle} numberOfLines={1}>
              {headerSubtitle}
            </Text>
          ) : null}
        </View>

        <View style={styles.headerRightRow}>
          {watchUrl ? (
            <Pressable
              onPress={handleMinimizeToFloating}
              style={styles.headerIconBtn}
              hitSlop={8}
              accessibilityLabel={tr('Minimize to floating player', 'मिनी प्लेयर में खोलें')}
            >
              <PictureInPicture2 size={19} color="#E2E8F0" />
            </Pressable>
          ) : null}
          <Pressable
            onPress={() => void shareMatchStream(activeStream)}
            style={styles.headerIconBtn}
            hitSlop={8}
            accessibilityLabel={tr('Share match', 'मैच शेयर करें')}
          >
            <Share2 size={19} color="#E2E8F0" />
          </Pressable>
          <Pressable
            onPress={() => setMenuOpen(true)}
            style={styles.headerIconBtn}
            hitSlop={8}
            accessibilityLabel={tr('More options', 'अधिक विकल्प')}
          >
            <MoreVertical size={19} color="#E2E8F0" />
          </Pressable>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#FF7900"
            colors={['#FF7900']}
            progressBackgroundColor="#0E1728"
          />
        }
      >
        {/* Edge-to-Edge 16:9 Live / Replay Player */}
        {watchUrl && playerActive ? (
          <InAppVideoPlayer
            key={seekSeconds != null ? `seek-${seekSeconds}` : 'live'}
            url={watchUrl}
            posterUrl={thumb || undefined}
            title={headerTitle}
            autoPlay
            isLive={isLive}
            isReplay={isEnded}
            scoreText={liveScorePillText || undefined}
            moments={momentMarkers}
            startSeconds={seekSeconds}
            height={224}
            showMinimizeButton
            onMinimize={(currentSeconds, paused, muted) => {
              minimizeStream({
                matchId: activeStream.id || matchId,
                url: watchUrl,
                title: headerTitle,
                subtitle: headerSubtitle,
                posterUrl: thumb || undefined,
                isLive,
                startSeconds: currentSeconds > 0 ? currentSeconds : seekSeconds,
                paused,
                muted,
                scoreText: liveScorePillText || undefined,
              });
              setPlayerActive(false);
            }}
            onClose={() => {
              setPlayerActive(false);
              setSeekSeconds(undefined);
            }}
          />
        ) : (
          <Pressable
            onPress={() => {
              if (watchUrl) {
                triggerLightHaptic();
                setPlayerActive(true);
              }
            }}
            disabled={!watchUrl}
            style={styles.videoBox}
          >
            {thumb ? (
              <Image source={{ uri: thumb }} style={StyleSheet.absoluteFill} resizeMode="cover" />
            ) : (
              <View style={[StyleSheet.absoluteFill, styles.videoFallback]}>
                <Radio size={30} color="#64748B" />
              </View>
            )}
            <View style={styles.videoScrim} />

            {/* Top Row Badge + Viewers */}
            <View style={styles.videoTopRow}>
              <View
                style={[
                  styles.videoBadge,
                  isLive ? styles.liveBadge : styles.replayGlassBadge,
                ]}
              >
                {isLive ? (
                  <View style={styles.liveDot} />
                ) : isEnded ? (
                  <RefreshCw size={11} color="#FFFFFF" />
                ) : null}
                <Text style={styles.videoBadgeText}>
                  {isLive ? 'LIVE' : isEnded ? 'REPLAY' : 'UPCOMING'}
                </Text>
              </View>

              {showViewers ? (
                <View style={styles.viewerChip}>
                  <Eye size={12} color="#FFFFFF" />
                  <Text style={styles.viewerText}>
                    {formatCompactCount(activeStream.activeViewers)}
                  </Text>
                </View>
              ) : watchUrl ? (
                <View style={styles.hdChip}>
                  <Text style={styles.hdChipText}>{dataSaver ? 'SD' : 'HD'}</Text>
                </View>
              ) : null}
            </View>

            {/* Center Translucent Play Circle */}
            {watchUrl ? (
              <View style={styles.centerPlayBtn}>
                <Play size={26} color="#FFFFFF" fill="#FFFFFF" style={{ marginLeft: 3 }} />
              </View>
            ) : (
              <View style={styles.noStreamChip}>
                <Text style={styles.noStreamText}>
                  {activeStream.status === 'UPCOMING'
                    ? tr('Broadcast link will go live before start', 'मैच शुरू होने से पहले लाइव लिंक आएगा')
                    : tr('No stream link attached yet', 'अभी स्ट्रीम लिंक उपलब्ध नहीं है')}
                </Text>
              </View>
            )}

            {/* Spacer for balanced vertical centering */}
            <View style={styles.videoBottomSpacer} />
          </Pressable>
        )}

        {/* Hero Scoreboard Card with signature angled orange corner glows */}
        <LiveScoreboardCard
          stream={activeStream}
          score={score}
          connected={socketConnected}
          hideScore={shouldHideScore}
          onRevealScore={() => setRevealedScore(true)}
        />

        {/* Real Admin-Published Sponsor / Ad Carousel (renders NOTHING if no active admin ads) */}
        <MatchSponsorCarousel
          sponsors={publicSponsors}
          onImpression={handleSponsorImpression}
        />

        {/* Rounded Pill Tabs Strip */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => {
                  triggerLightHaptic();
                  setActiveTab(tab.key);
                }}
                style={[styles.tabPill, active && styles.tabPillActive]}
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Active Tab Content */}
        {activeTab === 'timeline' ? (
          <TimelineSection history={history} stream={activeStream} />
        ) : activeTab === 'stats' ? (
          <StatsSection stats={playerStats} />
        ) : activeTab === 'squads' ? (
          <SquadsSection
            stream={activeStream}
            teamA={lineupPlayers.teamA}
            teamB={lineupPlayers.teamB}
          />
        ) : activeTab === 'highlights' ? (
          <HighlightsSection
            highlights={highlights}
            stream={activeStream}
            onJumpHighlight={
              watchUrl
                ? (seconds) => {
                    setSeekSeconds(seconds);
                    setPlayerActive(true);
                    scrollRef.current?.scrollTo({ y: 0, animated: true });
                  }
                : undefined
            }
          />
        ) : (
          <MatchInfoSection stream={activeStream} sponsors={publicSponsors} />
        )}
      </ScrollView>

      {/* Overflow Options Sheet */}
      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <Pressable style={styles.sheetBackdrop} onPress={() => setMenuOpen(false)}>
          <Pressable style={styles.sheetCard} onPress={() => {}}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{tr('Match Options', 'मैच विकल्प')}</Text>
              <Pressable onPress={() => setMenuOpen(false)} hitSlop={8}>
                <X size={18} color="#94A3B8" />
              </Pressable>
            </View>

            {watchUrl ? (
              <Pressable
                onPress={() => {
                  setMenuOpen(false);
                  handleMinimizeToFloating();
                }}
                style={styles.sheetRow}
              >
                <PictureInPicture2 size={17} color="#FF7900" />
                <Text style={styles.sheetRowText}>
                  {tr('Minimize to floating player', 'फ़्लोटिंग मिनी प्लेयर में खोलें')}
                </Text>
              </Pressable>
            ) : null}

            {isEnded ? (
              <Pressable
                onPress={() => {
                  const next = !spoilerFree;
                  setSpoilerFree(next);
                  setRevealedScore(false);
                  setMenuOpen(false);
                }}
                style={styles.sheetRow}
              >
                {spoilerFree ? (
                  <Eye size={17} color="#FF7900" />
                ) : (
                  <EyeOff size={17} color="#94A3B8" />
                )}
                <Text style={styles.sheetRowText}>
                  {spoilerFree
                    ? tr('Show scores on replays', 'रीप्ले पर स्कोर दिखाएं')
                    : tr('Hide scores (Spoiler-Free)', 'स्कोर छुपाएं (स्पॉइलर-फ़्री)')}
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={() => {
                setDataSaver(!dataSaver);
                setMenuOpen(false);
              }}
              style={styles.sheetRow}
            >
              <Wifi size={17} color={dataSaver ? '#34D399' : '#94A3B8'} />
              <Text style={styles.sheetRowText}>
                {dataSaver
                  ? tr('Data Saver: ON', 'डेटा सेवर: चालू')
                  : tr('Data Saver: OFF', 'डेटा सेवर: बंद')}
              </Text>
            </Pressable>

            {watchUrl ? (
              <Pressable
                onPress={() => {
                  setMenuOpen(false);
                  void Linking.openURL(watchUrl).catch(() => {});
                }}
                style={styles.sheetRow}
              >
                <ExternalLink size={17} color="#94A3B8" />
                <Text style={styles.sheetRowText}>
                  {tr('Open stream externally', 'स्ट्रीम बाहर खोलें')}
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={() => {
                setMenuOpen(false);
                void shareMatchStream(activeStream);
              }}
              style={styles.sheetRow}
            >
              <Share2 size={17} color="#94A3B8" />
              <Text style={styles.sheetRowText}>{tr('Share match', 'मैच शेयर करें')}</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function useScreenStyles() {
  const { COLORS } = useThemedColors();
  return useMemo(() => createStyles(COLORS), [COLORS]);
}

const createStyles = (COLORS: LegacyThemedColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#080E1D',
    },
    header: {
      height: 58,
      paddingHorizontal: 10,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: '#080E1D',
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: 'rgba(148,163,184,0.16)',
    },
    headerIconBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTitleWrap: {
      flex: 1,
      minWidth: 0,
      gap: 1,
    },
    headerTitle: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '800',
    },
    headerSubtitle: {
      color: '#94A3B8',
      fontSize: 11,
      fontWeight: '600',
    },
    headerRightRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
    },
    scroll: {
      flex: 1,
      backgroundColor: '#080E1D',
    },
    scrollContent: {
      paddingBottom: 98,
      gap: 14,
    },
    centerState: {
      flex: 1,
      backgroundColor: '#080E1D',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      gap: 10,
    },
    errorTitle: {
      color: '#FFFFFF',
      fontSize: 17,
      fontWeight: '800',
    },
    stateText: {
      color: '#94A3B8',
      fontSize: 13,
      textAlign: 'center',
    },
    retryBtn: {
      marginTop: 6,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: '#FF7900',
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 10,
    },
    retryBtnText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '700',
    },
    videoBox: {
      width: '100%',
      aspectRatio: 16 / 9,
      backgroundColor: '#020617',
      justifyContent: 'space-between',
      padding: 12,
    },
    videoFallback: {
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#0F172A',
    },
    videoScrim: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      backgroundColor: 'rgba(2,6,23,0.34)',
    },
    videoTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    videoBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
    },
    liveBadge: {
      backgroundColor: '#EF4444',
    },
    replayGlassBadge: {
      backgroundColor: 'rgba(10,16,28,0.72)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.28)',
    },
    liveDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: '#FFFFFF',
    },
    videoBadgeText: {
      color: '#FFFFFF',
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 0.7,
    },
    viewerChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 8,
      backgroundColor: 'rgba(0,0,0,0.68)',
    },
    viewerText: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
    },
    hdChip: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 6,
      backgroundColor: 'rgba(10,16,28,0.72)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.34)',
    },
    hdChipText: {
      color: '#FFFFFF',
      fontSize: 10,
      fontWeight: '900',
    },
    centerPlayBtn: {
      alignSelf: 'center',
      width: 58,
      height: 58,
      borderRadius: 29,
      backgroundColor: 'rgba(10,16,28,0.68)',
      borderWidth: 1.5,
      borderColor: 'rgba(255,255,255,0.45)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    noStreamChip: {
      alignSelf: 'center',
      backgroundColor: 'rgba(7,13,26,0.78)',
      borderWidth: 1,
      borderColor: 'rgba(148,163,184,0.28)',
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 9,
    },
    noStreamText: {
      color: '#CBD5E1',
      fontSize: 12,
      fontWeight: '600',
    },
    videoBottomSpacer: {
      height: 18,
    },
    tabsRow: {
      paddingHorizontal: 14,
      gap: 8,
    },
    tabPill: {
      paddingHorizontal: 16,
      paddingVertical: 9,
      borderRadius: 999,
      backgroundColor: '#0E1728',
      borderWidth: 1,
      borderColor: 'rgba(100,125,170,0.3)',
    },
    tabPillActive: {
      backgroundColor: '#FF7900',
      borderColor: '#FF7900',
    },
    tabText: {
      color: '#CBD5E1',
      fontSize: 12,
      fontWeight: '700',
    },
    tabTextActive: {
      color: '#FFFFFF',
      fontWeight: '800',
    },
    sheetBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(2,6,23,0.72)',
      justifyContent: 'flex-end',
    },
    sheetCard: {
      backgroundColor: '#0F172A',
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      borderTopWidth: 1,
      borderColor: 'rgba(148,163,184,0.24)',
      paddingHorizontal: 18,
      paddingTop: 16,
      paddingBottom: 34,
      gap: 4,
    },
    sheetHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    sheetTitle: {
      color: '#F8FAFC',
      fontSize: 15,
      fontWeight: '800',
    },
    sheetRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 13,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: 'rgba(148,163,184,0.14)',
    },
    sheetRowText: {
      color: '#E2E8F0',
      fontSize: 14,
      fontWeight: '600',
    },
  });
