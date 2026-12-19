import { Router } from 'express';
import type { Response } from 'express';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import {
  authenticate,
  canManageStream,
  hasBroadcastAccess,
  hasGranularPermission,
  requireAdminPortal,
} from '../middleware/auth.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { ScoreboardTemplate } from '../models/ScoreboardTemplate.ts';
import { LiveStream } from '../models/LiveStream.ts';
import { sanitizeText } from '../utils/sanitize.ts';
import {
  mergeOverlayConfigPatch,
  normalizeCustomScoreboardDesign,
  normalizeOverlayConfig,
  normalizeOrientationLayoutOverrides,
  DEFAULT_VIEWER_LANDSCAPE_BOX,
  DEFAULT_VIEWER_PORTRAIT_BOX,
} from '../../src/utils/overlayConfig.ts';
import {
  normalizeCustomScoreboardCanvasConfig,
  normalizeLowerThirdSystemConfig,
} from '../../src/utils/scoreboardCanvasNormalizer.ts';
import { emitBroadcastStudioEvent, emitStreamEvent } from '../socket/index.ts';
import { recordActivity } from '../utils/audit.ts';

const router = Router();

const VALID_SPORTS = new Set(['Cricket', 'Kabaddi', 'Football', 'Volleyball', 'Other', 'All']);
const VALID_SCOPES = new Set(['global', 'tournament', 'match']);

const templateWriteLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many scoreboard template updates. Please wait briefly.' },
});

function sanitizeTemplateConfigBlob(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const src = raw as Record<string, unknown>;
  const out: Record<string, unknown> = {};

  if (src.customScoreboardDesign && typeof src.customScoreboardDesign === 'object') {
    out.customScoreboardDesign = normalizeCustomScoreboardDesign(
      src.customScoreboardDesign as Record<string, unknown>
    );
  }
  if (src.canvasLayout && typeof src.canvasLayout === 'object') {
    out.canvasLayout = normalizeCustomScoreboardCanvasConfig(src.canvasLayout);
  }
  if (src.portraitConfig && typeof src.portraitConfig === 'object') {
    out.portraitConfig = normalizeOrientationLayoutOverrides(
      src.portraitConfig,
      DEFAULT_VIEWER_PORTRAIT_BOX
    );
  }
  if (src.landscapeConfig && typeof src.landscapeConfig === 'object') {
    out.landscapeConfig = normalizeOrientationLayoutOverrides(
      src.landscapeConfig,
      DEFAULT_VIEWER_LANDSCAPE_BOX
    );
  }
  if (src.lowerThirdSystem && typeof src.lowerThirdSystem === 'object') {
    out.lowerThirdSystem = normalizeLowerThirdSystemConfig(src.lowerThirdSystem);
  }
  if (typeof src.style === 'string' && src.style.trim()) {
    out.style = sanitizeText(src.style, 80);
  }
  if (typeof src.theme === 'string' && src.theme.trim()) {
    out.theme = sanitizeText(src.theme, 60);
  }
  if (typeof src.teamAColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(src.teamAColor.trim())) {
    out.teamAColor = src.teamAColor.trim().toUpperCase();
  }
  if (typeof src.teamBColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(src.teamBColor.trim())) {
    out.teamBColor = src.teamBColor.trim().toUpperCase();
  }

  return out;
}

function formatTemplateDoc(doc: any) {
  const id = String(doc._id || doc.id);
  return {
    id,
    name: doc.name || 'Custom Template',
    description: doc.description || '',
    sport: doc.sport || 'All',
    scope: doc.scope || 'global',
    tournamentId: doc.tournamentId ? String(doc.tournamentId) : null,
    matchId: doc.matchId ? String(doc.matchId) : null,
    isDefault: Boolean(doc.isDefault),
    status: doc.status === 'published' ? 'published' : 'draft',
    version: Number(doc.version) || 1,
    draftConfig: doc.draftConfig || {},
    publishedConfig: doc.publishedConfig || {},
    previousPublishedConfig: doc.previousPublishedConfig || null,
    createdByName: doc.createdByName || '',
    updatedByName: doc.updatedByName || '',
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : undefined,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : undefined,
  };
}

