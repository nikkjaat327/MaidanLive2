import type { UserRole } from '../constants/roles.ts';
import type { SportOption } from '../constants/sports.ts';
import type { BroadcastOverlayConfig } from '../utils/overlayConfig.ts';
import type {
  AdminQuickStatsSummary,
  RecentPlayerRegistrationSummary,
} from '../utils/adminQuickStats.ts';

export type { BroadcastOverlayConfig, RecentPlayerRegistrationSummary };

export type ScoreboardPosition = 'TOP' | 'BOTTOM' | 'LEFT' | 'RIGHT';
export type StreamingProvider = 'youtube' | 'mediamtx';
export type ViewerCountVisibility = 'public' | 'admin_only' | 'hidden';
export type SponsorPlacement = 'live_match' | 'home_feed' | 'tournament_banner';

export interface UserPermissions {
  manageStreams: boolean;
  manageScores: boolean;
  manageTournaments: boolean;
  manageTeams: boolean;
  managePlayers: boolean;
  moderateChat?: boolean;
  manageSponsors?: boolean;
  manageVenues?: boolean;
  declareResults?: boolean;
}

export type ChatPrivacySetting = 'everyone' | 'followers' | 'mutuals';

export interface NotificationPreferences {
  matchStart: boolean;
  matchLive: boolean;
  matchDelayed?: boolean;
  matchResumed?: boolean;
  followedTeams: boolean;
  favoritePlayers?: boolean;
  scoreUpdates: boolean;
  matchResults: boolean;
  tournamentUpdates: boolean;
  browserPushEnabled: boolean;
  socialFollows?: boolean;
  socialLikes?: boolean;
  socialComments?: boolean;
  socialMentions?: boolean;
  followedUserPosts?: boolean;
  teamInvites?: boolean;
  directMessages?: boolean;
}

export interface AuthUser {
  id: string;
  name: string;
  username?: string;
  email: string;
  role: UserRole;
  permissions: UserPermissions;
  granularPermissions?: string[];
  assignedStreamIds?: string[];
  assignedTournamentIds?: string[];
  followedTeamIds?: string[];
  followedPlayerIds?: string[];
  followedTournamentIds?: string[];
  notificationPreferences?: NotificationPreferences;
  avatarUrl?: string;
  coverPhotoUrl?: string;
  bio?: string;
  city?: string;
  isPrivateProfile?: boolean;
  chatPrivacy?: ChatPrivacySetting;
  blockedUserIds?: string[];
  mutedUserIds?: string[];
  followersCount?: number;
  followingCount?: number;
  suspendedUntil?: string | null;
  suspensionReason?: string;
  chatMutedUntil?: string | null;
  chatMutedReason?: string;
  isActive: boolean;
  phone?: string;
  phoneNormalized?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  accountStatus?: 'ACTIVE' | 'PENDING_VERIFICATION' | 'SUSPENDED';
  favoriteSport?: string;
  totpEnabled?: boolean;
  failedLoginAttempts?: number;
  lockedUntil?: string | null;
  lastLoginAt?: string;
  createdAt?: string;
}

export interface RegistrationConfigData {
  emailOtpEnabled: boolean;
  mobileOtpEnabled: boolean;
  otpExpiryMinutes: number;
  otpResendCooldownSeconds: number;
  otpMaxAttempts: number;
  defaultCountryCode: string;
  providersConfigured: boolean;
  configurationError: string | null;
}

export interface PendingRegistrationState {
  name: string;
  username: string;
  maskedEmail: string;
  maskedPhone: string;
  requireEmailOtp: boolean;
  requireMobileOtp: boolean;
  emailVerified: boolean;
  phoneVerified: boolean;
  emailCooldownSeconds: number;
  mobileCooldownSeconds: number;
  emailAttemptsRemaining: number;
  mobileAttemptsRemaining: number;
  otpExpiryMinutes: number;
  otpResendCooldownSeconds: number;
  otpMaxAttempts: number;
  emailOtpExpiresAt?: string | null;
  mobileOtpExpiresAt?: string | null;
  expiresAt: string;
}

export type StreamStatus = 'UPCOMING' | 'LIVE' | 'ENDED';
export type BroadcastPhase =
  | 'MATCH_SETUP'
  | 'MATCH_PREPARED'
  | 'BROADCAST_ACTIVE'
  | 'BROADCAST_ENDED';

export type MatchResultStatus =
  | 'NOT_DECLARED'
  | 'DECLARED'
  | 'DRAW'
  | 'TIE'
  | 'NO_RESULT'
  | 'ABANDONED';
export type MatchResultType =
  | 'TEAM_A_WON'
  | 'TEAM_B_WON'
  | 'DRAW'
  | 'TIE'
  | 'NO_RESULT'
  | 'ABANDONED'
  | '';

export interface StreamHealthData {
  ok: boolean;
  status: string;
  checkedAt?: string | null;
  latencyMs?: number;
  detail?: string;
}

export interface ProviderSwitchHistoryItem {
  fromProvider: StreamingProvider;
  toProvider: StreamingProvider;
  switchedBy: string;
  switchedByName: string;
  switchedAt: string;
  reason: string;
  status: 'SUCCESS' | 'REJECTED' | 'FAILED';
  detail?: string;
}

export interface LiveScoreData {
  _id?: string;
  liveStreamId: string;
  sportType: SportOption;
  teamAScore: number;
  teamBScore: number;
  sportSpecificDetails: Record<string, any>;
  matchStatus: string;
  resultStatus?: MatchResultStatus;
  resultType?: MatchResultType;
  winnerTeamId?: string | null;
  winnerTeamName?: string;
  winningMargin?: string;
  resultDescription?: string;
  mvpPlayerId?: string | null;
  mvpPlayerName?: string;
  finalSummary?: string;
  tossWinner?: 'A' | 'B' | '';
  tossDecision?: string;
  declaredBy?: string | null;
  declaredByName?: string;
  declaredAt?: string | null;
  lastUpdatedBy?: string;
  lastUpdatedAt: string;
  version?: number;
}

export interface MatchDraftPlayerData {
  id?: string;
  name: string;
  position?: string;
  jerseyNumber?: number | null;
}

export interface MatchSquadPlayer {
  id: string;
  name: string;
  position?: string;
  jerseyNumber?: string;
}

