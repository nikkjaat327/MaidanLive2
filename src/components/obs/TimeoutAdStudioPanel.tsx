import { useState } from 'react';
import { Clock, LayoutTemplate, Palette, RotateCcw, Sliders, Sparkles } from 'lucide-react';
import type { BroadcastOverlayConfig } from '../../types/index.ts';
import {
  AD_DESIGN_BOUNDS,
  DEFAULT_OVERLAY_CONFIG,
  DEFAULT_TIMEOUT_AD_DESIGN,
  SPONSOR_AD_TIMING_BOUNDS,
  TIMEOUT_AD_LAYOUTS,
  TIMEOUT_AD_POSITIONS,
  type SponsorAdAnimation,
  type SponsorAdTransition,
  type TimeoutAdDesignConfig,
  type TimeoutAdLayout,
  type TimeoutAdPosition,
  type TimeoutDisplayMode,
} from '../../utils/overlayConfig.ts';
import {
  SPONSOR_ANIMATION_OPTIONS,
  SPONSOR_TRANSITION_OPTIONS,
} from '../../utils/sponsorAnimation.ts';

interface TimeoutAdStudioPanelProps {
  config: BroadcastOverlayConfig;
  onUpdate: (patch: Partial<BroadcastOverlayConfig>) => void | Promise<void>;
  disabled?: boolean;
  showHeaderToggle?: boolean;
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

const TIMEOUT_LAYOUT_META: Record<TimeoutAdLayout, { label: string; desc: string }> = {
  fullscreen_card: {
    label: 'Fullscreen Spotlight',
    desc: 'Stage takeover with live score bar',
  },
  floating_showcase: {
    label: 'Floating Card',
    desc: 'Framed showcase box in chosen zone',
  },
  banner_strip: {
    label: 'Wide Banner Strip',
    desc: 'Edge ticker ribbon keeping video visible',
  },
};

export function TimeoutAdStudioPanel({
  config,
  onUpdate,
  disabled = false,
  showHeaderToggle = true,
  compact = false,
  subtitle,
}: TimeoutAdStudioPanelProps) {
  const [textDraft, setTextDraft] = useState<{
    title?: string;
    subtitle?: string;
    badgeText?: string;
    cta?: string;
    logoUrl?: string;
  }>({});
  const [activeSubTab, setActiveSubTab] = useState<'all' | 'size' | 'design' | 'motion'>('all');

  const design = config.timeoutAdDesign ?? DEFAULT_TIMEOUT_AD_DESIGN;
  const titleVal = textDraft.title ?? config.timeoutAdTitle;
  const subtitleVal = textDraft.subtitle ?? config.timeoutAdSubtitle;
  const badgeVal = textDraft.badgeText ?? config.timeoutAdBadgeText;
  const ctaVal = textDraft.cta ?? config.timeoutAdCta;
  const logoVal = textDraft.logoUrl ?? config.timeoutAdLogoUrl;

  function patchDesign(partial: Partial<TimeoutAdDesignConfig>) {
    void onUpdate({
      timeoutAdDesign: {
        ...design,
        ...partial,
      },
    });
  }

  function resetAll() {
    setTextDraft({});
    void onUpdate({
      timeoutAdLayout: DEFAULT_OVERLAY_CONFIG.timeoutAdLayout,
      timeoutAdPosition: DEFAULT_OVERLAY_CONFIG.timeoutAdPosition,
      timeoutAdWidthPct: DEFAULT_OVERLAY_CONFIG.timeoutAdWidthPct,
      timeoutAdHeightPct: DEFAULT_OVERLAY_CONFIG.timeoutAdHeightPct,
      timeoutAdOffsetX: DEFAULT_OVERLAY_CONFIG.timeoutAdOffsetX,
      timeoutAdOffsetY: DEFAULT_OVERLAY_CONFIG.timeoutAdOffsetY,
      timeoutAdScale: DEFAULT_OVERLAY_CONFIG.timeoutAdScale,
      timeoutAdDurationSeconds: DEFAULT_OVERLAY_CONFIG.timeoutAdDurationSeconds,
      timeoutAdAnimation: DEFAULT_OVERLAY_CONFIG.timeoutAdAnimation,
      timeoutAdTransition: DEFAULT_OVERLAY_CONFIG.timeoutAdTransition,
      timeoutAdTransitionMs: DEFAULT_OVERLAY_CONFIG.timeoutAdTransitionMs,
      timeoutAdDesign: { ...DEFAULT_TIMEOUT_AD_DESIGN },
    });
  }

  const showSize = activeSubTab === 'all' || activeSubTab === 'size';
  const showDesign = activeSubTab === 'all' || activeSubTab === 'design';
  const showMotion = activeSubTab === 'all' || activeSubTab === 'motion';

  return (
    <div className="space-y-4">
      {showHeaderToggle && (
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 min-w-0">
            <Clock className="w-4 h-4 text-orange-400 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-bold text-white truncate">
                Timeout Ad Studio
              </h3>
              <p className="text-[11px] text-slate-400 truncate">
                {subtitle || 'Layout, width %, height %, position, design & animation'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={disabled}
              onClick={resetAll}
              title="Reset Timeout Ad layout, size, design & animation"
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
                  timeoutFullscreenSponsorAdActive: !config.timeoutFullscreenSponsorAdActive,
                  ...(config.timeoutFullscreenSponsorAdActive
                    ? {}
                    : { fullScoreboardVisible: false }),
                })
              }
              className={`min-h-[32px] px-3 rounded-lg text-[11px] font-extrabold uppercase tracking-wider border ${
                config.timeoutFullscreenSponsorAdActive
                  ? 'bg-orange-500 border-orange-400 text-slate-950'
                  : 'bg-slate-900 border-orange-500/40 text-orange-300 hover:bg-slate-800'
              }`}
            >
              {config.timeoutFullscreenSponsorAdActive ? 'Live ON' : 'Go Live'}
            </button>
          </div>
        </div>
      )}

