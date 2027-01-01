import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { GraphicsPlayoutState } from '../../models/GraphicsPlayoutState.ts';
import { LiveStream } from '../../models/LiveStream.ts';
import { LiveScore } from '../../models/LiveScore.ts';
import type { IUser } from '../../models/User.ts';
import {
  MAIDANLIVE_GRAPHICS_PROGRAM_SOURCE,
  type GraphicsHistoryItem,
  type GraphicsPlaylistItem,
  type GraphicsPlayoutStateData,
  type GraphicsProgramSlot,
} from '../../../src/types/graphicsStudio.ts';
import { sanitizeDynamicDataPayload, sanitizeElements, sanitizeSettings, sanitizeAnimation } from './graphics.validation.ts';
import {
  buildTemplateSnapshot,
  getGraphicsTemplateByIdOrSlug,
} from './graphics-template.service.ts';
import {
  getGraphicsObsStatus,
  syncPersistentGraphicsProgramSource,
} from './graphics-obs.service.ts';
import {
  emitGraphicsPreviewEvent,
  emitGraphicsProgramEvent,
} from './graphics.socket.ts';

const EMPTY_PROGRAM: GraphicsProgramSlot = {
  activationId: '',
  templateId: '',
  templateVersion: '',
  templateSnapshot: null,
  data: {},
  status: 'idle',
  visible: false,
  obsSynced: false,
  obsError: '',
  activatedByName: '',
  activatedAt: null,
  confirmedAt: null,
};

function appendHistory(doc: any, entry: GraphicsHistoryItem) {
  const prev: GraphicsHistoryItem[] = Array.isArray(doc.history) ? doc.history : [];
  doc.history = [entry, ...prev].slice(0, 40);
  doc.markModified('history');
}

function buildProgramViewerPath(matchId: string): string {
  return `/graphics/program/${encodeURIComponent(matchId)}`;
}

function buildAbsoluteViewerUrl(origin: string | undefined, matchId: string): string {
  const path = buildProgramViewerPath(matchId);
  if (!origin) return path;
  return `${origin.replace(/\/+$/, '')}${path}`;
}

async function ensurePlayoutDoc(matchId: string) {
  if (!mongoose.isValidObjectId(matchId)) {
    throw new Error('Invalid match ID.');
  }
  let doc = await GraphicsPlayoutState.findOne({ matchId });
  if (!doc) {
    doc = await GraphicsPlayoutState.create({
      matchId,
      preview: null,
      program: { ...EMPTY_PROGRAM },
      playlist: [],
      history: [],
      obsSourceConfigured: false,
    });
  }
  return doc;
}

export async function getLiveMatchGraphicsData(matchId: string): Promise<Record<string, unknown>> {
  if (!mongoose.isValidObjectId(matchId)) return {};
  const [stream, score] = await Promise.all([
    LiveStream.findById(matchId).lean() as Promise<any>,
    LiveScore.findOne({ liveStreamId: matchId }).lean() as Promise<any>,
  ]);
  if (!stream) return {};
  const details = score?.sportSpecificDetails || {};
  const homeScore = Number(score?.teamAScore ?? 0);
  const awayScore = Number(score?.teamBScore ?? 0);
  const clockSec = Number(details?.clockSeconds ?? 0);
  const mm = String(Math.floor(Math.max(0, clockSec) / 60)).padStart(2, '0');
  const ss = String(Math.floor(Math.max(0, clockSec) % 60)).padStart(2, '0');
  return {
    tournamentName: String(stream.tournamentName || stream.matchTitle || ''),
    matchTitle: String(stream.matchTitle || ''),
    sport: String(stream.gameName || score?.sportType || ''),
    homeTeam: String(stream.teamAName || ''),
    awayTeam: String(stream.teamBName || ''),
    homeLogo: String(stream.teamALogo || ''),
    awayLogo: String(stream.teamBLogo || ''),
    homeScore,
    awayScore,
    matchTime: details?.overs ? String(details.overs) : `${mm}:${ss}`,
    matchHalf: String(details?.period || details?.half || details?.innings || ''),
    matchStatus: String(stream.status || 'UPCOMING'),
    wickets: details?.teamAWickets ?? details?.wickets ?? '',
    overs: details?.overs ?? '',
    runRate: details?.runRate ?? '',
    target: details?.target ?? '',
  };
}

