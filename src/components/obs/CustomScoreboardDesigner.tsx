import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Palette,
  RotateCcw,
  Save,
  Sparkles,
  Type,
} from 'lucide-react';
import type {
  BroadcastOverlayConfig,
  LiveScoreData,
  LiveStreamData,
} from '../../types/index.ts';
import { useEnvBrandLogo } from '../../hooks/useEnvBrandLogo.ts';
import { BRAND_ASSETS } from '../../constants/branding.ts';
import {
  BRAND_LOGO_BOUNDS,
  CUSTOM_DESIGN_BOUNDS,
  CUSTOM_FONT_FAMILIES,
  CUSTOM_FONT_WEIGHTS,
  CUSTOM_LAYOUT_VARIANTS,
  DEFAULT_CUSTOM_SCOREBOARD_DESIGN,
  OVERLAY_POSITIONS,
  mergeOverlayConfigPatch,
  normalizeCustomScoreboardDesign,
  resolveBrandLogoUrl,
  type CustomScoreboardDesign,
  type CustomScoreboardFontFamily,
  type CustomScoreboardFontWeight,
  type CustomScoreboardLayoutVariant,
  type OverlayPosition,
} from '../../utils/overlayConfig.ts';
import {
  DEFAULT_CUSTOM_CANVAS_CONFIG,
  type CustomScoreboardCanvasConfig,
  type ScoreboardDesignerSport,
} from '../../types/scoreboardDesigner.ts';
import { buildOverlayPreviewMockData } from '../../utils/overlayPreviewMockData.ts';
import { ScoreboardCanvasEditor } from './designer/ScoreboardCanvasEditor.tsx';
import { ScoreboardTemplatesPanel } from './designer/ScoreboardTemplatesPanel.tsx';

function mergeDesignerDraftPatch(
  baseConfig: BroadcastOverlayConfig,
  prevDraft: Partial<BroadcastOverlayConfig> | null,
  nextPatch: Partial<BroadcastOverlayConfig>
): Partial<BroadcastOverlayConfig> {
  const prev = prevDraft || {};
  const merged: Partial<BroadcastOverlayConfig> = {
    ...prev,
    ...nextPatch,
  };

  if (nextPatch.customScoreboardDesign) {
    const baseDesign = prev.customScoreboardDesign || baseConfig.customScoreboardDesign;
    merged.customScoreboardDesign = normalizeCustomScoreboardDesign({
      ...baseDesign,
      ...nextPatch.customScoreboardDesign,
      canvasLayout: nextPatch.customScoreboardDesign.canvasLayout
        ? {
            ...(baseDesign?.canvasLayout || DEFAULT_CUSTOM_CANVAS_CONFIG),
            ...nextPatch.customScoreboardDesign.canvasLayout,
          }
        : baseDesign?.canvasLayout,
    });
  }

  if (nextPatch.portraitConfig) {
    const basePortrait = prev.portraitConfig || baseConfig.portraitConfig || {};
    merged.portraitConfig = {
      ...basePortrait,
      ...nextPatch.portraitConfig,
      ...(nextPatch.portraitConfig.customScoreboardDesign
        ? {
            customScoreboardDesign: {
              ...(basePortrait.customScoreboardDesign || {}),
              ...nextPatch.portraitConfig.customScoreboardDesign,
              ...(nextPatch.portraitConfig.customScoreboardDesign.canvasLayout
                ? {
                    canvasLayout: {
                      ...(basePortrait.customScoreboardDesign?.canvasLayout ||
                        DEFAULT_CUSTOM_CANVAS_CONFIG),
                      ...nextPatch.portraitConfig.customScoreboardDesign.canvasLayout,
                    },
                  }
                : {}),
            },
          }
        : {}),
    };
  }

  if (nextPatch.landscapeConfig) {
    const baseLandscape = prev.landscapeConfig || baseConfig.landscapeConfig || {};
    merged.landscapeConfig = {
      ...baseLandscape,
      ...nextPatch.landscapeConfig,
      ...(nextPatch.landscapeConfig.customScoreboardDesign
        ? {
            customScoreboardDesign: {
              ...(baseLandscape.customScoreboardDesign || {}),
              ...nextPatch.landscapeConfig.customScoreboardDesign,
              ...(nextPatch.landscapeConfig.customScoreboardDesign.canvasLayout
                ? {
                    canvasLayout: {
                      ...(baseLandscape.customScoreboardDesign?.canvasLayout ||
                        DEFAULT_CUSTOM_CANVAS_CONFIG),
                      ...nextPatch.landscapeConfig.customScoreboardDesign.canvasLayout,
                    },
                  }
                : {}),
            },
          }
        : {}),
    };
  }

  return merged;
}

