import logoMarkImg from '../../assets/branding/logo.png';
import logoWhiteImg from '../../assets/branding/logo-white.png';
import logoHorizontalImg from '../../assets/branding/logo-horizontal.png';

import teamPlaceholderImg from '../../assets/placeholders/team-placeholder.png';
import playerPlaceholderImg from '../../assets/placeholders/player-placeholder.png';
import tournamentPlaceholderImg from '../../assets/placeholders/tournament-placeholder.png';
import videoPlaceholderImg from '../../assets/placeholders/video-placeholder.png';

import noMatchesSvg from '../../assets/empty-states/no-matches.svg';
import noTeamsSvg from '../../assets/empty-states/no-teams.svg';
import noTournamentsSvg from '../../assets/empty-states/no-tournaments.svg';
import noInternetSvg from '../../assets/empty-states/no-internet.svg';

import stadiumFloodlightHeroImg from '../assets/images/stadium_floodlight_hero_1795011087164.jpg';
import arenaTurfEmptyImg from '../assets/images/arena_turf_empty_1795011087551.jpg';

import appIconImg from '../../assets/app-icons/icon.png';
import splashImg from '../../assets/splash/splash.png';
import splashLightImg from '../../assets/splash/splash-light.png';

export const BRAND_COLORS = {
  orange: '#F47719',
  navy: '#111827',
} as const;

export const BRAND_ASSETS = {
  logo: logoMarkImg,
  logoWhite: logoWhiteImg,
  logoHorizontal: logoHorizontalImg,
} as const;

export const PLACEHOLDER_ASSETS = {
  team: teamPlaceholderImg,
  player: playerPlaceholderImg,
  tournament: tournamentPlaceholderImg,
  video: videoPlaceholderImg,
} as const;

export type PlaceholderVariant = keyof typeof PLACEHOLDER_ASSETS;

export const EMPTY_STATE_ASSETS = {
  matches: noMatchesSvg,
  teams: noTeamsSvg,
  tournaments: noTournamentsSvg,
  internet: noInternetSvg,
} as const;

export type EmptyStateIllustration = keyof typeof EMPTY_STATE_ASSETS;

export const BACKDROP_ASSETS = {
  heroBanner: stadiumFloodlightHeroImg,
  emptyArena: arenaTurfEmptyImg,
} as const;

export const SPORT_SHORTCUT_ICON_ASSETS = {
  cricket:
    'https://res.cloudinary.com/dbexuvouv/image/upload/v1797422225/maidanlive/sportsLogo/Glossy_3D_Cricket_Icon_pbrk0d.png',
  kabaddi:
    'https://res.cloudinary.com/dbexuvouv/image/upload/v1797422224/maidanlive/sportsLogo/Dynamic_Kabaddi_Clash_Icon_jwsufl.png',
  volleyball:
    'https://res.cloudinary.com/dbexuvouv/image/upload/v1797422223/maidanlive/sportsLogo/Glossy_Volleyball_App_Icon_o4j8he.png',
  football:
    'https://res.cloudinary.com/dbexuvouv/image/upload/v1797422222/maidanlive/sportsLogo/Glossy_3D_Soccer_Goal_Icon_pg6ntj.png',
} as const;

export interface EnvAssetOverrides {
  brandLogo?: string;
  brandLogoWhite?: string;
  brandLogoHorizontal?: string;
  favicon?: string;
  faviconIco?: string;
  favicon32?: string;
  favicon64?: string;
  appleTouchIcon?: string;
  pwaIcon192?: string;
  pwaIcon512?: string;
  pwaIconMaskable512?: string;
  appIcon?: string;
  splash?: string;
  splashLight?: string;
  placeholderTeam?: string;
  placeholderPlayer?: string;
  placeholderTournament?: string;
  placeholderVideo?: string;
  emptyMatches?: string;
  emptyTeams?: string;
  emptyTournaments?: string;
  emptyInternet?: string;
  heroBanner?: string;
  emptyArena?: string;
  cricketSportIcon?: string;
  kabaddiSportIcon?: string;
  volleyballSportIcon?: string;
  footballSportIcon?: string;
}

