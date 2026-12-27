import { Router } from 'express';
import type { Response } from 'express';
import rateLimit from 'express-rate-limit';
import {
  authenticate,
  canManageStream,
  hasBroadcastAccess,
  requireAdminPortal,
  type AuthenticatedRequest,
} from '../../middleware/auth.ts';
import {
  SPORT_DATA_SCHEMAS,
  changeGraphicsTemplateStatus,
  createGraphicsPackage,
  createGraphicsTemplate,
  deleteGraphicsPackage,
  deleteGraphicsTemplate,
  duplicateGraphicsTemplate,
  formatGraphicsTemplate,
  getGraphicsTemplateByIdOrSlug,
  listGraphicsPackages,
  listGraphicsTemplates,
  toggleFavoriteGraphicsTemplate,
  updateGraphicsTemplate,
} from './graphics-template.service.ts';
import {
  addPlaylistItem,
  clearProgramGraphics,
  confirmProgramActivation,
  formatPlayoutState,
  getLiveMatchGraphicsData,
  getProgramOnlyStateForRenderer,
  hideProgramGraphics,
  pushLiveDataToProgramRenderer,
  removePlaylistItem,
  reorderPlaylistItems,
  setGraphicsPreview,
  takeGraphicsToProgram,
  updateActiveProgramData,
} from './graphics-playout.service.ts';
import { syncPersistentGraphicsProgramSource } from './graphics-obs.service.ts';
import { registerStreamEventObserver } from '../../../backend/realtime/socket.ts';

const AUTO_SYNC_EVENTS = new Set([
  'score:updated',
  'score:undo',
  'score:reset',
  'match:result:declared',
  'match:result:updated',
  'cricket:innings_completed',
  'cricket:second_innings_started',
  'cricket:match_completed',
]);

const pendingLiveSyncTimers = new Map<string, ReturnType<typeof setTimeout>>();

registerStreamEventObserver((streamId, event) => {
  if (!streamId || !AUTO_SYNC_EVENTS.has(event)) return;
  if (pendingLiveSyncTimers.has(streamId)) return;
  const timer = setTimeout(() => {
    pendingLiveSyncTimers.delete(streamId);
    void pushLiveDataToProgramRenderer(streamId).catch(() => {});
  }, 150);
  if (typeof timer.unref === 'function') timer.unref();
  pendingLiveSyncTimers.set(streamId, timer);
});

const router = Router();

const graphicsLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 240,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many graphics engine requests. Please pause briefly.' },
});

router.use(graphicsLimiter);

function resolveRequestOrigin(req: AuthenticatedRequest | any): string {
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim();
  const host = String(req.headers['x-forwarded-host'] || req.get('host') || '').split(',')[0].trim();
  return host ? `${proto}://${host}` : '';
}

async function ensureMatchGraphicsAccess(
  req: AuthenticatedRequest,
  res: Response,
  matchId: string
): Promise<boolean> {
  if (!req.user) {
    res.status(401).json({ message: 'Authentication required.' });
    return false;
  }
  if (!matchId) {
    res.status(400).json({ message: 'matchId is required.' });
    return false;
  }
  if (req.user.role === 'SUPER_ADMIN' || req.user.role === 'ADMIN') return true;
  const allowed =
    (await hasBroadcastAccess(req.user, matchId, 'broadcast:control')) ||
    (await canManageStream(req.user, matchId, 'stream'));
  if (!allowed) {
    res.status(403).json({ message: 'You are not authorised to control graphics for this match.' });
    return false;
  }
  return true;
}

/* ==================== PUBLIC-SAFE OBS PROGRAM RENDERER ==================== */
// Strictly returns Program state ONLY — private Preview NEVER leaves the studio!
router.get('/renderer/:matchId', async (req, res) => {
  try {
    const state = await getProgramOnlyStateForRenderer(req.params.matchId);
    res.json(state);
  } catch (err: any) {
    res.status(500).json({ message: err?.message || 'Failed to load Program graphics state.' });
  }
});

