export type ScoreboardDesignerSport = 'Cricket' | 'Kabaddi' | 'Football' | 'Volleyball' | 'Other';

export type ScoreboardElementKind =
  | 'data_field'
  | 'text'
  | 'image'
  | 'sponsor_logo'
  | 'brand_logo'
  | 'shape'
  | 'icon'
  | 'qr';

export type ScoreboardShapeKind = 'rectangle' | 'rounded_rect' | 'circle' | 'line' | 'divider';

export type ScoreboardBindingKey =
  | 'match.title'
  | 'match.tournamentName'
  | 'match.matchNumber'
  | 'match.venue'
  | 'match.statusPill'
  | 'match.liveIndicator'
  | 'match.timer'
  | 'match.periodLabel'
  | 'match.situationBanner'
  | 'teamA.name'
  | 'teamA.shortName'
  | 'teamA.logo'
  | 'teamA.colorBar'
  | 'teamA.score'
  | 'teamA.subLine'
  | 'teamB.name'
  | 'teamB.shortName'
  | 'teamB.logo'
  | 'teamB.colorBar'
  | 'teamB.score'
  | 'teamB.subLine'
  | 'cricket.runs'
  | 'cricket.wickets'
  | 'cricket.overs'
  | 'cricket.crr'
  | 'cricket.rrr'
  | 'cricket.target'
  | 'cricket.battingTeam'
  | 'cricket.batsmen'
  | 'cricket.batsman1'
  | 'cricket.batsman2'
  | 'cricket.bowler'
  | 'cricket.lastOver'
  | 'football.goalsA'
  | 'football.goalsB'
  | 'football.clock'
  | 'football.half'
  | 'football.cardsA'
  | 'football.cardsB'
  | 'football.goalEvents'
  | 'kabaddi.pointsA'
  | 'kabaddi.pointsB'
  | 'kabaddi.raidPoints'
  | 'kabaddi.tacklePoints'
  | 'kabaddi.bonusAllOut'
  | 'kabaddi.clock'
  | 'kabaddi.half'
  | 'kabaddi.raidTimer'
  | 'volleyball.setsScore'
  | 'volleyball.currentSetPointsA'
  | 'volleyball.currentSetPointsB'
  | 'volleyball.servingIndicator';

export interface ScoreboardLibraryItemMeta {
  id: string;
  label: string;
  category: 'match' | 'team' | 'cricket' | 'football' | 'kabaddi' | 'volleyball' | 'design';
  sportFilter?: ScoreboardDesignerSport | 'ALL';
  kind: ScoreboardElementKind;
  bindingKey?: ScoreboardBindingKey;
  shapeKind?: ScoreboardShapeKind;
  defaultW: number;
  defaultH: number;
  sampleText?: string;
}