export interface LiveStreamData {
  id: string;
  _id?: string;
  streamingProvider?: StreamingProvider;
  activeStreamingProvider?: StreamingProvider;
  youtubeVideoId: string;
  youtubeInput: string;
  youtubeStreamStatus?: 'UNKNOWN' | 'READY' | 'LIVE' | 'UNAVAILABLE';
  mediamtxStreamPath?: string;
  mediamtxPublishStatus?: 'IDLE' | 'PUBLISHING' | 'OFFLINE' | 'ERROR';
  mediamtxPlaybackUrl?: string;
  mediamtxWebrtcUrl?: string;
  streamHealth?: StreamHealthData;
  lastProviderSwitchAt?: string | null;
  lastProviderSwitchByName?: string;
  providerSwitchHistory?: ProviderSwitchHistoryItem[];
  viewerCountVisibility?: ViewerCountVisibility;
  activeViewers?: number | null;
  teamAName: string;
  teamBName: string;
  teamAId?: string | null;
  teamBId?: string | null;
  teamALogo: string;
  teamBLogo: string;
  teamAPlayers?: MatchDraftPlayerData[];
  teamBPlayers?: MatchDraftPlayerData[];
  location: string;
  venueId?: string | VenueData | null;
  gameName: SportOption | '';
  matchTitle: string;
  tournamentName: string;
  tournamentId?: string | null;
  fixtureId?: string | null;
  roundName?: string;
  matchDate?: string | null;
  matchDescription: string;
  status: StreamStatus;
  broadcastPublished?: boolean;
  wasPublished?: boolean;
  broadcastPhase?: BroadcastPhase;
  preparedAt?: string | null;
  activatedAt?: string | null;
  startedAt?: string | null;
  endedAt?: string | null;
  authorizedScorerId?: string | null;
  backupScorerId?: string | null;
  replayVideoId: string;
  replayInput: string;
  thumbnailUrl?: string;
  replayThumbnailUrl?: string;
  replayAvailable: boolean;
  replayPublished: boolean;
  replayVerifiedAt?: string | null;
  replayDescription?: string;
  scoreboardVisibleByDefault?: boolean;
  showScoreboardOnYoutube?: boolean;
  scoreboardPosition?: ScoreboardPosition;
  chatEnabled?: boolean;
  highlightsEnabled?: boolean;
  totalViewsCount?: number;
  replayViewsCount?: number;
  overlayConfig?: BroadcastOverlayConfig;
  playbackLocked?: boolean;
  createdAt: string;
  updatedAt: string;
  score?: LiveScoreData | null;
  predictionPoll?: PollData | null;
}

export interface NormalizedBroadcast {
  id: string;
  sourceType: 'match' | 'stream';
  sport: SportOption;
  status: StreamStatus;
  title: string;
  tournamentName: string;
  tournamentId?: string | null;
  roundName: string;
  venueName: string;
  matchDate?: string | null;
  activeProvider: StreamingProvider;
  youtubeVideoId: string;
  replayVideoId: string;
  replayAvailable: boolean;
  replayPublished: boolean;
  mediamtxPlaybackUrl: string;
  mediamtxWebrtcUrl: string;
  mediamtxPublishStatus: string;
  viewerCountVisibility: ViewerCountVisibility;
  activeViewers: number | null;
  chatEnabled: boolean;
  highlightsEnabled: boolean;
  scoreboardVisibleByDefault: boolean;
  showScoreboardOnYoutube: boolean;
  teamA: {
    id?: string | null;
    name: string;
    shortName: string;
    logoUrl: string;
    primaryText: string;
    secondaryText: string;
    badgeText?: string;
    playerLine?: string;
  };
  teamB: {
    id?: string | null;
    name: string;
    shortName: string;
    logoUrl: string;
    primaryText: string;
    secondaryText: string;
    badgeText?: string;
    playerLine?: string;
  };
  centerMeta: {
    statusLabel: string;
    timerOrClock: string;
    periodLabel: string;
    isLive: boolean;
  };
  subStripItems: Array<{ label: string; value: string; accent?: 'orange' | 'emerald' | 'blue' | 'red' | 'slate' }>;
  resultBannerText: string;
  resultDeclared: boolean;
  winnerName: string;
  mvpName: string;
  score: LiveScoreData | null;
  raw: LiveStreamData;
}

export interface ScoreHistoryItem {
  _id: string;
  liveStreamId: string;
  entryType?: 'SCORE_UPDATE' | 'COMMENTARY' | 'RESULT' | 'CORRECTION' | 'UNDO' | 'RULES';
  sportType?: SportOption;
  teamSide?: 'A' | 'B' | '';
  eventCategory?: string;
  eventType?: string;
  pointsAwarded?: number;
  playerId?: string | null;
  playerName?: string;
  assistPlayerId?: string | null;
  assistPlayerName?: string;
  eventPhase?: string;
  details?: Record<string, any>;
  isCorrection?: boolean;
  correctionOfId?: string | null;
  correctionReason?: string;
  reverted?: boolean;
  previousScore: Record<string, any>;
  updatedScore: Record<string, any>;
  action: string;
  updatedBy?: { _id: string; name: string; role: UserRole } | string;
  createdAt: string;
}

export type TournamentFormat = 'KNOCKOUT' | 'LEAGUE' | 'GROUP_STAGE' | 'GROUP_KNOCKOUT';
export type TournamentPaymentMode = 'NONE' | 'ENTRY_FEE' | 'SECURITY_DEPOSIT';

export interface TournamentPositionEntry {
  rank: number;
  label: string;
  teamId?: string | null;
  teamName: string;
  prizeNote?: string;
}

export interface TournamentBestPlayerEntry {
  mode: 'NONE' | 'PLAYER' | 'MANUAL';
  playerId?: string | null;
  playerName: string;
  teamId?: string | null;
  teamName?: string;
  title?: string;
  performanceNote?: string;
}

export interface TournamentCustomAwardField {
  id: string;
  label: string;
  value: string;
}

export interface TournamentPrizeTier {
  amount?: string;
  label?: string;
}

export interface TournamentPrizesConfig {
  first?: TournamentPrizeTier;
  second?: TournamentPrizeTier;
  third?: TournamentPrizeTier;
}

export type TournamentApprovalStatus =
  | 'APPROVED'
  | 'PENDING_VERIFICATION'
  | 'UNDER_REVIEW'
  | 'REJECTED';
export type TournamentStatusOverrideMode = 'AUTO' | 'MANUAL';

export interface TournamentStatusHistoryItem {
  status: 'UPCOMING' | 'ONGOING' | 'COMPLETED';
  mode: TournamentStatusOverrideMode;
  reason: string;
  actorId?: string | null;
  actorName: string;
  changedAt: string;
}
export type TournamentCreationFeePaymentStatus =
  | 'NOT_REQUIRED'
  | 'PENDING'
  | 'PROOF_SUBMITTED'
  | 'VERIFIED'
  | 'REJECTED';
