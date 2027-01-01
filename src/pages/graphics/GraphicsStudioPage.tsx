import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Code2,
  Copy,
  Database,
  Eye,
  FolderKanban,
  Layers,
  LayoutGrid,
  Loader2,
  Palette,
  Play,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import {
  graphicsEngineService,
  type GraphicsDataSchemaField,
} from '../../services/graphics/graphicsEngineService.ts';
import { getStickyMatchId } from '../../utils/activeMatchSelection.ts';
import {
  DEFAULT_ANIMATION_CONFIG,
  DEFAULT_TEMPLATE_SETTINGS,
  GRAPHICS_CATEGORIES,
  GRAPHICS_SPORTS,
  type GraphicsPackageData,
  type GraphicsSportCategory,
  type GraphicsTemplateData,
  type GraphicsTemplateStatus,
  type GraphicsTemplateType,
} from '../../types/graphicsStudio.ts';
import { GraphicsTemplateCanvas } from '../../components/graphicsStudio/GraphicsTemplateCanvas.tsx';
import { GraphicsCodeEditorView } from '../../components/graphicsStudio/GraphicsCodeEditorView.tsx';
import { GraphicsVisualEditorView } from '../../components/graphicsStudio/GraphicsVisualEditorView.tsx';
import {
  DEFAULT_CODE_CSS,
  DEFAULT_CODE_HTML,
  DEFAULT_CODE_JS,
  VISUAL_BLOCK_PRESETS,
} from '../../components/graphicsStudio/templateBlueprints.ts';

type StudioSection =
  | 'library'
  | 'mine'
  | 'favorites'
  | 'packages'
  | 'data_fields'
  | 'approvals';

