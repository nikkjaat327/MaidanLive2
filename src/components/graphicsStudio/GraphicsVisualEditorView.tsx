import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Circle,
  Clock,
  Eye,
  EyeOff,
  Hash,
  Image as ImageIcon,
  Layers,
  Lock,
  Minus,
  Play,
  Plus,
  Redo2,
  Save,
  Shield,
  Square,
  Table2,
  Trash2,
  Type,
  Undo2,
  Unlock,
  Upload,
  User,
} from 'lucide-react';
import {
  GRAPHICS_ANIMATION_PRESETS,
  GRAPHICS_CATEGORIES,
  GRAPHICS_SPORTS,
  type GraphicsTemplateData,
  type VisualCanvasElement,
  type VisualElementKind,
} from '../../types/graphicsStudio.ts';
import { interpolateBindings } from './GraphicsTemplateCanvas.tsx';
import { makeElementId, VISUAL_BLOCK_PRESETS } from './templateBlueprints.ts';

interface GraphicsVisualEditorViewProps {
  draft: GraphicsTemplateData;
  liveData: Record<string, unknown>;
  saving: boolean;
  onChange: (next: GraphicsTemplateData) => void;
  onSave: (publish?: boolean) => void;
  onBack: () => void;
  onUseInControlRoom: () => void;
}

type InspectorTab = 'design' | 'animation' | 'data' | 'advanced';

const ELEMENT_PALETTE: Array<{
  kind: VisualElementKind;
  label: string;
  Icon: typeof Type;
}> = [
  { kind: 'text', label: 'Text', Icon: Type },
  { kind: 'image', label: 'Image', Icon: ImageIcon },
  { kind: 'logo', label: 'Logo', Icon: Shield },
  { kind: 'shape', label: 'Shape', Icon: Square },
  { kind: 'rectangle', label: 'Rect', Icon: Square },
  { kind: 'circle', label: 'Circle', Icon: Circle },
  { kind: 'line', label: 'Line', Icon: Minus },
  { kind: 'timer', label: 'Timer', Icon: Clock },
  { kind: 'score', label: 'Score', Icon: Hash },
  { kind: 'player', label: 'Player', Icon: User },
  { kind: 'table', label: 'Table', Icon: Table2 },
  { kind: 'icon', label: 'Badge', Icon: Layers },
];

const BINDING_OPTIONS = [
  '',
  'tournamentName',
  'homeTeam',
  'awayTeam',
  'homeLogo',
  'awayLogo',
  'homeScore',
  'awayScore',
  'matchTime',
  'matchHalf',
  'matchStatus',
  'playerName',
  'eventLabel',
  'sponsorName',
  'wickets',
  'overs',
  'runRate',
  'target',
];

