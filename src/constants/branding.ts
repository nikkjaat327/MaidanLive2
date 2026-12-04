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