async function canModifyMatchOverlay(req: AuthenticatedRequest, matchId: string): Promise<boolean> {
  const user = req.user!;
  if (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') return true;
  const [canStream, canScore, canOverlay, canScoreGranular] = await Promise.all([
    canManageStream(user, matchId, 'stream'),
    canManageStream(user, matchId, 'score'),
    hasBroadcastAccess(user, matchId, 'broadcast:manage_overlays'),
    hasGranularPermission(user, 'matches:score', { scopeType: 'match', scopeId: matchId }),
  ]);
  return Boolean(canStream || canScore || canOverlay || canScoreGranular);
}

// GET /api/obs/scoreboard-templates
router.get(
  '/',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const sport = typeof req.query.sport === 'string' ? req.query.sport.trim() : '';
      const matchId = typeof req.query.matchId === 'string' ? req.query.matchId.trim() : '';
      const tournamentId =
        typeof req.query.tournamentId === 'string' ? req.query.tournamentId.trim() : '';

      const orScope: Record<string, unknown>[] = [{ scope: 'global' }];
      if (tournamentId && mongoose.Types.ObjectId.isValid(tournamentId)) {
        orScope.push({ scope: 'tournament', tournamentId });
      }
      if (matchId && mongoose.Types.ObjectId.isValid(matchId)) {
        orScope.push({ scope: 'match', matchId });
      }

      const query: Record<string, unknown> = { $or: orScope };
      if (sport && VALID_SPORTS.has(sport) && sport !== 'All') {
        query.sport = { $in: [sport, 'All'] };
      }

      const docs = await ScoreboardTemplate.find(query)
        .sort({ isDefault: -1, updatedAt: -1 })
        .limit(100)
        .lean();

      res.json({ templates: docs.map(formatTemplateDoc) });
    } catch (err) {
      console.error('[ScoreboardTemplates] List error:', err);
      res.status(500).json({ message: 'Failed to load scoreboard templates.' });
    }
  }
);

// POST /api/obs/scoreboard-templates
router.post(
  '/',
  authenticate,
  requireAdminPortal,
  templateWriteLimiter,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const name = sanitizeText(req.body?.name, 140);
      if (!name) {
        res.status(400).json({ message: 'Template name is required.' });
        return;
      }

      const sport = VALID_SPORTS.has(req.body?.sport) ? req.body.sport : 'All';
      const scope = VALID_SCOPES.has(req.body?.scope) ? req.body.scope : 'global';
      const matchId =
        typeof req.body?.matchId === 'string' && mongoose.Types.ObjectId.isValid(req.body.matchId)
          ? req.body.matchId
          : null;
      const tournamentId =
        typeof req.body?.tournamentId === 'string' &&
        mongoose.Types.ObjectId.isValid(req.body.tournamentId)
          ? req.body.tournamentId
          : null;

      if (matchId && !(await canModifyMatchOverlay(req, matchId))) {
        res.status(403).json({ message: 'Forbidden: Not authorized for this match.' });
        return;
      }

      const draftConfig = sanitizeTemplateConfigBlob(
        req.body?.draftConfig ?? req.body?.config ?? req.body
      );
      const publishNow = Boolean(req.body?.publishNow || req.body?.status === 'published');
      const actorName = sanitizeText(req.user?.name || req.user?.email || 'Admin', 120);

      const created = await ScoreboardTemplate.create({
        name,
        description: sanitizeText(req.body?.description, 400),
        sport,
        scope,
        tournamentId,
        matchId,
        ownerUserId: req.user!._id,
        isDefault: Boolean(req.body?.isDefault),
        status: publishNow ? 'published' : 'draft',
        version: 1,
        draftConfig,
        publishedConfig: publishNow ? draftConfig : {},
        previousPublishedConfig: null,
        createdByName: actorName,
        updatedByName: actorName,
      });

      res.status(201).json({ template: formatTemplateDoc(created) });
    } catch (err) {
      console.error('[ScoreboardTemplates] Create error:', err);
      res.status(500).json({ message: 'Failed to create scoreboard template.' });
    }
  }
);

