import mongoose from 'mongoose';
import { GraphicsTemplate, type IGraphicsTemplate } from '../../models/GraphicsTemplate.ts';
import { GraphicsPackage } from '../../models/GraphicsPackage.ts';
import type { IUser } from '../../models/User.ts';
import { sanitizeText } from '../../utils/sanitize.ts';
import {
  DEFAULT_ANIMATION_CONFIG,
  DEFAULT_TEMPLATE_SETTINGS,
  type GraphicsPackageData,
  type GraphicsSportCategory,
  type GraphicsTemplateData,
  type GraphicsTemplateSnapshot,
} from '../../../src/types/graphicsStudio.ts';
import {
  sanitizeAnimation,
  sanitizeDataFields,
  sanitizeElements,
  sanitizeSafeUrl,
  sanitizeSettings,
  sanitizeTemplateSlug,
  validateCategory,
  validateSport,
  validateStatus,
  validateTemplateType,
} from './graphics.validation.ts';
import { emitGraphicsTemplatePublishedEvent } from './graphics.socket.ts';

function bumpPatchVersion(version: string): string {
  const parts = String(version || '1.0.0')
    .split('.')
    .map((n) => parseInt(n, 10));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n) || n < 0)) return '1.0.1';
  return `${parts[0]}.${parts[1]}.${parts[2] + 1}`;
}