export const SCOREBOARD_ELEMENT_LIBRARY: readonly ScoreboardLibraryItemMeta[] = [
  { id: 'lib_match_title', label: 'Match Title', category: 'match', sportFilter: 'ALL', kind: 'data_field', bindingKey: 'match.title', defaultW: 240, defaultH: 30, sampleText: 'TEAM A vs TEAM B' },
  { id: 'lib_tournament_name', label: 'Tournament Name', category: 'match', sportFilter: 'ALL', kind: 'data_field', bindingKey: 'match.tournamentName', defaultW: 220, defaultH: 26, sampleText: 'CHAMPIONSHIP 2026' },
  { id: 'lib_match_number', label: 'Match Number', category: 'match', sportFilter: 'ALL', kind: 'data_field', bindingKey: 'match.matchNumber', defaultW: 110, defaultH: 24, sampleText: 'MATCH #1' },
  { id: 'lib_venue', label: 'Venue', category: 'match', sportFilter: 'ALL', kind: 'data_field', bindingKey: 'match.venue', defaultW: 180, defaultH: 24, sampleText: 'MAIN ARENA' },
  { id: 'lib_status', label: 'Match Status', category: 'match', sportFilter: 'ALL', kind: 'data_field', bindingKey: 'match.statusPill', defaultW: 90, defaultH: 28, sampleText: 'LIVE' },
  { id: 'lib_live_indicator', label: 'Live Indicator', category: 'match', sportFilter: 'ALL', kind: 'data_field', bindingKey: 'match.liveIndicator', defaultW: 86, defaultH: 28, sampleText: 'LIVE' },
  { id: 'lib_match_timer', label: 'Match Timer', category: 'match', sportFilter: 'ALL', kind: 'data_field', bindingKey: 'match.timer', defaultW: 110, defaultH: 32, sampleText: '12:40' },
  { id: 'lib_period_info', label: 'Half / Period / Set', category: 'match', sportFilter: 'ALL', kind: 'data_field', bindingKey: 'match.periodLabel', defaultW: 120, defaultH: 26, sampleText: '1ST INN' },
  { id: 'lib_situation', label: 'Situation Banner', category: 'match', sportFilter: 'ALL', kind: 'data_field', bindingKey: 'match.situationBanner', defaultW: 320, defaultH: 26, sampleText: 'NEED 24 OFF 12B' },

  { id: 'lib_teamA_name', label: 'Team A Name', category: 'team', sportFilter: 'ALL', kind: 'data_field', bindingKey: 'teamA.name', defaultW: 170, defaultH: 34, sampleText: 'TEAM A' },
  { id: 'lib_teamA_abbr', label: 'Team A Abbr', category: 'team', sportFilter: 'ALL', kind: 'data_field', bindingKey: 'teamA.shortName', defaultW: 78, defaultH: 34, sampleText: 'TMA' },
  { id: 'lib_teamA_logo', label: 'Team A Logo', category: 'team', sportFilter: 'ALL', kind: 'data_field', bindingKey: 'teamA.logo', defaultW: 44, defaultH: 44 },
  { id: 'lib_teamA_color', label: 'Team A Colour Bar', category: 'team', sportFilter: 'ALL', kind: 'data_field', bindingKey: 'teamA.colorBar', defaultW: 10, defaultH: 48 },
  { id: 'lib_teamA_score', label: 'Team A Score', category: 'team', sportFilter: 'ALL', kind: 'data_field', bindingKey: 'teamA.score', defaultW: 110, defaultH: 40, sampleText: '148/4' },
  { id: 'lib_teamA_sub', label: 'Team A Sub Info', category: 'team', sportFilter: 'ALL', kind: 'data_field', bindingKey: 'teamA.subLine', defaultW: 170, defaultH: 24, sampleText: '16.2/20 OV' },
  { id: 'lib_teamB_name', label: 'Team B Name', category: 'team', sportFilter: 'ALL', kind: 'data_field', bindingKey: 'teamB.name', defaultW: 170, defaultH: 34, sampleText: 'TEAM B' },
  { id: 'lib_teamB_abbr', label: 'Team B Abbr', category: 'team', sportFilter: 'ALL', kind: 'data_field', bindingKey: 'teamB.shortName', defaultW: 78, defaultH: 34, sampleText: 'TMB' },
  { id: 'lib_teamB_logo', label: 'Team B Logo', category: 'team', sportFilter: 'ALL', kind: 'data_field', bindingKey: 'teamB.logo', defaultW: 44, defaultH: 44 },
  { id: 'lib_teamB_color', label: 'Team B Colour Bar', category: 'team', sportFilter: 'ALL', kind: 'data_field', bindingKey: 'teamB.colorBar', defaultW: 10, defaultH: 48 },
  { id: 'lib_teamB_score', label: 'Team B Score', category: 'team', sportFilter: 'ALL', kind: 'data_field', bindingKey: 'teamB.score', defaultW: 110, defaultH: 40, sampleText: '132/7' },
  { id: 'lib_teamB_sub', label: 'Team B Sub Info', category: 'team', sportFilter: 'ALL', kind: 'data_field', bindingKey: 'teamB.subLine', defaultW: 170, defaultH: 24, sampleText: 'BOWLING' },

  { id: 'lib_cric_runs', label: 'Runs', category: 'cricket', sportFilter: 'Cricket', kind: 'data_field', bindingKey: 'cricket.runs', defaultW: 80, defaultH: 34, sampleText: '148' },
  { id: 'lib_cric_wickets', label: 'Wickets', category: 'cricket', sportFilter: 'Cricket', kind: 'data_field', bindingKey: 'cricket.wickets', defaultW: 60, defaultH: 34, sampleText: '4' },
  { id: 'lib_cric_overs', label: 'Overs', category: 'cricket', sportFilter: 'Cricket', kind: 'data_field', bindingKey: 'cricket.overs', defaultW: 96, defaultH: 28, sampleText: '16.2/20' },
  { id: 'lib_cric_crr', label: 'Current Run Rate', category: 'cricket', sportFilter: 'Cricket', kind: 'data_field', bindingKey: 'cricket.crr', defaultW: 110, defaultH: 26, sampleText: 'CRR 9.06' },
  { id: 'lib_cric_rrr', label: 'Required Run Rate', category: 'cricket', sportFilter: 'Cricket', kind: 'data_field', bindingKey: 'cricket.rrr', defaultW: 110, defaultH: 26, sampleText: 'RRR 8.40' },
  { id: 'lib_cric_target', label: 'Target', category: 'cricket', sportFilter: 'Cricket', kind: 'data_field', bindingKey: 'cricket.target', defaultW: 110, defaultH: 26, sampleText: 'TGT 185' },
  { id: 'lib_cric_bat_team', label: 'Batting Team', category: 'cricket', sportFilter: 'Cricket', kind: 'data_field', bindingKey: 'cricket.battingTeam', defaultW: 150, defaultH: 30, sampleText: 'BAT: TMA' },
  { id: 'lib_cric_batters', label: 'Current Batsmen', category: 'cricket', sportFilter: 'Cricket', kind: 'data_field', bindingKey: 'cricket.batsmen', defaultW: 250, defaultH: 26, sampleText: 'SHARMA 54(31) · PATEL 22(14)' },
  { id: 'lib_cric_bat1', label: 'Striker Batter', category: 'cricket', sportFilter: 'Cricket', kind: 'data_field', bindingKey: 'cricket.batsman1', defaultW: 165, defaultH: 26, sampleText: '* SHARMA 54 (31)' },
  { id: 'lib_cric_bat2', label: 'Non-Striker Batter', category: 'cricket', sportFilter: 'Cricket', kind: 'data_field', bindingKey: 'cricket.batsman2', defaultW: 165, defaultH: 26, sampleText: 'PATEL 22 (14)' },
  { id: 'lib_cric_bowler', label: 'Bowler Info', category: 'cricket', sportFilter: 'Cricket', kind: 'data_field', bindingKey: 'cricket.bowler', defaultW: 180, defaultH: 26, sampleText: 'KHAN 2-24 (3.2)' },
  { id: 'lib_cric_over', label: 'Last Over Summary', category: 'cricket', sportFilter: 'Cricket', kind: 'data_field', bindingKey: 'cricket.lastOver', defaultW: 210, defaultH: 26, sampleText: '1 · 4 · W · 0 · 6 · 1' },

  { id: 'lib_fb_goalsA', label: 'Team A Goals', category: 'football', sportFilter: 'Football', kind: 'data_field', bindingKey: 'football.goalsA', defaultW: 72, defaultH: 38, sampleText: '2' },
  { id: 'lib_fb_goalsB', label: 'Team B Goals', category: 'football', sportFilter: 'Football', kind: 'data_field', bindingKey: 'football.goalsB', defaultW: 72, defaultH: 38, sampleText: '1' },
  { id: 'lib_fb_clock', label: 'Match Timer', category: 'football', sportFilter: 'Football', kind: 'data_field', bindingKey: 'football.clock', defaultW: 98, defaultH: 32, sampleText: '64:18' },
  { id: 'lib_fb_half', label: 'Match Half', category: 'football', sportFilter: 'Football', kind: 'data_field', bindingKey: 'football.half', defaultW: 90, defaultH: 26, sampleText: '2ND HALF' },
  { id: 'lib_fb_cardsA', label: 'Team A Cards (Y/R)', category: 'football', sportFilter: 'Football', kind: 'data_field', bindingKey: 'football.cardsA', defaultW: 110, defaultH: 24, sampleText: 'YC 1 · RC 0' },
  { id: 'lib_fb_cardsB', label: 'Team B Cards (Y/R)', category: 'football', sportFilter: 'Football', kind: 'data_field', bindingKey: 'football.cardsB', defaultW: 110, defaultH: 24, sampleText: 'YC 2 · RC 0' },
  { id: 'lib_fb_events', label: 'Goal Events Line', category: 'football', sportFilter: 'Football', kind: 'data_field', bindingKey: 'football.goalEvents', defaultW: 240, defaultH: 24, sampleText: "23' Goal · 59' Goal" },

  { id: 'lib_kbd_ptsA', label: 'Team A Points', category: 'kabaddi', sportFilter: 'Kabaddi', kind: 'data_field', bindingKey: 'kabaddi.pointsA', defaultW: 76, defaultH: 38, sampleText: '34' },
  { id: 'lib_kbd_ptsB', label: 'Team B Points', category: 'kabaddi', sportFilter: 'Kabaddi', kind: 'data_field', bindingKey: 'kabaddi.pointsB', defaultW: 76, defaultH: 38, sampleText: '29' },
  { id: 'lib_kbd_raid', label: 'Raid Points', category: 'kabaddi', sportFilter: 'Kabaddi', kind: 'data_field', bindingKey: 'kabaddi.raidPoints', defaultW: 150, defaultH: 24, sampleText: 'RAID: 18 vs 14' },
  { id: 'lib_kbd_tackle', label: 'Tackle Points', category: 'kabaddi', sportFilter: 'Kabaddi', kind: 'data_field', bindingKey: 'kabaddi.tacklePoints', defaultW: 150, defaultH: 24, sampleText: 'TACKLE: 10 vs 11' },
  { id: 'lib_kbd_bonus', label: 'Bonus / All-Out', category: 'kabaddi', sportFilter: 'Kabaddi', kind: 'data_field', bindingKey: 'kabaddi.bonusAllOut', defaultW: 190, defaultH: 24, sampleText: 'B 4 / AO 2 vs B 2 / AO 0' },
  { id: 'lib_kbd_clock', label: 'Kabaddi Timer', category: 'kabaddi', sportFilter: 'Kabaddi', kind: 'data_field', bindingKey: 'kabaddi.clock', defaultW: 100, defaultH: 32, sampleText: '14:22' },
  { id: 'lib_kbd_half', label: 'Kabaddi Half', category: 'kabaddi', sportFilter: 'Kabaddi', kind: 'data_field', bindingKey: 'kabaddi.half', defaultW: 100, defaultH: 24, sampleText: '2ND HALF' },
  { id: 'lib_kbd_raid_tmr', label: 'Raid Timer Info', category: 'kabaddi', sportFilter: 'Kabaddi', kind: 'data_field', bindingKey: 'kabaddi.raidTimer', defaultW: 120, defaultH: 26, sampleText: 'RAID 22s' },

  { id: 'lib_vb_sets', label: 'Sets Won (S1 - S2)', category: 'volleyball', sportFilter: 'Volleyball', kind: 'data_field', bindingKey: 'volleyball.setsScore', defaultW: 130, defaultH: 30, sampleText: 'SETS 2 - 1' },
  { id: 'lib_vb_ptsA', label: 'Team A Set Points', category: 'volleyball', sportFilter: 'Volleyball', kind: 'data_field', bindingKey: 'volleyball.currentSetPointsA', defaultW: 76, defaultH: 38, sampleText: '21' },
  { id: 'lib_vb_ptsB', label: 'Team B Set Points', category: 'volleyball', sportFilter: 'Volleyball', kind: 'data_field', bindingKey: 'volleyball.currentSetPointsB', defaultW: 76, defaultH: 38, sampleText: '19' },
  { id: 'lib_vb_serve', label: 'Serving Indicator', category: 'volleyball', sportFilter: 'Volleyball', kind: 'data_field', bindingKey: 'volleyball.servingIndicator', defaultW: 130, defaultH: 26, sampleText: 'SERVE: TEAM A' },

  { id: 'lib_custom_text', label: 'Custom Text Label', category: 'design', sportFilter: 'ALL', kind: 'text', defaultW: 160, defaultH: 30, sampleText: 'MATCHDAY LIVE' },
  { id: 'lib_rect_box', label: 'Panel / Background Box', category: 'design', sportFilter: 'ALL', kind: 'shape', shapeKind: 'rounded_rect', defaultW: 320, defaultH: 80 },
  { id: 'lib_circle', label: 'Badge Circle', category: 'design', sportFilter: 'ALL', kind: 'shape', shapeKind: 'circle', defaultW: 48, defaultH: 48 },
  { id: 'lib_divider', label: 'Divider Line', category: 'design', sportFilter: 'ALL', kind: 'shape', shapeKind: 'divider', defaultW: 4, defaultH: 52 },
  { id: 'lib_brand_logo', label: 'Broadcast Brand Logo', category: 'design', sportFilter: 'ALL', kind: 'brand_logo', defaultW: 54, defaultH: 44 },
  { id: 'lib_sponsor_logo', label: 'Sponsor Logo Slot', category: 'design', sportFilter: 'ALL', kind: 'sponsor_logo', defaultW: 96, defaultH: 40 },
  { id: 'lib_custom_image', label: 'Custom Image / Badge', category: 'design', sportFilter: 'ALL', kind: 'image', defaultW: 80, defaultH: 48 },
  { id: 'lib_icon', label: 'Sport Icon', category: 'design', sportFilter: 'ALL', kind: 'icon', defaultW: 36, defaultH: 36 },
  { id: 'lib_qr', label: 'QR Code Block', category: 'design', sportFilter: 'ALL', kind: 'qr', defaultW: 64, defaultH: 64 },
];