router.post('/program/confirm', async (req, res) => {
  try {
    const matchId = String(req.body?.matchId || '');
    const activationId = String(req.body?.activationId || '');
    const result = await confirmProgramActivation(matchId, activationId);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ message: err?.message || 'Failed to confirm Program activation.' });
  }
});

/* =========================== TEMPLATE LIBRARY =========================== */
router.get('/data-schemas', authenticate, requireAdminPortal, (_req, res) => {
  res.json({ schemas: SPORT_DATA_SCHEMAS });
});

router.get('/templates', authenticate, requireAdminPortal, async (req: AuthenticatedRequest, res) => {
  try {
    const templates = await listGraphicsTemplates({
      sport: String(req.query.sport || ''),
      category: String(req.query.category || ''),
      status: String(req.query.status || ''),
      search: String(req.query.search || ''),
      mineOnly: req.query.mine === 'true',
      favoritesOnly: req.query.favorites === 'true',
      currentUserId: String(req.user?._id || ''),
    });
    res.json({ templates });
  } catch (err: any) {
    res.status(500).json({ message: err?.message || 'Failed to load graphics templates.' });
  }
});

router.get('/templates/:id', authenticate, requireAdminPortal, async (req: AuthenticatedRequest, res) => {
  try {
    const doc = await getGraphicsTemplateByIdOrSlug(req.params.id, String(req.user?._id || ''));
    if (!doc) {
      res.status(404).json({ message: 'Graphics template not found.' });
      return;
    }
    res.json({ template: formatGraphicsTemplate(doc, String(req.user?._id || '')) });
  } catch (err: any) {
    res.status(500).json({ message: err?.message || 'Failed to fetch graphics template.' });
  }
});

router.post('/templates', authenticate, requireAdminPortal, async (req: AuthenticatedRequest, res) => {
  try {
    const template = await createGraphicsTemplate(req.body || {}, req.user!);
    res.status(201).json({ template });
  } catch (err: any) {
    res.status(400).json({ message: err?.message || 'Failed to create graphics template.' });
  }
});

router.put('/templates/:id', authenticate, requireAdminPortal, async (req: AuthenticatedRequest, res) => {
  try {
    const template = await updateGraphicsTemplate(req.params.id, req.body || {}, req.user!);
    res.json({ template });
  } catch (err: any) {
    res.status(err?.message?.includes('permission') ? 403 : 400).json({
      message: err?.message || 'Failed to update graphics template.',
    });
  }
});

router.delete('/templates/:id', authenticate, requireAdminPortal, async (req: AuthenticatedRequest, res) => {
  try {
    await deleteGraphicsTemplate(req.params.id, req.user!);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(err?.message?.includes('Only administrators') ? 403 : 400).json({
      message: err?.message || 'Failed to delete graphics template.',
    });
  }
});

router.post('/templates/:id/duplicate', authenticate, requireAdminPortal, async (req: AuthenticatedRequest, res) => {
  try {
    const template = await duplicateGraphicsTemplate(req.params.id, req.user!);
    res.status(201).json({ template });
  } catch (err: any) {
    res.status(400).json({ message: err?.message || 'Failed to duplicate template.' });
  }
});

router.post('/templates/:id/favorite', authenticate, requireAdminPortal, async (req: AuthenticatedRequest, res) => {
  try {
    const template = await toggleFavoriteGraphicsTemplate(req.params.id, String(req.user!._id));
    res.json({ template });
  } catch (err: any) {
    res.status(400).json({ message: err?.message || 'Failed to toggle favorite.' });
  }
});

router.post('/templates/:id/status', authenticate, requireAdminPortal, async (req: AuthenticatedRequest, res) => {
  try {
    const template = await changeGraphicsTemplateStatus(
      req.params.id,
      String(req.body?.status || ''),
      req.user!
    );
    res.json({ template });
  } catch (err: any) {
    res.status(403).json({ message: err?.message || 'Failed to change template status.' });
  }
});

