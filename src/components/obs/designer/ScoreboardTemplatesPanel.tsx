import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  History,
  Play,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import type { BroadcastOverlayConfig } from '../../../types/index.ts';
import type {
  ScoreboardDesignerSport,
  ScoreboardTemplateRecord,
} from '../../../types/scoreboardDesigner.ts';
import { scoreboardDesignerService } from '../../../services/obs/scoreboardDesignerService.ts';

interface ScoreboardTemplatesPanelProps {
  matchId: string;
  sport: ScoreboardDesignerSport | 'All';
  config: BroadcastOverlayConfig;
  onApplyLiveResult: (nextConfig: BroadcastOverlayConfig) => void;
  disabled?: boolean;
}

export function ScoreboardTemplatesPanel({
  matchId,
  sport,
  config,
  onApplyLiveResult,
  disabled = false,
}: ScoreboardTemplatesPanelProps) {
  const [templates, setTemplates] = useState<ScoreboardTemplateRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const list = await scoreboardDesignerService.listTemplates({ sport, matchId });
      setTemplates(list);
    } catch {
      setFeedback('Could not load saved templates.');
    } finally {
      setLoading(false);
    }
  }, [sport, matchId]);

  useEffect(() => {
    void loadTemplates();
  }, [loadTemplates]);

  const buildCurrentSnapshot = () => ({
    style: config.style,
    theme: config.theme,
    teamAColor: config.teamAColor,
    teamBColor: config.teamBColor,
    customScoreboardDesign: config.customScoreboardDesign,
    portraitConfig: config.portraitConfig,
    landscapeConfig: config.landscapeConfig,
    lowerThirdSystem: config.lowerThirdSystem,
  });

  const handleSaveNew = async () => {
    const clean = newName.trim() || `${sport} Custom Scoreboard`;
    setBusyId('create');
    setFeedback(null);
    try {
      const created = await scoreboardDesignerService.createTemplate({
        name: clean,
        sport,
        scope: 'global',
        matchId,
        draftConfig: buildCurrentSnapshot(),
        publishNow: false,
      });
      setTemplates((prev) => [created, ...prev]);
      setNewName('');
      setFeedback(`Saved draft "${created.name}".`);
    } catch {
      setFeedback('Failed to create template.');
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateDraft = async (tpl: ScoreboardTemplateRecord) => {
    setBusyId(tpl.id);
    setFeedback(null);
    try {
      const updated = await scoreboardDesignerService.updateTemplate(tpl.id, {
        draftConfig: buildCurrentSnapshot(),
      });
      setTemplates((prev) => prev.map((t) => (t.id === tpl.id ? updated : t)));
      setFeedback(`Updated draft "${updated.name}".`);
    } catch {
      setFeedback('Failed to update template draft.');
    } finally {
      setBusyId(null);
    }
  };

  const handlePublish = async (tpl: ScoreboardTemplateRecord) => {
    setBusyId(tpl.id);
    setFeedback(null);
    try {
      const pub = await scoreboardDesignerService.publishTemplate(tpl.id, buildCurrentSnapshot());
      setTemplates((prev) => prev.map((t) => (t.id === tpl.id ? pub : t)));
      setFeedback(`Published "${pub.name}" v${pub.version}.`);
    } catch {
      setFeedback('Failed to publish template.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRevert = async (tpl: ScoreboardTemplateRecord) => {
    setBusyId(tpl.id);
    setFeedback(null);
    try {
      const rev = await scoreboardDesignerService.revertTemplate(tpl.id);
      setTemplates((prev) => prev.map((t) => (t.id === tpl.id ? rev : t)));
      setFeedback(`Reverted "${rev.name}" to previous version.`);
    } catch (err: any) {
      setFeedback(err?.response?.data?.message || 'No previous published version available.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDuplicate = async (tpl: ScoreboardTemplateRecord) => {
    setBusyId(tpl.id);
    setFeedback(null);
    try {
      const dup = await scoreboardDesignerService.duplicateTemplate(tpl.id);
      setTemplates((prev) => [dup, ...prev]);
      setFeedback(`Duplicated as "${dup.name}".`);
    } catch {
      setFeedback('Failed to duplicate template.');
    } finally {
      setBusyId(null);
    }
  };

  const handleApplyLive = async (tpl: ScoreboardTemplateRecord) => {
    setBusyId(tpl.id);
    setFeedback(null);
    try {
      const res = await scoreboardDesignerService.applyTemplateToMatch(tpl.id, matchId, {
        useDraft: tpl.status !== 'published',
      });
      onApplyLiveResult(res.overlayConfig);
      setFeedback(`Applied "${tpl.name}" live without interrupting video!`);
    } catch {
      setFeedback('Failed to apply template live.');
    } finally {
      setBusyId(null);
    }
  };

  const handleExport = async (tpl: ScoreboardTemplateRecord) => {
    try {
      const data = await scoreboardDesignerService.exportTemplate(tpl.id);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${tpl.name.replace(/[^a-z0-9-_]+/gi, '_').toLowerCase()}.maidan-template.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setFeedback('Failed to export template JSON.');
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const imported = await scoreboardDesignerService.importTemplate({
        template: parsed?.template || parsed,
        matchId,
      });
      setTemplates((prev) => [imported, ...prev]);
      setFeedback(`Imported "${imported.name}".`);
    } catch {
      setFeedback('Invalid template JSON file.');
    }
  };

  const handleDelete = async (tpl: ScoreboardTemplateRecord) => {
    setBusyId(tpl.id);
    try {
      await scoreboardDesignerService.deleteTemplate(tpl.id);
      setTemplates((prev) => prev.filter((t) => t.id !== tpl.id));
    } catch {
      setFeedback('Could not delete template.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-slate-100">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New template name (e.g. Finals Neon Bar)"
          className="flex-1 min-w-[180px] min-h-[34px] px-2.5 text-xs rounded-lg border border-slate-700 bg-slate-900 text-white"
        />
        <button
          type="button"
          disabled={disabled || busyId === 'create'}
          onClick={handleSaveNew}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold"
        >
          <Plus className="w-3.5 h-3.5" />
          Save Current as Draft
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleImportFile}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold"
        >
          <Upload className="w-3.5 h-3.5" />
          Import JSON
        </button>
      </div>

      {feedback && (
        <div className="px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-950/50 text-emerald-300 text-[11px] font-semibold">
          {feedback}
        </div>
      )}

      <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
        {loading && templates.length === 0 && (
          <p className="text-xs text-slate-400 text-center py-4">Loading saved templates...</p>
        )}
        {!loading && templates.length === 0 && (
          <p className="text-xs text-slate-400 text-center py-4">
            No custom scoreboard templates saved yet. Click “Save Current as Draft” to store your layout.
          </p>
        )}
        {templates.map((tpl) => {
          const isActive = config.lowerThirdSystem?.activeTemplateId === tpl.id;
          return (
            <div
              key={tpl.id}
              className={`rounded-lg border p-2.5 space-y-2 ${
                isActive ? 'border-emerald-500 bg-emerald-950/20' : 'border-slate-800 bg-slate-900/70'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white truncate">{tpl.name}</span>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-slate-800 text-slate-300">
                      v{tpl.version} · {tpl.status}
                    </span>
                    {isActive && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-emerald-600 text-white">
                        ACTIVE LIVE
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400">
                    Sport: {tpl.sport} · Scope: {tpl.scope}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    disabled={disabled || busyId === tpl.id}
                    onClick={() => handleApplyLive(tpl)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold"
                  >
                    <Play className="w-3 h-3" />
                    Apply Live
                  </button>
                  <button
                    type="button"
                    disabled={disabled || busyId === tpl.id}
                    onClick={() => handleUpdateDraft(tpl)}
                    title="Overwrite draft with current editor state"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-700 bg-slate-800 hover:bg-slate-700 text-[10px] font-semibold"
                  >
                    <Save className="w-3 h-3" />
                    Update Draft
                  </button>
                  <button
                    type="button"
                    disabled={disabled || busyId === tpl.id}
                    onClick={() => handlePublish(tpl)}
                    title="Publish new version"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-purple-600 hover:bg-purple-500 text-white text-[10px] font-bold"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    Publish
                  </button>
                  {tpl.previousPublishedConfig && (
                    <button
                      type="button"
                      disabled={disabled || busyId === tpl.id}
                      onClick={() => handleRevert(tpl)}
                      title="Revert to previous published version"
                      className="p-1.5 rounded border border-slate-700 bg-slate-800 hover:bg-slate-700"
                    >
                      <History className="w-3 h-3 text-amber-300" />
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={disabled || busyId === tpl.id}
                    onClick={() => handleDuplicate(tpl)}
                    title="Duplicate"
                    className="p-1.5 rounded border border-slate-700 bg-slate-800 hover:bg-slate-700"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport(tpl)}
                    title="Export JSON"
                    className="p-1.5 rounded border border-slate-700 bg-slate-800 hover:bg-slate-700"
                  >
                    <Download className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={disabled || busyId === tpl.id}
                    onClick={() => handleDelete(tpl)}
                    title="Delete"
                    className="p-1.5 rounded border border-red-800/70 bg-red-950/60 text-red-400"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
