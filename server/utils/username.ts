import { User } from '../models/User.ts';

const USERNAME_REGEX = /^[a-z0-9._]{3,30}$/;

const RESERVED_OR_BLOCKED_USERNAMES = new Set([
  'admin',
  'administrator',
  'superadmin',
  'super_admin',
  'moderator',
  'mod',
  'maidan',
  'maidanlive',
  'maidan_live',
  'support',
  'help',
  'official',
  'staff',
  'system',
  'root',
  'api',
  'auth',
  'login',
  'register',
  'signup',
  'signin',
  'updates',
  'huddle',
  'huddles',
  'story',
  'stories',
  'live',
  'tournaments',
  'tournament',
  'teams',
  'team',
  'players',
  'player',
  'academies',
  'academy',
  'leaderboards',
  'leaderboard',
  'messages',
  'message',
  'chat',
  'profile',
  'settings',
  'search',
  'notifications',
  'following',
  'broadcaster',
  'broadcast',
  'null',
  'undefined',
  'anonymous',
  'guest',
]);

const INAPPROPRIATE_SUBSTRINGS = [
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'bastard',
  'porn',
  'nude',
  'xxx',
];

export function normalizeUsername(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  let val = raw.trim().toLowerCase();
  if (val.startsWith('@')) {
    val = val.slice(1);
  }
  return val;
}

export function validateUsernameFormat(raw: unknown): {
  valid: boolean;
  normalized: string;
  reason?: string;
} {
  const normalized = normalizeUsername(raw);
  if (!normalized) {
    return { valid: false, normalized, reason: 'Username is required.' };
  }
  if (normalized.length < 3 || normalized.length > 30) {
    return {
      valid: false,
      normalized,
      reason: 'Username must be between 3 and 30 characters.',
    };
  }
  if (!USERNAME_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      reason: 'Use only letters, numbers, underscores (_), and dots (.). No spaces.',
    };
  }
  if (/^[._]|[._]$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      reason: 'Username cannot start or end with a dot or underscore.',
    };
  }
  if (/\.\.|__|\._|_\./.test(normalized)) {
    return {
      valid: false,
      normalized,
      reason: 'Username cannot contain consecutive dots or underscores.',
    };
  }
  if (RESERVED_OR_BLOCKED_USERNAMES.has(normalized)) {
    return {
      valid: false,
      normalized,
      reason: 'This username is reserved. Please choose another.',
    };
  }
  if (INAPPROPRIATE_SUBSTRINGS.some((word) => normalized.includes(word))) {
    return {
      valid: false,
      normalized,
      reason: 'This username is not permitted. Please choose another.',
    };
  }
  return { valid: true, normalized };
}

function buildBaseSlugFromUser(user: { name?: string; email?: string }): string {
  const emailPrefix = typeof user.email === 'string' ? user.email.split('@')[0] : '';
  const candidateSource = (emailPrefix || user.name || 'athlete')
    .toLowerCase()
    .replace(/[^a-z0-9._]+/g, '_')
    .replace(/([._]){2,}/g, '$1')
    .replace(/^[._]+|[._]+$/g, '');

  let base = candidateSource.slice(0, 22);
  if (base.length < 3) {
    base = `${base || 'user'}_ml`.slice(0, 22);
  }
  if (RESERVED_OR_BLOCKED_USERNAMES.has(base)) {
    base = `${base}_ml`.slice(0, 22);
  }
  if (/^[._]|[._]$/.test(base)) {
    base = `u_${base.replace(/^[._]+|[._]+$/g, '') || 'member'}`.slice(0, 22);
  }
  return base;
}

export async function generateUniqueUsernameForUser(user: {
  name?: string;
  email?: string;
  _id?: any;
}): Promise<string> {
  const base = buildBaseSlugFromUser(user);
  let attempt = 0;
  while (attempt < 50) {
    const suffix =
      attempt === 0
        ? ''
        : attempt < 15
          ? `_${attempt}`
          : `_${Math.floor(1000 + Math.random() * 9000)}`;
    const candidate = `${base.slice(0, 30 - suffix.length)}${suffix}`.replace(/[._]+$/g, '');
    const validation = validateUsernameFormat(candidate);
    if (validation.valid) {
      const exists = await User.findOne({
        $or: [
          { username: validation.normalized },
          { usernameNormalized: validation.normalized },
        ],
      })
        .select('_id')
        .lean();
      if (!exists) {
        return validation.normalized;
      }
    }
    attempt += 1;
  }
  const fallback = `player_${Date.now().toString(36).slice(-6)}`;
  return fallback;
}

export async function ensureExistingUsernames(): Promise<number> {
  try {
    const usersWithoutUsername = await User.find({
      $or: [{ username: { $exists: false } }, { username: '' }, { username: null }],
    });

    let updatedCount = 0;
    for (const user of usersWithoutUsername) {
      const assigned = await generateUniqueUsernameForUser(user);
      user.username = assigned;
      user.usernameNormalized = assigned;
      await user.save();
      updatedCount += 1;
    }

    // Ensure usernameNormalized is synced for any user that already has username
    const missingNormalized = await User.find({
      username: { $exists: true, $ne: '' },
      $or: [
        { usernameNormalized: { $exists: false } },
        { usernameNormalized: '' },
        { usernameNormalized: null },
      ],
    });
    for (const user of missingNormalized) {
      const norm = normalizeUsername(user.username);
      if (norm) {
        user.username = norm;
        user.usernameNormalized = norm;
        await user.save();
      }
    }

    if (updatedCount > 0) {
      console.log(`[Auth] Backfilled unique usernames for ${updatedCount} existing account(s).`);
    }
    return updatedCount;
  } catch (err) {
    console.warn('[Auth] Username backfill warning:', err);
    return 0;
  }
}