export async function formatPlayoutState(
  matchId: string,
  doc?: any,
  origin?: string
): Promise<GraphicsPlayoutStateData> {
  const playout = doc || (await ensurePlayoutDoc(matchId));
  const obsStatus = await getGraphicsObsStatus(matchId);
  return {
    matchId: String(matchId),
    preview: playout.preview || null,
    program: {
      ...EMPTY_PROGRAM,
      ...(playout.program || {}),
    },
    playlist: Array.isArray(playout.playlist) ? playout.playlist : [],
    history: Array.isArray(playout.history) ? playout.history : [],
    obsConnected: obsStatus.obsConnected,
    obsSourceName: MAIDANLIVE_GRAPHICS_PROGRAM_SOURCE,
    obsSourceConfigured: Boolean(playout.obsSourceConfigured),
    programViewerUrl: buildAbsoluteViewerUrl(origin, matchId),
    updatedAt: playout.updatedAt ? new Date(playout.updatedAt).toISOString() : new Date().toISOString(),
  };
}

/**
 * Public-safe Program-only state for the dedicated OBS Browser Source renderer.
 * NEVER includes private Preview data!
 */
export async function getProgramOnlyStateForRenderer(matchId: string): Promise<{
  matchId: string;
  program: GraphicsProgramSlot;
  liveData: Record<string, unknown>;
}> {
  if (!mongoose.isValidObjectId(matchId)) {
    return { matchId, program: { ...EMPTY_PROGRAM }, liveData: {} };
  }
  const [doc, liveData] = await Promise.all([
    GraphicsPlayoutState.findOne({ matchId }).lean() as Promise<any>,
    getLiveMatchGraphicsData(matchId),
  ]);
  const program: GraphicsProgramSlot = doc?.program
    ? { ...EMPTY_PROGRAM, ...doc.program }
    : { ...EMPTY_PROGRAM };
  return { matchId, program, liveData };
}

/**
 * PRIVATE Preview update — NEVER reaches OBS Program output!
 */
export async function setGraphicsPreview(
  matchId: string,
  payload: { templateId: string; data?: Record<string, unknown>; templateOverride?: Record<string, any> },
  actor: IUser,
  origin?: string
): Promise<GraphicsPlayoutStateData> {
  const tpl = await getGraphicsTemplateByIdOrSlug(payload.templateId, String(actor._id));
  if (!tpl) throw new Error('Selected graphics template was not found.');
  const doc = await ensurePlayoutDoc(matchId);
  const liveData = await getLiveMatchGraphicsData(matchId);
  const customData = sanitizeDynamicDataPayload(payload.data);
  const snapshot = buildTemplateSnapshot(tpl);

  if (payload.templateOverride && typeof payload.templateOverride === 'object') {
    const ov = payload.templateOverride;
    if (ov.settings) snapshot.settings = sanitizeSettings(ov.settings);
    if (ov.animation) snapshot.animation = sanitizeAnimation(ov.animation);
    if (ov.elements) snapshot.elements = sanitizeElements(ov.elements);
  }

  const previewSlot = {
    templateId: snapshot.templateId,
    templateVersion: snapshot.version,
    templateSnapshot: snapshot,
    data: { ...liveData, ...customData },
    updatedByName: actor.name || 'Operator',
    updatedAt: new Date().toISOString(),
  };

  doc.preview = previewSlot;
  doc.lastUpdatedBy = actor._id as any;
  doc.markModified('preview');
  await doc.save();

  emitGraphicsPreviewEvent(matchId, { preview: previewSlot });
  return await formatPlayoutState(matchId, doc, origin);
}

/**
 * Explicit operator TAKE / ON AIR — promotes a template (or current Preview) to the isolated OBS Program output.
 */
