import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  ListPlus,
  Loader2,
  MonitorCheck,
  Radio,
  RefreshCw,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { extractApiError } from '../../services/api/httpClient.ts';
import { graphicsEngineService } from '../../services/graphics/graphicsEngineService.ts';
import {
  MAIDANLIVE_GRAPHICS_PROGRAM_SOURCE,
  type GraphicsPlayoutStateData,
  type GraphicsTemplateData,
} from '../../types/graphicsStudio.ts';
import { GraphicsTemplateCanvas } from './GraphicsTemplateCanvas.tsx';

interface GraphicsControlRoomPanelProps {
  matchId: string;
  obsConnected: boolean;
}

export function GraphicsControlRoomPanel({
  matchId,
  obsConnected,
}: GraphicsControlRoomPanelProps) {
  const [templates, setTemplates] = useState<GraphicsTemplateData[]>([]);
  const [playout, setPlayout] = useState<GraphicsPlayoutStateData | null>(null);
  const [liveData, setLiveData] = useState<Record<string, unknown>>({});
  const [customData, setCustomData] = useState<Record<string, string>>({});
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string>('');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const notify = (kind: 'ok' | 'err', text: string) => {
    setFeedback({ kind, text });
    window.setTimeout(() => setFeedback((cur) => (cur?.text === text ? null : cur)), 3600);
  };

  const refreshAll = useCallback(async () => {
    if (!matchId) return;
    setLoading(true);
    try {
      const [tpls, state, live] = await Promise.all([
        graphicsEngineService.listTemplates(),
        graphicsEngineService.getPlayoutStatus(matchId),
        graphicsEngineService.getMatchLiveData(matchId),
      ]);
      setTemplates(tpls);
      setPlayout(state);
      setLiveData(live);
      if (tpls.length > 0 && !selectedTemplateId) {
        setSelectedTemplateId(tpls[0].id);
      }
      setCustomData((prev) => {
        if (Object.keys(prev).length > 0) return prev;
        const seeded: Record<string, string> = {};
        for (const [k, v] of Object.entries(live)) {
          seeded[k] = String(v ?? '');
        }
        return seeded;
      });
    } catch (err) {
      notify('err', extractApiError(err, 'Failed to load Graphics Control Room.'));
    } finally {
      setLoading(false);
    }
  }, [matchId, selectedTemplateId]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === selectedTemplateId || t.templateId === selectedTemplateId) || null,
    [templates, selectedTemplateId]
  );

  const buildPayloadData = () => {
    const out: Record<string, unknown> = { ...liveData };
    for (const [k, v] of Object.entries(customData)) {
      if (v !== '') out[k] = v;
    }
    return out;
  };

  const handlePreview = async (tplId?: string) => {
    const targetId = tplId || selectedTemplate?.id || playout?.preview?.templateId;
    if (!targetId) return;
    setBusyAction('preview');
    try {
      const state = await graphicsEngineService.setPreview({
        matchId,
        templateId: targetId,
        data: buildPayloadData(),
      });
      setPlayout(state);
      notify('ok', 'Loaded into private Preview only (not sent to OBS).');
    } catch (err) {
      notify('err', extractApiError(err, 'Failed to update Preview.'));
    } finally {
      setBusyAction('');
    }
  };

  const handleTake = async (tplId?: string, overrideData?: Record<string, unknown>) => {
    setBusyAction('take');
    try {
      const state = await graphicsEngineService.takeToProgram({
        matchId,
        templateId: tplId || (playout?.preview?.templateId ? undefined : selectedTemplate?.id),
        data: overrideData || buildPayloadData(),
      });
      setPlayout(state);
      notify(
        state.program.obsSynced ? 'ok' : 'err',
        state.program.obsSynced
          ? 'Graphic sent ON AIR to OBS Program.'
          : state.program.obsError || 'OBS is disconnected — graphic queued.'
      );
    } catch (err) {
      notify('err', extractApiError(err, 'Failed to TAKE graphic on air.'));
    } finally {
      setBusyAction('');
    }
  };

  const handleUpdateData = async () => {
    setBusyAction('update');
    try {
      const state = await graphicsEngineService.updateActiveProgram({
        matchId,
        data: buildPayloadData(),
      });
      setPlayout(state);
      notify('ok', 'Live Program overlay data updated.');
    } catch (err) {
      notify('err', extractApiError(err, 'Failed to update active Program graphic.'));
    } finally {
      setBusyAction('');
    }
  };

  const handleHide = async () => {
    setBusyAction('hide');
    try {
      const state = await graphicsEngineService.hideProgram(matchId);
      setPlayout(state);
      notify('ok', 'Program graphic hidden cleanly.');
    } catch (err) {
      notify('err', extractApiError(err, 'Failed to hide Program graphic.'));
    } finally {
      setBusyAction('');
    }
  };

  const handleClear = async () => {
    setBusyAction('clear');
    try {
      const state = await graphicsEngineService.clearProgram(matchId);
      setPlayout(state);
      notify('ok', 'Program graphic removed.');
    } catch (err) {
      notify('err', extractApiError(err, 'Failed to clear Program graphic.'));
    } finally {
      setBusyAction('');
    }
  };

  const handleEnsureSource = async () => {
    setBusyAction('sync');
    try {
      const res = await graphicsEngineService.ensureObsSource({ matchId, visible: true });
      notify(res.ok ? 'ok' : 'err', res.ok ? `Synced ${res.sourceName} in OBS.` : res.error || 'OBS sync failed.');
      void refreshAll();
    } catch (err) {
      notify('err', extractApiError(err, 'Failed to sync OBS Browser Source.'));
    } finally {
      setBusyAction('');
    }
  };

  const handleAddToPlaylist = async (tpl: GraphicsTemplateData) => {
    try {
      const state = await graphicsEngineService.addPlaylistItem({
        matchId,
        templateId: tpl.id,
        data: buildPayloadData(),
      });
      setPlayout(state);
      notify('ok', `Added "${tpl.name}" to playlist.`);
    } catch (err) {
      notify('err', extractApiError(err, 'Failed to add to playlist.'));
    }
  };

  const movePlaylistItem = async (idx: number, dir: -1 | 1) => {
    if (!playout) return;
    const list = [...playout.playlist];
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= list.length) return;
    [list[idx], list[nextIdx]] = [list[nextIdx], list[idx]];
    const state = await graphicsEngineService.reorderPlaylist(
      matchId,
      list.map((i) => i.itemId)
    );
    setPlayout(state);
  };

  const dataKeys = ['tournamentName', 'homeTeam', 'awayTeam', 'homeScore', 'awayScore', 'matchTime', 'matchHalf', 'playerName', 'eventLabel', 'sponsorName'];
  const program = playout?.program;
  const preview = playout?.preview;

  return (
    <section className="rounded-xl bg-[#0B0F17] text-slate-100 border border-white/10 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 bg-[#101622] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#E11D48] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-black uppercase tracking-wider text-white">
              Hybrid Graphics Control Room
            </div>
            <div className="text-[10px] text-slate-400 truncate">
              OBS Source: {MAIDANLIVE_GRAPHICS_PROGRAM_SOURCE} · Preview never airs until TAKE / ON AIR
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase ${
              obsConnected
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
            }`}
          >
            {obsConnected ? 'OBS Connected' : 'OBS Disconnected'}
          </span>
          <button
            type="button"
            disabled={busyAction === 'sync'}
            onClick={handleEnsureSource}
            className="h-7 px-2.5 rounded-md bg-white/10 hover:bg-white/15 text-[11px] font-semibold text-white flex items-center gap-1 disabled:opacity-50"
          >
            <MonitorCheck className="w-3.5 h-3.5 text-rose-400" />
            Sync OBS Source
          </button>
          <button
            type="button"
            onClick={() => void refreshAll()}
            className="h-7 w-7 rounded-md bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-300"
            title="Refresh"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <Link
            to="/admin/graphics-studio"
            className="h-7 px-2.5 rounded-md bg-[#E11D48] hover:bg-[#BE123C] text-[11px] font-bold text-white flex items-center gap-1"
          >
            Open Studio
          </Link>
        </div>
      </div>

      {feedback && (
        <div
          className={`px-4 py-2 text-xs font-semibold border-b ${
            feedback.kind === 'ok'
              ? 'bg-emerald-950/50 text-emerald-300 border-emerald-500/20'
              : 'bg-rose-950/50 text-rose-300 border-rose-500/20'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {loading ? (
        <div className="p-8 flex items-center justify-center gap-2 text-xs text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin text-rose-500" />
          Loading graphics playout state...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr_260px] gap-0 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
          {/* Left: Template Picker */}
          <div className="p-3 space-y-2 max-h-[520px] overflow-y-auto bg-[#0E1420]">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Templates ({templates.length})
            </div>
            {templates.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                No templates yet. Open Graphics Studio to create one.
              </p>
            ) : (
              templates.map((tpl) => (
                <div
                  key={tpl.id}
                  onClick={() => setSelectedTemplateId(tpl.id)}
                  className={`p-2.5 rounded-lg border cursor-pointer transition space-y-1 ${
                    selectedTemplateId === tpl.id
                      ? 'bg-rose-500/15 border-rose-500/50'
                      : 'bg-[#0B0F17] border-white/5 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white truncate">{tpl.name}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleAddToPlaylist(tpl);
                      }}
                      title="Queue in playlist"
                      className="text-slate-400 hover:text-rose-400 shrink-0"
                    >
                      <ListPlus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="text-[10px] text-slate-400 capitalize">
                    {tpl.sport} · {tpl.category.replace('_', ' ')}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Center: Private Preview + ON AIR Program + 5 Mandatory Playout Buttons */}
          <div className="p-3 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Private Preview */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                  <span className="text-amber-400 flex items-center gap-1">
                    <Eye className="w-3 h-3" /> Private Preview (Off Air)
                  </span>
                  <span className="text-slate-500 truncate max-w-[140px]">
                    {preview?.templateSnapshot?.name || 'Empty'}
                  </span>
                </div>
                <div
                  className="aspect-video rounded-lg border border-amber-500/40 overflow-hidden relative"
                  style={{
                    backgroundImage:
                      'linear-gradient(45deg, #161E2E 25%, transparent 25%), linear-gradient(-45deg, #161E2E 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #161E2E 75%), linear-gradient(-45deg, transparent 75%, #161E2E 75%)',
                    backgroundSize: '16px 16px',
                    backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                    backgroundColor: '#090D16',
                  }}
                >
                  {preview?.templateSnapshot ? (
                    <GraphicsTemplateCanvas
                      template={preview.templateSnapshot}
                      data={{ ...liveData, ...(preview.data || {}) }}
                      transparent
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[11px] text-slate-500">
                      Click PREVIEW to stage a graphic
                    </div>
                  )}
                </div>
              </div>

              {/* Program / ON AIR */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                  <span
                    className={`flex items-center gap-1 ${
                      program?.visible ? 'text-rose-400' : 'text-slate-400'
                    }`}
                  >
                    <Radio className="w-3 h-3" /> Program Output ({program?.status || 'idle'})
                  </span>
                  <span className="text-slate-400 flex items-center gap-1">
                    {program?.confirmedAt ? (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Confirmed
                      </>
                    ) : (
                      program?.templateSnapshot?.name || 'Empty'
                    )}
                  </span>
                </div>
                <div
                  className={`aspect-video rounded-lg border overflow-hidden relative ${
                    program?.visible ? 'border-rose-500 ring-1 ring-rose-500/40' : 'border-white/10'
                  }`}
                  style={{
                    backgroundImage:
                      'linear-gradient(45deg, #161E2E 25%, transparent 25%), linear-gradient(-45deg, #161E2E 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #161E2E 75%), linear-gradient(-45deg, transparent 75%, #161E2E 75%)',
                    backgroundSize: '16px 16px',
                    backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                    backgroundColor: '#090D16',
                  }}
                >
                  {program?.visible && program?.templateSnapshot ? (
                    <GraphicsTemplateCanvas
                      template={program.templateSnapshot}
                      data={{ ...liveData, ...(program.data || {}) }}
                      transparent
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[11px] text-slate-500">
                      Program output clear
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 5 Mandatory Operator Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => void handlePreview()}
                className="h-9 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-[11px] font-black text-amber-200 flex items-center justify-center gap-1 disabled:opacity-50"
              >
                <Eye className="w-3.5 h-3.5" /> PREVIEW
              </button>
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => void handleTake()}
                className="h-9 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-[11px] font-black text-white flex items-center justify-center gap-1 disabled:opacity-50"
              >
                <Radio className="w-3.5 h-3.5" /> TAKE / ON AIR
              </button>
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => void handleHide()}
                className="h-9 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-bold text-slate-100 flex items-center justify-center gap-1 disabled:opacity-50"
              >
                <EyeOff className="w-3.5 h-3.5" /> HIDE
              </button>
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => void handleClear()}
                className="h-9 rounded-lg bg-white/5 hover:bg-rose-500/20 border border-white/10 text-[11px] font-bold text-rose-300 flex items-center justify-center gap-1 disabled:opacity-50"
              >
                <XCircle className="w-3.5 h-3.5" /> REMOVE
              </button>
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => void handleUpdateData()}
                className="h-9 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-[11px] font-bold text-emerald-200 flex items-center justify-center gap-1 disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" /> UPDATE DATA
              </button>
            </div>

            {/* Graphics Playlist & Recently Aired */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-white/10">
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Graphics Playlist ({playout?.playlist?.length || 0})
                </div>
                <div className="space-y-1 max-h-36 overflow-y-auto">
                  {(playout?.playlist || []).length === 0 ? (
                    <div className="text-[11px] text-slate-500 py-2">Playlist is empty.</div>
                  ) : (
                    playout!.playlist.map((item, idx) => (
                      <div
                        key={item.itemId}
                        className="px-2 py-1.5 rounded-lg bg-[#101622] border border-white/5 flex items-center gap-1.5 text-[11px]"
                      >
                        <span className="flex-1 truncate font-semibold text-slate-200">
                          {item.templateName}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleTake(item.templateId, item.data)}
                          className="px-1.5 py-0.5 rounded bg-[#E11D48] text-white text-[10px] font-bold"
                        >
                          AIR
                        </button>
                        <button type="button" onClick={() => void movePlaylistItem(idx, -1)}>
                          <ArrowUp className="w-3 h-3 text-slate-400 hover:text-white" />
                        </button>
                        <button type="button" onClick={() => void movePlaylistItem(idx, 1)}>
                          <ArrowDown className="w-3 h-3 text-slate-400 hover:text-white" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const state = await graphicsEngineService.removePlaylistItem(
                              matchId,
                              item.itemId
                            );
                            setPlayout(state);
                          }}
                        >
                          <Trash2 className="w-3 h-3 text-slate-500 hover:text-rose-400" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Recently Aired
                </div>
                <div className="space-y-1 max-h-36 overflow-y-auto">
                  {(playout?.history || []).length === 0 ? (
                    <div className="text-[11px] text-slate-500 py-2">No recent activity.</div>
                  ) : (
                    playout!.history.slice(0, 6).map((h, i) => (
                      <div
                        key={`${h.activationId}_${i}`}
                        className="px-2 py-1 rounded bg-[#101622] border border-white/5 flex items-center justify-between text-[10px]"
                      >
                        <span className="truncate text-slate-200">{h.templateName}</span>
                        <span className="uppercase font-bold text-slate-400 shrink-0 ml-2">
                          {h.action}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Dynamic Data Fields */}
          <div className="p-3 space-y-2 bg-[#0E1420] max-h-[520px] overflow-y-auto">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Dynamic Data Fields
              </span>
              <button
                type="button"
                onClick={() => {
                  const seeded: Record<string, string> = {};
                  for (const [k, v] of Object.entries(liveData)) seeded[k] = String(v ?? '');
                  setCustomData(seeded);
                }}
                className="text-[10px] font-semibold text-rose-400 hover:text-rose-300"
              >
                Sync Match
              </button>
            </div>
            <div className="space-y-2">
              {dataKeys.map((key) => (
                <label key={key} className="block space-y-0.5 text-[10px] text-slate-400">
                  <span className="font-mono">{`{{${key}}}`}</span>
                  <input
                    type="text"
                    value={customData[key] ?? ''}
                    onChange={(e) => setCustomData((prev) => ({ ...prev, [key]: e.target.value }))}
                    placeholder={String(liveData[key] ?? '')}
                    className="w-full h-8 px-2 rounded-md bg-[#0B0F17] border border-white/10 text-xs text-white outline-none focus:border-rose-500"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