export interface ResolvedEnvAssets {
  brandAssets: {
    logo: string;
    logoWhite: string;
    logoHorizontal: string;
    hasEnvLogo: boolean;
    hasEnvWhiteLogo: boolean;
    hasEnvHorizontalLogo: boolean;
  };
  placeholderAssets: {
    team: string;
    player: string;
    tournament: string;
    video: string;
  };
  emptyStateAssets: {
    matches: string;
    teams: string;
    tournaments: string;
    internet: string;
  };
  icons: {
    favicon: string;
    faviconIco: string;
    favicon32: string;
    favicon64: string;
    appleTouchIcon: string;
    pwaIcon192: string;
    pwaIcon512: string;
    pwaIconMaskable512: string;
    appIcon: string;
    splash: string;
    splashLight: string;
  };
  backdrops: {
    heroBanner: string;
    emptyArena: string;
  };
  sportShortcutIcons: {
    Cricket: string;
    Kabaddi: string;
    Volleyball: string;
    Football: string;
  };
  rawOverrides: EnvAssetOverrides;
}

export function sanitizeEnvAssetUrl(val: unknown): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim().slice(0, 500);
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/')) {
    return trimmed;
  }
  return '';
}

function readStaticEnvValue(viteVal: unknown, viteKey: string, plainKey: string): string {
  const fromVite = sanitizeEnvAssetUrl(viteVal);
  if (fromVite) return fromVite;

  if (typeof process !== 'undefined' && process.env) {
    return sanitizeEnvAssetUrl(process.env[viteKey] || process.env[plainKey]);
  }
  return '';
}

const hasMetaEnv = typeof import.meta !== 'undefined' && Boolean(import.meta.env);

