import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Code2,
  Eye,
  Monitor,
  Play,
  RefreshCw,
  Save,
  Smartphone,
  Sparkles,
  Tablet,
  Upload,
} from 'lucide-react';
import {
  GRAPHICS_ANIMATION_PRESETS,
  GRAPHICS_CATEGORIES,
  GRAPHICS_SPORTS,
  type GraphicsPositionPreset,
  type GraphicsTemplateData,
} from '../../types/graphicsStudio.ts';
import { GraphicsTemplateCanvas } from './GraphicsTemplateCanvas.tsx';

interface GraphicsCodeEditorViewProps {
  draft: GraphicsTemplateData;
  liveData: Record<string, unknown>;
  saving: boolean;
  onChange: (next: GraphicsTemplateData) => void;
  onSave: (publish?: boolean) => void;
  onBack: () => void;
  onUseInControlRoom: () => void;
}

type CodeTab = 'html' | 'css' | 'js';
type DeviceMode = 'desktop' | 'tablet' | 'mobile';

const POSITIONS: Array<{ id: GraphicsPositionPreset; label: string }> = [
  { id: 'top-left', label: 'TL' },
  { id: 'top-center', label: 'TC' },
  { id: 'top-right', label: 'TR' },
  { id: 'middle-left', label: 'ML' },
  { id: 'center', label: 'C' },
  { id: 'middle-right', label: 'MR' },
  { id: 'bottom-left', label: 'BL' },
  { id: 'bottom-center', label: 'BC' },
  { id: 'bottom-right', label: 'BR' },
];

