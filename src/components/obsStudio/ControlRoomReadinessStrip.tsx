
import { useEffect } from 'react';
import {
  Activity,
  AudioLines,
  Camera,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Keyboard,
  Mic,
  Radio,
  SlidersHorizontal,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import type { ObsAudioMeterSnapshot } from '../../types/obs.ts';

interface ControlRoomReadinessStripProps {
  obsConnected: boolean;
  bridgeOnline: boolean;
  onlineCameraCount: number;
  totalCameraCount: number;
  audioMeter?: ObsAudioMeterSnapshot | null;
  streamTargetReady: boolean;
  streamTargetLabel: string;
  hotkeysEnabled: boolean;
  onToggleHotkeys: () => void;
  shortcutsHelpOpen: boolean;
  onToggleShortcutsHelp: () => void;
  quickScorerOpen: boolean;
  onToggleQuickScorer: () => void;
  canQuickScore: boolean;
  onJumpToSettings: () => void;
  onJumpToCameras: () => void;
  onJumpToWorkflow: () => void;
}

function getAudioReadiness(meter?: ObsAudioMeterSnapshot | null) {
  if (!meter || !meter.primaryInputName) {
    return {
      ok: false,
      label: 'No Input',
      toneClass: 'text-slate-400',
      dotClass: 'bg-slate-500',
      status: 'Unavailable',
    };
  }

  if (meter.muted) {
    return {
      ok: false,
      label: `${meter.primaryInputName} · Muted`,
      toneClass: 'text-amber-300',
      dotClass: 'bg-amber-400',
      status: 'Muted',
    };
  }

  const db = Number.isFinite(meter.peakDb)
    ? Math.round(meter.peakDb)
    : -60;

  if (db > -3) {
    return {
      ok: false,
      label: `${db} dB Peaking`,
      toneClass: 'text-red-300',
      dotClass: 'bg-red-500 animate-pulse',
      status: 'Peaking',
    };
  }

  if (db < -42) {
    return {
      ok: false,
      label: `${db} dB Low`,
      toneClass: 'text-amber-300',
      dotClass: 'bg-amber-400',
      status: 'Low Level',
    };
  }

  return {
    ok: true,
    label: `${db} dB Optimal`,
    toneClass: 'text-emerald-300',
    dotClass: 'bg-emerald-400',
    status: 'Optimal',
  };
}

export function ControlRoomReadinessStrip({
  obsConnected,
  bridgeOnline,
  onlineCameraCount,
  totalCameraCount,
  audioMeter,
  streamTargetReady,
  streamTargetLabel,
  hotkeysEnabled,
  onToggleHotkeys,
  shortcutsHelpOpen,
  onToggleShortcutsHelp,
  quickScorerOpen,
  onToggleQuickScorer,
  canQuickScore,
  onJumpToSettings,
  onJumpToCameras,
  onJumpToWorkflow,
}: ControlRoomReadinessStripProps) {
  const audioStatus = getAudioReadiness(audioMeter);
  const camsReady = onlineCameraCount > 0;

  const readinessItems = [
    {
      label: 'OBS Studio',
      value: obsConnected
        ? 'Connected'
        : bridgeOnline
          ? 'Bridge Ready'
          : 'Offline',
      detail: obsConnected
        ? 'Broadcast controller connected'
        : bridgeOnline
          ? 'Bridge available · OBS disconnected'
          : 'Connection unavailable',
      icon: Radio,
      ready: obsConnected,
      warning: !obsConnected && bridgeOnline,
      onClick: onJumpToSettings,
    },
    {
      label: 'Cameras',
      value: `${onlineCameraCount} / ${totalCameraCount}`,
      detail: camsReady
        ? 'Camera connections available'
        : 'No cameras connected',
      icon: Camera,
      ready: camsReady,
      warning: !camsReady,
      onClick: onJumpToCameras,
    },
    {
      label: 'Audio Input',
      value: audioStatus.status,
      detail: audioStatus.label,
      icon: Volume2,
      ready: audioStatus.ok,
      warning: !audioStatus.ok,
      onClick: undefined,
    },
    {
      label: 'Stream Destination',
      value: streamTargetReady ? 'Ready' : 'Not Configured',
      detail: streamTargetLabel,
      icon: Radio,
      ready: streamTargetReady,
      warning: !streamTargetReady,
      onClick: onJumpToWorkflow,
    },
  ];

  const readyCount = readinessItems.filter((item) => item.ready).length;

  useEffect(() => {
    if (!shortcutsHelpOpen) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onToggleShortcutsHelp();
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shortcutsHelpOpen, onToggleShortcutsHelp]);

  return (
    <>
      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0B101B] shadow-xl shadow-black/10">

        {/* Readiness heading */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
              <Activity className="h-4 w-4" />
            </div>

            <div>
              <h3 className="text-sm font-bold text-white">
                Broadcast System Health
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Monitor your connections before going live
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2">
            <span
              className={`h-2 w-2 rounded-full ${
                readyCount === readinessItems.length
                  ? 'bg-emerald-400'
                  : 'bg-amber-400'
              }`}
            />
            <span className="text-[11px] font-semibold text-slate-300">
              {readyCount}/{readinessItems.length} Checks Ready
            </span>
          </div>
        </div>

        {/* Readiness cards */}
        <div className="grid grid-cols-1 gap-2.5 p-3 sm:grid-cols-2 sm:p-4 xl:grid-cols-4">
          {readinessItems.map((item) => {
            const Icon = item.icon;

            const statusColor = item.ready
              ? 'text-emerald-400'
              : item.warning
                ? 'text-amber-400'
                : 'text-slate-400';

            const statusBackground = item.ready
              ? 'border-emerald-500/20 bg-emerald-500/[0.07]'
              : item.warning
                ? 'border-amber-500/20 bg-amber-500/[0.06]'
                : 'border-slate-800 bg-slate-900/50';

            const content = (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div className={`flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800/80 ${statusColor}`}>
                    <Icon className="h-4 w-4" />
                  </div>

                  <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[9px] font-bold uppercase tracking-wider ${
                    item.ready
                      ? 'bg-emerald-500/10 text-emerald-300'
                      : item.warning
                        ? 'bg-amber-500/10 text-amber-300'
                        : 'bg-slate-800 text-slate-400'
                  }`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${
                      item.ready
                        ? 'bg-emerald-400'
                        : item.warning
                          ? 'bg-amber-400'
                          : 'bg-slate-500'
                    }`} />
                    {item.value}
                  </span>
                </div>

                <div className="mt-3 min-w-0">
                  <p className="text-xs font-bold text-slate-200">
                    {item.label}
                  </p>
                  <p className="mt-1 truncate text-[10px] text-slate-500" title={item.detail}>
                    {item.detail}
                  </p>
                </div>

                {item.onClick && (
                  <div className="absolute right-3 bottom-3 text-slate-600 transition group-hover:translate-x-0.5 group-hover:text-slate-300">
                    <ChevronRight className="h-3.5 w-3.5" />
                  </div>
                )}
              </>
            );

            return item.onClick ? (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                title={`Open ${item.label} settings`}
                className={`group relative min-w-0 rounded-xl border p-3 text-left transition-all duration-200 hover:border-slate-600 hover:bg-slate-800/70 focus:outline-none focus:ring-2 focus:ring-purple-500/40 ${statusBackground}`}
              >
                {content}
              </button>
            ) : (
              <div
                key={item.label}
                className={`relative min-w-0 rounded-xl border p-3 ${statusBackground}`}
                title={audioMeter?.primaryInputName
                  ? `Primary audio input: ${audioMeter.primaryInputName}`
                  : 'Audio peak meter telemetry'}
              >
                {content}
              </div>
            );
          })}
        </div>

        {/* Operator tools */}
        <div className="border-t border-slate-800/80 bg-[#090E18] px-3 py-3 sm:px-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 text-slate-400">
                <Zap className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-200">
                  Operator Tools
                </p>
                <p className="text-[10px] text-slate-500">
                  Shortcuts and live scoring controls
                </p>
              </div>
            </div>

            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">

              {/* Hotkeys */}
              <button
                type="button"
                onClick={onToggleHotkeys}
                aria-pressed={hotkeysEnabled}
                title="Toggle single-key broadcast shortcuts"
                className={`inline-flex min-h-9 flex-1 items-center justify-center gap-2 rounded-lg border px-3 text-[11px] font-semibold transition sm:flex-none ${
                  hotkeysEnabled
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                    : 'border-slate-700 bg-slate-800/60 text-slate-400 hover:border-slate-500 hover:text-slate-200'
                }`}
              >
                <Keyboard className="h-3.5 w-3.5" />
                Hotkeys
                <span className={`rounded px-1.5 py-0.5 text-[9px] ${
                  hotkeysEnabled
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-slate-700 text-slate-400'
                }`}>
                  {hotkeysEnabled ? 'ON' : 'OFF'}
                </span>
              </button>

              {/* Shortcuts */}
              <button
                type="button"
                onClick={onToggleShortcutsHelp}
                title="View Control Room keyboard shortcuts"
                className="inline-flex min-h-9 flex-1 items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800/60 px-3 text-[11px] font-semibold text-slate-300 transition hover:border-slate-500 hover:bg-slate-800 hover:text-white sm:flex-none"
              >
                <Keyboard className="h-3.5 w-3.5" />
                Shortcuts
                <kbd className="rounded border border-slate-700 bg-black/30 px-1.5 py-0.5 font-mono text-[10px] text-orange-300">
                  ?
                </kbd>
              </button>

              {/* Quick scorer */}
              {canQuickScore && (
                <button
                  type="button"
                  onClick={onToggleQuickScorer}
                  aria-pressed={quickScorerOpen}
                  className={`inline-flex min-h-9 w-full items-center justify-center gap-2 rounded-lg border px-4 text-[11px] font-bold transition sm:w-auto ${
                    quickScorerOpen
                      ? 'border-orange-400 bg-orange-600 text-white shadow-lg shadow-orange-950/30'
                      : 'border-orange-500/30 bg-orange-500/10 text-orange-300 hover:border-orange-400/60 hover:bg-orange-500/20 hover:text-white'
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  {quickScorerOpen ? 'Close Quick Scorer' : 'Quick Scorer'}
                  <kbd className="rounded bg-black/20 px-1.5 py-0.5 font-mono text-[10px]">
                    L
                  </kbd>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Keyboard shortcuts modal */}
      {shortcutsHelpOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Control Room Keyboard Shortcuts"
          onClick={(e) => {
            if (e.target === e.currentTarget) onToggleShortcutsHelp();
          }}
          className="fixed inset-0 z-[105] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-700 bg-[#0B101B] text-slate-100 shadow-2xl shadow-black/50">

            {/* Modal header */}
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-orange-500/20 bg-orange-500/10 text-orange-400">
                  <Keyboard className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Keyboard Shortcuts
                  </h3>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    Control your broadcast without leaving the console
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onToggleShortcutsHelp}
                aria-label="Close shortcuts guide"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 text-slate-400 transition hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal content */}
            <div className="space-y-4 p-5">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {[
                  { key: '1 – 6', desc: 'Switch saved or OBS scenes' },
                  { key: 'Space', desc: 'Trigger OBS scene transition' },
                  { key: 'M', desc: 'Mute / Unmute primary audio' },
                  { key: 'S', desc: 'Toggle scoreboard overlay' },
                  { key: 'L', desc: 'Open / Close Quick Live Scorer' },
                  { key: '⌘K / Ctrl+K', desc: 'Open Admin Command Palette' },
                  { key: '?', desc: 'Open this shortcuts reference' },
                ].map((row) => (
                  <div
                    key={row.key}
                    className="flex min-h-[58px] items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2.5"
                  >
                    <span className="min-w-0 text-xs text-slate-300">
                      {row.desc}
                    </span>
                    <kbd className="shrink-0 rounded-lg border border-slate-700 bg-[#151D2B] px-2.5 py-1.5 font-mono text-[11px] font-bold text-orange-300">
                      {row.key}
                    </kbd>
                  </div>
                ))}
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-blue-500/20 bg-blue-500/[0.06] p-3">
                <Mic className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
                <p className="text-[11px] leading-relaxed text-slate-400">
                  Single-key hotkeys automatically pause while typing inside any input.
                </p>
              </div>
            </div>

            {/* Modal footer */}
            <div className="flex items-center justify-between border-t border-slate-800 px-5 py-3">
              <span className="text-[10px] text-slate-500">
                Control Room · Keyboard Guide
              </span>
              <button
                type="button"
                onClick={onToggleShortcutsHelp}
                className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 hover:text-white"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