/* =========================== PACKAGES =========================== */
router.get('/packages', authenticate, requireAdminPortal, async (_req, res) => {
  try {
    const packages = await listGraphicsPackages();
    res.json({ packages });
  } catch (err: any) {
    res.status(500).json({ message: err?.message || 'Failed to load packages.' });
  }
});

router.post('/packages', authenticate, requireAdminPortal, async (req: AuthenticatedRequest, res) => {
  try {
    const pkg = await createGraphicsPackage(req.body || {}, req.user!);
    res.status(201).json({ package: pkg });
  } catch (err: any) {
    res.status(400).json({ message: err?.message || 'Failed to create package.' });
  }
});

router.delete('/packages/:id', authenticate, requireAdminPortal, async (req: AuthenticatedRequest, res) => {
  try {
    await deleteGraphicsPackage(req.params.id, req.user!);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(err?.message?.includes('Only administrators') ? 403 : 400).json({
      message: err?.message || 'Failed to delete package.',
    });
  }
});

/* ==================== LIVE MATCH DATA & CONTROL ROOM ==================== */
router.get('/matches/:matchId/live-data', authenticate, requireAdminPortal, async (req: AuthenticatedRequest, res) => {
  try {
    const ok = await ensureMatchGraphicsAccess(req, res, req.params.matchId);
    if (!ok) return;
    const data = await getLiveMatchGraphicsData(req.params.matchId);
    res.json({ data });
  } catch (err: any) {
    res.status(500).json({ message: err?.message || 'Failed to load live match data.' });
  }
});

router.get('/program/status', authenticate, requireAdminPortal, async (req: AuthenticatedRequest, res) => {
  try {
    const matchId = String(req.query.matchId || '');
    const ok = await ensureMatchGraphicsAccess(req, res, matchId);
    if (!ok) return;
    const state = await formatPlayoutState(matchId, undefined, resolveRequestOrigin(req));
    res.json({ state });
  } catch (err: any) {
    res.status(400).json({ message: err?.message || 'Failed to load playout status.' });
  }
});

router.post('/preview', authenticate, requireAdminPortal, async (req: AuthenticatedRequest, res) => {
  try {
    const matchId = String(req.body?.matchId || '');
    const ok = await ensureMatchGraphicsAccess(req, res, matchId);
    if (!ok) return;
    const state = await setGraphicsPreview(
      matchId,
      {
        templateId: String(req.body?.templateId || ''),
        data: req.body?.data,
        templateOverride: req.body?.templateOverride,
      },
      req.user!,
      resolveRequestOrigin(req)
    );
    res.json({ state });
  } catch (err: any) {
    res.status(400).json({ message: err?.message || 'Failed to update Preview.' });
  }
});

router.post('/program/take', authenticate, requireAdminPortal, async (req: AuthenticatedRequest, res) => {
  try {
    const matchId = String(req.body?.matchId || '');
    const ok = await ensureMatchGraphicsAccess(req, res, matchId);
    if (!ok) return;
    const state = await takeGraphicsToProgram(
      matchId,
      {
        templateId: req.body?.templateId ? String(req.body.templateId) : undefined,
        data: req.body?.data,
        origin: resolveRequestOrigin(req),
      },
      req.user!
    );
    res.json({ state });
  } catch (err: any) {
    res.status(400).json({ message: err?.message || 'Failed to TAKE graphic on air.' });
  }
});

router.post('/program/update', authenticate, requireAdminPortal, async (req: AuthenticatedRequest, res) => {
  try {
    const matchId = String(req.body?.matchId || '');
    const ok = await ensureMatchGraphicsAccess(req, res, matchId);
    if (!ok) return;
    const state = await updateActiveProgramData(
      matchId,
      { data: req.body?.data, origin: resolveRequestOrigin(req) },
      req.user!
    );
    res.json({ state });
  } catch (err: any) {
    res.status(400).json({ message: err?.message || 'Failed to update active Program graphic.' });
  }
});

