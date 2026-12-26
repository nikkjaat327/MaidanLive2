export type StoryAdjustKey =
  | 'brightness'
  | 'contrast'
  | 'saturation'
  | 'temperature'
  | 'highlights'
  | 'shadows'
  | 'sharpness'
  | 'fade'
  | 'vignette';

export type StoryAdjustValues = Record<StoryAdjustKey, number>;

export type StoryFontStyle = 'classic' | 'serif' | 'boldItalic' | 'mono' | 'condensed';
export type StoryTextBgStyle = 'none' | 'solid' | 'translucent' | 'warm' | 'neon';
export type StoryTextAlign = 'left' | 'center' | 'right';

export type EntityMentionStyleVariant =
  | 'glass-dark'
  | 'orange-accent'
  | 'white-pill'
  | 'outline-neon';

export const ENTITY_STYLE_VARIANTS: EntityMentionStyleVariant[] = [
  'glass-dark',
  'orange-accent',
  'white-pill',
  'outline-neon',
];

export type StoryStickerType =
  | 'emoji'
  | 'badge'
  | 'gif'
  | 'frame'
  | 'cutout'
  | 'highlight'
  | 'countdown'
  | 'questions'
  | 'poll'
  | 'link'
  | 'hashtag'
  | 'location'
  | 'match_prediction'
  | 'watch_live'
  | 'join_tournament'
  | 'player_achievement'
  | 'match_countdown'
  | 'tournament_countdown'
  | 'team_academy_tag'
  | 'match_result'
  | 'scoreboard'
  | 'player_id_card'
  | 'find_teammates'
  | 'live_score'
  | 'player_stats'
  | 'entity_mention'
  | 'academy_spotlight'
  | 'challenge_card'
  | 'sports_moment'
  | 'match_memory_card';

export interface LiveScoreStickerSnapshot {
  matchId: string;
  streamId: string;
  tournamentId: string | null;
  tournamentName: string;
  matchTitle: string;
  sportType: string;
  status: 'UPCOMING' | 'LIVE' | 'ENDED';
  isLive: boolean;
  venue: string;
  teamAName: string;
  teamALogo: string;
  teamAScoreLabel: string;
  teamASubLabel: string;
  teamBName: string;
  teamBLogo: string;
  teamBScoreLabel: string;
  teamBSubLabel: string;
  statusFooter: string;
  updatedAt: string;
}

export interface VerifiedStatItem {
  key: string;
  label: string;
  value: string | number;
}

export interface VerifiedPlayerStatsSnapshot {
  hasVerifiedProfile: boolean;
  playerProfileId: string | null;
  uniquePlayerId: string | null;
  fullName: string;
  avatarUrl: string;
  city: string;
  verified: boolean;
  availableSports: string[];
  selectedSport: string;
  matchesCount: number;
  seasonLabel: string;
  stats: VerifiedStatItem[];
  verifiedAt: string;
}

export interface AcademySpotlightTemplate {
  id: string;
  label: string;
  headline: string;
  defaultCtaType: 'view_academy' | 'contact_academy' | 'book_trial' | 'explore_programs';
  defaultCtaLabel: string;
  accent: string;
}

