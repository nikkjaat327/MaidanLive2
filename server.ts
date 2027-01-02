import http from 'http';
import path from 'path';
import fs from 'fs';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';

import { connectDatabase, disconnectDatabase, getDatabaseDiagnostics, runDeferredMongoStartupSync } from './server/config/db.ts';
import { getActiveDbEngine } from './server/db/engineState.ts';
import { expressCorsOptionsDelegate } from './server/config/cors.ts';
import { closeSocketServer, initSocketServer } from './server/socket/index.ts';
import authRoutes from './server/routes/authRoutes.ts';
import liveStreamRoutes from './server/routes/liveStreamRoutes.ts';
import scoreRoutes from './server/routes/scoreRoutes.ts';
import entityRoutes from './server/routes/entityRoutes.ts';
import tournamentWorkflowRoutes from './server/routes/tournamentWorkflowRoutes.ts';
import engagementRoutes from './server/routes/engagementRoutes.ts';
import platformOpsRoutes from './server/routes/platformOpsRoutes.ts';
import v1Routes from './server/routes/v1Routes.ts';
import obsBroadcastRoutes from './server/routes/obsBroadcastRoutes.ts';
import broadcastGraphicsRoutes from './server/routes/broadcastGraphicsRoutes.ts';
import graphicsRoutes from './server/modules/graphics/graphics.routes.ts';
import scoreboardTemplateRoutes from './server/routes/scoreboardTemplateRoutes.ts';
import approvalCelebrationRoutes from './server/routes/approvalCelebrationRoutes.ts';
import playerDirectoryRoutes from './server/routes/playerDirectoryRoutes.ts';
import academyGrowthRoutes from './server/routes/academyGrowthRoutes.ts';
import academyRoutes from './server/routes/academyRoutes.ts';
import communityMediaRoutes from './server/routes/communityMediaRoutes.ts';
import communityRoutes from './server/routes/communityRoutes.ts';
import reelRoutes from './server/routes/reelRoutes.ts';
import huddleRoutes from './server/routes/huddleRoutes.ts';
import huddleEcosystemRoutes from './server/routes/huddleEcosystemRoutes.ts';
import socialProfileRoutes from './server/routes/socialProfileRoutes.ts';
import directChatRoutes from './server/routes/directChatRoutes.ts';
import teamOpsRoutes from './server/routes/teamOpsRoutes.ts';
import teamSocialRoutes from './server/routes/teamSocialRoutes.ts';
import socialModerationRoutes from './server/routes/socialModerationRoutes.ts';
import groundChallengeRoutes from './server/routes/groundChallengeRoutes.ts';
import pushRoutes from './server/routes/pushRoutes.ts';
import noteReminderRoutes from './server/routes/noteReminderRoutes.ts';
import { initObsControllerBridge } from './server/services/obsControllerService.ts';
import { initAdScheduleEngine, stopAdScheduleEngine } from './server/services/broadcastAdScheduleService.ts';
import {
  initLowerThirdScheduler,
  stopLowerThirdScheduler,
} from './server/services/lowerThirdOverlayService.ts';
import {
  initHuddleCleanupWorker,
  stopHuddleCleanupWorker,
} from './server/services/huddleCleanupWorker.ts';
import {
  initTeamCleanupWorker,
  stopTeamCleanupWorker,
} from './server/services/teamCleanupWorker.ts';
import { ensureVapidKeysAsync } from './server/utils/webPush.ts';
import {
  initServerTelemetry,
  recordApiMetric,
  stopServerTelemetry,
} from './server/services/serverTelemetry.ts';
import { ALL_GRANULAR_PERMISSIONS, User } from './server/models/User.ts';
import {
  DEFAULT_SPLASH_DURATION_MS,
  DEFAULT_SPLASH_IMAGE_URL,
  getSplashConfig,
  type ResolvedSplashConfig,
} from './server/utils/splashConfig.ts';
import { ensureExistingUsernames } from './server/utils/username.ts';
import { backfillTeamMemberships } from './server/utils/teamMembershipBackfill.ts';
import { normalizeBrokenMediaUrlsMigration } from './server/services/mediaReferenceService.ts';
import { Tournament } from './server/models/Tournament.ts';
import { LiveStream } from './server/models/LiveStream.ts';
import { LiveScore } from './server/models/LiveScore.ts';
import { Team } from './server/models/Team.ts';
import { Reel } from './server/models/Reel.ts';
import { Player } from './server/models/Player.ts';

dotenv.config();

