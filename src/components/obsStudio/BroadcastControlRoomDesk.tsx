import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  AudioLines,
  Check,
  ChevronDown,
  ChevronRight,
  Disc,
  Eye,
  HardDrive,
  Layers,
  LayoutGrid,
  Loader2,
  Megaphone,
  Mic,
  MicOff,
  Pause,
  Pencil,
  Play,
  PlayCircle,
  Plus,
  Power,
  RefreshCw,
  RotateCcw,
  Settings,
  Shield,
  Signal,
  Square,
  Trash2,
  Trophy,
  Users,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  BroadcastOverlayConfig,
  LiveScoreData,
  LiveStreamData,
  ScoreHistoryItem,
} from '../../types/index.ts';
import type {
  BroadcastCameraData,
  BroadcastSceneData,
  ObsAudioMeterSnapshot,
  ObsControllerProfileData,
  ObsStudioMatchSummary,
} from '../../types/obs.ts';
import type { CameraPreviewSnapshot } from './CameraPreviewGrid.tsx';
import { ScaledScoreboardOverlayLayer } from './ControlRoomMonitors.tsx';
import { ObsAudioPeakMeter } from './ObsAudioPeakMeter.tsx';
import { resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { resolveCameraLiveWebUrl } from '../../utils/obsTransformGeometry.ts';
import { scoreboardService } from '../../services/scoreboard/scoreboardService.ts';
import { useSocket } from '../../hooks/useSocket.ts';
import { BrandLogo } from '../common/BrandLogo.tsx';

function MaidanLiveMark({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <BrandLogo
      variant="white"
      size="xs"
      showWordmark={false}
      imgClassName={`${className} rounded-sm`}
    />
  );
}

type DeckTab = 'scoreboard' | 'graphics' | 'scenes' | 'replay' | 'audio';
type SportKey = 'football' | 'cricket' | 'kabaddi' | 'volleyball';

interface BroadcastControlRoomDeskProps {
  matchId?: string;
  matches: Array<
    Pick<
      LiveStreamData,
      'id' | 'matchTitle' | 'teamAName' | 'teamBName' | 'status' | 'broadcastPublished'
    >
  >;
  matchStream: LiveStreamData | ObsStudioMatchSummary | null;
  profile: ObsControllerProfileData;
  cameras: BroadcastCameraData[];
  scenes: BroadcastSceneData[];
  obsConnected: boolean;
  liveScore: LiveScoreData | null;
  onScoreChange: (nextScore: LiveScoreData) => void;
  overlayConfig: BroadcastOverlayConfig;
  previewSnapshots: Record<string, CameraPreviewSnapshot>;
  stagedCameraIds: string[];
  stagedMainCameraId: string;
  audioMeter?: ObsAudioMeterSnapshot | null;
  transitioningMode: 'cut' | 'fade' | null;
  switchingKey: string | null;
  mutingCamId: string | null;
  savingOverlay: boolean;
  activatingBroadcast: boolean;
  endingBroadcast: boolean;
  togglingScoreboard: boolean;
  canControlRecord?: boolean;
  executingObsAction?: 'start_stream' | 'stop_stream' | 'start_record' | 'stop_record' | null;
  onControlObsOutput?: (action: 'start_stream' | 'stop_stream' | 'start_record' | 'stop_record') => void;
  onSelectMatch: (matchId: string) => void;
  onSelectCameraPreview: (cam: BroadcastCameraData) => void;
  onCutCameraLive: (cam: BroadcastCameraData) => void;
  onCutInstant: () => void;
  onFadeTransition: () => void;
  onRefreshProgramPreview: () => void;
  onRefreshAllPreviews: () => void;
  onSwitchObsScene: (sceneName: string) => void;
  onApplySavedScene: (scene: BroadcastSceneData) => void;
  onAddScene: () => void;
  onToggleCameraAudio: (cam: BroadcastCameraData) => void;
  onSelectPrimaryAudioInput: (inputName: string) => void;
  onTogglePrimaryAudioMute: (inputName: string, nextMuted: boolean) => void;
  onToggleScoreboardVisibility: (nextVisible: boolean) => void;
  onUpdateOverlay: (patch: Partial<BroadcastOverlayConfig>) => void;
  onActivateBroadcast: () => void;
  onRequestEndBroadcast: () => void;
  onOpenSettings: () => void;
  onOpenSponsorsTab: () => void;
  onOpenCamerasTab: () => void;
  onOpenGraphicsTab: () => void;
  onOpenMapSources: () => void;
}

const SPORT_META: Array<{ key: SportKey; label: string; emoji: string }> = [
  { key: 'football', label: 'Football', emoji: '⚽' },
  { key: 'cricket', label: 'Cricket', emoji: '🏏' },
  { key: 'kabaddi', label: 'Kabaddi', emoji: '🤼' },
  { key: 'volleyball', label: 'Volleyball', emoji: '🏐' },
];

const PERIOD_OPTIONS: Record<SportKey, string[]> = {
  football: ['1st Half', 'Half Time', '2nd Half', 'Extra Time', 'Penalties', 'Full Time'],
  cricket: ['1st Innings', 'Innings Break', '2nd Innings', 'Super Over', 'Full Time'],
  kabaddi: ['1st Half', 'Half Time', '2nd Half', 'Tie Breaker', 'Full Time'],
  volleyball: ['Set 1', 'Set 2', 'Set 3', 'Set 4', 'Set 5', 'Full Time'],
};

function normalizeSportKey(raw?: string): SportKey {
  const s = String(raw || '').toLowerCase();
  if (s.includes('cricket')) return 'cricket';
  if (s.includes('kabaddi')) return 'kabaddi';
  if (s.includes('volley')) return 'volleyball';
  return 'football';
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatMmSs(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')} : ${String(s).padStart(2, '0')}`;
}

function formatEventTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

function formatRealEventText(ev: ScoreHistoryItem, teamAName: string, teamBName: string): string {
  const raw = String(ev.action || ev.details?.summary || ev.details?.snippet || '').trim();
  if (!raw) return ev.eventType ? ev.eventType.replace(/_/g, ' ') : 'Match update';
  return raw
    .replace(/\bTeam A\b/g, teamAName)
    .replace(/\bTeam B\b/g, teamBName);
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${Math.round(bytes)} B`;
}

function SignalBars({ tone }: { tone: 'good' | 'warn' | 'off' }) {
  const activeCount = tone === 'good' ? 4 : tone === 'warn' ? 2 : 0;
  const activeCls = tone === 'good' ? 'bg-emerald-400' : tone === 'warn' ? 'bg-amber-400' : 'bg-slate-600';
  return (
    <span className="inline-flex items-end gap-[2px] h-3.5" aria-hidden="true">
      {[5, 8, 11, 14].map((h, i) => (
        <span
          key={h}
          style={{ height: `${h}px` }}
          className={`w-[3px] rounded-[1px] ${i < activeCount ? activeCls : 'bg-white/20'}`}
        />
      ))}
    </span>
  );
}

function TeamCrest({ name, logoUrl, fallback = 'T' }: { name?: string; logoUrl?: string; fallback?: string }) {
  const [imgErr, setImgErr] = useState(false);
  const src = logoUrl && !imgErr ? resolveApiMediaUrl(logoUrl) || logoUrl : '';
  return (
    <span className="w-7 h-7 rounded-full bg-white text-slate-900 border border-white/30 overflow-hidden inline-flex items-center justify-center shrink-0 font-black text-xs shadow-sm">
      {src ? (
        <img
          src={src}
          alt={name || fallback}
          onError={() => setImgErr(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <Shield className="w-3.5 h-3.5 text-slate-700" />
      )}
    </span>
  );
}

export function BroadcastControlRoomDesk({
  matchId,
  matches,
  matchStream,
  profile,
  cameras,
  scenes,
  obsConnected,
  liveScore,
  onScoreChange,
  overlayConfig,
  previewSnapshots,
  stagedCameraIds,
  stagedMainCameraId,
  audioMeter,
  transitioningMode,
  switchingKey,
  mutingCamId,
  savingOverlay,
  activatingBroadcast,
  endingBroadcast,
  togglingScoreboard,
  canControlRecord = false,
  executingObsAction = null,
  onControlObsOutput,
  onSelectMatch,
  onSelectCameraPreview,
  onCutCameraLive,
  onCutInstant,
  onFadeTransition,
  onRefreshProgramPreview,
  onRefreshAllPreviews,
  onSwitchObsScene,
  onApplySavedScene,
  onAddScene,
  onToggleCameraAudio,
  onSelectPrimaryAudioInput,
  onTogglePrimaryAudioMute,
  onToggleScoreboardVisibility,
  onUpdateOverlay,
  onActivateBroadcast,
  onRequestEndBroadcast,
  onOpenSettings,
  onOpenSponsorsTab,
  onOpenCamerasTab,
  onOpenGraphicsTab,
  onOpenMapSources,
}: BroadcastControlRoomDeskProps) {
  const [sourceTab, setSourceTab] = useState<'cameras' | 'inputs'>('cameras');
  const [deckTab, setDeckTab] = useState<DeckTab>('scoreboard');
  const [ftbActive, setFtbActive] = useState(false);
  const [matchPickerOpen, setMatchPickerOpen] = useState(false);
  const matchPickerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!matchPickerOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (matchPickerRef.current && !matchPickerRef.current.contains(e.target as Node)) {
        setMatchPickerOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMatchPickerOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [matchPickerOpen]);

  // Live broadcast clock (strictly derived from real OBS stream duration / match startedAt)
  const isLiveStreaming = Boolean(
    (obsConnected && profile.obsStreamActive) || matchStream?.broadcastPublished
  );
  const [streamElapsedSec, setStreamElapsedSec] = useState(0);
  useEffect(() => {
    if (!isLiveStreaming) {
      setStreamElapsedSec(0);
      return;
    }
    const obsDurationSec =
      obsConnected &&
      typeof profile.obsStreamDurationMs === 'number' &&
      Number.isFinite(profile.obsStreamDurationMs) &&
      profile.obsStreamDurationMs >= 0
        ? Math.floor(profile.obsStreamDurationMs / 1000)
        : null;
    const startIso =
      (matchStream as any)?.startedAt ||
      (matchStream as any)?.activatedAt ||
      (matchStream as any)?.broadcastStartedAt ||
      null;
    const baseMs = startIso ? new Date(startIso).getTime() : NaN;
    const syncClock = () => {
      if (obsDurationSec !== null) {
        setStreamElapsedSec(obsDurationSec);
      } else if (Number.isFinite(baseMs) && baseMs <= Date.now()) {
        setStreamElapsedSec(Math.floor((Date.now() - baseMs) / 1000));
      } else {
        setStreamElapsedSec(0);
      }
    };
    syncClock();
    const id = window.setInterval(() => {
      if (Number.isFinite(baseMs) && baseMs <= Date.now() && obsDurationSec === null) {
        setStreamElapsedSec(Math.floor((Date.now() - baseMs) / 1000));
      } else if (obsDurationSec !== null) {
        setStreamElapsedSec((prev) => prev + 1);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [isLiveStreaming, matchId, obsConnected, profile.obsStreamDurationMs, matchStream]);

  // Match Time clock synced from real server score details
  const [matchTimeSec, setMatchTimeSec] = useState(0);
  const [matchClockRunning, setMatchClockRunning] = useState(false);
  useEffect(() => {
    setMatchTimeSec(0);
    setMatchClockRunning(false);
  }, [matchId]);
  useEffect(() => {
    const details = (liveScore?.sportSpecificDetails || {}) as Record<string, any>;
    const clockFromDetails = Number(
      details.clockSeconds ?? details.kabaddi?.clock?.remainingSeconds ?? NaN
    );
    if (Number.isFinite(clockFromDetails) && clockFromDetails >= 0) {
      setMatchTimeSec(Math.floor(clockFromDetails));
    }
  }, [liveScore?.sportSpecificDetails]);
  useEffect(() => {
    if (!matchClockRunning) return;
    const id = window.setInterval(() => setMatchTimeSec((v) => v + 1), 1000);
    return () => window.clearInterval(id);
  }, [matchClockRunning]);

  // Real OBS Recording state (no simulated local timer or estimated MB)
  const isRecording = Boolean(obsConnected && profile.obsRecordActive);
  const recordTimecodeDisplay = isRecording
    ? profile.obsRecordTimecode?.trim() || 'Recording'
    : '00:00:00';
  const recordBusy = executingObsAction === 'start_record' || executingObsAction === 'stop_record';

  // Sport & period state (ObsStudioMatchSummary uses gameName)
  const rawMatchSport =
    (matchStream as (LiveStreamData & { sportType?: string }) | null)?.sportType ||
    (matchStream as ObsStudioMatchSummary | null)?.gameName ||
    liveScore?.sportType;
  const detectedSport = normalizeSportKey(rawMatchSport);
  const [selectedSport, setSelectedSport] = useState<SportKey>(detectedSport);
  useEffect(() => setSelectedSport(detectedSport), [detectedSport]);

  const periods = PERIOD_OPTIONS[selectedSport];
  const [selectedPeriod, setSelectedPeriod] = useState<string>(periods[0]);
  useEffect(() => {
    const serverPeriod = String(
      (liveScore?.sportSpecificDetails as any)?.period ||
        (liveScore?.sportSpecificDetails as any)?.half ||
        ''
    ).trim();
    setSelectedPeriod(serverPeriod || PERIOD_OPTIONS[selectedSport][0]);
  }, [selectedSport, liveScore?.sportSpecificDetails]);

  // Score editing & period persistence helpers
  const scoreA = liveScore?.teamAScore ?? 0;
  const scoreB = liveScore?.teamBScore ?? 0;
  const teamAName = matchStream?.teamAName || 'Team A';
  const teamBName = matchStream?.teamBName || 'Team B';
  const teamALogo = (matchStream as LiveStreamData | ObsStudioMatchSummary | null)?.teamALogo || '';
  const teamBLogo = (matchStream as LiveStreamData | ObsStudioMatchSummary | null)?.teamBLogo || '';
  const tournamentLabel =
    (matchStream as any)?.tournamentName ||
    matchStream?.matchTitle ||
    `${teamAName} vs ${teamBName}`;
  const sportLabel =
    SPORT_META.find((s) => s.key === selectedSport)?.label ||
    rawMatchSport ||
    'Match';

  const [savingScore, setSavingScore] = useState(false);
  const applyScoreDelta = useCallback(
    async (side: 'A' | 'B', delta: number) => {
      if (!matchId || savingScore) return;
      const nextA = side === 'A' ? Math.max(0, scoreA + delta) : scoreA;
      const nextB = side === 'B' ? Math.max(0, scoreB + delta) : scoreB;
      setSavingScore(true);
      try {
        const res = await scoreboardService.updateScore(matchId, {
          teamAScore: nextA,
          teamBScore: nextB,
          sportType: rawMatchSport || sportLabel,
          sportSpecificDetails: {
            ...(liveScore?.sportSpecificDetails || {}),
            period: selectedPeriod,
            clockSeconds: matchTimeSec,
          },
        });
        onScoreChange(res.score);
      } catch {
        // Keep authoritative server score on error
      } finally {
        setSavingScore(false);
      }
    },
    [matchId, savingScore, scoreA, scoreB, rawMatchSport, sportLabel, liveScore?.sportSpecificDetails, selectedPeriod, matchTimeSec, onScoreChange]
  );

  const handlePeriodChange = useCallback(
    async (nextPeriod: string) => {
      setSelectedPeriod(nextPeriod);
      if (!matchId || savingScore) return;
      try {
        const res = await scoreboardService.updateScore(matchId, {
          sportType: rawMatchSport || sportLabel,
          sportSpecificDetails: {
            ...(liveScore?.sportSpecificDetails || {}),
            period: nextPeriod,
            clockSeconds: matchTimeSec,
          },
        });
        onScoreChange(res.score);
      } catch {
        // Ignore network error, UI will re-sync on next server update
      }
    },
    [matchId, savingScore, rawMatchSport, sportLabel, liveScore?.sportSpecificDetails, matchTimeSec, onScoreChange]
  );

  // Match Events (authoritative server ScoreHistory + live socket updates)
  const [events, setEvents] = useState<ScoreHistoryItem[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [addEventOpen, setAddEventOpen] = useState(false);
  const [eventTeam, setEventTeam] = useState<'A' | 'B'>('A');
  const [eventLabel, setEventLabel] = useState('');
  const [eventSaving, setEventSaving] = useState(false);
  const [eventActionError, setEventActionError] = useState<string | null>(null);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [editingEventText, setEditingEventText] = useState('');

  const eventPlaceholder =
    selectedSport === 'kabaddi'
      ? 'Raid, Super Tackle...'
      : selectedSport === 'cricket'
        ? 'Four, Six, Wicket...'
        : selectedSport === 'volleyball'
          ? 'Spike, Ace, Block...'
          : 'Goal, Foul, Save...';

  const loadEvents = useCallback(async () => {
    if (!matchId) {
      setEvents([]);
      return;
    }
    setEventsLoading(true);
    setEventsError(null);
    try {
      const list = await scoreboardService.getScoreHistory(matchId);
      setEvents(Array.isArray(list) ? list.slice(0, 25) : []);
    } catch {
      setEventsError('Could not load match events.');
    } finally {
      setEventsLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    setEvents([]);
    setEditingEventId(null);
    setEventActionError(null);
    void loadEvents();
  }, [matchId, loadEvents]);

  // Live viewer count synced from server payload + real-time socket events
  const [liveViewerCount, setLiveViewerCount] = useState<number | null>(() => {
    const initial = (matchStream as ObsStudioMatchSummary | null)?.activeViewers;
    return typeof initial === 'number' && Number.isFinite(initial) ? initial : null;
  });
  useEffect(() => {
    const initial = (matchStream as ObsStudioMatchSummary | null)?.activeViewers;
    setLiveViewerCount(typeof initial === 'number' && Number.isFinite(initial) ? initial : null);
  }, [matchId, (matchStream as ObsStudioMatchSummary | null)?.activeViewers]);

  const totalViewsCount = Number((matchStream as ObsStudioMatchSummary | null)?.totalViewsCount ?? 0);

  const { socket } = useSocket(matchId, () => {
    void loadEvents();
  });

  useEffect(() => {
    if (!matchId) return;
    const handleTimeline = (payload: { streamId?: string }) => {
      if (payload?.streamId && payload.streamId !== matchId) return;
      void loadEvents();
    };
    const handleCommentaryDeleted = (payload: { streamId?: string; commentaryId?: string }) => {
      if (payload?.streamId && payload.streamId !== matchId) return;
      if (payload?.commentaryId) {
        setEvents((prev) => prev.filter((e) => e._id !== payload.commentaryId));
      } else {
        void loadEvents();
      }
    };
    const handleCommentaryUpdated = (payload: { streamId?: string; commentary?: ScoreHistoryItem }) => {
      if (payload?.streamId && payload.streamId !== matchId) return;
      if (payload?.commentary?._id) {
        setEvents((prev) =>
          prev.map((e) => (e._id === payload.commentary!._id ? payload.commentary! : e))
        );
      } else {
        void loadEvents();
      }
    };
    const handleViewers = (payload: { streamId?: string; targetId?: string; viewers?: number }) => {
      const target = payload?.streamId || payload?.targetId;
      if (target && target !== matchId) return;
      if (typeof payload?.viewers === 'number' && Number.isFinite(payload.viewers)) {
        setLiveViewerCount(payload.viewers);
      }
    };

    socket.on('score:updated', handleTimeline);
    socket.on('score:event:created', handleTimeline);
    socket.on('score:event:corrected', handleTimeline);
    socket.on('score:undo', handleTimeline);
    socket.on('score:reset', handleTimeline);
    socket.on('commentary:added', handleTimeline);
    socket.on('commentary:updated', handleCommentaryUpdated);
    socket.on('commentary:deleted', handleCommentaryDeleted);
    socket.on('match:timeline:updated', handleTimeline);
    socket.on('stream:viewers', handleViewers);
    socket.on('viewer:count_updated', handleViewers);

    return () => {
      socket.off('score:updated', handleTimeline);
      socket.off('score:event:created', handleTimeline);
      socket.off('score:event:corrected', handleTimeline);
      socket.off('score:undo', handleTimeline);
      socket.off('score:reset', handleTimeline);
      socket.off('commentary:added', handleTimeline);
      socket.off('commentary:updated', handleCommentaryUpdated);
      socket.off('commentary:deleted', handleCommentaryDeleted);
      socket.off('match:timeline:updated', handleTimeline);
      socket.off('stream:viewers', handleViewers);
      socket.off('viewer:count_updated', handleViewers);
    };
  }, [socket, matchId, loadEvents]);

  const handleCreateEvent = useCallback(async () => {
    const trimmed = eventLabel.trim();
    if (!matchId || eventSaving || !trimmed) return;
    setEventSaving(true);
    setEventActionError(null);
    try {
      const tName = eventTeam === 'A' ? teamAName : teamBName;
      const min = Math.floor(matchTimeSec / 60);
      const snippet = `${min > 0 ? `${min}' ` : ''}${trimmed} — ${tName}`;
      await scoreboardService.submitCommentary(matchId, snippet, 'HIGHLIGHT');
      setEventLabel('');
      setAddEventOpen(false);
      await loadEvents();
    } catch {
      setEventActionError('Failed to save match event.');
    } finally {
      setEventSaving(false);
    }
  }, [matchId, eventSaving, eventTeam, teamAName, teamBName, matchTimeSec, eventLabel, loadEvents]);

  const handleUpdateEvent = useCallback(
    async (eventId: string) => {
      const trimmed = editingEventText.trim();
      if (!matchId || !trimmed) return;
      setEventSaving(true);
      setEventActionError(null);
      try {
        const res = await scoreboardService.updateCommentary(matchId, eventId, trimmed);
        setEvents((prev) => prev.map((x) => (x._id === eventId ? res.commentary : x)));
        setEditingEventId(null);
      } catch {
        setEventActionError('Failed to update match event.');
      } finally {
        setEventSaving(false);
      }
    },
    [matchId, editingEventText]
  );

  const handleDeleteEvent = useCallback(
    async (eventId: string) => {
      if (!matchId) return;
      setEventActionError(null);
      try {
        await scoreboardService.deleteCommentary(matchId, eventId);
        setEvents((prev) => prev.filter((e) => e._id !== eventId));
      } catch {
        setEventActionError('Failed to delete match event.');
      }
    },
    [matchId]
  );

  // Enabled cameras ordered (show 4 slots in 2×2 grid)
  const enabledCameras = useMemo(
    () => cameras.filter((c) => c.enabled !== false).slice(0, 6),
    [cameras]
  );
  const gridCameras = enabledCameras.slice(0, 4);
  const previewCamId = stagedMainCameraId || stagedCameraIds[0] || enabledCameras[0]?.cameraId || '';
  const activeProgramCam = useMemo(() => {
    if (profile.activeCameraId) {
      const found = cameras.find((c) => c.cameraId === profile.activeCameraId);
      if (found) return found;
    }
    return enabledCameras[0] || null;
  }, [cameras, enabledCameras, profile.activeCameraId]);

  const programSnapshot = previewSnapshots['__active_scene__'];
  const programFeedSnap =
    (activeProgramCam ? previewSnapshots[activeProgramCam.cameraId] : undefined) || programSnapshot;
  const programLiveUrl = activeProgramCam ? resolveCameraLiveWebUrl(activeProgramCam) : '';

  const showScoreboardBar = (matchStream as LiveStreamData | null)?.showScoreboardOnYoutube !== false;
  const youtubeConnected = Boolean((matchStream as LiveStreamData | null)?.youtubeVideoId);

  // Real OBS Telemetry (no hardcoded Mbps, 1080p, or 30 fps fallbacks)
  const fps = obsConnected && profile.obsStats ? Math.round(profile.obsStats.activeFps || 0) : 0;
  const skippedFrames = obsConnected && profile.obsStats ? profile.obsStats.outputSkippedFrames || 0 : 0;
  const totalFrames = obsConnected && profile.obsStats ? profile.obsStats.outputTotalFrames || 0 : 0;
  const droppedPct = totalFrames > 0 ? ((skippedFrames / totalFrames) * 100).toFixed(1) : '0.0';
  const streamBytes = obsConnected && typeof profile.obsStreamBytes === 'number' ? profile.obsStreamBytes : null;
  const streamDurationMs =
    obsConnected && typeof profile.obsStreamDurationMs === 'number' ? profile.obsStreamDurationMs : null;
  const bitrateLabel =
    obsConnected && isLiveStreaming && streamBytes !== null && streamDurationMs !== null && streamDurationMs > 0
      ? `${((streamBytes * 8) / (streamDurationMs / 1000) / 1_000_000).toFixed(1)} Mbps`
      : '—';
  const activeRes = activeProgramCam?.telemetry?.resolutionActual || activeProgramCam?.resolution || '';
  const outputLabel = !obsConnected
    ? 'Offline'
    : fps > 0
      ? `${activeRes ? `${activeRes} · ` : ''}${fps} fps`
      : 'Connected';
  const headerQualityLabel = !obsConnected
    ? 'Offline'
    : fps > 0
      ? `${fps} fps`
      : 'OBS Ready';

  // Real scenes only (from OBS Studio & saved MongoDB scenes — never fake placeholder tiles)
  const realQuickScenes = useMemo(() => {
    const items: Array<{
      id: string;
      label: string;
      sublabel: string;
      active: boolean;
      previewImage: string;
      action: () => void;
    }> = [];

    for (const sceneName of profile.obsScenes || []) {
      const friendly = profile.sceneLabels?.[sceneName]?.trim() || sceneName;
      const linkedCam = cameras.find((c) => c.obsSceneName === sceneName);
      const snap = linkedCam ? previewSnapshots[linkedCam.cameraId]?.imageData || '' : '';
      items.push({
        id: `obs:${sceneName}`,
        label: friendly,
        sublabel: 'OBS Scene',
        active: obsConnected && profile.activeObsScene === sceneName,
        previewImage: snap,
        action: () => {
          setFtbActive(false);
          if (obsConnected) onSwitchObsScene(sceneName);
        },
      });
    }

    for (const sc of scenes) {
      if (items.some((it) => it.label.toLowerCase() === sc.name.toLowerCase())) continue;
      const linkedCam = sc.mainCameraId
        ? cameras.find((c) => c.cameraId === sc.mainCameraId)
        : cameras.find((c) => sc.cameraIds?.includes(c.cameraId));
      const snap = linkedCam ? previewSnapshots[linkedCam.cameraId]?.imageData || '' : '';
      items.push({
        id: `saved:${sc.id}`,
        label: sc.name,
        sublabel: sc.layoutType ? sc.layoutType.replace(/_/g, ' ') : 'Saved Scene',
        active: Boolean(obsConnected && sc.obsSceneName && profile.activeObsScene === sc.obsSceneName),
        previewImage: snap,
        action: () => {
          setFtbActive(false);
          onApplySavedScene(sc);
        },
      });
    }

    return items.slice(0, 6);
  }, [cameras, obsConnected, onApplySavedScene, onSwitchObsScene, previewSnapshots, profile.activeObsScene, profile.obsScenes, profile.sceneLabels, scenes]);

  const replaySceneName = useMemo(
    () => (profile.obsScenes || []).find((s) => /replay/i.test(s)) || '',
    [profile.obsScenes]
  );

  return (
    <div
      data-admin-theme="dark"
      className="min-h-screen w-full bg-[#080B12] text-slate-100 flex flex-col select-none"
    >
      {/* 1. EXACT TOP HEADER BAR */}
      <header className="relative z-40 h-14 shrink-0 bg-[#0D1119] border-b border-white/10 px-3 lg:px-4 flex items-center justify-between gap-3">
        {/* Left Brand */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <MaidanLiveMark className="w-6 h-6 shrink-0" />
            <span className="font-display text-lg font-extrabold tracking-tight text-white">
              Maidan<span className="text-[#FF7A1A]">Live</span>
            </span>
          </div>
          <span className="hidden sm:inline-block h-5 w-px bg-white/15 shrink-0" />
          <span className="hidden sm:inline text-sm font-semibold text-slate-200 truncate">
            Broadcast Control Room
          </span>
        </div>

        {/* Center Match Status Pill & Switchable Match Title */}
        <div ref={matchPickerRef} className="relative flex items-center gap-2.5 sm:gap-3 min-w-0">
          <span
            className={`px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5 shrink-0 ${
              isLiveStreaming
                ? 'bg-emerald-500 text-slate-950 shadow-[0_0_16px_rgba(16,185,129,0.4)]'
                : obsConnected
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-700 text-slate-200'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isLiveStreaming ? 'bg-emerald-950 animate-pulse' : 'bg-current opacity-80'
              }`}
            />
            <span>{isLiveStreaming ? 'LIVE' : obsConnected ? 'READY' : 'OFFLINE'}</span>
          </span>

          <button
            type="button"
            aria-expanded={matchPickerOpen}
            aria-haspopup="listbox"
            onClick={() => setMatchPickerOpen((v) => !v)}
            className="text-left min-w-0 flex flex-col px-2 py-1 -mx-2 rounded-lg hover:bg-white/6 transition-colors cursor-pointer"
            title="Switch active match"
          >
            <span className="text-xs sm:text-sm font-bold text-white leading-tight truncate max-w-[160px] sm:max-w-[260px] flex items-center gap-1">
              <span className="truncate">{tournamentLabel}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
                  matchPickerOpen ? 'rotate-180 text-[#FF9B54]' : ''
                }`}
              />
            </span>
            <span className="text-[10.5px] sm:text-[11px] text-slate-400 leading-tight truncate max-w-[160px] sm:max-w-[260px]">
              {teamAName} vs {teamBName} &nbsp;•&nbsp; {sportLabel}
            </span>
          </button>

          {matchPickerOpen && (
            <div
              role="listbox"
              aria-label="Select broadcast match"
              className="absolute left-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] max-h-80 overflow-y-auto rounded-xl bg-[#131926] border border-white/15 shadow-2xl z-[60] py-1"
            >
              {matches.length === 0 ? (
                <div className="px-3 py-3 text-xs text-slate-400">No matches available.</div>
              ) : (
                matches.map((m) => {
                  const isCurrent = m.id === matchId;
                  const title =
                    m.matchTitle ||
                    `${m.teamAName || 'Team A'} vs ${m.teamBName || 'Team B'}`;
                  const teamsSub =
                    m.teamAName && m.teamBName ? `${m.teamAName} vs ${m.teamBName}` : '';
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="option"
                      aria-selected={isCurrent}
                      onClick={() => {
                        setMatchPickerOpen(false);
                        if (m.id !== matchId) {
                          onSelectMatch(m.id);
                        }
                      }}
                      className={`w-full px-3 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[#F97316]/20 text-[#FF9B54]'
                          : 'text-slate-200 hover:bg-white/8'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className={`text-xs truncate ${isCurrent ? 'font-bold' : 'font-semibold'}`}>
                          {title}
                        </div>
                        {teamsSub && teamsSub !== title && (
                          <div className="text-[10.5px] text-slate-400 truncate mt-0.5">
                            {teamsSub}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {m.broadcastPublished && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-[9.5px] font-bold text-emerald-300">
                            LIVE
                          </span>
                        )}
                        {isCurrent && <Check className="w-3.5 h-3.5 text-[#FF9B54]" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Right Telemetry Pills + Settings */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:inline-flex items-center gap-2 h-8 px-3 rounded-lg bg-[#141A26] border border-white/10 text-xs font-bold font-mono tabular-nums text-white">
            <span className={`w-2 h-2 rounded-full ${isLiveStreaming ? 'bg-[#FF6B00] animate-pulse' : 'bg-slate-500'}`} />
            <span>{formatClock(streamElapsedSec)}</span>
          </div>

          <div
            className="hidden lg:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-[#141A26] border border-white/10 text-xs font-bold tabular-nums text-slate-200"
            title={totalViewsCount > 0 ? `${totalViewsCount.toLocaleString()} total views` : 'Active live viewers'}
          >
            <Users className="w-3.5 h-3.5 text-slate-400" />
            <span>{liveViewerCount !== null ? liveViewerCount.toLocaleString() : '—'}</span>
          </div>

          <div className="hidden lg:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-[#141A26] border border-white/10 text-xs font-bold text-slate-200">
            <SignalBars tone={obsConnected ? 'good' : 'off'} />
            <span>{headerQualityLabel}</span>
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Broadcast settings"
            title="Broadcast & OBS Settings"
            className="w-9 h-9 rounded-lg bg-[#141A26] hover:bg-[#1E2636] border border-white/10 text-slate-200 inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* 2. MAIN WORKSPACE: LEFT DESK + RIGHT RAIL */}
      <div className="flex-1 min-h-0 p-2.5 grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_258px] gap-2.5">
        {/* LEFT MAIN DESK */}
        <div className="min-w-0 flex flex-col gap-2.5">
          {/* TOP ROW: 2x2 Cameras Grid + Large Program (LIVE) Monitor */}
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,43%)_minmax(0,57%)] gap-2.5 items-stretch">
            {/* Cameras / Inputs Panel */}
            <div className="flex flex-col gap-2 min-w-0">
              {/* Top pill tabs: Cameras (N) | Inputs */}
              <div className="inline-flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setSourceTab('cameras')}
                  className={`h-8 px-4 rounded-t-xl text-xs font-bold transition-colors cursor-pointer ${
                    sourceTab === 'cameras'
                      ? 'bg-[#F97316] text-white'
                      : 'bg-[#141A26] text-slate-300 hover:bg-[#1E2636] border border-white/10 border-b-0'
                  }`}
                >
                  Cameras ({enabledCameras.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSourceTab('inputs')}
                  className={`h-8 px-4 rounded-t-xl text-xs font-bold transition-colors cursor-pointer ${
                    sourceTab === 'inputs'
                      ? 'bg-[#F97316] text-white'
                      : 'bg-[#141A26] text-slate-300 hover:bg-[#1E2636] border border-white/10 border-b-0'
                  }`}
                >
                  Inputs
                </button>
              </div>

              {sourceTab === 'cameras' ? (
                <div className="grid grid-cols-2 gap-2 flex-1">
                  {[0, 1, 2, 3].map((slotIdx) => {
                    const cam = gridCameras[slotIdx];
                    if (!cam) {
                      return (
                        <button
                          key={`empty-cam-${slotIdx}`}
                          type="button"
                          onClick={onOpenCamerasTab}
                          className="relative aspect-video rounded-xl border border-dashed border-white/15 bg-[#0F141F] hover:border-[#F97316]/60 flex flex-col items-center justify-center gap-1 text-slate-400 hover:text-white transition-colors cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span className="text-[11px] font-semibold">Add CAM {slotIdx + 1}</span>
                        </button>
                      );
                    }
                    const isPreview = cam.cameraId === previewCamId;
                    const snap = previewSnapshots[cam.cameraId];
                    const liveUrl = resolveCameraLiveWebUrl(cam);
                    const isOnline =
                      cam.status === 'CONNECTED' ||
                      cam.status === 'ACTIVE' ||
                      Boolean(snap) ||
                      Boolean(liveUrl);

                    return (
                      <button
                        key={cam.cameraId}
                        type="button"
                        onClick={() => onSelectCameraPreview(cam)}
                        onDoubleClick={() => onCutCameraLive(cam)}
                        className={`relative aspect-video rounded-xl overflow-hidden bg-[#0D1119] text-left group cursor-pointer transition-all ${
                          isPreview
                            ? 'ring-2 ring-emerald-400 shadow-[0_0_16px_rgba(16,185,129,0.28)]'
                            : 'ring-1 ring-white/12 hover:ring-white/30'
                        }`}
                      >
                        {liveUrl ? (
                          <iframe
                            src={liveUrl}
                            title={cam.label || cam.name}
                            allow="autoplay; fullscreen"
                            className="w-full h-full border-0 pointer-events-none bg-black"
                          />
                        ) : snap?.imageData ? (
                          <img
                            src={snap.imageData}
                            alt={cam.label || cam.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-[#090D16] flex flex-col items-center justify-center gap-1 px-2 text-center">
                            <Video className="w-5 h-5 text-slate-600" />
                            <span className="text-[10px] font-semibold text-slate-500">
                              {isOnline ? 'Waiting for frame' : 'No Signal'}
                            </span>
                          </div>
                        )}

                        {/* Top scrim */}
                        <div className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-black/80 via-black/40 to-transparent" />

                        {/* Number + Label + Signal */}
                        <div className="absolute inset-x-1.5 top-1.5 flex items-center justify-between gap-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="w-5 h-5 rounded-full bg-white/90 text-slate-950 text-[10px] font-black inline-flex items-center justify-center shrink-0 tabular-nums">
                              {slotIdx + 1}
                            </span>
                            <span className="text-[10.5px] font-bold text-white drop-shadow truncate">
                              {cam.label || cam.name || `CAM ${slotIdx + 1}`}
                            </span>
                          </div>
                          <SignalBars tone={isOnline ? 'good' : 'warn'} />
                        </div>

                        {/* Green Preview Pill Badge */}
                        {isPreview && (
                          <span className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded-md bg-emerald-600/95 border border-emerald-300/60 text-white text-[10px] font-bold shadow">
                            Preview
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex-1 rounded-xl border border-white/10 bg-[#101520] p-2.5 flex flex-col justify-between gap-2 min-h-[210px]">
                  <div className="space-y-1.5 overflow-y-auto max-h-[190px]">
                    {cameras.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-6">No inputs configured.</p>
                    ) : (
                      cameras.map((cam, idx) => (
                        <div
                          key={cam.cameraId}
                          className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[#161C29] border border-white/8 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Video className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
                            <span className="font-semibold truncate">
                              CAM {idx + 1} · {cam.label || cam.name}
                            </span>
                          </div>
                          <button
                            type="button"
                            disabled={mutingCamId === cam.cameraId}
                            onClick={() => onToggleCameraAudio(cam)}
                            className="w-7 h-7 rounded-md bg-white/8 hover:bg-white/15 inline-flex items-center justify-center text-slate-200 cursor-pointer"
                            title={cam.audioMuted ? 'Unmute camera' : 'Mute camera'}
                          >
                            {cam.audioMuted ? (
                              <MicOff className="w-3.5 h-3.5 text-red-400" />
                            ) : (
                              <Mic className="w-3.5 h-3.5 text-emerald-400" />
                            )}
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onOpenMapSources}
                      className="flex-1 h-8 rounded-lg bg-[#1E2636] hover:bg-[#273146] text-[11px] font-bold text-slate-100 cursor-pointer"
                    >
                      Map OBS Sources
                    </button>
                    <button
                      type="button"
                      onClick={onRefreshAllPreviews}
                      className="h-8 px-2.5 rounded-lg bg-[#1E2636] hover:bg-[#273146] text-slate-200 cursor-pointer"
                      title="Refresh snapshots"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* LARGE PROGRAM (LIVE) MONITOR */}
            {(() => {
              const hasObsCompositeSnapshot =
                obsConnected && Boolean(programSnapshot?.imageData) && !programLiveUrl;
              const shouldRenderActualOverlay = !ftbActive && !hasObsCompositeSnapshot;

              return (
                <div
                  className={`relative rounded-2xl overflow-hidden bg-black aspect-video lg:aspect-auto lg:min-h-[250px] border-2 ${
                    isLiveStreaming ? 'border-[#EF4444]' : 'border-white/20'
                  } shadow-[0_0_24px_rgba(239,68,68,0.18)]`}
                >
                  {ftbActive ? (
                    <div className="w-full h-full bg-black flex items-center justify-center text-xs font-bold tracking-widest text-slate-500 uppercase">
                      Fade To Black Active
                    </div>
                  ) : programLiveUrl ? (
                    <iframe
                      src={programLiveUrl}
                      title="Program Output"
                      allow="autoplay; fullscreen; encrypted-media"
                      className="w-full h-full border-0 pointer-events-none bg-black"
                    />
                  ) : programFeedSnap?.imageData ? (
                    <img
                      src={programFeedSnap.imageData}
                      alt="Program Output"
                      className={`w-full h-full ${hasObsCompositeSnapshot ? 'object-contain bg-black' : 'object-cover'}`}
                    />
                  ) : (
                    <div className="w-full h-full bg-[#070A12] flex flex-col items-center justify-center gap-1.5 px-4 text-center">
                      <Signal className="w-6 h-6 text-slate-600" />
                      <span className="text-xs font-bold text-slate-400">
                        {obsConnected ? 'Waiting for OBS Program Frame' : 'OBS Offline · No Live Feed'}
                      </span>
                    </div>
                  )}

                  {/* Actual Selected Broadcast Scoreboard Overlay (never mock!) */}
                  {shouldRenderActualOverlay && (
                    <ScaledScoreboardOverlayLayer
                      stream={matchStream}
                      score={liveScore}
                      config={overlayConfig}
                    />
                  )}

                  {/* Top-left Red PROGRAM (LIVE) Pill */}
                  <div className="absolute top-2.5 left-2.5 z-30 px-3 py-1 rounded-lg bg-[#DC2626] text-white text-xs font-extrabold tracking-wide inline-flex items-center gap-1.5 shadow-lg">
                    <span className={`w-2 h-2 rounded-full bg-white ${isLiveStreaming ? 'animate-pulse' : ''}`} />
                    <span>{isLiveStreaming ? 'PROGRAM (LIVE)' : 'PROGRAM'}</span>
                  </div>

                  {/* Top-right Brand Bug (only when not already composited inside OBS snapshot) */}
                  {!hasObsCompositeSnapshot && (
                    <div className="absolute top-2.5 right-2.5 z-30 flex flex-col items-end gap-0.5 pointer-events-none">
                      <div className="flex items-center gap-1.5 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
                        <MaidanLiveMark className="w-5 h-5" />
                        <span className="font-display text-sm font-extrabold text-white tracking-tight">
                          Maidan<span className="text-[#FF7A1A]">Live</span>
                        </span>
                      </div>
                      {isLiveStreaming && (
                        <span className="px-2 py-0.5 rounded bg-[#DC2626] text-white text-[9.5px] font-black tracking-wider">
                          LIVE
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          {/* 3. MIDDLE SWITCHER ACTION BAR */}
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,43%)_minmax(0,57%)] gap-2.5 items-center">
            {/* Camera Switch Strip */}
            <div className="rounded-xl bg-[#101520] border border-white/10 px-3 py-2 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
              <span className="text-xs font-bold text-slate-300 whitespace-nowrap shrink-0">
                Camera Switch
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                {[0, 1, 2, 3].map((idx) => {
                  const cam = gridCameras[idx];
                  const isActive = cam ? cam.cameraId === previewCamId : false;
                  return (
                    <button
                      key={`sw-${idx}`}
                      type="button"
                      disabled={!cam || Boolean(switchingKey)}
                      onClick={() => cam && onSelectCameraPreview(cam)}
                      className={`h-8 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 ${
                        isActive
                          ? 'bg-[#F97316] text-white shadow-sm'
                          : 'bg-[#1A2130] hover:bg-[#232D42] text-slate-200 border border-white/10'
                      }`}
                    >
                      <Video className="w-3 h-3" />
                      <span>CAM {idx + 1}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5 Transition Buttons: PREVIEW | CUT | AUTO | REPLAY | FTB */}
            <div className="grid grid-cols-5 gap-2">
              <button
                type="button"
                onClick={onRefreshProgramPreview}
                className="h-12 rounded-xl bg-[#131926] hover:bg-[#1C2436] border border-white/10 text-slate-200 flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                <span className="text-[10px] font-extrabold tracking-wide">PREVIEW</span>
              </button>

              <button
                type="button"
                disabled={transitioningMode === 'cut'}
                onClick={onCutInstant}
                className="h-12 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white flex flex-col items-center justify-center gap-0.5 shadow-[0_0_20px_rgba(249,115,22,0.35)] transition-colors cursor-pointer disabled:opacity-60"
              >
                {transitioningMode === 'cut' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ArrowLeftRight className="w-4 h-4" />
                )}
                <span className="text-[10px] font-extrabold tracking-wide">CUT</span>
              </button>

              <button
                type="button"
                disabled={transitioningMode === 'fade'}
                onClick={onFadeTransition}
                className="h-12 rounded-xl bg-[#131926] hover:bg-[#1C2436] border border-white/10 text-slate-200 flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                {transitioningMode === 'fade' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <PlayCircle className="w-4 h-4" />
                )}
                <span className="text-[10px] font-extrabold tracking-wide">AUTO</span>
              </button>

              <button
                type="button"
                onClick={() => setDeckTab('replay')}
                className={`h-12 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  deckTab === 'replay'
                    ? 'bg-[#F97316]/20 border-[#F97316]/60 text-[#FF9B54]'
                    : 'bg-[#131926] hover:bg-[#1C2436] border-white/10 text-slate-200'
                }`}
              >
                <RotateCcw className="w-4 h-4" />
                <span className="text-[10px] font-extrabold tracking-wide">REPLAY</span>
              </button>

              <button
                type="button"
                onClick={() => setFtbActive((v) => !v)}
                className={`h-12 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  ftbActive
                    ? 'bg-red-600 border-red-400 text-white'
                    : 'bg-[#131926] hover:bg-[#1C2436] border-white/10 text-slate-200'
                }`}
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span className="text-[10px] font-extrabold tracking-wide">FTB</span>
              </button>
            </div>
          </div>

          {/* 4. BOTTOM ROW: Tabbed Control Deck + Sponsors & Quick Scenes */}
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,62%)_minmax(0,38%)] gap-2.5 flex-1 min-h-0">
            {/* LEFT: Control Deck */}
            <div className="rounded-2xl bg-[#101520] border border-white/10 flex flex-col overflow-hidden min-h-[250px]">
              {/* Deck Tab Header */}
              <div className="grid grid-cols-5 border-b border-white/10 bg-[#0D121C] p-1 gap-1 shrink-0">
                {(
                  [
                    { id: 'scoreboard', label: 'Scoreboard', icon: Trophy },
                    { id: 'graphics', label: 'Graphics', icon: Layers },
                    { id: 'scenes', label: 'Scenes', icon: LayoutGrid },
                    { id: 'replay', label: 'Replay', icon: RotateCcw },
                    { id: 'audio', label: 'Audio', icon: AudioLines },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = deckTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDeckTab(tab.id)}
                      className={`h-9 rounded-lg text-[11px] sm:text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer truncate px-1 ${
                        active
                          ? 'bg-[#F97316] text-white shadow-sm'
                          : 'text-slate-300 hover:bg-white/6'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Deck Body */}
              {deckTab === 'scoreboard' && (
                <div className="flex-1 p-2.5 grid grid-cols-1 sm:grid-cols-[118px_minmax(0,1fr)_188px] gap-2.5 min-h-0">
                  {/* Sport Vertical Rail */}
                  <div className="flex sm:flex-col gap-1 overflow-x-auto sm:overflow-visible no-scrollbar">
                    {SPORT_META.map((sp) => {
                      const active = selectedSport === sp.key;
                      return (
                        <button
                          key={sp.key}
                          type="button"
                          onClick={() => setSelectedSport(sp.key)}
                          className={`min-h-[38px] px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-[#F97316] text-white'
                              : 'bg-[#161C29] hover:bg-[#1E2636] text-slate-300'
                          }`}
                        >
                          <span className="text-sm">{sp.emoji}</span>
                          <span>{sp.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Center Live Score Controls */}
                  <div className="flex flex-col justify-between gap-3 rounded-xl bg-[#141A26] border border-white/8 p-3 min-w-0">
                    {/* Teams & Score Boxes */}
                    <div className="flex items-center justify-between gap-2">
                      {/* Team A */}
                      <div className="flex items-center gap-2 min-w-0 flex-1 bg-[#1B2232] border border-white/10 rounded-lg px-2 py-1.5">
                        <TeamCrest name={teamAName} logoUrl={teamALogo} />
                        <span className="text-xs font-bold text-white truncate flex-1">
                          {teamAName}
                        </span>
                        <div className="flex flex-col gap-0.5 shrink-0">
                          <button
                            type="button"
                            disabled={savingScore}
                            onClick={() => void applyScoreDelta('A', 1)}
                            aria-label={`Increase ${teamAName} score`}
                            className="w-5 h-3.5 rounded bg-white/10 hover:bg-[#F97316] text-[10px] leading-none font-black flex items-center justify-center cursor-pointer"
                          >
                            +
                          </button>
                          <button
                            type="button"
                            disabled={savingScore}
                            onClick={() => void applyScoreDelta('A', -1)}
                            aria-label={`Decrease ${teamAName} score`}
                            className="w-5 h-3.5 rounded bg-white/10 hover:bg-red-500 text-[10px] leading-none font-black flex items-center justify-center cursor-pointer"
                          >
                            −
                          </button>
                        </div>
                      </div>

                      {/* Score */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="w-10 h-10 rounded-lg bg-[#0B101A] border border-white/15 flex items-center justify-center text-xl font-black text-white tabular-nums">
                          {scoreA}
                        </span>
                        <span className="text-slate-400 font-bold">-</span>
                        <span className="w-10 h-10 rounded-lg bg-[#0B101A] border border-white/15 flex items-center justify-center text-xl font-black text-white tabular-nums">
                          {scoreB}
                        </span>
                      </div>

                      {/* Team B */}
                      <div className="flex items-center gap-2 min-w-0 flex-1 bg-[#1B2232] border border-white/10 rounded-lg px-2 py-1.5">
                        <div className="flex flex-col gap-0.5 shrink-0">
                          <button
                            type="button"
                            disabled={savingScore}
                            onClick={() => void applyScoreDelta('B', 1)}
                            aria-label={`Increase ${teamBName} score`}
                            className="w-5 h-3.5 rounded bg-white/10 hover:bg-[#F97316] text-[10px] leading-none font-black flex items-center justify-center cursor-pointer"
                          >
                            +
                          </button>
                          <button
                            type="button"
                            disabled={savingScore}
                            onClick={() => void applyScoreDelta('B', -1)}
                            aria-label={`Decrease ${teamBName} score`}
                            className="w-5 h-3.5 rounded bg-white/10 hover:bg-red-500 text-[10px] leading-none font-black flex items-center justify-center cursor-pointer"
                          >
                            −
                          </button>
                        </div>
                        <span className="text-xs font-bold text-white truncate flex-1 text-right">
                          {teamBName}
                        </span>
                        <TeamCrest name={teamBName} logoUrl={teamBLogo} />
                      </div>
                    </div>

                    {/* Bottom Controls: Match Time | Period | Show Scoreboard */}
                    <div className="flex flex-wrap items-end justify-between gap-2.5 pt-2 border-t border-white/8">
                      <div>
                        <span className="block text-[10px] font-semibold text-slate-400 mb-1">
                          Match Time
                        </span>
                        <div className="inline-flex items-center gap-1.5">
                          <span className="h-9 px-3 rounded-lg bg-[#0B101A] border border-white/12 text-xs font-bold font-mono tabular-nums inline-flex items-center">
                            {formatMmSs(matchTimeSec)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setMatchClockRunning((v) => !v)}
                            aria-label={matchClockRunning ? 'Pause match timer' : 'Start match timer'}
                            className="w-9 h-9 rounded-lg bg-[#1B2232] hover:bg-[#253046] border border-white/12 inline-flex items-center justify-center text-white cursor-pointer"
                          >
                            {matchClockRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="cr-period-select"
                          className="block text-[10px] font-semibold text-slate-400 mb-1"
                        >
                          {selectedSport === 'volleyball' ? 'Set' : selectedSport === 'cricket' ? 'Innings' : 'Half'}
                        </label>
                        <select
                          id="cr-period-select"
                          value={selectedPeriod}
                          onChange={(e) => void handlePeriodChange(e.target.value)}
                          className="h-9 px-2.5 rounded-lg bg-[#0B101A] border border-white/12 text-xs font-semibold text-white focus:outline-none focus:border-[#F97316]"
                        >
                          {periods.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </div>

                      <label className="h-9 inline-flex items-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer select-none">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={showScoreboardBar}
                          disabled={togglingScoreboard}
                          onClick={() => onToggleScoreboardVisibility(!showScoreboardBar)}
                          className={`w-5 h-5 rounded-md border inline-flex items-center justify-center transition-colors cursor-pointer ${
                            showScoreboardBar
                              ? 'bg-[#F97316] border-[#F97316] text-white'
                              : 'bg-[#0B101A] border-white/25 text-transparent'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </button>
                        <span className="whitespace-nowrap">Show Scoreboard</span>
                      </label>
                    </div>
                  </div>

                  {/* Right Match Events Sub-panel */}
                  <div className="rounded-xl bg-[#141A26] border border-white/8 p-2.5 flex flex-col min-h-[150px]">
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <span className="text-xs font-bold text-white">Match Events</span>
                      <span className="text-[10px] font-semibold text-slate-400 tabular-nums">
                        {events.length}
                      </span>
                    </div>

                    {eventActionError && (
                      <p className="text-[10px] text-red-400 mb-1 leading-tight">{eventActionError}</p>
                    )}

                    <div className="flex-1 overflow-y-auto space-y-1 max-h-[120px] pr-0.5">
                      {eventsLoading && events.length === 0 ? (
                        <p className="text-[11px] text-slate-500 py-3 text-center">
                          Loading events...
                        </p>
                      ) : eventsError ? (
                        <div className="py-3 text-center space-y-1">
                          <p className="text-[11px] text-red-400">{eventsError}</p>
                          <button
                            type="button"
                            onClick={() => void loadEvents()}
                            className="text-[10px] font-semibold text-slate-300 underline cursor-pointer"
                          >
                            Retry
                          </button>
                        </div>
                      ) : events.length === 0 ? (
                        <p className="text-[11px] text-slate-500 py-3 text-center">
                          No match events recorded yet
                        </p>
                      ) : (
                        events.map((ev) => {
                          const display = formatRealEventText(ev, teamAName, teamBName);
                          const evId = ev._id;
                          const isCommentary = ev.entryType === 'COMMENTARY';
                          const ts = formatEventTime(ev.createdAt);
                          const scoreSnap =
                            ev.updatedScore &&
                            typeof ev.updatedScore.teamAScore === 'number' &&
                            typeof ev.updatedScore.teamBScore === 'number'
                              ? `${ev.updatedScore.teamAScore}-${ev.updatedScore.teamBScore}`
                              : '';
                          return (
                            <div
                              key={evId}
                              className="flex items-start justify-between gap-1.5 text-[11px] py-1 border-b border-white/6 last:border-b-0"
                            >
                              {editingEventId === evId ? (
                                <div className="flex items-center gap-1 flex-1 min-w-0">
                                  <input
                                    value={editingEventText}
                                    onChange={(e) => setEditingEventText(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') void handleUpdateEvent(evId);
                                      if (e.key === 'Escape') setEditingEventId(null);
                                    }}
                                    className="flex-1 min-w-0 h-6 px-1.5 rounded bg-[#0B101A] border border-white/20 text-[10.5px] text-white"
                                  />
                                  <button
                                    type="button"
                                    disabled={eventSaving}
                                    onClick={() => void handleUpdateEvent(evId)}
                                    aria-label="Save event edit"
                                    className="text-emerald-400 cursor-pointer disabled:opacity-40"
                                  >
                                    <Check className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingEventId(null)}
                                    aria-label="Cancel event edit"
                                    className="text-slate-400 hover:text-white cursor-pointer"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <div className="min-w-0 flex-1">
                                    <span className="text-slate-200 block truncate" title={display}>
                                      {display}
                                    </span>
                                    {(ts || scoreSnap) && (
                                      <span className="text-[9.5px] text-slate-500 font-mono tabular-nums">
                                        {ts}
                                        {ts && scoreSnap ? ' · ' : ''}
                                        {scoreSnap}
                                      </span>
                                    )}
                                  </div>
                                  {isCommentary && (
                                    <div className="flex items-center gap-1 shrink-0 text-slate-400 pt-0.5">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingEventId(evId);
                                          setEditingEventText(String(ev.action || display));
                                        }}
                                        aria-label="Edit commentary event"
                                        className="hover:text-white cursor-pointer"
                                      >
                                        <Pencil className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => void handleDeleteEvent(evId)}
                                        aria-label="Delete commentary event"
                                        className="hover:text-red-400 cursor-pointer"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  )}
                                </>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>

                    {addEventOpen ? (
                      <div className="mt-2 pt-2 border-t border-white/10 space-y-1.5">
                        <div className="flex gap-1">
                          <input
                            type="text"
                            value={eventLabel}
                            onChange={(e) => setEventLabel(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') void handleCreateEvent();
                            }}
                            placeholder={eventPlaceholder}
                            className="flex-1 min-w-0 h-7 px-2 rounded-md bg-[#0B101A] border border-white/15 text-[11px] text-white"
                          />
                          <select
                            value={eventTeam}
                            onChange={(e) => setEventTeam(e.target.value as 'A' | 'B')}
                            className="h-7 px-1 rounded-md bg-[#0B101A] border border-white/15 text-[10px] text-white max-w-[66px]"
                          >
                            <option value="A">{teamAName.slice(0, 8)}</option>
                            <option value="B">{teamBName.slice(0, 8)}</option>
                          </select>
                        </div>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            disabled={eventSaving || !eventLabel.trim()}
                            onClick={() => void handleCreateEvent()}
                            className="flex-1 h-7 rounded-md bg-[#F97316] text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                          >
                            {eventSaving ? 'Saving...' : 'Save'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAddEventOpen(false);
                              setEventActionError(null);
                            }}
                            className="w-7 h-7 rounded-md bg-white/10 text-slate-300 inline-flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setAddEventOpen(true)}
                        className="mt-2 w-full h-8 rounded-lg bg-[#1C2333] hover:bg-[#252E42] border border-white/10 text-xs font-bold text-slate-100 inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Event</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {deckTab === 'graphics' && (
                <div className="flex-1 p-3 flex flex-col justify-between gap-3">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      disabled={togglingScoreboard}
                      onClick={() => onToggleScoreboardVisibility(!showScoreboardBar)}
                      className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold text-left cursor-pointer ${
                        showScoreboardBar
                          ? 'bg-[#F97316]/20 border-[#F97316] text-[#FF9B54]'
                          : 'bg-[#161C29] border-white/10 text-slate-300'
                      }`}
                    >
                      Score Bar: {showScoreboardBar ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      disabled={savingOverlay}
                      onClick={() =>
                        onUpdateOverlay({ fullScoreboardVisible: !overlayConfig.fullScoreboardVisible })
                      }
                      className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold text-left cursor-pointer ${
                        overlayConfig.fullScoreboardVisible
                          ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                          : 'bg-[#161C29] border-white/10 text-slate-300'
                      }`}
                    >
                      Full Scoreboard: {overlayConfig.fullScoreboardVisible ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      disabled={savingOverlay}
                      onClick={() =>
                        onUpdateOverlay({
                          sponsorAdVisible: !overlayConfig.sponsorAdVisible,
                        })
                      }
                      className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold text-left cursor-pointer ${
                        overlayConfig.sponsorAdVisible
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-[#161C29] border-white/10 text-slate-300'
                      }`}
                    >
                      Sponsor Ad: {overlayConfig.sponsorAdVisible ? 'ON' : 'OFF'}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenGraphicsTab}
                    className="self-start h-9 px-4 rounded-lg bg-[#1E2636] hover:bg-[#273146] text-xs font-bold text-white cursor-pointer"
                  >
                    Open Graphics Designer
                  </button>
                </div>
              )}

              {deckTab === 'scenes' && (
                <div className="flex-1 p-3 space-y-2.5 overflow-y-auto max-h-[210px]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-200">
                      OBS &amp; Saved Scenes ({(profile.obsScenes || []).length + scenes.length})
                    </span>
                    <button
                      type="button"
                      onClick={onAddScene}
                      className="h-7 px-2.5 rounded-lg bg-[#F97316] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Save Scene</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(profile.obsScenes || []).map((name) => (
                      <button
                        key={`obs-${name}`}
                        type="button"
                        onClick={() => onSwitchObsScene(name)}
                        className={`h-8 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                          profile.activeObsScene === name
                            ? 'bg-[#F97316] border-[#F97316] text-white'
                            : 'bg-[#161C29] border-white/10 text-slate-200 hover:bg-[#222B3F]'
                        }`}
                      >
                        {name}
                      </button>
                    ))}
                    {scenes.map((sc) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => onApplySavedScene(sc)}
                        className="h-8 px-3 rounded-lg bg-[#161C29] hover:bg-[#222B3F] border border-white/10 text-xs font-semibold text-slate-200 cursor-pointer"
                      >
                        {sc.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {deckTab === 'replay' && (
                <div className="flex-1 p-3 flex flex-col justify-center items-center text-center gap-3">
                  <RotateCcw className="w-6 h-6 text-[#F97316]" />
                  <p className="text-xs text-slate-300 max-w-sm">
                    {!obsConnected
                      ? 'Connect OBS Studio to trigger a replay scene.'
                      : replaySceneName
                        ? `Switch live output to OBS scene "${replaySceneName}" or return to live action.`
                        : 'No replay scene detected in OBS Studio. Add a scene named "Replay" in OBS to enable one-tap replay.'}
                  </p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    <button
                      type="button"
                      disabled={!obsConnected || !replaySceneName}
                      onClick={() => {
                        if (replaySceneName && obsConnected) onSwitchObsScene(replaySceneName);
                      }}
                      className="h-9 px-4 rounded-lg bg-[#F97316] text-white text-xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Trigger Replay Scene
                    </button>
                    <button
                      type="button"
                      disabled={!obsConnected}
                      onClick={onCutInstant}
                      className="h-9 px-4 rounded-lg bg-[#1E2636] hover:bg-[#273146] text-white text-xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Return to Live
                    </button>
                  </div>
                </div>
              )}

              {deckTab === 'audio' && (
                <div className="flex-1 p-3 space-y-2.5 overflow-y-auto max-h-[210px]">
                  <ObsAudioPeakMeter
                    audioMeter={audioMeter || null}
                    obsConnected={obsConnected}
                    theme="dark"
                    compact
                    onSelectPrimaryInput={onSelectPrimaryAudioInput}
                    onToggleMute={onTogglePrimaryAudioMute}
                  />
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {gridCameras.map((cam, idx) => (
                      <button
                        key={`aud-${cam.cameraId}`}
                        type="button"
                        onClick={() => onToggleCameraAudio(cam)}
                        className="h-8 px-2 rounded-lg bg-[#161C29] border border-white/10 text-[11px] font-semibold flex items-center justify-between gap-1 cursor-pointer"
                      >
                        <span className="truncate">CAM {idx + 1}</span>
                        {cam.audioMuted ? (
                          <VolumeX className="w-3.5 h-3.5 text-red-400 shrink-0" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT: Sponsors & Quick Scenes (3×2 Visual Thumbnail Grid) */}
            <div className="rounded-2xl bg-[#101520] border border-white/10 p-3 flex flex-col gap-2.5 min-h-[250px]">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={onOpenSponsorsTab}
                  className="h-8 px-3 rounded-lg bg-[#171E2C] hover:bg-[#222B3F] border border-white/10 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Megaphone className="w-3.5 h-3.5 text-slate-300" />
                  <span>Sponsors</span>
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">Quick Scenes</span>
                <button
                  type="button"
                  onClick={() => setDeckTab('scenes')}
                  className="text-[11px] font-semibold text-slate-400 hover:text-white inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <span>View All</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>

              {realQuickScenes.length === 0 ? (
                <div className="flex-1 rounded-xl border border-dashed border-white/12 bg-[#0B101A] flex flex-col items-center justify-center gap-2 px-3 py-4 text-center">
                  <LayoutGrid className="w-5 h-5 text-slate-600" />
                  <p className="text-[11px] font-semibold text-slate-400">
                    No OBS or saved scenes yet
                  </p>
                  <button
                    type="button"
                    onClick={onAddScene}
                    className="h-7 px-3 rounded-lg bg-[#1C2333] hover:bg-[#252E42] border border-white/10 text-[11px] font-bold text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Save Scene</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 flex-1">
                  {realQuickScenes.map((tile) => (
                    <button
                      key={tile.id}
                      type="button"
                      disabled={tile.id.startsWith('obs:') && !obsConnected}
                      onClick={tile.action}
                      className={`relative rounded-xl overflow-hidden bg-[#0D1119] flex flex-col text-left transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        tile.active
                          ? 'ring-2 ring-[#F97316] shadow-[0_0_12px_rgba(249,115,22,0.35)]'
                          : 'ring-1 ring-white/10 hover:ring-white/30'
                      }`}
                    >
                      <div className="relative flex-1 min-h-[58px] w-full overflow-hidden bg-[#090D16] flex items-center justify-center">
                        {tile.previewImage ? (
                          <img
                            src={tile.previewImage}
                            alt={tile.label}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <LayoutGrid className="w-4 h-4 text-slate-600" />
                        )}
                        {tile.active && (
                          <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#DC2626] text-white text-[8.5px] font-black tracking-wide">
                            ON AIR
                          </span>
                        )}
                      </div>
                      <span
                        className={`w-full py-1 px-1 text-center text-[10px] font-bold truncate ${
                          tile.active ? 'bg-[#F97316] text-white' : 'bg-[#151B28] text-slate-200'
                        }`}
                        title={`${tile.label} (${tile.sublabel})`}
                      >
                        {tile.label}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 5. RIGHT SIDEBAR RAIL */}
        <aside className="flex flex-col gap-2.5 min-w-0">
          {/* Broadcast Status Card */}
          <div className="rounded-2xl bg-[#101520] border border-white/10 p-3.5 space-y-3">
            <h2 className="text-sm font-bold text-white tracking-tight">Broadcast Status</h2>

            <div className="flex items-center gap-2 text-sm font-bold">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  isLiveStreaming
                    ? 'bg-emerald-400 animate-pulse'
                    : obsConnected
                      ? 'bg-amber-400'
                      : 'bg-slate-500'
                }`}
              />
              <span
                className={
                  isLiveStreaming
                    ? 'text-emerald-400'
                    : obsConnected
                      ? 'text-amber-300'
                      : 'text-slate-300'
                }
              >
                {isLiveStreaming
                  ? 'Live & Streaming'
                  : obsConnected
                    ? 'Connected · Ready'
                    : 'Standby · Offline'}
              </span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-slate-300 font-medium">
                  <Video className="w-3.5 h-3.5 text-slate-400" />
                  <span>Output</span>
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[#181F2E] border border-white/10 font-mono text-[11px] font-bold text-white tabular-nums">
                  {outputLabel}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-slate-300 font-medium">
                  <AudioLines className="w-3.5 h-3.5 text-slate-400" />
                  <span>Bitrate</span>
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[#181F2E] border border-white/10 font-mono text-[11px] font-bold text-white tabular-nums">
                  {bitrateLabel}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-slate-300 font-medium">
                  <Layers className="w-3.5 h-3.5 text-slate-400" />
                  <span>Dropped Frames</span>
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[#181F2E] border border-white/10 font-mono text-[11px] font-bold text-white tabular-nums">
                  {skippedFrames} ({droppedPct}%)
                </span>
              </div>

              {streamBytes !== null && isLiveStreaming && (
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-slate-300 font-medium">
                    <HardDrive className="w-3.5 h-3.5 text-slate-400" />
                    <span>Stream Data</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[#181F2E] border border-white/10 font-mono text-[11px] font-bold text-white tabular-nums">
                    {formatBytes(streamBytes)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Recording Card (real OBS recording status only) */}
          <div className="rounded-2xl bg-[#101520] border border-white/10 p-3.5 space-y-3">
            <h2 className="text-sm font-bold text-white tracking-tight">Recording</h2>

            <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  isRecording ? 'bg-red-500 animate-pulse' : 'bg-slate-500'
                }`}
              />
              <span className="text-white">
                {isRecording
                  ? `Recording (${recordTimecodeDisplay})`
                  : obsConnected
                    ? 'Standby (00:00:00)'
                    : 'OBS Offline'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300">
                <HardDrive className="w-4 h-4 text-slate-400" />
                <span>{isRecording ? 'OBS Active' : obsConnected ? 'OBS Idle' : 'Disconnected'}</span>
              </span>

              <button
                type="button"
                disabled={!obsConnected || !canControlRecord || !onControlObsOutput || recordBusy}
                onClick={() => onControlObsOutput?.(isRecording ? 'stop_record' : 'start_record')}
                aria-label={isRecording ? 'Stop OBS recording' : 'Start OBS recording'}
                title={
                  !obsConnected
                    ? 'Connect OBS Studio to record'
                    : !canControlRecord
                      ? 'Requires recording control permission'
                      : isRecording
                        ? 'Stop OBS recording'
                        : 'Start OBS recording'
                }
                className={`w-10 h-10 rounded-xl inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  isRecording
                    ? 'bg-[#EF4444] hover:bg-[#DC2626] text-white'
                    : 'bg-[#1D2434] hover:bg-[#EF4444]/85 text-red-400 hover:text-white border border-white/10'
                }`}
              >
                {recordBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isRecording ? (
                  <Square className="w-4 h-4 fill-white" />
                ) : (
                  <Disc className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Stream Targets Card */}
          <div className="rounded-2xl bg-[#101520] border border-white/10 p-3.5 space-y-2.5">
            <h2 className="text-sm font-bold text-white tracking-tight">Stream Targets</h2>

            <div className="rounded-xl bg-[#151B28] border border-white/8 px-3 py-2.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                <span className="w-6 h-4 rounded bg-[#FF0000] inline-flex items-center justify-center shrink-0">
                  <Play className="w-2.5 h-2.5 fill-white text-white" />
                </span>
                <span>YouTube</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold">
                <span
                  className={`w-2 h-2 rounded-full ${
                    youtubeConnected ? 'bg-emerald-400' : 'bg-slate-500'
                  }`}
                />
                <span className={youtubeConnected ? 'text-emerald-400' : 'text-slate-400'}>
                  {youtubeConnected ? 'Connected' : 'Off'}
                </span>
              </span>
            </div>

            <div className="rounded-xl bg-[#151B28] border border-white/8 px-3 py-2.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                <MaidanLiveMark className="w-5 h-5 shrink-0" />
                <span>MaidanLive</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold">
                <span
                  className={`w-2 h-2 rounded-full ${
                    matchStream?.broadcastPublished ? 'bg-emerald-400' : 'bg-slate-500'
                  }`}
                />
                <span className={matchStream?.broadcastPublished ? 'text-emerald-400' : 'text-slate-400'}>
                  {matchStream?.broadcastPublished ? 'Live' : 'Ready'}
                </span>
              </span>
            </div>
          </div>

          {/* Primary Bottom Action Button: End Broadcast / Go Live */}
          <div className="mt-auto pt-1">
            {isLiveStreaming ? (
              <button
                type="button"
                disabled={endingBroadcast}
                onClick={onRequestEndBroadcast}
                className="w-full h-12 rounded-xl bg-gradient-to-r from-[#DC2626] to-[#B91C1C] hover:from-[#EF4444] hover:to-[#DC2626] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(220,38,38,0.35)] transition-all cursor-pointer disabled:opacity-60"
              >
                {endingBroadcast ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Power className="w-4 h-4" />
                )}
                <span>End Broadcast</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={activatingBroadcast}
                onClick={onActivateBroadcast}
                className="w-full h-12 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] hover:from-[#FB923C] hover:to-[#F97316] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(249,115,22,0.35)] transition-all cursor-pointer disabled:opacity-60"
              >
                {activatingBroadcast ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Signal className="w-4 h-4" />
                )}
                <span>Go Live</span>
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