export function GraphicsCodeEditorView({
  draft,
  liveData,
  saving,
  onChange,
  onSave,
  onBack,
  onUseInControlRoom,
}: GraphicsCodeEditorViewProps) {
  const [codeTab, setCodeTab] = useState<CodeTab>('html');
  const [device, setDevice] = useState<DeviceMode>('desktop');
  const [resolution, setResolution] = useState<'1080p' | '720p'>('1080p');
  const [previewKey, setPreviewKey] = useState(0);
  const [customJsonText, setCustomJsonText] = useState(() =>
    JSON.stringify(liveData || {}, null, 2)
  );
  const [jsonError, setJsonError] = useState('');

  const previewData = useMemo(() => {
    try {
      const parsed = JSON.parse(customJsonText || '{}');
      return parsed && typeof parsed === 'object' ? { ...liveData, ...parsed } : liveData;
    } catch {
      return liveData;
    }
  }, [customJsonText, liveData]);

  const featureChecklist = useMemo(() => {
    const combined = `${draft.html}\n${draft.css}\n${draft.js}`;
    return [
      { label: 'Dynamic bindings ({{...}})', ok: /\{\{\s*[a-zA-Z0-9_]+\s*\}\}/.test(draft.html) },
      { label: 'Transparent canvas ready', ok: draft.transparentBackground },
      { label: 'Animation preset active', ok: draft.animation?.inPreset !== 'none' },
      { label: 'Live update hook (onMaidanDataUpdate)', ok: /onMaidanDataUpdate/.test(combined) },
      { label: 'Responsive CSS variables', ok: /--ml-/.test(draft.css) },
    ];
  }, [draft]);

  const updateSettings = (patch: Partial<GraphicsTemplateData['settings']>) => {
    onChange({
      ...draft,
      settings: { ...draft.settings, ...patch },
    });
  };

  const formatActiveCode = () => {
    const key = codeTab;
    const raw = draft[key] || '';
    const formatted = raw.replace(/\r\n/g, '\n').replace(/>\s+</g, '>\n<').trim();
    onChange({ ...draft, [key]: formatted });
  };

  const handleJsonChange = (val: string) => {
    setCustomJsonText(val);
    try {
      JSON.parse(val || '{}');
      setJsonError('');
    } catch {
      setJsonError('Invalid JSON preview payload');
    }
  };

  const frameWidthClass =
    device === 'mobile' ? 'max-w-[360px]' : device === 'tablet' ? 'max-w-[640px]' : 'w-full';

  return (
    <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex flex-col">
      {/* Top Toolbar */}
      <header className="h-14 px-4 bg-[#101622] border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="h-8 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 flex items-center gap-1.5 text-xs font-semibold shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Library
          </button>
          <div className="h-5 w-px bg-white/10 shrink-0" />
          <Code2 className="w-4 h-4 text-rose-500 shrink-0" />
          <input
            type="text"
            value={draft.name}
            onChange={(e) => onChange({ ...draft, name: e.target.value })}
            placeholder="Template Name"
            className="bg-transparent border border-transparent hover:border-white/15 focus:border-rose-500 rounded-md px-2 py-1 text-sm font-bold text-white outline-none min-w-[160px] max-w-[300px]"
          />
          <select
            value={draft.sport}
            onChange={(e) => onChange({ ...draft, sport: e.target.value as any })}
            className="h-8 px-2 rounded-lg bg-[#0B0F17] border border-white/10 text-xs text-slate-200 outline-none"
          >
            {GRAPHICS_SPORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <select
            value={draft.category}
            onChange={(e) => onChange({ ...draft, category: e.target.value as any })}
            className="h-8 px-2 rounded-lg bg-[#0B0F17] border border-white/10 text-xs text-slate-200 outline-none hidden sm:block"
          >
            {GRAPHICS_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onUseInControlRoom}
            className="h-8 px-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5 text-rose-400" />
            Control Room
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => onSave(false)}
            className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center gap-1.5 disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Draft'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => onSave(true)}
            className="h-8 px-3.5 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-xs font-bold text-white flex items-center gap-1.5 disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5" />
            Publish
          </button>
        </div>
      </header>

      {/* Main 3-column Studio Workspace */}
      <div className="flex-1 grid grid-cols-1 xl:grid-cols-[440px_1fr_300px] min-h-0 overflow-hidden">
        {/* Left: Code Editor */}
        <section className="flex flex-col bg-[#0E1420] border-r border-white/10 min-h-[420px]">
          <div className="h-10 px-3 border-b border-white/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {(['html', 'css', 'js'] as CodeTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setCodeTab(tab)}
                  className={`h-7 px-3 rounded-md text-xs font-bold uppercase tracking-wider transition ${
                    codeTab === tab
                      ? 'bg-[#E11D48] text-white'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={formatActiveCode}
              className="h-7 px-2.5 rounded-md bg-white/5 hover:bg-white/10 text-[11px] font-semibold text-slate-300"
            >
              Format
            </button>
          </div>
          <textarea
            spellCheck={false}
            value={draft[codeTab]}
            onChange={(e) => onChange({ ...draft, [codeTab]: e.target.value })}
            className="flex-1 w-full p-3 bg-[#090D16] text-slate-100 font-mono text-[12px] leading-5 resize-none outline-none border-0"
          />
          {/* Template Features Checklist */}
          <div className="p-3 border-t border-white/10 bg-[#101622] space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-rose-400" />
              Template Features
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {featureChecklist.map((item) => (
                <div key={item.label} className="flex items-center gap-2 text-xs">
                  <CheckCircle2
                    className={`w-3.5 h-3.5 shrink-0 ${item.ok ? 'text-emerald-400' : 'text-slate-600'}`}
                  />
                  <span className={item.ok ? 'text-slate-200' : 'text-slate-500'}>{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Center: Live Sandboxed Preview + Toggles + JSON Data */}
        <section className="flex flex-col bg-[#0B0F17] min-w-0 overflow-y-auto">
          <div className="h-10 px-4 border-b border-white/10 flex items-center justify-between gap-2 bg-[#101622]">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
              <Eye className="w-3.5 h-3.5 text-rose-400" />
              Live Sandboxed Preview
            </div>
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'desktop', Icon: Monitor },
                  { id: 'tablet', Icon: Tablet },
                  { id: 'mobile', Icon: Smartphone },
                ] as const
              ).map(({ id, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDevice(id)}
                  className={`h-7 w-7 rounded flex items-center justify-center ${
                    device === id ? 'bg-[#E11D48] text-white' : 'text-slate-400 hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              ))}
              <div className="h-4 w-px bg-white/10 mx-1" />
              {(['1080p', '720p'] as const).map((res) => (
                <button
                  key={res}
                  type="button"
                  onClick={() => setResolution(res)}
                  className={`h-7 px-2 rounded text-[11px] font-bold ${
                    resolution === res ? 'bg-white/15 text-white' : 'text-slate-400 hover:bg-white/5'
                  }`}
                >
                  {res}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPreviewKey((k) => k + 1)}
                title="Replay entry animation"
                className="h-7 w-7 rounded bg-white/5 hover:bg-white/10 text-slate-300 flex items-center justify-center"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="p-4 flex flex-col items-center gap-4">
            <div
              className={`${frameWidthClass} aspect-video rounded-xl border border-white/15 overflow-hidden relative`}
              style={{
                backgroundImage:
                  'linear-gradient(45deg, #161E2E 25%, transparent 25%), linear-gradient(-45deg, #161E2E 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #161E2E 75%), linear-gradient(-45deg, transparent 75%, #161E2E 75%)',
                backgroundSize: '20px 20px',
                backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                backgroundColor: '#0E1420',
              }}
            >
              <GraphicsTemplateCanvas
                key={previewKey}
                template={draft}
                data={previewData}
                transparent={draft.transparentBackground}
              />
            </div>

            {/* Template Settings Quick Toggles */}
            <div className="w-full rounded-xl bg-[#101622] border border-white/10 p-3 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Template Settings
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs">
                {(
                  [
                    { key: 'showScore', label: 'Show Score' },
                    { key: 'showTimer', label: 'Show Timer' },
                    { key: 'showHalf', label: 'Show Half / Period' },
                  ] as const
                ).map((toggle) => (
                  <label key={toggle.key} className="inline-flex items-center gap-2 cursor-pointer text-slate-200">
                    <input
                      type="checkbox"
                      checked={draft.settings[toggle.key] !== false}
                      onChange={(e) => updateSettings({ [toggle.key]: e.target.checked })}
                      className="accent-rose-600 w-3.5 h-3.5"
                    />
                    {toggle.label}
                  </label>
                ))}
                <label className="inline-flex items-center gap-2 cursor-pointer text-slate-200">
                  <input
                    type="checkbox"
                    checked={draft.transparentBackground}
                    onChange={(e) => onChange({ ...draft, transparentBackground: e.target.checked })}
                    className="accent-rose-600 w-3.5 h-3.5"
                  />
                  Transparent
                </label>
              </div>
            </div>

            {/* Data Preview JSON */}
            <div className="w-full rounded-xl bg-[#101622] border border-white/10 overflow-hidden">
              <div className="h-9 px-3 border-b border-white/10 flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Data Preview JSON (Live Match Schema)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCustomJsonText(JSON.stringify(liveData || {}, null, 2));
                    setJsonError('');
                  }}
                  className="text-[11px] font-semibold text-rose-400 hover:text-rose-300"
                >
                  Sync Live Data
                </button>
              </div>
              <textarea
                rows={7}
                spellCheck={false}
                value={customJsonText}
                onChange={(e) => handleJsonChange(e.target.value)}
                className="w-full p-3 bg-[#090D16] font-mono text-[11px] text-emerald-300 outline-none resize-y"
              />
              {jsonError && (
                <div className="px-3 py-1.5 text-[11px] text-rose-400 bg-rose-950/30 border-t border-rose-500/20">
                  {jsonError}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Right: Customize Design Inspector */}
        <aside className="bg-[#101622] border-l border-white/10 p-4 space-y-5 overflow-y-auto">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Customize Design
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  { key: 'primaryColor', label: 'Primary' },
                  { key: 'secondaryColor', label: 'Secondary' },
                  { key: 'accentColor', label: 'Accent' },
                  { key: 'textLightColor', label: 'Text Light' },
                ] as const
              ).map((c) => (
                <label key={c.key} className="space-y-1 text-[11px] text-slate-300">
                  <span>{c.label}</span>
                  <div className="flex items-center gap-2 bg-[#0B0F17] border border-white/10 rounded-lg px-2 py-1.5">
                    <input
                      type="color"
                      value={draft.settings[c.key] || '#FFFFFF'}
                      onChange={(e) => updateSettings({ [c.key]: e.target.value })}
                      className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent"
                    />
                    <span className="font-mono text-[10px] text-slate-400 uppercase">
                      {draft.settings[c.key]}
                    </span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-[11px] font-semibold text-slate-300">Font Family</label>
            <select
              value={draft.settings.fontFamily}
              onChange={(e) => updateSettings({ fontFamily: e.target.value })}
              className="w-full h-9 px-2.5 rounded-lg bg-[#0B0F17] border border-white/10 text-xs text-slate-100 outline-none"
            >
              {['Montserrat', 'Inter', 'Oswald', 'Rajdhani', 'Roboto Condensed', 'Bebas Neue'].map(
                (f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                )
              )}
            </select>
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-slate-300">Screen Position</div>
            <div className="grid grid-cols-3 gap-1.5">
              {POSITIONS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => updateSettings({ position: p.id })}
                  className={`h-8 rounded-lg text-[11px] font-bold border transition ${
                    draft.settings.position === p.id
                      ? 'bg-[#E11D48] border-[#E11D48] text-white'
                      : 'bg-[#0B0F17] border-white/10 text-slate-400 hover:border-white/25'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-white/10">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Animation
            </div>
            <label className="block space-y-1 text-[11px] text-slate-300">
              <span>Entry Preset</span>
              <select
                value={draft.animation.inPreset}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    animation: { ...draft.animation, inPreset: e.target.value as any },
                  })
                }
                className="w-full h-9 px-2.5 rounded-lg bg-[#0B0F17] border border-white/10 text-xs text-slate-100 outline-none"
              >
                {GRAPHICS_ANIMATION_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 text-[11px] text-slate-300">
              <span>Duration ({draft.animation.durationMs}ms)</span>
              <input
                type="range"
                min={0}
                max={2000}
                step={20}
                value={draft.animation.durationMs}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    animation: { ...draft.animation, durationMs: Number(e.target.value) },
                  })
                }
                className="w-full accent-rose-600"
              />
            </label>
          </div>
        </aside>
      </div>
    </div>
  );
}