// POST /api/obs/scoreboard-templates/import
router.post(
  '/import',
  authenticate,
  requireAdminPortal,
  templateWriteLimiter,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const payload =
        req.body?.template && typeof req.body.template === 'object' ? req.body.template : req.body;
      const rawName = sanitizeText(payload?.name, 120) || 'Imported Scoreboard Template';
      const sport = VALID_SPORTS.has(payload?.sport) ? payload.sport : 'All';
      const scope = VALID_SCOPES.has(req.body?.scope) ? req.body.scope : 'global';
      const matchId =
        typeof req.body?.matchId === 'string' && mongoose.Types.ObjectId.isValid(req.body.matchId)
          ? req.body.matchId
          : null;
      const rawConfig = payload?.publishedConfig && Object.keys(payload.publishedConfig).length > 0
        ? payload.publishedConfig
        : payload?.draftConfig || payload?.config || payload;

      const draftConfig = sanitizeTemplateConfigBlob(rawConfig);
      const actorName = sanitizeText(req.user?.name || req.user?.email || 'Admin', 120);

      const created = await ScoreboardTemplate.create({
        name: `${rawName} (Imported)`.slice(0, 140),
        description: sanitizeText(payload?.description, 400),
        sport,
        scope,
        matchId,
        ownerUserId: req.user!._id,
        isDefault: false,
        status: 'draft',
        version: 1,
        draftConfig,
        publishedConfig: {},
        previousPublishedConfig: null,
        createdByName: actorName,
        updatedByName: actorName,
      });

      res.status(201).json({ template: formatTemplateDoc(created) });
    } catch (err) {
      console.error('[ScoreboardTemplates] Import error:', err);
      res.status(500).json({ message: 'Failed to import scoreboard template.' });
    }
  }
);

// GET /api/obs/scoreboard-templates/:templateId/export
router.get(
  '/:templateId/export',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { templateId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(templateId)) {
        res.status(400).json({ message: 'Invalid template ID.' });
        return;
      }
      const doc = await ScoreboardTemplate.findById(templateId).lean();
      if (!doc) {
        res.status(404).json({ message: 'Scoreboard template not found.' });
        return;
      }
      const formatted = formatTemplateDoc(doc);
      res.json({
        exportVersion: 1,
        exportedAtIso: new Date().toISOString(),
        template: {
          name: formatted.name,
          description: formatted.description,
          sport: formatted.sport,
          version: formatted.version,
          draftConfig: formatted.draftConfig,
          publishedConfig: formatted.publishedConfig,
        },
      });
    } catch (err) {
      console.error('[ScoreboardTemplates] Export error:', err);
      res.status(500).json({ message: 'Failed to export scoreboard template.' });
    }
  }
);

// PATCH /api/obs/scoreboard-templates/:templateId
router.patch(
  '/:templateId',
  authenticate,
  requireAdminPortal,
  templateWriteLimiter,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { templateId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(templateId)) {
        res.status(400).json({ message: 'Invalid template ID.' });
        return;
      }
      const doc = await ScoreboardTemplate.findById(templateId);
      if (!doc) {
        res.status(404).json({ message: 'Scoreboard template not found.' });
        return;
      }
      if (doc.matchId && !(await canModifyMatchOverlay(req, String(doc.matchId)))) {
        res.status(403).json({ message: 'Forbidden: Not authorized to edit this template.' });
        return;
      }

      if (typeof req.body?.name === 'string' && req.body.name.trim()) {
        doc.name = sanitizeText(req.body.name, 140);
      }
      if (typeof req.body?.description === 'string') {
        doc.description = sanitizeText(req.body.description, 400);
      }
      if (VALID_SPORTS.has(req.body?.sport)) {
        doc.sport = req.body.sport;
      }
      if (typeof req.body?.isDefault === 'boolean') {
        doc.isDefault = req.body.isDefault;
      }
      if (req.body?.draftConfig && typeof req.body.draftConfig === 'object') {
        doc.draftConfig = sanitizeTemplateConfigBlob(req.body.draftConfig);
        doc.markModified?.('draftConfig');
      }
      doc.updatedByName = sanitizeText(req.user?.name || req.user?.email || 'Admin', 120);
      await doc.save();

      res.json({ template: formatTemplateDoc(doc) });
    } catch (err) {
      console.error('[ScoreboardTemplates] Update error:', err);
      res.status(500).json({ message: 'Failed to update scoreboard template.' });
    }
  }
);

// POST /api/obs/scoreboard-templates/:templateId/duplicate
router.post(
  '/:templateId/duplicate',
  authenticate,
  requireAdminPortal,
  templateWriteLimiter,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { templateId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(templateId)) {
        res.status(400).json({ message: 'Invalid template ID.' });
        return;
      }
      const source = await ScoreboardTemplate.findById(templateId).lean();
      if (!source) {
        res.status(404).json({ message: 'Scoreboard template not found.' });
        return;
      }

      const actorName = sanitizeText(req.user?.name || req.user?.email || 'Admin', 120);
      const customName = sanitizeText(req.body?.name, 140);
      const duplicated = await ScoreboardTemplate.create({
        name: customName || `${(source as any).name} (Copy)`.slice(0, 140),
        description: (source as any).description || '',
        sport: (source as any).sport || 'All',
        scope: (source as any).scope || 'global',
        tournamentId: (source as any).tournamentId || null,
        matchId: (source as any).matchId || null,
        ownerUserId: req.user!._id,
        isDefault: false,
        status: 'draft',
        version: 1,
        draftConfig: (source as any).draftConfig || (source as any).publishedConfig || {},
        publishedConfig: {},
        previousPublishedConfig: null,
        createdByName: actorName,
        updatedByName: actorName,
      });

      res.status(201).json({ template: formatTemplateDoc(duplicated) });
    } catch (err) {
      console.error('[ScoreboardTemplates] Duplicate error:', err);
      res.status(500).json({ message: 'Failed to duplicate scoreboard template.' });
    }
  }
);