function buildNewTemplate(type: GraphicsTemplateType, sport: GraphicsSportCategory): GraphicsTemplateData {
  return {
    id: '',
    templateId: '',
    name: type === 'code' ? 'New Code Graphic' : 'New Visual Graphic',
    description: '',
    sport,
    category: 'scoreboard',
    type,
    status: 'draft',
    version: '1.0.0',
    authorId: '',
    authorName: '',
    thumbnailUrl: '',
    width: 1920,
    height: 1080,
    transparentBackground: true,
    html: type === 'code' ? DEFAULT_CODE_HTML : '',
    css: type === 'code' ? DEFAULT_CODE_CSS : '',
    js: type === 'code' ? DEFAULT_CODE_JS : '',
    elements: type === 'visual' ? VISUAL_BLOCK_PRESETS[0].build() : [],
    dataFields: [],
    settings: { ...DEFAULT_TEMPLATE_SETTINGS },
    animation: { ...DEFAULT_ANIMATION_CONFIG },
    tags: [],
    usageCount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function GraphicsStudioPage() {
  const navigate = useNavigate();
  const { adminUser, customerUser } = useAuth();
  const user = adminUser || customerUser;
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';
  const stickyMatchId = getStickyMatchId();

  const [section, setSection] = useState<StudioSection>('library');
  const [sportFilter, setSportFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [templates, setTemplates] = useState<GraphicsTemplateData[]>([]);
  const [packages, setPackages] = useState<GraphicsPackageData[]>([]);
  const [schemas, setSchemas] = useState<Record<string, GraphicsDataSchemaField[]>>({});
  const [liveData, setLiveData] = useState<Record<string, unknown>>({});
  const [selectedId, setSelectedId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editorDraft, setEditorDraft] = useState<GraphicsTemplateData | null>(null);
  const [saving, setSaving] = useState(false);

  const [newPkgName, setNewPkgName] = useState('');
  const [newPkgSport, setNewPkgSport] = useState<GraphicsSportCategory>('common');

  const showNotice = (msg: string) => {
    setNotice(msg);
    setError('');
    window.setTimeout(() => setNotice((cur) => (cur === msg ? '' : cur)), 3200);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [tplList, pkgList, schemaMap] = await Promise.all([
        graphicsEngineService.listTemplates({
          sport: sportFilter === 'all' ? undefined : sportFilter,
          category: categoryFilter === 'all' ? undefined : categoryFilter,
          status:
            section === 'approvals'
              ? 'pending_approval'
              : statusFilter === 'all'
                ? undefined
                : statusFilter,
          search: search.trim() || undefined,
          mine: section === 'mine' ? true : undefined,
          favorites: section === 'favorites' ? true : undefined,
        }),
        graphicsEngineService.listPackages(),
        graphicsEngineService.getDataSchemas(),
      ]);
      setTemplates(tplList);
      setPackages(pkgList);
      setSchemas(schemaMap || {});
      if (tplList.length > 0 && !tplList.some((t) => t.id === selectedId)) {
        setSelectedId(tplList[0].id);
      }
      if (stickyMatchId) {
        graphicsEngineService
          .getMatchLiveData(stickyMatchId)
          .then((d) => setLiveData(d))
          .catch(() => {});
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to load Graphics Studio library.'));
    } finally {
      setLoading(false);
    }
  }, [sportFilter, categoryFilter, statusFilter, search, section, selectedId, stickyMatchId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === selectedId) || templates[0] || null,
    [templates, selectedId]
  );

  const openControlRoom = () => {
    const base = user?.role === 'BROADCASTER' ? '/broadcaster/control-room' : '/admin/broadcast-studio';
    if (stickyMatchId) {
      navigate(`${base}/${encodeURIComponent(stickyMatchId)}?tab=graphics`);
    } else {
      navigate(base);
    }
  };

  const handleSaveDraft = async (publish = false) => {
    if (!editorDraft) return;
    setSaving(true);
    setError('');
    try {
      const payload: Partial<GraphicsTemplateData> = {
        ...editorDraft,
        status: publish ? (isAdmin ? 'published' : 'pending_approval') : editorDraft.status,
      };
      const saved = editorDraft.id
        ? await graphicsEngineService.updateTemplate(editorDraft.id, payload)
        : await graphicsEngineService.createTemplate(payload);
      setEditorDraft(saved);
      showNotice(
        publish
          ? isAdmin
            ? `Published "${saved.name}" v${saved.version}`
            : `Submitted "${saved.name}" for admin approval`
          : `Saved "${saved.name}" v${saved.version}`
      );
      void loadData();
    } catch (err) {
      setError(extractApiError(err, 'Could not save template.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (tpl: GraphicsTemplateData) => {
    try {
      const copy = await graphicsEngineService.duplicateTemplate(tpl.id);
      showNotice(`Duplicated "${tpl.name}"`);
      setSelectedId(copy.id);
      void loadData();
    } catch (err) {
      setError(extractApiError(err, 'Failed to duplicate template.'));
    }
  };

  const handleDelete = async (tpl: GraphicsTemplateData) => {
    try {
      await graphicsEngineService.deleteTemplate(tpl.id);
      showNotice(`Deleted "${tpl.name}"`);
      void loadData();
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete template.'));
    }
  };

  const handleStatusChange = async (tpl: GraphicsTemplateData, status: GraphicsTemplateStatus) => {
    try {
      await graphicsEngineService.changeStatus(tpl.id, status);
      showNotice(`Updated "${tpl.name}" to ${status}`);
      void loadData();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update template status.'));
    }
  };

  const handleToggleFav = async (tpl: GraphicsTemplateData) => {
    try {
      await graphicsEngineService.toggleFavorite(tpl.id);
      void loadData();
    } catch (err) {
      setError(extractApiError(err, 'Failed to toggle favorite.'));
    }
  };

  const handleCreatePackage = async () => {
    if (!newPkgName.trim()) return;
    try {
      await graphicsEngineService.createPackage({
        name: newPkgName.trim(),
        sport: newPkgSport,
        templateIds: selectedTemplate ? [selectedTemplate.templateId] : [],
      });
      setNewPkgName('');
      showNotice('Graphics package created');
      void loadData();
    } catch (err) {
      setError(extractApiError(err, 'Failed to create package.'));
    }
  };

  if (editorDraft) {
    if (editorDraft.type === 'code') {
      return (
        <GraphicsCodeEditorView
          draft={editorDraft}
          liveData={liveData}
          saving={saving}
          onChange={setEditorDraft}
          onSave={handleSaveDraft}
          onBack={() => {
            setEditorDraft(null);
            void loadData();
          }}
          onUseInControlRoom={openControlRoom}
        />
      );
    }
    return (
      <GraphicsVisualEditorView
        draft={editorDraft}
        liveData={liveData}
        saving={saving}
        onChange={setEditorDraft}
        onSave={handleSaveDraft}
        onBack={() => {
          setEditorDraft(null);
          void loadData();
        }}
        onUseInControlRoom={openControlRoom}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex">
      {/* Left Studio Sidebar */}
      <aside className="w-56 bg-[#101622] border-r border-white/10 flex flex-col shrink-0">
        <div className="h-14 px-4 border-b border-white/10 flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#E11D48] flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-black tracking-wide text-white truncate">GRAPHICS STUDIO</div>
            <div className="text-[10px] text-slate-400 truncate">Hybrid OBS Engine</div>
          </div>
        </div>

        <nav className="flex-1 p-2.5 space-y-1 text-xs font-semibold">
          {(
            [
              { id: 'library', label: 'Template Library', Icon: LayoutGrid },
              { id: 'mine', label: 'My Templates', Icon: Layers },
              { id: 'favorites', label: 'Favorites', Icon: Star },
              { id: 'packages', label: 'Packages', Icon: FolderKanban },
              { id: 'data_fields', label: 'Data Fields', Icon: Database },
              ...(isAdmin
                ? [{ id: 'approvals' as StudioSection, label: 'Approvals', Icon: CheckCircle2 }]
                : []),
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSection(id)}
              className={`w-full h-9 px-3 rounded-lg flex items-center gap-2.5 transition ${
                section === id
                  ? 'bg-[#E11D48] text-white'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={() =>
              setEditorDraft(
                buildNewTemplate('visual', sportFilter === 'all' ? 'common' : (sportFilter as GraphicsSportCategory))
              )
            }
            className="w-full h-9 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-xs font-bold text-white flex items-center justify-center gap-1.5"
          >
            <Palette className="w-3.5 h-3.5" />
            New Visual Graphic
          </button>
          <button
            type="button"
            onClick={() =>
              setEditorDraft(
                buildNewTemplate('code', sportFilter === 'all' ? 'common' : (sportFilter as GraphicsSportCategory))
              )
            }
            className="w-full h-9 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-bold text-slate-100 flex items-center justify-center gap-1.5"
          >
            <Code2 className="w-3.5 h-3.5" />
            New Code Template
          </button>
          <button
            type="button"
            onClick={() =>
              navigate(user?.role === 'BROADCASTER' ? '/broadcaster/dashboard' : '/admin/dashboard')
            }
            className="w-full h-8 rounded-lg bg-transparent hover:bg-white/5 text-[11px] font-semibold text-slate-400 flex items-center justify-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Portal
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-14 px-5 bg-[#101622] border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-sm font-black text-white tracking-wide truncate">
              {section === 'packages'
                ? 'Graphics Packages'
                : section === 'data_fields'
                  ? 'Live Match Data Schemas'
                  : section === 'approvals'
                    ? 'Pending Template Approvals'
                    : section === 'mine'
                      ? 'My Templates'
                      : section === 'favorites'
                        ? 'Favorite Templates'
                        : 'Template Library'}
            </h1>
            {notice && (
              <span className="px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300 truncate">
                {notice}
              </span>
            )}
            {error && (
              <span className="px-2.5 py-1 rounded-md bg-rose-500/15 border border-rose-500/30 text-[11px] font-semibold text-rose-300 truncate">
                {error}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={openControlRoom}
            className="h-8 px-3.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-bold text-white flex items-center gap-1.5 shrink-0"
          >
            <Play className="w-3.5 h-3.5 text-rose-400" />
            Open Control Room
          </button>
        </header>

        {section === 'data_fields' ? (
          <div className="flex-1 p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(schemas).map(([sportKey, fields]) => (
              <div
                key={sportKey}
                className="rounded-xl bg-[#101622] border border-white/10 p-4 space-y-3"
              >
                <h2 className="text-xs font-black uppercase tracking-wider text-rose-400">
                  {sportKey}
                </h2>
                <div className="space-y-2">
                  {fields.map((f) => (
                    <div
                      key={f.key}
                      className="p-2.5 rounded-lg bg-[#0B0F17] border border-white/5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-[11px] text-emerald-300">{`{{${f.key}}}`}</div>
                        <div className="text-[11px] text-slate-400 truncate">{f.description}</div>
                      </div>
                      <span className="text-[10px] font-bold uppercase text-slate-500">{f.type}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : section === 'packages' ? (
          <div className="flex-1 p-5 overflow-y-auto space-y-4">
            <div className="rounded-xl bg-[#101622] border border-white/10 p-4 flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={newPkgName}
                onChange={(e) => setNewPkgName(e.target.value)}
                placeholder="New package name..."
                className="h-9 px-3 rounded-lg bg-[#0B0F17] border border-white/10 text-xs text-white flex-1 min-w-[200px] outline-none"
              />
              <select
                value={newPkgSport}
                onChange={(e) => setNewPkgSport(e.target.value as GraphicsSportCategory)}
                className="h-9 px-3 rounded-lg bg-[#0B0F17] border border-white/10 text-xs text-white outline-none"
              >
                {GRAPHICS_SPORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleCreatePackage}
                className="h-9 px-4 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-xs font-bold text-white flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Create Package
              </button>
            </div>

            {packages.length === 0 ? (
              <div className="p-10 rounded-xl bg-[#101622] border border-dashed border-white/10 text-center text-xs text-slate-400">
                No graphics packages saved yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {packages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className="rounded-xl bg-[#101622] border border-white/10 p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-white">{pkg.name}</div>
                        <div className="text-[11px] uppercase font-semibold text-rose-400">
                          {pkg.sport} · {pkg.templateIds.length} templates
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await graphicsEngineService.deletePackage(pkg.id).catch((e) =>
                            setError(extractApiError(e))
                          );
                          void loadData();
                        }}
                        className="text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1 grid grid-cols-1 xl:grid-cols-[1fr_340px] min-h-0 overflow-hidden">
            {/* Center Grid + Filters */}
            <div className="flex flex-col min-w-0 overflow-hidden">
              <div className="p-4 border-b border-white/10 space-y-3 bg-[#0E1420]">
                {/* Sport pills */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {[{ id: 'all', label: 'All Sports' }, ...GRAPHICS_SPORTS].map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSportFilter(s.id)}
                      className={`h-7 px-3 rounded-lg text-[11px] font-bold transition ${
                        sportFilter === s.id
                          ? 'bg-[#E11D48] text-white'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>

                {/* Search & filters */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search templates..."
                      className="w-full h-9 pl-8 pr-3 rounded-lg bg-[#0B0F17] border border-white/10 text-xs text-white outline-none focus:border-rose-500"
                    />
                  </div>
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="h-9 px-3 rounded-lg bg-[#0B0F17] border border-white/10 text-xs text-slate-200 outline-none"
                  >
                    <option value="all">All Categories</option>
                    {GRAPHICS_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  {section !== 'approvals' && (
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="h-9 px-3 rounded-lg bg-[#0B0F17] border border-white/10 text-xs text-slate-200 outline-none"
                    >
                      <option value="all">All Statuses</option>
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                      <option value="pending_approval">Pending Approval</option>
                      <option value="archived">Archived</option>
                    </select>
                  )}
                </div>
              </div>

              <div className="flex-1 p-4 overflow-y-auto">
                {loading ? (
                  <div className="h-56 flex items-center justify-center text-slate-400 gap-2 text-xs">
                    <Loader2 className="w-4 h-4 animate-spin text-rose-500" />
                    Loading templates...
                  </div>
                ) : templates.length === 0 ? (
                  <div className="h-64 rounded-xl bg-[#101622] border border-dashed border-white/10 flex flex-col items-center justify-center gap-3 p-6 text-center">
                    <Sparkles className="w-8 h-8 text-rose-500/60" />
                    <div className="text-sm font-bold text-white">No templates found</div>
                    <p className="text-xs text-slate-400 max-w-sm">
                      Create your first reusable HTML/CSS/JS code template or no-code visual overlay bound to real match data.
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditorDraft(buildNewTemplate('visual', 'common'))}
                        className="h-8 px-3.5 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-xs font-bold text-white"
                      >
                        Visual Builder
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditorDraft(buildNewTemplate('code', 'common'))}
                        className="h-8 px-3.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-bold text-white"
                      >
                        Code Editor
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
                    {templates.map((tpl) => {
                      const active = selectedTemplate?.id === tpl.id;
                      return (
                        <div
                          key={tpl.id}
                          onClick={() => setSelectedId(tpl.id)}
                          className={`rounded-xl overflow-hidden border bg-[#101622] cursor-pointer transition ${
                            active
                              ? 'border-[#E11D48] ring-1 ring-[#E11D48]/50'
                              : 'border-white/10 hover:border-white/25'
                          }`}
                        >
                          <div
                            className="aspect-video relative overflow-hidden"
                            style={{
                              backgroundImage:
                                'linear-gradient(45deg, #161E2E 25%, transparent 25%), linear-gradient(-45deg, #161E2E 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #161E2E 75%), linear-gradient(-45deg, transparent 75%, #161E2E 75%)',
                              backgroundSize: '18px 18px',
                              backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0px',
                              backgroundColor: '#0E1420',
                            }}
                          >
                            <GraphicsTemplateCanvas
                              template={tpl}
                              data={liveData}
                              transparent={tpl.transparentBackground}
                            />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleToggleFav(tpl);
                              }}
                              className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-black/60 hover:bg-black/80 flex items-center justify-center"
                            >
                              <Star
                                className={`w-3.5 h-3.5 ${
                                  tpl.isFavorite ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                                }`}
                              />
                            </button>
                          </div>
                          <div className="p-3 space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="text-xs font-bold text-white truncate">{tpl.name}</div>
                              <span className="text-[10px] font-bold uppercase text-rose-400 shrink-0">
                                {tpl.type}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-slate-400">
                              <span className="capitalize">
                                {tpl.sport} · {tpl.category.replace('_', ' ')}
                              </span>
                              <span className="uppercase text-[10px] font-semibold">
                                {tpl.status.replace('_', ' ')}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Right Inspector */}
            <aside className="bg-[#101622] border-l border-white/10 p-4 flex flex-col gap-4 overflow-y-auto">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                <Eye className="w-3.5 h-3.5 text-rose-400" />
                Template Inspector
              </div>
              {!selectedTemplate ? (
                <p className="text-xs text-slate-500">
                  Select a template to inspect, edit, or send it to the Broadcast Control Room.
                </p>
              ) : (
                <>
                  <div
                    className="aspect-video rounded-xl border border-white/10 overflow-hidden"
                    style={{
                      backgroundImage:
                        'linear-gradient(45deg, #161E2E 25%, transparent 25%), linear-gradient(-45deg, #161E2E 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #161E2E 75%), linear-gradient(-45deg, transparent 75%, #161E2E 75%)',
                      backgroundSize: '18px 18px',
                      backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0px',
                      backgroundColor: '#0E1420',
                    }}
                  >
                    <GraphicsTemplateCanvas
                      template={selectedTemplate}
                      data={liveData}
                      transparent={selectedTemplate.transparentBackground}
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="text-sm font-black text-white">{selectedTemplate.name}</div>
                    <div className="text-[11px] font-mono text-slate-400">
                      {selectedTemplate.templateId} · v{selectedTemplate.version}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="p-2 rounded-lg bg-[#0B0F17] border border-white/5">
                      <div className="text-slate-500">Sport</div>
                      <div className="font-bold text-slate-200 capitalize">{selectedTemplate.sport}</div>
                    </div>
                    <div className="p-2 rounded-lg bg-[#0B0F17] border border-white/5">
                      <div className="text-slate-500">Status</div>
                      <div className="font-bold text-slate-200 uppercase">
                        {selectedTemplate.status.replace('_', ' ')}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => setEditorDraft({ ...selectedTemplate })}
                      className="w-full h-9 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-xs font-bold text-white flex items-center justify-center gap-1.5"
                    >
                      {selectedTemplate.type === 'code' ? (
                        <Code2 className="w-3.5 h-3.5" />
                      ) : (
                        <Palette className="w-3.5 h-3.5" />
                      )}
                      Open in {selectedTemplate.type === 'code' ? 'Code' : 'Visual'} Editor
                    </button>
                    <button
                      type="button"
                      onClick={openControlRoom}
                      className="w-full h-9 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-bold text-white flex items-center justify-center gap-1.5"
                    >
                      <Play className="w-3.5 h-3.5 text-rose-400" />
                      Use in Control Room
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => void handleDuplicate(selectedTemplate)}
                        className="h-8 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-semibold text-slate-200 flex items-center justify-center gap-1"
                      >
                        <Copy className="w-3 h-3" />
                        Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(selectedTemplate)}
                        className="h-8 rounded-lg bg-white/5 hover:bg-rose-500/20 text-[11px] font-semibold text-rose-300 flex items-center justify-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        Delete
                      </button>
                    </div>
                    {isAdmin && selectedTemplate.status !== 'published' && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(selectedTemplate, 'published')}
                        className="w-full h-8 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-xs font-bold text-emerald-300 flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve & Publish
                      </button>
                    )}
                  </div>
                </>
              )}
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
