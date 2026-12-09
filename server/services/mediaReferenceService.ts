import { User } from '../models/User.ts';
import { PlayerProfile } from '../models/PlayerProfile.ts';
import { Player } from '../models/Player.ts';
import { SocialPost } from '../models/SocialPost.ts';
import { Reel } from '../models/Reel.ts';
import { Huddle } from '../models/Huddle.ts';
import { Team } from '../models/Team.ts';
import { Academy, AcademyCoach } from '../models/Academy.ts';
import { Tournament } from '../models/Tournament.ts';
import { TournamentRegistration } from '../models/TournamentRegistration.ts';
import { Sponsor } from '../models/Sponsor.ts';
import { DirectConversation, DirectMessage } from '../models/DirectChat.ts';
import { sanitizeImageUrl } from '../utils/sanitize.ts';
import { normalizeCloudinaryHttps } from './cloudinaryService.ts';

function extractCloudinaryPublicIdFromUrl(rawUrl: string): string {
  try {
    const parsed = new URL(normalizeCloudinaryHttps(rawUrl));
    if (!parsed.hostname.includes('res.cloudinary.com')) return '';
    const parts = parsed.pathname.split('/').filter(Boolean);
    const uploadIdx = parts.indexOf('upload');
    if (uploadIdx < 0 || uploadIdx + 1 >= parts.length) return '';
    const rest = parts.slice(uploadIdx + 1);
    const versionIdx = rest.findIndex((seg) => /^v\d+$/.test(seg));
    let idParts: string[] = [];
    if (versionIdx >= 0 && versionIdx + 1 < rest.length) {
      idParts = rest.slice(versionIdx + 1);
    } else {
      let startIdx = 0;
      while (
        startIdx < rest.length - 1 &&
        (rest[startIdx].includes(',') ||
          /^(f_|q_|w_|h_|c_|so_|e_|dpr_|ar_|g_)/.test(rest[startIdx]))
      ) {
        startIdx += 1;
      }
      idParts = rest.slice(startIdx);
    }
    if (idParts.length === 0) return '';
    return decodeURIComponent(idParts.join('/')).replace(/\.[a-zA-Z0-9]+$/, '');
  } catch {
    return '';
  }
}

export function extractLocalMediaFileName(url?: string, publicId?: string): string {
  const pid = String(publicId || '').trim();
  if (pid.startsWith('local:')) {
    const name = pid.slice(6).trim();
    return /^[a-zA-Z0-9._-]+$/.test(name) ? name : '';
  }
  const cleanUrl = String(url || '').split('?')[0].trim();
  const match = cleanUrl.match(/\/api\/community\/media\/files\/([a-zA-Z0-9._-]+)$/);
  return match ? match[1] : '';
}

