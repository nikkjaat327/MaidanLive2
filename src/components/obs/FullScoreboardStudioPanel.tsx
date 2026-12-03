import { useState } from 'react';
import { Palette, RotateCcw, Sliders, Tv } from 'lucide-react';
import type { BroadcastOverlayConfig } from '../../types/index.ts';
import {
  AD_DESIGN_BOUNDS,
  CUSTOM_FONT_FAMILIES,
  DEFAULT_FULL_SCOREBOARD_DESIGN,
  DEFAULT_OVERLAY_CONFIG,
  FULL_SCOREBOARD_BOUNDS,
  FULL_SCOREBOARD_HERO_ARCHS,
  TIMEOUT_AD_POSITIONS,
  type CustomScoreboardFontFamily,
  type FullScoreboardDesignConfig,
  type FullScoreboardHeroArch,
  type SponsorAdAnimation,
  type SponsorAdTransition,
  type TimeoutAdPosition,
} from '../../utils/overlayConfig.ts';
import {
  SPONSOR_ANIMATION_OPTIONS,
  SPONSOR_TRANSITION_OPTIONS,
} from '../../utils/sponsorAnimation.ts';
import { FullScoreboardStyleSelector } from './FullScoreboardStyleSelector.tsx';

interface FullScoreboardStudioPanelProps {
  config: BroadcastOverlayConfig;
  onUpdate: (patch: Partial<BroadcastOverlayConfig>) => void | Promise<void>;
  matchSport?: string | null;
  disabled?: boolean;
  showHeaderToggle?: boolean;
  showStyleSelector?: boolean;
  compact?: boolean;
  subtitle?: string;
}

const POSITION_LABELS: Record<TimeoutAdPosition, string> = {
  center: 'Center',
  'top-left': 'Top Left',
  'top-center': 'Top Center',
  'top-right': 'Top Right',
  'bottom-left': 'Bot Left',
  'bottom-center': 'Bot Center',
  'bottom-right': 'Bot Right',
};

const HERO_ARCH_LABELS: Record<FullScoreboardHeroArch, string> = {
  auto: 'Preset Auto',
  classic_bar: 'Classic Bar',
  center_medallion: 'Medallion',
  split_towers: 'Split Towers',
  chamfer_versus: 'Chamfer HUD',
  heritage_plaque: 'Heritage Plaque',
};

const FONT_LABELS: Record<CustomScoreboardFontFamily, string> = {
  display: 'Display',
  sans: 'Clean Sans',
  mono: 'Tech Mono',
};

const FRAME_PRESETS: Array<{
  label: string;
  patch: Partial<BroadcastOverlayConfig>;
}> = [
  {
    label: '100% Fullscreen',
    patch: {
      fullScoreboardWidthPct: 100,
      fullScoreboardHeightPct: 100,
      fullScoreboardHeightPx: 0,
      fullScoreboardPosition: 'center',
      fullScoreboardScale: 1,
      fullScoreboardOffsetX: 0,
      fullScoreboardOffsetY: 0,
    },
  },
  {
    label: 'Compact 85×80%',
    patch: {
      fullScoreboardWidthPct: 85,
      fullScoreboardHeightPct: 80,
      fullScoreboardHeightPx: 0,
      fullScoreboardPosition: 'center',
      fullScoreboardScale: 1,
      fullScoreboardOffsetX: 0,
      fullScoreboardOffsetY: 0,
    },
  },
  {
    label: 'Overlay Card 70×65%',
    patch: {
      fullScoreboardWidthPct: 70,
      fullScoreboardHeightPct: 65,
      fullScoreboardHeightPx: 0,
      fullScoreboardPosition: 'center',
      fullScoreboardScale: 1,
      fullScoreboardOffsetX: 0,
      fullScoreboardOffsetY: 0,
    },
  },
  {
    label: 'Lower Deck 94×55%',
    patch: {
      fullScoreboardWidthPct: 94,
      fullScoreboardHeightPct: 55,
      fullScoreboardHeightPx: 0,
      fullScoreboardPosition: 'bottom-center',
      fullScoreboardScale: 1,
      fullScoreboardOffsetX: 0,
      fullScoreboardOffsetY: 0,
    },
  },
];