export function formatGraphicsTemplate(
  doc: any,
  currentUserId = ''
): GraphicsTemplateData {
  const favs: string[] = Array.isArray(doc.favoriteBy) ? doc.favoriteBy.map(String) : [];
  return {
    id: String(doc._id),
    templateId: String(doc.templateId || ''),
    name: String(doc.name || 'Untitled Template'),
    description: String(doc.description || ''),
    sport: validateSport(doc.sport),
    category: validateCategory(doc.category),
    type: validateTemplateType(doc.type),
    status: validateStatus(doc.status),
    version: String(doc.version || '1.0.0'),
    authorId: doc.authorId ? String(doc.authorId) : '',
    authorName: String(doc.authorName || 'Operator'),
    thumbnailUrl: String(doc.thumbnailUrl || ''),
    width: Number(doc.width) || 1920,
    height: Number(doc.height) || 1080,
    transparentBackground: doc.transparentBackground !== false,
    html: String(doc.html || ''),
    css: String(doc.css || ''),
    js: String(doc.js || ''),
    elements: Array.isArray(doc.elements) ? doc.elements : [],
    dataFields: Array.isArray(doc.dataFields) ? doc.dataFields : [],
    settings: { ...DEFAULT_TEMPLATE_SETTINGS, ...(doc.settings || {}) },
    animation: { ...DEFAULT_ANIMATION_CONFIG, ...(doc.animation || {}) },
    tags: Array.isArray(doc.tags) ? doc.tags.map(String) : [],
    isFavorite: Boolean(currentUserId && favs.includes(currentUserId)),
    usageCount: Number(doc.usageCount) || 0,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
}

export function buildTemplateSnapshot(doc: any): GraphicsTemplateSnapshot {
  return {
    templateId: String(doc.templateId || ''),
    name: String(doc.name || 'Untitled Template'),
    version: String(doc.version || '1.0.0'),
    sport: validateSport(doc.sport),
    category: validateCategory(doc.category),
    type: validateTemplateType(doc.type),
    html: String(doc.html || ''),
    css: String(doc.css || ''),
    js: String(doc.js || ''),
    elements: Array.isArray(doc.elements) ? doc.elements : [],
    width: Number(doc.width) || 1920,
    height: Number(doc.height) || 1080,
    transparentBackground: doc.transparentBackground !== false,
    settings: { ...DEFAULT_TEMPLATE_SETTINGS, ...(doc.settings || {}) },
    animation: { ...DEFAULT_ANIMATION_CONFIG, ...(doc.animation || {}) },
    dataFields: Array.isArray(doc.dataFields) ? doc.dataFields : [],
  };
}

async function ensureUniqueTemplateSlug(base: string, excludeId?: string): Promise<string> {
  let candidate = sanitizeTemplateSlug(base);
  for (let i = 0; i < 8; i++) {
    const query: Record<string, any> = { templateId: candidate };
    if (excludeId && mongoose.isValidObjectId(excludeId)) {
      query._id = { $ne: excludeId };
    }
    const existing = await GraphicsTemplate.findOne(query).select('_id').lean();
    if (!existing) return candidate;
    candidate = `${sanitizeTemplateSlug(base).slice(0, 84)}_${Math.floor(100 + Math.random() * 900)}`;
  }
  return `${sanitizeTemplateSlug(base).slice(0, 80)}_${Date.now()}`;
}

export async function listGraphicsTemplates(filters: {
  sport?: string;
  category?: string;
  status?: string;
  search?: string;
  mineOnly?: boolean;
  favoritesOnly?: boolean;
  currentUserId?: string;
}): Promise<GraphicsTemplateData[]> {
  const query: Record<string, any> = {};
  if (filters.sport && filters.sport !== 'all') {
    query.sport = validateSport(filters.sport);
  }
  if (filters.category && filters.category !== 'all') {
    query.category = validateCategory(filters.category);
  }
  if (filters.status && filters.status !== 'all') {
    query.status = validateStatus(filters.status);
  }
  if (filters.mineOnly && filters.currentUserId && mongoose.isValidObjectId(filters.currentUserId)) {
    query.authorId = filters.currentUserId;
  }
  if (filters.favoritesOnly && filters.currentUserId) {
    query.favoriteBy = filters.currentUserId;
  }
  if (filters.search && filters.search.trim()) {
    const escaped = filters.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(escaped, 'i');
    query.$or = [{ name: re }, { description: re }, { templateId: re }, { tags: re }];
  }
  const docs = await GraphicsTemplate.find(query).sort({ updatedAt: -1 }).limit(200).lean();
  return docs.map((d) => formatGraphicsTemplate(d, filters.currentUserId || ''));
}

export async function getGraphicsTemplateByIdOrSlug(
  idOrSlug: string,
  _currentUserId = ''
): Promise<IGraphicsTemplate | null> {
  if (!idOrSlug) return null;
  if (mongoose.isValidObjectId(idOrSlug)) {
    const byId = await GraphicsTemplate.findById(idOrSlug);
    if (byId) return byId;
  }
  return await GraphicsTemplate.findOne({ templateId: idOrSlug });
}

export async function createGraphicsTemplate(
  payload: Record<string, any>,
  actor: IUser
): Promise<GraphicsTemplateData> {
  const name = sanitizeText(String(payload.name || '')).slice(0, 140);
  if (!name) throw new Error('Template name is required.');
  const isAdmin = actor.role === 'SUPER_ADMIN' || actor.role === 'ADMIN';
  let status = validateStatus(payload.status || 'draft');
  if (status === 'published' && !isAdmin) {
    status = 'pending_approval';
  }
  const templateId = await ensureUniqueTemplateSlug(payload.templateId || name);
  const doc = await GraphicsTemplate.create({
    templateId,
    name,
    description: sanitizeText(String(payload.description || '')).slice(0, 600),
    sport: validateSport(payload.sport),
    category: validateCategory(payload.category),
    type: validateTemplateType(payload.type),
    status,
    version: '1.0.0',
    authorId: actor._id,
    authorName: actor.name || 'Operator',
    thumbnailUrl: sanitizeSafeUrl(payload.thumbnailUrl),
    width: Math.min(3840, Math.max(100, Number(payload.width) || 1920)),
    height: Math.min(2160, Math.max(60, Number(payload.height) || 1080)),
    transparentBackground: payload.transparentBackground !== false,
    html: String(payload.html || '').slice(0, 150000),
    css: String(payload.css || '').slice(0, 150000),
    js: String(payload.js || '').slice(0, 150000),
    elements: sanitizeElements(payload.elements),
    dataFields: sanitizeDataFields(payload.dataFields),
    settings: sanitizeSettings(payload.settings),
    animation: sanitizeAnimation(payload.animation),
    tags: Array.isArray(payload.tags)
      ? payload.tags.slice(0, 16).map((t) => sanitizeText(String(t)).slice(0, 40)).filter(Boolean)
      : [],
    favoriteBy: [],
    usageCount: 0,
  });
  if (status === 'published') {
    emitGraphicsTemplatePublishedEvent({ templateId: doc.templateId, name: doc.name, version: doc.version });
  }
  return formatGraphicsTemplate(doc, String(actor._id));
}

export async function updateGraphicsTemplate(
  idOrSlug: string,
  payload: Record<string, any>,
  actor: IUser
): Promise<GraphicsTemplateData> {
  const doc = await getGraphicsTemplateByIdOrSlug(idOrSlug);
  if (!doc) throw new Error('Graphics template not found.');
  const isAdmin = actor.role === 'SUPER_ADMIN' || actor.role === 'ADMIN';
  const isAuthor = doc.authorId && String(doc.authorId) === String(actor._id);
  if (!isAdmin && !isAuthor) {
    throw new Error('You do not have permission to edit this graphics template.');
  }

  if (payload.name !== undefined) {
    const cleanName = sanitizeText(String(payload.name)).slice(0, 140);
    if (!cleanName) throw new Error('Template name cannot be empty.');
    doc.name = cleanName;
  }
  if (payload.description !== undefined) {
    doc.description = sanitizeText(String(payload.description)).slice(0, 600);
  }
  if (payload.sport !== undefined) doc.sport = validateSport(payload.sport);
  if (payload.category !== undefined) doc.category = validateCategory(payload.category);
  if (payload.type !== undefined) doc.type = validateTemplateType(payload.type);
  if (payload.thumbnailUrl !== undefined) doc.thumbnailUrl = sanitizeSafeUrl(payload.thumbnailUrl);
  if (payload.width !== undefined) doc.width = Math.min(3840, Math.max(100, Number(payload.width) || 1920));
  if (payload.height !== undefined) doc.height = Math.min(2160, Math.max(60, Number(payload.height) || 1080));
  if (payload.transparentBackground !== undefined) {
    doc.transparentBackground = Boolean(payload.transparentBackground);
  }
  if (payload.html !== undefined) doc.html = String(payload.html).slice(0, 150000);
  if (payload.css !== undefined) doc.css = String(payload.css).slice(0, 150000);
  if (payload.js !== undefined) doc.js = String(payload.js).slice(0, 150000);
  if (payload.elements !== undefined) {
    doc.elements = sanitizeElements(payload.elements);
    doc.markModified('elements');
  }
  if (payload.dataFields !== undefined) {
    doc.dataFields = sanitizeDataFields(payload.dataFields);
    doc.markModified('dataFields');
  }
  if (payload.settings !== undefined) {
    doc.settings = sanitizeSettings(payload.settings);
    doc.markModified('settings');
  }
  if (payload.animation !== undefined) {
    doc.animation = sanitizeAnimation(payload.animation);
    doc.markModified('animation');
  }
  if (Array.isArray(payload.tags)) {
    doc.tags = payload.tags
      .slice(0, 16)
      .map((t) => sanitizeText(String(t)).slice(0, 40))
      .filter(Boolean);
  }
  if (payload.status !== undefined) {
    let nextStatus = validateStatus(payload.status);
    if ((nextStatus === 'published' || nextStatus === 'archived') && !isAdmin) {
      nextStatus = 'pending_approval';
    }
    doc.status = nextStatus;
  }
  doc.version = bumpPatchVersion(doc.version);
  await doc.save();

  if (doc.status === 'published') {
    emitGraphicsTemplatePublishedEvent({ templateId: doc.templateId, name: doc.name, version: doc.version });
  }
  return formatGraphicsTemplate(doc, String(actor._id));
}

export async function deleteGraphicsTemplate(idOrSlug: string, actor: IUser): Promise<void> {
  const doc = await getGraphicsTemplateByIdOrSlug(idOrSlug);
  if (!doc) throw new Error('Graphics template not found.');
  const isAdmin = actor.role === 'SUPER_ADMIN' || actor.role === 'ADMIN';
  const isAuthor = doc.authorId && String(doc.authorId) === String(actor._id);
  if (!isAdmin && !isAuthor) {
    throw new Error('Only administrators or the template author can delete this template.');
  }
  await GraphicsTemplate.deleteOne({ _id: doc._id });
}

export async function duplicateGraphicsTemplate(
  idOrSlug: string,
  actor: IUser
): Promise<GraphicsTemplateData> {
  const source = await getGraphicsTemplateByIdOrSlug(idOrSlug);
  if (!source) throw new Error('Graphics template not found.');
  const nextSlug = await ensureUniqueTemplateSlug(`${source.templateId}_copy`);
  const copy = await GraphicsTemplate.create({
    templateId: nextSlug,
    name: `${source.name} (Copy)`.slice(0, 140),
    description: source.description,
    sport: source.sport,
    category: source.category,
    type: source.type,
    status: 'draft',
    version: '1.0.0',
    authorId: actor._id,
    authorName: actor.name || 'Operator',
    thumbnailUrl: source.thumbnailUrl,
    width: source.width,
    height: source.height,
    transparentBackground: source.transparentBackground,
    html: source.html,
    css: source.css,
    js: source.js,
    elements: source.elements || [],
    dataFields: source.dataFields || [],
    settings: source.settings || DEFAULT_TEMPLATE_SETTINGS,
    animation: source.animation || DEFAULT_ANIMATION_CONFIG,
    tags: source.tags || [],
    favoriteBy: [],
    usageCount: 0,
  });
  return formatGraphicsTemplate(copy, String(actor._id));
}

export async function toggleFavoriteGraphicsTemplate(
  idOrSlug: string,
  userId: string
): Promise<GraphicsTemplateData> {
  const doc = await getGraphicsTemplateByIdOrSlug(idOrSlug);
  if (!doc) throw new Error('Graphics template not found.');
  const set = new Set((doc.favoriteBy || []).map(String));
  if (set.has(userId)) set.delete(userId);
  else set.add(userId);
  doc.favoriteBy = Array.from(set);
  await doc.save();
  return formatGraphicsTemplate(doc, userId);
}

export async function changeGraphicsTemplateStatus(
  idOrSlug: string,
  nextStatusRaw: string,
  actor: IUser
): Promise<GraphicsTemplateData> {
  const doc = await getGraphicsTemplateByIdOrSlug(idOrSlug);
  if (!doc) throw new Error('Graphics template not found.');
  const isAdmin = actor.role === 'SUPER_ADMIN' || actor.role === 'ADMIN';
  let nextStatus = validateStatus(nextStatusRaw);
  if ((nextStatus === 'published' || nextStatus === 'archived') && !isAdmin) {
    throw new Error('Only administrators can publish or archive templates.');
  }
  doc.status = nextStatus;
  await doc.save();
  if (nextStatus === 'published') {
    emitGraphicsTemplatePublishedEvent({ templateId: doc.templateId, name: doc.name, version: doc.version });
  }
  return formatGraphicsTemplate(doc, String(actor._id));
}

export async function listGraphicsPackages(): Promise<GraphicsPackageData[]> {
  const docs = await GraphicsPackage.find({}).sort({ updatedAt: -1 }).limit(100).lean();
  return docs.map((d: any) => ({
    id: String(d._id),
    name: String(d.name || ''),
    description: String(d.description || ''),
    sport: validateSport(d.sport),
    templateIds: Array.isArray(d.templateIds) ? d.templateIds.map(String) : [],
    createdByName: String(d.createdByName || ''),
    createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: d.updatedAt ? new Date(d.updatedAt).toISOString() : new Date().toISOString(),
  }));
}

export async function createGraphicsPackage(
  payload: { name?: string; description?: string; sport?: string; templateIds?: string[] },
  actor: IUser
): Promise<GraphicsPackageData> {
  const name = sanitizeText(String(payload.name || '')).slice(0, 140);
  if (!name) throw new Error('Package name is required.');
  const doc = await GraphicsPackage.create({
    name,
    description: sanitizeText(String(payload.description || '')).slice(0, 500),
    sport: validateSport(payload.sport),
    templateIds: Array.isArray(payload.templateIds)
      ? payload.templateIds.slice(0, 50).map((s) => sanitizeText(String(s)).slice(0, 120))
      : [],
    createdBy: actor._id,
    createdByName: actor.name || 'Operator',
  });
  return {
    id: String(doc._id),
    name: doc.name,
    description: doc.description,
    sport: doc.sport as GraphicsSportCategory,
    templateIds: doc.templateIds,
    createdByName: doc.createdByName,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export async function deleteGraphicsPackage(id: string, actor: IUser): Promise<void> {
  if (!mongoose.isValidObjectId(id)) throw new Error('Invalid package ID.');
  const pkg: any = await GraphicsPackage.findById(id).lean();
  if (!pkg) return;
  const isAdmin = actor.role === 'SUPER_ADMIN' || actor.role === 'ADMIN';
  const isOwner = pkg.createdBy && String(pkg.createdBy) === String(actor._id);
  if (!isAdmin && !isOwner) {
    throw new Error('Only administrators or the package creator can delete this package.');
  }
  await GraphicsPackage.deleteOne({ _id: id });
}

export const SPORT_DATA_SCHEMAS: Record<
  GraphicsSportCategory,
  Array<{ key: string; label: string; type: 'text' | 'number' | 'image' | 'time'; description: string }>
> = {
  common: [
    { key: 'tournamentName', label: 'Tournament Name', type: 'text', description: 'Active tournament title' },
    { key: 'homeTeam', label: 'Home Team Name', type: 'text', description: 'Team A display name' },
    { key: 'awayTeam', label: 'Away Team Name', type: 'text', description: 'Team B display name' },
    { key: 'homeLogo', label: 'Home Team Logo', type: 'image', description: 'Team A crest URL' },
    { key: 'awayLogo', label: 'Away Team Logo', type: 'image', description: 'Team B crest URL' },
    { key: 'homeScore', label: 'Home Score', type: 'number', description: 'Live Team A score' },
    { key: 'awayScore', label: 'Away Score', type: 'number', description: 'Live Team B score' },
    { key: 'matchTime', label: 'Match Clock', type: 'time', description: 'Current match time / overs' },
    { key: 'matchHalf', label: 'Period / Half', type: 'text', description: 'Current phase or innings' },
    { key: 'matchStatus', label: 'Match Status', type: 'text', description: 'LIVE / UPCOMING / FINAL' },
    { key: 'sponsorName', label: 'Sponsor Name', type: 'text', description: 'Active sponsor brand' },
  ],
  football: [
    { key: 'homeScore', label: 'Home Goals', type: 'number', description: 'Goals scored by Home' },
    { key: 'awayScore', label: 'Away Goals', type: 'number', description: 'Goals scored by Away' },
    { key: 'matchTime', label: 'Match Minute', type: 'time', description: 'Elapsed clock mm:ss' },
    { key: 'matchHalf', label: 'Half', type: 'text', description: '1st Half / 2nd Half / ET' },
    { key: 'playerName', label: 'Goal Scorer', type: 'text', description: 'Featured player name' },
    { key: 'eventLabel', label: 'Card / Event', type: 'text', description: 'GOAL / YELLOW / RED' },
  ],
  cricket: [
    { key: 'homeScore', label: 'Runs', type: 'number', description: 'Batting team runs' },
    { key: 'wickets', label: 'Wickets', type: 'number', description: 'Wickets fallen' },
    { key: 'overs', label: 'Overs', type: 'time', description: 'Current overs bowled' },
    { key: 'runRate', label: 'Run Rate', type: 'text', description: 'Current scoring rate' },
    { key: 'target', label: 'Target', type: 'number', description: 'Chase target runs' },
    { key: 'playerName', label: 'Batter / Bowler', type: 'text', description: 'Highlighted player' },
  ],
  kabaddi: [
    { key: 'homeScore', label: 'Home Points', type: 'number', description: 'Team A total points' },
    { key: 'awayScore', label: 'Away Points', type: 'number', description: 'Team B total points' },
    { key: 'matchTime', label: 'Raid Clock', type: 'time', description: 'Remaining match clock' },
    { key: 'matchHalf', label: 'Half', type: 'text', description: '1st Half / 2nd Half' },
    { key: 'eventLabel', label: 'Raid Result', type: 'text', description: 'SUPER RAID / ALL OUT' },
  ],
  volleyball: [
    { key: 'homeScore', label: 'Home Points', type: 'number', description: 'Current set score A' },
    { key: 'awayScore', label: 'Away Points', type: 'number', description: 'Current set score B' },
    { key: 'matchHalf', label: 'Set Number', type: 'text', description: 'SET 1 / SET 2 / ...' },
    { key: 'eventLabel', label: 'Timeout / Rally', type: 'text', description: 'Broadcast callout' },
  ],
};
