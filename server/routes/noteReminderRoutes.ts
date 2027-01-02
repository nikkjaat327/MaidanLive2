import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { Router } from 'express';
import type { Request, Response } from 'express';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.ts';
import {
  NoteReminder,
  type DefaultReminderToneId,
  type INoteReminder,
} from '../models/NoteReminder.ts';
import { User } from '../models/User.ts';
import { storeCommunityMediaBuffer } from '../services/communityMediaStorage.ts';
import { emitDirectChatEvent } from '../socket/index.ts';
import {
  notifyUser,
  updateNoteReminderInviteNotificationState,
} from '../utils/notifications.ts';
import { sanitizeText } from '../utils/sanitize.ts';
import {
  DEFAULT_REMINDER_TONES,
  MAX_CUSTOM_TONE_SECONDS,
  generateDefaultToneWav,
  trimAudioToMax10sWithFfmpeg,
} from '../utils/audioTrim.ts';

const router = Router();

const DEFAULT_TONE_ID_SET = new Set<DefaultReminderToneId>([
  'classic_whistle',
  'stadium_chime',
  'soft_bell',
  'sports_horn',
]);

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/x-m4a',
  'audio/m4a',
  'audio/aac',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/webm',
  'audio/weba',
  'audio/3gpp',
  'audio/flac',
]);

const MAX_AUDIO_UPLOAD_BYTES = 30 * 1024 * 1024;
const ALLOWED_NOTE_COLORS = new Set([
  '#EA580C',
  '#2563EB',
  '#059669',
  '#7C3AED',
  '#DB2777',
  '#D97706',
  '#475569',
]);

const audioUploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Audio upload limit reached. Please try again in a few minutes.' },
});

const audioTempUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, os.tmpdir()),
    filename: (_req, file, cb) => {
      const rawExt = path.extname(file.originalname || '').toLowerCase();
      const safeExt = /^\.(mp3|m4a|mp4|aac|wav|ogg|webm|weba|3gp|flac)$/.test(rawExt)
        ? rawExt
        : '.mp3';
      cb(null, `ml-note-raw-${crypto.randomBytes(8).toString('hex')}${safeExt}`);
    },
  }),
  limits: { fileSize: MAX_AUDIO_UPLOAD_BYTES },
});

function getAuthUserId(req: AuthenticatedRequest): string {
  const id = req.user?._id;
  return id ? String(id) : '';
}

function sanitizeAudioUrl(raw: unknown): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (val.startsWith('/') && !val.startsWith('//')) return val.slice(0, 600);
  try {
    const parsed = new URL(val);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return val.slice(0, 600);
    }
  } catch {
    return '';
  }
  return '';
}

function parseColor(raw: unknown): string {
  const val = String(raw || '').trim().toUpperCase();
  for (const allowed of ALLOWED_NOTE_COLORS) {
    if (allowed.toUpperCase() === val) return allowed;
  }
  return '#EA580C';
}

function parseReminderDate(raw: unknown): Date | null {
  if (!raw) return null;
  const d = new Date(String(raw));
  if (Number.isNaN(d.getTime())) return null;
  return d;
}

function parseToneId(raw: unknown): DefaultReminderToneId {
  const val = String(raw || '').trim() as DefaultReminderToneId;
  return DEFAULT_TONE_ID_SET.has(val) ? val : 'classic_whistle';
}

function resolveSafeTimeZone(raw: unknown): string {
  const candidate = String(raw || '').trim();
  if (candidate && candidate.length <= 64) {
    try {
      new Intl.DateTimeFormat('en-IN', { timeZone: candidate });
      return candidate;
    } catch {
      // Fallback to IST below
    }
  }
  return 'Asia/Kolkata';
}

