export type GraphicsSportCategory =
  | 'cricket'
  | 'football'
  | 'kabaddi'
  | 'volleyball'
  | 'common';

export type GraphicsTemplateCategory =
  | 'scoreboard'
  | 'lower_third'
  | 'player_intro'
  | 'lineup'
  | 'starting_soon'
  | 'match_events'
  | 'goal_wicket'
  | 'player_stats'
  | 'team_stats'
  | 'comparison'
  | 'half_time'
  | 'full_time'
  | 'sponsor'
  | 'ad_banner'
  | 'tournament_branding'
  | 'replay';

export type GraphicsTemplateType = 'code' | 'visual';

export type GraphicsTemplateStatus =
  | 'draft'
  | 'pending_approval'
  | 'published'
  | 'archived';

export type GraphicsPositionPreset =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'middle-left'
  | 'center'
  | 'middle-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export type GraphicsAnimationPreset =
  | 'none'
  | 'fade'
  | 'slide_left'
  | 'slide_right'
  | 'slide_up'
  | 'slide_down'
  | 'scale'
  | 'wipe'
  | 'lower_third'
  | 'scoreboard_entry'
  | 'goal_celebration'
  | 'wicket_celebration'
  | 'player_intro'
  | 'fullscreen_transition';

export type VisualElementKind =
  | 'text'
  | 'image'
  | 'logo'
  | 'shape'
  | 'rectangle'
  | 'circle'
  | 'line'
  | 'icon'
  | 'timer'
  | 'score'
  | 'player'
  | 'table';

export interface GraphicsTemplateSettings {
  showTimer: boolean;
  showHalf: boolean;
  showScore: boolean;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  textLightColor: string;
  textDarkColor: string;
  fontFamily: string;
  position: GraphicsPositionPreset;
  homeLogoUrl?: string;
  awayLogoUrl?: string;
  customBackground?: string;
}

export interface GraphicsAnimationConfig {
  inPreset: GraphicsAnimationPreset;
  outPreset: GraphicsAnimationPreset;
  durationMs: number;
  delayMs: number;
  direction: 'normal' | 'reverse' | 'alternate';
  easing: string;
}

export interface GraphicsDataFieldDef {
  key: string;
  label: string;
  type: 'text' | 'number' | 'image' | 'color' | 'boolean' | 'time';
  defaultValue: string | number | boolean;
  required?: boolean;
  bindingPath?: string;
}

export interface VisualCanvasElement {
  id: string;
  name: string;
  kind: VisualElementKind;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  zIndex: number;
  visible: boolean;
  locked: boolean;
  text?: string;
  bindingKey?: string;
  imageUrl?: string;
  backgroundColor?: string;
  backgroundGradient?: string;
  color?: string;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  shadow?: boolean;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: string | number;
  textAlign?: 'left' | 'center' | 'right';
  letterSpacing?: number;
  objectFit?: 'contain' | 'cover';
  groupId?: string | null;
  animation?: GraphicsAnimationPreset;
  tableRows?: string[][];
}

export interface GraphicsTemplateSnapshot {
  templateId: string;
  name: string;
  version: string;
  sport: GraphicsSportCategory;
  category: GraphicsTemplateCategory;
  type: GraphicsTemplateType;
  html: string;
  css: string;
  js: string;
  elements: VisualCanvasElement[];
  width: number;
  height: number;
  transparentBackground: boolean;
  settings: GraphicsTemplateSettings;
  animation: GraphicsAnimationConfig;
  dataFields: GraphicsDataFieldDef[];
}