interface CustomScoreboardDesignerProps {
  config: BroadcastOverlayConfig;
  onChange: (patch: Partial<BroadcastOverlayConfig>) => void;
  onDraftChange?: (patch: Partial<BroadcastOverlayConfig> | null) => void;
  onSave?: (patch: Partial<BroadcastOverlayConfig>) => Promise<boolean> | boolean | void;
  onApplyFullConfig?: (nextConfig: BroadcastOverlayConfig) => void;
  disabled?: boolean;
  darkSurface?: boolean;
  serverLogoUrl?: string;
  matchId?: string;
  sport?: ScoreboardDesignerSport | 'All';
  stream?: LiveStreamData | null;
  score?: LiveScoreData | null;
}

const POSITION_SHORT_LABELS: Record<OverlayPosition, string> = {
  'top-left': 'Top Left',
  'top-center': 'Top Center',
  'top-right': 'Top Right',
  'bottom-left': 'Bot Left',
  'bottom-center': 'Bot Center',
  'bottom-right': 'Bot Right',
};

const LAYOUT_VARIANT_LABELS: Record<CustomScoreboardLayoutVariant, string> = {
  classic_bar: 'Classic Bar',
  split_wings: 'Split Wings',
  floating_pill: 'Floating Pill',
  angled_ribbon: 'Angled Ribbon',
  compact_tower: 'Compact Bug',
};

const FONT_FAMILY_LABELS: Record<CustomScoreboardFontFamily, string> = {
  display: 'Display',
  sans: 'Clean Sans',
  mono: 'Tech Mono',
};

const FONT_WEIGHT_LABELS: Record<CustomScoreboardFontWeight, string> = {
  bold: 'Bold',
  extrabold: 'ExtraBold',
  black: 'Black',
};

const DESIGNER_PRESETS: Array<{
  id: string;
  label: string;
  swatch: string;
  design: CustomScoreboardDesign;
}> = [
  {
    id: 'neon_cyber',
    label: 'Neon Cyber',
    swatch: 'linear-gradient(135deg, #EC4899 0%, #7C3AED 100%)',
    design: { ...DEFAULT_CUSTOM_SCOREBOARD_DESIGN },
  },
  {
    id: 'championship_gold',
    label: 'Champ Gold',
    swatch: 'linear-gradient(135deg, #F59E0B 0%, #B45309 100%)',
    design: {
      ...DEFAULT_CUSTOM_SCOREBOARD_DESIGN,
      layoutVariant: 'split_wings',
      primaryColor: '#F59E0B',
      secondaryColor: '#38BDF8',
      backgroundColor: '#0B1120',
      backgroundOpacity: 0.94,
      accentColor: '#FBBF24',
      textColor: '#FEFCE8',
      subStripColor: '#050814',
      borderColor: '#F59E0B',
      borderWidth: 2,
      glowColor: '#F59E0B',
      glowIntensity: 18,
      borderRadius: 14,
      fontFamily: 'display',
      fontWeight: 'black',
    },
  },
  {
    id: 'arena_carbon',
    label: 'Arena Carbon',
    swatch: 'linear-gradient(135deg, #EF4444 0%, #1E293B 100%)',
    design: {
      ...DEFAULT_CUSTOM_SCOREBOARD_DESIGN,
      layoutVariant: 'angled_ribbon',
      primaryColor: '#EF4444',
      secondaryColor: '#10B981',
      backgroundColor: '#111827',
      backgroundOpacity: 0.96,
      accentColor: '#F87171',
      textColor: '#F8FAFC',
      subStripColor: '#030712',
      borderColor: '#475569',
      borderWidth: 2,
      glowColor: '#EF4444',
      glowIntensity: 10,
      borderRadius: 6,
      fontFamily: 'mono',
      fontWeight: 'black',
    },
  },
  {
    id: 'clean_ice',
    label: 'Clean Ice',
    swatch: 'linear-gradient(135deg, #E2E8F0 0%, #2563EB 100%)',
    design: {
      ...DEFAULT_CUSTOM_SCOREBOARD_DESIGN,
      layoutVariant: 'floating_pill',
      primaryColor: '#2563EB',
      secondaryColor: '#EA580C',
      backgroundColor: '#F8FAFC',
      backgroundOpacity: 0.95,
      accentColor: '#1D4ED8',
      textColor: '#0F172A',
      subStripColor: '#E2E8F0',
      borderColor: '#94A3B8',
      borderWidth: 2,
      glowColor: '#38BDF8',
      glowIntensity: 8,
      borderRadius: 24,
      fontFamily: 'sans',
      fontWeight: 'extrabold',
      showGradient: false,
    },
  },
];