function formatAccurateReminderText(date: Date | null, timeZone?: string): string {
  if (!date || Number.isNaN(date.getTime())) return '';
  const tz = resolveSafeTimeZone(timeZone);
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: tz,
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

function isReminderExpired(isoOrDate: Date | string | null | undefined): boolean {
  if (!isoOrDate) return false;
  const ms = new Date(isoOrDate).getTime();
  return !Number.isNaN(ms) && ms <= Date.now();
}

function serializeMiniUser(u: any) {
  if (!u) return null;
  const id = String(u._id || u.id || '');
  if (!id) return null;
  return {
    id,
    name: String(u.name || u.username || 'Player'),
    username: String(u.username || ''),
    avatarUrl: String(u.avatarUrl || ''),
  };
}

function serializeNote(doc: any, userMap: Map<string, any>) {
  const ownerId = String(doc.ownerId || '');
  const sharedWithUserId = doc.sharedWithUserId ? String(doc.sharedWithUserId) : null;
  return {
    id: String(doc._id || doc.id || ''),
    ownerId,
    owner: userMap.get(ownerId) || null,
    title: String(doc.title || ''),
    content: String(doc.content || ''),
    color: String(doc.color || '#EA580C'),
    isPinned: Boolean(doc.isPinned),
    isDone: Boolean(doc.isDone),
    reminderAt: doc.reminderAt ? new Date(doc.reminderAt).toISOString() : null,
    toneType: doc.toneType === 'custom' ? 'custom' : 'default',
    defaultToneId: parseToneId(doc.defaultToneId),
    customToneUrl: String(doc.customToneUrl || ''),
    customToneName: String(doc.customToneName || ''),
    customToneStartSec: Number(doc.customToneStartSec || 0),
    customToneDurationSec: Math.min(
      MAX_CUSTOM_TONE_SECONDS,
      Math.max(1, Number(doc.customToneDurationSec || 10))
    ),
    sharedWithUserId,
    sharedWithUser: sharedWithUserId ? userMap.get(sharedWithUserId) || null : null,
    shareStatus: String(doc.shareStatus || 'none'),
    respondedAt: doc.respondedAt ? new Date(doc.respondedAt).toISOString() : null,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
}

async function hydrateNoteUsers(docs: any[]): Promise<Map<string, any>> {
  const idSet = new Set<string>();
  for (const d of docs) {
    if (d?.ownerId) idSet.add(String(d.ownerId));
    if (d?.sharedWithUserId) idSet.add(String(d.sharedWithUserId));
  }
  const validIds = Array.from(idSet)
    .filter((id) => mongoose.Types.ObjectId.isValid(id))
    .map((id) => new mongoose.Types.ObjectId(id));
  const map = new Map<string, any>();
  if (validIds.length === 0) return map;
  const users: any[] = await User.find({ _id: { $in: validIds } })
    .select('_id name username avatarUrl')
    .lean();
  for (const u of users) {
    const mini = serializeMiniUser(u);
    if (mini) map.set(mini.id, mini);
  }
  return map;
}

function isAllowedAudioUpload(file: Express.Multer.File): boolean {
  const mime = String(file.mimetype || '').split(';')[0].trim().toLowerCase();
  if (ALLOWED_AUDIO_MIMES.has(mime)) return true;
  if (mime.startsWith('audio/')) return true;
  const ext = path.extname(file.originalname || '').toLowerCase();
  return /^\.(mp3|m4a|mp4|aac|wav|ogg|webm|weba|3gp|flac)$/.test(ext);
}

router.get('/notes/tones', (_req: Request, res: Response) => {
  res.json({
    tones: DEFAULT_REMINDER_TONES.map((t) => ({
      ...t,
      url: `/api/notes/tones/${t.id}`,
    })),
    maxCustomToneSeconds: MAX_CUSTOM_TONE_SECONDS,
  });
});

router.get('/notes/tones/:toneId', (req: Request, res: Response) => {
  const toneId = String(req.params.toneId || '').trim() as DefaultReminderToneId;
  if (!DEFAULT_TONE_ID_SET.has(toneId)) {
    res.status(404).json({ message: 'Tone not found.' });
    return;
  }
  const wav = generateDefaultToneWav(toneId);
  res.setHeader('Content-Type', 'audio/wav');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.send(wav);
});

router.post(
  '/notes/audio/trim-upload',
  authenticate,
  audioUploadLimiter,
  audioTempUpload.single('file'),
  async (req: AuthenticatedRequest, res: Response) => {
    const file = req.file;
    if (!file || !file.path) {
      res.status(400).json({ message: 'Audio file is required.' });
      return;
    }
    try {
      if (!isAllowedAudioUpload(file)) {
        res.status(400).json({ message: 'Unsupported audio format. Please upload MP3, M4A, WAV, AAC, or OGG.' });
        return;
      }

      const rawStart = Number(req.body?.startSec);
      const rawDuration = Number(req.body?.durationSec);
      const startSec = Number.isFinite(rawStart) && rawStart >= 0 ? rawStart : 0;
      const durationSec =
        Number.isFinite(rawDuration) && rawDuration > 0
          ? Math.min(MAX_CUSTOM_TONE_SECONDS, Math.max(1, rawDuration))
          : MAX_CUSTOM_TONE_SECONDS;

      const trimmed = await trimAudioToMax10sWithFfmpeg({
        inputPath: file.path,
        fileNameOrMime: file.originalname || file.mimetype,
        startSec,
        durationSec,
      });

      if (!trimmed) {
        res.status(422).json({
          message:
            'Could not trim this audio file to 10 seconds. Please upload a standard MP3/M4A/WAV file or record up to 10s directly.',
        });
        return;
      }

      const safeBaseName = sanitizeText(
        path.basename(file.originalname || 'alarm-tone', path.extname(file.originalname || ''))
      ).slice(0, 60);
      const stored = await storeCommunityMediaBuffer({
        buffer: trimmed.buffer,
        fileName: `${safeBaseName || 'alarm-tone'}${trimmed.ext}`,
        mimeType: trimmed.mimeType,
        folder: 'note_tones',
        ownerUserId: getAuthUserId(req),
      });

      res.status(201).json({
        url: stored.url,
        durationSeconds: trimmed.durationSeconds,
        startSec: trimmed.startSec,
        name: safeBaseName || 'Custom tone',
      });
    } catch (err) {
      console.error('[Notes] trim-upload failed:', err);
      res.status(500).json({ message: 'Failed to process audio tone.' });
    } finally {
      try {
        if (file.path && fs.existsSync(file.path)) fs.unlinkSync(file.path);
      } catch {
        // ignore temp cleanup errors
      }
    }
  }
);

router.get('/notes', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const meId = getAuthUserId(req);
    if (!meId || !mongoose.Types.ObjectId.isValid(meId)) {
      res.status(401).json({ message: 'Authentication required.' });
      return;
    }
    const me = new mongoose.Types.ObjectId(meId);
    const [mineDocs, sharedDocs] = await Promise.all([
      NoteReminder.find({ ownerId: me })
        .sort({ isPinned: -1, updatedAt: -1 })
        .limit(200)
        .lean(),
      NoteReminder.find({ sharedWithUserId: me })
        .sort({ updatedAt: -1 })
        .limit(100)
        .lean(),
    ]);

    const userMap = await hydrateNoteUsers([...mineDocs, ...sharedDocs]);
    const mine = mineDocs.map((d) => serializeNote(d, userMap));
    const sharedIncoming = sharedDocs.map((d) => serializeNote(d, userMap));
    // Received pending badge counts only active (non-expired) pending invites
    const pendingCount = sharedIncoming.filter(
      (n) => n.shareStatus === 'pending' && !isReminderExpired(n.reminderAt)
    ).length;
    const sentItems = mine.filter((n) => Boolean(n.sharedWithUserId));
    const sentPendingCount = sentItems.filter(
      (n) => n.shareStatus === 'pending' && !isReminderExpired(n.reminderAt)
    ).length;
    const sentApprovedCount = sentItems.filter((n) => n.shareStatus === 'approved').length;
    const sentDeclinedCount = sentItems.filter((n) => n.shareStatus === 'declined').length;

    res.json({
      mine,
      sharedIncoming,
      pendingCount,
      sentPendingCount,
      sentApprovedCount,
      sentDeclinedCount,
    });
  } catch (err) {
    console.error('[Notes] GET /notes error:', err);
    res.status(500).json({ message: 'Failed to load notes.' });
  }
});