// POST /api/obs/scoreboard-templates/:templateId/publish
router.post(
  '/:templateId/publish',
  authenticate,
  requireAdminPortal,
  templateWriteLimiter,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { templateId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(templateId)) {
        res.status(400).json({ message: 'Invalid template ID.' });
        return;
      }
      const doc = await ScoreboardTemplate.findById(templateId);
      if (!doc) {
        res.status(404).json({ message: 'Scoreboard template not found.' });
        return;
      }

      if (req.body?.draftConfig && typeof req.body.draftConfig === 'object') {
        doc.draftConfig = sanitizeTemplateConfigBlob(req.body.draftConfig);
        doc.markModified?.('draftConfig');
      }

      const prevPub =
        doc.publishedConfig && Object.keys(doc.publishedConfig).length > 0
          ? JSON.parse(JSON.stringify(doc.publishedConfig))
          : null;
      if (prevPub) {
        doc.previousPublishedConfig = prevPub;
        doc.markModified?.('previousPublishedConfig');
      }

      doc.publishedConfig = JSON.parse(JSON.stringify(doc.draftConfig || {}));
      doc.markModified?.('publishedConfig');
      doc.status = 'published';
      doc.version = (Number(doc.version) || 1) + 1;
      doc.updatedByName = sanitizeText(req.user?.name || req.user?.email || 'Admin', 120);
      await doc.save();

      res.json({ template: formatTemplateDoc(doc) });
    } catch (err) {
      console.error('[ScoreboardTemplates] Publish error:', err);
      res.status(500).json({ message: 'Failed to publish scoreboard template.' });
    }
  }
);

// POST /api/obs/scoreboard-templates/:templateId/revert
router.post(
  '/:templateId/revert',
  authenticate,
  requireAdminPortal,
  templateWriteLimiter,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { templateId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(templateId)) {
        res.status(400).json({ message: 'Invalid template ID.' });
        return;
      }
      const doc = await ScoreboardTemplate.findById(templateId);
      if (!doc) {
        res.status(404).json({ message: 'Scoreboard template not found.' });
        return;
      }
      if (!doc.previousPublishedConfig || Object.keys(doc.previousPublishedConfig).length === 0) {
        res.status(400).json({ message: 'No previous published version is available to revert to.' });
        return;
      }

      const currentPub = doc.publishedConfig
        ? JSON.parse(JSON.stringify(doc.publishedConfig))
        : null;
      const targetPrev = JSON.parse(JSON.stringify(doc.previousPublishedConfig));

      doc.publishedConfig = targetPrev;
      doc.draftConfig = targetPrev;
      doc.previousPublishedConfig = currentPub;
      doc.version = (Number(doc.version) || 1) + 1;
      doc.status = 'published';
      doc.updatedByName = sanitizeText(req.user?.name || req.user?.email || 'Admin', 120);
      doc.markModified?.('publishedConfig');
      doc.markModified?.('draftConfig');
      doc.markModified?.('previousPublishedConfig');
      await doc.save();

      res.json({ template: formatTemplateDoc(doc) });
    } catch (err) {
      console.error('[ScoreboardTemplates] Revert error:', err);
      res.status(500).json({ message: 'Failed to revert scoreboard template.' });
    }
  }
);