export function FullScoreboardStudioPanel({
  config,
  onUpdate,
  matchSport,
  disabled = false,
  showHeaderToggle = true,
  showStyleSelector = true,
  compact = false,
  subtitle,
}: FullScoreboardStudioPanelProps) {
  const [activeSubTab, setActiveSubTab] = useState<'all' | 'size' | 'design' | 'motion' | 'styles'>(
    'all'
  );

  const design = config.fullScoreboardDesign ?? DEFAULT_FULL_SCOREBOARD_DESIGN;

  function patchDesign(partial: Partial<FullScoreboardDesignConfig>) {
    void onUpdate({
      fullScoreboardDesign: {
        ...design,
        ...partial,
      },
    });
  }

  function resetAll() {
    void onUpdate({
      fullScoreboardWidthPct: DEFAULT_OVERLAY_CONFIG.fullScoreboardWidthPct,
      fullScoreboardHeightPct: DEFAULT_OVERLAY_CONFIG.fullScoreboardHeightPct,
      fullScoreboardHeightPx: DEFAULT_OVERLAY_CONFIG.fullScoreboardHeightPx,
      fullScoreboardPosition: DEFAULT_OVERLAY_CONFIG.fullScoreboardPosition,
      fullScoreboardScale: DEFAULT_OVERLAY_CONFIG.fullScoreboardScale,
      fullScoreboardOffsetX: DEFAULT_OVERLAY_CONFIG.fullScoreboardOffsetX,
      fullScoreboardOffsetY: DEFAULT_OVERLAY_CONFIG.fullScoreboardOffsetY,
      fullScoreboardAnimation: DEFAULT_OVERLAY_CONFIG.fullScoreboardAnimation,
      fullScoreboardTransition: DEFAULT_OVERLAY_CONFIG.fullScoreboardTransition,
      fullScoreboardTransitionMs: DEFAULT_OVERLAY_CONFIG.fullScoreboardTransitionMs,
      fullScoreboardDesign: { ...DEFAULT_FULL_SCOREBOARD_DESIGN },
    });
  }

  const showSize = activeSubTab === 'all' || activeSubTab === 'size';
  const showDesign = activeSubTab === 'all' || activeSubTab === 'design';
  const showMotion = activeSubTab === 'all' || activeSubTab === 'motion';
  const showStyles = showStyleSelector && (activeSubTab === 'all' || activeSubTab === 'styles');

  return (
    <div className="space-y-4">
      {showHeaderToggle && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 min-w-0">
            <Tv className="w-4 h-4 text-sky-400 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-bold text-white truncate">
                Full Scoreboard Size, Design &amp; Animation Studio
              </h3>
              <p className="text-[11px] text-slate-400 truncate">
                {subtitle ||
                  'Height, width, position, 20 sport layouts, custom colors, hero style & animations'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={disabled}
              onClick={resetAll}
              title="Reset Full Scoreboard size, design & animation"
              className="min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold border border-slate-700 bg-slate-900 text-slate-300 hover:text-white inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() =>
                void onUpdate({
                  fullScoreboardVisible: !config.fullScoreboardVisible,
                  ...(config.fullScoreboardVisible
                    ? {}
                    : { timeoutFullscreenSponsorAdActive: false }),
                })
              }
              className={`min-h-[32px] px-3 rounded-lg text-[11px] font-extrabold uppercase tracking-wider border ${
                config.fullScoreboardVisible
                  ? 'bg-sky-500 border-sky-400 text-slate-950'
                  : 'bg-slate-900 border-sky-500/40 text-sky-300 hover:bg-slate-800'
              }`}
            >
              {config.fullScoreboardVisible ? 'Live ON' : 'Go Live'}
            </button>
          </div>
        </div>
      )}

      {compact && (
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'size', label: 'Size & Pos' },
                { id: 'design', label: 'Design' },
                { id: 'motion', label: 'Animation' },
                ...(showStyleSelector ? [{ id: 'styles' as const, label: '20 Themes' }] : []),
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveSubTab(t.id)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                  activeSubTab === t.id
                    ? 'bg-sky-500 border-sky-400 text-slate-950'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          {!showHeaderToggle && (
            <button
              type="button"
              disabled={disabled}
              onClick={resetAll}
              className="px-2 py-1 rounded-lg text-[10px] font-semibold border border-slate-700 bg-slate-900 text-slate-300 hover:text-white inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      )}

      {showSize && (
        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-sky-300">
              <Sliders className="w-3.5 h-3.5" />
              <span>Dimensions, Position, Scale &amp; Offset</span>
            </span>
            <div className="flex flex-wrap gap-1">
              {FRAME_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  disabled={disabled}
                  onClick={() => void onUpdate(preset.patch)}
                  className="px-2 py-1 rounded-md text-[10px] font-semibold border border-slate-700 bg-slate-900 text-slate-300 hover:border-sky-500 hover:text-white"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="font-semibold text-slate-300">Width %</span>
                <span className="font-mono text-sky-300">{config.fullScoreboardWidthPct}%</span>
              </div>
              <input
                type="range"
                min={FULL_SCOREBOARD_BOUNDS.fullScoreboardWidthPct.min}
                max={FULL_SCOREBOARD_BOUNDS.fullScoreboardWidthPct.max}
                step={FULL_SCOREBOARD_BOUNDS.fullScoreboardWidthPct.step}
                value={config.fullScoreboardWidthPct}
                onChange={(e) =>
                  void onUpdate({ fullScoreboardWidthPct: Number(e.target.value) })
                }
                className="w-full h-1.5 bg-slate-800 rounded-lg accent-sky-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="font-semibold text-slate-300">Height %</span>
                <span className="font-mono text-sky-300">{config.fullScoreboardHeightPct}%</span>
              </div>
              <input
                type="range"
                min={FULL_SCOREBOARD_BOUNDS.fullScoreboardHeightPct.min}
                max={FULL_SCOREBOARD_BOUNDS.fullScoreboardHeightPct.max}
                step={FULL_SCOREBOARD_BOUNDS.fullScoreboardHeightPct.step}
                value={config.fullScoreboardHeightPct}
                onChange={(e) =>
                  void onUpdate({ fullScoreboardHeightPct: Number(e.target.value) })
                }
                className="w-full h-1.5 bg-slate-800 rounded-lg accent-sky-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="font-semibold text-slate-300">Exact Height px</span>
                <span className="font-mono text-sky-300">
                  {config.fullScoreboardHeightPx > 0 ? `${config.fullScoreboardHeightPx}px` : 'Use %'}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={FULL_SCOREBOARD_BOUNDS.fullScoreboardHeightPx.max}
                step={FULL_SCOREBOARD_BOUNDS.fullScoreboardHeightPx.step}
                value={config.fullScoreboardHeightPx}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  void onUpdate({ fullScoreboardHeightPx: val > 0 && val < 240 ? 240 : val });
                }}
                className="w-full h-1.5 bg-slate-800 rounded-lg accent-sky-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="font-semibold text-slate-300">Scale</span>
                <span className="font-mono text-sky-300">
                  {Math.round(config.fullScoreboardScale * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={FULL_SCOREBOARD_BOUNDS.fullScoreboardScale.min}
                max={FULL_SCOREBOARD_BOUNDS.fullScoreboardScale.max}
                step={FULL_SCOREBOARD_BOUNDS.fullScoreboardScale.step}
                value={config.fullScoreboardScale}
                onChange={(e) =>
                  void onUpdate({ fullScoreboardScale: Number(e.target.value) })
                }
                className="w-full h-1.5 bg-slate-800 rounded-lg accent-sky-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="font-semibold text-slate-300">Offset X</span>
                <span className="font-mono text-sky-300">{config.fullScoreboardOffsetX}px</span>
              </div>
              <input
                type="range"
                min={FULL_SCOREBOARD_BOUNDS.fullScoreboardOffsetX.min}
                max={FULL_SCOREBOARD_BOUNDS.fullScoreboardOffsetX.max}
                step={FULL_SCOREBOARD_BOUNDS.fullScoreboardOffsetX.step}
                value={config.fullScoreboardOffsetX}
                onChange={(e) =>
                  void onUpdate({ fullScoreboardOffsetX: Number(e.target.value) })
                }
                className="w-full h-1.5 bg-slate-800 rounded-lg accent-sky-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="font-semibold text-slate-300">Offset Y</span>
                <span className="font-mono text-sky-300">{config.fullScoreboardOffsetY}px</span>
              </div>
              <input
                type="range"
                min={FULL_SCOREBOARD_BOUNDS.fullScoreboardOffsetY.min}
                max={FULL_SCOREBOARD_BOUNDS.fullScoreboardOffsetY.max}
                step={FULL_SCOREBOARD_BOUNDS.fullScoreboardOffsetY.step}
                value={config.fullScoreboardOffsetY}
                onChange={(e) =>
                  void onUpdate({ fullScoreboardOffsetY: Number(e.target.value) })
                }
                className="w-full h-1.5 bg-slate-800 rounded-lg accent-sky-500 cursor-pointer"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-300">Screen Anchor Zone</span>
              <span className="font-mono text-sky-300">{config.fullScoreboardPosition}</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {TIMEOUT_AD_POSITIONS.map((pos) => {
                const active = config.fullScoreboardPosition === pos;
                return (
                  <button
                    key={pos}
                    type="button"
                    disabled={disabled}
                    onClick={() => void onUpdate({ fullScoreboardPosition: pos })}
                    className={`min-h-[30px] px-2 py-1 rounded-lg text-[10px] font-semibold border transition-colors ${
                      pos === 'center' ? 'col-span-4 sm:col-span-1' : ''
                    } ${
                      active
                        ? 'bg-sky-500 border-sky-400 text-slate-950 font-bold'
                        : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {POSITION_LABELS[pos]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {showMotion && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3 rounded-xl bg-slate-950 border border-slate-800">
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 mb-1">
              Entry Transition
            </label>
            <select
              value={config.fullScoreboardTransition}
              disabled={disabled}
              onChange={(e) =>
                void onUpdate({
                  fullScoreboardTransition: e.target.value as SponsorAdTransition,
                })
              }
              className="w-full min-h-[34px] px-2 text-xs font-semibold rounded-lg border border-slate-700 bg-slate-900 text-white"
            >
              {SPONSOR_TRANSITION_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-400 mb-1">
              Transition Speed (ms)
            </label>
            <input
              type="number"
              step={50}
              min={FULL_SCOREBOARD_BOUNDS.fullScoreboardTransitionMs.min}
              max={FULL_SCOREBOARD_BOUNDS.fullScoreboardTransitionMs.max}
              defaultValue={config.fullScoreboardTransitionMs}
              key={`fs-ms-${config.fullScoreboardTransitionMs}`}
              disabled={disabled}
              onBlur={(e) =>
                void onUpdate({ fullScoreboardTransitionMs: Number(e.target.value) || 450 })
              }
              className="w-full min-h-[34px] px-2.5 text-xs font-mono rounded-lg border border-slate-700 bg-slate-900 text-white"
            />
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-400 mb-1">
              Loop Animation
            </label>
            <select
              value={config.fullScoreboardAnimation}
              disabled={disabled}
              onChange={(e) =>
                void onUpdate({
                  fullScoreboardAnimation: e.target.value as SponsorAdAnimation,
                })
              }
              className="w-full min-h-[34px] px-2 text-xs font-semibold rounded-lg border border-slate-700 bg-slate-900 text-white"
            >
              {SPONSOR_ANIMATION_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {showDesign && (
        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-sky-300">
              <Palette className="w-3.5 h-3.5" />
              <span>Architecture, Colors, Border, Radius &amp; Visibility</span>
            </span>
            <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={design.useCustomColors}
                disabled={disabled}
                onChange={(e) => patchDesign({ useCustomColors: e.target.checked })}
                className="w-3.5 h-3.5 rounded border-slate-600 text-sky-500"
              />
              <span>Enable Custom Colors</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                Hero Card Architecture
              </label>
              <select
                value={design.heroArchitecture}
                disabled={disabled}
                onChange={(e) =>
                  patchDesign({ heroArchitecture: e.target.value as FullScoreboardHeroArch })
                }
                className="w-full min-h-[34px] px-2 text-xs font-semibold rounded-lg border border-slate-700 bg-slate-900 text-white"
              >
                {FULL_SCOREBOARD_HERO_ARCHS.map((arch) => (
                  <option key={arch} value={arch}>
                    {HERO_ARCH_LABELS[arch]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                Typography Font
              </label>
              <div className="grid grid-cols-3 gap-1">
                {CUSTOM_FONT_FAMILIES.map((ff) => (
                  <button
                    key={ff}
                    type="button"
                    disabled={disabled}
                    onClick={() => patchDesign({ fontFamily: ff })}
                    className={`min-h-[34px] px-2 rounded-lg text-[11px] font-bold border ${
                      design.fontFamily === ff
                        ? 'bg-sky-500 border-sky-400 text-slate-950'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    {FONT_LABELS[ff]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {(
              [
                { key: 'backgroundColor', label: 'Stage Bg' },
                { key: 'panelColor', label: 'Cards' },
                { key: 'accentColor', label: 'Accent' },
                { key: 'textColor', label: 'Text' },
                { key: 'borderColor', label: 'Border' },
              ] as const
            ).map((cf) => (
              <label
                key={cf.key}
                className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px]"
              >
                <span className="text-slate-300 font-medium truncate">{cf.label}</span>
                <input
                  type="color"
                  value={design[cf.key]}
                  disabled={disabled}
                  onChange={(e) =>
                    patchDesign({ useCustomColors: true, [cf.key]: e.target.value.toUpperCase() })
                  }
                  className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent p-0"
                />
              </label>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <div>
              <div className="flex items-center justify-between text-[10px] mb-1">
                <span className="text-slate-300">Stage α</span>
                <span className="font-mono text-sky-300">
                  {Math.round(design.backgroundOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={AD_DESIGN_BOUNDS.opacity.min}
                max={AD_DESIGN_BOUNDS.opacity.max}
                step={AD_DESIGN_BOUNDS.opacity.step}
                value={design.backgroundOpacity}
                onChange={(e) =>
                  patchDesign({ useCustomColors: true, backgroundOpacity: Number(e.target.value) })
                }
                className="w-full h-1.5 bg-slate-800 rounded-lg accent-sky-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[10px] mb-1">
                <span className="text-slate-300">Card α</span>
                <span className="font-mono text-sky-300">
                  {Math.round(design.panelOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={AD_DESIGN_BOUNDS.opacity.min}
                max={AD_DESIGN_BOUNDS.opacity.max}
                step={AD_DESIGN_BOUNDS.opacity.step}
                value={design.panelOpacity}
                onChange={(e) =>
                  patchDesign({ useCustomColors: true, panelOpacity: Number(e.target.value) })
                }
                className="w-full h-1.5 bg-slate-800 rounded-lg accent-sky-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[10px] mb-1">
                <span className="text-slate-300">Border</span>
                <span className="font-mono text-sky-300">{design.borderWidth}px</span>
              </div>
              <input
                type="range"
                min={AD_DESIGN_BOUNDS.borderWidth.min}
                max={AD_DESIGN_BOUNDS.borderWidth.max}
                step={AD_DESIGN_BOUNDS.borderWidth.step}
                value={design.borderWidth}
                onChange={(e) => patchDesign({ borderWidth: Number(e.target.value) })}
                className="w-full h-1.5 bg-slate-800 rounded-lg accent-sky-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[10px] mb-1">
                <span className="text-slate-300">Radius</span>
                <span className="font-mono text-sky-300">{design.borderRadius}px</span>
              </div>
              <input
                type="range"
                min={AD_DESIGN_BOUNDS.borderRadius.min}
                max={AD_DESIGN_BOUNDS.borderRadius.max}
                step={AD_DESIGN_BOUNDS.borderRadius.step}
                value={design.borderRadius}
                onChange={(e) => patchDesign({ borderRadius: Number(e.target.value) })}
                className="w-full h-1.5 bg-slate-800 rounded-lg accent-sky-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[10px] mb-1">
                <span className="text-slate-300">Glow</span>
                <span className="font-mono text-sky-300">{design.glowIntensity}px</span>
              </div>
              <input
                type="range"
                min={AD_DESIGN_BOUNDS.glowIntensity.min}
                max={AD_DESIGN_BOUNDS.glowIntensity.max}
                step={AD_DESIGN_BOUNDS.glowIntensity.step}
                value={design.glowIntensity}
                onChange={(e) => patchDesign({ glowIntensity: Number(e.target.value) })}
                className="w-full h-1.5 bg-slate-800 rounded-lg accent-sky-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-900 text-[11px] font-semibold text-slate-200 cursor-pointer min-h-[34px]">
              <input
                type="checkbox"
                checked={design.showHeader}
                disabled={disabled}
                onChange={(e) => patchDesign({ showHeader: e.target.checked })}
                className="w-3.5 h-3.5 rounded border-slate-600 text-sky-500"
              />
              <span>Show Header Strip</span>
            </label>

            <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-900 text-[11px] font-semibold text-slate-200 cursor-pointer min-h-[34px]">
              <input
                type="checkbox"
                checked={design.showFooter}
                disabled={disabled}
                onChange={(e) => patchDesign({ showFooter: e.target.checked })}
                className="w-3.5 h-3.5 rounded border-slate-600 text-sky-500"
              />
              <span>Show Bottom Ticker</span>
            </label>

            <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-900 text-[11px] font-semibold text-slate-200 cursor-pointer min-h-[34px]">
              <input
                type="checkbox"
                checked={design.showRecentBalls}
                disabled={disabled}
                onChange={(e) => patchDesign({ showRecentBalls: e.target.checked })}
                className="w-3.5 h-3.5 rounded border-slate-600 text-sky-500"
              />
              <span>Show Recent Balls</span>
            </label>
          </div>
        </div>
      )}

      {showStyles && (
        <div className="pt-1 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
              Full Scoreboard Themes (20 Sport Layouts)
            </label>
            <span className="text-[10px] font-mono text-slate-400">
              {config.fullScoreboardStyle}
            </span>
          </div>
          <FullScoreboardStyleSelector
            value={config.fullScoreboardStyle}
            matchSport={matchSport}
            disabled={disabled}
            darkSurface
            compact={compact}
            onChange={(fullScoreboardStyle) => void onUpdate({ fullScoreboardStyle })}
          />
        </div>
      )}
    </div>
  );
}