export const ACADEMY_SPOTLIGHT_TEMPLATES: AcademySpotlightTemplate[] = [
  { id: 'training_session', label: 'Training Session', headline: 'LIVE TRAINING SESSION', defaultCtaType: 'view_academy', defaultCtaLabel: 'View Academy', accent: '#FF6B00' },
  { id: 'new_admissions', label: 'New Admissions', headline: 'ADMISSIONS OPEN', defaultCtaType: 'contact_academy', defaultCtaLabel: 'Contact Academy', accent: '#22C55E' },
  { id: 'upcoming_trials', label: 'Upcoming Trials', headline: 'UPCOMING TRIALS', defaultCtaType: 'book_trial', defaultCtaLabel: 'Book Trial', accent: '#3B82F6' },
  { id: 'player_achievements', label: 'Player Achievements', headline: 'ACADEMY PRIDE', defaultCtaType: 'view_academy', defaultCtaLabel: 'View Academy', accent: '#F59E0B' },
  { id: 'facilities', label: 'Academy Facilities', headline: 'WORLD-CLASS FACILITIES', defaultCtaType: 'view_academy', defaultCtaLabel: 'View Academy', accent: '#06B6D4' },
  { id: 'coaching_staff', label: 'Coaching Staff', headline: 'EXPERT COACHING STAFF', defaultCtaType: 'explore_programs', defaultCtaLabel: 'Explore Programs', accent: '#8B5CF6' },
  { id: 'sports_programs', label: 'Sports Programs', headline: 'TRAINING PROGRAMS', defaultCtaType: 'explore_programs', defaultCtaLabel: 'Explore Programs', accent: '#EC4899' },
  { id: 'announcements', label: 'Academy Announcements', headline: 'OFFICIAL ANNOUNCEMENT', defaultCtaType: 'view_academy', defaultCtaLabel: 'View Academy', accent: '#EF4444' },
];

export interface BaseCanvasItem {
  id: string;
  x: number; // % 0..100
  y: number; // % 0..100
  scale: number; // 0.35..4
  rotation: number; // degrees -180..180
  zIndex: number;
}

export interface StoryTextLayer extends BaseCanvasItem {
  kind: 'text';
  text: string;
  color: string;
  fontStyle: StoryFontStyle;
  bgStyle: StoryTextBgStyle;
  align: StoryTextAlign;
}

export interface StoryStickerLayer extends BaseCanvasItem {
  kind: 'sticker';
  stickerType: StoryStickerType;
  label: string;
  primaryText?: string;
  secondaryText?: string;
  optionA?: string;
  optionB?: string;
  scoreA?: string;
  scoreB?: string;
  accentColor?: string;
  subtitle?: string;
  // Ecosystem interactive fields
  isInteractiveOverlay?: boolean;
  entityType?: 'team' | 'academy' | 'tournament';
  entityId?: string;
  logoUrl?: string;
  isVerified?: boolean;
  styleVariant?: EntityMentionStyleVariant;
  matchId?: string;
  streamId?: string;
  tournamentId?: string;
  academyId?: string;
  teamId?: string;
  playerProfileId?: string;
  challengeId?: string;
  matchMemoryId?: string;
  displayMode?: 'compact' | 'expanded';
  scoreSnapshot?: LiveScoreStickerSnapshot;
  statsSnapshot?: VerifiedPlayerStatsSnapshot;
  selectedStatKeys?: string[];
  sport?: string;
  templateId?: string;
  ctaType?: string;
  ctaLabel?: string;
  milestoneKey?: string;
}

export type StoryMediaShape = 'rounded' | 'square' | 'circle' | 'pill' | 'heart' | 'star';

export const MEDIA_SHAPE_CYCLE: StoryMediaShape[] = [
  'rounded',
  'square',
  'circle',
  'pill',
  'heart',
  'star',
];

export const MEDIA_SHAPE_LABELS: Record<StoryMediaShape, string> = {
  rounded: 'Rounded',
  square: 'Square',
  circle: 'Circle',
  pill: 'Pill',
  heart: 'Heart',
  star: 'Star',
};

export interface StoryMediaLayer extends BaseCanvasItem {
  kind: 'media';
  mediaType: 'image' | 'video';
  previewUrl: string;
  file?: File;
  aspectRatio: number; // width / height
  shape?: StoryMediaShape;
}

export type StoryLayerItem = StoryTextLayer | StoryStickerLayer | StoryMediaLayer;

export const DEFAULT_STORY_ADJUST: StoryAdjustValues = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  temperature: 0,
  highlights: 0,
  shadows: 0,
  sharpness: 0,
  fade: 0,
  vignette: 0,
};

export interface FilterPreset {
  key: string;
  label: string;
  brightness: number;
  contrast: number;
  saturate: number;
  sepia: number;
  hue: number;
  grayscale: number;
}

