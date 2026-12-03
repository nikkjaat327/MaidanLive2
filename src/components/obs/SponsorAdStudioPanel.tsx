import { useState } from 'react';
import { Megaphone, Palette, RotateCcw, Sliders } from 'lucide-react';
import type { BroadcastOverlayConfig } from '../../types/index.ts';
import {
  AD_DESIGN_BOUNDS,
  DEFAULT_OVERLAY_CONFIG,
  DEFAULT_SPONSOR_AD_DESIGN,
  OVERLAY_POSITIONS,
  SPONSOR_AD_LAYOUTS,
  SPONSOR_AD_TIMING_BOUNDS,
  type OverlayPosition,
  type SponsorAdAnimation,
  type SponsorAdDesignConfig,
  type SponsorAdLayout,
  type SponsorAdTransition,
} from '../../utils/overlayConfig.ts';
import {
  SPONSOR_ANIMATION_OPTIONS,
  SPONSOR_TRANSITION_OPTIONS,
} from '../../utils/sponsorAnimation.ts';

export interface SponsorOptionItem {
  id: string;
  name: string;
  tagline?: string;
  sponsorshipType?: string;
  logoUrl?: string;
  ctaText?: string;
}

interface SponsorAdStudioPanelProps {
  config: BroadcastOverlayConfig;
  onUpdate: (patch: Partial<BroadcastOverlayConfig>) => void | Promise<void>;
  disabled?: boolean;
  sponsors?: SponsorOptionItem[];
  showHeaderToggle?: boolean;
  compact?: boolean;
  subtitle?: string;
}

const POSITION_LABELS: Record<OverlayPosition, string> = {
  'top-left': 'Top Left',
  'top-center': 'Top Center',
  'top-right': 'Top Right',
  'bottom-left': 'Bot Left',
  'bottom-center': 'Bot Center',
  'bottom-right': 'Bot Right',
};

const SPONSOR_LAYOUT_META: Record<SponsorAdLayout, { label: string; desc: string }> = {
  classic_card: { label: 'Classic Card', desc: 'Logo + badge + name card' },
  ribbon_strip: { label: 'Ribbon Strip', desc: 'Wide low-height edge strip' },
  floating_pill: { label: 'Floating Pill', desc: 'Sleek rounded capsule' },
  spotlight_box: { label: 'Spotlight Box', desc: 'Centered vertical showcase' },
};