export function readClientEnvAssetOverrides(): EnvAssetOverrides {
  return {
    brandLogo: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_BRAND_LOGO_URL : undefined,
      'VITE_BRAND_LOGO_URL',
      'BRAND_LOGO_URL'
    ),
    brandLogoWhite: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_BRAND_LOGO_WHITE_URL : undefined,
      'VITE_BRAND_LOGO_WHITE_URL',
      'BRAND_LOGO_WHITE_URL'
    ),
    brandLogoHorizontal: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_BRAND_LOGO_HORIZONTAL_URL : undefined,
      'VITE_BRAND_LOGO_HORIZONTAL_URL',
      'BRAND_LOGO_HORIZONTAL_URL'
    ),
    favicon: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_FAVICON_URL : undefined,
      'VITE_FAVICON_URL',
      'FAVICON_URL'
    ),
    faviconIco: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_FAVICON_ICO_URL : undefined,
      'VITE_FAVICON_ICO_URL',
      'FAVICON_ICO_URL'
    ),
    favicon32: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_FAVICON_32_URL : undefined,
      'VITE_FAVICON_32_URL',
      'FAVICON_32_URL'
    ),
    favicon64: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_FAVICON_64_URL : undefined,
      'VITE_FAVICON_64_URL',
      'FAVICON_64_URL'
    ),
    appleTouchIcon: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_APPLE_TOUCH_ICON_URL : undefined,
      'VITE_APPLE_TOUCH_ICON_URL',
      'APPLE_TOUCH_ICON_URL'
    ),
    pwaIcon192: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_PWA_ICON_192_URL : undefined,
      'VITE_PWA_ICON_192_URL',
      'PWA_ICON_192_URL'
    ),
    pwaIcon512: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_PWA_ICON_512_URL : undefined,
      'VITE_PWA_ICON_512_URL',
      'PWA_ICON_512_URL'
    ),
    pwaIconMaskable512: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_PWA_ICON_MASKABLE_512_URL : undefined,
      'VITE_PWA_ICON_MASKABLE_512_URL',
      'PWA_ICON_MASKABLE_512_URL'
    ),
    appIcon: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_APP_ICON_URL : undefined,
      'VITE_APP_ICON_URL',
      'APP_ICON_URL'
    ),
    splash: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_SPLASH_URL : undefined,
      'VITE_SPLASH_URL',
      'SPLASH_URL'
    ),
    splashLight: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_SPLASH_LIGHT_URL : undefined,
      'VITE_SPLASH_LIGHT_URL',
      'SPLASH_LIGHT_URL'
    ),
    placeholderTeam: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_PLACEHOLDER_TEAM_URL : undefined,
      'VITE_PLACEHOLDER_TEAM_URL',
      'PLACEHOLDER_TEAM_URL'
    ),
    placeholderPlayer: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_PLACEHOLDER_PLAYER_URL : undefined,
      'VITE_PLACEHOLDER_PLAYER_URL',
      'PLACEHOLDER_PLAYER_URL'
    ),
    placeholderTournament: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_PLACEHOLDER_TOURNAMENT_URL : undefined,
      'VITE_PLACEHOLDER_TOURNAMENT_URL',
      'PLACEHOLDER_TOURNAMENT_URL'
    ),
    placeholderVideo: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_PLACEHOLDER_VIDEO_URL : undefined,
      'VITE_PLACEHOLDER_VIDEO_URL',
      'PLACEHOLDER_VIDEO_URL'
    ),
    emptyMatches: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_EMPTY_MATCHES_URL : undefined,
      'VITE_EMPTY_MATCHES_URL',
      'EMPTY_MATCHES_URL'
    ),
    emptyTeams: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_EMPTY_TEAMS_URL : undefined,
      'VITE_EMPTY_TEAMS_URL',
      'EMPTY_TEAMS_URL'
    ),
    emptyTournaments: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_EMPTY_TOURNAMENTS_URL : undefined,
      'VITE_EMPTY_TOURNAMENTS_URL',
      'EMPTY_TOURNAMENTS_URL'
    ),
    emptyInternet: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_EMPTY_INTERNET_URL : undefined,
      'VITE_EMPTY_INTERNET_URL',
      'EMPTY_INTERNET_URL'
    ),
    heroBanner: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_HERO_BANNER_URL : undefined,
      'VITE_HERO_BANNER_URL',
      'HERO_BANNER_URL'
    ),
    emptyArena: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_EMPTY_ARENA_IMAGE_URL : undefined,
      'VITE_EMPTY_ARENA_IMAGE_URL',
      'EMPTY_ARENA_IMAGE_URL'
    ),
    cricketSportIcon: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_SPORT_CRICKET_ICON_URL : undefined,
      'VITE_SPORT_CRICKET_ICON_URL',
      'SPORT_CRICKET_ICON_URL'
    ),
    kabaddiSportIcon: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_SPORT_KABADDI_ICON_URL : undefined,
      'VITE_SPORT_KABADDI_ICON_URL',
      'SPORT_KABADDI_ICON_URL'
    ),
    volleyballSportIcon: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_SPORT_VOLLEYBALL_ICON_URL : undefined,
      'VITE_SPORT_VOLLEYBALL_ICON_URL',
      'SPORT_VOLLEYBALL_ICON_URL'
    ),
    footballSportIcon: readStaticEnvValue(
      hasMetaEnv ? import.meta.env.VITE_SPORT_FOOTBALL_ICON_URL : undefined,
      'VITE_SPORT_FOOTBALL_ICON_URL',
      'SPORT_FOOTBALL_ICON_URL'
    ),
  };
}