router.post('/program/hide', authenticate, requireAdminPortal, async (req: AuthenticatedRequest, res) => {
  try {
    const matchId = String(req.body?.matchId || '');
    const ok = await ensureMatchGraphicsAccess(req, res, matchId);
    if (!ok) return;
    const state = await hideProgramGraphics(matchId, req.user!, resolveRequestOrigin(req));
    res.json({ state });
  } catch (err: any) {
    res.status(400).json({ message: err?.message || 'Failed to hide Program graphic.' });
  }
});

router.post('/program/clear', authenticate, requireAdminPortal, async (req: AuthenticatedRequest, res) => {
  try {
    const matchId = String(req.body?.matchId || '');
    const ok = await ensureMatchGraphicsAccess(req, res, matchId);
    if (!ok) return;
    const state = await clearProgramGraphics(matchId, req.user!, resolveRequestOrigin(req));
    res.json({ state });
  } catch (err: any) {
    res.status(400).json({ message: err?.message || 'Failed to clear Program graphic.' });
  }
});

router.post('/obs/ensure-source', authenticate, requireAdminPortal, async (req: AuthenticatedRequest, res) => {
  try {
    const matchId = String(req.body?.matchId || '');
    const ok = await ensureMatchGraphicsAccess(req, res, matchId);
    if (!ok) return;
    const origin = resolveRequestOrigin(req);
    const viewerUrl = `${origin.replace(/\/+$/, '')}/graphics/program/${encodeURIComponent(matchId)}`;
    const result = await syncPersistentGraphicsProgramSource({
      matchId,
      viewerUrl,
      width: Number(req.body?.width) || 1920,
      height: Number(req.body?.height) || 1080,
      visible: req.body?.visible !== false,
      refreshCache: Boolean(req.body?.refreshCache),
    });
    res.status(result.ok ? 200 : 400).json(result);
  } catch (err: any) {
    res.status(400).json({ message: err?.message || 'Failed to configure OBS Browser Source.' });
  }
});

/* =========================== PLAYLIST =========================== */
router.post('/playlist', authenticate, requireAdminPortal, async (req: AuthenticatedRequest, res) => {
  try {
    const matchId = String(req.body?.matchId || '');
    const ok = await ensureMatchGraphicsAccess(req, res, matchId);
    if (!ok) return;
    const state = await addPlaylistItem(
      matchId,
      { templateId: String(req.body?.templateId || ''), data: req.body?.data },
      req.user!,
      resolveRequestOrigin(req)
    );
    res.json({ state });
  } catch (err: any) {
    res.status(400).json({ message: err?.message || 'Failed to add playlist item.' });
  }
});

router.put('/playlist/:matchId', authenticate, requireAdminPortal, async (req: AuthenticatedRequest, res) => {
  try {
    const ok = await ensureMatchGraphicsAccess(req, res, req.params.matchId);
    if (!ok) return;
    const orderedIds = Array.isArray(req.body?.orderedItemIds) ? req.body.orderedItemIds : [];
    const state = await reorderPlaylistItems(req.params.matchId, orderedIds, resolveRequestOrigin(req));
    res.json({ state });
  } catch (err: any) {
    res.status(400).json({ message: err?.message || 'Failed to reorder playlist.' });
  }
});

router.delete('/playlist/:matchId/:itemId', authenticate, requireAdminPortal, async (req: AuthenticatedRequest, res) => {
  try {
    const ok = await ensureMatchGraphicsAccess(req, res, req.params.matchId);
    if (!ok) return;
    const state = await removePlaylistItem(req.params.matchId, req.params.itemId, resolveRequestOrigin(req));
    res.json({ state });
  } catch (err: any) {
    res.status(400).json({ message: err?.message || 'Failed to remove playlist item.' });
  }
});

export default router;
