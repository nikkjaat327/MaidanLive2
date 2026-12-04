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

export async function generateUsernameSuggestions(
  rawInput: unknown,
  excludeUserId?: string,
  limit = 4
): Promise<string[]> {
  const rawBase = normalizeUsername(typeof rawInput === 'string' ? rawInput : '');
  const sanitized = rawBase
    .replace(/[^a-z0-9._]+/g, '_')
    .replace(/([._]){2,}/g, '$1')
    .replace(/^[._]+|[._]+$/g, '');

  const core = sanitized.length >= 3 ? sanitized.slice(0, 20) : `${sanitized || 'player'}_ml`;
  const altSep = core.includes('.') ? core.replace(/\./g, '_') : core.replace(/_/g, '.');
  const year2 = String(new Date().getFullYear()).slice(-2);

  const rawPool = [
    `${core}_1`,
    `${core}_7`,
    `${core}_${year2}`,
    `${core}_pro`,
    `${core}.official`,
    `the_${core}`,
    altSep !== core ? `${altSep}_1` : `${core}_99`,
    `${core}_play`,
    `${core}_${Math.floor(10 + Math.random() * 89)}`,
    `${core}_${Math.floor(100 + Math.random() * 899)}`,
  ];

  const validCandidates: string[] = [];
  const seen = new Set<string>();
  for (const item of rawPool) {
    const trimmed = item.slice(0, 30).replace(/[._]+$/g, '');
    const check = validateUsernameFormat(trimmed);
    if (check.valid && !seen.has(check.normalized) && check.normalized !== rawBase) {
      seen.add(check.normalized);
      validCandidates.push(check.normalized);
    }
  }

  if (validCandidates.length === 0) return [];

  const filter: Record<string, any> = {
    $or: [
      { username: { $in: validCandidates } },
      { usernameNormalized: { $in: validCandidates } },
    ],
  };
  if (excludeUserId) {
    filter._id = { $ne: excludeUserId };
  }

  const takenDocs: any[] = await User.find(filter)
    .select('username usernameNormalized')
    .lean();

  const takenSet = new Set<string>();
  for (const doc of takenDocs) {
    if (doc.username) takenSet.add(String(doc.username).toLowerCase());
    if (doc.usernameNormalized) takenSet.add(String(doc.usernameNormalized).toLowerCase());
  }

  const available = validCandidates.filter((c) => !takenSet.has(c));
  return available.slice(0, Math.max(1, limit));
}