export const STORY_FILTER_PRESETS: FilterPreset[] = [
  { key: 'normal', label: 'Normal', brightness: 100, contrast: 100, saturate: 100, sepia: 0, hue: 0, grayscale: 0 },
  { key: 'vibrant', label: 'Vibrant', brightness: 104, contrast: 112, saturate: 140, sepia: 0, hue: 0, grayscale: 0 },
  { key: 'warm', label: 'Warm', brightness: 104, contrast: 106, saturate: 118, sepia: 28, hue: -4, grayscale: 0 },
  { key: 'cool', label: 'Cool', brightness: 102, contrast: 108, saturate: 95, sepia: 0, hue: 14, grayscale: 0 },
  { key: 'cinema', label: 'Cinema', brightness: 96, contrast: 122, saturate: 112, sepia: 12, hue: -6, grayscale: 0 },
  { key: 'golden', label: 'Golden', brightness: 106, contrast: 110, saturate: 128, sepia: 22, hue: -8, grayscale: 0 },
  { key: 'crisp', label: 'Crisp', brightness: 103, contrast: 124, saturate: 114, sepia: 0, hue: 0, grayscale: 0 },
  { key: 'fade', label: 'Soft Fade', brightness: 108, contrast: 88, saturate: 88, sepia: 10, hue: 0, grayscale: 0 },
  { key: 'bw', label: 'B&W', brightness: 104, contrast: 120, saturate: 0, sepia: 0, hue: 0, grayscale: 100 },
  { key: 'noir', label: 'Noir', brightness: 94, contrast: 142, saturate: 0, sepia: 0, hue: 0, grayscale: 100 },
];

export interface EffectPreset {
  key: string;
  label: string;
  css: string;
  tint: string;
}

export const STORY_EFFECT_PRESETS: EffectPreset[] = [
  { key: 'none', label: 'None', css: '', tint: '' },
  { key: 'glow', label: 'Soft Glow', css: 'brightness(108%) contrast(94%) saturate(112%)', tint: 'radial-gradient(circle at 50% 35%, rgba(255,255,255,0.22), transparent 65%)' },
  { key: 'golden', label: 'Golden', css: 'brightness(105%) contrast(108%) saturate(124%) sepia(18%)', tint: 'linear-gradient(160deg, rgba(255,145,0,0.24), rgba(255,80,0,0.08) 50%, transparent)' },
  { key: 'midnight', label: 'Floodlight', css: 'brightness(94%) contrast(118%) saturate(108%)', tint: 'radial-gradient(circle at 50% 10%, rgba(56,189,248,0.26), rgba(15,23,42,0.36) 75%)' },
  { key: 'retro', label: 'Film', css: 'brightness(102%) contrast(92%) sepia(24%) saturate(90%)', tint: 'linear-gradient(180deg, rgba(255,235,205,0.16), rgba(30,20,10,0.2))' },
  { key: 'sunset', label: 'Arena Sunset', css: 'brightness(102%) contrast(112%) saturate(126%)', tint: 'linear-gradient(180deg, rgba(255,94,0,0.2), rgba(168,85,247,0.18))' },
  { key: 'bloom', label: 'Bloom', css: 'brightness(112%) contrast(96%) saturate(120%)', tint: 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.18), transparent 58%)' },
  { key: 'noir', label: 'Noir', css: 'grayscale(100%) contrast(135%) brightness(96%)', tint: 'radial-gradient(circle, transparent 40%, rgba(0,0,0,0.48))' },
];

export const STORY_ADJUST_ITEMS: Array<{ key: StoryAdjustKey; label: string; min: number; max: number }> = [
  { key: 'brightness', label: 'Brightness', min: -50, max: 50 },
  { key: 'contrast', label: 'Contrast', min: -50, max: 50 },
  { key: 'saturation', label: 'Saturation', min: -100, max: 100 },
  { key: 'temperature', label: 'Temperature', min: -50, max: 50 },
  { key: 'highlights', label: 'Highlights', min: -50, max: 50 },
  { key: 'shadows', label: 'Shadows', min: -50, max: 50 },
  { key: 'sharpness', label: 'Sharpness', min: 0, max: 60 },
  { key: 'fade', label: 'Fade', min: 0, max: 50 },
  { key: 'vignette', label: 'Vignette', min: 0, max: 80 },
];