router.post('/notes', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const meId = getAuthUserId(req);
    if (!meId || !mongoose.Types.ObjectId.isValid(meId)) {
      res.status(401).json({ message: 'Authentication required.' });
      return;
    }
    const meObjId = new mongoose.Types.ObjectId(meId);

    const title = sanitizeText(req.body?.title || '').slice(0, 120);
    if (!title) {
      res.status(400).json({ message: 'Title is required.' });
      return;
    }

    const content = sanitizeText(req.body?.content || '').slice(0, 2000);
    const color = parseColor(req.body?.color);
    const isPinned = Boolean(req.body?.isPinned);
    const isDone = Boolean(req.body?.isDone);
    const reminderAt = parseReminderDate(req.body?.reminderAt);

    const toneType = req.body?.toneType === 'custom' ? 'custom' : 'default';
    const defaultToneId = parseToneId(req.body?.defaultToneId);
    const customToneUrl = toneType === 'custom' ? sanitizeAudioUrl(req.body?.customToneUrl) : '';
    const customToneName =
      toneType === 'custom' ? sanitizeText(req.body?.customToneName || '').slice(0, 140) : '';
    const rawStart = Number(req.body?.customToneStartSec);
    const rawDur = Number(req.body?.customToneDurationSec);
    const customToneStartSec = Number.isFinite(rawStart) && rawStart >= 0 ? Number(rawStart.toFixed(2)) : 0;
    const customToneDurationSec =
      Number.isFinite(rawDur) && rawDur > 0
        ? Math.min(MAX_CUSTOM_TONE_SECONDS, Math.max(1, Number(rawDur.toFixed(2))))
        : MAX_CUSTOM_TONE_SECONDS;

    const rawFriendId = String(req.body?.sharedWithUserId || '').trim();
    let sharedWithUserId: mongoose.Types.ObjectId | null = null;
    let shareStatus: 'none' | 'pending' = 'none';

    if (rawFriendId && rawFriendId !== meId && mongoose.Types.ObjectId.isValid(rawFriendId)) {
      const friendExists: any = await User.findById(rawFriendId).select('_id isActive').lean();
      if (!friendExists || friendExists.isActive === false) {
        res.status(404).json({ message: 'Selected friend account not found.' });
        return;
      }
      if (!reminderAt) {
        res.status(400).json({ message: 'Please pick a reminder date & time to share an alarm with a friend.' });
        return;
      }
      sharedWithUserId = new mongoose.Types.ObjectId(rawFriendId);
      shareStatus = 'pending';
    }

    const created: INoteReminder = await NoteReminder.create({
      ownerId: meObjId,
      title,
      content,
      color,
      isPinned,
      isDone,
      reminderAt,
      toneType: customToneUrl ? 'custom' : 'default',
      defaultToneId,
      customToneUrl,
      customToneName,
      customToneStartSec,
      customToneDurationSec,
      sharedWithUserId,
      shareStatus,
      respondedAt: null,
    });

    const userMap = await hydrateNoteUsers([created]);
    const serialized = serializeNote(created, userMap);

    if (sharedWithUserId) {
      const ownerMini = userMap.get(meId);
      const ownerName = ownerMini?.name || 'A friend';
      const tz = resolveSafeTimeZone(req.body?.timeZone);
      const whenText = formatAccurateReminderText(reminderAt, tz);
      void notifyUser({
        userId: sharedWithUserId,
        type: 'NOTE_REMINDER_INVITE',
        title: `${ownerName} sent an alarm reminder`,
        message: `"${title}"${whenText ? ` • ${whenText}` : ''}`,
        entityType: 'note_reminder',
        entityId: serialized.id,
        link: '/messages?openNotes=1&notesTab=notifications&notesSub=received',
        dedupeKey: `note_invite:${serialized.id}:${sharedWithUserId.toString()}`,
        metadata: {
          noteId: serialized.id,
          noteTitle: title,
          senderId: meId,
          senderName: ownerName,
          actorAvatarUrl: ownerMini?.avatarUrl || '',
          reminderAt: reminderAt ? reminderAt.toISOString() : '',
          timeZone: tz,
          requestStatus: 'PENDING',
        },
        respectPreference: true,
      });
      emitDirectChatEvent(
        { userIds: [sharedWithUserId.toString(), meId] },
        'note:reminder-updated',
        { noteId: serialized.id, action: 'created' }
      );
    }

    res.status(201).json({ note: serialized });
  } catch (err) {
    console.error('[Notes] POST /notes error:', err);
    res.status(500).json({ message: 'Failed to create note.' });
  }
});