export type TournamentCreationFeeRefundStatus =
  | 'NOT_APPLICABLE'
  | 'HELD'
  | 'REFUND_INITIATED'
  | 'REFUNDED';

export interface TournamentCreationConfig {
  feeEnabled: boolean;
  feeAmount: number;
  currency: string;
  paymentInfo: string;
  refundableOnVerification: boolean;
}

export interface FieldChangeDiff {
  field: string;
  label: string;
  category?: string;
  before: string;
  after: string;
  updatedAt?: string;
}

export interface TournamentData {
  id: string;
  _id?: string;
  name: string;
  sportType: SportOption;
  format?: TournamentFormat;
  logoUrl?: string;
  galleryImages?: string[];
  location: string;
  googleMapsUrl?: string;
  latitude?: number | null;
  longitude?: number | null;
  venueId?: string | VenueData | null;
  startDate?: string | null;
  endDate?: string | null;
  status: 'UPCOMING' | 'ONGOING' | 'COMPLETED';
  statusOverrideMode?: TournamentStatusOverrideMode;
  statusOverrideReason?: string;
  statusChangedByName?: string;
  statusChangedAt?: string | null;
  statusHistory?: TournamentStatusHistoryItem[];
  description: string;
  rules?: string;
  volleyballRules?: Record<string, unknown> | null;
  groupCount?: number;
  qualificationRules?: string;
  organizerName: string;
  season?: string;
  prizeMoney?: string;
  prizes?: TournamentPrizesConfig;
  registrationOpen?: boolean;
  requireRosterApproval?: boolean;
  rosterLocked?: boolean;
  rosterLockedAt?: string | null;
  rosterLockHistory?: Array<{
    action: string;
    actorName: string;
    timestamp: string;
    reason: string;
    registrationId?: string;
    metadata?: Record<string, unknown>;
  }>;
  paymentMode?: TournamentPaymentMode;
  registrationFee?: number;
  securityDepositAmount?: number;
  refundPolicy?: string;
  paymentInstructions?: string;
  positions?: TournamentPositionEntry[];
  bestPlayer?: TournamentBestPlayerEntry | null;
  customAwardFields?: TournamentCustomAwardField[];
  isPublished?: boolean;
  approvalStatus?: TournamentApprovalStatus;
  isSubmittedByUser?: boolean;
  applicantUserId?: string | null;
  applicantName?: string;
  applicantEmail?: string;
  applicantPhone?: string;
  aadhaarInputMode?: 'UPLOAD' | 'LINK' | '';
  aadhaarDocFileId?: string | null;
  aadhaarDocMeta?: StoredDocMeta | null;
  aadhaarDriveLink?: string;
  creationFeeAmount?: number;
  creationFeeCurrency?: string;
  creationFeeRefundable?: boolean;
  creationFeePaymentStatus?: TournamentCreationFeePaymentStatus;
  creationFeeRefundStatus?: TournamentCreationFeeRefundStatus;
  creationFeeProofFileId?: string | null;
  creationFeeProofMeta?: StoredDocMeta | null;
  creationFeeProofLink?: string;
  creationFeePaymentRef?: string;
  reviewedByName?: string;
  reviewedAt?: string | null;
  rejectionReason?: string;
  reviewNotes?: string;
  hasUnverifiedUpdates?: boolean;
  lastUpdatedFields?: FieldChangeDiff[];
  lastUpdatedAt?: string | null;
  postApprovalEditCount?: number;
  hasPendingPostApprovalEdit?: boolean;
  pendingUpdates?: {
    data?: Record<string, any>;
    changedFields?: FieldChangeDiff[];
    submittedAt?: string;
    submittedBy?: string;
    submittedByName?: string;
  } | null;
  followersCount?: number;
  teamIds?: string[];
  createdBy?: string;
  publisherUserId?: string | null;
  createdAt: string;
}

export interface RosterPlayerEntry {
  userId?: string;
  uniquePlayerId?: string;
  phone?: string;
  sourceType?: 'TEAM_MEMBER' | 'PLAYER_ID' | 'MANUAL';
  name: string;
  role: string;
  jerseyNumber?: number | null;
  avatarUrl?: string;
  avatarPublicId?: string;
  dateOfBirth: string;
  isMinor: boolean;
  guardianName?: string;
  guardianPhone?: string;
  guardianConsent?: boolean;
}

export interface StoredDocMeta {
  fileId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  source: 'DEVICE' | 'GOOGLE_DRIVE';
  driveFileId?: string;
  url?: string;
  cloudinaryPublicId?: string;
  uploadedAt: string;
}

export interface TeamEditHistoryItem {
  editNumber: number;
  editedBy: string;
  editedByName: string;
  editedAt: string;
  previousStatus: string;
  changesSummary: string;
  changedFields?: FieldChangeDiff[];
  previousData?: Record<string, any>;
  reviewStatus?: 'PENDING_REAPPROVAL' | 'APPROVED' | 'REJECTED';
  reviewedByName?: string;
  reviewedAt?: string | null;
  reviewNotes?: string;
}

export interface PaymentHistoryItem {
  action: string;
  status: string;
  actorId: string;
  actorName: string;
  timestamp: string;
  notes?: string;
  fileId?: string;
  fileName?: string;
  fileUrl?: string;
}

export type PaymentVerificationStatus =
  | 'NOT_REQUIRED'
  | 'PAYMENT_PENDING'
  | 'PROOF_SUBMITTED'
  | 'UNDER_VERIFICATION'
  | 'PAYMENT_APPROVED'
  | 'PAYMENT_REJECTED';

export type DepositRefundStatus =
  | 'NOT_APPLICABLE'
  | 'HELD'
  | 'REFUND_INITIATED'
  | 'REFUNDED'
  | 'FORFEITED';

export interface RosterLockHistoryEntry {
  action: string;
  actorName: string;
  timestamp: string;
  reason: string;
  registrationId?: string;
  metadata?: Record<string, unknown>;
  replacedOutName?: string;
  replacedInName?: string;
  replacedOutPlayerId?: string;
  replacedInPlayerId?: string;
}

