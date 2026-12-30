import { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ExternalLink,
  Eye,
  Play,
  Radio,
  RefreshCw,
  Share2,
} from 'lucide-react-native';
import { matchApi } from '../../src/services/matchApi';
import { homeApi } from '../../src/services/homeApi';
import { extractApiError } from '../../src/api/client';
import { getSocketClient, retainMatchRoom } from '../../src/socket/client';
import {
  LiveScoreData,
  LiveStreamData,
  ScoreHistoryItem,
} from '../../src/types/models';
import { COLORS } from '../../src/theme/colors';
import { useThemedColors, type LegacyThemedColors } from '../../src/theme/themedPalette';
import {
  formatCompactCount,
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
import { InAppVideoPlayer, type VideoMomentMarker } from '../../src/components/common/InAppVideoPlayer';
import { useMiniPlayer } from '../../src/context/MiniPlayerContext';
import { usePreferences } from '../../src/context/PreferencesContext';
import { getHeroScoreParts } from '../../src/utils/formatters';

type DetailTab = 'timeline' | 'stats' | 'squads' | 'highlights' | 'info';

export default function LiveMatchDetailScreen() {
  const { COLORS } = useThemedColors();
  const styles = useScreenStyles();
  const { minimizeStream, closeMiniPlayer } = useMiniPlayer();
  const { spoilerFree } = usePreferences();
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
  const publicSponsors = bundle?.publicSponsors || [];

  useEffect(() => {
    if (!bundle?.stream) return;
    setLiveStreamOverride(bundle.stream);
    if (bundle.score) setLiveScoreOverride(bundle.score);
    setLiveHistoryOverride(bundle.history || []);
    (bundle.publicSponsors || []).forEach((sp) => {
      if (sp.id && !trackedSponsorsRef.current.has(sp.id)) {
        trackedSponsorsRef.current.add(sp.id);
        void homeApi.trackSponsorImpression(sp.id);
      }
    });
  }, [bundle]);

  const refetchRef = useRef(detailQuery.refetch);
  refetchRef.current = detailQuery.refetch;

  useEffect(() => {
    if (!matchId) return;
    const socket = getSocketClient();
    const releaseRoom = retainMatchRoom(matchId);
    setSocketConnected(socket.connected);

    const isSameMatch = (payload: any) =>
      !payload ||
      !payload.liveStreamId && !payload.streamId && !payload.id ||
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
    : 'Match Detail';

  if (detailQuery.isPending && !stream) {
    return (
      <>
        <Stack.Screen options={{ title: headerTitle }} />
        <View style={styles.centerState}>
          <ActivityIndicator size="small" color={COLORS.brand} />
          <Text style={styles.stateText}>Loading match room...</Text>
        </View>
      </>
    );
  }

  if ((detailQuery.isError || !stream) && !stream) {
    const errText = extractApiError(
      detailQuery.error,
      'Unable to load this match. It may have been removed.'
    );
    return (
      <>
        <Stack.Screen options={{ title: 'Match' }} />
        <View style={styles.centerState}>
          <AlertCircle size={24} color={COLORS.live} />
          <Text style={styles.errorTitle}>Match unavailable</Text>
          <Text style={styles.stateText}>{errText}</Text>
          <Pressable
            onPress={() => void detailQuery.refetch()}
            style={styles.retryBtn}
          >
            <RefreshCw size={14} color={COLORS.white} />
            <Text style={styles.retryBtnText}>Retry</Text>
          </Pressable>
        </View>
      </>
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

  const heroScore = getHeroScoreParts({ ...activeStream, score });
  const liveScorePillText =
    spoilerFree && isEnded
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

  const tabs: Array<{ key: DetailTab; label: string }> = [
    { key: 'timeline', label: `Events (${history.length})` },
    { key: 'stats', label: `Stats (${playerStats.length})` },
    {
      key: 'squads',
      label: `Squads (${lineupPlayers.teamA.length + lineupPlayers.teamB.length})`,
    },
    { key: 'highlights', label: `Highlights (${highlights.length})` },
    { key: 'info', label: 'Info' },
  ];

  return (
    <>
      <Stack.Screen
        options={{
          title: headerTitle,
          headerRight: () => (
            <Pressable
              onPress={() => void shareMatchStream(activeStream)}
              hitSlop={10}
              accessibilityLabel="Share match"
            >
              <Share2 size={18} color={COLORS.textPrimary} />
            </Pressable>
          ),
        }}
      />

      <ScrollView
        ref={scrollRef}
        style={styles.container}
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
        {/* Stream Video Player / Preview Banner */}
        {watchUrl && playerActive ? (
          <InAppVideoPlayer
            key={seekSeconds != null ? `seek-${seekSeconds}` : 'live'}
            url={watchUrl}
            posterUrl={thumb || undefined}
            title={headerTitle}
            autoPlay
            isLive={isLive}
            scoreText={liveScorePillText || undefined}
            moments={momentMarkers}
            startSeconds={seekSeconds}
            height={234}
            showMinimizeButton
            onMinimize={(currentSeconds, paused, muted) => {
              minimizeStream({
                matchId: activeStream.id || matchId,
                url: watchUrl,
                title: headerTitle,
                subtitle: activeStream.tournamentName || activeStream.gameName,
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
          <View style={styles.videoBox}>
            {thumb ? (
              <Image source={{ uri: thumb }} style={StyleSheet.absoluteFill} resizeMode="cover" />
            ) : (
              <View style={[StyleSheet.absoluteFill, styles.videoFallback]}>
                <Radio size={30} color={COLORS.textMuted} />
              </View>
            )}
            <View style={styles.videoScrim} />

            <View style={styles.videoTopRow}>
              <View style={[styles.badge, isLive ? styles.liveBadge : styles.defaultBadge]}>
                {isLive ? <View style={styles.liveDot} /> : null}
                <Text style={styles.badgeText}>
                  {isLive ? 'LIVE STREAM' : isEnded ? 'REPLAY' : 'UPCOMING'}
                </Text>
              </View>
              {showViewers ? (
                <View style={styles.viewerChip}>
                  <Eye size={12} color={COLORS.white} />
                  <Text style={styles.viewerText}>
                    {formatCompactCount(activeStream.activeViewers)} watching
                  </Text>
                </View>
              ) : null}
            </View>

            {watchUrl ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Pressable
                  onPress={() => setPlayerActive(true)}
                  style={styles.watchBtn}
                >
                  <Play size={16} color={COLORS.white} fill={COLORS.white} />
                  <Text style={styles.watchBtnText}>
                    {isEnded ? 'Watch Replay In-App' : 'Watch Live In-App'}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => void Linking.openURL(watchUrl).catch(() => {})}
                  style={[styles.viewerChip, { paddingVertical: 10, paddingHorizontal: 10 }]}
                  accessibilityLabel="Open stream externally"
                >
                  <ExternalLink size={14} color={COLORS.white} />
                </Pressable>
              </View>
            ) : (
              <View style={styles.noStreamChip}>
                <Text style={styles.noStreamText}>
                  {activeStream.status === 'UPCOMING'
                    ? 'Broadcast link will go live before kickoff'
                    : 'No external stream link attached yet'}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Live Scoreboard */}
        <LiveScoreboardCard
          stream={activeStream}
          score={score}
          connected={socketConnected}
        />

        {/* Detail Tabs */}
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
                onPress={() => setActiveTab(tab.key)}
                style={[styles.tabBtn, active && styles.tabBtnActive]}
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
  scrollContent: {
    paddingBottom: 32,
    gap: 16,
  },
  centerState: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10,
  },
  errorTitle: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  stateText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.brand,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  videoBox: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: COLORS.surfaceElevated,
    justifyContent: 'space-between',
    padding: 14,
  },
  videoFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceMuted,
  },
  videoScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(7,13,26,0.46)',
  },
  videoTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  liveBadge: {
    backgroundColor: COLORS.live,
  },
  defaultBadge: {
    backgroundColor: 'rgba(15,23,42,0.82)',
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.white,
  },
  badgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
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
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  watchBtn: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.brand,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  watchBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  noStreamChip: {
    alignSelf: 'center',
    backgroundColor: 'rgba(7,13,26,0.78)',
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
  },
  noStreamText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  tabsRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  tabBtn: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 10,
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
});