const COLOR_FIELDS: Array<{
  key: keyof Pick<
    CustomScoreboardDesign,
    | 'primaryColor'
    | 'secondaryColor'
    | 'backgroundColor'
    | 'accentColor'
    | 'textColor'
    | 'subStripColor'
    | 'borderColor'
    | 'glowColor'
  >;
  label: string;
}> = [
  { key: 'primaryColor', label: 'Team A / Left' },
  { key: 'secondaryColor', label: 'Team B / Right' },
  { key: 'backgroundColor', label: 'Bar Base' },
  { key: 'subStripColor', label: 'Sub-Strip' },
  { key: 'accentColor', label: 'Center Accent' },
  { key: 'textColor', label: 'Text Color' },
  { key: 'borderColor', label: 'Border Rim' },
  { key: 'glowColor', label: 'Neon Glow' },
];

export function CustomScoreboardDesigner({
  config,
  onChange,
  onDraftChange,
  onSave,
  onApplyFullConfig,
  disabled = false,
  darkSurface = true,
  serverLogoUrl,
  matchId,
  sport = 'Cricket',
  stream,
  score,
}: CustomScoreboardDesignerProps) {
  const [builderSubTab, setBuilderSubTab] = useState<'canvas' | 'templates' | 'frame'>('canvas');
  const [canvasOrientation, setCanvasOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [logoThumbFailed, setLogoThumbFailed] = useState(false);
  const [draftPatch, setDraftPatch] = useState<Partial<BroadcastOverlayConfig> | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);

  const draftPatchRef = useRef<Partial<BroadcastOverlayConfig> | null>(null);
  const onDraftChangeRef = useRef(onDraftChange);
  onDraftChangeRef.current = onDraftChange;
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;
  const savingDraftRef = useRef(savingDraft);
  savingDraftRef.current = savingDraft;

  const isDirty = Boolean(draftPatch && Object.keys(draftPatch).length > 0);

  const effectiveConfig = useMemo(
    () => (draftPatch ? mergeOverlayConfigPatch(config, draftPatch) : config),
    [config, draftPatch]
  );

  const fallbackMock = useMemo(
    () => buildOverlayPreviewMockData(sport === 'All' ? 'Cricket' : (sport as any)),
    [sport]
  );
  const activeStream = stream || fallbackMock.stream;
  const activeScore = score !== undefined ? score : fallbackMock.score;

  const envLogoUrl = useEnvBrandLogo(serverLogoUrl);
  const effectiveLogoUrl = resolveBrandLogoUrl(effectiveConfig, envLogoUrl) || BRAND_ASSETS.logoWhite;
  const previewLogoUrl = logoThumbFailed ? BRAND_ASSETS.logoWhite : effectiveLogoUrl;
  const hasExplicitEnvLogo =
    Boolean((serverLogoUrl || '').trim()) || (Boolean(envLogoUrl) && envLogoUrl !== BRAND_ASSETS.logoWhite);

  useEffect(() => {
    setLogoThumbFailed(false);
  }, [effectiveLogoUrl]);

  // Reset unsaved draft when switching match
  useEffect(() => {
    draftPatchRef.current = null;
    setDraftPatch(null);
    onDraftChangeRef.current?.(null);
  }, [matchId]);

  const design = normalizeCustomScoreboardDesign(effectiveConfig.customScoreboardDesign);
  const logoSize = effectiveConfig.brandLogoSize ?? BRAND_LOGO_BOUNDS.brandLogoSize.defaultVal;
  const logoOpacity =
    effectiveConfig.brandLogoOpacity ?? BRAND_LOGO_BOUNDS.brandLogoOpacity.defaultVal;
  const logoOffsetX =
    effectiveConfig.brandLogoOffsetX ?? BRAND_LOGO_BOUNDS.brandLogoOffsetX.defaultVal;
  const logoOffsetY =
    effectiveConfig.brandLogoOffsetY ?? BRAND_LOGO_BOUNDS.brandLogoOffsetY.defaultVal;

  const stageDraftPatch = useCallback(
    (patch: Partial<BroadcastOverlayConfig>) => {
      const nextDraft = mergeDesignerDraftPatch(config, draftPatchRef.current, patch);
      draftPatchRef.current = nextDraft;
      setDraftPatch(nextDraft);
      onDraftChangeRef.current?.(nextDraft);
    },
    [config]
  );

  const discardDraft = useCallback(() => {
    draftPatchRef.current = null;
    setDraftPatch(null);
    onDraftChangeRef.current?.(null);
  }, []);

  const triggerSave = useCallback(async () => {
    const payload = draftPatchRef.current;
    if (!payload || Object.keys(payload).length === 0) return;
    if (disabledRef.current || savingDraftRef.current) return;

    setSavingDraft(true);
    try {
      if (onSaveRef.current) {
        const result = await onSaveRef.current(payload);
        if (result === false) {
          return;
        }
      } else {
        onChangeRef.current(payload);
      }
      // Only clear draft if nothing newer was edited while saving
      if (draftPatchRef.current === payload) {
        draftPatchRef.current = null;
        setDraftPatch(null);
        onDraftChangeRef.current?.(null);
      }
    } finally {
      setSavingDraft(false);
    }
  }, []);

  // Global Ctrl+S / Cmd+S shortcut to save custom scoreboard (works even inside inputs)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void triggerSave();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [triggerSave]);

  function updateDesignField(patch: Partial<CustomScoreboardDesign>) {
    const mergedDesign = normalizeCustomScoreboardDesign({
      ...design,
      ...patch,
    });
    stageDraftPatch({
      style: 'custom_designer',
      customScoreboardDesign: mergedDesign,
    });
  }

  function updateLogoNumberField(
    key: 'brandLogoSize' | 'brandLogoOpacity' | 'brandLogoOffsetX' | 'brandLogoOffsetY',
    value: number
  ) {
    stageDraftPatch({ [key]: value });
  }

  const cardBg = darkSurface
    ? 'bg-slate-950 border-slate-800 text-slate-100'
    : 'bg-slate-50 border-slate-200 text-slate-900';
  const subCardBg = darkSurface
    ? 'bg-slate-900/80 border-slate-800'
    : 'bg-white border-slate-200';
  const labelMuted = darkSurface ? 'text-slate-400' : 'text-slate-500';
  const inputCls = darkSurface
    ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500'
    : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400';

  return (
    <div className="space-y-4">
      {/* STICKY MANUAL SAVE BAR (NO AUTO-SAVE) */}
      <div
        className={`sticky top-2 z-20 rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-xl backdrop-blur-md transition-colors ${
          isDirty
            ? 'bg-amber-950/90 border-amber-500/60 text-amber-100'
            : darkSurface
              ? 'bg-slate-950/90 border-slate-800 text-slate-200'
              : 'bg-white/95 border-slate-200 text-slate-800'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {isDirty ? (
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-wider truncate">
              {savingDraft
                ? 'Saving Changes...'
                : isDirty
                  ? 'Unsaved Custom Scoreboard Changes'
                  : 'All Changes Saved'}
            </p>
            <p className={`text-[10px] truncate ${isDirty ? 'text-amber-200/80' : labelMuted}`}>
              {isDirty
                ? 'Live editing is local & smooth — press Save or Ctrl+S to publish.'
                : 'Auto-save is off. Edit freely, then save once with Save or Ctrl+S.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isDirty && (
            <button
              type="button"
              disabled={disabled || savingDraft}
              onClick={discardDraft}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-400/40 bg-slate-950/60 hover:bg-slate-900 text-[11px] font-bold text-amber-100 disabled:opacity-50"
            >
              <RotateCcw className="w-3 h-3" />
              Discard
            </button>
          )}
          <button
            type="button"
            disabled={!isDirty || disabled || savingDraft}
            onClick={() => void triggerSave()}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[11px] font-extrabold uppercase tracking-wider transition-all ${
              isDirty && !disabled && !savingDraft
                ? 'bg-orange-500 hover:bg-orange-400 text-slate-950 shadow-lg shadow-orange-500/25 cursor-pointer'
                : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
            }`}
          >
            <Save className="w-3.5 h-3.5" />
            <span>{savingDraft ? 'Saving...' : 'Save Changes (Ctrl+S)'}</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: BROADCAST BRAND LOGO PLACEMENT & SIZE */}
      <div className={`rounded-xl border p-3.5 space-y-3 ${cardBg}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-pink-500 shrink-0" />
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider">
                Broadcast Logo Overlay (All Screens)
              </h3>
              <p className={`text-[10px] ${labelMuted}`}>
                Position &amp; resize your brand logo across OBS, Control Room &amp; Player
              </p>
            </div>
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={effectiveConfig.showBrandLogo !== false}
              disabled={disabled}
              onChange={(e) => stageDraftPatch({ showBrandLogo: e.target.checked })}
              className="w-4 h-4 rounded border-slate-500 text-pink-500"
            />
            <span>Show</span>
          </label>
        </div>

        {/* .env / Default Logo Source Preview */}
        <div className={`rounded-lg border p-2.5 flex items-center gap-3 ${subCardBg}`}>
          <div className="w-20 h-12 rounded-md bg-slate-900/90 border border-slate-700/70 flex items-center justify-center p-1 shrink-0 overflow-hidden">
            <img
              src={previewLogoUrl}
              alt="Broadcast Logo Preview"
              referrerPolicy="no-referrer"
              onError={() => {
                if (previewLogoUrl !== BRAND_ASSETS.logoWhite) setLogoThumbFailed(true);
              }}
              className="max-h-full max-w-full object-contain"
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-semibold">
              {hasExplicitEnvLogo && !logoThumbFailed
                ? 'Active .env Brand Logo'
                : 'Default Folder Brand Logo'}
            </p>
            <p className={`text-[10px] truncate ${labelMuted}`}>
              {hasExplicitEnvLogo && !logoThumbFailed
                ? effectiveLogoUrl
                : 'Showing assets/branding/logo-white.png (override with VITE_BRAND_LOGO_URL in .env).'}
            </p>
          </div>
        </div>

        {/* Logo 6-Position Grid */}
        <div className="space-y-1.5">
          <span className={`block text-[10px] font-bold uppercase tracking-wider ${labelMuted}`}>
            Logo Corner / Position
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {OVERLAY_POSITIONS.map((pos) => {
              const active = (effectiveConfig.brandLogoPosition || 'top-left') === pos;
              return (
                <button
                  key={pos}
                  type="button"
                  disabled={disabled}
                  onClick={() => stageDraftPatch({ brandLogoPosition: pos })}
                  className={`min-h-[32px] px-2 py-1 text-[11px] font-semibold rounded-lg border transition-colors ${
                    active
                      ? 'bg-pink-600 text-white border-pink-500'
                      : darkSurface
                        ? 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {POSITION_SHORT_LABELS[pos]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Logo Size, Opacity & Offsets */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className={`p-2 rounded-lg border space-y-1 ${subCardBg}`}>
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold">Logo Size</span>
              <span className="font-mono font-bold text-pink-400">{logoSize}px</span>
            </div>
            <input
              type="range"
              min={BRAND_LOGO_BOUNDS.brandLogoSize.min}
              max={BRAND_LOGO_BOUNDS.brandLogoSize.max}
              step={BRAND_LOGO_BOUNDS.brandLogoSize.step}
              value={logoSize}
              onChange={(e) => updateLogoNumberField('brandLogoSize', Number(e.target.value))}
              className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-pink-500"
            />
          </div>

          <div className={`p-2 rounded-lg border space-y-1 ${subCardBg}`}>
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold">Opacity</span>
              <span className="font-mono font-bold text-pink-400">
                {Math.round(logoOpacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={BRAND_LOGO_BOUNDS.brandLogoOpacity.min}
              max={BRAND_LOGO_BOUNDS.brandLogoOpacity.max}
              step={BRAND_LOGO_BOUNDS.brandLogoOpacity.step}
              value={logoOpacity}
              onChange={(e) => updateLogoNumberField('brandLogoOpacity', Number(e.target.value))}
              className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-pink-500"
            />
          </div>

          <div className={`p-2 rounded-lg border space-y-1 ${subCardBg}`}>
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold">Edge Margin X</span>
              <span className="font-mono font-bold text-pink-400">{logoOffsetX}px</span>
            </div>
            <input
              type="range"
              min={BRAND_LOGO_BOUNDS.brandLogoOffsetX.min}
              max={BRAND_LOGO_BOUNDS.brandLogoOffsetX.max}
              step={BRAND_LOGO_BOUNDS.brandLogoOffsetX.step}
              value={logoOffsetX}
              onChange={(e) => updateLogoNumberField('brandLogoOffsetX', Number(e.target.value))}
              className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-pink-500"
            />
          </div>

          <div className={`p-2 rounded-lg border space-y-1 ${subCardBg}`}>
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold">Edge Margin Y</span>
              <span className="font-mono font-bold text-pink-400">{logoOffsetY}px</span>
            </div>
            <input
              type="range"
              min={BRAND_LOGO_BOUNDS.brandLogoOffsetY.min}
              max={BRAND_LOGO_BOUNDS.brandLogoOffsetY.max}
              step={BRAND_LOGO_BOUNDS.brandLogoOffsetY.step}
              value={logoOffsetY}
              onChange={(e) => updateLogoNumberField('brandLogoOffsetY', Number(e.target.value))}
              className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-pink-500"
            />
          </div>
        </div>
      </div>

      {/* SECTION 2: CUSTOM SCOREBOARD DESIGNER */}
      <div className={`rounded-xl border p-3.5 space-y-3.5 ${cardBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-purple-400 shrink-0" />
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider">
                Custom Scoreboard Builder
              </h3>
              <p className={`text-[10px] ${labelMuted}`}>
                Build your own broadcast scoreboard with custom palette, borders, glow &amp; fonts
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {effectiveConfig.style !== 'custom_designer' && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => stageDraftPatch({ style: 'custom_designer' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold rounded-lg bg-purple-600 hover:bg-purple-500 text-white"
              >
                <Sparkles className="w-3 h-3" />
                <span>Use Custom Style</span>
              </button>
            )}
            <button
              type="button"
              disabled={disabled}
              onClick={() =>
                stageDraftPatch({
                  style: 'custom_designer',
                  customScoreboardDesign: { ...DEFAULT_CUSTOM_SCOREBOARD_DESIGN },
                })
              }
              className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded-lg border border-slate-600 hover:bg-slate-700/30"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Studio Mode Sub-Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1 rounded-xl border border-slate-800 bg-slate-900/90">
          {(
            [
              { id: 'canvas', label: 'Drag & Drop Canvas', icon: LayoutGrid },
              { id: 'templates', label: 'Templates & Versions', icon: Layers },
              { id: 'frame', label: 'Frame & Palette', icon: Palette },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = builderSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setBuilderSubTab(tab.id)}
                className={`flex-1 min-w-[120px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                  active
                    ? 'bg-purple-600 text-white shadow'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {builderSubTab === 'canvas' && (() => {
          const activeCanvas: CustomScoreboardCanvasConfig =
            canvasOrientation === 'portrait'
              ? effectiveConfig.portraitConfig?.customScoreboardDesign?.canvasLayout ||
                effectiveConfig.customScoreboardDesign.canvasLayout ||
                DEFAULT_CUSTOM_CANVAS_CONFIG
              : effectiveConfig.landscapeConfig?.customScoreboardDesign?.canvasLayout ||
                effectiveConfig.customScoreboardDesign.canvasLayout ||
                DEFAULT_CUSTOM_CANVAS_CONFIG;

          const handleCanvasChange = (nextCanvas: CustomScoreboardCanvasConfig) => {
            if (canvasOrientation === 'portrait') {
              stageDraftPatch({
                style: 'custom_designer',
                portraitConfig: {
                  ...(effectiveConfig.portraitConfig || {}),
                  style: 'custom_designer',
                  customScoreboardDesign: {
                    ...(effectiveConfig.portraitConfig?.customScoreboardDesign || {}),
                    canvasLayout: nextCanvas,
                  },
                },
              });
            } else {
              stageDraftPatch({
                style: 'custom_designer',
                customScoreboardDesign: {
                  ...effectiveConfig.customScoreboardDesign,
                  canvasLayout: nextCanvas,
                },
                landscapeConfig: {
                  ...(effectiveConfig.landscapeConfig || {}),
                  style: 'custom_designer',
                  customScoreboardDesign: {
                    ...(effectiveConfig.landscapeConfig?.customScoreboardDesign || {}),
                    canvasLayout: nextCanvas,
                  },
                },
              });
            }
          };

          return (
            <ScoreboardCanvasEditor
              canvas={activeCanvas}
              orientation={canvasOrientation}
              sport={sport}
              matchId={matchId}
              stream={activeStream}
              score={activeScore}
              config={effectiveConfig}
              onChange={handleCanvasChange}
              onOrientationChange={setCanvasOrientation}
              disabled={disabled || savingDraft}
            />
          );
        })()}

        {builderSubTab === 'templates' && (
          <ScoreboardTemplatesPanel
            matchId={matchId || activeStream.id}
            sport={sport}
            config={effectiveConfig}
            disabled={disabled || savingDraft}
            onApplyLiveResult={(nextCfg) => {
              discardDraft();
              if (onApplyFullConfig) {
                onApplyFullConfig(nextCfg);
              } else {
                onChange(nextCfg);
              }
            }}
          />
        )}

        {builderSubTab === 'frame' && (
          <>

        {/* Starter Palettes */}
        <div className="space-y-1.5">
          <span className={`block text-[10px] font-bold uppercase tracking-wider ${labelMuted}`}>
            Quick Starter Templates
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {DESIGNER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                disabled={disabled}
                onClick={() =>
                  stageDraftPatch({
                    style: 'custom_designer',
                    customScoreboardDesign: { ...preset.design },
                  })
                }
                className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${subCardBg} hover:border-purple-500`}
              >
                <span
                  style={{ background: preset.swatch }}
                  className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/30"
                />
                <span className="truncate">{preset.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Layout Structure Variant */}
        <div className="space-y-1.5">
          <span className={`block text-[10px] font-bold uppercase tracking-wider ${labelMuted}`}>
            Frame Geometry
          </span>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
            {CUSTOM_LAYOUT_VARIANTS.map((variant) => {
              const active = design.layoutVariant === variant;
              return (
                <button
                  key={variant}
                  type="button"
                  disabled={disabled}
                  onClick={() => updateDesignField({ layoutVariant: variant })}
                  className={`px-2 py-1.5 rounded-lg border text-[10px] font-bold transition-colors ${
                    active
                      ? 'bg-purple-600 text-white border-purple-500'
                      : darkSurface
                        ? 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {LAYOUT_VARIANT_LABELS[variant]}
                </button>
              );
            })}
          </div>
        </div>

        {/* 8 Color Pickers */}
        <div className="space-y-1.5">
          <span className={`block text-[10px] font-bold uppercase tracking-wider ${labelMuted}`}>
            Custom Colors
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {COLOR_FIELDS.map((cf) => (
              <label
                key={cf.key}
                className={`flex items-center gap-2 px-2 py-1.5 rounded-lg border cursor-pointer ${subCardBg}`}
              >
                <input
                  type="color"
                  value={design[cf.key]}
                  disabled={disabled}
                  onChange={(e) => updateDesignField({ [cf.key]: e.target.value.toUpperCase() })}
                  className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer shrink-0"
                />
                <div className="min-w-0">
                  <span className="block text-[10px] font-semibold truncate">{cf.label}</span>
                  <span className={`block text-[9px] font-mono ${labelMuted}`}>
                    {design[cf.key]}
                  </span>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Frame Geometry Sliders */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className={`p-2 rounded-lg border space-y-1 ${subCardBg}`}>
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold">Background Opacity</span>
              <span className="font-mono font-bold text-purple-400">
                {Math.round(design.backgroundOpacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={CUSTOM_DESIGN_BOUNDS.backgroundOpacity.min}
              max={CUSTOM_DESIGN_BOUNDS.backgroundOpacity.max}
              step={CUSTOM_DESIGN_BOUNDS.backgroundOpacity.step}
              value={design.backgroundOpacity}
              onChange={(e) => updateDesignField({ backgroundOpacity: Number(e.target.value) })}
              className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
            />
          </div>

          <div className={`p-2 rounded-lg border space-y-1 ${subCardBg}`}>
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold">Corner Radius</span>
              <span className="font-mono font-bold text-purple-400">{design.borderRadius}px</span>
            </div>
            <input
              type="range"
              min={CUSTOM_DESIGN_BOUNDS.borderRadius.min}
              max={CUSTOM_DESIGN_BOUNDS.borderRadius.max}
              step={CUSTOM_DESIGN_BOUNDS.borderRadius.step}
              value={design.borderRadius}
              onChange={(e) => updateDesignField({ borderRadius: Number(e.target.value) })}
              className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
            />
          </div>

          <div className={`p-2 rounded-lg border space-y-1 ${subCardBg}`}>
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold">Border Width</span>
              <span className="font-mono font-bold text-purple-400">{design.borderWidth}px</span>
            </div>
            <input
              type="range"
              min={CUSTOM_DESIGN_BOUNDS.borderWidth.min}
              max={CUSTOM_DESIGN_BOUNDS.borderWidth.max}
              step={CUSTOM_DESIGN_BOUNDS.borderWidth.step}
              value={design.borderWidth}
              onChange={(e) => updateDesignField({ borderWidth: Number(e.target.value) })}
              className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
            />
          </div>

          <div className={`p-2 rounded-lg border space-y-1 ${subCardBg}`}>
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold">Neon Glow</span>
              <span className="font-mono font-bold text-purple-400">{design.glowIntensity}px</span>
            </div>
            <input
              type="range"
              min={CUSTOM_DESIGN_BOUNDS.glowIntensity.min}
              max={CUSTOM_DESIGN_BOUNDS.glowIntensity.max}
              step={CUSTOM_DESIGN_BOUNDS.glowIntensity.step}
              value={design.glowIntensity}
              onChange={(e) => updateDesignField({ glowIntensity: Number(e.target.value) })}
              className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
            />
          </div>
        </div>

        {/* Typography & Feature Toggles */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <span className={`flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider ${labelMuted}`}>
              <Type className="w-3 h-3" />
              Font Family
            </span>
            <select
              value={design.fontFamily}
              disabled={disabled}
              onChange={(e) =>
                updateDesignField({ fontFamily: e.target.value as CustomScoreboardFontFamily })
              }
              className={`w-full min-h-[34px] px-2.5 text-xs font-semibold rounded-lg border ${inputCls}`}
            >
              {CUSTOM_FONT_FAMILIES.map((ff) => (
                <option key={ff} value={ff}>
                  {FONT_FAMILY_LABELS[ff]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <span className={`block text-[10px] font-bold uppercase tracking-wider ${labelMuted}`}>
              Font Weight
            </span>
            <select
              value={design.fontWeight}
              disabled={disabled}
              onChange={(e) =>
                updateDesignField({ fontWeight: e.target.value as CustomScoreboardFontWeight })
              }
              className={`w-full min-h-[34px] px-2.5 text-xs font-semibold rounded-lg border ${inputCls}`}
            >
              {CUSTOM_FONT_WEIGHTS.map((fw) => (
                <option key={fw} value={fw}>
                  {FONT_WEIGHT_LABELS[fw]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {(
            [
              { key: 'showBorders', label: 'Show Borders' },
              { key: 'showGradient', label: 'Team Gradient' },
              { key: 'showShadow', label: 'Drop Shadow' },
              { key: 'showDivider', label: 'Center Divider' },
              { key: 'showTelemetryBar', label: 'Sub-Strip Stats' },
            ] as const
          ).map((tog) => (
            <label
              key={tog.key}
              className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${subCardBg}`}
            >
              <span className="truncate">{tog.label}</span>
              <input
                type="checkbox"
                checked={design[tog.key]}
                disabled={disabled}
                onChange={(e) => updateDesignField({ [tog.key]: e.target.checked })}
                className="w-3.5 h-3.5 rounded border-slate-500 text-purple-500 shrink-0"
              />
            </label>
          ))}
        </div>
          </>
        )}
      </div>
    </div>
  );
}