// POST /api/obs/scoreboard-templates/:templateId/apply/:matchId
// Live mid-match template switch without interrupting video stream or resetting score
router.post(
  '/:templateId/apply/:matchId',
  authenticate,
  requireAdminPortal,
  templateWriteLimiter,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { templateId, matchId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(templateId) || !mongoose.Types.ObjectId.isValid(matchId)) {
        res.status(400).json({ message: 'Invalid template or match ID.' });
        return;
      }

      if (!(await canModifyMatchOverlay(req, matchId))) {
        res.status(403).json({
          message: 'Forbidden: You are not authorized to apply scoreboard templates to this match.',
        });
        return;
      }

      const [tpl, stream] = await Promise.all([
        ScoreboardTemplate.findById(templateId).lean(),
        LiveStream.findById(matchId),
      ]);
      if (!tpl) {
        res.status(404).json({ message: 'Scoreboard template not found.' });
        return;
      }
      if (!stream) {
        res.status(404).json({ message: 'Match broadcast not found.' });
        return;
      }

      const useDraft = Boolean(req.body?.useDraft);
      const sourceBlob =
        !useDraft && (tpl as any).publishedConfig && Object.keys((tpl as any).publishedConfig).length > 0
          ? (tpl as any).publishedConfig
          : (tpl as any).draftConfig || {};

      const currentConfig = normalizeOverlayConfig((stream as any).overlayConfig);
      const currentLts = normalizeLowerThirdSystemConfig(currentConfig.lowerThirdSystem);
      const serverNowIso = new Date().toISOString();

      const customPatch = sanitizeTemplateConfigBlob(sourceBlob);
      const patch: Record<string, unknown> = {
        ...customPatch,
        style:
          (customPatch.customScoreboardDesign as any)?.canvasLayout?.useCanvasLayout ||
          (sourceBlob.customScoreboardDesign as any)?.canvasLayout?.useCanvasLayout
            ? 'custom_designer'
            : customPatch.style || 'custom_designer',
        lowerThirdSystem: {
          ...currentLts,
          activeTemplateId: String((tpl as any)._id || templateId),
          activeTemplateName: (tpl as any).name || 'Custom Template',
          activeTemplateVersion: Number((tpl as any).version) || 1,
        },
      };

      const nextConfig = mergeOverlayConfigPatch(currentConfig, patch, {
        bumpVersion: true,
        updatedAt: serverNowIso,
      });
      (stream as any).overlayConfig = { ...nextConfig };
      stream.markModified?.('overlayConfig');
      stream.updatedBy = req.user!._id as mongoose.Types.ObjectId;
      await stream.save();

      await recordActivity(
        req.user!,
        'APPLY_SCOREBOARD_TEMPLATE',
        'LiveStream',
        stream._id.toString(),
        `Applied scoreboard template "${(tpl as any).name}" v${(tpl as any).version} live without stream interruption`,
        {
          previousValue: { activeTemplateId: currentLts.activeTemplateId || null },
          newValue: { activeTemplateId: String((tpl as any)._id || templateId) },
        }
      ).catch(() => {});

      const showScoreboardOnYoutube = stream.showScoreboardOnYoutube !== false;
      const eventPayload = {
        streamId: matchId,
        overlayConfig: nextConfig,
        version: nextConfig.version,
        showScoreboardOnYoutube,
        appliedTemplateId: String((tpl as any)._id || templateId),
        serverNowIso,
      };
      emitStreamEvent(matchId, 'overlay:config_updated', eventPayload);
      emitBroadcastStudioEvent(matchId, 'overlay:config_updated', eventPayload);

      res.json({
        ok: true,
        streamId: matchId,
        overlayConfig: nextConfig,
        version: nextConfig.version,
        template: formatTemplateDoc(tpl),
        serverNowIso,
      });
    } catch (err) {
      console.error('[ScoreboardTemplates] Apply live error:', err);
      res.status(500).json({ message: 'Failed to apply scoreboard template.' });
    }
  }
);

// DELETE /api/obs/scoreboard-templates/:templateId
router.delete(
  '/:templateId',
  authenticate,
  requireAdminPortal,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { templateId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(templateId)) {
        res.status(400).json({ message: 'Invalid template ID.' });
        return;
      }
      const doc = await ScoreboardTemplate.findById(templateId);
      if (!doc) {
        res.status(404).json({ message: 'Scoreboard template not found.' });
        return;
      }
      const isOwner = String(doc.ownerUserId) === String(req.user!._id);
      const isAdmin = req.user!.role === 'SUPER_ADMIN' || req.user!.role === 'ADMIN';
      if (!isOwner && !isAdmin) {
        res.status(403).json({ message: 'Forbidden: Only template creator or Admin can delete.' });
        return;
      }
      await ScoreboardTemplate.findByIdAndDelete(templateId);
      res.json({ ok: true, deletedId: templateId });
    } catch (err) {
      console.error('[ScoreboardTemplates] Delete error:', err);
      res.status(500).json({ message: 'Failed to delete scoreboard template.' });
    }
  }
);

export default router;