export function SponsorAdStudioPanel({
  config,
  onUpdate,
  disabled = false,
  sponsors,
  showHeaderToggle = true,
  compact = false,
  subtitle,
}: SponsorAdStudioPanelProps) {
  const [textDraft, setTextDraft] = useState<{
    name?: string;
    tagline?: string;
    cta?: string;
    logoUrl?: string;
    badgeText?: string;
  }>({});
  const [activeSubTab, setActiveSubTab] = useState<'all' | 'size' | 'design' | 'motion'>('all');

  const design = config.sponsorAdDesign ?? DEFAULT_SPONSOR_AD_DESIGN;
  const nameVal = textDraft.name ?? config.sponsorAdName;
  const taglineVal = textDraft.tagline ?? config.sponsorAdTagline;
  const ctaVal = textDraft.cta ?? config.sponsorAdCta;
  const logoVal = textDraft.logoUrl ?? config.sponsorAdLogoUrl;
  const badgeVal = textDraft.badgeText ?? design.badgeText;

  function patchDesign(partial: Partial<SponsorAdDesignConfig>) {
    void onUpdate({
      sponsorAdDesign: {
        ...design,
        ...partial,
      },
    });
  }

  function resetAll() {
    setTextDraft({});
    void onUpdate({
      sponsorAdLayout: DEFAULT_OVERLAY_CONFIG.sponsorAdLayout,
      sponsorAdPosition: DEFAULT_OVERLAY_CONFIG.sponsorAdPosition,
      sponsorAdWidthPx: DEFAULT_OVERLAY_CONFIG.sponsorAdWidthPx,
      sponsorAdHeightPx: DEFAULT_OVERLAY_CONFIG.sponsorAdHeightPx,
      sponsorAdScale: DEFAULT_OVERLAY_CONFIG.sponsorAdScale,
      sponsorAdOffsetX: DEFAULT_OVERLAY_CONFIG.sponsorAdOffsetX,
      sponsorAdOffsetY: DEFAULT_OVERLAY_CONFIG.sponsorAdOffsetY,
      sponsorAdDurationSeconds: DEFAULT_OVERLAY_CONFIG.sponsorAdDurationSeconds,
      sponsorAdRepeatIntervalSeconds: DEFAULT_OVERLAY_CONFIG.sponsorAdRepeatIntervalSeconds,
      sponsorAdRepeatContinuously: DEFAULT_OVERLAY_CONFIG.sponsorAdRepeatContinuously,
      sponsorAdAnimation: DEFAULT_OVERLAY_CONFIG.sponsorAdAnimation,
      sponsorAdTransition: DEFAULT_OVERLAY_CONFIG.sponsorAdTransition,
      sponsorAdTransitionMs: DEFAULT_OVERLAY_CONFIG.sponsorAdTransitionMs,
      sponsorAdDesign: { ...DEFAULT_SPONSOR_AD_DESIGN },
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
            <Megaphone className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-bold text-white truncate">
                Sponsor Ad Banner Studio
              </h3>
              <p className="text-[11px] text-slate-400 truncate">
                {subtitle || 'Width, height, layout, colors, borders, glow & animation'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={disabled}
              onClick={resetAll}
              title="Reset Sponsor Ad layout, size, design & animation"
              className="min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold border border-slate-700 bg-slate-900 text-slate-300 hover:text-white inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => void onUpdate({ sponsorAdVisible: !config.sponsorAdVisible })}
              className={`min-h-[32px] px-3 rounded-lg text-[11px] font-extrabold uppercase tracking-wider border ${
                config.sponsorAdVisible
                  ? 'bg-amber-500 border-amber-400 text-slate-950'
                  : 'bg-slate-900 border-amber-500/40 text-amber-300 hover:bg-slate-800'
              }`}
            >
              {config.sponsorAdVisible ? 'Live ON' : 'Go Live'}
            </button>
          </div>
        </div>
      )}

      {/* Optional Quick Sponsor Picker */}
      {sponsors && sponsors.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-[11px] font-semibold text-slate-300 shrink-0">
            Quick Pick Sponsor:
          </label>
          <select
            value={config.sponsorAdId || ''}
            disabled={disabled}
            onChange={(e) => {
              const sp = sponsors.find((s) => s.id === e.target.value);
              if (!sp) return;
              setTextDraft({});
              void onUpdate({
                sponsorAdId: sp.id,
                sponsorAdName: sp.name,
                sponsorAdTagline: sp.tagline || sp.sponsorshipType || '',
                sponsorAdLogoUrl: sp.logoUrl || '',
                sponsorAdCta: sp.ctaText || 'SPONSORED',
              });
            }}
            className="flex-1 min-w-[180px] min-h-[34px] px-2.5 text-xs font-semibold rounded-lg border border-slate-700 bg-slate-950 text-white"
          >
            <option value="">-- Select Registered Sponsor --</option>
            {sponsors.map((sp) => (
              <option key={sp.id} value={sp.id}>
                {sp.name}
              </option>
            ))}
          </select>
          {!showHeaderToggle && (
            <button
              type="button"
              disabled={disabled}
              onClick={resetAll}
              className="min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold border border-slate-700 bg-slate-900 text-slate-300 hover:text-white inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      )}

      {/* Compact Section Filter Tabs */}
      {compact && (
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
                  ? 'bg-amber-500 border-amber-400 text-slate-950'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {/* Copy & Branding */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1">
            Sponsor Brand Name
          </label>
          <input
            type="text"
            value={nameVal}
            disabled={disabled}
            placeholder="Official Broadcast Partner"
            onChange={(e) => setTextDraft((d) => ({ ...d, name: e.target.value }))}
            onBlur={(e) => {
              const next = e.target.value.trim();
              setTextDraft((d) => ({ ...d, name: undefined }));
              if (next !== config.sponsorAdName) void onUpdate({ sponsorAdName: next });
            }}
            className="w-full min-h-[36px] px-3 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1">CTA Pill</label>
          <input
            type="text"
            value={ctaVal}
            disabled={disabled}
            placeholder="SPONSORED"
            onChange={(e) => setTextDraft((d) => ({ ...d, cta: e.target.value }))}
            onBlur={(e) => {
              const next = e.target.value.trim();
              setTextDraft((d) => ({ ...d, cta: undefined }));
              if (next !== config.sponsorAdCta) void onUpdate({ sponsorAdCta: next });
            }}
            className="w-full min-h-[36px] px-3 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1">
            Tagline / Sub-text
          </label>
          <input
            type="text"
            value={taglineVal}
            disabled={disabled}
            placeholder="Powered by Title Sponsor"
            onChange={(e) => setTextDraft((d) => ({ ...d, tagline: e.target.value }))}
            onBlur={(e) => {
              const next = e.target.value.trim();
              setTextDraft((d) => ({ ...d, tagline: undefined }));
              if (next !== config.sponsorAdTagline) void onUpdate({ sponsorAdTagline: next });
            }}
            className="w-full min-h-[36px] px-3 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-300 mb-1">
            Sponsor Logo URL
          </label>
          <input
            type="url"
            value={logoVal}
            disabled={disabled}
            placeholder="https://cdn.example.com/logo.png"
            onChange={(e) => setTextDraft((d) => ({ ...d, logoUrl: e.target.value }))}
            onBlur={(e) => {
              const next = e.target.value.trim();
              setTextDraft((d) => ({ ...d, logoUrl: undefined }));
              if (next !== config.sponsorAdLogoUrl) void onUpdate({ sponsorAdLogoUrl: next });
            }}
            className="w-full min-h-[36px] px-3 text-xs rounded-lg border border-slate-700 bg-slate-950 text-white"
          />
        </div>
      </div>

      {showSize && (
        <div className="space-y-3">
          {/* Layout Variants */}
          <div className="space-y-1.5">
            <span className="block text-[11px] font-semibold text-slate-300">
              Banner Design Layout
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {SPONSOR_AD_LAYOUTS.map((layoutId) => {
                const active = config.sponsorAdLayout === layoutId;
                const meta = SPONSOR_LAYOUT_META[layoutId];
                return (
                  <button
                    key={layoutId}
                    type="button"
                    disabled={disabled}
                    onClick={() => void onUpdate({ sponsorAdLayout: layoutId })}
                    className={`p-2 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-amber-500/20 border-amber-400 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <p className="text-[11px] font-bold truncate">{meta.label}</p>
                    <p className="text-[9px] text-slate-400 truncate mt-0.5">{meta.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6-Zone Position Grid */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-300">Screen Position (6 Zones)</span>
              <span className="font-mono text-amber-300">{config.sponsorAdPosition}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {OVERLAY_POSITIONS.map((pos) => {
                const active = config.sponsorAdPosition === pos;
                return (
                  <button
                    key={pos}
                    type="button"
                    disabled={disabled}
                    onClick={() => void onUpdate({ sponsorAdPosition: pos })}
                    className={`min-h-[32px] px-2 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                      active
                        ? 'bg-amber-500 border-amber-400 text-slate-950 font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {POSITION_LABELS[pos]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Width, Height, Scale & Offsets */}
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-bold text-amber-300">
                <Sliders className="w-3.5 h-3.5" />
                <span>Dimensions, Scale &amp; Placement</span>
              </span>
              <span className="font-mono text-[10px] text-slate-400">0 = Auto Size</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-semibold text-slate-300">Width</span>
                  <span className="font-mono text-amber-300">
                    {config.sponsorAdWidthPx > 0 ? `${config.sponsorAdWidthPx}px` : 'Auto'}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={SPONSOR_AD_TIMING_BOUNDS.sponsorAdWidthPx.max}
                  step={SPONSOR_AD_TIMING_BOUNDS.sponsorAdWidthPx.step}
                  value={config.sponsorAdWidthPx}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    void onUpdate({ sponsorAdWidthPx: val > 0 && val < 160 ? 160 : val });
                  }}
                  className="w-full h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-semibold text-slate-300">Height</span>
                  <span className="font-mono text-amber-300">
                    {config.sponsorAdHeightPx > 0 ? `${config.sponsorAdHeightPx}px` : 'Auto'}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={SPONSOR_AD_TIMING_BOUNDS.sponsorAdHeightPx.max}
                  step={SPONSOR_AD_TIMING_BOUNDS.sponsorAdHeightPx.step}
                  value={config.sponsorAdHeightPx}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    void onUpdate({ sponsorAdHeightPx: val > 0 && val < 44 ? 44 : val });
                  }}
                  className="w-full h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-semibold text-slate-300">Scale</span>
                  <span className="font-mono text-amber-300">
                    {Math.round(config.sponsorAdScale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={SPONSOR_AD_TIMING_BOUNDS.sponsorAdScale.min}
                  max={SPONSOR_AD_TIMING_BOUNDS.sponsorAdScale.max}
                  step={SPONSOR_AD_TIMING_BOUNDS.sponsorAdScale.step}
                  value={config.sponsorAdScale}
                  onChange={(e) => void onUpdate({ sponsorAdScale: Number(e.target.value) })}
                  className="w-full h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-semibold text-slate-300">Edge X</span>
                  <span className="font-mono text-amber-300">{config.sponsorAdOffsetX}px</span>
                </div>
                <input
                  type="range"
                  min={SPONSOR_AD_TIMING_BOUNDS.sponsorAdOffsetX.min}
                  max={SPONSOR_AD_TIMING_BOUNDS.sponsorAdOffsetX.max}
                  step={SPONSOR_AD_TIMING_BOUNDS.sponsorAdOffsetX.step}
                  value={config.sponsorAdOffsetX}
                  onChange={(e) => void onUpdate({ sponsorAdOffsetX: Number(e.target.value) })}
                  className="w-full h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-semibold text-slate-300">Edge Y</span>
                  <span className="font-mono text-amber-300">{config.sponsorAdOffsetY}px</span>
                </div>
                <input
                  type="range"
                  min={SPONSOR_AD_TIMING_BOUNDS.sponsorAdOffsetY.min}
                  max={SPONSOR_AD_TIMING_BOUNDS.sponsorAdOffsetY.max}
                  step={SPONSOR_AD_TIMING_BOUNDS.sponsorAdOffsetY.step}
                  value={config.sponsorAdOffsetY}
                  onChange={(e) => void onUpdate({ sponsorAdOffsetY: Number(e.target.value) })}
                  className="w-full h-1.5 bg-slate-800 rounded-lg accent-amber-500 cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {showDesign && (
        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
              <Palette className="w-3.5 h-3.5" />
              <span>Design, Colors, Border &amp; Glow</span>
            </span>
            <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={design.useCustomColors}
                disabled={disabled}
                onChange={(e) => patchDesign({ useCustomColors: e.target.checked })}
                className="w-3.5 h-3.5 rounded border-slate-600 text-amber-500"
              />
              <span>Enable Custom Colors</span>
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {(
              [
                { key: 'backgroundColor', label: 'Card Bg' },
                { key: 'accentColor', label: 'Accent' },
                { key: 'ctaBgColor', label: 'CTA Bg' },
                { key: 'ctaTextColor', label: 'CTA Text' },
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

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <div className="flex items-center justify-between text-[10px] mb-1">
                <span className="text-slate-300">Opacity</span>
                <span className="font-mono text-amber-300">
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
                className="w-full h-1.5 bg-slate-800 rounded-lg accent-amber-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[10px] mb-1">
                <span className="text-slate-300">Border</span>
                <span className="font-mono text-amber-300">{design.borderWidth}px</span>
              </div>
              <input
                type="range"
                min={AD_DESIGN_BOUNDS.borderWidth.min}
                max={AD_DESIGN_BOUNDS.borderWidth.max}
                step={AD_DESIGN_BOUNDS.borderWidth.step}
                value={design.borderWidth}
                onChange={(e) => patchDesign({ borderWidth: Number(e.target.value) })}
                className="w-full h-1.5 bg-slate-800 rounded-lg accent-amber-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[10px] mb-1">
                <span className="text-slate-300">Radius</span>
                <span className="font-mono text-amber-300">{design.borderRadius}px</span>
              </div>
              <input
                type="range"
                min={AD_DESIGN_BOUNDS.borderRadius.min}
                max={AD_DESIGN_BOUNDS.borderRadius.max}
                step={AD_DESIGN_BOUNDS.borderRadius.step}
                value={design.borderRadius}
                onChange={(e) => patchDesign({ borderRadius: Number(e.target.value) })}
                className="w-full h-1.5 bg-slate-800 rounded-lg accent-amber-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[10px] mb-1">
                <span className="text-slate-300">Glow</span>
                <span className="font-mono text-amber-300">{design.glowIntensity}px</span>
              </div>
              <input
                type="range"
                min={AD_DESIGN_BOUNDS.glowIntensity.min}
                max={AD_DESIGN_BOUNDS.glowIntensity.max}
                step={AD_DESIGN_BOUNDS.glowIntensity.step}
                value={design.glowIntensity}
                onChange={(e) => patchDesign({ glowIntensity: Number(e.target.value) })}
                className="w-full h-1.5 bg-slate-800 rounded-lg accent-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-900 text-[11px] font-semibold text-slate-200 cursor-pointer min-h-[34px]">
              <input
                type="checkbox"
                checked={design.showBadge}
                disabled={disabled}
                onChange={(e) => patchDesign({ showBadge: e.target.checked })}
                className="w-3.5 h-3.5 rounded border-slate-600 text-amber-500 shrink-0"
              />
              <span>Show Top Tag Badge</span>
            </label>

            <div>
              <input
                type="text"
                value={badgeVal}
                disabled={disabled || !design.showBadge}
                placeholder="SPONSORED AD"
                onChange={(e) => setTextDraft((d) => ({ ...d, badgeText: e.target.value }))}
                onBlur={(e) => {
                  const next = e.target.value.trim() || DEFAULT_SPONSOR_AD_DESIGN.badgeText;
                  setTextDraft((d) => ({ ...d, badgeText: undefined }));
                  if (next !== design.badgeText) patchDesign({ badgeText: next });
                }}
                className="w-full min-h-[34px] px-2.5 text-xs rounded-lg border border-slate-700 bg-slate-900 text-white disabled:opacity-50"
              />
            </div>
          </div>
        </div>
      )}

      {showMotion && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 mb-1">
              Show Duration (sec)
            </label>
            <input
              type="number"
              min={SPONSOR_AD_TIMING_BOUNDS.sponsorAdDurationSeconds.min}
              max={SPONSOR_AD_TIMING_BOUNDS.sponsorAdDurationSeconds.max}
              defaultValue={config.sponsorAdDurationSeconds}
              key={`sp-dur-${config.sponsorAdDurationSeconds}`}
              disabled={disabled}
              onBlur={(e) =>
                void onUpdate({ sponsorAdDurationSeconds: Number(e.target.value) || 12 })
              }
              className="w-full min-h-[34px] px-2.5 text-xs font-mono rounded-lg border border-slate-700 bg-slate-950 text-white"
            />
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-400 mb-1">
              Repeat After (sec)
            </label>
            <input
              type="number"
              min={SPONSOR_AD_TIMING_BOUNDS.sponsorAdRepeatIntervalSeconds.min}
              max={SPONSOR_AD_TIMING_BOUNDS.sponsorAdRepeatIntervalSeconds.max}
              defaultValue={config.sponsorAdRepeatIntervalSeconds}
              key={`sp-rep-${config.sponsorAdRepeatIntervalSeconds}`}
              disabled={disabled}
              onBlur={(e) =>
                void onUpdate({
                  sponsorAdRepeatIntervalSeconds: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full min-h-[34px] px-2.5 text-xs font-mono rounded-lg border border-slate-700 bg-slate-950 text-white"
            />
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-400 mb-1">
              Transition Speed (ms)
            </label>
            <input
              type="number"
              step={50}
              min={SPONSOR_AD_TIMING_BOUNDS.sponsorAdTransitionMs.min}
              max={SPONSOR_AD_TIMING_BOUNDS.sponsorAdTransitionMs.max}
              defaultValue={config.sponsorAdTransitionMs}
              key={`sp-ms-${config.sponsorAdTransitionMs}`}
              disabled={disabled}
              onBlur={(e) =>
                void onUpdate({ sponsorAdTransitionMs: Number(e.target.value) || 450 })
              }
              className="w-full min-h-[34px] px-2.5 text-xs font-mono rounded-lg border border-slate-700 bg-slate-950 text-white"
            />
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-400 mb-1">
              Loop Animation
            </label>
            <select
              value={config.sponsorAdAnimation}
              disabled={disabled}
              onChange={(e) =>
                void onUpdate({ sponsorAdAnimation: e.target.value as SponsorAdAnimation })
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
              value={config.sponsorAdTransition}
              disabled={disabled}
              onChange={(e) =>
                void onUpdate({ sponsorAdTransition: e.target.value as SponsorAdTransition })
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

          <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-950 text-[11px] font-semibold text-slate-200 cursor-pointer self-end min-h-[34px]">
            <input
              type="checkbox"
              checked={config.sponsorAdRepeatContinuously !== false}
              disabled={disabled}
              onChange={(e) =>
                void onUpdate({ sponsorAdRepeatContinuously: e.target.checked })
              }
              className="w-3.5 h-3.5 rounded border-slate-600 text-amber-500 shrink-0"
            />
            <span className="truncate">Repeat Loop</span>
          </label>
        </div>
      )}
    </div>
  );
}
