import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Eye,
  EyeOff,
  Megaphone,
  Pause,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Save,
  ShieldAlert,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import type { BroadcastOverlayConfig } from '../../../types/index.ts';
import {
  DEFAULT_LOWER_THIRD_SYSTEM,
  LOWER_THIRD_CATEGORY_META,
  LOWER_THIRD_PRIORITY,
  LOWER_THIRD_TRANSITIONS,
  type LowerThirdAutoRule,
  type LowerThirdCategory,
  type LowerThirdMatchEventTrigger,
  type LowerThirdOverlayTemplate,
  type LowerThirdPositionPreset,
  type LowerThirdSystemConfig,
  type LowerThirdTransitionType,
  type LowerThirdTriggerKind,
} from '../../../types/scoreboardDesigner.ts';
import { normalizeLowerThirdSystemConfig } from '../../../utils/scoreboardCanvasNormalizer.ts';
import { createDefaultLowerThirdOverlay } from '../../../utils/scoreboardDataResolver.ts';
import { scoreboardDesignerService } from '../../../services/obs/scoreboardDesignerService.ts';

interface LowerThirdOverlayStudioProps {
  matchId: string;
  config: BroadcastOverlayConfig;
  onSyncConfig: (nextConfig: BroadcastOverlayConfig) => void;
  disabled?: boolean;
}

const MATCH_EVENT_OPTIONS: Array<{ value: LowerThirdMatchEventTrigger; label: string }> = [
  { value: 'OVER_END', label: 'End of Over (Cricket)' },
  { value: 'INNINGS_BREAK', label: 'Innings Break' },
  { value: 'TIMEOUT', label: 'Team / Technical Timeout' },
  { value: 'HALF_TIME', label: 'Half-Time Break' },
  { value: 'SET_BREAK', label: 'Between Sets (Volleyball)' },
  { value: 'MATCH_STARTING', label: 'Match Starting' },
  { value: 'MATCH_COMPLETED', label: 'Match Completed' },
];

const POSITION_PRESETS: Array<{ value: LowerThirdPositionPreset; label: string }> = [
  { value: 'scoreboard_area', label: 'Replace Scoreboard Area' },
  { value: 'bottom-center', label: 'Bottom Center' },
  { value: 'bottom-left', label: 'Bottom Left' },
  { value: 'bottom-right', label: 'Bottom Right' },
  { value: 'top-center', label: 'Top Center' },
  { value: 'top-left', label: 'Top Left' },
  { value: 'top-right', label: 'Top Right' },
  { value: 'center', label: 'Center Stage' },
  { value: 'custom', label: 'Custom X/Y %' },
];