export async function takeGraphicsToProgram(
  matchId: string,
  payload: { templateId?: string; data?: Record<string, unknown>; origin?: string },
  actor: IUser
): Promise<GraphicsPlayoutStateData> {
  const doc = await ensurePlayoutDoc(matchId);
  const liveData = await getLiveMatchGraphicsData(matchId);
  let snapshot = doc.preview?.templateSnapshot || null;
  let mergedData: Record<string, unknown> = {
    ...liveData,
    ...(doc.preview?.data || {}),
  };

  if (payload.templateId) {
    const tpl = await getGraphicsTemplateByIdOrSlug(payload.templateId, String(actor._id));
    if (!tpl) throw new Error('Template not found.');
    snapshot = buildTemplateSnapshot(tpl);
    tpl.usageCount = (Number(tpl.usageCount) || 0) + 1;
    await tpl.save().catch(() => {});
  }
  if (!snapshot) {
    throw new Error('Load a graphic into Preview or select a template before pressing TAKE / ON AIR.');
  }
  if (payload.data) {
    mergedData = { ...mergedData, ...sanitizeDynamicDataPayload(payload.data) };
  }

  const activationId = `act_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const viewerUrl = buildAbsoluteViewerUrl(payload.origin, matchId);
  const obsResult = await syncPersistentGraphicsProgramSource({
    matchId,
    viewerUrl,
    width: snapshot.width || 1920,
    height: snapshot.height || 1080,
    visible: true,
    refreshCache: false,
  });

  const nextProgram: GraphicsProgramSlot = {
    activationId,
    templateId: snapshot.templateId,
    templateVersion: snapshot.version,
    templateSnapshot: snapshot,
    data: mergedData,
    status: obsResult.obsSynced ? 'pending_obs' : 'error',
    visible: true,
    obsSynced: obsResult.obsSynced,
    obsError: obsResult.error || '',
    activatedByName: actor.name || 'Operator',
    activatedAt: new Date().toISOString(),
    confirmedAt: null,
  };

  doc.program = nextProgram;
  doc.obsSourceConfigured = doc.obsSourceConfigured || obsResult.obsSynced;
  doc.lastUpdatedBy = actor._id as any;
  doc.markModified('program');
  appendHistory(doc, {
    activationId,
    templateId: snapshot.templateId,
    templateName: snapshot.name,
    action: 'take',
    actorName: actor.name || 'Operator',
    obsSynced: obsResult.obsSynced,
    timestamp: new Date().toISOString(),
  });
  await doc.save();

  emitGraphicsProgramEvent(matchId, 'graphics:program:take', {
    program: nextProgram,
    activationId,
    templateVersion: snapshot.version,
  });

  return await formatPlayoutState(matchId, doc, payload.origin);
}

/**
 * Updates live overlay data on the currently active Program graphic WITHOUT modifying official match score!
 */
export async function updateActiveProgramData(
  matchId: string,
  payload: { data?: Record<string, unknown>; origin?: string },
  actor: IUser
): Promise<GraphicsPlayoutStateData> {
  const doc = await ensurePlayoutDoc(matchId);
  if (!doc.program?.activationId || !doc.program?.templateSnapshot) {
    throw new Error('No active Program graphic to update.');
  }
  const patch = sanitizeDynamicDataPayload(payload.data);
  doc.program = {
    ...doc.program,
    data: { ...(doc.program.data || {}), ...patch },
  };
  doc.lastUpdatedBy = actor._id as any;
  doc.markModified('program');
  appendHistory(doc, {
    activationId: doc.program.activationId,
    templateId: doc.program.templateId,
    templateName: doc.program.templateSnapshot?.name || '',
    action: 'update',
    actorName: actor.name || 'Operator',
    obsSynced: Boolean(doc.program.obsSynced),
    timestamp: new Date().toISOString(),
  });
  await doc.save();

  emitGraphicsProgramEvent(matchId, 'graphics:program:updated', {
    program: doc.program,
    activationId: doc.program.activationId,
  });

  return await formatPlayoutState(matchId, doc, payload.origin);
}

/**
 * Hides current graphic overlay cleanly WITHOUT stopping broadcast, cameras, or recording.
 */
export async function hideProgramGraphics(
  matchId: string,
  actor: IUser,
  origin?: string
): Promise<GraphicsPlayoutStateData> {
  const doc = await ensurePlayoutDoc(matchId);
  const prevName = doc.program?.templateSnapshot?.name || doc.program?.templateId || 'Overlay';
  const prevActivationId = doc.program?.activationId || '';
  doc.program = {
    ...EMPTY_PROGRAM,
    ...(doc.program || {}),
    status: 'hidden',
    visible: false,
  };
  doc.lastUpdatedBy = actor._id as any;
  doc.markModified('program');
  appendHistory(doc, {
    activationId: prevActivationId,
    templateId: doc.program.templateId || '',
    templateName: prevName,
    action: 'hide',
    actorName: actor.name || 'Operator',
    obsSynced: Boolean(doc.program.obsSynced),
    timestamp: new Date().toISOString(),
  });
  await doc.save();

  emitGraphicsProgramEvent(matchId, 'graphics:program:hide', {
    program: doc.program,
    activationId: prevActivationId,
  });

  return await formatPlayoutState(matchId, doc, origin);
}

/**
 * Clears active Program graphic state cleanly.
 */
export async function clearProgramGraphics(
  matchId: string,
  actor: IUser,
  origin?: string
): Promise<GraphicsPlayoutStateData> {
  const doc = await ensurePlayoutDoc(matchId);
  const prevName = doc.program?.templateSnapshot?.name || doc.program?.templateId || 'Overlay';
  const prevActivationId = doc.program?.activationId || '';
  doc.program = { ...EMPTY_PROGRAM };
  doc.lastUpdatedBy = actor._id as any;
  doc.markModified('program');
  appendHistory(doc, {
    activationId: prevActivationId,
    templateId: '',
    templateName: prevName,
    action: 'clear',
    actorName: actor.name || 'Operator',
    obsSynced: true,
    timestamp: new Date().toISOString(),
  });
  await doc.save();

  emitGraphicsProgramEvent(matchId, 'graphics:program:cleared', {
    program: doc.program,
    activationId: prevActivationId,
  });

  return await formatPlayoutState(matchId, doc, origin);
}

/**
 * Called by the persistent OBS Browser Source renderer after displaying an activationId.
 * Only confirms when the exact server-issued activationId matches the active Program slot.
 */
export async function confirmProgramActivation(
  matchId: string,
  activationId: string
): Promise<{ ok: boolean; confirmed: boolean }> {
  if (!mongoose.isValidObjectId(matchId) || !activationId) {
    return { ok: false, confirmed: false };
  }
  const doc = await GraphicsPlayoutState.findOne({ matchId });
  if (!doc || doc.program?.activationId !== activationId) {
    return { ok: true, confirmed: false };
  }
  const confirmedAt = new Date().toISOString();
  doc.program = {
    ...doc.program,
    confirmedAt,
    status: doc.program.visible ? 'on_air' : 'hidden',
  };
  doc.markModified('program');
  await doc.save();

  emitGraphicsProgramEvent(matchId, 'graphics:program:confirmed', {
    activationId,
    confirmedAt,
    program: doc.program,
  });
  return { ok: true, confirmed: true };
}

/**
 * Push live match data updates to the active Program renderer when scores change.
 */
export async function pushLiveDataToProgramRenderer(matchId: string): Promise<void> {
  if (!mongoose.isValidObjectId(matchId)) return;
  const liveData = await getLiveMatchGraphicsData(matchId);
  emitGraphicsProgramEvent(matchId, 'graphics:data:updated', { liveData });
}

/* =========================== PLAYLIST HELPERS =========================== */

export async function addPlaylistItem(
  matchId: string,
  payload: { templateId: string; data?: Record<string, unknown> },
  actor: IUser,
  origin?: string
): Promise<GraphicsPlayoutStateData> {
  const tpl = await getGraphicsTemplateByIdOrSlug(payload.templateId, String(actor._id));
  if (!tpl) throw new Error('Template not found.');
  const doc = await ensurePlayoutDoc(matchId);
  const current: GraphicsPlaylistItem[] = Array.isArray(doc.playlist) ? doc.playlist : [];
  const item: GraphicsPlaylistItem = {
    itemId: `pl_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    templateId: tpl.templateId,
    templateName: tpl.name,
    sport: tpl.sport,
    category: tpl.category,
    data: sanitizeDynamicDataPayload(payload.data),
    order: current.length,
    addedAt: new Date().toISOString(),
  };
  doc.playlist = [...current, item];
  doc.markModified('playlist');
  await doc.save();
  return await formatPlayoutState(matchId, doc, origin);
}