export const EDITOR_COLOR_SWATCHES = [
  '#FFFFFF',
  '#0F172A',
  '#EF4444',
  '#F59E0B',
  '#22C55E',
  '#0095F6',
  '#C084FC',
  '#FF6B00',
];

export const FONT_STYLE_OPTIONS: Array<{
  key: StoryFontStyle;
  label: string;
  className: string;
  canvasFont: (px: number) => string;
}> = [
  {
    key: 'classic',
    label: 'Modern',
    className: 'font-sans font-extrabold tracking-tight',
    canvasFont: (px) => `800 ${px}px system-ui, -apple-system, sans-serif`,
  },
  {
    key: 'serif',
    label: 'Editorial',
    className: 'font-serif font-semibold italic',
    canvasFont: (px) => `italic 600 ${px}px Georgia, "Times New Roman", serif`,
  },
  {
    key: 'boldItalic',
    label: 'Sports',
    className: 'font-display font-black italic tracking-tight',
    canvasFont: (px) => `italic 900 ${px}px system-ui, -apple-system, sans-serif`,
  },
  {
    key: 'mono',
    label: 'Typewriter',
    className: 'font-mono font-bold',
    canvasFont: (px) => `700 ${Math.round(px * 0.9)}px ui-monospace, Menlo, monospace`,
  },
  {
    key: 'condensed',
    label: 'Strong',
    className: 'font-display font-bold tracking-[0.06em] uppercase',
    canvasFont: (px) => `700 ${Math.round(px * 0.95)}px system-ui, -apple-system, sans-serif`,
  },
];

export function buildStoryCssFilter(
  filter: FilterPreset,
  effect: EffectPreset,
  adjust: StoryAdjustValues
): string {
  const brightness = Math.round(
    filter.brightness + adjust.brightness + adjust.highlights * 0.35 + adjust.shadows * 0.28
  );
  const contrast = Math.round(
    filter.contrast +
      adjust.contrast +
      adjust.sharpness * 0.45 +
      adjust.highlights * 0.12 -
      adjust.shadows * 0.12 -
      adjust.fade * 0.45
  );
  const saturate = Math.max(0, Math.round(filter.saturate + adjust.saturation + adjust.sharpness * 0.15));
  const sepia = Math.max(0, Math.round(filter.sepia + Math.max(0, adjust.temperature) * 0.8));
  const hue = Math.round(filter.hue + Math.min(0, adjust.temperature) * 0.65);
  const base = `brightness(${Math.max(40, brightness)}%) contrast(${Math.max(40, contrast)}%) saturate(${saturate}%) sepia(${Math.min(100, sepia)}%) hue-rotate(${hue}deg) grayscale(${filter.grayscale}%)`;
  return effect.css ? `${base} ${effect.css}` : base;
}

export const MAIDAN_SPORTS_EMOJIS = [
  '🏏', '⚽', '🤼', '🏐', '🏆', '🥇', '🥈', '🥉', '🔥', '⚡',
  '💪', '🎯', '👑', '🎉', '🙌', '🚀', '💯', '🏟️', '⏱️', '🎖️',
  '🥊', '🏀', '🏸', '🏃', '👏', '⭐', '💥', '📣',
];

export const MAIDAN_BADGE_STICKERS = [
  'MATCH DAY',
  'LIVE NOW',
  'GAME ON',
  'MVP',
  'GO TEAM',
  'FINAL OVER',
  'TRAINING',
  'CHAMPIONS',
  'VICTORY',
  'UNSTOPPABLE',
  'SIX!',
  'GOAL!',
];

export const MAIDAN_ANIMATED_REACTIONS = [
  { label: 'SIX! 🔥', color: '#FF6B00' },
  { label: 'GOAL! ⚽', color: '#22C55E' },
  { label: 'RAID! 🤼', color: '#EF4444' },
  { label: 'ACE! 🏐', color: '#0095F6' },
  { label: 'CLUTCH ⚡', color: '#A855F7' },
  { label: 'GG 🏆', color: '#F59E0B' },
];