      {compact && (
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'All Controls' },
                { id: 'size', label: 'Size & Position' },
                { id: 'design', label: 'Design & Colors' },
                { id: 'motion', label: 'Animation & Timing' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveSubTab(t.id)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                  activeSubTab === t.id
                    ? 'bg-orange-500 border-orange-400 text-slate-950'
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

      {/* Timeout Trigger & Quick Sync */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1">
            When Team Takes Timeout
          </label>
          <select
            value={config.timeoutDisplayMode}
            disabled={disabled}
            onChange={(e) =>
              void onUpdate({ timeoutDisplayMode: e.target.value as TimeoutDisplayMode })
            }
            className="w-full min-h-[36px] px-2.5 text-xs font-semibold rounded-lg border border-slate-700 bg-slate-950 text-white"
          >
            <option value="fullscreen_ad">Show Configured Timeout Ad</option>
            <option value="full_scoreboard">Show Full Match Scoreboard</option>
            <option value="none">Keep Normal Lower Scoreboard</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1">
            Timeout Partner Quick Sync
          </label>
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              setTextDraft({});
              void onUpdate({
                timeoutAdSponsorId: config.sponsorAdId,
                timeoutAdTitle: config.sponsorAdName,
                timeoutAdSubtitle: config.sponsorAdTagline,
                timeoutAdLogoUrl: config.sponsorAdLogoUrl,
                timeoutAdCta: config.sponsorAdCta,
              });
            }}
            className="w-full min-h-[36px] inline-flex items-center justify-center gap-1.5 px-3 text-xs font-semibold rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200"
          >
            <Sparkles className="w-3.5 h-3.5 text-orange-400" />
            <span>Copy Branding from Sponsor Ad</span>
          </button>
        </div>
      </div>

      {/* Timeout Copy Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1">
            Timeout Sponsor Title (blank = Sponsor Ad)
          </label>
          <input
            type="text"
            value={titleVal}
            disabled={disabled}
            placeholder={config.sponsorAdName || 'Official Timeout Partner'}
            onChange={(e) => setTextDraft((d) => ({ ...d, title: e.target.value }))}
            onBlur={(e) => {
              const next = e.target.value.trim();
              setTextDraft((d) => ({ ...d, title: undefined }));
              if (next !== config.timeoutAdTitle) void onUpdate({ timeoutAdTitle: next });
            }}
            className="w-full min-h-[36px] px-3 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1">
            Top Spotlight Label
          </label>
          <input
            type="text"
            value={badgeVal}
            disabled={disabled}
            placeholder="TIMEOUT PARTNER SPOTLIGHT"
            onChange={(e) => setTextDraft((d) => ({ ...d, badgeText: e.target.value }))}
            onBlur={(e) => {
              const next = e.target.value.trim();
              setTextDraft((d) => ({ ...d, badgeText: undefined }));
              if (next !== config.timeoutAdBadgeText) void onUpdate({ timeoutAdBadgeText: next });
            }}
            className="w-full min-h-[36px] px-3 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1">
            Timeout Subtitle / Offer
          </label>
          <input
            type="text"
            value={subtitleVal}
            disabled={disabled}
            placeholder={config.sponsorAdTagline || 'Supporting Live Arena Sports'}
            onChange={(e) => setTextDraft((d) => ({ ...d, subtitle: e.target.value }))}
            onBlur={(e) => {
              const next = e.target.value.trim();
              setTextDraft((d) => ({ ...d, subtitle: undefined }));
              if (next !== config.timeoutAdSubtitle) void onUpdate({ timeoutAdSubtitle: next });
            }}
            className="w-full min-h-[36px] px-3 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">CTA Pill</label>
            <input
              type="text"
              value={ctaVal}
              disabled={disabled}
              placeholder={config.sponsorAdCta || 'OFFICIAL PARTNER'}
              onChange={(e) => setTextDraft((d) => ({ ...d, cta: e.target.value }))}
              onBlur={(e) => {
                const next = e.target.value.trim();
                setTextDraft((d) => ({ ...d, cta: undefined }));
                if (next !== config.timeoutAdCta) void onUpdate({ timeoutAdCta: next });
              }}
              className="w-full min-h-[36px] px-2.5 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">Logo URL</label>
            <input
              type="url"
              value={logoVal}
              disabled={disabled}
              placeholder="https://..."
              onChange={(e) => setTextDraft((d) => ({ ...d, logoUrl: e.target.value }))}
              onBlur={(e) => {
                const next = e.target.value.trim();
                setTextDraft((d) => ({ ...d, logoUrl: undefined }));
                if (next !== config.timeoutAdLogoUrl) void onUpdate({ timeoutAdLogoUrl: next });
              }}
              className="w-full min-h-[36px] px-2.5 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
            />
          </div>
        </div>
      </div>

      {showSize && (
        <div className="space-y-3">
          {/* Layout Mode */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
              <LayoutTemplate className="w-3.5 h-3.5 text-orange-400" />
              <span>Timeout Ad Layout Mode</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              {TIMEOUT_AD_LAYOUTS.map((layoutId) => {
                const active = config.timeoutAdLayout === layoutId;
                const meta = TIMEOUT_LAYOUT_META[layoutId];
                return (
                  <button
                    key={layoutId}
                    type="button"
                    disabled={disabled}
                    onClick={() => void onUpdate({ timeoutAdLayout: layoutId })}
                    className={`p-2.5 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-orange-500/20 border-orange-400 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <p className="text-[11px] font-bold">{meta.label}</p>
                    <p className="text-[10px] text-slate-400 leading-snug mt-0.5">{meta.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 7-Zone Position */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-300">Timeout Ad Position</span>
              <span className="font-mono text-orange-300">{config.timeoutAdPosition}</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {TIMEOUT_AD_POSITIONS.map((pos) => {
                const active = config.timeoutAdPosition === pos;
                return (
                  <button
                    key={pos}
                    type="button"
                    disabled={disabled}
                    onClick={() => void onUpdate({ timeoutAdPosition: pos })}
                    className={`min-h-[30px] px-2 py-1 rounded-lg text-[10px] font-semibold border transition-colors ${
                      pos === 'center' ? 'col-span-4 sm:col-span-1' : ''
                    } ${
                      active
                        ? 'bg-orange-500 border-orange-400 text-slate-950 font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {POSITION_LABELS[pos]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Width %, Height %, Scale, Offset X/Y */}
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-bold text-orange-300">
                <Sliders className="w-3.5 h-3.5" />
                <span>Width, Height, Scale &amp; Offset</span>
              </span>
              <span className="font-mono text-[10px] text-slate-400">0% = Auto</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-semibold text-slate-300">Width %</span>
                  <span className="font-mono text-orange-300">
                    {config.timeoutAdWidthPct > 0 ? `${config.timeoutAdWidthPct}%` : 'Auto'}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={SPONSOR_AD_TIMING_BOUNDS.timeoutAdWidthPct.max}
                  step={SPONSOR_AD_TIMING_BOUNDS.timeoutAdWidthPct.step}
                  value={config.timeoutAdWidthPct}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    void onUpdate({ timeoutAdWidthPct: val > 0 && val < 25 ? 25 : val });
                  }}
                  className="w-full h-1.5 bg-slate-800 rounded-lg accent-orange-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-semibold text-slate-300">Height %</span>
                  <span className="font-mono text-orange-300">
                    {config.timeoutAdHeightPct > 0 ? `${config.timeoutAdHeightPct}%` : 'Auto'}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={SPONSOR_AD_TIMING_BOUNDS.timeoutAdHeightPct.max}
                  step={SPONSOR_AD_TIMING_BOUNDS.timeoutAdHeightPct.step}
                  value={config.timeoutAdHeightPct}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    void onUpdate({ timeoutAdHeightPct: val > 0 && val < 20 ? 20 : val });
                  }}
                  className="w-full h-1.5 bg-slate-800 rounded-lg accent-orange-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-semibold text-slate-300">Card Scale</span>
                  <span className="font-mono text-orange-300">
                    {Math.round(config.timeoutAdScale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={SPONSOR_AD_TIMING_BOUNDS.timeoutAdScale.min}
                  max={SPONSOR_AD_TIMING_BOUNDS.timeoutAdScale.max}
                  step={SPONSOR_AD_TIMING_BOUNDS.timeoutAdScale.step}
                  value={config.timeoutAdScale}
                  onChange={(e) => void onUpdate({ timeoutAdScale: Number(e.target.value) })}
                  className="w-full h-1.5 bg-slate-800 rounded-lg accent-orange-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-semibold text-slate-300">Offset X</span>
                  <span className="font-mono text-orange-300">{config.timeoutAdOffsetX}px</span>
                </div>
                <input
                  type="range"
                  min={SPONSOR_AD_TIMING_BOUNDS.timeoutAdOffsetX.min}
                  max={SPONSOR_AD_TIMING_BOUNDS.timeoutAdOffsetX.max}
                  step={SPONSOR_AD_TIMING_BOUNDS.timeoutAdOffsetX.step}
                  value={config.timeoutAdOffsetX}
                  onChange={(e) => void onUpdate({ timeoutAdOffsetX: Number(e.target.value) })}
                  className="w-full h-1.5 bg-slate-800 rounded-lg accent-orange-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-semibold text-slate-300">Offset Y</span>
                  <span className="font-mono text-orange-300">{config.timeoutAdOffsetY}px</span>
                </div>
                <input
                  type="range"
                  min={SPONSOR_AD_TIMING_BOUNDS.timeoutAdOffsetY.min}
                  max={SPONSOR_AD_TIMING_BOUNDS.timeoutAdOffsetY.max}
                  step={SPONSOR_AD_TIMING_BOUNDS.timeoutAdOffsetY.step}
                  value={config.timeoutAdOffsetY}
                  onChange={(e) => void onUpdate({ timeoutAdOffsetY: Number(e.target.value) })}
                  className="w-full h-1.5 bg-slate-800 rounded-lg accent-orange-500 cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {showDesign && (
        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-orange-300">
              <Palette className="w-3.5 h-3.5" />
              <span>Design, Colors, Borders &amp; Bars</span>
            </span>
            <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={design.useCustomColors}
                disabled={disabled}
                onChange={(e) => patchDesign({ useCustomColors: e.target.checked })}
                className="w-3.5 h-3.5 rounded border-slate-600 text-orange-500"
              />
              <span>Enable Custom Colors</span>
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {(
              [
                { key: 'backdropColor', label: 'Backdrop' },
                { key: 'cardColor', label: 'Card Bg' },
                { key: 'accentColor', label: 'Accent' },
                { key: 'ctaBgColor', label: 'CTA Bg' },
                { key: 'textColor', label: 'Text' },
                { key: 'borderColor', label: 'Border' },
              ] as const
            ).map((cf) => (
              <label
                key={cf.key}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px]"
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
                <span className="text-slate-300">Backdrop α</span>
                <span className="font-mono text-orange-300">
                  {Math.round(design.backdropOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={AD_DESIGN_BOUNDS.opacity.min}
                max={AD_DESIGN_BOUNDS.opacity.max}
                step={AD_DESIGN_BOUNDS.opacity.step}
                value={design.backdropOpacity}
                onChange={(e) =>
                  patchDesign({ useCustomColors: true, backdropOpacity: Number(e.target.value) })
                }
                className="w-full h-1.5 bg-slate-800 rounded-lg accent-orange-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[10px] mb-1">
                <span className="text-slate-300">Card α</span>
                <span className="font-mono text-orange-300">
                  {Math.round(design.cardOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={AD_DESIGN_BOUNDS.opacity.min}
                max={AD_DESIGN_BOUNDS.opacity.max}
                step={AD_DESIGN_BOUNDS.opacity.step}
                value={design.cardOpacity}
                onChange={(e) =>
                  patchDesign({ useCustomColors: true, cardOpacity: Number(e.target.value) })
                }
                className="w-full h-1.5 bg-slate-800 rounded-lg accent-orange-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[10px] mb-1">
                <span className="text-slate-300">Border</span>
                <span className="font-mono text-orange-300">{design.borderWidth}px</span>
              </div>
              <input
                type="range"
                min={AD_DESIGN_BOUNDS.borderWidth.min}
                max={AD_DESIGN_BOUNDS.borderWidth.max}
                step={AD_DESIGN_BOUNDS.borderWidth.step}
                value={design.borderWidth}
                onChange={(e) => patchDesign({ borderWidth: Number(e.target.value) })}
                className="w-full h-1.5 bg-slate-800 rounded-lg accent-orange-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[10px] mb-1">
                <span className="text-slate-300">Radius</span>
                <span className="font-mono text-orange-300">{design.borderRadius}px</span>
              </div>
              <input
                type="range"
                min={AD_DESIGN_BOUNDS.borderRadius.min}
                max={AD_DESIGN_BOUNDS.borderRadius.max}
                step={AD_DESIGN_BOUNDS.borderRadius.step}
                value={design.borderRadius}
                onChange={(e) => patchDesign({ borderRadius: Number(e.target.value) })}
                className="w-full h-1.5 bg-slate-800 rounded-lg accent-orange-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[10px] mb-1">
                <span className="text-slate-300">Glow</span>
                <span className="font-mono text-orange-300">{design.glowIntensity}px</span>
              </div>
              <input
                type="range"
                min={AD_DESIGN_BOUNDS.glowIntensity.min}
                max={AD_DESIGN_BOUNDS.glowIntensity.max}
                step={AD_DESIGN_BOUNDS.glowIntensity.step}
                value={design.glowIntensity}
                onChange={(e) => patchDesign({ glowIntensity: Number(e.target.value) })}
                className="w-full h-1.5 bg-slate-800 rounded-lg accent-orange-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-900 text-[11px] font-semibold text-slate-200 cursor-pointer min-h-[34px]">
              <input
                type="checkbox"
                checked={design.showLiveScoreBar}
                disabled={disabled}
                onChange={(e) => patchDesign({ showLiveScoreBar: e.target.checked })}
                className="w-3.5 h-3.5 rounded border-slate-600 text-orange-500"
              />
              <span>Show Top Live Score Bar</span>
            </label>

            <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-900 text-[11px] font-semibold text-slate-200 cursor-pointer min-h-[34px]">
              <input
                type="checkbox"
                checked={design.showResumeStrip}
                disabled={disabled}
                onChange={(e) => patchDesign({ showResumeStrip: e.target.checked })}
                className="w-3.5 h-3.5 rounded border-slate-600 text-orange-500"
              />
              <span>Show Bottom Resume Strip</span>
            </label>
          </div>
        </div>
      )}

      {showMotion && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 mb-1">
              Auto-Hide (sec, 0=Manual)
            </label>
            <input
              type="number"
              min={SPONSOR_AD_TIMING_BOUNDS.timeoutAdDurationSeconds.min}
              max={SPONSOR_AD_TIMING_BOUNDS.timeoutAdDurationSeconds.max}
              defaultValue={config.timeoutAdDurationSeconds}
              key={`to-dur-${config.timeoutAdDurationSeconds}`}
              disabled={disabled}
              onBlur={(e) =>
                void onUpdate({
                  timeoutAdDurationSeconds: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full min-h-[34px] px-2.5 text-xs font-mono rounded-lg border border-slate-700 bg-slate-950 text-white"
            />
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-400 mb-1">
              Transition (ms)
            </label>
            <input
              type="number"
              step={50}
              min={SPONSOR_AD_TIMING_BOUNDS.timeoutAdTransitionMs.min}
              max={SPONSOR_AD_TIMING_BOUNDS.timeoutAdTransitionMs.max}
              defaultValue={config.timeoutAdTransitionMs}
              key={`to-ms-${config.timeoutAdTransitionMs}`}
              disabled={disabled}
              onBlur={(e) =>
                void onUpdate({ timeoutAdTransitionMs: Number(e.target.value) || 450 })
              }
              className="w-full min-h-[34px] px-2.5 text-xs font-mono rounded-lg border border-slate-700 bg-slate-950 text-white"
            />
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-400 mb-1">
              Loop Animation
            </label>
            <select
              value={config.timeoutAdAnimation}
              disabled={disabled}
              onChange={(e) =>
                void onUpdate({ timeoutAdAnimation: e.target.value as SponsorAdAnimation })
              }
              className="w-full min-h-[34px] px-2 text-xs font-semibold rounded-lg border border-slate-700 bg-slate-950 text-white"
            >
              {SPONSOR_ANIMATION_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-400 mb-1">
              Entry Transition
            </label>
            <select
              value={config.timeoutAdTransition}
              disabled={disabled}
              onChange={(e) =>
                void onUpdate({ timeoutAdTransition: e.target.value as SponsorAdTransition })
              }
              className="w-full min-h-[34px] px-2 text-xs font-semibold rounded-lg border border-slate-700 bg-slate-950 text-white"
            >
              {SPONSOR_TRANSITION_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