export function resolveEnvAssetsWithFallbacks(
  serverOverrides?: EnvAssetOverrides | null
): ResolvedEnvAssets {
  const client = readClientEnvAssetOverrides();
  const srv = serverOverrides || {};

  const pick = (key: keyof EnvAssetOverrides): string =>
    sanitizeEnvAssetUrl(client[key]) || sanitizeEnvAssetUrl(srv[key]) || '';

  const brandLogoEnv = pick('brandLogo');
  const brandLogoWhiteEnv = pick('brandLogoWhite');
  const brandLogoHorizontalEnv = pick('brandLogoHorizontal');

  const rawOverrides: EnvAssetOverrides = {
    brandLogo: brandLogoEnv,
    brandLogoWhite: brandLogoWhiteEnv,
    brandLogoHorizontal: brandLogoHorizontalEnv,
    favicon: pick('favicon'),
    faviconIco: pick('faviconIco'),
    favicon32: pick('favicon32'),
    favicon64: pick('favicon64'),
    appleTouchIcon: pick('appleTouchIcon'),
    pwaIcon192: pick('pwaIcon192'),
    pwaIcon512: pick('pwaIcon512'),
    pwaIconMaskable512: pick('pwaIconMaskable512'),
    appIcon: pick('appIcon'),
    splash: pick('splash'),
    splashLight: pick('splashLight'),
    placeholderTeam: pick('placeholderTeam'),
    placeholderPlayer: pick('placeholderPlayer'),
    placeholderTournament: pick('placeholderTournament'),
    placeholderVideo: pick('placeholderVideo'),
    emptyMatches: pick('emptyMatches'),
    emptyTeams: pick('emptyTeams'),
    emptyTournaments: pick('emptyTournaments'),
    emptyInternet: pick('emptyInternet'),
    heroBanner: pick('heroBanner'),
    emptyArena: pick('emptyArena'),
    cricketSportIcon: pick('cricketSportIcon'),
    kabaddiSportIcon: pick('kabaddiSportIcon'),
    volleyballSportIcon: pick('volleyballSportIcon'),
    footballSportIcon: pick('footballSportIcon'),
  };

  return {
    brandAssets: {
      logo: brandLogoEnv || BRAND_ASSETS.logo,
      logoWhite: brandLogoWhiteEnv || brandLogoEnv || BRAND_ASSETS.logoWhite,
      logoHorizontal: brandLogoHorizontalEnv || brandLogoEnv || BRAND_ASSETS.logoHorizontal,
      hasEnvLogo: Boolean(brandLogoEnv),
      hasEnvWhiteLogo: Boolean(brandLogoWhiteEnv || brandLogoEnv),
      hasEnvHorizontalLogo: Boolean(brandLogoHorizontalEnv || brandLogoEnv),
    },
    placeholderAssets: {
      team: rawOverrides.placeholderTeam || PLACEHOLDER_ASSETS.team,
      player: rawOverrides.placeholderPlayer || PLACEHOLDER_ASSETS.player,
      tournament: rawOverrides.placeholderTournament || PLACEHOLDER_ASSETS.tournament,
      video: rawOverrides.placeholderVideo || PLACEHOLDER_ASSETS.video,
    },
    emptyStateAssets: {
      matches: rawOverrides.emptyMatches || EMPTY_STATE_ASSETS.matches,
      teams: rawOverrides.emptyTeams || EMPTY_STATE_ASSETS.teams,
      tournaments: rawOverrides.emptyTournaments || EMPTY_STATE_ASSETS.tournaments,
      internet: rawOverrides.emptyInternet || EMPTY_STATE_ASSETS.internet,
    },
    icons: {
      favicon: rawOverrides.favicon || '/favicon.png',
      faviconIco: rawOverrides.faviconIco || rawOverrides.favicon || '/favicon.ico',
      favicon32: rawOverrides.favicon32 || rawOverrides.favicon || '/favicon-32.png',
      favicon64: rawOverrides.favicon64 || rawOverrides.favicon || '/favicon-64.png',
      appleTouchIcon: rawOverrides.appleTouchIcon || '/apple-touch-icon.png',
      pwaIcon192: rawOverrides.pwaIcon192 || '/pwa-192x192.png',
      pwaIcon512: rawOverrides.pwaIcon512 || '/pwa-512x512.png',
      pwaIconMaskable512:
        rawOverrides.pwaIconMaskable512 || rawOverrides.pwaIcon512 || '/pwa-maskable-512x512.png',
      appIcon: rawOverrides.appIcon || appIconImg,
      splash: rawOverrides.splash || splashImg,
      splashLight: rawOverrides.splashLight || splashLightImg,
    },
    backdrops: {
      heroBanner: rawOverrides.heroBanner || BACKDROP_ASSETS.heroBanner,
      emptyArena: rawOverrides.emptyArena || BACKDROP_ASSETS.emptyArena,
    },
    sportShortcutIcons: {
      Cricket: rawOverrides.cricketSportIcon || SPORT_SHORTCUT_ICON_ASSETS.cricket,
      Kabaddi: rawOverrides.kabaddiSportIcon || SPORT_SHORTCUT_ICON_ASSETS.kabaddi,
      Volleyball: rawOverrides.volleyballSportIcon || SPORT_SHORTCUT_ICON_ASSETS.volleyball,
      Football: rawOverrides.footballSportIcon || SPORT_SHORTCUT_ICON_ASSETS.football,
    },
    rawOverrides,
  };
}