export function LowerThirdOverlayStudio({
  matchId,
  config,
  onSyncConfig,
  disabled = false,
}: LowerThirdOverlayStudioProps) {
  const serverLts = normalizeLowerThirdSystemConfig(
    config.lowerThirdSystem || DEFAULT_LOWER_THIRD_SYSTEM
  );

  const [savedOverlays, setSavedOverlays] = useState<LowerThirdOverlayTemplate[]>(
    serverLts.savedOverlays
  );
  const [autoRules, setAutoRules] = useState<LowerThirdAutoRule[]>(serverLts.autoRules);
  const [selectedId, setSelectedId] = useState<string>(
    serverLts.savedOverlays[0]?.id || ''
  );
  const [geomMode, setGeomMode] = useState<'landscape' | 'portrait'>('landscape');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const [remainingSec, setRemainingSec] = useState<number | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setSavedOverlays(serverLts.savedOverlays);
    setAutoRules(serverLts.autoRules);
    if (!selectedId && serverLts.savedOverlays[0]?.id) {
      setSelectedId(serverLts.savedOverlays[0].id);
    }
  }, [config.version]);

  useEffect(() => {
    const expIso = serverLts.activeOverlay?.expiresAtIso;
    if (!expIso) {
      setRemainingSec(null);
      return;
    }
    const updateRem = () => {
      const diff = Math.max(0, Math.ceil((Date.parse(expIso) - Date.now()) / 1000));
      setRemainingSec(diff);
    };
    updateRem();
    const timer = window.setInterval(updateRem, 1000);
    return () => window.clearInterval(timer);
  }, [serverLts.activeOverlay?.instanceId, serverLts.activeOverlay?.expiresAtIso]);

  const selectedOverlay =
    savedOverlays.find((o) => o.id === selectedId) || savedOverlays[0] || null;

  const runControl = async (
    command: Parameters<typeof scoreboardDesignerService.controlLowerThirdLive>[1]['command'],
    extra?: { overlay?: LowerThirdOverlayTemplate; overlayId?: string; durationSeconds?: number }
  ) => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await scoreboardDesignerService.controlLowerThirdLive(matchId, {
        command,
        ...extra,
      });
      onSyncConfig(res.overlayConfig);
      setStatusMsg({ tone: 'ok', text: `Live control executed: ${command.replace(/_/g, ' ')}` });
    } catch (err: any) {
      setStatusMsg({
        tone: 'err',
        text: err?.response?.data?.message || 'Control command rejected or failed.',
      });
    } finally {
      setBusy(false);
    }
  };

  const persistLibrary = async (
    nextOverlays: LowerThirdOverlayTemplate[],
    nextRules: LowerThirdAutoRule[]
  ) => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await scoreboardDesignerService.saveLowerThirdLibrary(matchId, {
        savedOverlays: nextOverlays,
        autoRules: nextRules,
      });
      onSyncConfig(res.overlayConfig);
      setStatusMsg({ tone: 'ok', text: 'Saved lower-third overlays & auto rules.' });
    } catch (err: any) {
      setStatusMsg({
        tone: 'err',
        text: err?.response?.data?.message || 'Failed to save lower-third library.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleAddCategory = (category: LowerThirdCategory) => {
    const created = createDefaultLowerThirdOverlay(category);
    const nextList = [created, ...savedOverlays];
    setSavedOverlays(nextList);
    setSelectedId(created.id);
  };

  const updateSelected = (patch: Partial<LowerThirdOverlayTemplate>) => {
    if (!selectedOverlay) return;
    setSavedOverlays((prev) =>
      prev.map((o) => (o.id === selectedOverlay.id ? { ...o, ...patch } : o))
    );
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedOverlay) return;
    setUploading(true);
    try {
      const url = await scoreboardDesignerService.uploadGraphicsAsset({
        file,
        name: selectedOverlay.name || file.name,
        assetType: selectedOverlay.category === 'sponsor_banner' ? 'logo' : 'banner',
        matchId,
      });
      updateSelected({ imageUrl: url });
    } catch {
      setStatusMsg({ tone: 'err', text: 'Image upload failed (PNG/JPG/WebP max 5MB).' });
    } finally {
      setUploading(false);
    }
  };

  const handleAddAutoRule = () => {
    if (savedOverlays.length === 0) {
      setStatusMsg({ tone: 'err', text: 'Create at least one overlay item first before adding a schedule rule.' });
      return;
    }
    const newRule: LowerThirdAutoRule = {
      id: `rule_${Date.now().toString(36)}`,
      name: `Auto Rule ${autoRules.length + 1}`,
      enabled: true,
      triggerKind: 'match_event',
      intervalMinutes: 10,
      matchEvent: 'OVER_END',
      durationSeconds: 15,
      skipDuringCriticalPlay: true,
      overlayId: selectedOverlay?.id || savedOverlays[0].id,
      lastTriggeredAtIso: null,
    };
    setAutoRules((prev) => [newRule, ...prev]);
  };

  const activeOv = serverLts.activeOverlay;

  return (
    <div className="space-y-4">
      {/* 1. LIVE PRIORITY & MANUAL CONTROL DECK */}
      <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-slate-100 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-rose-500 shrink-0" />
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider">
                Live Lower-Third Replacement Control Deck
              </h3>
              <p className="text-[10px] text-slate-400">
                Priority: Emergency (100) &gt; Manual Announce (80) &gt; Manual Ad (60) &gt; Scheduled (40) &gt; Scoreboard (20)
              </p>
            </div>
          </div>

          <span
            className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
              activeOv
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : serverLts.scoreboardVisible
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-slate-800 text-slate-300 border border-slate-700'
            }`}
          >
            {activeOv
              ? `LIVE: ${activeOv.overlay.name} (P${activeOv.priority})${remainingSec !== null ? ` · ${remainingSec}s` : ''}`
              : serverLts.scoreboardVisible
                ? 'SCOREBOARD LIVE (P20)'
                : 'LOWER-THIRD HIDDEN'}
          </span>
        </div>

        {/* Manual Control Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          <button
            type="button"
            disabled={disabled || busy}
            onClick={() => runControl('SHOW_SCOREBOARD')}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold"
          >
            <Eye className="w-3.5 h-3.5" />
            Show Scoreboard
          </button>
          <button
            type="button"
            disabled={disabled || busy}
            onClick={() => runControl('HIDE_SCOREBOARD')}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-[11px] font-bold"
          >
            <EyeOff className="w-3.5 h-3.5" />
            Hide Scoreboard
          </button>
          <button
            type="button"
            disabled={disabled || busy || !activeOv}
            onClick={() => runControl('RETURN_TO_SCOREBOARD')}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-[11px] font-bold"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Return Scoreboard
          </button>
          <button
            type="button"
            disabled={disabled || busy || !activeOv}
            onClick={() => runControl('STOP_CURRENT_OVERLAY')}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-rose-700/70 bg-rose-950/60 text-rose-200 disabled:opacity-40 text-[11px] font-bold"
          >
            <Square className="w-3.5 h-3.5" />
            Stop Overlay Now
          </button>
          <button
            type="button"
            disabled={disabled || busy}
            onClick={() =>
              runControl(serverLts.autoOverlaysPaused ? 'RESUME_AUTO_OVERLAYS' : 'PAUSE_AUTO_OVERLAYS')
            }
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border text-[11px] font-bold ${
              serverLts.autoOverlaysPaused
                ? 'border-amber-500 bg-amber-500/20 text-amber-200'
                : 'border-slate-700 bg-slate-900 text-slate-200'
            }`}
          >
            {serverLts.autoOverlaysPaused ? (
              <>
                <Play className="w-3.5 h-3.5" />
                Resume Auto Rules
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5" />
                Pause Auto Rules
              </>
            )}
          </button>
          <button
            type="button"
            disabled={disabled || busy}
            onClick={() =>
              runControl('SHOW_OVERLAY', {
                overlay: createDefaultLowerThirdOverlay('emergency_info'),
              })
            }
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            Emergency Notice (P{LOWER_THIRD_PRIORITY.EMERGENCY_INFO})
          </button>
        </div>

        {statusMsg && (
          <div
            className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border ${
              statusMsg.tone === 'ok'
                ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300'
                : 'border-rose-500/40 bg-rose-950/40 text-rose-300'
            }`}
          >
            {statusMsg.text}
          </div>
        )}
      </div>

      {/* 2. 8-CATEGORY OVERLAY LIBRARY & BUILDER */}
      <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-slate-100 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-amber-400 shrink-0" />
            <div>
              <h4 className="text-xs font-extrabold uppercase tracking-wider">
                Create Overlay (All 8 Broadcast Categories)
              </h4>
              <p className="text-[10px] text-slate-400">
                Smoothly replace or accompany the scoreboard on OBS, Portrait &amp; Landscape Player
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={disabled || busy}
            onClick={() => persistLibrary(savedOverlays, autoRules)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold"
          >
            <Save className="w-3.5 h-3.5" />
            Save Overlays &amp; Rules
          </button>
        </div>

        {/* 8 Category Quick-Add Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {LOWER_THIRD_CATEGORY_META.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleAddCategory(cat.id)}
              className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border border-slate-800 bg-slate-900 hover:border-orange-500/70 text-left"
            >
              <span
                style={{ background: cat.accentHex }}
                className="w-2.5 h-2.5 rounded-full shrink-0"
              />
              <span className="text-[10px] font-bold truncate">+ {cat.shortLabel}</span>
            </button>
          ))}
        </div>

        {/* Saved Overlays List */}
        {savedOverlays.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {savedOverlays.map((ov) => {
              const isSel = ov.id === selectedOverlay?.id;
              return (
                <div
                  key={ov.id}
                  onClick={() => setSelectedId(ov.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                    isSel
                      ? 'border-orange-500 bg-orange-500/20 text-white'
                      : 'border-slate-800 bg-slate-900 text-slate-300'
                  }`}
                >
                  <span className="truncate max-w-[140px]">{ov.name}</span>
                  <button
                    type="button"
                    title="Trigger Live Now"
                    onClick={(e) => {
                      e.stopPropagation();
                      void runControl('SHOW_OVERLAY', { overlay: ov });
                    }}
                    className="px-1.5 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[9px] font-black"
                  >
                    LIVE
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Selected Overlay Editor */}
        {selectedOverlay && (
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
              <div className="flex flex-wrap items-center gap-2 flex-1">
                <input
                  type="text"
                  value={selectedOverlay.name}
                  onChange={(e) => updateSelected({ name: e.target.value })}
                  className="min-w-[160px] flex-1 px-2.5 py-1 text-xs font-bold rounded border border-slate-700 bg-slate-950 text-white"
                />
                <select
                  value={selectedOverlay.category}
                  onChange={(e) =>
                    updateSelected({ category: e.target.value as LowerThirdCategory })
                  }
                  className="px-2 py-1 text-xs font-semibold rounded border border-slate-700 bg-slate-950 text-white"
                >
                  {LOWER_THIRD_CATEGORY_META.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={disabled || busy}
                  onClick={() => runControl('SHOW_OVERLAY', { overlay: selectedOverlay })}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                >
                  <Play className="w-3 h-3" />
                  Launch Live
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const remaining = savedOverlays.filter((o) => o.id !== selectedOverlay.id);
                    setSavedOverlays(remaining);
                    setSelectedId(remaining[0]?.id || '');
                  }}
                  className="p-1.5 rounded border border-red-800/70 bg-red-950/60 text-red-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Text & Promotional Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="space-y-0.5">
                <span className="text-[9px] font-bold uppercase text-slate-400">Badge Label</span>
                <input
                  type="text"
                  value={selectedOverlay.badgeText}
                  onChange={(e) => updateSelected({ badgeText: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-700 bg-slate-950 text-white"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[9px] font-bold uppercase text-slate-400">Duration (sec, 0=manual)</span>
                <input
                  type="number"
                  min={0}
                  max={3600}
                  value={selectedOverlay.durationSeconds}
                  onChange={(e) => updateSelected({ durationSeconds: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-700 bg-slate-950 text-white"
                />
              </label>
              <label className="space-y-0.5 sm:col-span-2">
                <span className="text-[9px] font-bold uppercase text-slate-400">Main Headline / Message</span>
                <input
                  type="text"
                  value={selectedOverlay.headline}
                  onChange={(e) => updateSelected({ headline: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-700 bg-slate-950 text-white"
                />
              </label>
              <label className="space-y-0.5 sm:col-span-2">
                <span className="text-[9px] font-bold uppercase text-slate-400">Subtitle / Details</span>
                <input
                  type="text"
                  value={selectedOverlay.subtitle}
                  onChange={(e) => updateSelected({ subtitle: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-700 bg-slate-950 text-white"
                />
              </label>
            </div>

            {/* Promo Offer Specific Fields */}
            {selectedOverlay.category === 'promotional_offer' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-2 rounded-lg border border-emerald-500/30 bg-emerald-950/20">
                <label className="space-y-0.5">
                  <span className="text-[9px] font-bold uppercase text-emerald-300">Discount Tag</span>
                  <input
                    type="text"
                    placeholder="25% OFF"
                    value={selectedOverlay.discountText || ''}
                    onChange={(e) => updateSelected({ discountText: e.target.value })}
                    className="w-full px-2 py-1 text-xs rounded border border-slate-700 bg-slate-950 text-white"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[9px] font-bold uppercase text-emerald-300">Coupon Code</span>
                  <input
                    type="text"
                    placeholder="MAIDAN25"
                    value={selectedOverlay.couponCode || ''}
                    onChange={(e) => updateSelected({ couponCode: e.target.value })}
                    className="w-full px-2 py-1 text-xs rounded border border-slate-700 bg-slate-950 text-white"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[9px] font-bold uppercase text-emerald-300">Valid Until Label</span>
                  <input
                    type="text"
                    placeholder="Ends tonight"
                    value={selectedOverlay.validUntilText || ''}
                    onChange={(e) => updateSelected({ validUntilText: e.target.value })}
                    className="w-full px-2 py-1 text-xs rounded border border-slate-700 bg-slate-950 text-white"
                  />
                </label>
              </div>
            )}

            {/* Media, CTA & QR */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="space-y-1 sm:col-span-2">
                <span className="text-[9px] font-bold uppercase text-slate-400">
                  Banner / Logo Image (Upload or URL)
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="https://... or upload PNG/JPG/WebP"
                    value={selectedOverlay.imageUrl}
                    onChange={(e) => updateSelected({ imageUrl: e.target.value })}
                    className="flex-1 px-2.5 py-1.5 text-xs rounded border border-slate-700 bg-slate-950 text-white"
                  />
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleUploadImage}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => imageInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {uploading ? 'Uploading...' : 'Upload'}
                  </button>
                </div>
              </div>
              <label className="space-y-0.5">
                <span className="text-[9px] font-bold uppercase text-slate-400">CTA Button Text</span>
                <input
                  type="text"
                  placeholder="Visit Partner"
                  value={selectedOverlay.ctaText}
                  onChange={(e) => updateSelected({ ctaText: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-700 bg-slate-950 text-white"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[9px] font-bold uppercase text-slate-400">CTA / QR Link URL</span>
                <input
                  type="text"
                  placeholder="https://..."
                  value={selectedOverlay.qrUrl || selectedOverlay.ctaUrl}
                  onChange={(e) => updateSelected({ qrUrl: e.target.value, ctaUrl: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-700 bg-slate-950 text-white"
                />
              </label>
            </div>

            {/* Ticker & Replacement & Output Targets */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedOverlay.replaceScoreboardArea}
                  onChange={(e) => updateSelected({ replaceScoreboardArea: e.target.checked })}
                  className="w-3.5 h-3.5 rounded text-orange-500"
                />
                <span>Replace Scoreboard Bar</span>
              </label>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedOverlay.tickerMode}
                  onChange={(e) => updateSelected({ tickerMode: e.target.checked })}
                  className="w-3.5 h-3.5 rounded text-orange-500"
                />
                <span>Scrolling Ticker Mode</span>
              </label>
              {(
                [
                  { k: 'obs', label: 'OBS' },
                  { k: 'viewer', label: 'Player' },
                  { k: 'landscape', label: 'Landscape' },
                  { k: 'portrait', label: 'Portrait' },
                ] as const
              ).map((t) => (
                <label key={t.k} className="inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedOverlay.outputTargets[t.k]}
                    onChange={(e) =>
                      updateSelected({
                        outputTargets: { ...selectedOverlay.outputTargets, [t.k]: e.target.checked },
                      })
                    }
                    className="w-3.5 h-3.5 rounded text-sky-500"
                  />
                  <span>{t.label}</span>
                </label>
              ))}
            </div>

            {/* Animation & Colors */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <label className="space-y-0.5">
                <span className="text-[9px] font-bold uppercase text-slate-400">Entry Animation</span>
                <select
                  value={selectedOverlay.animation.entryTransition}
                  onChange={(e) =>
                    updateSelected({
                      animation: {
                        ...selectedOverlay.animation,
                        entryTransition: e.target.value as LowerThirdTransitionType,
                      },
                    })
                  }
                  className="w-full px-2 py-1 text-xs rounded border border-slate-700 bg-slate-950 text-white"
                >
                  {LOWER_THIRD_TRANSITIONS.map((tr) => (
                    <option key={tr} value={tr}>
                      {tr}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-0.5">
                <span className="text-[9px] font-bold uppercase text-slate-400">Exit Animation</span>
                <select
                  value={selectedOverlay.animation.exitTransition}
                  onChange={(e) =>
                    updateSelected({
                      animation: {
                        ...selectedOverlay.animation,
                        exitTransition: e.target.value as LowerThirdTransitionType,
                      },
                    })
                  }
                  className="w-full px-2 py-1 text-xs rounded border border-slate-700 bg-slate-950 text-white"
                >
                  {LOWER_THIRD_TRANSITIONS.map((tr) => (
                    <option key={tr} value={tr}>
                      {tr}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2 px-2 py-1 rounded border border-slate-800 bg-slate-950 cursor-pointer">
                <input
                  type="color"
                  value={selectedOverlay.accentColor}
                  onChange={(e) => updateSelected({ accentColor: e.target.value.toUpperCase() })}
                  className="w-5 h-5 border-0 bg-transparent cursor-pointer"
                />
                <span className="text-[10px] font-semibold">Accent</span>
              </label>
              <label className="flex items-center gap-2 px-2 py-1 rounded border border-slate-800 bg-slate-950 cursor-pointer">
                <input
                  type="color"
                  value={selectedOverlay.gradientFrom}
                  onChange={(e) => updateSelected({ gradientFrom: e.target.value.toUpperCase() })}
                  className="w-5 h-5 border-0 bg-transparent cursor-pointer"
                />
                <span className="text-[10px] font-semibold">Bg Grad</span>
              </label>
            </div>

            {/* Responsive Portrait / Landscape Geometry */}
            <div className="rounded-lg border border-slate-800 bg-slate-950 p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-400">
                  Orientation Position &amp; Size ({geomMode})
                </span>
                <div className="inline-flex rounded border border-slate-700 bg-slate-900 p-0.5">
                  {(['landscape', 'portrait'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setGeomMode(m)}
                      className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded ${
                        geomMode === m ? 'bg-sky-600 text-white' : 'text-slate-300'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <label className="space-y-0.5">
                  <span className="text-[9px] font-bold uppercase text-slate-400">Position</span>
                  <select
                    value={selectedOverlay[geomMode].positionPreset}
                    onChange={(e) =>
                      updateSelected({
                        [geomMode]: {
                          ...selectedOverlay[geomMode],
                          positionPreset: e.target.value as LowerThirdPositionPreset,
                        },
                      })
                    }
                    className="w-full px-2 py-1 text-[11px] rounded border border-slate-700 bg-slate-900 text-white"
                  >
                    {POSITION_PRESETS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-0.5">
                  <span className="text-[9px] font-bold uppercase text-slate-400">Height (px)</span>
                  <input
                    type="number"
                    min={52}
                    max={420}
                    value={selectedOverlay[geomMode].heightPx}
                    onChange={(e) =>
                      updateSelected({
                        [geomMode]: {
                          ...selectedOverlay[geomMode],
                          heightPx: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full px-2 py-1 text-[11px] rounded border border-slate-700 bg-slate-900 text-white"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[9px] font-bold uppercase text-slate-400">Font px</span>
                  <input
                    type="number"
                    min={10}
                    max={48}
                    value={selectedOverlay[geomMode].fontSizePx}
                    onChange={(e) =>
                      updateSelected({
                        [geomMode]: {
                          ...selectedOverlay[geomMode],
                          fontSizePx: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full px-2 py-1 text-[11px] rounded border border-slate-700 bg-slate-900 text-white"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[9px] font-bold uppercase text-slate-400">Width Mode</span>
                  <select
                    value={selectedOverlay[geomMode].widthMode}
                    onChange={(e) =>
                      updateSelected({
                        [geomMode]: {
                          ...selectedOverlay[geomMode],
                          widthMode: e.target.value as 'match_scoreboard' | 'percent' | 'px',
                        },
                      })
                    }
                    className="w-full px-2 py-1 text-[11px] rounded border border-slate-700 bg-slate-900 text-white"
                  >
                    <option value="match_scoreboard">Match Scoreboard</option>
                    <option value="percent">Percent %</option>
                    <option value="px">Pixels px</option>
                  </select>
                </label>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 3. AUTOMATIC SCHEDULER RULES */}
      <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-slate-100 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-sky-400 shrink-0" />
            <div>
              <h4 className="text-xs font-extrabold uppercase tracking-wider">
                Automatic Scheduler &amp; Match-Event Rules
              </h4>
              <p className="text-[10px] text-slate-400">
                Trigger ads/announcements on intervals, time windows, or Cricket/Football/Kabaddi/Volleyball breaks
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleAddAutoRule}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Rule
          </button>
        </div>

        {autoRules.length === 0 && (
          <p className="text-xs text-slate-400 py-2">
            No automatic lower-third rules yet. Add a rule for end-of-over, half-time, innings break, or every N minutes.
          </p>
        )}

        <div className="space-y-2">
          {autoRules.map((rule) => (
            <div
              key={rule.id}
              className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 space-y-2"
            >
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="checkbox"
                  checked={rule.enabled}
                  onChange={(e) =>
                    setAutoRules((prev) =>
                      prev.map((r) => (r.id === rule.id ? { ...r, enabled: e.target.checked } : r))
                    )
                  }
                  className="w-3.5 h-3.5 rounded text-sky-500"
                />
                <input
                  type="text"
                  value={rule.name}
                  onChange={(e) =>
                    setAutoRules((prev) =>
                      prev.map((r) => (r.id === rule.id ? { ...r, name: e.target.value } : r))
                    )
                  }
                  className="flex-1 min-w-[140px] px-2 py-1 text-xs font-semibold rounded border border-slate-700 bg-slate-950 text-white"
                />
                <button
                  type="button"
                  onClick={() => setAutoRules((prev) => prev.filter((r) => r.id !== rule.id))}
                  className="p-1 rounded border border-red-800/70 bg-red-950/60 text-red-400"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <select
                  value={rule.triggerKind}
                  onChange={(e) =>
                    setAutoRules((prev) =>
                      prev.map((r) =>
                        r.id === rule.id
                          ? { ...r, triggerKind: e.target.value as LowerThirdTriggerKind }
                          : r
                      )
                    )
                  }
                  className="px-2 py-1 text-[11px] rounded border border-slate-700 bg-slate-950 text-white"
                >
                  <option value="match_event">Match Event Trigger</option>
                  <option value="time_interval">Every N Minutes</option>
                  <option value="time_window">Time Window</option>
                </select>

                {rule.triggerKind === 'match_event' ? (
                  <select
                    value={rule.matchEvent || 'OVER_END'}
                    onChange={(e) =>
                      setAutoRules((prev) =>
                        prev.map((r) =>
                          r.id === rule.id
                            ? { ...r, matchEvent: e.target.value as LowerThirdMatchEventTrigger }
                            : r
                        )
                      )
                    }
                    className="px-2 py-1 text-[11px] rounded border border-slate-700 bg-slate-950 text-white"
                  >
                    {MATCH_EVENT_OPTIONS.map((ev) => (
                      <option key={ev.value} value={ev.value}>
                        {ev.label}
                      </option>
                    ))}
                  </select>
                ) : rule.triggerKind === 'time_interval' ? (
                  <input
                    type="number"
                    min={1}
                    max={240}
                    value={rule.intervalMinutes}
                    onChange={(e) =>
                      setAutoRules((prev) =>
                        prev.map((r) =>
                          r.id === rule.id ? { ...r, intervalMinutes: Number(e.target.value) } : r
                        )
                      )
                    }
                    placeholder="Minutes"
                    className="px-2 py-1 text-[11px] rounded border border-slate-700 bg-slate-950 text-white"
                  />
                ) : (
                  <input
                    type="datetime-local"
                    value={rule.startTimeIso ? rule.startTimeIso.slice(0, 16) : ''}
                    onChange={(e) =>
                      setAutoRules((prev) =>
                        prev.map((r) =>
                          r.id === rule.id
                            ? {
                                ...r,
                                startTimeIso: e.target.value
                                  ? new Date(e.target.value).toISOString()
                                  : '',
                              }
                            : r
                        )
                      )
                    }
                    className="px-2 py-1 text-[11px] rounded border border-slate-700 bg-slate-950 text-white"
                  />
                )}

                <select
                  value={rule.overlayId}
                  onChange={(e) =>
                    setAutoRules((prev) =>
                      prev.map((r) => (r.id === rule.id ? { ...r, overlayId: e.target.value } : r))
                    )
                  }
                  className="px-2 py-1 text-[11px] rounded border border-slate-700 bg-slate-950 text-white"
                >
                  {savedOverlays.map((ov) => (
                    <option key={ov.id} value={ov.id}>
                      {ov.name}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={3}
                    max={600}
                    value={rule.durationSeconds}
                    onChange={(e) =>
                      setAutoRules((prev) =>
                        prev.map((r) =>
                          r.id === rule.id ? { ...r, durationSeconds: Number(e.target.value) } : r
                        )
                      )
                    }
                    title="Duration (seconds)"
                    className="w-16 px-2 py-1 text-[11px] rounded border border-slate-700 bg-slate-950 text-white"
                  />
                  <label className="inline-flex items-center gap-1 text-[10px] text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rule.skipDuringCriticalPlay}
                      onChange={(e) =>
                        setAutoRules((prev) =>
                          prev.map((r) =>
                            r.id === rule.id ? { ...r, skipDuringCriticalPlay: e.target.checked } : r
                          )
                        )
                      }
                      className="w-3 h-3 rounded text-amber-500"
                    />
                    <span title="Skip non-break triggers during active critical play">
                      Safe Play
                    </span>
                  </label>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 text-[10px] text-amber-300/90 pt-1">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>Click “Save Overlays &amp; Rules” above after editing rules or overlay cards so OBS &amp; auto-scheduler stay synced.</span>
        </div>
      </div>
    </div>
  );
}
