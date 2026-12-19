import {
  Check,
  Columns2,
  Grid2X2,
  LayoutGrid,
  PictureInPicture2,
  RefreshCw,
  Square,
  Unplug,
  Zap,
} from 'lucide-react';
import type { LiveStreamData } from '../../types/index.ts';
import type {
  BroadcastCameraData,
  ObsAudioMeterSnapshot,
  ObsControllerProfileData,
  ObsStudioMatchSummary,
} from '../../types/obs.ts';
import { ObsAudioPeakMeter } from './ObsAudioPeakMeter.tsx';
import {
  getLayoutSlotCount,
  LAYOUT_METADATA,
  MAX_CONTROL_ROOM_CAMERAS,
  type ObsLayoutType,
} from '../../utils/obsLayoutGeometry.ts';

interface ControlRoomRightPanelProps {
  cameras: BroadcastCameraData[];
  profile: ObsControllerProfileData;
  matchStream: LiveStreamData | ObsStudioMatchSummary | null;
  obsConnected: boolean;
  canManageCameras: boolean;
  stagedLayoutType: ObsLayoutType;
  stagedCameraIds: string[];
  stagedMainCameraId: string;
  applyingLayout: boolean;
  transitioningMode: 'cut' | 'fade' | null;
  refreshingCams: boolean;
  disconnectingAll: boolean;
  onSelectLayoutType: (layout: ObsLayoutType) => void;
  onSlotClick: (slotIdx: number, cameraId?: string) => void;
  onApplyToLive: () => void;
  onCutInstant: () => void;
  onFadeTransition: () => void;
  onRefreshCams: () => void;
  onDisconnectAll: () => void;
  audioMeter?: ObsAudioMeterSnapshot | null;
  selectingAudioInput?: boolean;
  togglingAudioMute?: boolean;
  onSelectPrimaryAudioInput?: (inputName: string) => void;
  onTogglePrimaryAudioMute?: (inputName: string, nextMuted: boolean) => void;
}

const ACTIVE_LAYOUT_OPTIONS: ObsLayoutType[] = [
  'SINGLE',
  'SPLIT_2_H',
  'PIP',
  'SPLIT_3',
  'GRID_4',
  'GRID_5',
  'GRID_6',
  'GRID_8',
  'MAIN_PLUS_SECONDARY',
  'DYNAMIC_GRID',
  'SPORT_BROADCAST',
];

const QUICK_LAYOUTS: Array<{
  type: ObsLayoutType;
  label: string;
  minCams: number;
  icon: typeof Square;
}> = [
  { type: 'SINGLE', label: 'Single', minCams: 1, icon: Square },
  { type: 'SPLIT_2_H', label: 'Split (2)', minCams: 2, icon: Columns2 },
  { type: 'PIP', label: 'PiP', minCams: 2, icon: PictureInPicture2 },
  { type: 'SPLIT_3', label: 'Triple (3)', minCams: 3, icon: LayoutGrid },
  { type: 'GRID_4', label: 'Quad (4)', minCams: 4, icon: Grid2X2 },
  { type: 'GRID_5', label: '5-Cam', minCams: 5, icon: LayoutGrid },
  { type: 'GRID_6', label: '6-Cam', minCams: 6, icon: LayoutGrid },
  { type: 'GRID_8', label: '8-Cam', minCams: 8, icon: LayoutGrid },
];