async function ensureEnvSuperAdminIfConfigured(): Promise<void> {
  const email = process.env.BOOTSTRAP_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.BOOTSTRAP_SUPER_ADMIN_PASSWORD?.trim();
  const name = process.env.BOOTSTRAP_SUPER_ADMIN_NAME?.trim() || 'Super Admin';

  if (!email || !password || password.length < 8) return;

  const existingSuperAdmin = await User.countDocuments({ role: 'SUPER_ADMIN' });
  if (existingSuperAdmin > 0) return;

  const existingUser = await User.findOne({ email });
  if (existingUser) return;

  const passwordHash = await bcrypt.hash(password, 12);
  await User.create({
    name,
    email,
    passwordHash,
    role: 'SUPER_ADMIN',
    permissions: {
      manageStreams: true,
      manageScores: true,
      manageTournaments: true,
      manageTeams: true,
      managePlayers: true,
      moderateChat: true,
      manageSponsors: true,
      manageVenues: true,
      declareResults: true,
    },
    granularPermissions: [...ALL_GRANULAR_PERMISSIONS],
    isActive: true,
  });
  console.log(`[Auth] Bootstrapped Super Admin from environment for ${email}`);
}

const STATIC_FILE_EXT_RE =
  /\.(?:js|mjs|css|png|jpg|jpeg|webp|gif|svg|ico|json|woff|woff2|ttf|map|txt|webmanifest|m3u8|ts|mp4)$/i;

const LOCALHOST_HOSTNAMES = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1']);

interface SharePageMetadata {
  title: string;
  description: string;
  canonicalUrl: string;
  imageUrl?: string;
}

