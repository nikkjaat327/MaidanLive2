import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Maximize2,
  Mic,
  MicOff,
  PlugZap,
  Plus,
  QrCode,
  Radio,
  RefreshCw,
  Sliders,
  Video,
  Wifi,
  X,
} from 'lucide-react';
import type {
  BroadcastCameraData,
  ObsControllerProfileData,
  ObsSceneTransformItem,
} from '../../types/obs.ts';
import {
  LAYOUT_METADATA,
  MAX_CONTROL_ROOM_CAMERAS,
  type ObsLayoutType,
} from '../../utils/obsLayoutGeometry.ts';
import {
  detectFrameActiveContentOrientation,
  getPreviewMediaStyles,
  normalizePreviewFit,
  parseOrientationDegrees,
  resolveCameraLiveWebUrl,
  resolveCameraOrientationSummary,
  type DetectedFrameContentInfo,
} from '../../utils/obsTransformGeometry.ts';
import type { CameraPreviewSnapshot } from './CameraPreviewGrid.tsx';

interface ControlRoomCameraGridProps {
  cameras: BroadcastCameraData[];
  profile: ObsControllerProfileData;
  obsConnected: boolean;
  canManageCameras: boolean;
  previewSnapshots: Record<string, CameraPreviewSnapshot>;
  previewErrors?: Record<string, string>;
  switchingKey: string | null;
  mutingCamId: string | null;
  reconnectingCamId?: string | null;
  refreshingAllPreviews: boolean;
  selectedCameraIds: string[];
  mainCameraId: string;
  stagedLayoutType: ObsLayoutType;
  autoFitEnabled: boolean;
  onToggleAutoFit: (val: boolean) => void;
  onSelectMultiViewLayout: (layout: ObsLayoutType) => void;
  onToggleSelectCamera: (cam: BroadcastCameraData) => void;
  onCutCameraLive: (cam: BroadcastCameraData) => Promise<void> | void;
  onToggleAudio: (cam: BroadcastCameraData) => Promise<void> | void;
  onReconnectCamera: (cam: BroadcastCameraData) => Promise<void> | void;
  onRefreshAllPreviews: (
    cams: BroadcastCameraData[],
    options?: { background?: boolean }
  ) => Promise<void> | void;
  onOpenQrWizard: (cam: BroadcastCameraData) => void;
  onOpenLarixWizard?: (cam: BroadcastCameraData) => void;
  onOpenMapSourcesModal: () => void;
  onOpenCamerasTab: () => void;
  obsTransforms?: ObsSceneTransformItem[];
  detectedContentMap?: Record<string, DetectedFrameContentInfo>;
  onFrameContentDetected?: (cameraKey: string, info: DetectedFrameContentInfo) => void;
}

const MULTI_VIEW_OPTIONS: ObsLayoutType[] = [
  'SINGLE',
  'SPLIT_2_H',
  'PIP',
  'SPLIT_3',
  'GRID_4',
  'GRID_5',
  'GRID_6',
  'GRID_8',
];

function isCameraInProgram(
  cam: BroadcastCameraData,
  profile: ObsControllerProfileData,
  obsConnected: boolean
): boolean {
  if (!obsConnected) return false;
  if (Array.isArray(profile.activeCameraIds) && profile.activeCameraIds.includes(cam.cameraId)) {
    return true;
  }
  return Boolean(
    profile.activeCameraId === cam.cameraId ||
      (cam.obsSceneName && profile.activeObsScene === cam.obsSceneName)
  );
}

function isCameraConnected(
  cam: BroadcastCameraData,
  profile: ObsControllerProfileData,
  obsConnected: boolean
): boolean {
  if (!cam.enabled || cam.mediamtxRevoked) return false;
  if (cam.status === 'ACTIVE' || cam.status === 'CONNECTED') return true;
  if (cam.sourceType === 'mediamtx' && cam.mediamtxPublisherConnected) return true;
  return isCameraInProgram(cam, profile, obsConnected);
}

