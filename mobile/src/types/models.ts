export type SportKey = 'Cricket' | 'Kabaddi' | 'Volleyball' | 'Football';

export type StreamStatus = 'UPCOMING' | 'LIVE' | 'ENDED';

export interface VenueData {
  id?: string;
  _id?: string;
  name: string;
  city?: string;
  address?: string;
  latitude?: number | null;
  longitude?: number | null;
}

export interface LiveScoreData {
  _id?: string;
  liveStreamId: string;
  sportType: SportKey | string;
  teamAScore: number;
  teamBScore: number;
  sportSpecificDetails?: Record<string, any>;
  matchStatus?: string;
  resultStatus?: string;
  winnerTeamId?: string | null;
  winnerTeamName?: string;
  winningMargin?: string;
  resultDescription?: string;
  finalSummary?: string;
  tossWinner?: 'A' | 'B' | '';
  tossDecision?: string;
  lastUpdatedAt?: string;
}

export interface LiveStreamData {
  id: string;
  _id?: string;
  youtubeVideoId?: string;
  youtubeInput?: string;
  activeViewers?: number | null;
  viewerCountVisibility?: 'public' | 'hidden' | 'private' | string;
  totalViewsCount?: number;
  teamAName: string;
  teamBName: string;
  teamAId?: string | null;
  teamBId?: string | null;
  teamALogo?: string;
  teamBLogo?: string;
  location?: string;
  venueId?: string | VenueData | null;
  gameName?: SportKey | string;
  matchTitle?: string;
  tournamentName?: string;
  tournamentId?: string | null;
  roundName?: string;
  matchDate?: string | null;
  matchDescription?: string;
  status: StreamStatus;
  startedAt?: string | null;
  endedAt?: string | null;
  replayVideoId?: string;
  replayInput?: string;
  thumbnailUrl?: string;
  replayThumbnailUrl?: string;
  dataSaverUrl?: string;
  replayAvailable?: boolean;
  replayPublished?: boolean;
  chatEnabled?: boolean;
  createdAt?: string;
  updatedAt?: string;
  score?: LiveScoreData | null;
}

export interface TournamentData {
  id: string;
  _id?: string;
  name: string;
  sportType: SportKey | string;
  format?: string;
  logoUrl?: string;
  galleryImages?: string[];
  location?: string;
  googleMapsUrl?: string;
  latitude?: number | null;
  longitude?: number | null;
  startDate?: string | null;
  endDate?: string | null;
  status: 'UPCOMING' | 'ONGOING' | 'COMPLETED';
  description?: string;
  organizerName?: string;
  season?: string;
  prizeMoney?: string;
  registrationOpen?: boolean;
}

export interface ReelAuthor {
  id: string;
  name: string;
  username: string;
  avatarUrl?: string;
  favoriteSport?: string;
  city?: string;
  isFollowedByMe?: boolean;
  isVerifiedPlayer?: boolean;
  uniquePlayerId?: string;
}

export interface ReelItem {
  id: string;
  authorUserId: string;
  author: ReelAuthor | null;
  caption: string;
  sportType: string;
  skillTag?: string;
  language?: string;
  allowDownload?: boolean;
  playbackUrl: string;
  dataSaverUrl?: string;
  thumbnailUrl: string;
  durationSeconds?: number;
  likesCount: number;
  bookmarksCount?: number;
  commentsCount: number;
  sharesCount: number;
  viewsCount: number;
  likedByMe?: boolean;
  bookmarkedByMe?: boolean;
  createdAt: string;
}

export interface ReelsFeedPage {
  reels: ReelItem[];
  page: number;
  limit: number;
  nextCursor: string | null;
  hasMore: boolean;
}

export interface ReelCommentItem {
  id: string;
  reelId: string;
  userId: string;
  parentCommentId?: string | null;
  user: {
    id: string;
    name: string;
    username: string;
    avatarUrl?: string;
  } | null;
  text: string;
  commentKind?: 'COMMENT' | 'COACH_FEEDBACK';
  feedbackFocus?: string;
  likesCount?: number;
  likedByMe?: boolean;
  createdAt: string;
}

export type SponsorPlacement =
  | 'live_match'
  | 'home_feed'
  | 'tournament_banner'
  | 'live_page'
  | 'match_detail'
  | 'tournament'
  | 'global';

export interface SponsorData {
  id: string;
  _id?: string;
  name: string;
  logoUrl: string;
  bannerUrl?: string;
  imageUrl?: string;
  websiteUrl: string;
  contactInfo?: string;
  sponsorshipType: string;
  placement?: SponsorPlacement;
  tagline?: string;
  ctaText?: string;
  isActive?: boolean;
  isPublished?: boolean;
}

export interface ScoreHistoryItem {
  _id: string;
  liveStreamId: string;
  entryType?: 'SCORE_UPDATE' | 'COMMENTARY' | 'RESULT' | 'CORRECTION' | 'UNDO' | 'RULES';
  sportType?: string;
  teamSide?: 'A' | 'B' | '';
  eventCategory?: string;
  eventType?: string;
  pointsAwarded?: number;
  playerName?: string;
  assistPlayerName?: string;
  eventPhase?: string;
  details?: Record<string, any>;
  isCorrection?: boolean;
  reverted?: boolean;
  action: string;
  createdAt: string;
}

export interface MatchHighlightData {
  id?: string;
  _id?: string;
  liveStreamId: string;
  eventType: string;
  videoTimestampSeconds: number;
  description: string;
  teamSide?: 'A' | 'B' | '';
  playerName?: string;
  createdAt: string;
}

export interface PlayerSummary {
  id?: string;
  _id?: string;
  name: string;
  position?: string;
  jerseyNumber?: number | string | null;
  photoUrl?: string;
  isVerified?: boolean;
}

export interface PlayerMatchStatRecord {
  _id?: string;
  id?: string;
  liveStreamId: string;
  teamId?: string | { _id?: string; id?: string; name?: string; shortName?: string } | null;
  playerId: string | { _id?: string; id?: string; name?: string };
  sportType: string;
  runs?: number;
  ballsFaced?: number;
  fours?: number;
  sixes?: number;
  wickets?: number;
  oversBowledBalls?: number;
  runsConceded?: number;
  catches?: number;
  raidPoints?: number;
  tacklePoints?: number;
  bonusPoints?: number;
  superRaids?: number;
  superTackles?: number;
  attackPoints?: number;
  blockPoints?: number;
  serveAces?: number;
  goals?: number;
  assists?: number;
  yellowCards?: number;
  redCards?: number;
  saves?: number;
  isMvp?: boolean;
}

export interface MatchDetailBundleResponse {
  stream: LiveStreamData;
  score: LiveScoreData | null;
  history: ScoreHistoryItem[];
  highlights: MatchHighlightData[];
  publicSponsors: SponsorData[];
  playerStats: PlayerMatchStatRecord[];
  lineupPlayers: {
    teamA: PlayerSummary[];
    teamB: PlayerSummary[];
  };
  serverNowIso?: string;
}