export interface CustomScoreboardElement {
  id: string;
  kind: ScoreboardElementKind;
  layerName: string;
  bindingKey?: ScoreboardBindingKey;
  groupId?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  locked: boolean;
  visible: boolean;
  marginTop?: number;
  marginRight?: number;
  marginBottom?: number;
  marginLeft?: number;
  paddingX?: number;
  paddingY?: number;
  text?: string;
  imageUrl?: string;
  objectFit?: 'contain' | 'cover' | 'fill';
  shapeKind?: ScoreboardShapeKind;
  iconName?: string;
  qrUrl?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: string;
  fontColor?: string;
  textAlign?: 'left' | 'center' | 'right';
  verticalAlign?: 'top' | 'middle' | 'bottom';
  letterSpacing?: number;
  lineHeight?: number;
  textShadow?: string;
  textOutlineWidth?: number;
  textOutlineColor?: string;
  textTransform?: 'none' | 'uppercase' | 'lowercase';
  backgroundColor?: string;
  backgroundOpacity?: number;
  gradientEnabled?: boolean;
  gradientFrom?: string;
  gradientTo?: string;
  gradientAngle?: number;
  opacity?: number;
  borderWidth?: number;
  borderColor?: string;
  borderStyle?: 'solid' | 'dashed' | 'dotted';
  borderRadius?: number;
  boxShadow?: string;
  glowColor?: string;
  glowIntensity?: number;
}