router.patch('/notes/:id', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid note ID.' });
      return;
    }
    const meId = getAuthUserId(req);
    if (!meId || !mongoose.Types.ObjectId.isValid(meId)) {
      res.status(401).json({ message: 'Authentication required.' });
      return;
    }
    const existing: any = await NoteReminder.findById(id);
    if (!existing) {
      res.status(404).json({ message: 'Note not found.' });
      return;
    }
    if (String(existing.ownerId) !== meId) {
      res.status(403).json({ message: 'Only the note owner can edit this note.' });
      return;
    }

    const prevFriendId = existing.sharedWithUserId ? String(existing.sharedWithUserId) : '';
    const prevReminderIso = existing.reminderAt ? new Date(existing.reminderAt).toISOString() : '';

    if (typeof req.body?.title === 'string') {
      const nextTitle = sanitizeText(req.body.title).slice(0, 120);
      if (!nextTitle) {
        res.status(400).json({ message: 'Title cannot be empty.' });
        return;
      }
      existing.title = nextTitle;
    }
    if (typeof req.body?.content === 'string') {
      existing.content = sanitizeText(req.body.content).slice(0, 2000);
    }
    if (req.body?.color !== undefined) existing.color = parseColor(req.body.color);
    if (typeof req.body?.isPinned === 'boolean') existing.isPinned = req.body.isPinned;
    if (typeof req.body?.isDone === 'boolean') existing.isDone = req.body.isDone;
    if (req.body?.reminderAt !== undefined) {
      existing.reminderAt = parseReminderDate(req.body.reminderAt);
    }
    if (req.body?.toneType !== undefined) {
      existing.toneType = req.body.toneType === 'custom' ? 'custom' : 'default';
    }
    if (req.body?.defaultToneId !== undefined) {
      existing.defaultToneId = parseToneId(req.body.defaultToneId);
    }
    if (req.body?.customToneUrl !== undefined) {
      existing.customToneUrl = sanitizeAudioUrl(req.body.customToneUrl);
    }
    if (req.body?.customToneName !== undefined) {
      existing.customToneName = sanitizeText(req.body.customToneName || '').slice(0, 140);
    }
    if (req.body?.customToneStartSec !== undefined) {
      const rawStart = Number(req.body.customToneStartSec);
      existing.customToneStartSec =
        Number.isFinite(rawStart) && rawStart >= 0 ? Number(rawStart.toFixed(2)) : 0;
    }
    if (req.body?.customToneDurationSec !== undefined) {
      const rawDur = Number(req.body.customToneDurationSec);
      existing.customToneDurationSec =
        Number.isFinite(rawDur) && rawDur > 0
          ? Math.min(MAX_CUSTOM_TONE_SECONDS, Math.max(1, Number(rawDur.toFixed(2))))
          : MAX_CUSTOM_TONE_SECONDS;
    }
    if (existing.toneType === 'custom' && !existing.customToneUrl) {
      existing.toneType = 'default';
    }

    let notifyFriendForApproval = false;
    if (req.body?.sharedWithUserId !== undefined) {
      const nextFriendId = String(req.body.sharedWithUserId || '').trim();
      if (!nextFriendId) {
        existing.sharedWithUserId = null;
        existing.shareStatus = 'none';
        existing.respondedAt = null;
      } else if (nextFriendId !== meId && mongoose.Types.ObjectId.isValid(nextFriendId)) {
        const friendExists: any = await User.findById(nextFriendId).select('_id isActive').lean();
        if (!friendExists || friendExists.isActive === false) {
          res.status(404).json({ message: 'Selected friend account not found.' });
          return;
        }
        if (!existing.reminderAt) {
          res.status(400).json({ message: 'Please pick a reminder date & time to share an alarm with a friend.' });
          return;
        }
        existing.sharedWithUserId = new mongoose.Types.ObjectId(nextFriendId);
        if (nextFriendId !== prevFriendId) {
          existing.shareStatus = 'pending';
          existing.respondedAt = null;
          notifyFriendForApproval = true;
        }
      }
    }

    const nextFriendStr = existing.sharedWithUserId ? String(existing.sharedWithUserId) : '';
    const nextReminderIso = existing.reminderAt ? new Date(existing.reminderAt).toISOString() : '';

    if (nextFriendStr && nextFriendStr === prevFriendId && nextReminderIso !== prevReminderIso) {
      existing.shareStatus = 'pending';
      existing.respondedAt = null;
      notifyFriendForApproval = true;
    }

    await existing.save();

    const userMap = await hydrateNoteUsers([existing]);
    const serialized = serializeNote(existing, userMap);

    const affectedUsers = new Set<string>([meId]);
    if (prevFriendId) affectedUsers.add(prevFriendId);
    if (nextFriendStr) affectedUsers.add(nextFriendStr);

    if (prevFriendId && prevFriendId !== nextFriendStr) {
      void updateNoteReminderInviteNotificationState({
        recipientUserId: prevFriendId,
        noteId: serialized.id,
        requestStatus: 'CANCELLED',
        noteTitle: serialized.title,
      });
    }

    if (notifyFriendForApproval && nextFriendStr) {
      const ownerMini = userMap.get(meId);
      const ownerName = ownerMini?.name || 'A friend';
      const tz = resolveSafeTimeZone(req.body?.timeZone);
      const whenText = formatAccurateReminderText(existing.reminderAt, tz);
      void notifyUser({
        userId: nextFriendStr,
        type: 'NOTE_REMINDER_INVITE',
        title: `${ownerName} updated an alarm reminder`,
        message: `"${serialized.title}"${whenText ? ` • ${whenText}` : ''}`,
        entityType: 'note_reminder',
        entityId: serialized.id,
        link: '/messages?openNotes=1&notesTab=notifications&notesSub=received',
        dedupeKey: `note_invite:${serialized.id}:${nextFriendStr}:${Date.now()}`,
        metadata: {
          noteId: serialized.id,
          noteTitle: serialized.title,
          senderId: meId,
          senderName: ownerName,
          actorAvatarUrl: ownerMini?.avatarUrl || '',
          reminderAt: existing.reminderAt ? new Date(existing.reminderAt).toISOString() : '',
          timeZone: tz,
          requestStatus: 'PENDING',
        },
        respectPreference: true,
      });
    }

    emitDirectChatEvent(
      { userIds: Array.from(affectedUsers) },
      'note:reminder-updated',
      { noteId: serialized.id, action: 'updated' }
    );

    res.json({ note: serialized });
  } catch (err) {
    console.error('[Notes] PATCH /notes/:id error:', err);
    res.status(500).json({ message: 'Failed to update note.' });
  }
});