function normalizeCandidateUrls(url?: string): string[] {
  const raw = String(url || '').trim();
  if (!raw) return [];
  const candidates = new Set<string>([raw]);
  const https = normalizeCloudinaryHttps(raw);
  if (https) candidates.add(https);
  if (https.startsWith('https://res.cloudinary.com/')) {
    candidates.add(https.replace(/^https:\/\//i, 'http://'));
  }
  const withoutQuery = raw.split('?')[0].trim();
  if (withoutQuery) candidates.add(withoutQuery);
  return Array.from(candidates);
}

function matchesTarget(
  candidateUrl: unknown,
  candidatePublicId: unknown,
  targetUrls: Set<string>,
  targetPublicIds: Set<string>,
  localFileName: string
): boolean {
  const u = typeof candidateUrl === 'string' ? candidateUrl.trim() : '';
  const pid = typeof candidatePublicId === 'string' ? candidatePublicId.trim() : '';

  if (u) {
    if (targetUrls.has(u) || targetUrls.has(normalizeCloudinaryHttps(u))) return true;
    if (localFileName && u.includes(`/api/community/media/files/${localFileName}`)) return true;
    const derivedPid = extractCloudinaryPublicIdFromUrl(u);
    if (derivedPid && targetPublicIds.has(derivedPid)) return true;
  }

  if (pid) {
    if (targetPublicIds.has(pid)) return true;
    if (localFileName && pid === `local:${localFileName}`) return true;
  }

  return false;
}

/**
 * Checks across all collections that store user avatars, team/tournament logos,
 * academy photos, post media, huddles, and chat messages before permanently deleting
 * an image or video asset from Cloudinary or local disk.
 */
export async function isMediaUrlStillReferenced(params: {
  url?: string | null;
  publicId?: string | null;
}): Promise<boolean> {
  const url = String(params.url || '').trim();
  const publicId = String(params.publicId || '').trim();
  if (!url && !publicId) return false;

  const targetUrls = new Set(normalizeCandidateUrls(url));
  const targetPublicIds = new Set<string>();
  if (publicId) targetPublicIds.add(publicId);
  if (url) {
    const parsedPid = extractCloudinaryPublicIdFromUrl(url);
    if (parsedPid) targetPublicIds.add(parsedPid);
  }
  const localFileName = extractLocalMediaFileName(url, publicId);
  if (localFileName) {
    targetUrls.add(`/api/community/media/files/${localFileName}`);
    targetPublicIds.add(`local:${localFileName}`);
  }

  const urlList = Array.from(targetUrls);

  // 1. Fast scalar checks across primary entities
  const scalarChecks = await Promise.all([
    urlList.length ? User.findOne({ avatarUrl: { $in: urlList } }).select('_id').lean() : null,
    urlList.length ? PlayerProfile.findOne({ profilePhotoUrl: { $in: urlList } }).select('_id').lean() : null,
    Player.findOne({
      $or: [
        ...(urlList.length ? [{ avatarUrl: { $in: urlList } }] : []),
        ...(targetPublicIds.size ? [{ avatarPublicId: { $in: Array.from(targetPublicIds) } }] : []),
      ],
    })
      .select('_id')
      .lean(),
    urlList.length ? Team.findOne({ logoUrl: { $in: urlList } }).select('_id').lean() : null,
    urlList.length ? Tournament.findOne({ logoUrl: { $in: urlList } }).select('_id').lean() : null,
    urlList.length ? Sponsor.findOne({ logoUrl: { $in: urlList } }).select('_id').lean() : null,
    urlList.length ? AcademyCoach.findOne({ photoUrl: { $in: urlList } }).select('_id').lean() : null,
    urlList.length
      ? DirectConversation.findOne({ groupAvatarUrl: { $in: urlList } }).select('_id').lean()
      : null,
    Huddle.findOne({
      isDeleted: false,
      $or: [
        ...(urlList.length ? [{ mediaUrl: { $in: urlList } }, { thumbnailUrl: { $in: urlList } }] : []),
        ...(targetPublicIds.size ? [{ mediaPublicId: { $in: Array.from(targetPublicIds) } }] : []),
      ],
    })
      .select('_id')
      .lean(),
    DirectMessage.findOne({
      isDeleted: false,
      $or: [
        ...(urlList.length ? [{ mediaUrl: { $in: urlList } }, { thumbnailUrl: { $in: urlList } }] : []),
        ...(targetPublicIds.size ? [{ mediaPublicId: { $in: Array.from(targetPublicIds) } }] : []),
      ],
    })
      .select('_id')
      .lean(),
    Reel.findOne({
      isDeleted: false,
      $or: [
        ...(urlList.length
          ? [
              { rawUrl: { $in: urlList } },
              { playbackUrl: { $in: urlList } },
              { thumbnailUrl: { $in: urlList } },
            ]
          : []),
        ...(targetPublicIds.size
          ? [{ cloudinaryPublicId: { $in: Array.from(targetPublicIds) } }]
          : []),
      ],
    })
      .select('_id')
      .lean(),
  ]);

  if (scalarChecks.some(Boolean)) {
    return true;
  }

  // 2. Sub-array / nested field checks (portable across both MongoDB and SQLite dualModel)
  const [posts, academies, registrations, tournamentsWithGallery] = await Promise.all([
    SocialPost.find({ isDeleted: false }).select('mediaItems').lean(),
    Academy.find({}).select('logoUrl coverImageUrl images hostelDetails').lean(),
    TournamentRegistration.find({}).select('teamLogoUrl roster').lean(),
    Tournament.find({}).select('galleryImages').lean(),
  ]);

  for (const post of posts as any[]) {
    for (const item of post?.mediaItems || []) {
      if (
        matchesTarget(item?.url, item?.publicId, targetUrls, targetPublicIds, localFileName) ||
        matchesTarget(item?.thumbnailUrl, '', targetUrls, targetPublicIds, localFileName)
      ) {
        return true;
      }
    }
  }

  for (const ac of academies as any[]) {
    if (
      matchesTarget(ac?.logoUrl, '', targetUrls, targetPublicIds, localFileName) ||
      matchesTarget(ac?.coverImageUrl, '', targetUrls, targetPublicIds, localFileName)
    ) {
      return true;
    }
    for (const img of ac?.images || []) {
      if (matchesTarget(img?.url, '', targetUrls, targetPublicIds, localFileName)) {
        return true;
      }
    }
    for (const photo of ac?.hostelDetails?.photos || []) {
      if (matchesTarget(photo?.url, '', targetUrls, targetPublicIds, localFileName)) {
        return true;
      }
    }
  }

  for (const reg of registrations as any[]) {
    if (matchesTarget(reg?.teamLogoUrl, '', targetUrls, targetPublicIds, localFileName)) {
      return true;
    }
    for (const player of reg?.roster || []) {
      if (
        matchesTarget(
          player?.avatarUrl,
          player?.avatarPublicId,
          targetUrls,
          targetPublicIds,
          localFileName
        )
      ) {
        return true;
      }
    }
  }

  for (const tour of tournamentsWithGallery as any[]) {
    for (const urlItem of tour?.galleryImages || []) {
      if (matchesTarget(urlItem, '', targetUrls, targetPublicIds, localFileName)) {
        return true;
      }
    }
  }

  return false;
}

function normalizeStoredField(raw: unknown): { changed: boolean; nextValue: string; clearedInvalid: boolean } {
  const prev = typeof raw === 'string' ? raw.trim() : '';
  if (!prev) return { changed: false, nextValue: '', clearedInvalid: false };
  const sanitized = sanitizeImageUrl(prev);
  if (sanitized !== prev) {
    return {
      changed: true,
      nextValue: sanitized,
      clearedInvalid: sanitized === '',
    };
  }
  return { changed: false, nextValue: prev, clearedInvalid: false };
}

/**
 * Safe, idempotent migration utility:
 * - Upgrades http://res.cloudinary.com URLs to https://
 * - Clears expired/broken persisted blob: or data: URLs instead of letting them 404/break UI
 * - Never touches valid HTTPS Cloudinary URLs, /api/media/public/:id, or /api/community/media/files/:file
 */
export async function normalizeBrokenMediaUrlsMigration(): Promise<{
  normalizedCount: number;
  clearedInvalidCount: number;
}> {
  let normalizedCount = 0;
  let clearedInvalidCount = 0;

  const track = (res: { changed: boolean; clearedInvalid: boolean }) => {
    if (res.changed) normalizedCount += 1;
    if (res.clearedInvalid) clearedInvalidCount += 1;
  };

  // Users
  const users = await User.find({}).select('avatarUrl').lean();
  for (const u of users as any[]) {
    const r = normalizeStoredField(u.avatarUrl);
    if (r.changed) {
      await User.updateOne({ _id: u._id }, { $set: { avatarUrl: r.nextValue } });
      track(r);
    }
  }

  // PlayerProfiles
  const playerProfiles = await PlayerProfile.find({}).select('profilePhotoUrl').lean();
  for (const pp of playerProfiles as any[]) {
    const r = normalizeStoredField(pp.profilePhotoUrl);
    if (r.changed) {
      await PlayerProfile.updateOne({ _id: pp._id }, { $set: { profilePhotoUrl: r.nextValue } });
      track(r);
    }
  }

  // Players
  const players = await Player.find({}).select('avatarUrl').lean();
  for (const pl of players as any[]) {
    const r = normalizeStoredField(pl.avatarUrl);
    if (r.changed) {
      await Player.updateOne({ _id: pl._id }, { $set: { avatarUrl: r.nextValue } });
      track(r);
    }
  }

  // Teams
  const teams = await Team.find({}).select('logoUrl').lean();
  for (const team of teams as any[]) {
    const r = normalizeStoredField(team.logoUrl);
    if (r.changed) {
      await Team.updateOne({ _id: team._id }, { $set: { logoUrl: r.nextValue } });
      track(r);
    }
  }

  // Tournaments
  const tournaments = await Tournament.find({}).select('logoUrl galleryImages').lean();
  for (const tour of tournaments as any[]) {
    const r = normalizeStoredField(tour.logoUrl);
    const update: Record<string, any> = {};
    if (r.changed) {
      update.logoUrl = r.nextValue;
      track(r);
    }
    if (Array.isArray(tour.galleryImages)) {
      const nextGallery: string[] = [];
      let galleryChanged = false;
      for (const gUrl of tour.galleryImages) {
        const rg = normalizeStoredField(gUrl);
        if (rg.changed) {
          galleryChanged = true;
          track(rg);
        }
        if (rg.nextValue) nextGallery.push(rg.nextValue);
      }
      if (galleryChanged) {
        update.galleryImages = nextGallery.slice(0, 3);
      }
    }
    if (Object.keys(update).length > 0) {
      await Tournament.updateOne({ _id: tour._id }, { $set: update });
    }
  }

  // Sponsors
  const sponsors = await Sponsor.find({}).select('logoUrl').lean();
  for (const sp of sponsors as any[]) {
    const r = normalizeStoredField(sp.logoUrl);
    if (r.changed) {
      await Sponsor.updateOne({ _id: sp._id }, { $set: { logoUrl: r.nextValue } });
      track(r);
    }
  }

  // Academies
  const academies = await Academy.find({}).select('logoUrl coverImageUrl images hostelDetails').lean();
  for (const ac of academies as any[]) {
    let dirty = false;
    const update: Record<string, any> = {};
    const rLogo = normalizeStoredField(ac.logoUrl);
    if (rLogo.changed) {
      update.logoUrl = rLogo.nextValue;
      dirty = true;
      track(rLogo);
    }
    const rCover = normalizeStoredField(ac.coverImageUrl);
    if (rCover.changed) {
      update.coverImageUrl = rCover.nextValue;
      dirty = true;
      track(rCover);
    }
    if (Array.isArray(ac.images)) {
      const nextImages: any[] = [];
      let imgChanged = false;
      for (const img of ac.images) {
        const rImg = normalizeStoredField(img?.url);
        if (rImg.changed) {
          imgChanged = true;
          track(rImg);
        }
        if (rImg.nextValue) {
          nextImages.push({ ...img, url: rImg.nextValue });
        }
      }
      if (imgChanged) {
        update.images = nextImages;
        dirty = true;
      }
    }
    if (Array.isArray(ac.hostelDetails?.photos)) {
      const nextPhotos: any[] = [];
      let photoChanged = false;
      for (const ph of ac.hostelDetails.photos) {
        const rPh = normalizeStoredField(ph?.url);
        if (rPh.changed) {
          photoChanged = true;
          track(rPh);
        }
        if (rPh.nextValue) {
          nextPhotos.push({ ...ph, url: rPh.nextValue });
        }
      }
      if (photoChanged) {
        update['hostelDetails.photos'] = nextPhotos;
        dirty = true;
      }
    }
    if (dirty) {
      await Academy.updateOne({ _id: ac._id }, { $set: update });
    }
  }

  // AcademyCoaches
  const coaches = await AcademyCoach.find({}).select('photoUrl').lean();
  for (const c of coaches as any[]) {
    const r = normalizeStoredField(c.photoUrl);
    if (r.changed) {
      await AcademyCoach.updateOne({ _id: c._id }, { $set: { photoUrl: r.nextValue } });
      track(r);
    }
  }

  // SocialPosts
  const posts = await SocialPost.find({ isDeleted: false }).select('mediaItems').lean();
  for (const p of posts as any[]) {
    if (!Array.isArray(p.mediaItems) || p.mediaItems.length === 0) continue;
    let changed = false;
    const nextItems: any[] = [];
    for (const item of p.mediaItems) {
      const rUrl = normalizeStoredField(item?.url);
      const rThumb = normalizeStoredField(item?.thumbnailUrl);
      if (rUrl.changed) {
        changed = true;
        track(rUrl);
      }
      if (rThumb.changed) {
        changed = true;
        track(rThumb);
      }
      if (rUrl.nextValue) {
        nextItems.push({ ...item, url: rUrl.nextValue, thumbnailUrl: rThumb.nextValue });
      }
    }
    if (changed) {
      await SocialPost.updateOne({ _id: p._id }, { $set: { mediaItems: nextItems } });
    }
  }

  // Huddles
  const huddles = await Huddle.find({ isDeleted: false }).select('mediaUrl thumbnailUrl').lean();
  for (const h of huddles as any[]) {
    const rUrl = normalizeStoredField(h.mediaUrl);
    const rThumb = normalizeStoredField(h.thumbnailUrl);
    if (rUrl.changed || rThumb.changed) {
      await Huddle.updateOne(
        { _id: h._id },
        { $set: { mediaUrl: rUrl.nextValue, thumbnailUrl: rThumb.nextValue } }
      );
      track(rUrl);
      track(rThumb);
    }
  }

  // DirectConversations
  const conversations = await DirectConversation.find({}).select('groupAvatarUrl').lean();
  for (const conv of conversations as any[]) {
    const r = normalizeStoredField(conv.groupAvatarUrl);
    if (r.changed) {
      await DirectConversation.updateOne({ _id: conv._id }, { $set: { groupAvatarUrl: r.nextValue } });
      track(r);
    }
  }

  // DirectMessages
  const messages = await DirectMessage.find({ isDeleted: false }).select('mediaUrl thumbnailUrl').lean();
  for (const msg of messages as any[]) {
    const rUrl = normalizeStoredField(msg.mediaUrl);
    const rThumb = normalizeStoredField(msg.thumbnailUrl);
    if (rUrl.changed || rThumb.changed) {
      await DirectMessage.updateOne(
        { _id: msg._id },
        { $set: { mediaUrl: rUrl.nextValue, thumbnailUrl: rThumb.nextValue } }
      );
      track(rUrl);
      track(rThumb);
    }
  }

  return { normalizedCount, clearedInvalidCount };
}