export interface CustomScoreboardGroupMeta {
  groupId: string;
  name: string;
  locked?: boolean;
  visible?: boolean;
}

export interface CustomScoreboardCanvasConfig {
  useCanvasLayout: boolean;
  canvasWidth: number;
  canvasHeight: number;
  gridSize: number;
  snapToGrid: boolean;
  showGrid: boolean;
  backgroundColor?: string;
  backgroundOpacity?: number;
  borderRadius?: number;
  elements: CustomScoreboardElement[];
  groups: CustomScoreboardGroupMeta[];
}

export const DEFAULT_CANVAS_LANDSCAPE_WIDTH = 1180;
export const DEFAULT_CANVAS_LANDSCAPE_HEIGHT = 132;
export const DEFAULT_CANVAS_PORTRAIT_WIDTH = 960;
export const DEFAULT_CANVAS_PORTRAIT_HEIGHT = 176;

export const DEFAULT_CUSTOM_CANVAS_CONFIG: CustomScoreboardCanvasConfig = {
  useCanvasLayout: false,
  canvasWidth: DEFAULT_CANVAS_LANDSCAPE_WIDTH,
  canvasHeight: DEFAULT_CANVAS_LANDSCAPE_HEIGHT,
  gridSize: 10,
  snapToGrid: true,
  showGrid: true,
  backgroundColor: '#090D1A',
  backgroundOpacity: 0.94,
  borderRadius: 12,
  elements: [],
  groups: [],
};