/**
 * Dynamic responsive grid supporting 1 to 6 cameras:
 * 1: single tile
 * 2: 2-column grid
 * 3: responsive 2-column arrangement
 * 4: 2x2 grid
 * 5: responsive balanced arrangement (2 on top, 3 on bottom on desktop)
 * 6: 3x2 grid on desktop
 */
function resolveSixCamGridClass(count: number): string {
  if (count <= 1) return 'grid-cols-1';
  if (count === 2) return 'grid-cols-1 sm:grid-cols-2';
  if (count === 3) return 'grid-cols-1 sm:grid-cols-2';
  if (count === 4) return 'grid-cols-1 sm:grid-cols-2';
  if (count === 5) return 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-6';
  if (count === 6) return 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3';
  return 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4';
}

function resolveTileSpanClass(count: number, index: number): string {
  if (count === 5) {
    return index < 2 ? 'xl:col-span-3' : 'xl:col-span-2';
  }
  return '';
}

function SignalBars({ bars }: { bars: 0 | 1 | 2 | 3 | 4 }) {
  return (
    <span className="inline-flex items-end gap-[2px] h-3" aria-label={`Signal strength ${bars} of 4`}>
      {[1, 2, 3, 4].map((level) => {
        const active = bars >= level;
        const heightClass =
          level === 1 ? 'h-1' : level === 2 ? 'h-1.5' : level === 3 ? 'h-2.5' : 'h-3';
        return (
          <span
            key={level}
            className={`w-[3px] rounded-[1px] ${heightClass} ${
              active
                ? bars <= 2
                  ? 'bg-amber-400'
                  : 'bg-emerald-400'
                : 'bg-slate-600/60'
            }`}
          />
        );
      })}
    </span>
  );
}

function resolveSignalStrength(
  cam: BroadcastCameraData,
  online: boolean
): 0 | 1 | 2 | 3 | 4 {
  if (cam.status === 'ERROR') return 1;
  if (!online) return 0;
  const fps = cam.telemetry?.fpsActual || cam.fps || 30;
  if (fps >= 24) return 4;
  if (fps >= 15) return 3;
  return 2;
}

function resolveAspectLabel(
  ori: ReturnType<typeof resolveCameraOrientationSummary>,
  cam: BroadcastCameraData
): string {
  if (ori.isPortraitFeed) return '9:16';
  if (ori.orientation === 'SQUARE') return '1:1';
  if (ori.orientation === 'LANDSCAPE') return '16:9';
  if (cam.resolution === '640x360' || cam.resolution === '1280x720' || cam.resolution === '1920x1080') {
    return '16:9';
  }
  return cam.resolution || '16:9';
}

function resolveSourceShortLabel(cam: BroadcastCameraData): string {
  if (cam.sourceType === 'vdoninja') return 'VDO.Ninja';
  if (cam.sourceType === 'mediamtx') return 'Larix';
  if (cam.sourceType === 'obs_input') return 'OBS';
  return cam.sourceType.toUpperCase();
}