router.delete('/notes/:id', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid note ID.' });
      return;
    }
    const meId = getAuthUserId(req);
    if (!meId || !mongoose.Types.ObjectId.isValid(meId)) {
      res.status(401).json({ message: 'Authentication required.' });
      return;
    }
    const existing: any = await NoteReminder.findById(id).lean();
    if (!existing) {
      res.status(404).json({ message: 'Note not found.' });
      return;
    }
    if (String(existing.ownerId) !== meId) {
      res.status(403).json({ message: 'Only the note owner can delete this note.' });
      return;
    }
    await NoteReminder.deleteOne({ _id: existing._id });

    const affectedUsers = [meId];
    if (existing.sharedWithUserId) {
      const friendId = String(existing.sharedWithUserId);
      affectedUsers.push(friendId);
      void updateNoteReminderInviteNotificationState({
        recipientUserId: friendId,
        noteId: id,
        requestStatus: 'CANCELLED',
        noteTitle: existing.title,
      });
    }
    emitDirectChatEvent({ userIds: affectedUsers }, 'note:reminder-updated', {
      noteId: id,
      action: 'deleted',
    });

    res.json({ ok: true, id });
  } catch (err) {
    console.error('[Notes] DELETE /notes/:id error:', err);
    res.status(500).json({ message: 'Failed to delete note.' });
  }
});