// Lower-Third Dynamic Replacement System (8 Categories + Priority + Scheduler)
export type LowerThirdCategory =
  | 'advertisement'
  | 'sponsor_banner'
  | 'promotional_offer'
  | 'custom_announcement'
  | 'tournament_promo'
  | 'team_announcement'
  | 'broadcaster_message'
  | 'emergency_info';

export const LOWER_THIRD_CATEGORY_META: ReadonlyArray<{
  id: LowerThirdCategory;
  label: string;
  shortLabel: string;
  accentHex: string;
  description: string;
}> = [
  { id: 'advertisement', label: 'Advertisement Banner', shortLabel: 'Advertisement', accentHex: '#F59E0B', description: 'Image, text, CTA & QR sponsor ad strip' },
  { id: 'sponsor_banner', label: 'Sponsor Showcase Banner', shortLabel: 'Sponsor Banner', accentHex: '#EA580C', description: 'Featured match partner branding strip' },
  { id: 'promotional_offer', label: 'Promotional Offer', shortLabel: 'Promo Offer', accentHex: '#10B981', description: 'Discount tag, coupon code & live countdown' },
  { id: 'custom_announcement', label: 'Custom Announcement', shortLabel: 'Announcement', accentHex: '#38BDF8', description: 'Static or scrolling ticker announcement' },
  { id: 'tournament_promo', label: 'Tournament Promo', shortLabel: 'Tournament', accentHex: '#A855F7', description: 'Next match, fixture hype & championship info' },
  { id: 'team_announcement', label: 'Team Announcement', shortLabel: 'Team News', accentHex: '#3B82F6', description: 'Squad spotlight, lineup or milestone banner' },
  { id: 'broadcaster_message', label: 'Broadcaster Message', shortLabel: 'Broadcaster', accentHex: '#EC4899', description: 'Channel handle, commentary or viewer prompt' },
  { id: 'emergency_info', label: 'Emergency / Urgent Notice', shortLabel: 'Emergency', accentHex: '#EF4444', description: 'Highest-priority rain, delay or safety alert' },
];

