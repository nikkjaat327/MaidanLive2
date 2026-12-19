import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import type { CustomScoreboardElement } from '../../../types/scoreboardDesigner.ts';
import { scoreboardDesignerService } from '../../../services/obs/scoreboardDesignerService.ts';

interface ScoreboardElementInspectorProps {
  element: CustomScoreboardElement | null;
  matchId?: string;
  onChange: (patch: Partial<CustomScoreboardElement>) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onBringForward: () => void;
  onSendBackward: () => void;
  disabled?: boolean;
}

const FONT_OPTIONS = [
  { label: 'Rajdhani Broadcast', value: '"Rajdhani", "Plus Jakarta Sans", sans-serif' },
  { label: 'Plus Jakarta Sans', value: '"Plus Jakarta Sans", Inter, sans-serif' },
  { label: 'Inter Clean', value: 'Inter, system-ui, sans-serif' },
  { label: 'Mono Telemetry', value: 'ui-monospace, SFMono-Regular, Menlo, monospace' },
];

export function ScoreboardElementInspector({
  element,
  matchId,
  onChange,
  onDuplicate,
  onDelete,
  onBringForward,
  onSendBackward,
  disabled = false,
}: ScoreboardElementInspectorProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  if (!element) {
    return (
      <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/50 p-4 text-center text-xs text-slate-400">
        Select an element on the canvas or in Layers to customize position, typography, colors, margins, border, glow, or media.
      </div>
    );
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const url = await scoreboardDesignerService.uploadGraphicsAsset({
        file,
        name: element?.layerName || file.name,
        assetType: element?.kind === 'sponsor_logo' ? 'logo' : 'banner',
        matchId,
      });
      onChange({ imageUrl: url });
    } catch {
      // Fallback to local object preview or leave unchanged on server rejection
    } finally {
      setUploading(false);
    }
  }

  const numInput = (
    label: string,
    key: keyof CustomScoreboardElement,
    min: number,
    max: number,
    step = 1
  ) => (
    <label className="space-y-0.5 block">
      <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        disabled={disabled || element.locked}
        value={Number.isFinite(Number(element[key])) ? Number(element[key]) : ''}
        onChange={(e) => {
          const raw = e.target.value;
          if (raw === '' || raw === '-') return;
          const parsed = Number(raw);
          if (!Number.isFinite(parsed)) return;
          onChange({ [key]: Math.min(max, Math.max(min, parsed)) });
        }}
        className="w-full min-h-[28px] px-2 text-[11px] font-mono rounded border border-slate-700 bg-slate-900 text-slate-100"
      />
    </label>
  );

  const safeColorHex = (val: string | undefined, fallback: string) =>
    val && /^#[0-9A-Fa-f]{6}$/.test(val) ? val : fallback;

  return (
    <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/90 p-3 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
        <input
          type="text"
          disabled={disabled}
          value={element.layerName}
          onChange={(e) => onChange({ layerName: e.target.value })}
          className="min-w-[140px] flex-1 px-2 py-1 text-xs font-bold rounded border border-slate-700 bg-slate-900 text-white"
        />
        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Bring Forward"
            onClick={onBringForward}
            className="p-1.5 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Send Backward"
            onClick={onSendBackward}
            className="p-1.5 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title={element.locked ? 'Unlock Element' : 'Lock Element'}
            onClick={() => onChange({ locked: !element.locked })}
            className={`p-1.5 rounded border ${
              element.locked
                ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                : 'border-slate-700 bg-slate-900 text-slate-300'
            }`}
          >
            {element.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            title={element.visible ? 'Hide Element' : 'Show Element'}
            onClick={() => onChange({ visible: !element.visible })}
            className="p-1.5 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800"
          >
            {element.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-slate-500" />}
          </button>
          <button
            type="button"
            title="Duplicate"
            onClick={onDuplicate}
            className="p-1.5 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Delete"
            onClick={onDelete}
            className="p-1.5 rounded border border-red-800/70 bg-red-950/60 text-red-400 hover:bg-red-900/60"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Position, Size & Rotation */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
        {numInput('X (px)', 'x', -400, 3840)}
        {numInput('Y (px)', 'y', -400, 2160)}
        {numInput('Width (px)', 'width', 4, 3840)}
        {numInput('Height (px)', 'height', 2, 2160)}
        {numInput('Rotate°', 'rotation', -360, 360)}
        {numInput('Layer Z', 'zIndex', 0, 500)}
      </div>

      {/* Padding & Margins */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
        {numInput('Pad X', 'paddingX', 0, 80)}
        {numInput('Pad Y', 'paddingY', 0, 80)}
        {numInput('M-Top', 'marginTop', 0, 120)}
        {numInput('M-Right', 'marginRight', 0, 120)}
        {numInput('M-Bottom', 'marginBottom', 0, 120)}
        {numInput('M-Left', 'marginLeft', 0, 120)}
      </div>

      {/* Content / Text / Media / QR */}
      {(element.kind === 'text' || element.kind === 'data_field') && (
        <label className="block space-y-1">
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
            {element.bindingKey ? `Fallback / Preview Text (Bound: ${element.bindingKey})` : 'Text Label'}
          </span>
          <input
            type="text"
            value={element.text ?? ''}
            onChange={(e) => onChange({ text: e.target.value })}
            className="w-full min-h-[30px] px-2.5 text-xs rounded border border-slate-700 bg-slate-900 text-white"
          />
        </label>
      )}

      {(element.kind === 'image' || element.kind === 'sponsor_logo' || element.kind === 'brand_logo') && (
        <div className="space-y-1.5">
          <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-400">
            Image / Logo Source
          </span>
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="https://... or upload PNG/JPG/WebP"
              value={element.imageUrl ?? ''}
              onChange={(e) => onChange({ imageUrl: e.target.value })}
              className="flex-1 min-h-[30px] px-2.5 text-xs rounded border border-slate-700 bg-slate-900 text-white"
            />
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileSelect}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-orange-600 hover:bg-orange-500 text-white text-[11px] font-bold shrink-0"
            >
              <Upload className="w-3 h-3" />
              <span>{uploading ? 'Uploading...' : 'Upload'}</span>
            </button>
          </div>
        </div>
      )}

      {element.kind === 'qr' && (
        <label className="block space-y-1">
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
            QR Destination URL
          </span>
          <input
            type="text"
            value={element.qrUrl ?? ''}
            onChange={(e) => onChange({ qrUrl: e.target.value })}
            placeholder="https://maidanlive.com"
            className="w-full min-h-[30px] px-2.5 text-xs rounded border border-slate-700 bg-slate-900 text-white"
          />
        </label>
      )}

      {element.kind === 'icon' && (
        <label className="block space-y-1">
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
            Icon Style
          </span>
          <select
            value={element.iconName || 'trophy'}
            onChange={(e) => onChange({ iconName: e.target.value })}
            className="w-full min-h-[30px] px-2 text-xs rounded border border-slate-700 bg-slate-900 text-white"
          >
            <option value="trophy">Trophy 🏆</option>
            <option value="flame">Fire 🔥</option>
            <option value="bolt">Bolt ⚡</option>
            <option value="star">Star ★</option>
            <option value="shield">Shield 🛡️</option>
          </select>
        </label>
      )}

      {/* Typography */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        <label className="space-y-0.5 col-span-2">
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Font Family</span>
          <select
            value={element.fontFamily || FONT_OPTIONS[0].value}
            onChange={(e) => onChange({ fontFamily: e.target.value })}
            className="w-full min-h-[28px] px-2 text-[11px] rounded border border-slate-700 bg-slate-900 text-white"
          >
            {FONT_OPTIONS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
        {numInput('Font px', 'fontSize', 8, 140)}
        <label className="space-y-0.5">
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Align</span>
          <select
            value={element.textAlign || 'center'}
            onChange={(e) => onChange({ textAlign: e.target.value as 'left' | 'center' | 'right' })}
            className="w-full min-h-[28px] px-2 text-[11px] rounded border border-slate-700 bg-slate-900 text-white"
          >
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="right">Right</option>
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        <label className="space-y-0.5">
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Weight</span>
          <select
            value={element.fontWeight || '800'}
            onChange={(e) => onChange({ fontWeight: e.target.value })}
            className="w-full min-h-[28px] px-2 text-[11px] rounded border border-slate-700 bg-slate-900 text-white"
          >
            <option value="500">Medium (500)</option>
            <option value="700">Bold (700)</option>
            <option value="800">ExtraBold (800)</option>
            <option value="900">Black (900)</option>
          </select>
        </label>
        {numInput('Tracking', 'letterSpacing', -4, 24, 0.5)}
        {numInput('Line H', 'lineHeight', 0.8, 3, 0.05)}
        <label className="space-y-0.5">
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Case</span>
          <select
            value={element.textTransform || 'none'}
            onChange={(e) =>
              onChange({ textTransform: e.target.value as 'none' | 'uppercase' | 'lowercase' })
            }
            className="w-full min-h-[28px] px-2 text-[11px] rounded border border-slate-700 bg-slate-900 text-white"
          >
            <option value="none">Normal</option>
            <option value="uppercase">UPPERCASE</option>
            <option value="lowercase">lowercase</option>
          </select>
        </label>
      </div>

      {/* Colors, Gradient, Border, Glow */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <label className="flex items-center gap-2 px-2 py-1 rounded border border-slate-800 bg-slate-900 cursor-pointer">
          <input
            type="color"
            value={safeColorHex(element.fontColor, '#FFFFFF')}
            onChange={(e) => onChange({ fontColor: e.target.value.toUpperCase() })}
            className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
          />
          <span className="text-[10px] font-semibold">Text Color</span>
        </label>

        <label className="flex items-center gap-2 px-2 py-1 rounded border border-slate-800 bg-slate-900 cursor-pointer">
          <input
            type="color"
            value={safeColorHex(element.backgroundColor, '#0F172A')}
            onChange={(e) => onChange({ backgroundColor: e.target.value.toUpperCase() })}
            className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
          />
          <span className="text-[10px] font-semibold">Fill Color</span>
        </label>

        <label className="flex items-center gap-2 px-2 py-1 rounded border border-slate-800 bg-slate-900 cursor-pointer">
          <input
            type="color"
            value={safeColorHex(element.borderColor, '#334155')}
            onChange={(e) => onChange({ borderColor: e.target.value.toUpperCase() })}
            className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
          />
          <span className="text-[10px] font-semibold">Border</span>
        </label>

        <label className="flex items-center gap-2 px-2 py-1 rounded border border-slate-800 bg-slate-900 cursor-pointer">
          <input
            type="color"
            value={safeColorHex(element.glowColor, '#EA580C')}
            onChange={(e) => onChange({ glowColor: e.target.value.toUpperCase() })}
            className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
          />
          <span className="text-[10px] font-semibold">Glow</span>
        </label>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
        {numInput('Opacity', 'opacity', 0.05, 1, 0.05)}
        {numInput('Fill Opac', 'backgroundOpacity', 0, 1, 0.05)}
        {numInput('Border W', 'borderWidth', 0, 16)}
        {numInput('Radius', 'borderRadius', 0, 999)}
        {numInput('Glow px', 'glowIntensity', 0, 48)}
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-800">
        <button
          type="button"
          onClick={() => onChange({ backgroundColor: 'transparent' })}
          className="px-2 py-1 rounded border border-slate-700 bg-slate-900 text-[10px] font-semibold hover:bg-slate-800"
        >
          Clear Fill
        </button>
        <label className="inline-flex items-center gap-1.5 text-[10px] font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(element.gradientEnabled)}
            onChange={(e) => onChange({ gradientEnabled: e.target.checked })}
            className="w-3.5 h-3.5 rounded border-slate-600 text-orange-500"
          />
          <span>Linear Gradient</span>
        </label>
        {element.gradientEnabled && (
          <div className="flex items-center gap-1.5">
            <input
              type="color"
              value={safeColorHex(element.gradientFrom, '#1E293B')}
              onChange={(e) => onChange({ gradientFrom: e.target.value.toUpperCase() })}
              className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
            />
            <span className="text-[10px] text-slate-400">→</span>
            <input
              type="color"
              value={safeColorHex(element.gradientTo, '#0F172A')}
              onChange={(e) => onChange({ gradientTo: e.target.value.toUpperCase() })}
              className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
            />
          </div>
        )}
      </div>
    </div>
  );
}