router.post('/notes/:id/respond', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid note ID.' });
      return;
    }
    const action = String(req.body?.action || '').trim().toLowerCase();
    if (action !== 'approve' && action !== 'decline') {
      res.status(400).json({ message: 'Action must be "approve" or "decline".' });
      return;
    }

    const meId = getAuthUserId(req);
    if (!meId || !mongoose.Types.ObjectId.isValid(meId)) {
      res.status(401).json({ message: 'Authentication required.' });
      return;
    }
    const existing: any = await NoteReminder.findById(id);
    if (!existing) {
      res.status(404).json({ message: 'Shared alarm not found.' });
      return;
    }
    if (!existing.sharedWithUserId || String(existing.sharedWithUserId) !== meId) {
      res.status(403).json({ message: 'Only the invited friend can respond to this alarm.' });
      return;
    }

    if (action === 'approve' && isReminderExpired(existing.reminderAt)) {
      void updateNoteReminderInviteNotificationState({
        recipientUserId: meId,
        noteId: String(existing._id),
        requestStatus: 'EXPIRED',
        noteTitle: existing.title,
        reminderAtIso: existing.reminderAt ? new Date(existing.reminderAt).toISOString() : '',
      });
      res.status(409).json({
        message: 'This alarm reminder time has already expired.',
        expired: true,
      });
      return;
    }

    existing.shareStatus = action === 'approve' ? 'approved' : 'declined';
    existing.respondedAt = new Date();
    await existing.save();

    const userMap = await hydrateNoteUsers([existing]);
    const serialized = serializeNote(existing, userMap);
    const friendMini = userMap.get(meId);
    const friendName = friendMini?.name || 'Your friend';
    const ownerId = String(existing.ownerId);
    const reminderIso = existing.reminderAt ? new Date(existing.reminderAt).toISOString() : '';
    const whenText = formatAccurateReminderText(existing.reminderAt, req.body?.timeZone);

    void updateNoteReminderInviteNotificationState({
      recipientUserId: meId,
      noteId: serialized.id,
      requestStatus: action === 'approve' ? 'APPROVED' : 'DECLINED',
      noteTitle: serialized.title,
      reminderAtIso: reminderIso,
    });

    void notifyUser({
      userId: ownerId,
      type: action === 'approve' ? 'NOTE_REMINDER_APPROVED' : 'NOTE_REMINDER_DECLINED',
      title:
        action === 'approve'
          ? `${friendName} accepted your alarm`
          : `${friendName} rejected your alarm`,
      message:
        action === 'approve'
          ? `"${serialized.title}"${whenText ? ` • ${whenText}` : ''} — Active on both phones.`
          : `"${serialized.title}"${whenText ? ` • ${whenText}` : ''} — Rejected.`,
      entityType: 'note_reminder',
      entityId: serialized.id,
      link: '/messages?openNotes=1&notesTab=notifications&notesSub=sending',
      dedupeKey: `note_resp:${serialized.id}:${action}:${Date.now()}`,
      metadata: {
        noteId: serialized.id,
        noteTitle: serialized.title,
        responderId: meId,
        actorAvatarUrl: friendMini?.avatarUrl || '',
        reminderAt: reminderIso,
        status: existing.shareStatus,
      },
      respectPreference: true,
    });

    emitDirectChatEvent(
      { userIds: [ownerId, meId] },
      'note:reminder-updated',
      { noteId: serialized.id, action: existing.shareStatus }
    );

    res.json({ note: serialized });
  } catch (err) {
    console.error('[Notes] POST /notes/:id/respond error:', err);
    res.status(500).json({ message: 'Failed to respond to alarm invite.' });
  }
});

export default router;