export async function reorderPlaylistItems(
  matchId: string,
  orderedItemIds: string[],
  origin?: string
): Promise<GraphicsPlayoutStateData> {
  const doc = await ensurePlayoutDoc(matchId);
  const current: GraphicsPlaylistItem[] = Array.isArray(doc.playlist) ? doc.playlist : [];
  const map = new Map(current.map((item) => [item.itemId, item]));
  const reordered: GraphicsPlaylistItem[] = [];
  for (const id of orderedItemIds) {
    const found = map.get(String(id));
    if (found) {
      reordered.push({ ...found, order: reordered.length });
      map.delete(String(id));
    }
  }
  for (const rest of map.values()) {
    reordered.push({ ...rest, order: reordered.length });
  }
  doc.playlist = reordered;
  doc.markModified('playlist');
  await doc.save();
  return await formatPlayoutState(matchId, doc, origin);
}

export async function removePlaylistItem(
  matchId: string,
  itemId: string,
  origin?: string
): Promise<GraphicsPlayoutStateData> {
  const doc = await ensurePlayoutDoc(matchId);
  const current: GraphicsPlaylistItem[] = Array.isArray(doc.playlist) ? doc.playlist : [];
  doc.playlist = current
    .filter((i) => i.itemId !== itemId)
    .map((i, idx) => ({ ...i, order: idx }));
  doc.markModified('playlist');
  await doc.save();
  return await formatPlayoutState(matchId, doc, origin);
}
