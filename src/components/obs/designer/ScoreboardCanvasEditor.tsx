import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignLeft,
  AlignRight,
  Copy,
  Eye,
  EyeOff,
  FolderPlus,
  Grid,
  Layers,
  Lock,
  Magnet,
  Redo2,
  RotateCcw,
  Sparkles,
  Trash2,
  Undo2,
  Ungroup,
  Unlock,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { BroadcastOverlayConfig, LiveScoreData, LiveStreamData } from '../../../types/index.ts';
import {
  DEFAULT_CANVAS_LANDSCAPE_HEIGHT,
  DEFAULT_CANVAS_LANDSCAPE_WIDTH,
  DEFAULT_CANVAS_PORTRAIT_HEIGHT,
  DEFAULT_CANVAS_PORTRAIT_WIDTH,
  DEFAULT_CUSTOM_CANVAS_CONFIG,
  type CustomScoreboardCanvasConfig,
  type CustomScoreboardElement,
  type ScoreboardDesignerSport,
  type ScoreboardLibraryItemMeta,
} from '../../../types/scoreboardDesigner.ts';
import {
  buildElementFromLibraryItem,
  createStarterCanvasElements,
  resolveScoreboardBindingValue,
} from '../../../utils/scoreboardDataResolver.ts';
import { sanitizeCssColor, sanitizeSafeMediaOrLinkUrl } from '../../../utils/scoreboardCanvasNormalizer.ts';
import { ScoreboardElementsLibrary } from './ScoreboardElementsLibrary.tsx';
import { ScoreboardElementInspector } from './ScoreboardElementInspector.tsx';
import { BroadcastQrImg } from './BroadcastQrImg.tsx';

interface ScoreboardCanvasEditorProps {
  canvas: CustomScoreboardCanvasConfig;
  orientation: 'landscape' | 'portrait';
  sport: ScoreboardDesignerSport | 'All';
  matchId?: string;
  stream: LiveStreamData;
  score: LiveScoreData | null;
  config: BroadcastOverlayConfig;
  onChange: (nextCanvas: CustomScoreboardCanvasConfig) => void;
  onOrientationChange: (next: 'landscape' | 'portrait') => void;
  disabled?: boolean;
}