export interface GraphicsTemplateData {
  id: string;
  templateId: string;
  name: string;
  description: string;
  sport: GraphicsSportCategory;
  category: GraphicsTemplateCategory;
  type: GraphicsTemplateType;
  status: GraphicsTemplateStatus;
  version: string;
  authorId: string;
  authorName: string;
  thumbnailUrl: string;
  width: number;
  height: number;
  transparentBackground: boolean;
  html: string;
  css: string;
  js: string;
  elements: VisualCanvasElement[];
  dataFields: GraphicsDataFieldDef[];
  settings: GraphicsTemplateSettings;
  animation: GraphicsAnimationConfig;
  tags: string[];
  isFavorite?: boolean;
  usageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface GraphicsPackageData {
  id: string;
  name: string;
  description: string;
  sport: GraphicsSportCategory;
  templateIds: string[];
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface GraphicsPreviewSlot {
  templateId: string;
  templateVersion: string;
  templateSnapshot: GraphicsTemplateSnapshot;
  data: Record<string, unknown>;
  updatedByName: string;
  updatedAt: string;
}

export type GraphicsProgramStatus = 'idle' | 'pending_obs' | 'on_air' | 'hidden' | 'error';

export interface GraphicsProgramSlot {
  activationId: string;
  templateId: string;
  templateVersion: string;
  templateSnapshot: GraphicsTemplateSnapshot | null;
  data: Record<string, unknown>;
  status: GraphicsProgramStatus;
  visible: boolean;
  obsSynced: boolean;
  obsError: string;
  activatedByName: string;
  activatedAt: string | null;
  confirmedAt: string | null;
}

export interface GraphicsPlaylistItem {
  itemId: string;
  templateId: string;
  templateName: string;
  sport: GraphicsSportCategory;
  category: GraphicsTemplateCategory;
  data: Record<string, unknown>;
  order: number;
  addedAt: string;
}

export interface GraphicsHistoryItem {
  activationId: string;
  templateId: string;
  templateName: string;
  action: 'take' | 'update' | 'hide' | 'clear';
  actorName: string;
  obsSynced: boolean;
  timestamp: string;
}

export interface GraphicsPlayoutStateData {
  matchId: string;
  preview: GraphicsPreviewSlot | null;
  program: GraphicsProgramSlot;
  playlist: GraphicsPlaylistItem[];
  history: GraphicsHistoryItem[];
  obsConnected: boolean;
  obsSourceName: string;
  obsSourceConfigured: boolean;
  programViewerUrl: string;
  updatedAt: string;
}

export const MAIDANLIVE_GRAPHICS_PROGRAM_SOURCE = 'MAIDANLIVE_GRAPHICS_PROGRAM';

export const GRAPHICS_SPORTS: Array<{ id: GraphicsSportCategory; label: string }> = [
  { id: 'cricket', label: 'Cricket' },
  { id: 'football', label: 'Football' },
  { id: 'kabaddi', label: 'Kabaddi' },
  { id: 'volleyball', label: 'Volleyball' },
  { id: 'common', label: 'Common' },
];

export const GRAPHICS_CATEGORIES: Array<{ id: GraphicsTemplateCategory; label: string }> = [
  { id: 'scoreboard', label: 'Scoreboards' },
  { id: 'lower_third', label: 'Lower Thirds' },
  { id: 'player_intro', label: 'Player Intro' },
  { id: 'lineup', label: 'Lineups' },
  { id: 'starting_soon', label: 'Starting Soon' },
  { id: 'match_events', label: 'Match Events' },
  { id: 'goal_wicket', label: 'Goal / Wicket' },
  { id: 'player_stats', label: 'Player Stats' },
  { id: 'team_stats', label: 'Team Stats' },
  { id: 'comparison', label: 'Comparisons' },
  { id: 'half_time', label: 'Half Time' },
  { id: 'full_time', label: 'Full Time' },
  { id: 'sponsor', label: 'Sponsors' },
  { id: 'ad_banner', label: 'Ad Banners' },
  { id: 'tournament_branding', label: 'Tournament Branding' },
  { id: 'replay', label: 'Replay' },
];

export const GRAPHICS_ANIMATION_PRESETS: Array<{ id: GraphicsAnimationPreset; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'fade', label: 'Fade' },
  { id: 'slide_left', label: 'Slide Left' },
  { id: 'slide_right', label: 'Slide Right' },
  { id: 'slide_up', label: 'Slide Up' },
  { id: 'slide_down', label: 'Slide Down' },
  { id: 'scale', label: 'Scale Pop' },
  { id: 'wipe', label: 'Broadcast Wipe' },
  { id: 'lower_third', label: 'Lower Third' },
  { id: 'scoreboard_entry', label: 'Scoreboard Entry' },
  { id: 'goal_celebration', label: 'Goal Celebration' },
  { id: 'wicket_celebration', label: 'Wicket Celebration' },
  { id: 'player_intro', label: 'Player Intro' },
  { id: 'fullscreen_transition', label: 'Fullscreen Transition' },
];

export const DEFAULT_TEMPLATE_SETTINGS: GraphicsTemplateSettings = {
  showTimer: true,
  showHalf: true,
  showScore: true,
  primaryColor: '#1E40AF',
  secondaryColor: '#DC2626',
  accentColor: '#FACC15',
  textLightColor: '#FFFFFF',
  textDarkColor: '#0B1220',
  fontFamily: 'Montserrat',
  position: 'bottom-center',
  homeLogoUrl: '',
  awayLogoUrl: '',
  customBackground: '',
};

export const DEFAULT_ANIMATION_CONFIG: GraphicsAnimationConfig = {
  inPreset: 'scoreboard_entry',
  outPreset: 'fade',
  durationMs: 420,
  delayMs: 0,
  direction: 'normal',
  easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
};