export function ControlRoomRightPanel({
  cameras,
  profile,
  matchStream,
  obsConnected,
  canManageCameras,
  stagedLayoutType,
  stagedCameraIds,
  stagedMainCameraId,
  applyingLayout,
  transitioningMode,
  refreshingCams,
  disconnectingAll,
  onSelectLayoutType,
  onSlotClick,
  onApplyToLive,
  onCutInstant,
  onFadeTransition,
  onRefreshCams,
  onDisconnectAll,
  audioMeter,
  selectingAudioInput = false,
  togglingAudioMute = false,
  onSelectPrimaryAudioInput,
  onTogglePrimaryAudioMute,
}: ControlRoomRightPanelProps) {
  const enabledCount = Math.min(
    MAX_CONTROL_ROOM_CAMERAS,
    cameras.filter((c) => c.enabled).length
  );
  const slotCount = getLayoutSlotCount(stagedLayoutType, Math.max(1, stagedCameraIds.length));
  const cameraMap = new Map(cameras.map((c) => [c.cameraId, c]));

  // Derive honest Broadcast Output telemetry (never hardcoded!)
  const fps = obsConnected && profile.obsStats ? Math.round(profile.obsStats.activeFps) : 0;
  const skipped =
    obsConnected && profile.obsStats ? profile.obsStats.outputSkippedFrames : 0;
  const isLiveStreamActive = Boolean(obsConnected && profile.obsStreamActive);

  let healthLabel = 'Offline';
  let healthClass = 'bg-slate-800 text-slate-300';
  let healthBars = 0;

  if (obsConnected) {
    if (!isLiveStreamActive) {
      healthLabel = 'Standby';
      healthClass = 'bg-sky-500/20 text-sky-300';
      healthBars = 3;
    } else if (skipped > 25) {
      healthLabel = 'Degraded';
      healthClass = 'bg-red-500/20 text-red-300';
      healthBars = 1;
    } else if (skipped > 5) {
      healthLabel = 'Fair';
      healthClass = 'bg-amber-500/20 text-amber-300';
      healthBars = 2;
    } else {
      healthLabel = 'Healthy';
      healthClass = 'bg-emerald-500/20 text-emerald-300';
      healthBars = 4;
    }
  }

  const outputProviderLabel =
    matchStream?.activeStreamingProvider === 'mediamtx'
      ? 'MediaMTX Live'
      : 'YouTube Live';

  return (
    <aside className="space-y-3 text-slate-100">
      {/* Layout composer */}
      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0B101B] shadow-[0_12px_35px_rgba(0,0,0,0.18)]">
        <div className="flex items-center justify-between gap-3 border-b border-slate-800/80 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-violet-300">
              <LayoutGrid className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h3 className="text-xs font-bold tracking-wide text-white">Layout Composer</h3>
              <p className="mt-0.5 text-[10px] text-slate-500">Build your next camera arrangement</p>
            </div>
          </div>
          <span className="shrink-0 rounded-md border border-slate-700/80 bg-slate-900/80 px-2 py-1 font-mono text-[10px] text-slate-400">
            {stagedCameraIds.length}/{enabledCount} CAMS
          </span>
        </div>

        <div className="space-y-3 p-3.5">
          <div>
            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              Staged layout
            </label>
            <select
              aria-label="Active staged layout"
              value={stagedLayoutType}
              onChange={(e) => onSelectLayoutType(e.target.value as ObsLayoutType)}
              className="h-10 w-full rounded-xl border border-slate-700/80 bg-[#121A29] px-3 text-xs font-semibold text-white outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/15"
            >
              {ACTIVE_LAYOUT_OPTIONS.map((opt) => {
                const meta = LAYOUT_METADATA[opt];
                const disabled = opt !== 'SINGLE' && enabledCount < meta.minCameras;
                return (
                  <option key={opt} value={opt} disabled={disabled}>
                    {meta.label}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              Camera slots
            </span>
            <span className="text-[10px] text-slate-500">Select a slot to change its primary camera</span>
          </div>

          <div
            className={`grid gap-2 ${
              slotCount === 1
                ? 'grid-cols-1'
                : slotCount >= 7
                  ? 'grid-cols-4'
                  : slotCount === 3 || slotCount === 6
                    ? 'grid-cols-3'
                    : 'grid-cols-2'
            }`}
          >
            {Array.from({ length: slotCount }, (_, idx) => {
              const camId = stagedCameraIds[idx];
              const cam = camId ? cameraMap.get(camId) : null;
              const isMain = Boolean(camId && (stagedMainCameraId === camId || idx === 0));
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSlotClick(idx, camId)}
                  title={cam ? `CAM ${cam.cameraNumber} (${cam.label || cam.name}) — click to set Primary` : `Slot ${idx + 1} empty`}
                  className={`group relative flex min-h-[58px] flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border px-1.5 py-2 transition-all focus:outline-none focus:ring-2 focus:ring-violet-400/50 ${
                    cam
                      ? isMain
                        ? 'border-violet-400/80 bg-violet-500/15 text-white shadow-[inset_0_0_0_1px_rgba(167,139,250,0.12)]'
                        : 'border-violet-500/30 bg-violet-950/30 text-violet-100 hover:border-violet-400/70 hover:bg-violet-500/10'
                      : 'border-dashed border-slate-700 bg-[#101725] text-slate-500 hover:border-slate-500 hover:bg-slate-800/60'
                  }`}
                >
                  {cam ? (
                    <>
                      <span className="font-mono text-[11px] font-bold tracking-wide">CAM {cam.cameraNumber}</span>
                      <span className="max-w-full truncate text-[9px] text-slate-400">
                        {isMain ? 'PRIMARY' : cam.label || cam.name}
                      </span>
                      {isMain && <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-violet-300 shadow-[0_0_7px_rgba(196,181,253,0.8)]" />}
                    </>
                  ) : (
                    <>
                      <span className="text-xs font-semibold">{idx + 1}</span>
                      <span className="text-[9px] uppercase tracking-wider">Empty slot</span>
                    </>
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!obsConnected || stagedCameraIds.length === 0 || applyingLayout}
            onClick={onApplyToLive}
            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-3 text-xs font-bold text-white shadow-lg shadow-violet-950/30 transition hover:from-violet-500 hover:to-indigo-500 focus:outline-none focus:ring-2 focus:ring-violet-400/60 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {applyingLayout ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Check className="h-3.5 w-3.5" />
            )}
            <span>{applyingLayout ? 'Applying layout to OBS…' : 'Apply Layout to Live'}</span>
          </button>
        </div>

        {/* Real OBS output telemetry */}
        <div className="border-t border-slate-800/80 bg-[#090E18] px-3.5 py-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">Broadcast output</span>
            <span className={`rounded-md px-2 py-1 text-[9px] font-bold uppercase tracking-wider ${healthClass}`}>
              {healthLabel}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-slate-800/80 bg-[#101725] px-2.5 py-2">
              <p className="text-[9px] font-medium text-slate-500">Destination</p>
              <p className="mt-1 truncate text-[10px] font-semibold text-slate-200">{outputProviderLabel}</p>
            </div>
            <div className="rounded-lg border border-slate-800/80 bg-[#101725] px-2.5 py-2">
              <p className="text-[9px] font-medium text-slate-500">Frame rate</p>
              <p className="mt-1 font-mono text-[11px] font-bold tabular-nums text-slate-200">
                {obsConnected && fps > 0 ? `${fps} FPS` : '—'}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800/80 bg-[#101725] px-2.5 py-2">
              <p className="text-[9px] font-medium text-slate-500">Skipped</p>
              <p className={`mt-1 font-mono text-[11px] font-bold tabular-nums ${skipped > 5 ? 'text-amber-300' : 'text-slate-200'}`}>
                {obsConnected ? skipped : '—'}
              </p>
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 text-[10px]">
            <span className="inline-flex items-center gap-1.5 text-slate-400">
              <span className={`h-1.5 w-1.5 rounded-full ${isLiveStreamActive ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.7)]' : obsConnected ? 'bg-amber-400' : 'bg-slate-600'}`} />
              {isLiveStreamActive ? 'Stream is broadcasting' : obsConnected ? 'OBS connected · stream idle' : 'OBS is disconnected'}
            </span>
            <span className="flex h-3 items-end gap-[2px]" aria-label={`${healthBars} of 4 health bars`}>
              {[1, 2, 3, 4].map((lvl) => (
                <span
                  key={lvl}
                  className={`w-[3px] rounded-[1px] ${
                    lvl === 1 ? 'h-1' : lvl === 2 ? 'h-1.5' : lvl === 3 ? 'h-2.5' : 'h-3'
                  } ${healthBars >= lvl ? 'bg-emerald-400' : 'bg-slate-700'}`}
                />
              ))}
            </span>
          </div>
        </div>
      </section>

      {/* Quick layout presets */}
      <section className="rounded-2xl border border-slate-800 bg-[#0B101B] p-3.5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-white">Quick Layouts</h3>
            <p className="mt-0.5 text-[10px] text-slate-500">One-tap camera presets</p>
          </div>
          <span className="rounded-md bg-slate-800/70 px-2 py-1 text-[9px] font-semibold text-slate-400">PRESETS</span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {QUICK_LAYOUTS.map((ql) => {
            const Icon = ql.icon;
            const active = stagedLayoutType === ql.type;
            const disabled = ql.minCams > enabledCount;
            return (
              <button
                key={ql.type}
                type="button"
                disabled={disabled}
                onClick={() => onSelectLayoutType(ql.type)}
                title={disabled ? `Requires ${ql.minCams} enabled cameras` : `Stage ${ql.label} layout`}
                className={`flex min-h-[62px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl border px-1 py-2 text-[9px] font-semibold transition focus:outline-none focus:ring-2 focus:ring-violet-400/50 disabled:cursor-not-allowed disabled:opacity-30 ${
                  active
                    ? 'border-violet-400/70 bg-violet-500/15 text-white shadow-[inset_0_0_0_1px_rgba(167,139,250,0.1)]'
                    : 'border-slate-800 bg-[#101725] text-slate-400 hover:border-slate-600 hover:text-slate-200'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-violet-300' : 'text-slate-500'}`} />
                <span className="max-w-full truncate">{ql.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Audio controls */}
      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0B101B]">
        <div className="flex items-center gap-2 border-b border-slate-800/80 px-3.5 py-2.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          <h3 className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-300">Audio monitoring</h3>
        </div>
        <div className="p-2.5">
          <ObsAudioPeakMeter
            audioMeter={audioMeter || profile.audioMeter || null}
            obsConnected={obsConnected}
            primaryAudioInput={profile.primaryAudioInput || ''}
            availableAudioInputs={
              audioMeter?.availableAudioInputs ||
              (profile.obsInputs || []).map((i) => i.inputName)
            }
            theme="dark"
            compact
            selectingInput={selectingAudioInput}
            togglingMute={togglingAudioMute}
            onSelectPrimaryInput={onSelectPrimaryAudioInput}
            onToggleMute={onTogglePrimaryAudioMute}
          />
        </div>
      </section>

      {/* Operator actions */}
      <section className="rounded-2xl border border-slate-800 bg-[#0B101B] p-3.5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-white">Operator Actions</h3>
            <p className="mt-0.5 text-[10px] text-slate-500">Live production controls</p>
          </div>
          <Zap className="h-4 w-4 text-slate-500" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!obsConnected || stagedCameraIds.length === 0 || transitioningMode !== null}
            onClick={onCutInstant}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#121A29] px-2 py-2 text-[10px] font-semibold text-slate-200 transition hover:border-amber-500/60 hover:bg-amber-500/5 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Zap className="h-3.5 w-3.5 text-amber-400" />
            <span>{transitioningMode === 'cut' ? 'Cutting…' : 'Cut · Instant'}</span>
          </button>

          <button
            type="button"
            disabled={!obsConnected || stagedCameraIds.length === 0 || transitioningMode !== null}
            onClick={onFadeTransition}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#121A29] px-2 py-2 text-[10px] font-semibold text-slate-200 transition hover:border-violet-500/60 hover:bg-violet-500/5 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Columns2 className="h-3.5 w-3.5 text-violet-300" />
            <span>{transitioningMode === 'fade' ? 'Fading…' : 'Fade · 0.5s'}</span>
          </button>

          <button
            type="button"
            disabled={refreshingCams}
            onClick={onRefreshCams}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#121A29] px-2 py-2 text-[10px] font-semibold text-slate-200 transition hover:border-emerald-500/60 hover:bg-emerald-500/5 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-emerald-400 ${refreshingCams ? 'animate-spin' : ''}`} />
            <span>{refreshingCams ? 'Refreshing…' : 'Refresh Cameras'}</span>
          </button>

          <button
            type="button"
            disabled={!canManageCameras || disconnectingAll || cameras.length === 0}
            onClick={onDisconnectAll}
            title={canManageCameras ? 'Disconnect all active cameras' : 'Requires Manage Cameras permission'}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#121A29] px-2 py-2 text-[10px] font-semibold text-slate-200 transition hover:border-red-500/60 hover:bg-red-500/5 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Unplug className="h-3.5 w-3.5 text-red-400" />
            <span>{disconnectingAll ? 'Disconnecting…' : 'Disconnect All'}</span>
          </button>
        </div>
      </section>
    </aside>
  );
}