export function GraphicsVisualEditorView({
  draft,
  liveData,
  saving,
  onChange,
  onSave,
  onBack,
  onUseInControlRoom,
}: GraphicsVisualEditorViewProps) {
  const [selectedId, setSelectedId] = useState<string>(draft.elements[0]?.id || '');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('design');
  const [zoom, setZoom] = useState(0.5);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [past, setPast] = useState<VisualCanvasElement[][]>([]);
  const [future, setFuture] = useState<VisualCanvasElement[][]>([]);
  const dragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const elements = draft.elements || [];
  const selected = useMemo(
    () => elements.find((e) => e.id === selectedId) || null,
    [elements, selectedId]
  );

  const commitElements = (nextElements: VisualCanvasElement[], pushUndo = true) => {
    if (pushUndo) {
      setPast((p) => [...p.slice(-24), elements]);
      setFuture([]);
    }
    onChange({ ...draft, elements: nextElements });
  };

  const handleUndo = () => {
    if (past.length === 0) return;
    const prev = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [elements, ...f.slice(0, 24)]);
    onChange({ ...draft, elements: prev });
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p.slice(-24), elements]);
    onChange({ ...draft, elements: next });
  };

  const addElement = (kind: VisualElementKind) => {
    const id = makeElementId(kind);
    const base: VisualCanvasElement = {
      id,
      name: `${kind.charAt(0).toUpperCase() + kind.slice(1)} ${elements.length + 1}`,
      kind,
      x: 760,
      y: 440,
      width: kind === 'circle' ? 140 : kind === 'line' ? 420 : kind === 'score' ? 140 : 380,
      height: kind === 'circle' ? 140 : kind === 'line' ? 6 : kind === 'table' ? 220 : 84,
      rotation: 0,
      opacity: 1,
      zIndex: elements.length + 1,
      visible: true,
      locked: false,
      text:
        kind === 'score'
          ? '{{homeScore}}'
          : kind === 'timer'
            ? '{{matchTime}}'
            : kind === 'player'
              ? '{{playerName}}'
              : kind === 'text' || kind === 'icon'
                ? 'Dynamic Text'
                : undefined,
      bindingKey:
        kind === 'score'
          ? 'homeScore'
          : kind === 'timer'
            ? 'matchTime'
            : kind === 'player'
              ? 'playerName'
              : kind === 'logo'
                ? 'homeLogo'
                : undefined,
      backgroundColor:
        kind === 'rectangle' || kind === 'shape' || kind === 'circle'
          ? '#0F172A'
          : kind === 'line'
            ? '#E11D48'
            : kind === 'icon'
              ? '#E11D48'
              : undefined,
      color: '#FFFFFF',
      borderRadius: kind === 'circle' ? 999 : 12,
      fontSize: kind === 'score' ? 48 : 28,
      fontWeight: 800,
      textAlign: 'center',
      tableRows:
        kind === 'table'
          ? [
              ['Team', 'Score'],
              ['{{homeTeam}}', '{{homeScore}}'],
              ['{{awayTeam}}', '{{awayScore}}'],
            ]
          : undefined,
    };
    commitElements([...elements, base]);
    setSelectedId(id);
  };

  const updateSelected = (patch: Partial<VisualCanvasElement>, pushUndo = false) => {
    if (!selected) return;
    commitElements(
      elements.map((el) => (el.id === selected.id ? { ...el, ...patch } : el)),
      pushUndo
    );
  };

  const deleteElement = (id: string) => {
    commitElements(elements.filter((el) => el.id !== id));
    if (selectedId === id) setSelectedId('');
  };

  const applyBlockPreset = (presetId: string) => {
    const preset = VISUAL_BLOCK_PRESETS.find((b) => b.id === presetId);
    if (!preset) return;
    const next = preset.build();
    commitElements(next);
    setSelectedId(next[0]?.id || '');
  };

  const onPointerDownCanvasEl = (e: React.PointerEvent, el: VisualCanvasElement) => {
    e.stopPropagation();
    setSelectedId(el.id);
    if (el.locked) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      id: el.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: el.x,
      origY: el.y,
    };
  };

  const onPointerMoveCanvasEl = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = (e.clientX - d.startX) / zoom;
    const dy = (e.clientY - d.startY) / zoom;
    let nextX = Math.round(d.origX + dx);
    let nextY = Math.round(d.origY + dy);
    if (snapToGrid) {
      nextX = Math.round(nextX / 10) * 10;
      nextY = Math.round(nextY / 10) * 10;
    }
    onChange({
      ...draft,
      elements: elements.map((el) => (el.id === d.id ? { ...el, x: nextX, y: nextY } : el)),
    });
  };

  const onPointerUpCanvasEl = () => {
    dragRef.current = null;
  };

  const sortedLayers = useMemo(
    () => [...elements].sort((a, b) => (b.zIndex || 0) - (a.zIndex || 0)),
    [elements]
  );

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
          <input
            type="text"
            value={draft.name}
            onChange={(e) => onChange({ ...draft, name: e.target.value })}
            className="bg-transparent border border-transparent hover:border-white/15 focus:border-rose-500 rounded-md px-2 py-1 text-sm font-bold text-white outline-none min-w-[150px] max-w-[260px]"
          />
          <select
            value={draft.sport}
            onChange={(e) => onChange({ ...draft, sport: e.target.value as any })}
            className="h-8 px-2 rounded-lg bg-[#0B0F17] border border-white/10 text-xs text-slate-200 outline-none hidden sm:block"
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
            className="h-8 px-2 rounded-lg bg-[#0B0F17] border border-white/10 text-xs text-slate-200 outline-none hidden md:block"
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
            onClick={handleUndo}
            disabled={past.length === 0}
            className="h-8 w-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center disabled:opacity-35"
            title="Undo"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={future.length === 0}
            className="h-8 w-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center disabled:opacity-35"
            title="Redo"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setSnapToGrid((v) => !v)}
            className={`h-8 px-2.5 rounded-lg text-[11px] font-bold border ${
              snapToGrid
                ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                : 'bg-white/5 border-white/10 text-slate-400'
            }`}
          >
            Snap
          </button>
          <button
            type="button"
            onClick={onUseInControlRoom}
            className="h-8 px-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 hidden sm:flex items-center gap-1.5"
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
            Save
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

      {/* Main 3-Column Drag & Drop Builder */}
      <div className="flex-1 grid grid-cols-1 xl:grid-cols-[270px_1fr_300px] min-h-0 overflow-hidden">
        {/* Left: Elements 4x3 + Blocks 2x3 + Layers */}
        <aside className="bg-[#101622] border-r border-white/10 p-3 flex flex-col gap-4 overflow-y-auto">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Elements
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {ELEMENT_PALETTE.map(({ kind, label, Icon }) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => addElement(kind)}
                  className="p-2 rounded-lg bg-[#0B0F17] hover:bg-white/10 border border-white/10 flex flex-col items-center gap-1 text-[10px] font-semibold text-slate-300"
                >
                  <Icon className="w-4 h-4 text-rose-400" />
                  <span className="truncate w-full text-center">{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Templates & Blocks
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {VISUAL_BLOCK_PRESETS.map((block) => (
                <button
                  key={block.id}
                  type="button"
                  onClick={() => applyBlockPreset(block.id)}
                  className="p-2.5 rounded-lg bg-[#0B0F17] hover:bg-rose-500/15 border border-white/10 hover:border-rose-500/40 text-left transition"
                >
                  <div className="text-[11px] font-bold text-slate-100 truncate">{block.label}</div>
                  <div className="text-[10px] text-slate-400 truncate">{block.description}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 min-h-[180px] flex flex-col">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-rose-400" />
                Layers ({elements.length})
              </span>
              <button
                type="button"
                onClick={() => addElement('text')}
                className="text-[10px] font-bold text-rose-400 hover:text-rose-300 flex items-center gap-0.5"
              >
                <Plus className="w-3 h-3" /> Add
              </button>
            </div>
            <div className="space-y-1 overflow-y-auto">
              {sortedLayers.length === 0 ? (
                <p className="text-xs text-slate-500 p-3 rounded-lg bg-[#0B0F17] border border-dashed border-white/10 text-center">
                  Add an element or block preset to start designing.
                </p>
              ) : (
                sortedLayers.map((el) => (
                  <div
                    key={el.id}
                    onClick={() => setSelectedId(el.id)}
                    className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg cursor-pointer border text-xs ${
                      el.id === selectedId
                        ? 'bg-rose-500/15 border-rose-500/50 text-white'
                        : 'bg-[#0B0F17] border-white/5 text-slate-300 hover:border-white/15'
                    }`}
                  >
                    <span className="flex-1 truncate font-medium">{el.name}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        commitElements(
                          elements.map((item) =>
                            item.id === el.id ? { ...item, visible: item.visible === false } : item
                          )
                        );
                      }}
                      className="text-slate-400 hover:text-white"
                    >
                      {el.visible === false ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        commitElements(
                          elements.map((item) =>
                            item.id === el.id ? { ...item, locked: !item.locked } : item
                          )
                        );
                      }}
                      className="text-slate-400 hover:text-white"
                    >
                      {el.locked ? <Lock className="w-3.5 h-3.5 text-amber-400" /> : <Unlock className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteElement(el.id);
                      }}
                      className="text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>

        {/* Center: Transparent Checkerboard Interactive Canvas */}
        <section className="flex flex-col bg-[#080C14] overflow-hidden">
          <div className="h-10 px-4 bg-[#101622] border-b border-white/10 flex items-center justify-between text-xs">
            <span className="text-slate-300 font-semibold">
              Canvas {draft.width} × {draft.height} (Transparent)
            </span>
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Zoom</span>
              <input
                type="range"
                min={0.25}
                max={1}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-24 accent-rose-600"
              />
              <span className="font-mono text-slate-200 w-10 text-right">
                {Math.round(zoom * 100)}%
              </span>
            </div>
          </div>

          <div
            className="flex-1 overflow-auto flex items-center justify-center p-6"
            onClick={() => setSelectedId('')}
          >
            <div
              style={{
                width: (draft.width || 1920) * zoom,
                height: (draft.height || 1080) * zoom,
                position: 'relative',
                flexShrink: 0,
              }}
            >
              <div
                className="rounded-md border border-white/20 shadow-2xl overflow-hidden"
                style={{
                  width: draft.width || 1920,
                  height: draft.height || 1080,
                  transform: `scale(${zoom})`,
                  transformOrigin: 'top left',
                  position: 'relative',
                  backgroundImage:
                    'linear-gradient(45deg, #161E2E 25%, transparent 25%), linear-gradient(-45deg, #161E2E 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #161E2E 75%), linear-gradient(-45deg, transparent 75%, #161E2E 75%)',
                  backgroundSize: '36px 36px',
                  backgroundPosition: '0 0, 0 18px, 18px -18px, -18px 0px',
                  backgroundColor: '#0E1420',
                }}
              >
                {[...elements]
                  .filter((e) => e.visible !== false)
                  .sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0))
                  .map((el) => {
                    const isSel = el.id === selectedId;
                    const textVal =
                      el.bindingKey && liveData[el.bindingKey] !== undefined
                        ? String(liveData[el.bindingKey] ?? '')
                        : interpolateBindings(el.text || '', liveData, false) || el.text || el.name;
                    return (
                      <div
                        key={el.id}
                        onPointerDown={(e) => onPointerDownCanvasEl(e, el)}
                        onPointerMove={onPointerMoveCanvasEl}
                        onPointerUp={onPointerUpCanvasEl}
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          position: 'absolute',
                          left: el.x,
                          top: el.y,
                          width: el.width,
                          height: el.height,
                          transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                          opacity: el.opacity ?? 1,
                          zIndex: el.zIndex ?? 1,
                          background: el.backgroundGradient || el.backgroundColor || 'transparent',
                          color: el.color || '#FFFFFF',
                          border: isSel
                            ? '3px solid #E11D48'
                            : el.borderWidth
                              ? `${el.borderWidth}px solid ${el.borderColor || '#FFFFFF'}`
                              : undefined,
                          borderRadius: el.kind === 'circle' ? '9999px' : el.borderRadius ?? 0,
                          boxShadow: el.shadow ? '0 16px 36px rgba(0,0,0,0.45)' : undefined,
                          fontFamily: el.fontFamily || draft.settings?.fontFamily || 'Montserrat, sans-serif',
                          fontSize: el.fontSize || 24,
                          fontWeight: el.fontWeight || 700,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent:
                            el.textAlign === 'left'
                              ? 'flex-start'
                              : el.textAlign === 'right'
                                ? 'flex-end'
                                : 'center',
                          padding: el.kind === 'line' || el.kind === 'circle' ? 0 : '0 14px',
                          cursor: el.locked ? 'not-allowed' : 'move',
                          userSelect: 'none',
                          overflow: 'hidden',
                        }}
                      >
                        {(el.kind === 'image' || el.kind === 'logo') &&
                        (el.imageUrl || (el.bindingKey && liveData[el.bindingKey])) ? (
                          <img
                            src={String(
                              (el.bindingKey && liveData[el.bindingKey]) || el.imageUrl || ''
                            )}
                            alt={el.name}
                            draggable={false}
                            className="w-full h-full pointer-events-none"
                            style={{ objectFit: el.objectFit || 'contain' }}
                          />
                        ) : (
                          <span className="truncate max-w-full pointer-events-none">{textVal}</span>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </section>

        {/* Right: Design / Animation / Data / Advanced Inspector */}
        <aside className="bg-[#101622] border-l border-white/10 flex flex-col overflow-hidden">
          <div className="grid grid-cols-4 border-b border-white/10 text-[10px] font-bold uppercase tracking-wider">
            {(['design', 'animation', 'data', 'advanced'] as InspectorTab[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setInspectorTab(t)}
                className={`h-10 transition ${
                  inspectorTab === t
                    ? 'bg-[#E11D48] text-white'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="flex-1 p-4 overflow-y-auto space-y-4">
            {inspectorTab === 'animation' ? (
              <div className="space-y-3">
                <label className="block space-y-1 text-[11px] text-slate-300">
                  <span>Template Entry Preset</span>
                  <select
                    value={draft.animation.inPreset}
                    onChange={(e) =>
                      onChange({
                        ...draft,
                        animation: { ...draft.animation, inPreset: e.target.value as any },
                      })
                    }
                    className="w-full h-9 px-2.5 rounded-lg bg-[#0B0F17] border border-white/10 text-xs outline-none"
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
            ) : !selected ? (
              <p className="text-xs text-slate-500 text-center py-8">
                Select a layer on the canvas to edit its properties.
              </p>
            ) : inspectorTab === 'design' ? (
              <div className="space-y-3 text-[11px] text-slate-300">
                <label className="block space-y-1">
                  <span>Layer Name</span>
                  <input
                    type="text"
                    value={selected.name}
                    onChange={(e) => updateSelected({ name: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg bg-[#0B0F17] border border-white/10 text-xs text-white outline-none"
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span>X</span>
                    <input
                      type="number"
                      value={selected.x}
                      onChange={(e) => updateSelected({ x: Number(e.target.value) })}
                      className="w-full h-8 px-2 rounded-lg bg-[#0B0F17] border border-white/10 text-xs text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span>Y</span>
                    <input
                      type="number"
                      value={selected.y}
                      onChange={(e) => updateSelected({ y: Number(e.target.value) })}
                      className="w-full h-8 px-2 rounded-lg bg-[#0B0F17] border border-white/10 text-xs text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span>Width</span>
                    <input
                      type="number"
                      value={selected.width}
                      onChange={(e) => updateSelected({ width: Math.max(8, Number(e.target.value)) })}
                      className="w-full h-8 px-2 rounded-lg bg-[#0B0F17] border border-white/10 text-xs text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span>Height</span>
                    <input
                      type="number"
                      value={selected.height}
                      onChange={(e) => updateSelected({ height: Math.max(4, Number(e.target.value)) })}
                      className="w-full h-8 px-2 rounded-lg bg-[#0B0F17] border border-white/10 text-xs text-white"
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span>Text Content</span>
                  <input
                    type="text"
                    value={selected.text || ''}
                    onChange={(e) => updateSelected({ text: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg bg-[#0B0F17] border border-white/10 text-xs text-white outline-none"
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span>Text Color</span>
                    <input
                      type="color"
                      value={selected.color || '#FFFFFF'}
                      onChange={(e) => updateSelected({ color: e.target.value })}
                      className="w-full h-8 rounded bg-[#0B0F17] border border-white/10 p-0.5 cursor-pointer"
                    />
                  </label>
                  <label className="space-y-1">
                    <span>Fill Color</span>
                    <input
                      type="color"
                      value={selected.backgroundColor || '#0F172A'}
                      onChange={(e) =>
                        updateSelected({ backgroundColor: e.target.value, backgroundGradient: '' })
                      }
                      className="w-full h-8 rounded bg-[#0B0F17] border border-white/10 p-0.5 cursor-pointer"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span>Font Size</span>
                    <input
                      type="number"
                      min={8}
                      max={200}
                      value={selected.fontSize || 24}
                      onChange={(e) => updateSelected({ fontSize: Number(e.target.value) })}
                      className="w-full h-8 px-2 rounded-lg bg-[#0B0F17] border border-white/10 text-xs text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span>Radius</span>
                    <input
                      type="number"
                      min={0}
                      max={400}
                      value={selected.borderRadius || 0}
                      onChange={(e) => updateSelected({ borderRadius: Number(e.target.value) })}
                      className="w-full h-8 px-2 rounded-lg bg-[#0B0F17] border border-white/10 text-xs text-white"
                    />
                  </label>
                </div>
              </div>
            ) : inspectorTab === 'data' ? (
              <div className="space-y-3 text-[11px] text-slate-300">
                <label className="block space-y-1">
                  <span>Live Match Binding</span>
                  <select
                    value={selected.bindingKey || ''}
                    onChange={(e) =>
                      updateSelected({
                        bindingKey: e.target.value || undefined,
                        text: e.target.value ? `{{${e.target.value}}}` : selected.text,
                      })
                    }
                    className="w-full h-9 px-2.5 rounded-lg bg-[#0B0F17] border border-white/10 text-xs text-white outline-none"
                  >
                    {BINDING_OPTIONS.map((key) => (
                      <option key={key || 'none'} value={key}>
                        {key ? `{{${key}}}` : 'No live binding'}
                      </option>
                    ))}
                  </select>
                </label>
                {(selected.kind === 'image' || selected.kind === 'logo') && (
                  <label className="block space-y-1">
                    <span>Fallback Image URL</span>
                    <input
                      type="url"
                      value={selected.imageUrl || ''}
                      onChange={(e) => updateSelected({ imageUrl: e.target.value })}
                      placeholder="https://..."
                      className="w-full h-8 px-2.5 rounded-lg bg-[#0B0F17] border border-white/10 text-xs text-white outline-none"
                    />
                  </label>
                )}
              </div>
            ) : (
              <div className="space-y-3 text-[11px] text-slate-300">
                <label className="block space-y-1">
                  <span>Opacity ({Math.round((selected.opacity ?? 1) * 100)}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={selected.opacity ?? 1}
                    onChange={(e) => updateSelected({ opacity: Number(e.target.value) })}
                    className="w-full accent-rose-600"
                  />
                </label>
                <label className="block space-y-1">
                  <span>Rotation ({selected.rotation || 0}°)</span>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    value={selected.rotation || 0}
                    onChange={(e) => updateSelected({ rotation: Number(e.target.value) })}
                    className="w-full accent-rose-600"
                  />
                </label>
                <label className="block space-y-1">
                  <span>Z-Index</span>
                  <input
                    type="number"
                    value={selected.zIndex || 1}
                    onChange={(e) => updateSelected({ zIndex: Number(e.target.value) })}
                    className="w-full h-8 px-2 rounded-lg bg-[#0B0F17] border border-white/10 text-xs text-white"
                  />
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(selected.shadow)}
                    onChange={(e) => updateSelected({ shadow: e.target.checked })}
                    className="accent-rose-600"
                  />
                  Drop Shadow
                </label>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