export function ScoreboardCanvasEditor({
  canvas,
  orientation,
  sport,
  matchId,
  stream,
  score,
  config,
  onChange,
  onOrientationChange,
  disabled = false,
}: ScoreboardCanvasEditorProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [zoom, setZoom] = useState<number>(0.72);
  const [showLayersDrawer, setShowLayersDrawer] = useState(true);
  const [pastHistory, setPastHistory] = useState<CustomScoreboardCanvasConfig[]>([]);
  const [futureHistory, setFutureHistory] = useState<CustomScoreboardCanvasConfig[]>([]);
  const [guideLines, setGuideLines] = useState<{ x: number | null; y: number | null }>({
    x: null,
    y: null,
  });

  const [liveDragCanvas, setLiveDragCanvas] = useState<CustomScoreboardCanvasConfig | null>(null);
  const [dragBadge, setDragBadge] = useState<{ x: number; y: number; text: string } | null>(null);
  const [canvasSizeDraft, setCanvasSizeDraft] = useState<{ w?: string; h?: string }>({});

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    mode: 'move' | 'resize' | 'resize-w' | 'resize-h';
    elementId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
    didChange: boolean;
    lastCanvas: CustomScoreboardCanvasConfig;
    snapshotCanvas: CustomScoreboardCanvasConfig;
  } | null>(null);

  const activeCanvas = liveDragCanvas || canvas;

  const canvasW = Math.max(
    240,
    activeCanvas.canvasWidth ||
      (orientation === 'portrait' ? DEFAULT_CANVAS_PORTRAIT_WIDTH : DEFAULT_CANVAS_LANDSCAPE_WIDTH)
  );
  const canvasH = Math.max(
    48,
    activeCanvas.canvasHeight ||
      (orientation === 'portrait' ? DEFAULT_CANVAS_PORTRAIT_HEIGHT : DEFAULT_CANVAS_LANDSCAPE_HEIGHT)
  );
  const gridStep = Math.max(4, activeCanvas.gridSize || 10);

  const commitCanvas = useCallback(
    (next: CustomScoreboardCanvasConfig, recordHistory = true) => {
      if (recordHistory) {
        setPastHistory((prev) => [...prev.slice(-24), canvas]);
        setFutureHistory([]);
      }
      onChange(next);
    },
    [canvas, onChange]
  );

  const handleUndo = useCallback(() => {
    setPastHistory((prev) => {
      if (prev.length === 0) return prev;
      const prevState = prev[prev.length - 1];
      setFutureHistory((f) => [canvas, ...f.slice(0, 24)]);
      onChange(prevState);
      return prev.slice(0, -1);
    });
  }, [canvas, onChange]);

  const handleRedo = useCallback(() => {
    setFutureHistory((prev) => {
      if (prev.length === 0) return prev;
      const nextState = prev[0];
      setPastHistory((p) => [...p.slice(-24), canvas]);
      onChange(nextState);
      return prev.slice(1);
    });
  }, [canvas, onChange]);

  // Clear local width/height typing buffers when switching orientation or canvas resets externally
  useEffect(() => {
    setCanvasSizeDraft({});
  }, [orientation, canvas.canvasWidth, canvas.canvasHeight]);

  // Undo / Redo keyboard shortcuts (safe: skip when focused in inputs/textareas/selects)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const selectedPrimaryId = selectedIds[selectedIds.length - 1] || null;
  const selectedElement = useMemo(
    () => activeCanvas.elements.find((e) => e.id === selectedPrimaryId) || null,
    [activeCanvas.elements, selectedPrimaryId]
  );

  const sortedElements = useMemo(
    () => [...activeCanvas.elements].sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0)),
    [activeCanvas.elements]
  );

  const dragOptsRef = useRef({
    zoom,
    snapToGrid: canvas.snapToGrid,
    gridStep,
    canvasW,
    canvasH,
    onChange,
  });
  dragOptsRef.current = {
    zoom,
    snapToGrid: canvas.snapToGrid,
    gridStep,
    canvasW,
    canvasH,
    onChange,
  };

  useEffect(() => {
    function onPointerMove(ev: PointerEvent) {
      const drag = dragStateRef.current;
      if (!drag) return;
      const opts = dragOptsRef.current;
      const dx = (ev.clientX - drag.startClientX) / opts.zoom;
      const dy = (ev.clientY - drag.startClientY) / opts.zoom;

      const snapVal = (v: number) =>
        opts.snapToGrid ? Math.round(v / opts.gridStep) * opts.gridStep : Math.round(v);

      let guideX: number | null = null;
      let guideY: number | null = null;
      let badge: { x: number; y: number; text: string } | null = null;

      const nextElements = drag.snapshotCanvas.elements.map((el) => {
        if (el.id !== drag.elementId) return el;
        if (drag.mode === 'move') {
          let nextX = snapVal(drag.origX + dx);
          let nextY = snapVal(drag.origY + dy);
          const centerX = nextX + el.width / 2;
          const centerY = nextY + el.height / 2;
          if (Math.abs(centerX - opts.canvasW / 2) <= 8) {
            nextX = Math.round(opts.canvasW / 2 - el.width / 2);
            guideX = Math.round(opts.canvasW / 2);
          }
          if (Math.abs(centerY - opts.canvasH / 2) <= 8) {
            nextY = Math.round(opts.canvasH / 2 - el.height / 2);
            guideY = Math.round(opts.canvasH / 2);
          }
          badge = { x: nextX, y: Math.max(0, nextY - 22), text: `X: ${nextX}  Y: ${nextY}` };
          return { ...el, x: nextX, y: nextY };
        }
        const nextW =
          drag.mode === 'resize-h' ? drag.origW : Math.max(8, snapVal(drag.origW + dx));
        const nextH =
          drag.mode === 'resize-w' ? drag.origH : Math.max(6, snapVal(drag.origH + dy));
        badge = { x: el.x, y: Math.max(0, el.y - 22), text: `W: ${nextW}px × H: ${nextH}px` };
        return {
          ...el,
          width: nextW,
          height: nextH,
        };
      });

      const nextCanvas = { ...drag.snapshotCanvas, elements: nextElements };
      drag.didChange = true;
      drag.lastCanvas = nextCanvas;
      setGuideLines({ x: guideX, y: guideY });
      setDragBadge(badge);
      setLiveDragCanvas(nextCanvas);
    }

    function finishDrag() {
      const drag = dragStateRef.current;
      if (!drag) return;
      dragStateRef.current = null;
      setGuideLines({ x: null, y: null });
      setDragBadge(null);
      setLiveDragCanvas(null);
      if (drag.didChange) {
        setPastHistory((prev) => [...prev.slice(-24), drag.snapshotCanvas]);
        setFutureHistory([]);
        dragOptsRef.current.onChange(drag.lastCanvas);
      }
    }

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
    };
  }, []);

  const handleLoadStarter = () => {
    const els = createStarterCanvasElements(sport, orientation === 'portrait');
    const w = orientation === 'portrait' ? DEFAULT_CANVAS_PORTRAIT_WIDTH : DEFAULT_CANVAS_LANDSCAPE_WIDTH;
    const h = orientation === 'portrait' ? DEFAULT_CANVAS_PORTRAIT_HEIGHT : DEFAULT_CANVAS_LANDSCAPE_HEIGHT;
    commitCanvas({
      ...canvas,
      useCanvasLayout: true,
      canvasWidth: w,
      canvasHeight: h,
      elements: els,
    });
    if (els.length > 0) setSelectedIds([els[0].id]);
  };

  const handleAddElement = (item: ScoreboardLibraryItemMeta) => {
    const maxZ = canvas.elements.reduce((acc, el) => Math.max(acc, el.zIndex || 0), 1);
    const created = buildElementFromLibraryItem(item, {
      x: Math.round(canvasW / 2 - item.defaultW / 2),
      y: Math.round(canvasH / 2 - item.defaultH / 2),
      zIndex: maxZ + 1,
      teamAColor: config.teamAColor,
      teamBColor: config.teamBColor,
    });
    commitCanvas({
      ...canvas,
      useCanvasLayout: true,
      elements: [...canvas.elements, created],
    });
    setSelectedIds([created.id]);
  };

  const updateElement = (id: string, patch: Partial<CustomScoreboardElement>) => {
    commitCanvas({
      ...canvas,
      elements: canvas.elements.map((el) => (el.id === id ? { ...el, ...patch } : el)),
    });
  };

  const duplicateById = (id: string) => {
    const target = canvas.elements.find((e) => e.id === id);
    if (!target) return;
    const maxZ = canvas.elements.reduce((acc, el) => Math.max(acc, el.zIndex || 0), 1);
    const copy: CustomScoreboardElement = {
      ...target,
      id: `el_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      layerName: `${target.layerName} Copy`,
      x: target.x + 16,
      y: target.y + 12,
      zIndex: maxZ + 1,
      locked: false,
    };
    commitCanvas({ ...canvas, elements: [...canvas.elements, copy] });
    setSelectedIds([copy.id]);
  };

  const duplicateSelected = () => {
    if (!selectedElement) return;
    duplicateById(selectedElement.id);
  };

  const updateCanvasDimensions = (patch: { canvasWidth?: number; canvasHeight?: number }) => {
    commitCanvas(
      {
        ...canvas,
        ...(patch.canvasWidth !== undefined
          ? { canvasWidth: Math.min(1920, Math.max(240, Math.round(patch.canvasWidth))) }
          : {}),
        ...(patch.canvasHeight !== undefined
          ? { canvasHeight: Math.min(1080, Math.max(48, Math.round(patch.canvasHeight))) }
          : {}),
      },
      false
    );
  };

  const resetCanvasDimensions = () => {
    const w = orientation === 'portrait' ? DEFAULT_CANVAS_PORTRAIT_WIDTH : DEFAULT_CANVAS_LANDSCAPE_WIDTH;
    const h = orientation === 'portrait' ? DEFAULT_CANVAS_PORTRAIT_HEIGHT : DEFAULT_CANVAS_LANDSCAPE_HEIGHT;
    setCanvasSizeDraft({});
    commitCanvas({ ...canvas, canvasWidth: w, canvasHeight: h });
  };

  const deleteSelected = () => {
    if (selectedIds.length === 0) return;
    const removeSet = new Set(selectedIds);
    commitCanvas({
      ...canvas,
      elements: canvas.elements.filter((el) => !removeSet.has(el.id)),
    });
    setSelectedIds([]);
  };

  const alignSelected = (mode: 'left' | 'center-h' | 'right' | 'center-v') => {
    if (!selectedElement || selectedElement.locked) return;
    let patch: Partial<CustomScoreboardElement> = {};
    if (mode === 'left') patch = { x: 10 };
    if (mode === 'right') patch = { x: Math.max(0, canvasW - selectedElement.width - 10) };
    if (mode === 'center-h') patch = { x: Math.round((canvasW - selectedElement.width) / 2) };
    if (mode === 'center-v') patch = { y: Math.round((canvasH - selectedElement.height) / 2) };
    updateElement(selectedElement.id, patch);
  };

  const handleGroupSelected = () => {
    if (selectedIds.length < 2) return;
    const groupId = `grp_${Date.now().toString(36)}`;
    const selSet = new Set(selectedIds);
    commitCanvas({
      ...canvas,
      elements: canvas.elements.map((el) => (selSet.has(el.id) ? { ...el, groupId } : el)),
      groups: [
        ...(canvas.groups || []),
        { groupId, name: `Group ${(canvas.groups || []).length + 1}`, visible: true, locked: false },
      ],
    });
  };

  const handleUngroupSelected = () => {
    if (!selectedElement?.groupId) return;
    const gid = selectedElement.groupId;
    commitCanvas({
      ...canvas,
      elements: canvas.elements.map((el) =>
        el.groupId === gid ? { ...el, groupId: undefined } : el
      ),
      groups: (canvas.groups || []).filter((g) => g.groupId !== gid),
    });
  };

  return (
    <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-slate-100">
      {/* Header & Landscape / Portrait Canvas Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-orange-400 shrink-0" />
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider">
              Visual Drag &amp; Drop Scoreboard Canvas ({orientation.toUpperCase()})
            </h4>
            <p className="text-[10px] text-slate-400">
              Drag, resize, align, snap, group &amp; bind live telemetry separately for Landscape and Portrait
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex rounded-lg border border-slate-700 bg-slate-900 p-0.5">
            {(['landscape', 'portrait'] as const).map((ori) => (
              <button
                key={ori}
                type="button"
                onClick={() => onOrientationChange(ori)}
                className={`px-2.5 py-1 text-[10px] font-bold uppercase rounded-md ${
                  orientation === ori
                    ? 'bg-orange-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {ori === 'landscape' ? 'Landscape 16:9' : 'Portrait 9:16'}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-900 text-[11px] font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={canvas.useCanvasLayout}
              disabled={disabled}
              onChange={(e) => commitCanvas({ ...canvas, useCanvasLayout: e.target.checked })}
              className="w-3.5 h-3.5 rounded border-slate-500 text-orange-500"
            />
            <span>Active on Live</span>
          </label>
        </div>
      </div>

      {/* Canvas Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-lg border border-slate-800 bg-slate-900/90">
        <button
          type="button"
          onClick={handleLoadStarter}
          className="px-2.5 py-1 rounded bg-orange-600 hover:bg-orange-500 text-white text-[10px] font-bold"
        >
          Load Starter Layout
        </button>
        <button
          type="button"
          disabled={pastHistory.length === 0}
          onClick={handleUndo}
          title="Undo"
          className="p-1.5 rounded border border-slate-700 bg-slate-950 disabled:opacity-40"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          disabled={futureHistory.length === 0}
          onClick={handleRedo}
          title="Redo"
          className="p-1.5 rounded border border-slate-700 bg-slate-950 disabled:opacity-40"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>
        <span className="w-px h-4 bg-slate-700 mx-0.5" />
        <button
          type="button"
          onClick={() => alignSelected('left')}
          title="Align Left"
          className="p-1.5 rounded border border-slate-700 bg-slate-950 hover:bg-slate-800"
        >
          <AlignLeft className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => alignSelected('center-h')}
          title="Center Horizontal"
          className="p-1.5 rounded border border-slate-700 bg-slate-950 hover:bg-slate-800"
        >
          <AlignCenterHorizontal className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => alignSelected('right')}
          title="Align Right"
          className="p-1.5 rounded border border-slate-700 bg-slate-950 hover:bg-slate-800"
        >
          <AlignRight className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => alignSelected('center-v')}
          title="Center Vertical"
          className="p-1.5 rounded border border-slate-700 bg-slate-950 hover:bg-slate-800"
        >
          <AlignCenterVertical className="w-3.5 h-3.5" />
        </button>
        <span className="w-px h-4 bg-slate-700 mx-0.5" />
        <button
          type="button"
          onClick={() => commitCanvas({ ...canvas, showGrid: !canvas.showGrid }, false)}
          title="Toggle Grid"
          className={`p-1.5 rounded border ${
            canvas.showGrid
              ? 'border-sky-500 bg-sky-500/20 text-sky-300'
              : 'border-slate-700 bg-slate-950 text-slate-400'
          }`}
        >
          <Grid className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => commitCanvas({ ...canvas, snapToGrid: !canvas.snapToGrid }, false)}
          title="Snap to Grid"
          className={`p-1.5 rounded border ${
            canvas.snapToGrid
              ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
              : 'border-slate-700 bg-slate-950 text-slate-400'
          }`}
        >
          <Magnet className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.35, Math.round((z - 0.1) * 100) / 100))}
          title="Zoom Out"
          className="p-1.5 rounded border border-slate-700 bg-slate-950"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <span className="text-[10px] font-mono font-bold text-slate-300 min-w-[38px] text-center">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(1.5, Math.round((z + 0.1) * 100) / 100))}
          title="Zoom In"
          className="p-1.5 rounded border border-slate-700 bg-slate-950"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        {selectedIds.length >= 2 && (
          <button
            type="button"
            onClick={handleGroupSelected}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-purple-500/60 bg-purple-600/20 text-purple-200 text-[10px] font-bold"
          >
            <FolderPlus className="w-3 h-3" />
            Group ({selectedIds.length})
          </button>
        )}
        {selectedElement?.groupId && (
          <button
            type="button"
            onClick={handleUngroupSelected}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-600 bg-slate-800 text-[10px] font-bold"
          >
            <Ungroup className="w-3 h-3" />
            Ungroup
          </button>
        )}
        <button
          type="button"
          onClick={() => setShowLayersDrawer((v) => !v)}
          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-700 bg-slate-950 text-[10px] font-bold ml-auto"
        >
          <Layers className="w-3 h-3" />
          Layers ({activeCanvas.elements.length})
        </button>
        <button
          type="button"
          onClick={() => {
            commitCanvas({ ...DEFAULT_CUSTOM_CANVAS_CONFIG, elements: [], groups: [] });
            setSelectedIds([]);
          }}
          title="Clear Canvas"
          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-red-800/70 bg-red-950/40 text-red-300 text-[10px] font-bold"
        >
          <RotateCcw className="w-3 h-3" />
          Clear
        </button>
      </div>

      {/* Independent Scoreboard Width & Height Controls */}
      <div className="flex flex-wrap items-center gap-3 px-3 py-2 rounded-lg border border-slate-800 bg-slate-900/70">
        <div className="flex items-center gap-2 min-w-[200px] flex-1">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-300 whitespace-nowrap">
            Width (px)
          </label>
          <input
            type="number"
            min={240}
            max={1920}
            step={1}
            disabled={disabled}
            value={canvasSizeDraft.w ?? String(canvasW)}
            onChange={(e) => {
              const raw = e.target.value;
              setCanvasSizeDraft((prev) => ({ ...prev, w: raw }));
              if (raw.trim() === '') return;
              const n = Number(raw);
              if (Number.isFinite(n) && n >= 240 && n <= 1920) {
                updateCanvasDimensions({ canvasWidth: n });
              }
            }}
            onBlur={() => {
              const raw = canvasSizeDraft.w;
              setCanvasSizeDraft((prev) => ({ ...prev, w: undefined }));
              if (raw !== undefined && raw.trim() !== '') {
                const n = Number(raw);
                if (Number.isFinite(n)) updateCanvasDimensions({ canvasWidth: n });
              }
            }}
            className="w-[68px] px-2 py-1 rounded border border-slate-700 bg-slate-950 text-[11px] font-mono font-bold text-white"
          />
          <input
            type="range"
            min={240}
            max={1920}
            step={10}
            disabled={disabled}
            value={canvasW}
            onChange={(e) => {
              setCanvasSizeDraft((prev) => ({ ...prev, w: undefined }));
              updateCanvasDimensions({ canvasWidth: Number(e.target.value) });
            }}
            className="flex-1 min-w-[70px] h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-orange-500"
          />
        </div>

        <div className="flex items-center gap-2 min-w-[200px] flex-1">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-300 whitespace-nowrap">
            Height (px)
          </label>
          <input
            type="number"
            min={48}
            max={1080}
            step={1}
            disabled={disabled}
            value={canvasSizeDraft.h ?? String(canvasH)}
            onChange={(e) => {
              const raw = e.target.value;
              setCanvasSizeDraft((prev) => ({ ...prev, h: raw }));
              if (raw.trim() === '') return;
              const n = Number(raw);
              if (Number.isFinite(n) && n >= 48 && n <= 1080) {
                updateCanvasDimensions({ canvasHeight: n });
              }
            }}
            onBlur={() => {
              const raw = canvasSizeDraft.h;
              setCanvasSizeDraft((prev) => ({ ...prev, h: undefined }));
              if (raw !== undefined && raw.trim() !== '') {
                const n = Number(raw);
                if (Number.isFinite(n)) updateCanvasDimensions({ canvasHeight: n });
              }
            }}
            className="w-[68px] px-2 py-1 rounded border border-slate-700 bg-slate-950 text-[11px] font-mono font-bold text-white"
          />
          <input
            type="range"
            min={48}
            max={1080}
            step={4}
            disabled={disabled}
            value={canvasH}
            onChange={(e) => {
              setCanvasSizeDraft((prev) => ({ ...prev, h: undefined }));
              updateCanvasDimensions({ canvasHeight: Number(e.target.value) });
            }}
            className="flex-1 min-w-[70px] h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-500"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] font-mono font-bold text-orange-300 bg-slate-950 border border-slate-800 px-2 py-1 rounded">
            {canvasW} × {canvasH} px
          </span>
          <button
            type="button"
            disabled={disabled}
            onClick={resetCanvasDimensions}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-700 bg-slate-950 hover:bg-slate-800 text-[10px] font-semibold text-slate-300"
          >
            <RotateCcw className="w-2.5 h-2.5" />
            Reset Size
          </button>
        </div>
      </div>

      {/* Interactive Stage */}
      <div className="rounded-xl border border-slate-800 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] bg-slate-950 p-3 overflow-x-auto">
        <div
          ref={stageRef}
          style={{
            width: `${canvasW * zoom}px`,
            height: `${canvasH * zoom}px`,
          }}
          onClick={() => setSelectedIds([])}
          className="relative mx-auto rounded-lg border border-slate-700/80 bg-slate-900/85 overflow-hidden shadow-2xl select-none"
        >
          <div
            style={{
              width: `${canvasW}px`,
              height: `${canvasH}px`,
              transform: `scale(${zoom})`,
              transformOrigin: 'top left',
              backgroundImage: activeCanvas.showGrid
                ? `linear-gradient(to right, rgba(148,163,184,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.12) 1px, transparent 1px)`
                : undefined,
              backgroundSize: activeCanvas.showGrid ? `${gridStep}px ${gridStep}px` : undefined,
            }}
            className="relative"
          >
            {guideLines.x !== null && (
              <div
                style={{ left: `${guideLines.x}px` }}
                className="absolute top-0 bottom-0 w-px bg-cyan-400 z-[999] pointer-events-none"
              />
            )}
            {guideLines.y !== null && (
              <div
                style={{ top: `${guideLines.y}px` }}
                className="absolute left-0 right-0 h-px bg-cyan-400 z-[999] pointer-events-none"
              />
            )}

            {dragBadge && (
              <div
                style={{ left: `${dragBadge.x}px`, top: `${dragBadge.y}px` }}
                className="absolute z-[1000] px-1.5 py-0.5 rounded bg-slate-950/95 border border-orange-400 text-[10px] font-mono font-bold text-orange-300 whitespace-nowrap pointer-events-none shadow-lg"
              >
                {dragBadge.text}
              </div>
            )}

            {sortedElements.map((el) => {
              if (el.visible === false) return null;
              const isSelected = selectedIds.includes(el.id);
              const resolved = el.bindingKey
                ? resolveScoreboardBindingValue(el.bindingKey, { stream, score, config })
                : null;
              let bg = sanitizeCssColor(el.backgroundColor, 'transparent');
              if (resolved?.colorHex) bg = resolved.colorHex;
              if (el.gradientEnabled && el.gradientFrom && el.gradientTo) {
                bg = `linear-gradient(${el.gradientAngle ?? 90}deg, ${el.gradientFrom}, ${el.gradientTo})`;
              }

              return (
                <div
                  key={el.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (e.shiftKey) {
                      setSelectedIds((prev) =>
                        prev.includes(el.id) ? prev.filter((x) => x !== el.id) : [...prev, el.id]
                      );
                    } else {
                      setSelectedIds([el.id]);
                    }
                  }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    if (e.shiftKey) return;
                    setSelectedIds([el.id]);
                    if (el.locked) return;
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                    dragStateRef.current = {
                      mode: 'move',
                      elementId: el.id,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      origX: el.x,
                      origY: el.y,
                      origW: el.width,
                      origH: el.height,
                      didChange: false,
                      lastCanvas: canvas,
                      snapshotCanvas: canvas,
                    };
                  }}
                  style={{
                    position: 'absolute',
                    left: `${el.x}px`,
                    top: `${el.y}px`,
                    width: `${el.width}px`,
                    height: `${el.height}px`,
                    zIndex: el.zIndex ?? 1,
                    opacity: el.opacity ?? 1,
                    transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                    background: bg,
                    borderWidth: el.borderWidth ? `${el.borderWidth}px` : undefined,
                    borderStyle: el.borderWidth ? el.borderStyle || 'solid' : undefined,
                    borderColor: el.borderWidth ? sanitizeCssColor(el.borderColor, '#334155') : undefined,
                    borderRadius: el.shapeKind === 'circle' ? '9999px' : `${el.borderRadius ?? 6}px`,
                    color: sanitizeCssColor(el.fontColor, '#FFFFFF'),
                    fontFamily: el.fontFamily,
                    fontSize: `${el.fontSize ?? 16}px`,
                    fontWeight: el.fontWeight || '800',
                    textAlign: el.textAlign || 'center',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent:
                      el.textAlign === 'left'
                        ? 'flex-start'
                        : el.textAlign === 'right'
                          ? 'flex-end'
                          : 'center',
                    paddingLeft: `${el.paddingX ?? 4}px`,
                    paddingRight: `${el.paddingX ?? 4}px`,
                    cursor: el.locked ? 'not-allowed' : 'move',
                    outline: isSelected ? '2px solid #F97316' : '1px dashed rgba(148,163,184,0.2)',
                  }}
                >
                  {el.kind === 'qr' ? (
                    <BroadcastQrImg url={el.qrUrl || 'https://maidanlive.com'} sizePx={el.width} className="w-full h-full" />
                  ) : el.kind === 'image' ||
                    el.kind === 'sponsor_logo' ||
                    el.kind === 'brand_logo' ||
                    el.bindingKey === 'teamA.logo' ||
                    el.bindingKey === 'teamB.logo' ? (
                    sanitizeSafeMediaOrLinkUrl(resolved?.imageUrl || el.imageUrl) ? (
                      <img
                        src={sanitizeSafeMediaOrLinkUrl(resolved?.imageUrl || el.imageUrl)}
                        alt={el.layerName}
                        className="w-full h-full object-contain pointer-events-none"
                      />
                    ) : (
                      <span className="text-[11px] opacity-80 truncate pointer-events-none">
                        {resolved?.text || el.layerName}
                      </span>
                    )
                  ) : el.kind === 'shape' ? null : (
                    <span className="truncate pointer-events-none">
                      {resolved ? resolved.text : el.text || el.layerName}
                    </span>
                  )}

                  {isSelected && !el.locked && (
                    <>
                      {/* Right-edge resize width only */}
                      <div
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          e.currentTarget.setPointerCapture?.(e.pointerId);
                          dragStateRef.current = {
                            mode: 'resize-w',
                            elementId: el.id,
                            startClientX: e.clientX,
                            startClientY: e.clientY,
                            origX: el.x,
                            origY: el.y,
                            origW: el.width,
                            origH: el.height,
                            didChange: false,
                            lastCanvas: canvas,
                            snapshotCanvas: canvas,
                          };
                        }}
                        title="Drag to resize width"
                        className="w-2.5 h-5 rounded-sm bg-cyan-400 border border-slate-950 absolute -right-1.5 top-1/2 -translate-y-1/2 cursor-ew-resize"
                      />
                      {/* Bottom-edge resize height only */}
                      <div
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          e.currentTarget.setPointerCapture?.(e.pointerId);
                          dragStateRef.current = {
                            mode: 'resize-h',
                            elementId: el.id,
                            startClientX: e.clientX,
                            startClientY: e.clientY,
                            origX: el.x,
                            origY: el.y,
                            origW: el.width,
                            origH: el.height,
                            didChange: false,
                            lastCanvas: canvas,
                            snapshotCanvas: canvas,
                          };
                        }}
                        title="Drag to resize height"
                        className="w-5 h-2.5 rounded-sm bg-cyan-400 border border-slate-950 absolute left-1/2 -translate-x-1/2 -bottom-1.5 cursor-ns-resize"
                      />
                      {/* Corner resize width & height */}
                      <div
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          e.currentTarget.setPointerCapture?.(e.pointerId);
                          dragStateRef.current = {
                            mode: 'resize',
                            elementId: el.id,
                            startClientX: e.clientX,
                            startClientY: e.clientY,
                            origX: el.x,
                            origY: el.y,
                            origW: el.width,
                            origH: el.height,
                            didChange: false,
                            lastCanvas: canvas,
                            snapshotCanvas: canvas,
                          };
                        }}
                        title="Drag to resize width & height"
                        className="w-3.5 h-3.5 rounded-sm bg-orange-500 border border-white absolute -right-1.5 -bottom-1.5 cursor-nwse-resize"
                      />
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Elements Toolbox & Layers & Inspector */}
      <div className="grid grid-cols-1 gap-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-2.5 space-y-2">
          <span className="block text-[10px] font-extrabold uppercase tracking-wider text-orange-400">
            1. Add Telemetry &amp; Design Elements
          </span>
          <ScoreboardElementsLibrary sport={sport} onAddElement={handleAddElement} disabled={disabled} />
        </div>

        {showLayersDrawer && (
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-2.5 space-y-1.5">
            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-300">
              2. Layers Stack ({sortedElements.length}) — Hold Shift to multi-select for Group
            </span>
            <div className="max-h-[140px] overflow-y-auto space-y-1 pr-1">
              {[...sortedElements].reverse().map((el) => {
                const isSel = selectedIds.includes(el.id);
                return (
                  <div
                    key={el.id}
                    onClick={(e) =>
                      setSelectedIds((prev) =>
                        e.shiftKey
                          ? prev.includes(el.id)
                            ? prev.filter((x) => x !== el.id)
                            : [...prev, el.id]
                          : [el.id]
                      )
                    }
                    className={`flex items-center justify-between gap-2 px-2 py-1 rounded border text-[11px] cursor-pointer ${
                      isSel
                        ? 'border-orange-500 bg-orange-500/15 text-white'
                        : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:bg-slate-900'
                    }`}
                  >
                    <span className="truncate font-semibold">
                      [{el.zIndex}] {el.layerName}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateElement(el.id, { visible: !el.visible });
                        }}
                        className="p-0.5 text-slate-400 hover:text-white"
                      >
                        {el.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateElement(el.id, { locked: !el.locked });
                        }}
                        className="p-0.5 text-slate-400 hover:text-amber-300"
                      >
                        {el.locked ? <Lock className="w-3 h-3 text-amber-400" /> : <Unlock className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          duplicateById(el.id);
                        }}
                        className="p-0.5 text-slate-400 hover:text-sky-300"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          commitCanvas({
                            ...canvas,
                            elements: canvas.elements.filter((item) => item.id !== el.id),
                          });
                        }}
                        className="p-0.5 text-slate-400 hover:text-red-400"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <ScoreboardElementInspector
          element={selectedElement}
          matchId={matchId}
          disabled={disabled}
          onChange={(patch) => selectedElement && updateElement(selectedElement.id, patch)}
          onDuplicate={duplicateSelected}
          onDelete={deleteSelected}
          onBringForward={() =>
            selectedElement && updateElement(selectedElement.id, { zIndex: (selectedElement.zIndex || 1) + 1 })
          }
          onSendBackward={() =>
            selectedElement &&
            updateElement(selectedElement.id, { zIndex: Math.max(0, (selectedElement.zIndex || 1) - 1) })
          }
        />
      </div>
    </div>
  );
}