export function ControlRoomCameraGrid({
  cameras,
  profile,
  obsConnected,
  canManageCameras,
  previewSnapshots,
  previewErrors = {},
  switchingKey,
  mutingCamId,
  reconnectingCamId = null,
  refreshingAllPreviews,
  selectedCameraIds,
  mainCameraId,
  stagedLayoutType,
  autoFitEnabled,
  onToggleAutoFit,
  onSelectMultiViewLayout,
  onToggleSelectCamera,
  onCutCameraLive,
  onToggleAudio,
  onReconnectCamera,
  onRefreshAllPreviews,
  onOpenQrWizard,
  onOpenLarixWizard,
  onOpenMapSourcesModal,
  onOpenCamerasTab,
  obsTransforms = [],
  detectedContentMap = {},
  onFrameContentDetected,
}: ControlRoomCameraGridProps) {
  const [fullscreenCamId, setFullscreenCamId] = useState<string | null>(null);
  const [tabVisible, setTabVisible] = useState<boolean>(
    () => typeof document === 'undefined' || document.visibilityState === 'visible'
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVis = () => setTabVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const enabledCameras = useMemo(
    () =>
      cameras
        .filter((c) => c.enabled)
        .sort((a, b) => (a.sortOrder || a.cameraNumber) - (b.sortOrder || b.cameraNumber)),
    [cameras]
  );

  // Maximum 6 cameras displayed/managed in the Control Room grid
  const visibleCameras = useMemo(
    () => enabledCameras.slice(0, MAX_CONTROL_ROOM_CAMERAS),
    [enabledCameras]
  );

  const connectedCount = useMemo(
    () => visibleCameras.filter((cam) => isCameraConnected(cam, profile, obsConnected)).length,
    [visibleCameras, profile, obsConnected]
  );

  const obsTransformLookup = useMemo(() => {
    const map = new Map<string, ObsSceneTransformItem>();
    for (const t of obsTransforms) {
      if (t.sourceName) map.set(t.sourceName, t);
    }
    return map;
  }, [obsTransforms]);

  const snapshotTargets = useMemo(
    () => visibleCameras.filter((cam) => !resolveCameraLiveWebUrl(cam)),
    [visibleCameras]
  );
  const snapshotTargetsRef = useRef(snapshotTargets);
  snapshotTargetsRef.current = snapshotTargets;
  const refreshingRef = useRef(refreshingAllPreviews);
  refreshingRef.current = refreshingAllPreviews;
  const onRefreshRef = useRef(onRefreshAllPreviews);
  onRefreshRef.current = onRefreshAllPreviews;
  const hasSnapshotTargets = snapshotTargets.length > 0;

  useEffect(() => {
    if (!obsConnected || !tabVisible || !hasSnapshotTargets) return;
    const poll = () => {
      if (document.visibilityState !== 'visible' || refreshingRef.current) return;
      if (snapshotTargetsRef.current.length > 0) {
        void onRefreshRef.current(snapshotTargetsRef.current, { background: true });
      }
    };
    poll();
    const id = window.setInterval(poll, 2500);
    return () => window.clearInterval(id);
  }, [obsConnected, tabVisible, hasSnapshotTargets]);

  const fullscreenCam = useMemo(
    () => visibleCameras.find((c) => c.cameraId === fullscreenCamId) || null,
    [visibleCameras, fullscreenCamId]
  );

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0B101B] shadow-xl shadow-black/10">
      {/* Camera monitor header */}
      <div className="flex flex-col gap-4 border-b border-slate-800/90 px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-purple-500/20 bg-purple-500/10 text-purple-300">
            <Video className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-white">Camera Monitor</h2>
              <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                {connectedCount}/{visibleCameras.length} connected
              </span>
              {enabledCameras.length > MAX_CONTROL_ROOM_CAMERAS && (
                <button
                  type="button"
                  onClick={onOpenCamerasTab}
                  className="rounded-md border border-purple-500/30 bg-purple-500/10 px-2 py-0.5 text-[10px] font-semibold text-purple-200 transition hover:bg-purple-500/20"
                >
                  {enabledCameras.length} configured · Manage all
                </button>
              )}
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Select a feed to stage it, or cut a camera directly to program.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="flex min-h-9 items-center gap-2 rounded-lg border border-slate-800 bg-[#101624] px-3">
            <Sliders className="h-3.5 w-3.5 text-slate-400" />
            <span className="text-[11px] font-medium text-slate-400">Layout</span>
            <select
              aria-label="Multi-View layout selector"
              value={MULTI_VIEW_OPTIONS.includes(stagedLayoutType) ? stagedLayoutType : 'GRID_4'}
              onChange={(e) => onSelectMultiViewLayout(e.target.value as ObsLayoutType)}
              className="max-w-[145px] bg-transparent text-xs font-semibold text-slate-100 outline-none"
            >
              {MULTI_VIEW_OPTIONS.map((opt) => {
                const meta = LAYOUT_METADATA[opt];
                const disabled = opt !== 'SINGLE' && visibleCameras.length < meta.minCameras;
                return (
                  <option key={opt} value={opt} disabled={disabled} className="bg-slate-900">
                    {meta.shortLabel}
                  </option>
                );
              })}
            </select>
          </label>

          <button
            type="button"
            onClick={() => onToggleAutoFit(!autoFitEnabled)}
            role="switch"
            aria-checked={autoFitEnabled}
            className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-slate-800 bg-[#101624] px-3 text-[11px] font-semibold text-slate-300 transition hover:border-slate-600"
          >
            <span>Auto Fit</span>
            <span className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${autoFitEnabled ? 'bg-emerald-500' : 'bg-slate-700'}`}>
              <span className={`h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${autoFitEnabled ? 'translate-x-[18px]' : 'translate-x-[3px]'}`} />
            </span>
          </button>

          <button
            type="button"
            onClick={() => void onRefreshAllPreviews(visibleCameras)}
            disabled={refreshingAllPreviews || !visibleCameras.length}
            className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-slate-800 bg-[#101624] px-3 text-[11px] font-semibold text-slate-300 transition hover:border-slate-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            title="Refresh camera previews"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshingAllPreviews ? 'animate-spin text-purple-300' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          {canManageCameras && (
            <button
              type="button"
              onClick={onOpenCamerasTab}
              className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg bg-purple-600 px-3.5 text-[11px] font-bold text-white shadow-lg shadow-purple-950/20 transition hover:bg-purple-500"
            >
              <Plus className="h-3.5 w-3.5" />
              Manage Cameras
            </button>
          )}
        </div>
      </div>

      {/* Camera status summary */}
      {visibleCameras.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-slate-800/70 bg-[#090E18] px-4 py-2.5 sm:px-5">
          <div className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            {connectedCount} Online
          </div>
          <div className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
            {visibleCameras.filter((cam) => cam.status === 'ERROR').length} Errors
          </div>
          <div className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            <span className="h-1.5 w-1.5 rounded-full bg-purple-400" />
            {selectedCameraIds.length} Staged
          </div>
          {mainCameraId && (
            <div className="ml-auto text-[10px] text-slate-500">
              Main camera: <span className="font-semibold text-slate-300">{visibleCameras.find((cam) => cam.cameraId === mainCameraId)?.label || visibleCameras.find((cam) => cam.cameraId === mainCameraId)?.name || 'Assigned'}</span>
            </div>
          )}
        </div>
      )}

      {/* Camera grid */}
      <div className="p-3 sm:p-4">
        {visibleCameras.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-[#080D16] px-5 py-12 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-700 bg-slate-900 text-slate-500">
              <Camera className="h-7 w-7" />
            </div>
            <h3 className="text-sm font-bold text-white">No cameras configured</h3>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-500">
              Add smartphone VDO.Ninja feeds, Larix RTMP/SRT cameras, or map existing OBS inputs. Up to {MAX_CONTROL_ROOM_CAMERAS} cameras can be monitored here at once.
            </p>
            {canManageCameras && (
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={onOpenMapSourcesModal}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-purple-600 px-4 text-xs font-bold text-white transition hover:bg-purple-500"
                >
                  <Sliders className="h-4 w-4" />
                  Map OBS Sources
                </button>
                <button
                  type="button"
                  onClick={onOpenCamerasTab}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                >
                  <Plus className="h-4 w-4" />
                  Add Cameras
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className={`grid gap-3 ${resolveSixCamGridClass(visibleCameras.length)}`}>
            {visibleCameras.map((cam, idx) => {
              const inProgram = isCameraInProgram(cam, profile, obsConnected);
              const online = isCameraConnected(cam, profile, obsConnected);
              const slotIndex = selectedCameraIds.indexOf(cam.cameraId);
              const isSelected = slotIndex >= 0;
              const isMuted = Boolean(
                cam.obsInputMuted ?? cam.audioMuted ?? cam.telemetry?.audioMuted
              );
              const isSwitching = switchingKey === `cam:${cam.cameraId}`;
              const isReconnecting = reconnectingCamId === cam.cameraId;
              const tileVdoUrl = resolveCameraLiveWebUrl(cam);
              const snap = previewSnapshots[cam.cameraId];
              const previewErr = previewErrors[cam.cameraId];

              const obsTransform =
                obsTransformLookup.get(cam.obsInputName || '') ||
                obsTransformLookup.get(cam.obsSceneName || '') ||
                obsTransformLookup.get(cam.name || '') ||
                null;
              const frameInfo = detectedContentMap[cam.cameraId] || null;
              const oriSummary = resolveCameraOrientationSummary({
                telemetry: cam.telemetry,
                obsTransform,
                frameContent: frameInfo,
              });

              const effectiveFit = autoFitEnabled
                ? normalizePreviewFit(cam.previewFit || 'contain')
                : 'cover';
              const tileRot = parseOrientationDegrees(cam.orientationMode);
              const mediaStyles = getPreviewMediaStyles({
                rotationDeg: tileRot,
                previewFit: effectiveFit,
                isPortraitContent: oriSummary.isPortraitFeed,
                contentAspectRatio: frameInfo?.aspectRatio,
                skipRotation: !tileVdoUrl,
              });
              const signalBars = resolveSignalStrength(cam, online);
              const aspectBadge = resolveAspectLabel(oriSummary, cam);

              const borderClasses = isSelected
                ? 'border-purple-500 ring-2 ring-purple-500/30 shadow-[0_0_22px_rgba(147,51,234,0.12)]'
                : inProgram
                  ? 'border-red-500/80 shadow-[0_0_18px_rgba(239,68,68,0.10)]'
                  : online
                    ? 'border-emerald-500/30 hover:border-emerald-400/70'
                    : 'border-slate-800 hover:border-slate-600';

              return (
                <article
                  key={cam.cameraId}
                  className={`group min-w-0 overflow-hidden rounded-xl border bg-[#080D16] transition-all duration-200 ${borderClasses} ${resolveTileSpanClass(visibleCameras.length, idx)}`}
                >
                  {/* Preview surface */}
                  <button
                    type="button"
                    disabled={isSwitching}
                    onClick={() => onToggleSelectCamera(cam)}
                    aria-label={`Select CAM ${cam.cameraNumber} ${cam.label || cam.name}`}
                    className="relative block aspect-video w-full overflow-hidden bg-black text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-purple-400"
                  >
                    {tileVdoUrl ? (
                      <iframe
                        key={`tile:${cam.cameraId}:${tileVdoUrl}`}
                        title={`CAM ${cam.cameraNumber} ${cam.label || cam.name}`}
                        src={tileVdoUrl}
                        allow="autoplay; fullscreen; encrypted-media"
                        style={mediaStyles.transform !== 'none' ? { transform: mediaStyles.transform, transformOrigin: 'center center' } : undefined}
                        className="relative z-[1] h-full w-full border-0 bg-black pointer-events-none"
                      />
                    ) : snap ? (
                      <img
                        src={snap.imageData}
                        alt={`CAM ${cam.cameraNumber} ${cam.label || cam.name}`}
                        onLoad={(e) => {
                          if (!onFrameContentDetected) return;
                          const info = detectFrameActiveContentOrientation(e.currentTarget);
                          if (info) onFrameContentDetected(cam.cameraId, info);
                        }}
                        className={`relative z-[1] h-full w-full bg-black ${mediaStyles.objectClass}`}
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[radial-gradient(ellipse_at_center,_#172033_0%,_#080D16_70%)] p-4 text-center">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-500">
                          <Video className="h-5 w-5" />
                        </div>
                        <span className="max-w-full truncate text-xs font-semibold text-slate-300">
                          {cam.label || cam.name}
                        </span>
                        <span className="max-w-full truncate text-[10px] text-slate-500">
                          {previewErr ? 'Preview unavailable' : obsConnected ? cam.obsInputName || 'Waiting for frame' : 'OBS disconnected'}
                        </span>
                      </div>
                    )}

                    {/* Top status overlay */}
                    <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 bg-gradient-to-b from-black/90 via-black/45 to-transparent p-2.5">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className={`h-2 w-2 shrink-0 rounded-full ${cam.status === 'ERROR' ? 'bg-red-500' : online ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-bold text-white">
                            CAM {cam.cameraNumber} · {cam.label || cam.name}
                          </p>
                          <p className="mt-0.5 text-[9px] font-medium text-slate-300/80">
                            {resolveSourceShortLabel(cam)}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-1">
                        {isSelected && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-purple-300/30 bg-purple-600 px-2 py-1 text-[9px] font-extrabold text-white shadow">
                            <Check className="h-3 w-3" />
                            PREVIEW {slotIndex + 1}
                          </span>
                        )}
                        <span className={`rounded-md px-2 py-1 text-[9px] font-extrabold tracking-wider ${
                          inProgram
                            ? 'bg-red-600 text-white'
                            : online
                              ? 'border border-emerald-300/20 bg-emerald-500/15 text-emerald-300'
                              : 'border border-slate-600 bg-slate-800/90 text-slate-300'
                        }`}>
                          {inProgram ? 'ON AIR' : online ? 'CONNECTED' : cam.status}
                        </span>
                      </div>
                    </div>

                    {/* Bottom telemetry */}
                    <div className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-between gap-2 bg-gradient-to-t from-black/90 via-black/45 to-transparent px-2.5 pb-2.5 pt-6">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="inline-flex h-6 items-center gap-1.5 rounded-md border border-white/10 bg-black/60 px-2">
                          <SignalBars bars={signalBars} />
                          <span className="text-[9px] font-semibold text-slate-200">Signal</span>
                        </span>
                        {cam.telemetry?.fpsActual && (
                          <span className="rounded-md border border-white/10 bg-black/60 px-2 py-1 font-mono text-[9px] font-semibold text-slate-200">
                            {Math.round(cam.telemetry.fpsActual)} FPS
                          </span>
                        )}
                      </div>
                      <span className="rounded-md border border-white/10 bg-black/60 px-2 py-1 font-mono text-[9px] font-bold text-slate-200">
                        {aspectBadge}
                      </span>
                    </div>
                  </button>

                  {/* Camera controls */}
                  <div className="border-t border-slate-800 bg-[#0E1522] p-2.5">
                    <div className="mb-2 flex min-w-0 items-center justify-between gap-2">
                      <span className="truncate text-[10px] font-semibold text-slate-400">
                        {isSelected ? `Staged in preview · Slot ${slotIndex + 1}` : inProgram ? 'Currently on program' : 'Available source'}
                      </span>
                      {isMuted && (
                        <span className="inline-flex shrink-0 items-center gap-1 text-[9px] font-bold text-red-300">
                          <MicOff className="h-3 w-3" /> MUTED
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={mutingCamId === cam.cameraId}
                          onClick={() => void onToggleAudio(cam)}
                          title={isMuted ? 'Unmute microphone' : 'Mute microphone'}
                          aria-label={isMuted ? `Unmute CAM ${cam.cameraNumber}` : `Mute CAM ${cam.cameraNumber}`}
                          className={`flex h-8 w-8 items-center justify-center rounded-lg border transition disabled:opacity-40 ${
                            isMuted
                              ? 'border-red-500/40 bg-red-500/10 text-red-300 hover:bg-red-500/20'
                              : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500 hover:text-white'
                          }`}
                        >
                          {isMuted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                        </button>

                        <button
                          type="button"
                          disabled={isReconnecting}
                          onClick={() => void onReconnectCamera(cam)}
                          title="Reconnect camera source"
                          aria-label={`Reconnect CAM ${cam.cameraNumber}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 transition hover:border-slate-500 hover:text-white disabled:opacity-40"
                        >
                          {isReconnecting ? <RefreshCw className="h-3.5 w-3.5 animate-spin text-purple-300" /> : <PlugZap className="h-3.5 w-3.5" />}
                        </button>

                        <button
                          type="button"
                          onClick={() => setFullscreenCamId(cam.cameraId)}
                          title="Open fullscreen preview"
                          aria-label={`Fullscreen CAM ${cam.cameraNumber}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 transition hover:border-slate-500 hover:text-white"
                        >
                          <Maximize2 className="h-3.5 w-3.5" />
                        </button>

                        {cam.sourceType === 'mediamtx' ? (
                          <button
                            type="button"
                            onClick={() => onOpenLarixWizard ? onOpenLarixWizard(cam) : onOpenQrWizard(cam)}
                            title="Open Larix setup"
                            aria-label={`Larix setup for CAM ${cam.cameraNumber}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-orange-500/20 bg-orange-500/[0.06] text-orange-300 transition hover:border-orange-400/60 hover:bg-orange-500/10"
                          >
                            <Wifi className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOpenQrWizard(cam)}
                            title="Open smartphone QR setup"
                            aria-label={`QR setup for CAM ${cam.cameraNumber}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 transition hover:border-slate-500 hover:text-white"
                          >
                            <QrCode className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={!obsConnected || isSwitching}
                        onClick={() => void onCutCameraLive(cam)}
                        className={`inline-flex min-h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg px-3 text-[10px] font-extrabold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                          inProgram
                            ? 'border border-red-500/40 bg-red-600/15 text-red-300'
                            : 'bg-purple-600 text-white shadow-md shadow-purple-950/20 hover:bg-purple-500'
                        }`}
                      >
                        <Radio className="h-3 w-3" />
                        {isSwitching ? 'Switching…' : inProgram ? 'ON AIR' : 'CUT LIVE'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Fullscreen camera monitor */}
      {fullscreenCam && (
        <div className="fixed inset-0 z-[100] flex flex-col bg-black/95 p-3 backdrop-blur-sm sm:p-5">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div className="flex min-w-0 items-center gap-3 text-white">
              <span className="shrink-0 rounded-lg bg-purple-600 px-2.5 py-1.5 font-mono text-[10px] font-extrabold">
                CAM {fullscreenCam.cameraNumber}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">
                  {fullscreenCam.label || fullscreenCam.name}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-400">
                  {resolveSourceShortLabel(fullscreenCam)} · Fullscreen monitor
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setFullscreenCamId(null)}
              aria-label="Close fullscreen camera view"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex min-h-0 flex-1 items-center justify-center py-4">
            <div className="aspect-video w-full max-w-7xl overflow-hidden rounded-xl border border-white/10 bg-black shadow-2xl">
              {resolveCameraLiveWebUrl(fullscreenCam) ? (
                <iframe
                  key={`fs:${fullscreenCam.cameraId}:${resolveCameraLiveWebUrl(fullscreenCam)}`}
                  title={fullscreenCam.label || fullscreenCam.name}
                  src={resolveCameraLiveWebUrl(fullscreenCam)}
                  allow="autoplay; fullscreen; encrypted-media"
                  className="h-full w-full border-0"
                />
              ) : previewSnapshots[fullscreenCam.cameraId] ? (
                <img
                  src={previewSnapshots[fullscreenCam.cameraId].imageData}
                  alt={fullscreenCam.label || fullscreenCam.name}
                  className="h-full w-full bg-black object-contain"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-slate-400">
                  <Video className="h-8 w-8 text-slate-600" />
                  <span className="text-sm">Waiting for live feed…</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