export interface TournamentRegistrationData {
  id: string;
  _id?: string;
  tournamentId: string | TournamentData;
  tournament?: TournamentData | null;
  captainUserId: string;
  teamId?: string | null;
  teamName: string;
  teamShortName: string;
  teamLogoUrl: string;
  city: string;
  captainName: string;
  captainPhone?: string;
  captainEmail?: string;
  verificationDocUrl?: string;
  verificationDocId?: string | null;
  verificationDocMeta?: StoredDocMeta | null;
  verificationNotes?: string;
  roster: RosterPlayerEntry[];
  feeAmount: number;
  feeStatus: 'WAIVED' | 'PENDING' | 'PAID';
  paymentType?: TournamentPaymentMode;
  paymentStatus?: PaymentVerificationStatus;
  refundStatus?: DepositRefundStatus;
  paymentProofFileId?: string | null;
  paymentProofMeta?: StoredDocMeta | null;
  paymentSubmittedAt?: string | null;
  paymentVerifiedByName?: string;
  paymentVerifiedAt?: string | null;
  paymentRejectionReason?: string;
  paymentReferenceNote?: string;
  paymentHistory?: PaymentHistoryItem[];
  editCount?: number;
  maxEditsAfterApproval?: number;
  editHistory?: TeamEditHistoryItem[];
  hasUnverifiedUpdates?: boolean;
  lastUpdatedFields?: FieldChangeDiff[];
  lastUpdatedAt?: string | null;
  registrationMode?: 'MY_TEAM' | 'CREATE_NEW_TEAM' | 'MANUAL';
  rosterLocked?: boolean;
  rosterLockedAt?: string | null;
  rosterLockHistory?: RosterLockHistoryEntry[];
  status: 'PENDING' | 'PENDING_REAPPROVAL' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN';
  reviewNotes?: string;
  reviewedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TeamSquadLimits {
  playingOnField: number;
  maxSquadSize: number;
  currentCount: number;
  slotsAvailable: number;
  isFull: boolean;
  unitLabel?: string;
}

export interface TeamLineupSlot {
  slotKey: string;
  positionLabel: string;
  row: number;
  col: number;
  membershipId?: string;
  playerId?: string;
  playerName: string;
  jerseyNumber?: number | null;
  avatarUrl?: string;
  isCaptain?: boolean;
  isKeeper?: boolean;
}

export interface TeamStartingLineup {
  formationLabel: string;
  updatedAt?: string | null;
  updatedByName?: string;
  slots: TeamLineupSlot[];
}

export interface TeamData {
  id: string;
  _id?: string;
  name: string;
  shortName: string;
  logoUrl: string;
  sportType: SportOption;
  city: string;
  captainName: string;
  bio?: string;
  recruitingOpen?: boolean;
  recruitingNote?: string;
  recruitingRoles?: string[];
  hasStartingLineup?: boolean;
  startingLineup?: TeamStartingLineup | null;
  lastUpdatedFields?: FieldChangeDiff[];
  lastUpdatedAt?: string | null;
  followersCount?: number;
  playerCount?: number;
  maxSquadSize?: number;
  slotsAvailable?: number;
  isFull?: boolean;
  squadLimits?: TeamSquadLimits;
  tournamentId?: { _id: string; name: string } | string | null;
  status?: 'ACTIVE' | 'ARCHIVED' | 'DELETED' | 'UNDER_REVIEW';
  createdAt: string;
}

export interface PlayerData {
  id: string;
  _id?: string;
  userId?: string;
  username?: string | null;
  uniquePlayerId?: string | null;
  name: string;
  teamId?: { _id: string; id?: string; name: string; shortName?: string } | string | null;
  sportType: SportOption;
  role: string;
  position?: string;
  battingStyle?: string;
  bowlingStyle?: string;
  bio?: string;
  jerseyNumber?: number | null;
  avatarUrl: string;
  avatarPublicId?: string;
  dateOfBirth?: string;
  isMinor?: boolean;
  isVerified?: boolean;
  followersCount?: number;
  createdAt: string;
}

export interface VenueData {
  id: string;
  _id?: string;
  name: string;
  address: string;
  city: string;
  state: string;
  details?: string;
  latitude?: number | null;
  longitude?: number | null;
  createdAt?: string;
}

export interface FixtureData {
  id: string;
  _id?: string;
  tournamentId: string;
  roundNumber: number;
  roundName: string;
  groupName?: string;
  matchFormat?: string;
  matchNumber: number;
  teamAId?: string | null;
  teamBId?: string | null;
  teamAName: string;
  teamBName: string;
  teamALogo?: string;
  teamBLogo?: string;
  venueId?: string | VenueData | null;
  location?: string;
  scheduledAt?: string | null;
  liveStreamId?: string | LiveStreamData | null;
  status: 'SCHEDULED' | 'LIVE' | 'COMPLETED' | 'BYE' | 'CANCELLED';
  isBye?: boolean;
  winnerTeamId?: string | null;
  winnerTeamName?: string;
  nextFixtureId?: string | null;
  nextFixtureSlot?: 'A' | 'B' | '';
  resultConfirmed?: boolean;
  resultSummary?: string;
}

export interface PointsTableRow {
  teamId: string;
  teamName: string;
  shortName: string;
  logoUrl: string;
  groupName: string;
  played: number;
  won: number;
  lost: number;
  drawn: number;
  tied: number;
  noResult: number;
  points: number;
  scoreFor: number;
  scoreAgainst: number;
  scoreDiff: number;
  netRunRate: number | null;
  oversFacedBalls?: number;
  oversBowledBalls?: number;
}

export interface MatchHighlightData {
  id: string;
  _id?: string;
  liveStreamId: string;
  eventType: string;
  videoTimestampSeconds: number;
  description: string;
  teamSide?: 'A' | 'B' | '';
  playerId?: string | null;
  playerName?: string;
  publishedPostId?: string | null;
  createdBy?: { _id: string; name: string } | string;
  createdAt: string;
  updatedAt?: string;
}

export interface PlayerMatchStatRecord {
  _id?: string;
  id?: string;
  liveStreamId: string;
  tournamentId?: string | null;
  teamId?: string | { _id: string; id?: string; name?: string; shortName?: string } | null;
  playerId: string | { _id: string; id?: string; name?: string };
  sportType: SportOption;
  runs: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  wickets: number;
  oversBowledBalls: number;
  runsConceded: number;
  catches: number;
  raidPoints: number;
  tacklePoints: number;
  bonusPoints: number;
  superRaids: number;
  superTackles: number;
  attackPoints: number;
  blockPoints: number;
  serveAces: number;
  goals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
  saves: number;
  isMvp: boolean;
  appearances: number;
}

export interface LeaderboardEntry {
  playerId: string;
  playerName: string;
  avatarUrl: string;
  teamId?: string | null;
  teamName: string;
  teamShortName?: string;
  sportType: SportOption;
  matches: number;
  runs?: number;
  wickets?: number;
  raidPoints?: number;
  tacklePoints?: number;
  totalKabaddiPoints?: number;
  attackPoints?: number;
  blockPoints?: number;
  serveAces?: number;
  goals?: number;
  assists?: number;
  mvpAwards?: number;
}

export interface ChatMessageData {
  id: string;
  _id?: string;
  liveStreamId: string;
  userId: string;
  userName: string;
  userRole: string;
  message: string;
  isDeleted?: boolean;
  reportedCount?: number;
  createdAt: string;
}

export interface PollOptionData {
  id: string;
  label: string;
  votes: number;
}

export interface PollData {
  id: string;
  _id?: string;
  liveStreamId: string;
  question: string;
  options: PollOptionData[];
  totalVotes: number;
  userVotedOptionId?: string | null;
  status: 'OPEN' | 'CLOSED';
  isPredictionPoll?: boolean;
  correctOptionId?: string;
  resolvedAt?: string | null;
  createdAt: string;
}

export interface PredictionStreakData {
  correctPicks: number;
  totalResolved: number;
  currentStreak: number;
}

export interface NotificationData {
  id: string;
  _id?: string;
  userId?: string;
  type: string;
  title: string;
  message: string;
  entityType?: string;
  entityId?: string;
  link?: string;
  metadata?: Record<string, string>;
  isRead: boolean;
  createdAt: string;
}

export interface SponsorData {
  id: string;
  _id?: string;
  name: string;
  logoUrl: string;
  websiteUrl: string;
  contactInfo: string;
  sponsorshipType: string;
  placement?: SponsorPlacement;
  tagline?: string;
  ctaText?: string;
  impressionsCount?: number;
  clicksCount?: number;
  tournamentId?: { _id: string; name: string } | string | null;
  liveStreamId?: { _id: string; matchTitle?: string } | string | null;
  isPublished: boolean;
  isActive: boolean;
  createdAt?: string;
}

export interface SponsorOverlayData {
  id: string;
  _id?: string;
  sponsorId: string | SponsorData;
  sponsor?: SponsorData | null;
  liveStreamId?: { _id: string; matchTitle?: string; teamAName?: string; teamBName?: string } | string | null;
  tournamentId?: { _id: string; name: string } | string | null;
  position: ScoreboardPosition;
  durationSeconds: number;
  animation?: 'none' | 'pulse' | 'float' | 'glow' | 'shimmer' | 'bounce';
  transition?:
    | 'fade'
    | 'slide-left'
    | 'slide-right'
    | 'slide-top'
    | 'slide-bottom'
    | 'zoom'
    | 'pop'
    | 'none';
  transitionDurationMs?: number;
  repeatIntervalSeconds?: number;
  repeatContinuously?: boolean;
  showOnTimeoutFullscreen?: boolean;
  displayOrder: number;
  mode: 'BANNER' | 'ANNOUNCEMENT';
  announcementText?: string;
  isVisible: boolean;
}

export interface MatchReportData {
  id: string;
  _id?: string;
  liveStreamId:
    | string
    | { _id: string; matchTitle?: string; teamAName?: string; teamBName?: string; youtubeVideoId?: string; gameName?: string; status?: string };
  stream?: { id?: string; matchTitle?: string; teamAName?: string; teamBName?: string; gameName?: string; status?: string } | null;
  category: 'STREAM_DOWN' | 'WRONG_SCORE' | 'AUDIO_VIDEO_ISSUE' | 'CHAT_ABUSE' | 'OTHER';
  description: string;
  reporterName: string;
  reporterEmail: string;
  status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'DISMISSED';
  resolutionNotes?: string;
  resolvedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface ViewerAnalyticsSummary {
  summary: {
    totalActiveSocketViewers: number;
    totalPlatformViews: number;
    totalReplayViews: number;
    totalWatchSeconds: number;
    streamsTracked: number;
    sourceNote: string;
  };
  perMatch: Array<{
    streamId: string;
    matchTitle: string;
    gameName: string;
    status: string;
    liveSocketViewers: number;
    totalViews: number;
    replayViews: number;
    uniqueSessions: number;
    totalWatchSeconds: number;
  }>;
}

export interface SubscriptionPlanData {
  id: string;
  _id?: string;
  code: string;
  name: string;
  monthlyPrice: number;
  currency: string;
  maxActiveStreams: number;
  maxTournaments: number;
  features: string[];
  isActive: boolean;
}

export interface OrganizerSubscriptionData {
  id: string;
  _id?: string;
  organizerUserId: string | { _id: string; name: string; email: string };
  planId: string | SubscriptionPlanData;
  status: 'ACTIVE' | 'PENDING' | 'EXPIRED' | 'CANCELLED';
  startedAt: string;
  expiresAt?: string | null;
  notes?: string;
}

export interface RevenueRecordData {
  id: string;
  _id?: string;
  organizerUserId?: string;
  tournamentId?: { _id: string; name: string } | string | null;
  sourceType: 'SUBSCRIPTION' | 'SPONSORSHIP' | 'REGISTRATION' | 'OTHER';
  description: string;
  amount: number;
  currency: string;
  status: 'RECORDED' | 'PAID' | 'REFUNDED';
  referenceNumber?: string;
  recordedAt: string;
}

export interface DashboardStats {
  totalStreams: number;
  liveStreams: number;
  endedStreams: number;
  upcomingStreams: number;
  availableReplays: number;
  publishedReplays: number;
  tournamentsCount: number;
  teamsCount: number;
  playersCount: number;
  openReportsCount?: number;
  totalPlatformViews?: number;
  quickStats?: AdminQuickStatsSummary;
  recentPlayerRegistrations?: RecentPlayerRegistrationSummary[];
}

export interface ActivityLogItem {
  _id: string;
  actorName: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId: string;
  details: string;
  previousValue?: Record<string, any> | null;
  newValue?: Record<string, any> | null;
  createdAt: string;
}

export interface UserSessionData {
  id: string;
  portal: 'admin' | 'customer';
  userAgent: string;
  ipAddress: string;
  isRevoked: boolean;
  lastActiveAt: string;
  expiresAt: string;
  createdAt: string;
}

export interface SplashConfigData {
  imageUrl: string;
  effectiveImageUrl: string;
  durationMs: number;
  defaultImageUrl: string;
  defaultDurationMs: number;
  updatedByName?: string;
  updatedAt?: string | null;
}

export interface SecurityPolicyData {
  enforceAdmin2FA: boolean;
  maxFailedLoginAttempts: number;
  lockoutMinutes: number;
  providerSwitchGraceSeconds: number;
  requirePlayerAdminApproval?: boolean;
  academyAffiliationMode?: 'SINGLE' | 'MULTIPLE';
  splashImageUrl?: string;
  splashDurationMs?: number;
  updatedByName?: string;
  updatedAt?: string;
}

export interface DatabaseDiagnosticsData {
  database: {
    engine: 'mongodb' | 'sqlite';
    mongoConfigured: boolean;
    mongoConnected: boolean;
    mongoReadyState: number;
    lastMongoError: string | null;
    lastRetryAt: string | null;
    sqlitePath: string;
    sqliteCounts: Record<string, number>;
    totalSqliteRecords: number;
    lastSyncSummary: { syncedCollections: number; syncedRecords: number; syncedAt: string } | null;
  };
  mediamtx: {
    rtmpBase: string;
    hlsBase: string;
    webrtcBase: string;
    apiConfigured: boolean;
  };
  nodeVersion: string;
  uptimeSeconds: number;
}

export interface SearchOrganizerResult {
  name: string;
  tournamentCount: number;
  sports: string[];
  latestTournamentId: string;
}

export interface SearchResultsPayload {
  query: string;
  matches: LiveStreamData[];
  tournaments: TournamentData[];
  teams: TeamData[];
  players: PlayerData[];
  venues: VenueData[];
  organizers: SearchOrganizerResult[];
  users?: Array<{
    id: string;
    name: string;
    username: string;
    avatarUrl: string;
    city: string;
    favoriteSport: string;
    followStatus?: 'NONE' | 'PENDING' | 'ACCEPTED';
    isFollowedByMe?: boolean;
    followsMe?: boolean;
    isMutual?: boolean;
  }>;
  academies?: Array<{
    id: string;
    name: string;
    logoUrl: string;
    city: string;
    state: string;
    admissionOpen: boolean;
  }>;
  posts?: Array<{
    id: string;
    caption: string;
    category: string;
    sportType: string;
    createdAt: string;
  }>;
}

export interface TournamentTemplateData {
  id: string;
  _id?: string;
  name: string;
  sportType: SportOption;
  format: TournamentFormat;
  groupCount: number;
  location: string;
  prizeMoney: string;
  prizes?: TournamentPrizesConfig;
  registrationFee: number;
  rules: string;
  qualificationRules: string;
  description: string;
  createdAt?: string;
}

export interface MatchHealthItem {
  id: string;
  matchTitle: string;
  teamAName: string;
  teamBName: string;
  sport: string;
  tournamentName: string;
  status: StreamStatus;
  matchStatus: string;
  activeStreamingProvider: StreamingProvider;
  streamHealth: StreamHealthData;
  youtubeVideoId: string;
  youtubeStreamStatus: string;
  mediamtxStreamPath: string;
  mediamtxPublishStatus: string;
  activeSocketViewers: number;
  scoreUpdatedAt: string | null;
  authorizedScorer: { id: string; name: string } | null;
  backupScorer: { id: string; name: string } | null;
  healthGrade: 'Healthy' | 'Degraded' | 'Offline' | 'Unknown';
}

// ==================== VERIFIED PLAYER PROFILE & ID ====================

export type PlayerApprovalStatus =
  | 'PENDING_APPROVAL'
  | 'VERIFICATION_PENDING'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'ADDITIONAL_INFO_REQUIRED';

export type AchievementVerificationStatus =
  | 'PENDING'
  | 'VERIFIED'
  | 'REJECTED'
  | 'ADDITIONAL_INFO_REQUIRED';

export type AchievementLevel =
  | 'National Player'
  | 'State Player'
  | 'District Player'
  | 'University Level'
  | 'School Level'
  | 'Club Level'
  | 'Professional'
  | 'Other';

export interface PlayerSportEntry {
  id?: string;
  _id?: string;
  sportName: string;
  playingRole?: string;
  battingStyle?: string;
  bowlingStyle?: string;
  preferredFoot?: string;
  playingPosition?: string;
  jerseyNumber?: string;
  experienceLevel?: string;
  additionalDetails?: Record<string, unknown>;
}

export interface PlayerAchievementEntry {
  id?: string;
  _id?: string;
  playerProfileId?: string;
  level: AchievementLevel;
  title: string;
  sportName: string;
  organizationOrTournament?: string;
  year: number;
  description?: string;
  proofFileId: string;
  proofFileName: string;
  proofMimeType: string;
  verificationStatus?: AchievementVerificationStatus;
  verificationRemarks?: string;
  verifiedByName?: string;
  verifiedAt?: string | null;
}

export interface PlayerProfileSummary {
  hasProfile: boolean;
  id?: string;
  isApproved: boolean;
  approvalStatus: PlayerApprovalStatus | null;
  uniquePlayerId: string | null;
  fullName?: string;
  profilePhotoUrl?: string;
  hasIdentityDoc?: boolean;
  hasAchievementCertificate?: boolean;
  hasVerifiedAchievementCertificate?: boolean;
  hasVerificationBadge?: boolean;
}

export interface PlayerProfileData {
  id: string;
  _id?: string;
  userId?: string;
  uniquePlayerId?: string | null;
  fullName: string;
  profilePhotoUrl?: string;
  profilePhotoFileId?: string | null;
  dateOfBirth: string;
  isMinor: boolean;
  gender: 'Male' | 'Female' | 'Other' | 'Prefer not to say';
  mobileNumber: string;
  email: string;
  city: string;
  state: string;
  country: string;
  fullAddress?: string;
  emergencyContact?: string;
  minorProtection?: {
    isMinor: boolean;
    guardianName: string;
    guardianMobile: string;
    guardianRelation: string;
    guardianConsentAccepted: boolean;
    guardianConsentAt?: string | null;
  };
  identityVerification: {
    verificationMethod: 'AADHAAR' | 'ALTERNATIVE_GOV_ID' | 'NONE';
    aadhaarMasked?: string;
    alternativeIdType?: string;
    alternativeIdMasked?: string;
    hasIdentityDoc: boolean;
    identityDocName?: string;
    identityDocMimeType?: string;
    consentAccepted: boolean;
    consentAcceptedAt?: string | null;
    status: 'NOT_SUBMITTED' | 'PENDING' | 'VERIFIED' | 'REJECTED' | 'INFO_REQUIRED';
    retentionStatus?: 'ACTIVE' | 'DELETION_REQUESTED' | 'PURGED';
    deletionRequestedAt?: string | null;
    remarks?: string;
  };
  privacySettings: {
    showCity: boolean;
    showEmail: boolean;
    showPhone: boolean;
    showAcademyAffiliations: boolean;
    allowPublicSearch: boolean;
  };
  linkedAcademyIds?: string[];
  availabilityStatus?: 'NONE' | 'OPEN_TO_JOIN' | 'LOOKING_FOR_TRIALS';
  availabilityNote?: string;
  approvalStatus: PlayerApprovalStatus;
  hasVerificationBadge?: boolean;
  hasVerifiedAchievementCertificate?: boolean;
  adminRemarks?: string;
  rejectionReason?: string;
  infoRequestReason?: string;
  reviewedByName?: string;
  reviewedAt?: string | null;
  submittedAt?: string | null;
  approvedAt?: string | null;
  hasUnverifiedUpdates?: boolean;
  lastUpdatedFields?: FieldChangeDiff[];
  lastUpdatedAt?: string | null;
  reviewHistory?: Array<{
    action: string;
    status: string;
    remarks: string;
    actorName: string;
    createdAt: string;
  }>;
}

export interface PublicPlayerCardStats {
  summary: {
    tournamentsCount: number;
    matchesCount: number;
    mvpAwards: number;
    runs: number;
    wickets: number;
    raidPoints: number;
    tacklePoints: number;
    goals: number;
    assists: number;
    attackPoints: number;
    blockPoints: number;
  };
  cricket: {
    matches: number;
    runs: number;
    ballsFaced: number;
    fours: number;
    sixes: number;
    highestScore: number;
    battingAverage: number;
    strikeRate: number;
    wickets: number;
    oversBowledBalls: number;
    runsConceded: number;
    bowlingAverage: number;
    economy: number;
    bestBowling: string;
    catches: number;
  };
  kabaddi: {
    matches: number;
    raidPoints: number;
    tacklePoints: number;
    bonusPoints: number;
    superRaids: number;
    superTackles: number;
    totalPoints: number;
  };
  football: {
    matches: number;
    goals: number;
    assists: number;
    saves: number;
    yellowCards: number;
    redCards: number;
  };
  volleyball: {
    matches: number;
    attackPoints: number;
    blockPoints: number;
    serveAces: number;
  };
  matchHistory: Array<{
    matchId: string;
    matchTitle: string;
    sportType: string;
    tournamentName: string;
    teamAName: string;
    teamBName: string;
    status: string;
    matchDate: string | null;
    resultDescription: string;
    performanceSummary: string;
    isMvp: boolean;
  }>;
  tournaments: Array<{
    id: string;
    name: string;
    sportType: string;
    location: string;
    status: string;
    startDate: string | null;
    logoUrl: string;
    teamName: string;
  }>;
}

export interface PublicPlayerProfileData {
  id: string;
  userId?: string;
  username?: string;
  uniquePlayerId: string | null;
  fullName: string;
  profilePhotoUrl: string;
  gender: string;
  isMinor: boolean;
  ageYears?: number | null;
  ageGroupLabel: string;
  city: string;
  state: string;
  country: string;
  email: string;
  mobileNumber: string;
  privacySettings: {
    showCity: boolean;
    showEmail: boolean;
    showPhone: boolean;
    showAcademyAffiliations: boolean;
  };
  isVerifiedPlayer: boolean;
  isIdentityVerified?: boolean;
  hasVerificationBadge?: boolean;
  identityStatus?: 'NOT_SUBMITTED' | 'PENDING' | 'VERIFIED' | 'REJECTED' | 'INFO_REQUIRED';
  availabilityStatus?: 'NONE' | 'OPEN_TO_JOIN' | 'LOOKING_FOR_TRIALS';
  availabilityNote?: string;
  approvedAt?: string | null;
  joinedAt?: string | null;
  followersCount?: number;
  followStatus?: 'NONE' | 'PENDING' | 'ACCEPTED';
  sports: PlayerSportEntry[];
  verifiedAchievements: Array<{
    id: string;
    level: AchievementLevel;
    title: string;
    sportName: string;
    organizationOrTournament: string;
    year: number;
    description: string;
    verificationStatus: 'VERIFIED';
    verifiedAt?: string | null;
  }>;
  linkedAcademies: Array<{
    id: string;
    name: string;
    city: string;
    state: string;
    logoUrl?: string;
    joinedAt?: string | null;
    roleInAcademy?: AcademyRole;
    isVerified?: boolean;
  }>;
  cardStats?: PublicPlayerCardStats;
}

export type AcademyRole = 'OWNER' | 'COACH' | 'MANAGER' | 'PLAYER';

export interface AcademyMembershipData {
  id: string;
  academyId: string;
  userId: string;
  playerProfileId?: string | null;
  uniquePlayerId?: string;
  fullName?: string;
  profilePhotoUrl?: string;
  city?: string;
  state?: string;
  roleInAcademy: AcademyRole;
  status?: 'ACTIVE' | 'REMOVED' | 'LEFT';
  isOwner?: boolean;
  isVerifiedPlayer?: boolean;
  joinedAt?: string | null;
  sports?: Array<{ sportName: string; playingRole?: string }>;
  academy?: {
    id: string;
    name: string;
    city: string;
    state: string;
    logoUrl?: string;
    approvalStatus: string;
    isVerified?: boolean;
  };
}

export interface AcademyConnectionRequestData {
  id: string;
  academyId: string;
  academy?: {
    id: string;
    name: string;
    city: string;
    state: string;
    logoUrl?: string;
    approvalStatus: string;
    isVerified?: boolean;
  } | null;
  userId: string;
  playerProfileId?: string | null;
  uniquePlayerId?: string;
  playerName?: string;
  playerPhotoUrl?: string;
  playerCity?: string;
  playerState?: string;
  isVerifiedPlayer?: boolean;
  direction: 'PLAYER_TO_ACADEMY' | 'ACADEMY_TO_PLAYER';
  requestedRole: 'PLAYER' | 'COACH' | 'MANAGER';
  message?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  rejectionReason?: string;
  reviewedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface AcademyConnectionHistoryItem {
  id: string;
  kind: 'MEMBERSHIP' | 'REQUEST';
  academyId?: string;
  academyName?: string;
  userId?: string;
  playerName?: string;
  uniquePlayerId?: string;
  direction?: 'PLAYER_TO_ACADEMY' | 'ACADEMY_TO_PLAYER';
  status: string;
  roleInAcademy: string;
  reason?: string;
  timestamp?: string | null;
}

// ==================== SPORTS ACADEMIES & REAL-TIME ENQUIRIES ====================

export type AcademyApprovalStatus =
  | 'PENDING_APPROVAL'
  | 'VERIFICATION_PENDING'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'ADDITIONAL_INFO_REQUIRED'
  | 'SUSPENDED';

export interface AcademyImageEntry {
  url: string;
  fileId?: string | null;
  isPrimary?: boolean;
  caption?: string;
}

export interface AcademySportProgram {
  id?: string;
  sportName: string;
  category?: string;
  skillLevels: Array<'Beginner' | 'Intermediate' | 'Advanced'>;
  ageGroups: string[];
  genderBatches: Array<'Boys' | 'Girls'>;
  coachingAvailable?: boolean;
  trainingDays?: string;
  trainingTimings?: string;
  batchCapacity?: number | null;
  coachCount?: number | null;
  coachQualifications?: string;
  feeMode?: 'inherit' | 'exact' | 'starting' | 'contact' | '';
  admissionFee?: number | null;
  monthlyFee?: number | null;
  quarterlyFee?: number | null;
  annualFee?: number | null;
  feeNotes?: string;
}

export interface AcademyCoach {
  id?: string;
  name: string;
  photoUrl?: string;
  sportName?: string;
  role?: string;
  experienceYears?: number | null;
  qualifications?: string;
  achievements?: string;
  bio?: string;
}

export interface AcademyFacilities {
  hostelAvailable: boolean;
  separateBoysGirlsHostel: boolean;
  foodAvailable: boolean;
  transportAvailable: boolean;
  gymFitnessArea: boolean;
  indoorTrainingArea: boolean;
  outdoorGround: boolean;
  swimmingPool: boolean;
  medicalFirstAid: boolean;
  equipmentProvided: boolean;
  changingRooms: boolean;
  washrooms: boolean;
  parkingAvailable: boolean;
}

export interface AcademyHostelDetails {
  available: boolean;
  separateBoysGirls: boolean;
  hostelFee: number | null;
  foodCharges: number | null;
  roomSharingInfo: string;
  detailsText: string;
  photos?: Array<{ url: string; fileId?: string | null }>;
}

export interface AcademyFeeDetails {
  feeDisplayMode: 'exact' | 'starting' | 'contact';
  currency: string;
  admissionFee: number | null;
  monthlyFee: number | null;
  quarterlyFee: number | null;
  halfYearlyFee: number | null;
  annualFee: number | null;
  registrationFee: number | null;
  trialClassAvailable: boolean;
  freeTrialAvailable: boolean;
  trialFee: number | null;
  scholarshipInfo: string;
  notes: string;
}

export interface AcademyData {
  id: string;
  _id?: string;
  name: string;
  logoUrl?: string;
  coverImageUrl?: string;
  canEditCover?: boolean;
  description: string;
  ownerManagerName: string;
  contactMobile: string;
  contactEmail?: string;
  city: string;
  state: string;
  country: string;
  fullAddress: string;
  googleMapsUrl?: string;
  latitude?: number | null;
  longitude?: number | null;
  websiteUrl?: string;
  socialLinks?: {
    instagram?: string;
    youtube?: string;
    facebook?: string;
    twitter?: string;
  };
  establishmentYear?: number | null;
  facilities: AcademyFacilities;
  hostelDetails: AcademyHostelDetails;
  feeDetails: AcademyFeeDetails;
  images: AcademyImageEntry[];
  admissionOpen: boolean;
  approvalStatus: AcademyApprovalStatus;
  hasPendingReverification?: boolean;
  pendingUpdates?: Record<string, unknown> | null;
  lastUpdatedFields?: FieldChangeDiff[];
  lastUpdatedAt?: string | null;
  viewsCount?: number;
  adminRemarks?: string;
  rejectionReason?: string;
  infoRequestReason?: string;
  suspensionReason?: string;
  approvedAt?: string | null;
  submittedAt?: string | null;
  createdAt?: string;
  sports: AcademySportProgram[];
  coaches: AcademyCoach[];
  enquiryStats?: { total: number; unread: number };
  identityVerification?: {
    verificationMethod: 'AADHAAR' | 'ALTERNATIVE_GOV_ID';
    aadhaarMasked?: string;
    alternativeIdType?: string;
    alternativeIdMasked?: string;
    hasIdentityDoc: boolean;
    identityDocName?: string;
    identityDocMimeType?: string;
    status?: string;
    remarks?: string;
  };
  reports?: Array<{
    id: string;
    reason: string;
    details: string;
    status: string;
    createdAt: string;
  }>;
  reviewHistory?: Array<{
    action: string;
    status: string;
    remarks: string;
    actorName: string;
    createdAt: string;
  }>;
}

export interface AcademyTrialBookingMeta {
  sportProgramId?: string;
  sportName: string;
  preferredDate: string;
  preferredSlot: string;
  experienceLevel: string;
  playerUniqueId?: string;
  status: 'REQUESTED' | 'CONFIRMED' | 'RESCHEDULED';
  updatedAt?: string | null;
}

export interface AcademyEnquiryThread {
  id: string;
  academyId: string;
  academyName: string;
  academyOwnerUserId: string;
  enquirerUserId: string;
  enquirerName: string;
  enquirerMobile: string;
  sportInterest?: string;
  ageGroup?: string;
  enquiryKind?: 'GENERAL' | 'TRIAL_BOOKING';
  trialBooking?: AcademyTrialBookingMeta | null;
  lastMessagePreview: string;
  lastMessageAt: string;
  unreadForOwner: number;
  unreadForEnquirer: number;
  status: 'OPEN' | 'CLOSED';
}

export interface AcademyEnquiryMessage {
  id: string;
  threadId: string;
  academyId: string;
  senderUserId: string;
  senderName: string;
  senderRole: 'ENQUIRER' | 'ACADEMY_OWNER';
  message: string;
  isRead: boolean;
  createdAt: string;
}

// ==================== CELEBRATIONS & VERIFICATION AUDIT LOGS ====================

export type CelebrationEntityType = 'player' | 'team' | 'tournament' | 'academy';

export interface ApprovalCelebrationData {
  id: string;
  userId: string;
  entityType: CelebrationEntityType;
  entityId: string;
  entityName: string;
  title: string;
  message: string;
  ctaLabel: string;
  targetRoute: string;
  status: 'pending' | 'seen';
  approvalCycle: number;
  approvedAt: string;
  seenAt?: string | null;
  metadata?: Record<string, unknown>;
}

export interface VerificationAuditLogEntry {
  id: string;
  entityType:
    | 'PLAYER_PROFILE'
    | 'PLAYER_ACHIEVEMENT'
    | 'ACADEMY'
    | 'TOURNAMENT_ORGANISER'
    | 'TEAM'
    | 'RESTRICTED_DOC';
  entityId: string;
  action: string;
  actorUserId: string;
  actorName: string;
  actorRole: string;
  previousStatus?: string;
  newStatus?: string;
  remarks?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