export type LowerThirdTransitionType =
  | 'slide-up'
  | 'slide-down'
  | 'slide-left'
  | 'slide-right'
  | 'fade'
  | 'scale'
  | 'slide-fade'
  | 'none';

export const LOWER_THIRD_TRANSITIONS: readonly LowerThirdTransitionType[] = [
  'slide-up',
  'slide-down',
  'slide-left',
  'slide-right',
  'fade',
  'scale',
  'slide-fade',
  'none',
];

export type LowerThirdPositionPreset =
  | 'scoreboard_area'
  | 'bottom-center'
  | 'bottom-left'
  | 'bottom-right'
  | 'top-center'
  | 'top-left'
  | 'top-right'
  | 'center'
  | 'custom';

export interface LowerThirdGeometryVariant {
  positionPreset: LowerThirdPositionPreset;
  widthMode: 'match_scoreboard' | 'percent' | 'px';
  widthValue: number;
  minWidthPx: number;
  maxWidthPx: number;
  heightPx: number;
  xPct: number;
  yPct: number;
  paddingX: number;
  paddingY: number;
  fontSizePx: number;
}

export const DEFAULT_LOWER_THIRD_LANDSCAPE: LowerThirdGeometryVariant = {
  positionPreset: 'scoreboard_area',
  widthMode: 'match_scoreboard',
  widthValue: 90,
  minWidthPx: 420,
  maxWidthPx: 1480,
  heightPx: 104,
  xPct: 5,
  yPct: 82,
  paddingX: 20,
  paddingY: 12,
  fontSizePx: 20,
};

export const DEFAULT_LOWER_THIRD_PORTRAIT: LowerThirdGeometryVariant = {
  positionPreset: 'scoreboard_area',
  widthMode: 'match_scoreboard',
  widthValue: 98,
  minWidthPx: 260,
  maxWidthPx: 980,
  heightPx: 120,
  xPct: 1,
  yPct: 78,
  paddingX: 14,
  paddingY: 10,
  fontSizePx: 16,
};

export interface LowerThirdOutputTargets {
  obs: boolean;
  viewer: boolean;
  portrait: boolean;
  landscape: boolean;
}

export interface LowerThirdAnimationSettings {
  entryTransition: LowerThirdTransitionType;
  exitTransition: LowerThirdTransitionType;
  durationMs: number;
  delayMs: number;
}