function escapeHtmlAttr(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function resolvePublicBaseUrl(req: express.Request): string {
  const configured = (process.env.PUBLIC_APP_URL || process.env.VITE_PUBLIC_APP_URL || '').trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (
        (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
        !LOCALHOST_HOSTNAMES.has(parsed.hostname.toLowerCase())
      ) {
        return parsed.origin.replace(/\/+$/, '');
      }
    } catch {
      // Fall through to request origin
    }
  }
  const rawForwardedProto = String(req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const rawProto = (rawForwardedProto || req.protocol || 'http').toLowerCase();
  const proto = rawProto === 'https' || rawProto === 'http' ? rawProto : 'http';
  const fallbackPort = Number(process.env.PORT) || 3000;
  const rawHost = String(req.get('host') || '').split(',')[0].trim();
  const host = /^[a-zA-Z0-9.-]+(?::\d{1,5})?$/.test(rawHost) ? rawHost : `localhost:${fallbackPort}`;
  return `${proto}://${host}`.replace(/\/+$/, '');
}

async function resolveShareMetadata(
  req: express.Request,
  baseUrl: string
): Promise<SharePageMetadata> {
  const cleanPath = req.path || '/';
  const defaultImage = `${baseUrl}/pwa-512x512.png`;
  const defaults: SharePageMetadata = {
    title: 'MaidanLive — Live Sports Streaming & Real-Time Scoreboards',
    description:
      'Watch live grassroots and tournament sports on MaidanLive with real-time Cricket, Kabaddi, Football, and Volleyball scoreboards.',
    canonicalUrl: `${baseUrl}${cleanPath === '/' ? '' : cleanPath}`,
    imageUrl: defaultImage,
  };

  try {
    const tournamentMatch = cleanPath.match(/^\/tournaments\/([^/]+)$/);
    if (tournamentMatch) {
      const tourId = decodeURIComponent(tournamentMatch[1]);
      const t: any = await Tournament.findById(tourId).catch(() => null);
      if (t) {
        const prizeSummary =
          t.prizes?.first?.amount?.trim() ||
          t.prizes?.first?.label?.trim() ||
          t.prizeMoney?.trim() ||
          '';
        const parts = [
          t.sportType ? `${t.sportType} Tournament` : 'Tournament',
          t.status || '',
          t.location || '',
          prizeSummary ? `Prize: ${prizeSummary}` : '',
        ].filter(Boolean);
        return {
          title: `${t.name} | MaidanLive`,
          description: `${parts.join(' · ')} — Live fixtures, standings, and broadcasts on MaidanLive.`,
          canonicalUrl: `${baseUrl}/tournaments/${encodeURIComponent(tourId)}`,
          imageUrl: t.logoUrl?.trim() || defaultImage,
        };
      }
    }

    const matchRoute = cleanPath.match(/^\/live\/([^/]+)$/);
    if (matchRoute) {
      const streamId = decodeURIComponent(matchRoute[1]);
      const isReplayMode = String(req.query.mode || '').toLowerCase() === 'replay';
      const stream: any = await LiveStream.findById(streamId).catch(() => null);
      if (stream) {
        const score: any = await LiveScore.findOne({ liveStreamId: stream._id || streamId }).catch(
          () => null
        );
        const matchName =
          stream.matchTitle ||
          (stream.teamAName && stream.teamBName
            ? `${stream.teamAName} vs ${stream.teamBName}`
            : stream.teamAName || stream.teamBName || 'Live Sports Match');
        const videoId =
          isReplayMode && stream.replayVideoId ? stream.replayVideoId : stream.youtubeVideoId;
        const thumbImage = videoId
          ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
          : defaultImage;

        let scoreNote = '';
        if (score) {
          if (score.resultStatus && score.resultStatus !== 'NOT_DECLARED') {
            scoreNote = score.resultDescription || score.winnerTeamName || '';
          } else if (stream.teamAName && stream.teamBName) {
            scoreNote = `${stream.teamAName} ${score.teamAScore ?? 0} - ${score.teamBScore ?? 0} ${stream.teamBName}`;
          }
        }
        const prefix = isReplayMode && stream.replayPublished ? 'Full Replay' : stream.status || 'Live';
        const descParts = [
          stream.gameName || 'Sports',
          stream.tournamentName || '',
          scoreNote,
          stream.location || '',
        ].filter(Boolean);

        return {
          title: `${matchName} (${prefix}) | MaidanLive`,
          description: `${descParts.join(' · ')} on MaidanLive.`,
          canonicalUrl: `${baseUrl}/live/${encodeURIComponent(streamId)}${isReplayMode ? '?mode=replay' : ''}`,
          imageUrl: thumbImage,
        };
      }
    }

    const teamMatch = cleanPath.match(/^\/teams\/([^/]+)$/);
    if (teamMatch) {
      const teamId = decodeURIComponent(teamMatch[1]);
      const team: any = await Team.findById(teamId).catch(() => null);
      if (team && team.status !== 'DELETED') {
        const squadCount = await Player.countDocuments({ teamId: team._id || teamId }).catch(() => 0);
        const parts = [
          team.sportType ? `${team.sportType} Squad` : 'Team Squad',
          team.city || '',
          team.captainName ? `Captain: ${team.captainName}` : '',
          squadCount > 0 ? `${squadCount} Players` : '',
        ].filter(Boolean);
        return {
          title: `${team.name} | MaidanLive`,
          description: `${parts.join(' · ')} — Squad profile, fixtures, and live broadcasts on MaidanLive.`,
          canonicalUrl: `${baseUrl}/teams/${encodeURIComponent(teamId)}`,
          imageUrl: team.logoUrl?.trim() || defaultImage,
        };
      }
    }

    const playerMatch = cleanPath.match(/^\/players\/([^/]+)$/);
    if (playerMatch) {
      const playerId = decodeURIComponent(playerMatch[1]);
      const player: any = await Player.findById(playerId)
        .select('name sportType role jerseyNumber teamId avatarUrl')
        .catch(() => null);
      if (player) {
        let teamName = '';
        if (player.teamId) {
          const team: any = await Team.findById(player.teamId).catch(() => null);
          if (team?.name) teamName = team.name;
        }
        const parts = [
          player.sportType || 'Player',
          player.role || '',
          player.jerseyNumber !== null && player.jerseyNumber !== undefined
            ? `#${player.jerseyNumber}`
            : '',
          teamName,
        ].filter(Boolean);
        return {
          title: `${player.name} | MaidanLive`,
          description: `${parts.join(' · ')} — Official career stats and match history on MaidanLive.`,
          canonicalUrl: `${baseUrl}/players/${encodeURIComponent(playerId)}`,
          imageUrl: player.avatarUrl?.trim() || defaultImage,
        };
      }
    }

    const staticSections: Record<string, { title: string; description: string }> = {
      '/tournaments': {
        title: 'Tournaments | MaidanLive',
        description:
          'Explore active, upcoming, and completed grassroots sports tournaments on MaidanLive.',
      },
      '/replays': {
        title: 'Verified Match Replays | MaidanLive',
        description:
          'Watch full-match grassroots sports replays with preserved scoreboards and highlights on MaidanLive.',
      },
      '/teams': {
        title: 'Teams & Squads | MaidanLive',
        description: 'Browse registered teams, official squads, and match records on MaidanLive.',
      },
      '/players': {
        title: 'Players | MaidanLive',
        description: 'Discover grassroots athletes, verified stats, and MVP honours on MaidanLive.',
      },
      '/leaderboards': {
        title: 'Tournament Leaderboards | MaidanLive',
        description:
          'Top runs, wickets, raid points, tackle points, goals, and MVPs across MaidanLive.',
      },
      '/calendar': {
        title: 'Match Calendar & Schedule | MaidanLive',
        description: 'View upcoming fixtures, live matches, and tournament schedules on MaidanLive.',
      },
    };
    const reelMatch = cleanPath.match(/^\/reels\/([^/]+)$/);
    if (reelMatch) {
      const reelId = decodeURIComponent(reelMatch[1]);
      const r: any = await Reel.findById(reelId).catch(() => null);
      if (r && !r.isDeleted && !r.isHidden) {
        return {
          title: r.caption ? `${String(r.caption).slice(0, 70)} | MaidanLive Reels` : 'Sports Reel | MaidanLive',
          description: r.sportType
            ? `${r.sportType} Reel on MaidanLive — Watch vertical sports action.`
            : 'Watch vertical sports action on MaidanLive Reels.',
          canonicalUrl: `${baseUrl}/reels/${encodeURIComponent(reelId)}`,
          imageUrl: r.thumbnailUrl?.trim() || defaultImage,
        };
      }
    }

    const staticMeta = staticSections[cleanPath];
    if (staticMeta) {
      return {
        ...staticMeta,
        canonicalUrl: `${baseUrl}${cleanPath}`,
        imageUrl: defaultImage,
      };
    }
  } catch {
    // Non-blocking fallback to default metadata
  }

  return defaults;
}

function injectSplashConfigIntoHtml(rawHtml: string, splash?: ResolvedSplashConfig | null): string {
  if (!splash) return rawHtml;
  const imageUrl = splash.imageUrl || '';
  const durationMs = Number.isFinite(splash.durationMs)
    ? splash.durationMs
    : DEFAULT_SPLASH_DURATION_MS;
  const payloadJson = JSON.stringify({
    imageUrl,
    effectiveImageUrl: imageUrl || DEFAULT_SPLASH_IMAGE_URL,
    durationMs,
  }).replace(/</g, '\\u003c');

  let html = rawHtml;
  if (imageUrl) {
    const safeSplashAttr = escapeHtmlAttr(imageUrl);
    html = html.replace(
      /<link\s+rel=["']preload["']\s+as=["']image["']\s+href=["']\/splash-players\.webp["'][^>]*>/i,
      () => `<link rel="preload" as="image" href="${safeSplashAttr}" fetchpriority="high" />`
    );
    html = html.replace(
      /background-image:\s*url\(['"]\/splash-players-bg\.webp['"]\);/i,
      () => `background-image: url('${safeSplashAttr.replace(/'/g, '%27')}');`
    );
    html = html.replace(
      /<source\s+srcset=["']\/splash-players\.webp["']\s+type=["']image\/webp["']\s*\/?>/i,
      ''
    );
    html = html.replace(
      /(<img[^>]*class=["']ml-boot-hero-img["'][^>]*src=["'])[^"']*(["'][^>]*>)/i,
      (_match, p1: string, p2: string) => `${p1}${safeSplashAttr}${p2}`
    );
  }
  const scriptTag = `<script>window.__ML_SPLASH_CONFIG__=${payloadJson};</script>`;
  return html.replace('</head>', `    ${scriptTag}\n  </head>`);
}

function injectMetaIntoHtml(
  rawHtml: string,
  meta: SharePageMetadata,
  splash?: ResolvedSplashConfig | null
): string {
  const safeTitle = escapeHtmlText(meta.title);
  const safeAttrTitle = escapeHtmlAttr(meta.title);
  const safeDesc = escapeHtmlAttr(meta.description);
  const safeUrl = escapeHtmlAttr(meta.canonicalUrl);
  const safeImg = escapeHtmlAttr(meta.imageUrl || '');

  let html = rawHtml;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  html = html.replace(
    /<meta\s+name=["']description["'][^>]*>/i,
    `<meta name="description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta\s+property=["']og:title["'][^>]*>/i,
    `<meta property="og:title" content="${safeAttrTitle}" />`
  );
  html = html.replace(
    /<meta\s+property=["']og:description["'][^>]*>/i,
    `<meta property="og:description" content="${safeDesc}" />`
  );

  const extraTags = [
    `<link rel="canonical" href="${safeUrl}" />`,
    `<meta property="og:site_name" content="MaidanLive" />`,
    `<meta property="og:url" content="${safeUrl}" />`,
    safeImg ? `<meta property="og:image" content="${safeImg}" />` : '',
    `<meta name="twitter:title" content="${safeAttrTitle}" />`,
    `<meta name="twitter:description" content="${safeDesc}" />`,
    safeImg ? `<meta name="twitter:image" content="${safeImg}" />` : '',
  ]
    .filter(Boolean)
    .join('\n    ');

  const withMeta = html.replace('</head>', `    ${extraTags}\n  </head>`);
  return injectSplashConfigIntoHtml(withMeta, splash);
}

async function startServer() {
  let dbInfo: { uri: string; mode: 'mongodb' | 'sqlite'; sqlitePath: string } = {
    uri: '',
    mode: 'sqlite',
    sqlitePath: '',
  };
  const dbReadyPromise = (async () => {
    dbInfo = await connectDatabase({ deferPostConnectSync: true });
    await ensureEnvSuperAdminIfConfigured().catch((err) => {
      console.warn('[Auth] Super admin bootstrap warning:', err);
    });
    return dbInfo;
  })();
  dbReadyPromise.catch((err) => {
    console.error('[MaidanLive] Database startup error:', err);
  });

  const app = express();
  app.set('trust proxy', 2);
  const httpServer = http.createServer(app);
  // Keep long-lived WebSocket / reverse-proxy keepalive connections open well past proxy idle windows
  httpServer.keepAliveTimeout = 65_000;
  httpServer.headersTimeout = 66_000;
  httpServer.requestTimeout = 0;
  httpServer.on('error', (err: NodeJS.ErrnoException) => {
    console.error('[MaidanLive] HTTP server error:', err?.message || err);
    if (err?.code === 'EADDRINUSE' || err?.code === 'EACCES') {
      process.exit(1);
    }
  });
  initObsControllerBridge();
  initSocketServer(httpServer);
  initServerTelemetry();
  void ensureVapidKeysAsync().catch(() => {});

  if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET?.trim()) {
    console.warn('[Auth] WARNING: JWT_SECRET is not set in production — active tokens will reset on server restart.');
  }

  app.use(
    compression({
      threshold: 1024,
      filter: (req, res) => {
        if (req.headers['x-no-compression']) return false;
        const accept = String(req.headers.accept || '');
        if (accept.includes('text/event-stream')) return false;
        return compression.filter(req, res);
      },
    })
  );
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      frameguard: false,
    })
  );
  app.use(cors(expressCorsOptionsDelegate));
  app.use(express.json({ limit: '4mb' }));
  app.use(cookieParser());

  // Never allow proxies or browsers to serve stale live match scores or overlay state
  app.use('/api/live', (req, res, next) => {
    if (
      req.method === 'GET' &&
      /\/(?:score(?:\/history|\/result)?|detail|overlay)(?:$|\?)/.test(req.path)
    ) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
    next();
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many authentication requests. Please wait a few minutes.' },
  });

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) =>
      req.method === 'GET' ||
      req.method === 'HEAD' ||
      req.method === 'OPTIONS' ||
      req.path === '/health' ||
      req.path === '/viewers/track' ||
      /^\/obs\/matches\/[^/]+\/preview$/.test(req.path) ||
      /^\/obs\/camera-connect\/[^/]+\/heartbeat$/.test(req.path),
    message: { message: 'Too many API requests. Please wait a moment and try again.' },
  });

  const usernameCheckLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many username checks. Please pause a moment.' },
  });

  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/social/firebase', authLimiter);
  app.use('/api/auth/register', authLimiter);
  app.use('/api/auth/register/verify-email', authLimiter);
  app.use('/api/auth/register/verify-mobile', authLimiter);
  app.use('/api/auth/register/resend-email', authLimiter);
  app.use('/api/auth/register/resend-mobile', authLimiter);
  app.use('/api/auth/register/pending-status', authLimiter);
  app.use('/api/auth/register/cancel', authLimiter);
  app.use('/api/auth/username-availability', usernameCheckLimiter);
  app.use('/api/auth/admin/bootstrap', authLimiter);
  app.use('/api/auth/admin/login', authLimiter);
  app.use('/api/auth/refresh', authLimiter);
  app.use('/api/auth/forgot-password', authLimiter);
  app.use('/api/auth/reset-password', authLimiter);
  app.use('/api', apiLimiter);
  app.use('/api', (req, res, next) => {
    if (req.path === '/health' && req.query.lite === '1') {
      next();
      return;
    }
    const startNs = process.hrtime.bigint();
    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - startNs) / 1_000_000;
      recordApiMetric(durationMs, res.statusCode);
    });
    next();
  });

  let cachedHealthDiag: { at: number; value: ReturnType<typeof getDatabaseDiagnostics> | null } = {
    at: 0,
    value: null,
  };
  const readEnvAssets = () => {
    const pick = (viteKey: string, plainKey: string) =>
      (process.env[viteKey] || process.env[plainKey] || '').trim();
    return {
      brandLogo: pick('VITE_BRAND_LOGO_URL', 'BRAND_LOGO_URL'),
      brandLogoWhite: pick('VITE_BRAND_LOGO_WHITE_URL', 'BRAND_LOGO_WHITE_URL'),
      brandLogoHorizontal: pick('VITE_BRAND_LOGO_HORIZONTAL_URL', 'BRAND_LOGO_HORIZONTAL_URL'),
      favicon: pick('VITE_FAVICON_URL', 'FAVICON_URL'),
      faviconIco: pick('VITE_FAVICON_ICO_URL', 'FAVICON_ICO_URL'),
      favicon32: pick('VITE_FAVICON_32_URL', 'FAVICON_32_URL'),
      favicon64: pick('VITE_FAVICON_64_URL', 'FAVICON_64_URL'),
      appleTouchIcon: pick('VITE_APPLE_TOUCH_ICON_URL', 'APPLE_TOUCH_ICON_URL'),
      pwaIcon192: pick('VITE_PWA_ICON_192_URL', 'PWA_ICON_192_URL'),
      pwaIcon512: pick('VITE_PWA_ICON_512_URL', 'PWA_ICON_512_URL'),
      pwaIconMaskable512: pick('VITE_PWA_ICON_MASKABLE_512_URL', 'PWA_ICON_MASKABLE_512_URL'),
      appIcon: pick('VITE_APP_ICON_URL', 'APP_ICON_URL'),
      splash: pick('VITE_SPLASH_URL', 'SPLASH_URL'),
      splashLight: pick('VITE_SPLASH_LIGHT_URL', 'SPLASH_LIGHT_URL'),
      placeholderTeam: pick('VITE_PLACEHOLDER_TEAM_URL', 'PLACEHOLDER_TEAM_URL'),
      placeholderPlayer: pick('VITE_PLACEHOLDER_PLAYER_URL', 'PLACEHOLDER_PLAYER_URL'),
      placeholderTournament: pick('VITE_PLACEHOLDER_TOURNAMENT_URL', 'PLACEHOLDER_TOURNAMENT_URL'),
      placeholderVideo: pick('VITE_PLACEHOLDER_VIDEO_URL', 'PLACEHOLDER_VIDEO_URL'),
      emptyMatches: pick('VITE_EMPTY_MATCHES_URL', 'EMPTY_MATCHES_URL'),
      emptyTeams: pick('VITE_EMPTY_TEAMS_URL', 'EMPTY_TEAMS_URL'),
      emptyTournaments: pick('VITE_EMPTY_TOURNAMENTS_URL', 'EMPTY_TOURNAMENTS_URL'),
      emptyInternet: pick('VITE_EMPTY_INTERNET_URL', 'EMPTY_INTERNET_URL'),
      heroBanner: pick('VITE_HERO_BANNER_URL', 'HERO_BANNER_URL'),
      emptyArena: pick('VITE_EMPTY_ARENA_IMAGE_URL', 'EMPTY_ARENA_IMAGE_URL'),
      cricketSportIcon: pick('VITE_SPORT_CRICKET_ICON_URL', 'SPORT_CRICKET_ICON_URL'),
      kabaddiSportIcon: pick('VITE_SPORT_KABADDI_ICON_URL', 'SPORT_KABADDI_ICON_URL'),
      volleyballSportIcon: pick('VITE_SPORT_VOLLEYBALL_ICON_URL', 'SPORT_VOLLEYBALL_ICON_URL'),
      footballSportIcon: pick('VITE_SPORT_FOOTBALL_ICON_URL', 'SPORT_FOOTBALL_ICON_URL'),
    };
  };

  app.get('/api/health', async (req, res) => {
    const envAssets = readEnvAssets();
    const brandLogoUrl = envAssets.brandLogo;
    const currentDbMode = getActiveDbEngine();
    const splashConfig = await getSplashConfig().catch(() => null);
    if (req.query.lite === '1') {
      res.json({
        ok: true,
        dbMode: currentDbMode,
        brandLogoUrl,
        envAssets,
        splashConfig: splashConfig
          ? {
              imageUrl: splashConfig.imageUrl,
              effectiveImageUrl: splashConfig.effectiveImageUrl,
              durationMs: splashConfig.durationMs,
            }
          : undefined,
        timestamp: new Date().toISOString(),
      });
      return;
    }
    const now = Date.now();
    if (!cachedHealthDiag.value || now - cachedHealthDiag.at > 5000) {
      try {
        cachedHealthDiag = { at: now, value: getDatabaseDiagnostics() };
      } catch {
        cachedHealthDiag = { at: now, value: null };
      }
    }
    res.json({
      ok: true,
      dbMode: cachedHealthDiag.value?.engine || currentDbMode,
      brandLogoUrl,
      envAssets,
      splashConfig: splashConfig
        ? {
            imageUrl: splashConfig.imageUrl,
            effectiveImageUrl: splashConfig.effectiveImageUrl,
            durationMs: splashConfig.durationMs,
          }
        : undefined,
      diagnostics: cachedHealthDiag.value,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api', async (_req, _res, next) => {
    await dbReadyPromise;
    next();
  });

  app.use('/api/v1', v1Routes);
  app.use('/api/auth', authRoutes);
  app.use('/api/live', liveStreamRoutes);
  app.use('/api/live', scoreRoutes);
  app.use('/api', teamOpsRoutes);
  app.use('/api', teamSocialRoutes);
  app.use('/api', entityRoutes);
  app.use('/api', tournamentWorkflowRoutes);
  app.use('/api', engagementRoutes);
  app.use('/api', platformOpsRoutes);
  app.use('/api/obs/graphics', broadcastGraphicsRoutes);
  app.use('/api/graphics', graphicsRoutes);
  app.use('/api/obs/scoreboard-templates', scoreboardTemplateRoutes);
  app.use('/api/obs', obsBroadcastRoutes);
  app.use('/api', approvalCelebrationRoutes);
  app.use('/api', playerDirectoryRoutes);
  app.use('/api', academyGrowthRoutes);
  app.use('/api', academyRoutes);
  app.use('/api', communityMediaRoutes);
  app.use('/api', communityRoutes);
  app.use('/api', reelRoutes);
  app.use('/api', huddleEcosystemRoutes);
  app.use('/api', huddleRoutes);
  app.use('/api', socialProfileRoutes);
  app.use('/api', directChatRoutes);
  app.use('/api', socialModerationRoutes);
  app.use('/api', groundChallengeRoutes);
  app.use('/api', pushRoutes);
  app.use('/api', noteReminderRoutes);

  // API 404 handler (never return index.html for unknown /api routes)
  app.use('/api', (_req, res) => {
    res.status(404).json({ message: 'API endpoint not found.' });
  });

  // Global error handler for unexpected DB/Mongoose errors
  app.use((err: any, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (
      err?.name === 'MongooseError' ||
      err?.name === 'MongoNetworkError' ||
      err?.message?.includes('buffering timed out')
    ) {
      console.warn('[MaidanLive] Database offline — returning 503 unavailable');
      return res.status(503).json({
        message: 'Service temporarily unavailable (database offline).',
        error: 'Service temporarily unavailable (database offline)',
      });
    }
    next(err);
  });

  const distDir = path.resolve(process.cwd(), 'dist');
  const distIndex = path.join(distDir, 'index.html');
  const isDevScript = process.env.npm_lifecycle_event === 'dev';
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (process.env.NODE_ENV !== 'development' && !isDevScript && fs.existsSync(distIndex));

  let viteServerPromise: Promise<any> | null = null;
  if (!isProd) {
    let cachedVite: any = null;
    viteServerPromise = (async () => {
      const { createServer: createViteServer } = await import('vite');
      const instance = await createViteServer({
        server: {
          middlewareMode: true,
          ws: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
        },
        appType: 'spa',
      });
      cachedVite = instance;
      return instance;
    })();
    viteServerPromise.catch((err) => {
      console.error('[MaidanLive] Vite dev middleware initialization error:', err);
    });

    app.use(async (req, res, next) => {
      const accept = String(req.headers.accept || '');
      const wantsHtml =
        accept.includes('text/html') || accept === '' || accept === '*/*' || accept.includes('*/*');
      if (
        req.method !== 'GET' ||
        req.path.startsWith('/api') ||
        req.path.startsWith('/assets/') ||
        req.path.startsWith('/@') ||
        req.path.startsWith('/src/') ||
        req.path.startsWith('/node_modules/') ||
        req.path.includes('.') ||
        STATIC_FILE_EXT_RE.test(req.path) ||
        !wantsHtml
      ) {
        next();
        return;
      }
      try {
        const vite = cachedVite || (await viteServerPromise!);
        const indexPath = path.resolve(process.cwd(), 'index.html');
        const template = fs.readFileSync(indexPath, 'utf8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, template);
        const baseUrl = resolvePublicBaseUrl(req);
        const [meta, splashConfig] = await Promise.all([
          Promise.race([
            dbReadyPromise.then(() => resolveShareMetadata(req, baseUrl)),
            new Promise<SharePageMetadata>((resolve) =>
              setTimeout(
                () =>
                  resolve({
                    title: 'MaidanLive — Live Sports Streaming & Real-Time Scoreboards',
                    description:
                      'Watch live grassroots and tournament sports on MaidanLive with real-time Cricket, Kabaddi, Football, and Volleyball scoreboards.',
                    canonicalUrl: `${baseUrl}${req.path === '/' ? '' : req.path}`,
                    imageUrl: `${baseUrl}/pwa-512x512.png`,
                  }),
                1500
              )
            ),
          ]),
          Promise.race([
            dbReadyPromise.then(() => getSplashConfig()),
            new Promise<ResolvedSplashConfig | null>((resolve) => setTimeout(() => resolve(null), 3000)),
          ]).catch(() => null),
        ]);
        res
          .status(200)
          .set({
            'Content-Type': 'text/html',
            'Cache-Control': 'no-cache, no-store, must-revalidate, proxy-revalidate',
            Pragma: 'no-cache',
            Expires: '0',
          })
          .end(injectMetaIntoHtml(transformed, meta, splashConfig));
      } catch (err) {
        try {
          const vite = cachedVite;
          vite?.ssrFixStacktrace(err as Error);
        } catch {
          // ignore
        }
        next();
      }
    });

    app.use(async (req, res, next) => {
      try {
        const vite = cachedVite || (await viteServerPromise!);
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    // 1. Immutable 1-year cache for Vite hashed /assets/* and strict 404 on missing files
    const assetsDir = path.join(distDir, 'assets');
    app.use(
      '/assets',
      express.static(assetsDir, {
        maxAge: '1y',
        immutable: true,
        fallthrough: false,
      })
    );
    app.use('/assets', (_err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      res.status(404).send('Asset not found.');
    });

    // 2. Service worker & manifest must NEVER be cached stale
    app.get(['/sw.js', '/registerSW.js', '/push-sw.js'], (req, res) => {
      const target = path.join(distDir, req.path.replace(/^\/+/, ''));
      if (!fs.existsSync(target)) {
        res.status(404).send('Service worker not found.');
        return;
      }
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.type('application/javascript');
      res.sendFile(target);
    });

    // 3. Other built static files in dist/
    app.use(
      express.static(distDir, {
        index: false,
        setHeaders(res, filePath) {
          if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          } else if (filePath.endsWith('manifest.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json');
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );

    const cachedDistHtml = fs.existsSync(distIndex) ? fs.readFileSync(distIndex, 'utf8') : null;

    // 4. Strictly 404 missing static extensions or /assets/* (never return index.html)
    app.get('*', async (req, res) => {
      if (req.path.startsWith('/assets/') || STATIC_FILE_EXT_RE.test(req.path)) {
        res.status(404).send('Static resource not found.');
        return;
      }
      if (cachedDistHtml) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        try {
          const baseUrl = resolvePublicBaseUrl(req);
          const [meta, splashConfig] = await Promise.all([
            resolveShareMetadata(req, baseUrl),
            getSplashConfig().catch(() => null),
          ]);
          res.type('text/html').send(injectMetaIntoHtml(cachedDistHtml, meta, splashConfig));
        } catch {
          res.type('text/html').send(cachedDistHtml);
        }
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const cliPortIdx = process.argv.findIndex((a) => a === '--port' || a.startsWith('--port='));
  let cliPort = 0;
  if (cliPortIdx !== -1) {
    const raw = process.argv[cliPortIdx].startsWith('--port=')
      ? process.argv[cliPortIdx].split('=')[1]
      : process.argv[cliPortIdx + 1];
    const parsed = Number(raw);
    if (Number.isInteger(parsed) && parsed > 0 && parsed <= 65535) cliPort = parsed;
  }
  const PORT = cliPort || Number(process.env.PORT) || 3000;
  await new Promise<void>((resolve, reject) => {
    const onListenError = (err: Error) => {
      httpServer.off('error', onListenError);
      reject(err);
    };
    httpServer.once('error', onListenError);
    httpServer.listen(PORT, '0.0.0.0', () => {
      httpServer.off('error', onListenError);
      console.log(
        `[MaidanLive] Server listening on http://0.0.0.0:${PORT} (${isProd ? 'production' : 'development'}, db=${getActiveDbEngine()})`
      );
      resolve();
    });
  });

  // Run heavy startup normalization, backfills, and background workers sequentially after port is ready
  const deferredBootTimer = setTimeout(() => {
    void (async () => {
      try {
        const resolvedDb = await dbReadyPromise;
        if (resolvedDb.mode === 'mongodb') {
          await runDeferredMongoStartupSync();
        }
        await ensureExistingUsernames().catch((err) => {
          console.warn('[Auth] Username backfill warning:', err);
        });
        await backfillTeamMemberships().catch((err) => {
          console.warn('[TeamMembership] Backfill warning:', err);
        });
        await normalizeBrokenMediaUrlsMigration()
          .then((res) => {
            if (res.normalizedCount > 0 || res.clearedInvalidCount > 0) {
              console.log(
                `[MediaMigration] Normalized ${res.normalizedCount} URLs (${res.clearedInvalidCount} expired temporary URLs cleared).`
              );
            }
          })
          .catch((err) => {
            console.warn('[MediaMigration] Non-fatal media URL sweep warning:', err);
          });
        await initAdScheduleEngine().catch((err) => {
          console.warn('[AdSchedule] Engine init warning:', err);
        });
        initLowerThirdScheduler();
        initHuddleCleanupWorker();
        initTeamCleanupWorker();
      } catch (err) {
        console.warn('[MaidanLive] Post-listen background init warning:', err);
      }
    })();
  }, 1500);
  deferredBootTimer.unref?.();

  let lastMemoryWarnAt = 0;
  const memoryWatchTimer = setInterval(() => {
    const rssMb = Math.round(process.memoryUsage().rss / (1024 * 1024));
    const now = Date.now();
    if (rssMb >= 600 && now - lastMemoryWarnAt > 5 * 60_000) {
      lastMemoryWarnAt = now;
      console.warn(`[Memory] High RSS usage detected: ${rssMb} MB`);
    }
  }, 60_000);
  memoryWatchTimer.unref?.();

  let shuttingDown = false;
  const shutdown = async () => {
    if (shuttingDown) return;
    shuttingDown = true;
    clearTimeout(deferredBootTimer);
    clearInterval(memoryWatchTimer);
    stopServerTelemetry();
    stopAdScheduleEngine();
    stopLowerThirdScheduler();
    stopHuddleCleanupWorker();
    stopTeamCleanupWorker();
    await closeSocketServer();
    if (viteServerPromise) {
      await viteServerPromise.then((v) => v?.close?.()).catch(() => {});
    }
    await new Promise<void>((resolve) => {
      try {
        httpServer.close(() => resolve());
      } catch {
        resolve();
      }
    });
    await disconnectDatabase();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

process.on('unhandledRejection', (reason) => {
  console.error('[MaidanLive] Unhandled promise rejection (kept alive):', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[MaidanLive] Uncaught exception:', err);
});

startServer().catch((err) => {
  console.error('[MaidanLive] Fatal startup error:', err);
  process.exit(1);
});