export interface LowerThirdOverlayTemplate {
  id: string;
  name: string;
  category: LowerThirdCategory;
  badgeText: string;
  headline: string;
  subtitle: string;
  ctaText: string;
  ctaUrl: string;
  imageUrl: string;
  imageFit: 'contain' | 'cover' | 'fill';
  qrUrl: string;
  discountText?: string;
  couponCode?: string;
  countdownEndIso?: string;
  validUntilText?: string;
  tickerMode: boolean;
  tickerSpeedPxPerSec: number;
  backgroundColor: string;
  backgroundOpacity: number;
  gradientEnabled: boolean;
  gradientFrom: string;
  gradientTo: string;
  gradientAngle: number;
  accentColor: string;
  textColor: string;
  borderColor: string;
  borderWidth: number;
  borderRadius: number;
  shadowEnabled: boolean;
  glowColor: string;
  glowIntensity: number;
  backdropBlurPx: number;
  fontFamily: 'display' | 'sans' | 'mono';
  fontWeight: 'bold' | 'extrabold' | 'black';
  durationSeconds: number;
  replaceScoreboardArea: boolean;
  outputTargets: LowerThirdOutputTargets;
  animation: LowerThirdAnimationSettings;
  landscape: LowerThirdGeometryVariant;
  portrait: LowerThirdGeometryVariant;
}

export type LowerThirdMatchEventTrigger =
  | 'OVER_END'
  | 'INNINGS_BREAK'
  | 'TIMEOUT'
  | 'HALF_TIME'
  | 'SET_BREAK'
  | 'MATCH_STARTING'
  | 'MATCH_COMPLETED';

export type LowerThirdTriggerKind = 'time_interval' | 'time_window' | 'match_event';

export interface LowerThirdAutoRule {
  id: string;
  name: string;
  enabled: boolean;
  triggerKind: LowerThirdTriggerKind;
  intervalMinutes: number;
  startTimeIso?: string;
  endTimeIso?: string;
  matchEvent?: LowerThirdMatchEventTrigger;
  durationSeconds: number;
  skipDuringCriticalPlay: boolean;
  overlayId: string;
  lastTriggeredAtIso?: string | null;
}

export type LowerThirdTriggerSource =
  | 'emergency'
  | 'manual_announcement'
  | 'manual_ad'
  | 'scheduled_time'
  | 'scheduled_event';

export const LOWER_THIRD_PRIORITY = {
  EMERGENCY_INFO: 100,
  MANUAL_ANNOUNCEMENT: 80,
  MANUAL_AD: 60,
  SCHEDULED_OVERLAY: 40,
  MATCH_SCOREBOARD: 20,
  DEFAULT_FALLBACK: 10,
} as const;

export interface ActiveLowerThirdState {
  instanceId: string;
  overlayId: string;
  priority: number;
  triggerSource: LowerThirdTriggerSource;
  triggerEventKey?: LowerThirdMatchEventTrigger;
  startedAtIso: string;
  expiresAtIso: string | null;
  durationSeconds: number;
  overlay: LowerThirdOverlayTemplate;
}

export interface LowerThirdSystemConfig {
  scoreboardVisible: boolean;
  autoOverlaysPaused: boolean;
  activeTemplateId?: string;
  activeTemplateName?: string;
  activeTemplateVersion?: number;
  activeOverlay: ActiveLowerThirdState | null;
  savedOverlays: LowerThirdOverlayTemplate[];
  autoRules: LowerThirdAutoRule[];
}

export const DEFAULT_LOWER_THIRD_SYSTEM: LowerThirdSystemConfig = {
  scoreboardVisible: true,
  autoOverlaysPaused: false,
  activeTemplateId: '',
  activeTemplateName: '',
  activeTemplateVersion: 1,
  activeOverlay: null,
  savedOverlays: [],
  autoRules: [],
};

export interface ScoreboardTemplateRecord {
  id: string;
  name: string;
  description: string;
  sport: ScoreboardDesignerSport | 'All';
  scope: 'global' | 'tournament' | 'match';
  tournamentId?: string | null;
  matchId?: string | null;
  isDefault: boolean;
  status: 'draft' | 'published';
  version: number;
  draftConfig: Record<string, unknown>;
  publishedConfig: Record<string, unknown>;
  previousPublishedConfig?: Record<string, unknown> | null;
  createdByName?: string;
  updatedByName?: string;
  createdAt?: string;
  updatedAt?: string;
}
