import {
  DEFAULT_EVENT_ANIMATIONS,
  normalizeEventAnimationsConfig,
  type EventAnimationConfigMap,
} from './eventAnimations.ts';
import {
  DEFAULT_CUSTOM_CANVAS_CONFIG,
  DEFAULT_LOWER_THIRD_SYSTEM,
  type CustomScoreboardCanvasConfig,
  type LowerThirdSystemConfig,
} from '../types/scoreboardDesigner.ts';
import {
  normalizeCustomScoreboardCanvasConfig,
  normalizeLowerThirdSystemConfig,
} from './scoreboardCanvasNormalizer.ts';

export type OverlayMode = 'full' | 'compact' | 'score_only' | 'hidden';

export type OverlayPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export type OverlayScale = 'small' | 'medium' | 'large';

export type OverlayTheme =
  | 'maidan_dark'
  | 'stadium_blue'
  | 'red_broadcast'
  | 'minimal_white'
  | 'team_colors';

export type ScoreboardStyleId =
  | 'broadcast_classic'
  | 'floating_pill'
  | 'esports_angular'
  | 'stacked_glass'
  | 'espn_ticker'
  | 'split_versus_card'
  | 'minimal_corner_bug'
  | 'championship_marquee'
  | 'vertical_hud_dock'
  | 'dynamic_capsule'
  | 'ipl_neon_ribbon'
  | 'world_cup_crest'
  | 'premier_league_bar'
  | 'pro_kabaddi_raid'
  | 'olympic_gold_clean'
  | 'cyber_grid_matrix'
  | 'retro_arcade_pixel'
  | 'champions_shield'
  | 'stealth_carbon_pro'
  | 'sunset_gradient_arc'
  | 'minimal_mono_line'
  | 'stadium_jumboscreen'
  | 'tactical_hex_pod'
  | 'arena_spotlight_bar'
  | 'cricket_broadcaster_wing'
  | 'cricket_sony_ticker'
  | 'cricket_emerald_wing'
  | 'cricket_gold_ticker'
  | 'custom_designer';

export type SponsorAdAnimation =
  | 'none'
  | 'pulse'
  | 'float'
  | 'glow'
  | 'shimmer'
  | 'bounce';

export type SponsorAdTransition =
  | 'fade'
  | 'slide-left'
  | 'slide-right'
  | 'slide-top'
  | 'slide-bottom'
  | 'zoom'
  | 'pop'
  | 'none';

export type TimeoutDisplayMode = 'fullscreen_ad' | 'full_scoreboard' | 'none';

export type TimeoutAdPosition = 'center' | OverlayPosition;

export type TimeoutAdLayout = 'fullscreen_card' | 'floating_showcase' | 'banner_strip';

export type SponsorAdLayout = 'classic_card' | 'ribbon_strip' | 'floating_pill' | 'spotlight_box';

export type FullScoreboardHeroArch =
  | 'auto'
  | 'classic_bar'
  | 'center_medallion'
  | 'split_towers'
  | 'chamfer_versus'
  | 'heritage_plaque';

export type EventAnimationDisplayMode = 'scoreboard_takeover' | 'floating_overlay' | 'both';

export const EVENT_ANIMATION_DISPLAY_MODES: readonly EventAnimationDisplayMode[] = [
  'scoreboard_takeover',
  'floating_overlay',
  'both',
];

export function shouldShowScoreboardTakeover(
  config?: Pick<BroadcastOverlayConfig, 'eventAnimationDisplayMode'> | null
): boolean {
  const mode = config?.eventAnimationDisplayMode || 'scoreboard_takeover';
  return mode === 'scoreboard_takeover' || mode === 'both';
}

export function shouldShowFloatingEventOverlay(
  config?: Pick<BroadcastOverlayConfig, 'eventAnimationDisplayMode'> | null
): boolean {
  const mode = config?.eventAnimationDisplayMode || 'scoreboard_takeover';
  return mode === 'floating_overlay' || mode === 'both';
}

export type FullScoreboardSportCategory =
  | 'Cricket'
  | 'Kabaddi'
  | 'Football'
  | 'Volleyball'
  | 'Multi-Sport';

export type FullScoreboardStyleId =
  | 'cricket_broadcast_classic'
  | 'cricket_world_cup_royal'
  | 'cricket_ipl_stadium_neon'
  | 'cricket_test_heritage'
  | 'cricket_broadcaster_test_center'
  | 'cricket_sony_matchday_deck'
  | 'kabaddi_pro_mat_fire'
  | 'kabaddi_championship_gold'
  | 'kabaddi_dugout_tactical'
  | 'kabaddi_royal_akhada'
  | 'football_european_ucl'
  | 'football_premier_studio'
  | 'football_world_turf'
  | 'football_derby_crimson'
  | 'volleyball_vnl_court'
  | 'volleyball_olympic_clean'
  | 'volleyball_beach_sunset'
  | 'volleyball_neon_net'
  | 'multisport_jiohotstar_prime'
  | 'multisport_olympic_medallion'
  | 'multisport_esports_chamfer'
  | 'multisport_minimal_broadcast';

export interface FullScoreboardStyleMeta {
  id: FullScoreboardStyleId;
  name: string;
  shortName: string;
  sport: FullScoreboardSportCategory;
  accentHex: string;
  tagline: string;
}

export const FULL_SCOREBOARD_STYLES: readonly FullScoreboardStyleMeta[] = [
  // Cricket (4)
  {
    id: 'cricket_broadcast_classic',
    name: 'Cricket Pavilion Classic',
    shortName: 'Pavilion',
    sport: 'Cricket',
    accentHex: '#2563EB',
    tagline: 'Emerald pitch header, side-by-side batting/bowling ledger & run-rate ribbon',
  },
  {
    id: 'cricket_world_cup_royal',
    name: 'Cricket World Crown',
    shortName: 'WC Royal',
    sport: 'Cricket',
    accentHex: '#F59E0B',
    tagline: 'Deep royal indigo arena card with central gold crest medallion',
  },
  {
    id: 'cricket_ipl_stadium_neon',
    name: 'T20 Floodlight Neon',
    shortName: 'T20 Neon',
    sport: 'Cricket',
    accentHex: '#EC4899',
    tagline: 'High-contrast magenta & violet T20 scorecard with oversized strike badges',
  },
  {
    id: 'cricket_test_heritage',
    name: 'Test Match Heritage',
    shortName: 'Heritage',
    sport: 'Cricket',
    accentHex: '#10B981',
    tagline: 'Crisp cream & forest-green Lords-inspired full innings scorecard',
  },
  {
    id: 'cricket_broadcaster_test_center',
    name: 'Broadcaster Wing Royal',
    shortName: 'Wing Royal',
    sport: 'Cricket',
    accentHex: '#1D4ED8',
    tagline: 'Royal blue & crimson TV match center with dual crest headers & icy scorecard cards',
  },
  {
    id: 'cricket_sony_matchday_deck',
    name: 'Cobalt Ticker Matchday',
    shortName: 'Cobalt Ticker',
    sport: 'Cricket',
    accentHex: '#38BDF8',
    tagline: 'Deep broadcaster cobalt scoreboard deck with crisp white toss & session panels',
  },
  // Kabaddi (4)
  {
    id: 'kabaddi_pro_mat_fire',
    name: 'Pro Kabaddi Mat Fire',
    shortName: 'Mat Fire',
    sport: 'Kabaddi',
    accentHex: '#EA580C',
    tagline: 'Fiery saffron & charcoal combat layout spotlighting raid vs tackle breakdown',
  },
  {
    id: 'kabaddi_championship_gold',
    name: 'Kabaddi Championship Gold',
    shortName: 'Champ Gold',
    sport: 'Kabaddi',
    accentHex: '#EAB308',
    tagline: 'Obsidian & brushed gold tournament board with court player tokens',
  },
  {
    id: 'kabaddi_dugout_tactical',
    name: 'Kabaddi Tactical Matrix',
    shortName: 'Tactical',
    sport: 'Kabaddi',
    accentHex: '#06B6D4',
    tagline: 'Split teal radar deck highlighting super tackles, bonus & do-or-die pressure',
  },
  {
    id: 'kabaddi_royal_akhada',
    name: 'Royal Akhada Vermilion',
    shortName: 'Akhada',
    sport: 'Kabaddi',
    accentHex: '#DC2626',
    tagline: 'Bold vermilion & amber traditional arena full-match scorecard',
  },
  // Football (4)
  {
    id: 'football_european_ucl',
    name: 'European Starlight UCL',
    shortName: 'Starlight',
    sport: 'Football',
    accentHex: '#38BDF8',
    tagline: 'Midnight starfield stadium deck with centered match clock & timeline feed',
  },
  {
    id: 'football_premier_studio',
    name: 'Premier Matchday Studio',
    shortName: 'Matchday',
    sport: 'Football',
    accentHex: '#A855F7',
    tagline: 'Sharp violet & mint broadcast summary with card/penalty telemetry grid',
  },
  {
    id: 'football_world_turf',
    name: 'World Cup Pitch Green',
    shortName: 'Pitch Green',
    sport: 'Football',
    accentHex: '#22C55E',
    tagline: 'Deep stadium turf dark-green theme with crisp horizontal score towers',
  },
  {
    id: 'football_derby_crimson',
    name: 'Derby Night Crimson',
    shortName: 'Derby Night',
    sport: 'Football',
    accentHex: '#F43F5E',
    tagline: 'High-drama crimson & obsidian derby plate built for prime-time fixtures',
  },
  // Volleyball (4)
  {
    id: 'volleyball_vnl_court',
    name: 'Volleyball Nations Court',
    shortName: 'VNL Court',
    sport: 'Volleyball',
    accentHex: '#3B82F6',
    tagline: 'Hardwood-amber & sky-blue multi-set scoreboard highlighting active serve',
  },
  {
    id: 'volleyball_olympic_clean',
    name: 'Olympic Hall Alabaster',
    shortName: 'Olympic Hall',
    sport: 'Volleyball',
    accentHex: '#0EA5E9',
    tagline: 'High-legibility slate & glacial white indoor court set matrix',
  },
  {
    id: 'volleyball_beach_sunset',
    name: 'Arena Sunset Rally',
    shortName: 'Sunset Rally',
    sport: 'Volleyball',
    accentHex: '#F97316',
    tagline: 'Warm sunset coral & navy court scoreboard with bold set-score cards',
  },
  {
    id: 'volleyball_neon_net',
    name: 'Neon Net Pro Tour',
    shortName: 'Neon Net',
    sport: 'Volleyball',
    accentHex: '#14B8A6',
    tagline: 'Electric teal & ultraviolet arena tour board for rapid rally tracking',
  },
  // Multi-Sport / Universal (4)
  {
    id: 'multisport_jiohotstar_prime',
    name: 'Broadcast Prime Blue',
    shortName: 'Prime Blue',
    sport: 'Multi-Sport',
    accentHex: '#3B82F6',
    tagline: 'Signature MaidanLive full-screen match center for all sports',
  },
  {
    id: 'multisport_olympic_medallion',
    name: 'Championship Medallion',
    shortName: 'Medallion',
    sport: 'Multi-Sport',
    accentHex: '#F59E0B',
    tagline: 'Centered championship emblem flanked by oversized dual team score blocks',
  },
  {
    id: 'multisport_esports_chamfer',
    name: 'Cyber Chamfer Arena',
    shortName: 'Chamfer HUD',
    sport: 'Multi-Sport',
    accentHex: '#8B5CF6',
    tagline: 'Razor-angled cyber sports broadcast deck with high-contrast telemetry tiles',
  },
  {
    id: 'multisport_minimal_broadcast',
    name: 'Clean Monochrome Studio',
    shortName: 'Monochrome',
    sport: 'Multi-Sport',
    accentHex: '#94A3B8',
    tagline: 'Ultra-crisp obsidian slate broadcast sheet with distraction-free typography',
  },
];

export const VALID_FULL_SCOREBOARD_STYLES: readonly FullScoreboardStyleId[] =
  FULL_SCOREBOARD_STYLES.map((s) => s.id);

export const TIMEOUT_AD_POSITIONS: readonly TimeoutAdPosition[] = [
  'center',
  'top-left',
  'top-center',
  'top-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
];

export const TIMEOUT_AD_LAYOUTS: readonly TimeoutAdLayout[] = [
  'fullscreen_card',
  'floating_showcase',
  'banner_strip',
];

export const SPONSOR_AD_ANIMATIONS: readonly SponsorAdAnimation[] = [
  'none',
  'pulse',
  'float',
  'glow',
  'shimmer',
  'bounce',
];

export const SPONSOR_AD_TRANSITIONS: readonly SponsorAdTransition[] = [
  'fade',
  'slide-left',
  'slide-right',
  'slide-top',
  'slide-bottom',
  'zoom',
  'pop',
  'none',
];

export const TIMEOUT_DISPLAY_MODES: readonly TimeoutDisplayMode[] = [
  'fullscreen_ad',
  'full_scoreboard',
  'none',
];

export const SPONSOR_AD_LAYOUTS: readonly SponsorAdLayout[] = [
  'classic_card',
  'ribbon_strip',
  'floating_pill',
  'spotlight_box',
];

export const FULL_SCOREBOARD_HERO_ARCHS: readonly FullScoreboardHeroArch[] = [
  'auto',
  'classic_bar',
  'center_medallion',
  'split_towers',
  'chamfer_versus',
  'heritage_plaque',
];

export const SPONSOR_AD_TIMING_BOUNDS = {
  sponsorAdDurationSeconds: { min: 2, max: 300, step: 1, defaultVal: 12 },
  sponsorAdTransitionMs: { min: 100, max: 3000, step: 50, defaultVal: 450 },
  sponsorAdRepeatIntervalSeconds: { min: 0, max: 3600, step: 1, defaultVal: 20 },
  sponsorAdScale: { min: 0.65, max: 1.5, step: 0.05, defaultVal: 1 },
  sponsorAdOffsetX: { min: 0, max: 240, step: 4, defaultVal: 34 },
  sponsorAdOffsetY: { min: 0, max: 240, step: 4, defaultVal: 28 },
  sponsorAdWidthPx: { min: 160, max: 1200, step: 10, defaultVal: 0 },
  sponsorAdHeightPx: { min: 44, max: 480, step: 4, defaultVal: 0 },
  timeoutAdDurationSeconds: { min: 0, max: 300, step: 1, defaultVal: 0 },
  timeoutAdTransitionMs: { min: 100, max: 3000, step: 50, defaultVal: 450 },
  timeoutAdScale: { min: 0.65, max: 1.4, step: 0.05, defaultVal: 1 },
  timeoutAdWidthPct: { min: 25, max: 100, step: 1, defaultVal: 0 },
  timeoutAdHeightPct: { min: 20, max: 100, step: 1, defaultVal: 0 },
  timeoutAdOffsetX: { min: -400, max: 400, step: 4, defaultVal: 0 },
  timeoutAdOffsetY: { min: -400, max: 400, step: 4, defaultVal: 0 },
} as const;

export const FULL_SCOREBOARD_BOUNDS = {
  fullScoreboardWidthPct: { min: 35, max: 100, step: 1, defaultVal: 100 },
  fullScoreboardHeightPct: { min: 30, max: 100, step: 1, defaultVal: 100 },
  fullScoreboardHeightPx: { min: 240, max: 1080, step: 10, defaultVal: 0 },
  fullScoreboardScale: { min: 0.5, max: 1.5, step: 0.05, defaultVal: 1 },
  fullScoreboardOffsetX: { min: -400, max: 400, step: 4, defaultVal: 0 },
  fullScoreboardOffsetY: { min: -400, max: 400, step: 4, defaultVal: 0 },
  fullScoreboardTransitionMs: { min: 100, max: 3000, step: 50, defaultVal: 450 },
} as const;

export const AD_DESIGN_BOUNDS = {
  opacity: { min: 0.15, max: 1, step: 0.05, defaultVal: 0.92 },
  borderWidth: { min: 0, max: 6, step: 1, defaultVal: 1 },
  borderRadius: { min: 0, max: 36, step: 2, defaultVal: 16 },
  glowIntensity: { min: 0, max: 60, step: 2, defaultVal: 20 },
} as const;

export interface ScoreboardStyleMeta {
  id: ScoreboardStyleId;
  name: string;
  shortName: string;
  tagline: string;
}

export const SCOREBOARD_STYLES: readonly ScoreboardStyleMeta[] = [
  {
    id: 'broadcast_classic',
    name: 'Broadcast Classic',
    shortName: 'Classic',
    tagline: 'Signature angled TV bar with brand shield & live telemetry strip',
  },
  {
    id: 'floating_pill',
    name: 'Floating Pill Bar',
    shortName: 'Floating Pill',
    tagline: 'Sleek rounded-full obsidian capsule with circular center badge',
  },
  {
    id: 'esports_angular',
    name: 'Esports Chamfer HUD',
    shortName: 'Esports HUD',
    tagline: 'Sharp diagonal cyber cuts, neon edge rim & hexagonal center core',
  },
  {
    id: 'stacked_glass',
    name: 'Stacked Frosted Glass',
    shortName: 'Frosted Glass',
    tagline: 'Dual-tier translucent glassmorphic cards with glowing accent rails',
  },
  {
    id: 'espn_ticker',
    name: 'Flat Ticker Strip',
    shortName: 'Flat Ticker',
    tagline: 'Crisp full-bleed flat broadcast strip with sharp vertical dividers',
  },
  {
    id: 'split_versus_card',
    name: 'Center VS Tower',
    shortName: 'VS Tower',
    tagline: 'Elevated central clock & VS pedestal flanked by wing scorecards',
  },
  {
    id: 'minimal_corner_bug',
    name: 'Minimal Corner Bug',
    shortName: 'Corner Bug',
    tagline: 'Ultra-compact stacked TV bug leaving 95%+ of the match unobstructed',
  },
  {
    id: 'championship_marquee',
    name: 'Championship Plaque',
    shortName: 'Champ Gold',
    tagline: 'Top tournament crown header over a beveled championship ribbon',
  },
  {
    id: 'vertical_hud_dock',
    name: 'Stacked Team Table',
    shortName: 'Team Stack',
    tagline: 'Two-row versus score matrix with dedicated right telemetry wing',
  },
  {
    id: 'dynamic_capsule',
    name: 'Modular Bento Pods',
    shortName: 'Bento Pods',
    tagline: 'Detached floating pods for Brand, Teams, Center Score & Stat Pill',
  },
  {
    id: 'ipl_neon_ribbon',
    name: 'T20 Neon Ribbon',
    shortName: 'T20 Neon',
    tagline: 'High-voltage magenta & indigo stadium ribbon with illuminated score badges',
  },
  {
    id: 'world_cup_crest',
    name: 'World Cup Crest',
    shortName: 'WC Crest',
    tagline: 'Diagonal royal team wings framing a championship medallion core',
  },
  {
    id: 'premier_league_bar',
    name: 'Premier Matchday Bar',
    shortName: 'Premier Bar',
    tagline: 'Crisp European broadcast bar with razor-sharp center clock module',
  },
  {
    id: 'pro_kabaddi_raid',
    name: 'Pro Arena Raid Deck',
    shortName: 'Arena Raid',
    tagline: 'Fiery saffron & electric cyan combat plate built for high-tempo action',
  },
  {
    id: 'olympic_gold_clean',
    name: 'Olympic Gold Clean',
    shortName: 'Olympic Gold',
    tagline: 'Alabaster & metallic gold podium strip with razor-crisp contrast',
  },
  {
    id: 'cyber_grid_matrix',
    name: 'Cyber Grid Matrix',
    shortName: 'Cyber Grid',
    tagline: 'Futurist neon scanline grid with holographic edge telemetry rails',
  },
  {
    id: 'retro_arcade_pixel',
    name: 'Arcade Versus Deck',
    shortName: 'Arcade VS',
    tagline: 'Crisp arcade fight-card frame with vibrant angled health-bar wings',
  },
  {
    id: 'champions_shield',
    name: 'Champions Armor Shield',
    shortName: 'Champ Armor',
    tagline: 'Brushed gunmetal deck with twin crest shields & metallic center seal',
  },
  {
    id: 'stealth_carbon_pro',
    name: 'Stealth Carbon Pro',
    shortName: 'Carbon Pro',
    tagline: 'Matte carbon fiber deck with precision crimson & emerald LED pips',
  },
  {
    id: 'sunset_gradient_arc',
    name: 'Sunset Broadcast Arc',
    shortName: 'Sunset Arc',
    tagline: 'Warm saffron-to-crimson TV gradient bar with luminous pill counters',
  },
  {
    id: 'minimal_mono_line',
    name: 'Minimal Hairline Strip',
    shortName: 'Hairline',
    tagline: 'Ultra-clean smoked hairline frame with zero visual clutter',
  },
  {
    id: 'stadium_jumboscreen',
    name: 'Stadium Jumbotron',
    shortName: 'Jumbotron',
    tagline: 'Bold floodlit arena LED display with wide marquee telemetry ticker',
  },
  {
    id: 'tactical_hex_pod',
    name: 'Tactical Hex Nexus',
    shortName: 'Hex Nexus',
    tagline: 'Hexagonal tactical center hub linking dual armored team wings',
  },
  {
    id: 'arena_spotlight_bar',
    name: 'Arena Spotlight Bar',
    shortName: 'Spotlight',
    tagline: 'Floodlit broadcast stage deck with oversized high-contrast score tiles',
  },
  {
    id: 'cricket_broadcaster_wing',
    name: 'Broadcaster Wing & Toss Tab',
    shortName: 'Cricket Wing',
    tagline: 'White toss tab, royal batter pods, center crests, crimson bowler wing & 6-ball boxes',
  },
  {
    id: 'cricket_sony_ticker',
    name: 'Cobalt Broadcast Toss Ticker',
    shortName: 'Cobalt Ticker',
    tagline: 'Sleek cobalt full-width bar with white TOSS divider block & inline striker/bowler stats',
  },
  {
    id: 'cricket_emerald_wing',
    name: 'Emerald & Amber Cricket Wing',
    shortName: 'Emerald Wing',
    tagline: 'Same dual-wing 6-ball TV format in championship emerald, mint & amber crimson',
  },
  {
    id: 'cricket_gold_ticker',
    name: 'Obsidian Gold Toss Ticker',
    shortName: 'Gold Ticker',
    tagline: 'Inline white-toss broadcast ticker styled in midnight obsidian & tournament gold',
  },
  {
    id: 'custom_designer',
    name: 'Custom Designed Scoreboard',
    shortName: 'Custom Build',
    tagline: 'Your bespoke scoreboard built with custom colors, borders, glow & typography',
  },
];

export const VALID_SCOREBOARD_STYLES: readonly ScoreboardStyleId[] = SCOREBOARD_STYLES.map(
  (s) => s.id
);

const VITE_BRAND_LOGO =
  typeof import.meta !== 'undefined' && import.meta.env
    ? String(import.meta.env.VITE_BRAND_LOGO_URL || '').trim()
    : '';
const PROC_BRAND_LOGO =
  typeof process !== 'undefined' && (process.env?.VITE_BRAND_LOGO_URL || process.env?.BRAND_LOGO_URL)
    ? String(process.env.VITE_BRAND_LOGO_URL || process.env.BRAND_LOGO_URL).trim()
    : '';

export const ENV_BRAND_LOGO_URL = VITE_BRAND_LOGO || PROC_BRAND_LOGO || '';

export const DEFAULT_BRAND_LOGO_URL = ENV_BRAND_LOGO_URL;

export type CustomScoreboardLayoutVariant =
  | 'classic_bar'
  | 'split_wings'
  | 'floating_pill'
  | 'angled_ribbon'
  | 'compact_tower';

export type CustomScoreboardFontFamily = 'display' | 'sans' | 'mono';
export type CustomScoreboardFontWeight = 'bold' | 'extrabold' | 'black';

export interface CustomScoreboardDesign {
  layoutVariant: CustomScoreboardLayoutVariant;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  backgroundOpacity: number;
  accentColor: string;
  textColor: string;
  subStripColor: string;
  borderColor: string;
  borderWidth: number;
  glowColor: string;
  glowIntensity: number;
  borderRadius: number;
  fontFamily: CustomScoreboardFontFamily;
  fontWeight: CustomScoreboardFontWeight;
  showBorders: boolean;
  showGradient: boolean;
  showShadow: boolean;
  showDivider: boolean;
  showTelemetryBar: boolean;
  canvasLayout?: CustomScoreboardCanvasConfig;
}

export const CUSTOM_LAYOUT_VARIANTS: readonly CustomScoreboardLayoutVariant[] = [
  'classic_bar',
  'split_wings',
  'floating_pill',
  'angled_ribbon',
  'compact_tower',
];

export const CUSTOM_FONT_FAMILIES: readonly CustomScoreboardFontFamily[] = [
  'display',
  'sans',
  'mono',
];

export const CUSTOM_FONT_WEIGHTS: readonly CustomScoreboardFontWeight[] = [
  'bold',
  'extrabold',
  'black',
];

export const CUSTOM_DESIGN_BOUNDS = {
  backgroundOpacity: { min: 0.35, max: 1, step: 0.05, defaultVal: 0.92 },
  borderWidth: { min: 0, max: 6, step: 1, defaultVal: 2 },
  glowIntensity: { min: 0, max: 40, step: 2, defaultVal: 16 },
  borderRadius: { min: 0, max: 32, step: 2, defaultVal: 12 },
} as const;

export const DEFAULT_CUSTOM_SCOREBOARD_DESIGN: CustomScoreboardDesign = {
  layoutVariant: 'classic_bar',
  primaryColor: '#EC4899',
  secondaryColor: '#3B82F6',
  backgroundColor: '#090D1A',
  backgroundOpacity: 0.92,
  accentColor: '#F59E0B',
  textColor: '#F8FAFC',
  subStripColor: '#050811',
  borderColor: '#A855F7',
  borderWidth: 2,
  glowColor: '#EC4899',
  glowIntensity: 16,
  borderRadius: 12,
  fontFamily: 'display',
  fontWeight: 'extrabold',
  showBorders: true,
  showGradient: true,
  showShadow: true,
  showDivider: true,
  showTelemetryBar: true,
  canvasLayout: { ...DEFAULT_CUSTOM_CANVAS_CONFIG },
};

export interface SponsorAdDesignConfig {
  useCustomColors: boolean;
  backgroundColor: string;
  backgroundOpacity: number;
  accentColor: string;
  ctaBgColor: string;
  ctaTextColor: string;
  textColor: string;
  borderColor: string;
  borderWidth: number;
  borderRadius: number;
  glowIntensity: number;
  showBadge: boolean;
  badgeText: string;
}

export const DEFAULT_SPONSOR_AD_DESIGN: SponsorAdDesignConfig = {
  useCustomColors: false,
  backgroundColor: '#020617',
  backgroundOpacity: 0.92,
  accentColor: '#F59E0B',
  ctaBgColor: '#EA580C',
  ctaTextColor: '#FFFFFF',
  textColor: '#FFFFFF',
  borderColor: '#FBBF24',
  borderWidth: 1,
  borderRadius: 14,
  glowIntensity: 24,
  showBadge: true,
  badgeText: 'SPONSORED AD',
};

export interface TimeoutAdDesignConfig {
  useCustomColors: boolean;
  backdropColor: string;
  backdropOpacity: number;
  cardColor: string;
  cardOpacity: number;
  accentColor: string;
  ctaBgColor: string;
  textColor: string;
  borderColor: string;
  borderWidth: number;
  borderRadius: number;
  glowIntensity: number;
  showLiveScoreBar: boolean;
  showResumeStrip: boolean;
}

export const DEFAULT_TIMEOUT_AD_DESIGN: TimeoutAdDesignConfig = {
  useCustomColors: false,
  backdropColor: '#050814',
  backdropOpacity: 0.96,
  cardColor: '#0B1228',
  cardOpacity: 0.95,
  accentColor: '#F59E0B',
  ctaBgColor: '#EA580C',
  textColor: '#FFFFFF',
  borderColor: '#FBBF24',
  borderWidth: 1,
  borderRadius: 20,
  glowIntensity: 24,
  showLiveScoreBar: true,
  showResumeStrip: true,
};

export interface FullScoreboardDesignConfig {
  useCustomColors: boolean;
  heroArchitecture: FullScoreboardHeroArch;
  fontFamily: CustomScoreboardFontFamily;
  backgroundColor: string;
  backgroundOpacity: number;
  panelColor: string;
  panelOpacity: number;
  accentColor: string;
  textColor: string;
  borderColor: string;
  borderWidth: number;
  borderRadius: number;
  glowIntensity: number;
  showHeader: boolean;
  showFooter: boolean;
  showRecentBalls: boolean;
}

export const DEFAULT_FULL_SCOREBOARD_DESIGN: FullScoreboardDesignConfig = {
  useCustomColors: false,
  heroArchitecture: 'auto',
  fontFamily: 'display',
  backgroundColor: '#061026',
  backgroundOpacity: 0.98,
  panelColor: '#0B1A3A',
  panelOpacity: 0.92,
  accentColor: '#38BDF8',
  textColor: '#FFFFFF',
  borderColor: '#38BDF8',
  borderWidth: 1,
  borderRadius: 18,
  glowIntensity: 16,
  showHeader: true,
  showFooter: true,
  showRecentBalls: true,
};

export interface ScoreboardGeometryBox {
  enabled: boolean;
  xPct: number;
  yPct: number;
  widthPct: number;
  heightPx: number;
  scale: number;
}

export const SCOREBOARD_BOX_BOUNDS = {
  xPct: { min: 0, max: 80, step: 0.5 },
  yPct: { min: 0, max: 95, step: 0.5 },
  widthPct: { min: 20, max: 100, step: 1 },
  heightPx: { min: 0, max: 360, step: 2 },
  scale: { min: 0.5, max: 1.8, step: 0.05 },
} as const;

export const DEFAULT_OBS_BOX: ScoreboardGeometryBox = {
  enabled: false,
  xPct: 5,
  yPct: 84,
  widthPct: 90,
  heightPx: 0,
  scale: 1,
};

export const DEFAULT_VIEWER_LANDSCAPE_BOX: ScoreboardGeometryBox = {
  enabled: false,
  xPct: 2,
  yPct: 82,
  widthPct: 96,
  heightPx: 0,
  scale: 1,
};

export const DEFAULT_VIEWER_PORTRAIT_BOX: ScoreboardGeometryBox = {
  enabled: false,
  xPct: 0,
  yPct: 78,
  widthPct: 100,
  heightPx: 0,
  scale: 1,
};

export type OverlayOrientation = 'portrait' | 'landscape';
export type OverlayDestination = 'obs' | 'viewer';

export const OVERLAY_LAYOUT_STYLE_BOUNDS = {
  marginX: { min: 0, max: 96, step: 2, defaultVal: 16 },
  marginY: { min: 0, max: 96, step: 2, defaultVal: 20 },
  paddingX: { min: 0, max: 40, step: 1, defaultVal: 0 },
  paddingY: { min: 0, max: 32, step: 1, defaultVal: 0 },
  backgroundOpacity: { min: 0.2, max: 1, step: 0.05, defaultVal: 0.94 },
  borderWidth: { min: 0, max: 6, step: 1, defaultVal: 0 },
  borderRadius: { min: 0, max: 32, step: 2, defaultVal: 12 },
} as const;

export interface OrientationLayoutOverrides {
  visible?: boolean;
  mode?: OverlayMode;
  position?: OverlayPosition;
  scale?: OverlayScale;
  theme?: OverlayTheme;
  style?: ScoreboardStyleId;
  teamAColor?: string;
  teamBColor?: string;
  customScale?: number;
  textScale?: number;
  scoreScale?: number;
  logoScale?: number;
  teamNameScale?: number;
  metaScale?: number;
  marginX?: number;
  marginY?: number;
  paddingX?: number;
  paddingY?: number;
  backgroundColor?: string;
  backgroundOpacity?: number;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  textColor?: string;
  fontFamily?: CustomScoreboardFontFamily;
  fontWeight?: CustomScoreboardFontWeight;
  showTournamentName?: boolean;
  showTeamLogos?: boolean;
  showRunRate?: boolean;
  showRequiredRunRate?: boolean;
  showTarget?: boolean;
  showRunsRequired?: boolean;
  showBallsRemaining?: boolean;
  showBatters?: boolean;
  showBowler?: boolean;
  showRecentOver?: boolean;
  showLiveIndicator?: boolean;
  showMatchStatus?: boolean;
  box?: ScoreboardGeometryBox;
  customScoreboardDesign?: Partial<CustomScoreboardDesign>;
}

export interface BroadcastOverlayConfig {
  visible: boolean;
  mode: OverlayMode;
  position: OverlayPosition;
  scale: OverlayScale;
  theme: OverlayTheme;
  style: ScoreboardStyleId;
  teamAColor: string;
  teamBColor: string;
  showTournamentName: boolean;
  showTeamLogos: boolean;
  showRunRate: boolean;
  showRequiredRunRate: boolean;
  showTarget: boolean;
  showRunsRequired: boolean;
  showBallsRemaining: boolean;
  showBatters: boolean;
  showBowler: boolean;
  showRecentOver: boolean;
  showLiveIndicator: boolean;
  showMatchStatus: boolean;
  showScoreboardInPortraitPlayer: boolean;
  showScoreboardInLandscapePlayer: boolean;
  viewerVisible: boolean;
  version: number;
  updatedAt?: string;
  customScale: number;
  textScale: number;
  scoreScale: number;
  logoScale: number;
  teamNameScale: number;
  metaScale: number;
  marginX?: number;
  marginY?: number;
  paddingX?: number;
  paddingY?: number;
  backgroundColor?: string;
  backgroundOpacity?: number;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  textColor?: string;
  fontFamily?: CustomScoreboardFontFamily;
  fontWeight?: CustomScoreboardFontWeight;
  showBrandLogo: boolean;
  brandLogoUrl: string;
  brandLogoPosition: OverlayPosition;
  brandLogoSize: number;
  brandLogoOpacity: number;
  brandLogoOffsetX: number;
  brandLogoOffsetY: number;
  sponsorAdVisible: boolean;
  sponsorAdId: string;
  sponsorAdName: string;
  sponsorAdTagline: string;
  sponsorAdLogoUrl: string;
  sponsorAdCta: string;
  sponsorAdPosition: OverlayPosition;
  sponsorAdDurationSeconds: number;
  sponsorAdAnimation: SponsorAdAnimation;
  sponsorAdTransition: SponsorAdTransition;
  sponsorAdTransitionMs: number;
  sponsorAdRepeatIntervalSeconds: number;
  sponsorAdRepeatContinuously: boolean;
  sponsorAdScale: number;
  sponsorAdOffsetX: number;
  sponsorAdOffsetY: number;
  sponsorAdLayout: SponsorAdLayout;
  sponsorAdWidthPx: number;
  sponsorAdHeightPx: number;
  sponsorAdDesign: SponsorAdDesignConfig;
  timeoutDisplayMode: TimeoutDisplayMode;
  timeoutFullscreenSponsorAdActive: boolean;
  timeoutAdSponsorId: string;
  timeoutAdTitle: string;
  timeoutAdSubtitle: string;
  timeoutAdLogoUrl: string;
  timeoutAdCta: string;
  timeoutAdBadgeText: string;
  timeoutAdPosition: TimeoutAdPosition;
  timeoutAdLayout: TimeoutAdLayout;
  timeoutAdDurationSeconds: number;
  timeoutAdAnimation: SponsorAdAnimation;
  timeoutAdTransition: SponsorAdTransition;
  timeoutAdTransitionMs: number;
  timeoutAdScale: number;
  timeoutAdWidthPct: number;
  timeoutAdHeightPct: number;
  timeoutAdOffsetX: number;
  timeoutAdOffsetY: number;
  timeoutAdDesign: TimeoutAdDesignConfig;
  fullScoreboardVisible: boolean;
  fullScoreboardStyle: FullScoreboardStyleId;
  fullScoreboardWidthPct: number;
  fullScoreboardHeightPct: number;
  fullScoreboardHeightPx: number;
  fullScoreboardPosition: TimeoutAdPosition;
  fullScoreboardScale: number;
  fullScoreboardOffsetX: number;
  fullScoreboardOffsetY: number;
  fullScoreboardAnimation: SponsorAdAnimation;
  fullScoreboardTransition: SponsorAdTransition;
  fullScoreboardTransitionMs: number;
  fullScoreboardDesign: FullScoreboardDesignConfig;
  customScoreboardDesign: CustomScoreboardDesign;
  eventAnimations: EventAnimationConfigMap;
  eventAnimationDisplayMode: EventAnimationDisplayMode;
  liveMvpVisible: boolean;
  liveMvpPlayerName: string;
  liveMvpTeamName: string;
  liveMvpStatsLine: string;
  liveMvpLabel: string;
  liveMvpPosition: OverlayPosition;
  obsBox: ScoreboardGeometryBox;
  viewerLandscapeBox: ScoreboardGeometryBox;
  viewerPortraitBox: ScoreboardGeometryBox;
  portraitConfig?: OrientationLayoutOverrides;
  landscapeConfig?: OrientationLayoutOverrides;
  lowerThirdSystem?: LowerThirdSystemConfig;
}

export const OVERLAY_MODES: readonly OverlayMode[] = ['full', 'compact', 'score_only', 'hidden'];

export const OVERLAY_POSITIONS: readonly OverlayPosition[] = [
  'top-left',
  'top-center',
  'top-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
];

export const OVERLAY_SCALES: readonly OverlayScale[] = ['small', 'medium', 'large'];

export const OVERLAY_THEMES: readonly OverlayTheme[] = [
  'maidan_dark',
  'stadium_blue',
  'red_broadcast',
  'minimal_white',
  'team_colors',
];

/**
 * Recalibrated scale multipliers:
 * - Clear 0.78 -> 1.12 -> 1.50 spread so Small, Medium, and Large look unmistakably distinct on 1080p OBS
 * - customScale (0.6x–1.65x) compounds smoothly with presets for fine sizing
 */
export const PRESET_SCALE_MULTIPLIERS: Record<OverlayScale, number> = {
  small: 0.78,
  medium: 1.12,
  large: 1.5,
};

export const OVERLAY_SLIDER_BOUNDS = {
  customScale: { min: 0.6, max: 1.65, step: 0.02, defaultVal: 1 },
  textScale: { min: 0.7, max: 1.65, step: 0.02, defaultVal: 1 },
  scoreScale: { min: 0.7, max: 1.75, step: 0.02, defaultVal: 1 },
  logoScale: { min: 0.65, max: 1.75, step: 0.02, defaultVal: 1 },
  teamNameScale: { min: 0.7, max: 1.65, step: 0.02, defaultVal: 1 },
  metaScale: { min: 0.7, max: 1.65, step: 0.02, defaultVal: 1 },
} as const;

export const BRAND_LOGO_BOUNDS = {
  brandLogoSize: { min: 28, max: 200, step: 2, defaultVal: 72 },
  brandLogoOpacity: { min: 0.2, max: 1, step: 0.05, defaultVal: 0.95 },
  brandLogoOffsetX: { min: 0, max: 200, step: 2, defaultVal: 24 },
  brandLogoOffsetY: { min: 0, max: 200, step: 2, defaultVal: 20 },
} as const;

export const DEFAULT_OVERLAY_CONFIG: BroadcastOverlayConfig = {
  visible: true,
  mode: 'full',
  position: 'bottom-center',
  scale: 'medium',
  theme: 'maidan_dark',
  style: 'broadcast_classic',
  teamAColor: '#EA580C',
  teamBColor: '#2563EB',
  showTournamentName: true,
  showTeamLogos: true,
  showRunRate: true,
  showRequiredRunRate: true,
  showTarget: true,
  showRunsRequired: true,
  showBallsRemaining: true,
  showBatters: true,
  showBowler: true,
  showRecentOver: true,
  showLiveIndicator: true,
  showMatchStatus: true,
  showScoreboardInPortraitPlayer: true,
  showScoreboardInLandscapePlayer: true,
  viewerVisible: true,
  version: 1,
  customScale: 1,
  textScale: 1,
  scoreScale: 1,
  logoScale: 1,
  teamNameScale: 1,
  metaScale: 1,
  showBrandLogo: true,
  brandLogoUrl: '',
  brandLogoPosition: 'top-left',
  brandLogoSize: BRAND_LOGO_BOUNDS.brandLogoSize.defaultVal,
  brandLogoOpacity: BRAND_LOGO_BOUNDS.brandLogoOpacity.defaultVal,
  brandLogoOffsetX: BRAND_LOGO_BOUNDS.brandLogoOffsetX.defaultVal,
  brandLogoOffsetY: BRAND_LOGO_BOUNDS.brandLogoOffsetY.defaultVal,
  sponsorAdVisible: false,
  sponsorAdId: '',
  sponsorAdName: '',
  sponsorAdTagline: '',
  sponsorAdLogoUrl: '',
  sponsorAdCta: '',
  sponsorAdPosition: 'top-right',
  sponsorAdDurationSeconds: SPONSOR_AD_TIMING_BOUNDS.sponsorAdDurationSeconds.defaultVal,
  sponsorAdAnimation: 'pulse',
  sponsorAdTransition: 'slide-right',
  sponsorAdTransitionMs: SPONSOR_AD_TIMING_BOUNDS.sponsorAdTransitionMs.defaultVal,
  sponsorAdRepeatIntervalSeconds: SPONSOR_AD_TIMING_BOUNDS.sponsorAdRepeatIntervalSeconds.defaultVal,
  sponsorAdRepeatContinuously: true,
  sponsorAdScale: SPONSOR_AD_TIMING_BOUNDS.sponsorAdScale.defaultVal,
  sponsorAdOffsetX: SPONSOR_AD_TIMING_BOUNDS.sponsorAdOffsetX.defaultVal,
  sponsorAdOffsetY: SPONSOR_AD_TIMING_BOUNDS.sponsorAdOffsetY.defaultVal,
  sponsorAdLayout: 'classic_card',
  sponsorAdWidthPx: SPONSOR_AD_TIMING_BOUNDS.sponsorAdWidthPx.defaultVal,
  sponsorAdHeightPx: SPONSOR_AD_TIMING_BOUNDS.sponsorAdHeightPx.defaultVal,
  sponsorAdDesign: { ...DEFAULT_SPONSOR_AD_DESIGN },
  timeoutDisplayMode: 'fullscreen_ad',
  timeoutFullscreenSponsorAdActive: false,
  timeoutAdSponsorId: '',
  timeoutAdTitle: '',
  timeoutAdSubtitle: '',
  timeoutAdLogoUrl: '',
  timeoutAdCta: '',
  timeoutAdBadgeText: 'TIMEOUT PARTNER SPOTLIGHT',
  timeoutAdPosition: 'center',
  timeoutAdLayout: 'fullscreen_card',
  timeoutAdDurationSeconds: SPONSOR_AD_TIMING_BOUNDS.timeoutAdDurationSeconds.defaultVal,
  timeoutAdAnimation: 'pulse',
  timeoutAdTransition: 'zoom',
  timeoutAdTransitionMs: SPONSOR_AD_TIMING_BOUNDS.timeoutAdTransitionMs.defaultVal,
  timeoutAdScale: SPONSOR_AD_TIMING_BOUNDS.timeoutAdScale.defaultVal,
  timeoutAdWidthPct: SPONSOR_AD_TIMING_BOUNDS.timeoutAdWidthPct.defaultVal,
  timeoutAdHeightPct: SPONSOR_AD_TIMING_BOUNDS.timeoutAdHeightPct.defaultVal,
  timeoutAdOffsetX: SPONSOR_AD_TIMING_BOUNDS.timeoutAdOffsetX.defaultVal,
  timeoutAdOffsetY: SPONSOR_AD_TIMING_BOUNDS.timeoutAdOffsetY.defaultVal,
  timeoutAdDesign: { ...DEFAULT_TIMEOUT_AD_DESIGN },
  fullScoreboardVisible: false,
  fullScoreboardStyle: 'multisport_jiohotstar_prime',
  fullScoreboardWidthPct: FULL_SCOREBOARD_BOUNDS.fullScoreboardWidthPct.defaultVal,
  fullScoreboardHeightPct: FULL_SCOREBOARD_BOUNDS.fullScoreboardHeightPct.defaultVal,
  fullScoreboardHeightPx: FULL_SCOREBOARD_BOUNDS.fullScoreboardHeightPx.defaultVal,
  fullScoreboardPosition: 'center',
  fullScoreboardScale: FULL_SCOREBOARD_BOUNDS.fullScoreboardScale.defaultVal,
  fullScoreboardOffsetX: FULL_SCOREBOARD_BOUNDS.fullScoreboardOffsetX.defaultVal,
  fullScoreboardOffsetY: FULL_SCOREBOARD_BOUNDS.fullScoreboardOffsetY.defaultVal,
  fullScoreboardAnimation: 'none',
  fullScoreboardTransition: 'zoom',
  fullScoreboardTransitionMs: FULL_SCOREBOARD_BOUNDS.fullScoreboardTransitionMs.defaultVal,
  fullScoreboardDesign: { ...DEFAULT_FULL_SCOREBOARD_DESIGN },
  customScoreboardDesign: { ...DEFAULT_CUSTOM_SCOREBOARD_DESIGN },
  eventAnimations: normalizeEventAnimationsConfig(DEFAULT_EVENT_ANIMATIONS),
  eventAnimationDisplayMode: 'scoreboard_takeover',
  liveMvpVisible: false,
  liveMvpPlayerName: '',
  liveMvpTeamName: '',
  liveMvpStatsLine: '',
  liveMvpLabel: 'LIVE MVP',
  liveMvpPosition: 'top-right',
  obsBox: { ...DEFAULT_OBS_BOX },
  viewerLandscapeBox: { ...DEFAULT_VIEWER_LANDSCAPE_BOX },
  viewerPortraitBox: { ...DEFAULT_VIEWER_PORTRAIT_BOX },
  portraitConfig: {},
  landscapeConfig: {},
  lowerThirdSystem: { ...DEFAULT_LOWER_THIRD_SYSTEM },
};

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

export function sanitizeHexColor(val: unknown, fallback: string): string {
  if (typeof val === 'string' && HEX_COLOR_RE.test(val.trim())) {
    return val.trim().toUpperCase();
  }
  return fallback;
}

export function sanitizeBrandLogoUrl(val: unknown): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim().slice(0, 500);
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/')) {
    return trimmed;
  }
  return '';
}

export function resolveBrandLogoUrl(
  _config?: Partial<BroadcastOverlayConfig> | null,
  serverLogoUrl?: string | null
): string {
  const envConfigured = sanitizeBrandLogoUrl(ENV_BRAND_LOGO_URL);
  if (envConfigured) return envConfigured;
  const server = sanitizeBrandLogoUrl(serverLogoUrl);
  if (server) return server;
  return '';
}

/**
 * Displays the full team name on all landscape/wide screens, and shows the
 * compact team code name on portrait screens.
 */
export function resolveScoreboardTeamName(
  fullName: string,
  shortCode: string,
  isPortrait = false
): string {
  const safeFull = (fullName || '').trim() || (shortCode || '').trim() || 'TEAM';
  const safeShort = (shortCode || '').trim() || safeFull;
  return isPortrait ? safeShort : safeFull;
}

export function hexToRgba(hex: string, alpha = 1): string {
  const safe = sanitizeHexColor(hex, '#090D1A');
  const r = parseInt(safe.slice(1, 3), 16);
  const g = parseInt(safe.slice(3, 5), 16);
  const b = parseInt(safe.slice(5, 7), 16);
  const a = Math.min(1, Math.max(0, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export function clampScaleNumber(val: unknown, min: number, max: number, fallback: number): number {
  const num = typeof val === 'number' ? val : typeof val === 'string' && val.trim() !== '' ? Number(val) : NaN;
  if (!Number.isFinite(num)) return fallback;
  const clamped = Math.min(max, Math.max(min, num));
  return Math.round(clamped * 100) / 100;
}

export function clampScoreboardGeometryBox(
  raw: Partial<ScoreboardGeometryBox> | Record<string, unknown> | null | undefined,
  defaults: ScoreboardGeometryBox = DEFAULT_OBS_BOX
): ScoreboardGeometryBox {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Partial<ScoreboardGeometryBox>;
  const widthPct = clampScaleNumber(
    src.widthPct,
    SCOREBOARD_BOX_BOUNDS.widthPct.min,
    SCOREBOARD_BOX_BOUNDS.widthPct.max,
    defaults.widthPct
  );
  const maxXPct = Math.min(SCOREBOARD_BOX_BOUNDS.xPct.max, Math.max(0, 100 - widthPct));
  const xPct = clampScaleNumber(
    src.xPct,
    SCOREBOARD_BOX_BOUNDS.xPct.min,
    maxXPct,
    Math.min(defaults.xPct, maxXPct)
  );
  const yPct = clampScaleNumber(
    src.yPct,
    SCOREBOARD_BOX_BOUNDS.yPct.min,
    SCOREBOARD_BOX_BOUNDS.yPct.max,
    defaults.yPct
  );
  const rawHeightVal: unknown = src.heightPx;
  const rawH = typeof rawHeightVal === 'number' ? rawHeightVal : typeof rawHeightVal === 'string' && rawHeightVal.trim() !== '' ? Number(rawHeightVal) : NaN;
  const heightPx =
    Number.isFinite(rawH) && rawH > 0
      ? Math.round(clampScaleNumber(rawH, 44, SCOREBOARD_BOX_BOUNDS.heightPx.max, 0))
      : 0;
  const scale = clampScaleNumber(
    src.scale,
    SCOREBOARD_BOX_BOUNDS.scale.min,
    SCOREBOARD_BOX_BOUNDS.scale.max,
    defaults.scale
  );
  return {
    enabled: typeof src.enabled === 'boolean' ? src.enabled : defaults.enabled,
    xPct,
    yPct,
    widthPct,
    heightPx,
    scale,
  };
}

export function normalizeCustomScoreboardDesign(
  raw?: Partial<CustomScoreboardDesign> | Record<string, unknown> | null
): CustomScoreboardDesign {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Partial<CustomScoreboardDesign>;
  const bool = (val: unknown, def: boolean): boolean => (typeof val === 'boolean' ? val : def);

  const layoutVariant: CustomScoreboardLayoutVariant = CUSTOM_LAYOUT_VARIANTS.includes(
    src.layoutVariant as CustomScoreboardLayoutVariant
  )
    ? (src.layoutVariant as CustomScoreboardLayoutVariant)
    : DEFAULT_CUSTOM_SCOREBOARD_DESIGN.layoutVariant;

  const fontFamily: CustomScoreboardFontFamily = CUSTOM_FONT_FAMILIES.includes(
    src.fontFamily as CustomScoreboardFontFamily
  )
    ? (src.fontFamily as CustomScoreboardFontFamily)
    : DEFAULT_CUSTOM_SCOREBOARD_DESIGN.fontFamily;

  const fontWeight: CustomScoreboardFontWeight = CUSTOM_FONT_WEIGHTS.includes(
    src.fontWeight as CustomScoreboardFontWeight
  )
    ? (src.fontWeight as CustomScoreboardFontWeight)
    : DEFAULT_CUSTOM_SCOREBOARD_DESIGN.fontWeight;

  return {
    layoutVariant,
    primaryColor: sanitizeHexColor(src.primaryColor, DEFAULT_CUSTOM_SCOREBOARD_DESIGN.primaryColor),
    secondaryColor: sanitizeHexColor(
      src.secondaryColor,
      DEFAULT_CUSTOM_SCOREBOARD_DESIGN.secondaryColor
    ),
    backgroundColor: sanitizeHexColor(
      src.backgroundColor,
      DEFAULT_CUSTOM_SCOREBOARD_DESIGN.backgroundColor
    ),
    backgroundOpacity: clampScaleNumber(
      src.backgroundOpacity,
      CUSTOM_DESIGN_BOUNDS.backgroundOpacity.min,
      CUSTOM_DESIGN_BOUNDS.backgroundOpacity.max,
      DEFAULT_CUSTOM_SCOREBOARD_DESIGN.backgroundOpacity
    ),
    accentColor: sanitizeHexColor(src.accentColor, DEFAULT_CUSTOM_SCOREBOARD_DESIGN.accentColor),
    textColor: sanitizeHexColor(src.textColor, DEFAULT_CUSTOM_SCOREBOARD_DESIGN.textColor),
    subStripColor: sanitizeHexColor(
      src.subStripColor,
      DEFAULT_CUSTOM_SCOREBOARD_DESIGN.subStripColor
    ),
    borderColor: sanitizeHexColor(src.borderColor, DEFAULT_CUSTOM_SCOREBOARD_DESIGN.borderColor),
    borderWidth: Math.round(
      clampScaleNumber(
        src.borderWidth,
        CUSTOM_DESIGN_BOUNDS.borderWidth.min,
        CUSTOM_DESIGN_BOUNDS.borderWidth.max,
        DEFAULT_CUSTOM_SCOREBOARD_DESIGN.borderWidth
      )
    ),
    glowColor: sanitizeHexColor(src.glowColor, DEFAULT_CUSTOM_SCOREBOARD_DESIGN.glowColor),
    glowIntensity: Math.round(
      clampScaleNumber(
        src.glowIntensity,
        CUSTOM_DESIGN_BOUNDS.glowIntensity.min,
        CUSTOM_DESIGN_BOUNDS.glowIntensity.max,
        DEFAULT_CUSTOM_SCOREBOARD_DESIGN.glowIntensity
      )
    ),
    borderRadius: Math.round(
      clampScaleNumber(
        src.borderRadius,
        CUSTOM_DESIGN_BOUNDS.borderRadius.min,
        CUSTOM_DESIGN_BOUNDS.borderRadius.max,
        DEFAULT_CUSTOM_SCOREBOARD_DESIGN.borderRadius
      )
    ),
    fontFamily,
    fontWeight,
    showBorders: bool(src.showBorders, DEFAULT_CUSTOM_SCOREBOARD_DESIGN.showBorders),
    showGradient: bool(src.showGradient, DEFAULT_CUSTOM_SCOREBOARD_DESIGN.showGradient),
    showShadow: bool(src.showShadow, DEFAULT_CUSTOM_SCOREBOARD_DESIGN.showShadow),
    showDivider: bool(src.showDivider, DEFAULT_CUSTOM_SCOREBOARD_DESIGN.showDivider),
    showTelemetryBar: bool(src.showTelemetryBar, DEFAULT_CUSTOM_SCOREBOARD_DESIGN.showTelemetryBar),
    canvasLayout: src.canvasLayout
      ? normalizeCustomScoreboardCanvasConfig(src.canvasLayout)
      : { ...DEFAULT_CUSTOM_CANVAS_CONFIG, elements: [], groups: [] },
  };
}

function clampOptionalPositiveInt(val: unknown, min: number, max: number): number {
  const num =
    typeof val === 'number'
      ? val
      : typeof val === 'string' && val.trim() !== ''
        ? Number(val)
        : NaN;
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.round(clampScaleNumber(num, min, max, min));
}

export function normalizeSponsorAdDesign(
  raw?: Partial<SponsorAdDesignConfig> | Record<string, unknown> | null
): SponsorAdDesignConfig {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Partial<SponsorAdDesignConfig>;
  const bool = (val: unknown, def: boolean): boolean => (typeof val === 'boolean' ? val : def);
  return {
    useCustomColors: bool(src.useCustomColors, DEFAULT_SPONSOR_AD_DESIGN.useCustomColors),
    backgroundColor: sanitizeHexColor(src.backgroundColor, DEFAULT_SPONSOR_AD_DESIGN.backgroundColor),
    backgroundOpacity: clampScaleNumber(
      src.backgroundOpacity,
      AD_DESIGN_BOUNDS.opacity.min,
      AD_DESIGN_BOUNDS.opacity.max,
      DEFAULT_SPONSOR_AD_DESIGN.backgroundOpacity
    ),
    accentColor: sanitizeHexColor(src.accentColor, DEFAULT_SPONSOR_AD_DESIGN.accentColor),
    ctaBgColor: sanitizeHexColor(src.ctaBgColor, DEFAULT_SPONSOR_AD_DESIGN.ctaBgColor),
    ctaTextColor: sanitizeHexColor(src.ctaTextColor, DEFAULT_SPONSOR_AD_DESIGN.ctaTextColor),
    textColor: sanitizeHexColor(src.textColor, DEFAULT_SPONSOR_AD_DESIGN.textColor),
    borderColor: sanitizeHexColor(src.borderColor, DEFAULT_SPONSOR_AD_DESIGN.borderColor),
    borderWidth: Math.round(
      clampScaleNumber(
        src.borderWidth,
        AD_DESIGN_BOUNDS.borderWidth.min,
        AD_DESIGN_BOUNDS.borderWidth.max,
        DEFAULT_SPONSOR_AD_DESIGN.borderWidth
      )
    ),
    borderRadius: Math.round(
      clampScaleNumber(
        src.borderRadius,
        AD_DESIGN_BOUNDS.borderRadius.min,
        AD_DESIGN_BOUNDS.borderRadius.max,
        DEFAULT_SPONSOR_AD_DESIGN.borderRadius
      )
    ),
    glowIntensity: Math.round(
      clampScaleNumber(
        src.glowIntensity,
        AD_DESIGN_BOUNDS.glowIntensity.min,
        AD_DESIGN_BOUNDS.glowIntensity.max,
        DEFAULT_SPONSOR_AD_DESIGN.glowIntensity
      )
    ),
    showBadge: bool(src.showBadge, DEFAULT_SPONSOR_AD_DESIGN.showBadge),
    badgeText:
      typeof src.badgeText === 'string' && src.badgeText.trim()
        ? src.badgeText.trim().slice(0, 60)
        : DEFAULT_SPONSOR_AD_DESIGN.badgeText,
  };
}

export function normalizeTimeoutAdDesign(
  raw?: Partial<TimeoutAdDesignConfig> | Record<string, unknown> | null
): TimeoutAdDesignConfig {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Partial<TimeoutAdDesignConfig>;
  const bool = (val: unknown, def: boolean): boolean => (typeof val === 'boolean' ? val : def);
  return {
    useCustomColors: bool(src.useCustomColors, DEFAULT_TIMEOUT_AD_DESIGN.useCustomColors),
    backdropColor: sanitizeHexColor(src.backdropColor, DEFAULT_TIMEOUT_AD_DESIGN.backdropColor),
    backdropOpacity: clampScaleNumber(
      src.backdropOpacity,
      AD_DESIGN_BOUNDS.opacity.min,
      AD_DESIGN_BOUNDS.opacity.max,
      DEFAULT_TIMEOUT_AD_DESIGN.backdropOpacity
    ),
    cardColor: sanitizeHexColor(src.cardColor, DEFAULT_TIMEOUT_AD_DESIGN.cardColor),
    cardOpacity: clampScaleNumber(
      src.cardOpacity,
      AD_DESIGN_BOUNDS.opacity.min,
      AD_DESIGN_BOUNDS.opacity.max,
      DEFAULT_TIMEOUT_AD_DESIGN.cardOpacity
    ),
    accentColor: sanitizeHexColor(src.accentColor, DEFAULT_TIMEOUT_AD_DESIGN.accentColor),
    ctaBgColor: sanitizeHexColor(src.ctaBgColor, DEFAULT_TIMEOUT_AD_DESIGN.ctaBgColor),
    textColor: sanitizeHexColor(src.textColor, DEFAULT_TIMEOUT_AD_DESIGN.textColor),
    borderColor: sanitizeHexColor(src.borderColor, DEFAULT_TIMEOUT_AD_DESIGN.borderColor),
    borderWidth: Math.round(
      clampScaleNumber(
        src.borderWidth,
        AD_DESIGN_BOUNDS.borderWidth.min,
        AD_DESIGN_BOUNDS.borderWidth.max,
        DEFAULT_TIMEOUT_AD_DESIGN.borderWidth
      )
    ),
    borderRadius: Math.round(
      clampScaleNumber(
        src.borderRadius,
        AD_DESIGN_BOUNDS.borderRadius.min,
        AD_DESIGN_BOUNDS.borderRadius.max,
        DEFAULT_TIMEOUT_AD_DESIGN.borderRadius
      )
    ),
    glowIntensity: Math.round(
      clampScaleNumber(
        src.glowIntensity,
        AD_DESIGN_BOUNDS.glowIntensity.min,
        AD_DESIGN_BOUNDS.glowIntensity.max,
        DEFAULT_TIMEOUT_AD_DESIGN.glowIntensity
      )
    ),
    showLiveScoreBar: bool(src.showLiveScoreBar, DEFAULT_TIMEOUT_AD_DESIGN.showLiveScoreBar),
    showResumeStrip: bool(src.showResumeStrip, DEFAULT_TIMEOUT_AD_DESIGN.showResumeStrip),
  };
}

export function normalizeFullScoreboardDesign(
  raw?: Partial<FullScoreboardDesignConfig> | Record<string, unknown> | null
): FullScoreboardDesignConfig {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Partial<FullScoreboardDesignConfig>;
  const bool = (val: unknown, def: boolean): boolean => (typeof val === 'boolean' ? val : def);

  const heroArchitecture: FullScoreboardHeroArch = FULL_SCOREBOARD_HERO_ARCHS.includes(
    src.heroArchitecture as FullScoreboardHeroArch
  )
    ? (src.heroArchitecture as FullScoreboardHeroArch)
    : DEFAULT_FULL_SCOREBOARD_DESIGN.heroArchitecture;

  const fontFamily: CustomScoreboardFontFamily = CUSTOM_FONT_FAMILIES.includes(
    src.fontFamily as CustomScoreboardFontFamily
  )
    ? (src.fontFamily as CustomScoreboardFontFamily)
    : DEFAULT_FULL_SCOREBOARD_DESIGN.fontFamily;

  return {
    useCustomColors: bool(src.useCustomColors, DEFAULT_FULL_SCOREBOARD_DESIGN.useCustomColors),
    heroArchitecture,
    fontFamily,
    backgroundColor: sanitizeHexColor(
      src.backgroundColor,
      DEFAULT_FULL_SCOREBOARD_DESIGN.backgroundColor
    ),
    backgroundOpacity: clampScaleNumber(
      src.backgroundOpacity,
      AD_DESIGN_BOUNDS.opacity.min,
      AD_DESIGN_BOUNDS.opacity.max,
      DEFAULT_FULL_SCOREBOARD_DESIGN.backgroundOpacity
    ),
    panelColor: sanitizeHexColor(src.panelColor, DEFAULT_FULL_SCOREBOARD_DESIGN.panelColor),
    panelOpacity: clampScaleNumber(
      src.panelOpacity,
      AD_DESIGN_BOUNDS.opacity.min,
      AD_DESIGN_BOUNDS.opacity.max,
      DEFAULT_FULL_SCOREBOARD_DESIGN.panelOpacity
    ),
    accentColor: sanitizeHexColor(src.accentColor, DEFAULT_FULL_SCOREBOARD_DESIGN.accentColor),
    textColor: sanitizeHexColor(src.textColor, DEFAULT_FULL_SCOREBOARD_DESIGN.textColor),
    borderColor: sanitizeHexColor(src.borderColor, DEFAULT_FULL_SCOREBOARD_DESIGN.borderColor),
    borderWidth: Math.round(
      clampScaleNumber(
        src.borderWidth,
        AD_DESIGN_BOUNDS.borderWidth.min,
        AD_DESIGN_BOUNDS.borderWidth.max,
        DEFAULT_FULL_SCOREBOARD_DESIGN.borderWidth
      )
    ),
    borderRadius: Math.round(
      clampScaleNumber(
        src.borderRadius,
        AD_DESIGN_BOUNDS.borderRadius.min,
        AD_DESIGN_BOUNDS.borderRadius.max,
        DEFAULT_FULL_SCOREBOARD_DESIGN.borderRadius
      )
    ),
    glowIntensity: Math.round(
      clampScaleNumber(
        src.glowIntensity,
        AD_DESIGN_BOUNDS.glowIntensity.min,
        AD_DESIGN_BOUNDS.glowIntensity.max,
        DEFAULT_FULL_SCOREBOARD_DESIGN.glowIntensity
      )
    ),
    showHeader: bool(src.showHeader, DEFAULT_FULL_SCOREBOARD_DESIGN.showHeader),
    showFooter: bool(src.showFooter, DEFAULT_FULL_SCOREBOARD_DESIGN.showFooter),
    showRecentBalls: bool(src.showRecentBalls, DEFAULT_FULL_SCOREBOARD_DESIGN.showRecentBalls),
  };
}

export function normalizeOverlayConfig(
  raw?: Partial<BroadcastOverlayConfig> | Record<string, unknown> | null
): BroadcastOverlayConfig {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Partial<BroadcastOverlayConfig>;

  const mode: OverlayMode = OVERLAY_MODES.includes(src.mode as OverlayMode)
    ? (src.mode as OverlayMode)
    : DEFAULT_OVERLAY_CONFIG.mode;

  const position: OverlayPosition = OVERLAY_POSITIONS.includes(src.position as OverlayPosition)
    ? (src.position as OverlayPosition)
    : DEFAULT_OVERLAY_CONFIG.position;

  const brandLogoPosition: OverlayPosition = OVERLAY_POSITIONS.includes(
    src.brandLogoPosition as OverlayPosition
  )
    ? (src.brandLogoPosition as OverlayPosition)
    : DEFAULT_OVERLAY_CONFIG.brandLogoPosition;

  const sponsorAdPosition: OverlayPosition = OVERLAY_POSITIONS.includes(
    src.sponsorAdPosition as OverlayPosition
  )
    ? (src.sponsorAdPosition as OverlayPosition)
    : DEFAULT_OVERLAY_CONFIG.sponsorAdPosition;

  const scale: OverlayScale = OVERLAY_SCALES.includes(src.scale as OverlayScale)
    ? (src.scale as OverlayScale)
    : DEFAULT_OVERLAY_CONFIG.scale;

  const theme: OverlayTheme = OVERLAY_THEMES.includes(src.theme as OverlayTheme)
    ? (src.theme as OverlayTheme)
    : DEFAULT_OVERLAY_CONFIG.theme;

  const style: ScoreboardStyleId = VALID_SCOREBOARD_STYLES.includes(src.style as ScoreboardStyleId)
    ? (src.style as ScoreboardStyleId)
    : DEFAULT_OVERLAY_CONFIG.style;

  const sponsorAdAnimation: SponsorAdAnimation = SPONSOR_AD_ANIMATIONS.includes(
    src.sponsorAdAnimation as SponsorAdAnimation
  )
    ? (src.sponsorAdAnimation as SponsorAdAnimation)
    : DEFAULT_OVERLAY_CONFIG.sponsorAdAnimation;

  const sponsorAdTransition: SponsorAdTransition = SPONSOR_AD_TRANSITIONS.includes(
    src.sponsorAdTransition as SponsorAdTransition
  )
    ? (src.sponsorAdTransition as SponsorAdTransition)
    : DEFAULT_OVERLAY_CONFIG.sponsorAdTransition;

  const timeoutDisplayMode: TimeoutDisplayMode = TIMEOUT_DISPLAY_MODES.includes(
    src.timeoutDisplayMode as TimeoutDisplayMode
  )
    ? (src.timeoutDisplayMode as TimeoutDisplayMode)
    : DEFAULT_OVERLAY_CONFIG.timeoutDisplayMode;

  const timeoutAdPosition: TimeoutAdPosition = TIMEOUT_AD_POSITIONS.includes(
    src.timeoutAdPosition as TimeoutAdPosition
  )
    ? (src.timeoutAdPosition as TimeoutAdPosition)
    : DEFAULT_OVERLAY_CONFIG.timeoutAdPosition;

  const timeoutAdLayout: TimeoutAdLayout = TIMEOUT_AD_LAYOUTS.includes(
    src.timeoutAdLayout as TimeoutAdLayout
  )
    ? (src.timeoutAdLayout as TimeoutAdLayout)
    : DEFAULT_OVERLAY_CONFIG.timeoutAdLayout;

  const timeoutAdAnimation: SponsorAdAnimation = SPONSOR_AD_ANIMATIONS.includes(
    src.timeoutAdAnimation as SponsorAdAnimation
  )
    ? (src.timeoutAdAnimation as SponsorAdAnimation)
    : DEFAULT_OVERLAY_CONFIG.timeoutAdAnimation;

  const timeoutAdTransition: SponsorAdTransition = SPONSOR_AD_TRANSITIONS.includes(
    src.timeoutAdTransition as SponsorAdTransition
  )
    ? (src.timeoutAdTransition as SponsorAdTransition)
    : DEFAULT_OVERLAY_CONFIG.timeoutAdTransition;

  const fullScoreboardStyle: FullScoreboardStyleId = VALID_FULL_SCOREBOARD_STYLES.includes(
    src.fullScoreboardStyle as FullScoreboardStyleId
  )
    ? (src.fullScoreboardStyle as FullScoreboardStyleId)
    : DEFAULT_OVERLAY_CONFIG.fullScoreboardStyle;

  const sponsorAdLayout: SponsorAdLayout = SPONSOR_AD_LAYOUTS.includes(
    src.sponsorAdLayout as SponsorAdLayout
  )
    ? (src.sponsorAdLayout as SponsorAdLayout)
    : DEFAULT_OVERLAY_CONFIG.sponsorAdLayout;

  const fullScoreboardPosition: TimeoutAdPosition = TIMEOUT_AD_POSITIONS.includes(
    src.fullScoreboardPosition as TimeoutAdPosition
  )
    ? (src.fullScoreboardPosition as TimeoutAdPosition)
    : DEFAULT_OVERLAY_CONFIG.fullScoreboardPosition;

  const fullScoreboardAnimation: SponsorAdAnimation = SPONSOR_AD_ANIMATIONS.includes(
    src.fullScoreboardAnimation as SponsorAdAnimation
  )
    ? (src.fullScoreboardAnimation as SponsorAdAnimation)
    : DEFAULT_OVERLAY_CONFIG.fullScoreboardAnimation;

  const fullScoreboardTransition: SponsorAdTransition = SPONSOR_AD_TRANSITIONS.includes(
    src.fullScoreboardTransition as SponsorAdTransition
  )
    ? (src.fullScoreboardTransition as SponsorAdTransition)
    : DEFAULT_OVERLAY_CONFIG.fullScoreboardTransition;

  const liveMvpPosition: OverlayPosition = OVERLAY_POSITIONS.includes(
    src.liveMvpPosition as OverlayPosition
  )
    ? (src.liveMvpPosition as OverlayPosition)
    : DEFAULT_OVERLAY_CONFIG.liveMvpPosition;

  const eventAnimationDisplayMode: EventAnimationDisplayMode = EVENT_ANIMATION_DISPLAY_MODES.includes(
    src.eventAnimationDisplayMode as EventAnimationDisplayMode
  )
    ? (src.eventAnimationDisplayMode as EventAnimationDisplayMode)
    : DEFAULT_OVERLAY_CONFIG.eventAnimationDisplayMode;

  const bool = (val: unknown, def: boolean): boolean =>
    typeof val === 'boolean' ? val : def;

  return {
    visible: bool(src.visible, DEFAULT_OVERLAY_CONFIG.visible),
    mode,
    position,
    scale,
    theme,
    style,
    teamAColor: sanitizeHexColor(src.teamAColor, DEFAULT_OVERLAY_CONFIG.teamAColor),
    teamBColor: sanitizeHexColor(src.teamBColor, DEFAULT_OVERLAY_CONFIG.teamBColor),
    showTournamentName: bool(src.showTournamentName, DEFAULT_OVERLAY_CONFIG.showTournamentName),
    showTeamLogos: bool(src.showTeamLogos, DEFAULT_OVERLAY_CONFIG.showTeamLogos),
    showRunRate: bool(src.showRunRate, DEFAULT_OVERLAY_CONFIG.showRunRate),
    showRequiredRunRate: bool(src.showRequiredRunRate, DEFAULT_OVERLAY_CONFIG.showRequiredRunRate),
    showTarget: bool(src.showTarget, DEFAULT_OVERLAY_CONFIG.showTarget),
    showRunsRequired: bool(src.showRunsRequired, DEFAULT_OVERLAY_CONFIG.showRunsRequired),
    showBallsRemaining: bool(src.showBallsRemaining, DEFAULT_OVERLAY_CONFIG.showBallsRemaining),
    showBatters: bool(src.showBatters, DEFAULT_OVERLAY_CONFIG.showBatters),
    showBowler: bool(src.showBowler, DEFAULT_OVERLAY_CONFIG.showBowler),
    showRecentOver: bool(src.showRecentOver, DEFAULT_OVERLAY_CONFIG.showRecentOver),
    showLiveIndicator: bool(src.showLiveIndicator, DEFAULT_OVERLAY_CONFIG.showLiveIndicator),
    showMatchStatus: bool(src.showMatchStatus, DEFAULT_OVERLAY_CONFIG.showMatchStatus),
    showScoreboardInPortraitPlayer: bool(
      src.showScoreboardInPortraitPlayer,
      DEFAULT_OVERLAY_CONFIG.showScoreboardInPortraitPlayer
    ),
    showScoreboardInLandscapePlayer: bool(
      src.showScoreboardInLandscapePlayer,
      DEFAULT_OVERLAY_CONFIG.showScoreboardInLandscapePlayer
    ),
    viewerVisible: bool(src.viewerVisible, DEFAULT_OVERLAY_CONFIG.viewerVisible),
    version:
      typeof src.version === 'number' && Number.isFinite(src.version) && src.version >= 1
        ? Math.floor(src.version)
        : 1,
    ...(typeof src.updatedAt === 'string' && src.updatedAt.trim()
      ? { updatedAt: src.updatedAt.trim() }
      : {}),
    customScale: clampScaleNumber(
      src.customScale,
      OVERLAY_SLIDER_BOUNDS.customScale.min,
      OVERLAY_SLIDER_BOUNDS.customScale.max,
      DEFAULT_OVERLAY_CONFIG.customScale
    ),
    textScale: clampScaleNumber(
      src.textScale,
      OVERLAY_SLIDER_BOUNDS.textScale.min,
      OVERLAY_SLIDER_BOUNDS.textScale.max,
      DEFAULT_OVERLAY_CONFIG.textScale
    ),
    scoreScale: clampScaleNumber(
      src.scoreScale,
      OVERLAY_SLIDER_BOUNDS.scoreScale.min,
      OVERLAY_SLIDER_BOUNDS.scoreScale.max,
      DEFAULT_OVERLAY_CONFIG.scoreScale
    ),
    logoScale: clampScaleNumber(
      src.logoScale,
      OVERLAY_SLIDER_BOUNDS.logoScale.min,
      OVERLAY_SLIDER_BOUNDS.logoScale.max,
      DEFAULT_OVERLAY_CONFIG.logoScale
    ),
    teamNameScale: clampScaleNumber(
      src.teamNameScale,
      OVERLAY_SLIDER_BOUNDS.teamNameScale.min,
      OVERLAY_SLIDER_BOUNDS.teamNameScale.max,
      DEFAULT_OVERLAY_CONFIG.teamNameScale
    ),
    metaScale: clampScaleNumber(
      src.metaScale,
      OVERLAY_SLIDER_BOUNDS.metaScale.min,
      OVERLAY_SLIDER_BOUNDS.metaScale.max,
      DEFAULT_OVERLAY_CONFIG.metaScale
    ),
    ...(src.marginX !== undefined
      ? {
          marginX: Math.round(
            clampScaleNumber(
              src.marginX,
              OVERLAY_LAYOUT_STYLE_BOUNDS.marginX.min,
              OVERLAY_LAYOUT_STYLE_BOUNDS.marginX.max,
              OVERLAY_LAYOUT_STYLE_BOUNDS.marginX.defaultVal
            )
          ),
        }
      : {}),
    ...(src.marginY !== undefined
      ? {
          marginY: Math.round(
            clampScaleNumber(
              src.marginY,
              OVERLAY_LAYOUT_STYLE_BOUNDS.marginY.min,
              OVERLAY_LAYOUT_STYLE_BOUNDS.marginY.max,
              OVERLAY_LAYOUT_STYLE_BOUNDS.marginY.defaultVal
            )
          ),
        }
      : {}),
    ...(src.paddingX !== undefined
      ? {
          paddingX: Math.round(
            clampScaleNumber(
              src.paddingX,
              OVERLAY_LAYOUT_STYLE_BOUNDS.paddingX.min,
              OVERLAY_LAYOUT_STYLE_BOUNDS.paddingX.max,
              OVERLAY_LAYOUT_STYLE_BOUNDS.paddingX.defaultVal
            )
          ),
        }
      : {}),
    ...(src.paddingY !== undefined
      ? {
          paddingY: Math.round(
            clampScaleNumber(
              src.paddingY,
              OVERLAY_LAYOUT_STYLE_BOUNDS.paddingY.min,
              OVERLAY_LAYOUT_STYLE_BOUNDS.paddingY.max,
              OVERLAY_LAYOUT_STYLE_BOUNDS.paddingY.defaultVal
            )
          ),
        }
      : {}),
    ...(typeof src.backgroundColor === 'string' && HEX_COLOR_RE.test(src.backgroundColor.trim())
      ? { backgroundColor: src.backgroundColor.trim().toUpperCase() }
      : {}),
    ...(src.backgroundOpacity !== undefined
      ? {
          backgroundOpacity: clampScaleNumber(
            src.backgroundOpacity,
            OVERLAY_LAYOUT_STYLE_BOUNDS.backgroundOpacity.min,
            OVERLAY_LAYOUT_STYLE_BOUNDS.backgroundOpacity.max,
            OVERLAY_LAYOUT_STYLE_BOUNDS.backgroundOpacity.defaultVal
          ),
        }
      : {}),
    ...(typeof src.borderColor === 'string' && HEX_COLOR_RE.test(src.borderColor.trim())
      ? { borderColor: src.borderColor.trim().toUpperCase() }
      : {}),
    ...(src.borderWidth !== undefined
      ? {
          borderWidth: Math.round(
            clampScaleNumber(
              src.borderWidth,
              OVERLAY_LAYOUT_STYLE_BOUNDS.borderWidth.min,
              OVERLAY_LAYOUT_STYLE_BOUNDS.borderWidth.max,
              OVERLAY_LAYOUT_STYLE_BOUNDS.borderWidth.defaultVal
            )
          ),
        }
      : {}),
    ...(src.borderRadius !== undefined
      ? {
          borderRadius: Math.round(
            clampScaleNumber(
              src.borderRadius,
              OVERLAY_LAYOUT_STYLE_BOUNDS.borderRadius.min,
              OVERLAY_LAYOUT_STYLE_BOUNDS.borderRadius.max,
              OVERLAY_LAYOUT_STYLE_BOUNDS.borderRadius.defaultVal
            )
          ),
        }
      : {}),
    ...(typeof src.textColor === 'string' && HEX_COLOR_RE.test(src.textColor.trim())
      ? { textColor: src.textColor.trim().toUpperCase() }
      : {}),
    ...(CUSTOM_FONT_FAMILIES.includes(src.fontFamily as CustomScoreboardFontFamily)
      ? { fontFamily: src.fontFamily as CustomScoreboardFontFamily }
      : {}),
    ...(CUSTOM_FONT_WEIGHTS.includes(src.fontWeight as CustomScoreboardFontWeight)
      ? { fontWeight: src.fontWeight as CustomScoreboardFontWeight }
      : {}),
    showBrandLogo: bool(src.showBrandLogo, DEFAULT_OVERLAY_CONFIG.showBrandLogo),
    brandLogoUrl: '',
    brandLogoPosition,
    brandLogoSize: Math.round(
      clampScaleNumber(
        src.brandLogoSize,
        BRAND_LOGO_BOUNDS.brandLogoSize.min,
        BRAND_LOGO_BOUNDS.brandLogoSize.max,
        DEFAULT_OVERLAY_CONFIG.brandLogoSize
      )
    ),
    brandLogoOpacity: clampScaleNumber(
      src.brandLogoOpacity,
      BRAND_LOGO_BOUNDS.brandLogoOpacity.min,
      BRAND_LOGO_BOUNDS.brandLogoOpacity.max,
      DEFAULT_OVERLAY_CONFIG.brandLogoOpacity
    ),
    brandLogoOffsetX: Math.round(
      clampScaleNumber(
        src.brandLogoOffsetX,
        BRAND_LOGO_BOUNDS.brandLogoOffsetX.min,
        BRAND_LOGO_BOUNDS.brandLogoOffsetX.max,
        DEFAULT_OVERLAY_CONFIG.brandLogoOffsetX
      )
    ),
    brandLogoOffsetY: Math.round(
      clampScaleNumber(
        src.brandLogoOffsetY,
        BRAND_LOGO_BOUNDS.brandLogoOffsetY.min,
        BRAND_LOGO_BOUNDS.brandLogoOffsetY.max,
        DEFAULT_OVERLAY_CONFIG.brandLogoOffsetY
      )
    ),
    sponsorAdVisible: bool(src.sponsorAdVisible, DEFAULT_OVERLAY_CONFIG.sponsorAdVisible),
    sponsorAdId: typeof src.sponsorAdId === 'string' ? src.sponsorAdId.trim().slice(0, 80) : '',
    sponsorAdName: typeof src.sponsorAdName === 'string' ? src.sponsorAdName.trim().slice(0, 120) : '',
    sponsorAdTagline:
      typeof src.sponsorAdTagline === 'string' ? src.sponsorAdTagline.trim().slice(0, 200) : '',
    sponsorAdLogoUrl: sanitizeBrandLogoUrl(src.sponsorAdLogoUrl),
    sponsorAdCta: typeof src.sponsorAdCta === 'string' ? src.sponsorAdCta.trim().slice(0, 60) : '',
    sponsorAdPosition,
    sponsorAdDurationSeconds: Math.round(
      clampScaleNumber(
        src.sponsorAdDurationSeconds,
        SPONSOR_AD_TIMING_BOUNDS.sponsorAdDurationSeconds.min,
        SPONSOR_AD_TIMING_BOUNDS.sponsorAdDurationSeconds.max,
        DEFAULT_OVERLAY_CONFIG.sponsorAdDurationSeconds
      )
    ),
    sponsorAdAnimation,
    sponsorAdTransition,
    sponsorAdTransitionMs: Math.round(
      clampScaleNumber(
        src.sponsorAdTransitionMs,
        SPONSOR_AD_TIMING_BOUNDS.sponsorAdTransitionMs.min,
        SPONSOR_AD_TIMING_BOUNDS.sponsorAdTransitionMs.max,
        DEFAULT_OVERLAY_CONFIG.sponsorAdTransitionMs
      )
    ),
    sponsorAdRepeatIntervalSeconds: Math.round(
      clampScaleNumber(
        src.sponsorAdRepeatIntervalSeconds,
        SPONSOR_AD_TIMING_BOUNDS.sponsorAdRepeatIntervalSeconds.min,
        SPONSOR_AD_TIMING_BOUNDS.sponsorAdRepeatIntervalSeconds.max,
        DEFAULT_OVERLAY_CONFIG.sponsorAdRepeatIntervalSeconds
      )
    ),
    sponsorAdRepeatContinuously: bool(
      src.sponsorAdRepeatContinuously,
      DEFAULT_OVERLAY_CONFIG.sponsorAdRepeatContinuously
    ),
    sponsorAdScale: clampScaleNumber(
      src.sponsorAdScale,
      SPONSOR_AD_TIMING_BOUNDS.sponsorAdScale.min,
      SPONSOR_AD_TIMING_BOUNDS.sponsorAdScale.max,
      DEFAULT_OVERLAY_CONFIG.sponsorAdScale
    ),
    sponsorAdOffsetX: Math.round(
      clampScaleNumber(
        src.sponsorAdOffsetX,
        SPONSOR_AD_TIMING_BOUNDS.sponsorAdOffsetX.min,
        SPONSOR_AD_TIMING_BOUNDS.sponsorAdOffsetX.max,
        DEFAULT_OVERLAY_CONFIG.sponsorAdOffsetX
      )
    ),
    sponsorAdOffsetY: Math.round(
      clampScaleNumber(
        src.sponsorAdOffsetY,
        SPONSOR_AD_TIMING_BOUNDS.sponsorAdOffsetY.min,
        SPONSOR_AD_TIMING_BOUNDS.sponsorAdOffsetY.max,
        DEFAULT_OVERLAY_CONFIG.sponsorAdOffsetY
      )
    ),
    sponsorAdLayout,
    sponsorAdWidthPx: clampOptionalPositiveInt(
      src.sponsorAdWidthPx,
      SPONSOR_AD_TIMING_BOUNDS.sponsorAdWidthPx.min,
      SPONSOR_AD_TIMING_BOUNDS.sponsorAdWidthPx.max
    ),
    sponsorAdHeightPx: clampOptionalPositiveInt(
      src.sponsorAdHeightPx,
      SPONSOR_AD_TIMING_BOUNDS.sponsorAdHeightPx.min,
      SPONSOR_AD_TIMING_BOUNDS.sponsorAdHeightPx.max
    ),
    sponsorAdDesign: normalizeSponsorAdDesign(src.sponsorAdDesign),
    timeoutDisplayMode,
    timeoutFullscreenSponsorAdActive: bool(
      src.timeoutFullscreenSponsorAdActive,
      DEFAULT_OVERLAY_CONFIG.timeoutFullscreenSponsorAdActive
    ),
    timeoutAdSponsorId:
      typeof src.timeoutAdSponsorId === 'string' ? src.timeoutAdSponsorId.trim().slice(0, 80) : '',
    timeoutAdTitle:
      typeof src.timeoutAdTitle === 'string' ? src.timeoutAdTitle.trim().slice(0, 120) : '',
    timeoutAdSubtitle:
      typeof src.timeoutAdSubtitle === 'string' ? src.timeoutAdSubtitle.trim().slice(0, 200) : '',
    timeoutAdLogoUrl: sanitizeBrandLogoUrl(src.timeoutAdLogoUrl),
    timeoutAdCta:
      typeof src.timeoutAdCta === 'string' ? src.timeoutAdCta.trim().slice(0, 60) : '',
    timeoutAdBadgeText:
      typeof src.timeoutAdBadgeText === 'string' && src.timeoutAdBadgeText.trim()
        ? src.timeoutAdBadgeText.trim().slice(0, 60)
        : DEFAULT_OVERLAY_CONFIG.timeoutAdBadgeText,
    timeoutAdPosition,
    timeoutAdLayout,
    timeoutAdDurationSeconds: Math.round(
      clampScaleNumber(
        src.timeoutAdDurationSeconds,
        SPONSOR_AD_TIMING_BOUNDS.timeoutAdDurationSeconds.min,
        SPONSOR_AD_TIMING_BOUNDS.timeoutAdDurationSeconds.max,
        DEFAULT_OVERLAY_CONFIG.timeoutAdDurationSeconds
      )
    ),
    timeoutAdAnimation,
    timeoutAdTransition,
    timeoutAdTransitionMs: Math.round(
      clampScaleNumber(
        src.timeoutAdTransitionMs,
        SPONSOR_AD_TIMING_BOUNDS.timeoutAdTransitionMs.min,
        SPONSOR_AD_TIMING_BOUNDS.timeoutAdTransitionMs.max,
        DEFAULT_OVERLAY_CONFIG.timeoutAdTransitionMs
      )
    ),
    timeoutAdScale: clampScaleNumber(
      src.timeoutAdScale,
      SPONSOR_AD_TIMING_BOUNDS.timeoutAdScale.min,
      SPONSOR_AD_TIMING_BOUNDS.timeoutAdScale.max,
      DEFAULT_OVERLAY_CONFIG.timeoutAdScale
    ),
    timeoutAdWidthPct: clampOptionalPositiveInt(
      src.timeoutAdWidthPct,
      SPONSOR_AD_TIMING_BOUNDS.timeoutAdWidthPct.min,
      SPONSOR_AD_TIMING_BOUNDS.timeoutAdWidthPct.max
    ),
    timeoutAdHeightPct: clampOptionalPositiveInt(
      src.timeoutAdHeightPct,
      SPONSOR_AD_TIMING_BOUNDS.timeoutAdHeightPct.min,
      SPONSOR_AD_TIMING_BOUNDS.timeoutAdHeightPct.max
    ),
    timeoutAdOffsetX: Math.round(
      clampScaleNumber(
        src.timeoutAdOffsetX,
        SPONSOR_AD_TIMING_BOUNDS.timeoutAdOffsetX.min,
        SPONSOR_AD_TIMING_BOUNDS.timeoutAdOffsetX.max,
        DEFAULT_OVERLAY_CONFIG.timeoutAdOffsetX
      )
    ),
    timeoutAdOffsetY: Math.round(
      clampScaleNumber(
        src.timeoutAdOffsetY,
        SPONSOR_AD_TIMING_BOUNDS.timeoutAdOffsetY.min,
        SPONSOR_AD_TIMING_BOUNDS.timeoutAdOffsetY.max,
        DEFAULT_OVERLAY_CONFIG.timeoutAdOffsetY
      )
    ),
    timeoutAdDesign: normalizeTimeoutAdDesign(src.timeoutAdDesign),
    fullScoreboardVisible: bool(
      src.fullScoreboardVisible,
      DEFAULT_OVERLAY_CONFIG.fullScoreboardVisible
    ),
    fullScoreboardStyle,
    fullScoreboardWidthPct: Math.round(
      clampScaleNumber(
        src.fullScoreboardWidthPct,
        FULL_SCOREBOARD_BOUNDS.fullScoreboardWidthPct.min,
        FULL_SCOREBOARD_BOUNDS.fullScoreboardWidthPct.max,
        DEFAULT_OVERLAY_CONFIG.fullScoreboardWidthPct
      )
    ),
    fullScoreboardHeightPct: Math.round(
      clampScaleNumber(
        src.fullScoreboardHeightPct,
        FULL_SCOREBOARD_BOUNDS.fullScoreboardHeightPct.min,
        FULL_SCOREBOARD_BOUNDS.fullScoreboardHeightPct.max,
        DEFAULT_OVERLAY_CONFIG.fullScoreboardHeightPct
      )
    ),
    fullScoreboardHeightPx: clampOptionalPositiveInt(
      src.fullScoreboardHeightPx,
      FULL_SCOREBOARD_BOUNDS.fullScoreboardHeightPx.min,
      FULL_SCOREBOARD_BOUNDS.fullScoreboardHeightPx.max
    ),
    fullScoreboardPosition,
    fullScoreboardScale: clampScaleNumber(
      src.fullScoreboardScale,
      FULL_SCOREBOARD_BOUNDS.fullScoreboardScale.min,
      FULL_SCOREBOARD_BOUNDS.fullScoreboardScale.max,
      DEFAULT_OVERLAY_CONFIG.fullScoreboardScale
    ),
    fullScoreboardOffsetX: Math.round(
      clampScaleNumber(
        src.fullScoreboardOffsetX,
        FULL_SCOREBOARD_BOUNDS.fullScoreboardOffsetX.min,
        FULL_SCOREBOARD_BOUNDS.fullScoreboardOffsetX.max,
        DEFAULT_OVERLAY_CONFIG.fullScoreboardOffsetX
      )
    ),
    fullScoreboardOffsetY: Math.round(
      clampScaleNumber(
        src.fullScoreboardOffsetY,
        FULL_SCOREBOARD_BOUNDS.fullScoreboardOffsetY.min,
        FULL_SCOREBOARD_BOUNDS.fullScoreboardOffsetY.max,
        DEFAULT_OVERLAY_CONFIG.fullScoreboardOffsetY
      )
    ),
    fullScoreboardAnimation,
    fullScoreboardTransition,
    fullScoreboardTransitionMs: Math.round(
      clampScaleNumber(
        src.fullScoreboardTransitionMs,
        FULL_SCOREBOARD_BOUNDS.fullScoreboardTransitionMs.min,
        FULL_SCOREBOARD_BOUNDS.fullScoreboardTransitionMs.max,
        DEFAULT_OVERLAY_CONFIG.fullScoreboardTransitionMs
      )
    ),
    fullScoreboardDesign: normalizeFullScoreboardDesign(src.fullScoreboardDesign),
    customScoreboardDesign: normalizeCustomScoreboardDesign(src.customScoreboardDesign),
    eventAnimations: normalizeEventAnimationsConfig(src.eventAnimations),
    eventAnimationDisplayMode,
    liveMvpVisible: bool(src.liveMvpVisible, DEFAULT_OVERLAY_CONFIG.liveMvpVisible),
    liveMvpPlayerName:
      typeof src.liveMvpPlayerName === 'string' ? src.liveMvpPlayerName.trim().slice(0, 120) : '',
    liveMvpTeamName:
      typeof src.liveMvpTeamName === 'string' ? src.liveMvpTeamName.trim().slice(0, 80) : '',
    liveMvpStatsLine:
      typeof src.liveMvpStatsLine === 'string' ? src.liveMvpStatsLine.trim().slice(0, 140) : '',
    liveMvpLabel:
      typeof src.liveMvpLabel === 'string' && src.liveMvpLabel.trim()
        ? src.liveMvpLabel.trim().slice(0, 40)
        : DEFAULT_OVERLAY_CONFIG.liveMvpLabel,
    liveMvpPosition,
    obsBox: clampScoreboardGeometryBox(src.obsBox, DEFAULT_OBS_BOX),
    viewerLandscapeBox: clampScoreboardGeometryBox(
      src.viewerLandscapeBox,
      DEFAULT_VIEWER_LANDSCAPE_BOX
    ),
    viewerPortraitBox: clampScoreboardGeometryBox(
      src.viewerPortraitBox,
      DEFAULT_VIEWER_PORTRAIT_BOX
    ),
    portraitConfig: normalizeOrientationLayoutOverrides(
      src.portraitConfig,
      DEFAULT_VIEWER_PORTRAIT_BOX
    ),
    landscapeConfig: normalizeOrientationLayoutOverrides(
      src.landscapeConfig,
      DEFAULT_VIEWER_LANDSCAPE_BOX
    ),
    lowerThirdSystem: normalizeLowerThirdSystemConfig(src.lowerThirdSystem),
  };
}

const ORIENTATION_BOOL_KEYS = [
  'visible',
  'showTournamentName',
  'showTeamLogos',
  'showRunRate',
  'showRequiredRunRate',
  'showTarget',
  'showRunsRequired',
  'showBallsRemaining',
  'showBatters',
  'showBowler',
  'showRecentOver',
  'showLiveIndicator',
  'showMatchStatus',
] as const;

export function normalizeOrientationLayoutOverrides(
  raw: unknown,
  defaultBox: ScoreboardGeometryBox = DEFAULT_VIEWER_LANDSCAPE_BOX
): OrientationLayoutOverrides {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const src = raw as Record<string, unknown>;
  const out: OrientationLayoutOverrides = {};

  if (OVERLAY_MODES.includes(src.mode as OverlayMode)) {
    out.mode = src.mode as OverlayMode;
  }
  if (OVERLAY_POSITIONS.includes(src.position as OverlayPosition)) {
    out.position = src.position as OverlayPosition;
  }
  if (OVERLAY_SCALES.includes(src.scale as OverlayScale)) {
    out.scale = src.scale as OverlayScale;
  }
  if (OVERLAY_THEMES.includes(src.theme as OverlayTheme)) {
    out.theme = src.theme as OverlayTheme;
  }
  if (VALID_SCOREBOARD_STYLES.includes(src.style as ScoreboardStyleId)) {
    out.style = src.style as ScoreboardStyleId;
  }
  if (typeof src.teamAColor === 'string' && HEX_COLOR_RE.test(src.teamAColor.trim())) {
    out.teamAColor = src.teamAColor.trim().toUpperCase();
  }
  if (typeof src.teamBColor === 'string' && HEX_COLOR_RE.test(src.teamBColor.trim())) {
    out.teamBColor = src.teamBColor.trim().toUpperCase();
  }
  for (const key of ORIENTATION_BOOL_KEYS) {
    if (typeof src[key] === 'boolean') {
      out[key] = src[key] as boolean;
    }
  }
  const scaleFields = [
    'customScale',
    'textScale',
    'scoreScale',
    'logoScale',
    'teamNameScale',
    'metaScale',
  ] as const;
  for (const key of scaleFields) {
    if (src[key] !== undefined && src[key] !== null && src[key] !== '') {
      const b = OVERLAY_SLIDER_BOUNDS[key];
      out[key] = clampScaleNumber(src[key], b.min, b.max, b.defaultVal);
    }
  }
  if (src.marginX !== undefined && src.marginX !== null && src.marginX !== '') {
    out.marginX = Math.round(
      clampScaleNumber(
        src.marginX,
        OVERLAY_LAYOUT_STYLE_BOUNDS.marginX.min,
        OVERLAY_LAYOUT_STYLE_BOUNDS.marginX.max,
        OVERLAY_LAYOUT_STYLE_BOUNDS.marginX.defaultVal
      )
    );
  }
  if (src.marginY !== undefined && src.marginY !== null && src.marginY !== '') {
    out.marginY = Math.round(
      clampScaleNumber(
        src.marginY,
        OVERLAY_LAYOUT_STYLE_BOUNDS.marginY.min,
        OVERLAY_LAYOUT_STYLE_BOUNDS.marginY.max,
        OVERLAY_LAYOUT_STYLE_BOUNDS.marginY.defaultVal
      )
    );
  }
  if (src.paddingX !== undefined && src.paddingX !== null && src.paddingX !== '') {
    out.paddingX = Math.round(
      clampScaleNumber(
        src.paddingX,
        OVERLAY_LAYOUT_STYLE_BOUNDS.paddingX.min,
        OVERLAY_LAYOUT_STYLE_BOUNDS.paddingX.max,
        OVERLAY_LAYOUT_STYLE_BOUNDS.paddingX.defaultVal
      )
    );
  }
  if (src.paddingY !== undefined && src.paddingY !== null && src.paddingY !== '') {
    out.paddingY = Math.round(
      clampScaleNumber(
        src.paddingY,
        OVERLAY_LAYOUT_STYLE_BOUNDS.paddingY.min,
        OVERLAY_LAYOUT_STYLE_BOUNDS.paddingY.max,
        OVERLAY_LAYOUT_STYLE_BOUNDS.paddingY.defaultVal
      )
    );
  }
  if (typeof src.backgroundColor === 'string' && HEX_COLOR_RE.test(src.backgroundColor.trim())) {
    out.backgroundColor = src.backgroundColor.trim().toUpperCase();
  }
  if (
    src.backgroundOpacity !== undefined &&
    src.backgroundOpacity !== null &&
    src.backgroundOpacity !== ''
  ) {
    out.backgroundOpacity = clampScaleNumber(
      src.backgroundOpacity,
      OVERLAY_LAYOUT_STYLE_BOUNDS.backgroundOpacity.min,
      OVERLAY_LAYOUT_STYLE_BOUNDS.backgroundOpacity.max,
      OVERLAY_LAYOUT_STYLE_BOUNDS.backgroundOpacity.defaultVal
    );
  }
  if (typeof src.borderColor === 'string' && HEX_COLOR_RE.test(src.borderColor.trim())) {
    out.borderColor = src.borderColor.trim().toUpperCase();
  }
  if (src.borderWidth !== undefined && src.borderWidth !== null && src.borderWidth !== '') {
    out.borderWidth = Math.round(
      clampScaleNumber(
        src.borderWidth,
        OVERLAY_LAYOUT_STYLE_BOUNDS.borderWidth.min,
        OVERLAY_LAYOUT_STYLE_BOUNDS.borderWidth.max,
        OVERLAY_LAYOUT_STYLE_BOUNDS.borderWidth.defaultVal
      )
    );
  }
  if (src.borderRadius !== undefined && src.borderRadius !== null && src.borderRadius !== '') {
    out.borderRadius = Math.round(
      clampScaleNumber(
        src.borderRadius,
        OVERLAY_LAYOUT_STYLE_BOUNDS.borderRadius.min,
        OVERLAY_LAYOUT_STYLE_BOUNDS.borderRadius.max,
        OVERLAY_LAYOUT_STYLE_BOUNDS.borderRadius.defaultVal
      )
    );
  }
  if (typeof src.textColor === 'string' && HEX_COLOR_RE.test(src.textColor.trim())) {
    out.textColor = src.textColor.trim().toUpperCase();
  }
  if (CUSTOM_FONT_FAMILIES.includes(src.fontFamily as CustomScoreboardFontFamily)) {
    out.fontFamily = src.fontFamily as CustomScoreboardFontFamily;
  }
  if (CUSTOM_FONT_WEIGHTS.includes(src.fontWeight as CustomScoreboardFontWeight)) {
    out.fontWeight = src.fontWeight as CustomScoreboardFontWeight;
  }
  if (src.box && typeof src.box === 'object') {
    out.box = clampScoreboardGeometryBox(src.box as Record<string, unknown>, defaultBox);
  }
  if (src.customScoreboardDesign && typeof src.customScoreboardDesign === 'object') {
    out.customScoreboardDesign = normalizeCustomScoreboardDesign(src.customScoreboardDesign);
  }
  return out;
}

/**
 * Single Source of Truth resolver used identically by Admin Preview, OBS Browser Source,
 * and MaidanLive Video Player (Portrait & Landscape).
 */
export function resolveEffectiveOverlayConfig(
  config: Partial<BroadcastOverlayConfig> | null | undefined,
  options: {
    orientation: OverlayOrientation;
    destination: OverlayDestination;
  }
): BroadcastOverlayConfig {
  const base = normalizeOverlayConfig(config);
  const { orientation, destination } = options;
  const overrides: OrientationLayoutOverrides =
    orientation === 'portrait' ? base.portraitConfig || {} : base.landscapeConfig || {};

  const merged: BroadcastOverlayConfig = {
    ...base,
    ...overrides,
    customScoreboardDesign: normalizeCustomScoreboardDesign({
      ...base.customScoreboardDesign,
      ...(overrides.customScoreboardDesign || {}),
      canvasLayout:
        overrides.customScoreboardDesign?.canvasLayout?.useCanvasLayout
          ? overrides.customScoreboardDesign.canvasLayout
          : base.customScoreboardDesign.canvasLayout,
      ...(overrides.backgroundColor ? { backgroundColor: overrides.backgroundColor } : {}),
      ...(overrides.backgroundOpacity !== undefined
        ? { backgroundOpacity: overrides.backgroundOpacity }
        : {}),
      ...(overrides.borderColor ? { borderColor: overrides.borderColor } : {}),
      ...(overrides.borderWidth !== undefined
        ? { borderWidth: overrides.borderWidth, showBorders: overrides.borderWidth > 0 }
        : {}),
      ...(overrides.borderRadius !== undefined ? { borderRadius: overrides.borderRadius } : {}),
      ...(overrides.textColor ? { textColor: overrides.textColor } : {}),
      ...(overrides.fontFamily ? { fontFamily: overrides.fontFamily } : {}),
      ...(overrides.fontWeight ? { fontWeight: overrides.fontWeight } : {}),
    }),
    sponsorAdDesign: { ...base.sponsorAdDesign },
    timeoutAdDesign: { ...base.timeoutAdDesign },
    fullScoreboardDesign: { ...base.fullScoreboardDesign },
    eventAnimations: normalizeEventAnimationsConfig(base.eventAnimations),
    lowerThirdSystem: normalizeLowerThirdSystemConfig(base.lowerThirdSystem),
  };

  if (merged.mode === 'hidden') {
    merged.visible = false;
  } else if (overrides.mode && overrides.visible === undefined) {
    merged.visible = true;
  }

  // Pick the target geometry box cleanly so HotstarBroadcastOverlay renders identically everywhere
  if (destination === 'obs') {
    const chosenObsBox =
      overrides.box?.enabled
        ? overrides.box
        : orientation === 'portrait' && !base.obsBox.enabled && base.viewerPortraitBox.enabled
          ? base.viewerPortraitBox
          : base.obsBox;
    merged.obsBox = clampScoreboardGeometryBox(chosenObsBox, DEFAULT_OBS_BOX);
  } else if (orientation === 'portrait') {
    const chosenPortraitBox =
      overrides.box?.enabled
        ? overrides.box
        : base.viewerPortraitBox.enabled
          ? base.viewerPortraitBox
          : base.obsBox.enabled
            ? base.obsBox
            : DEFAULT_VIEWER_PORTRAIT_BOX;
    merged.obsBox = clampScoreboardGeometryBox(chosenPortraitBox, DEFAULT_VIEWER_PORTRAIT_BOX);
  } else {
    const chosenLandscapeBox =
      overrides.box?.enabled
        ? overrides.box
        : base.viewerLandscapeBox.enabled
          ? base.viewerLandscapeBox
          : base.obsBox.enabled
            ? base.obsBox
            : DEFAULT_VIEWER_LANDSCAPE_BOX;
    merged.obsBox = clampScoreboardGeometryBox(
      chosenLandscapeBox,
      DEFAULT_VIEWER_LANDSCAPE_BOX
    );
  }

  return merged;
}

export interface ScoreboardVisibilityDecision {
  obsVisible: boolean;
  obsEmbeddingIntoBroadcast: boolean;
  viewerVisible: boolean;
  duplicateSuppressed: boolean;
}

/**
 * Authoritative visibility & duplicate-prevention evaluator across OBS/YouTube and MaidanLive Video Player.
 */
export function resolveScoreboardVisibilityDecision(params: {
  config: Partial<BroadcastOverlayConfig> | null | undefined;
  showScoreboardOnYoutube?: boolean;
  orientation: OverlayOrientation;
  obsQueryHidden?: boolean;
  videoDisabled?: boolean;
  viewerLocalVisible?: boolean;
}): ScoreboardVisibilityDecision {
  const base = normalizeOverlayConfig(params.config);
  const obsCfg = resolveEffectiveOverlayConfig(base, {
    orientation: params.orientation,
    destination: 'obs',
  });
  const viewerCfg = resolveEffectiveOverlayConfig(base, {
    orientation: params.orientation,
    destination: 'viewer',
  });

  const obsAllowedOnYoutube = params.showScoreboardOnYoutube !== false;
  const obsOverlayEnabled = Boolean(obsCfg.visible) && obsCfg.mode !== 'hidden';
  const obsEmbeddingIntoBroadcast = obsAllowedOnYoutube && obsOverlayEnabled;
  const obsVisible = obsEmbeddingIntoBroadcast && !params.obsQueryHidden;

  const orientationAllowed =
    params.orientation === 'portrait'
      ? base.showScoreboardInPortraitPlayer !== false
      : base.showScoreboardInLandscapePlayer !== false;
  const viewerEnabled =
    base.viewerVisible !== false &&
    Boolean(viewerCfg.visible) &&
    viewerCfg.mode !== 'hidden' &&
    orientationAllowed &&
    params.viewerLocalVisible !== false;

  if (obsEmbeddingIntoBroadcast && !params.videoDisabled) {
    return {
      obsVisible,
      obsEmbeddingIntoBroadcast,
      viewerVisible: false,
      duplicateSuppressed: viewerEnabled,
    };
  }

  return {
    obsVisible,
    obsEmbeddingIntoBroadcast,
    viewerVisible: !params.videoDisabled && viewerEnabled,
    duplicateSuppressed: false,
  };
}

export function isIncomingOverlayConfigNewer(
  current: Partial<BroadcastOverlayConfig> | null | undefined,
  incoming: Partial<BroadcastOverlayConfig> | null | undefined
): boolean {
  if (!incoming || typeof incoming !== 'object') return false;
  if (!current || typeof current !== 'object') return true;
  const curVer =
    typeof current.version === 'number' && Number.isFinite(current.version) ? current.version : 0;
  const incVer =
    typeof incoming.version === 'number' && Number.isFinite(incoming.version) ? incoming.version : 0;
  if (incVer > curVer) return true;
  if (incVer > 0 && curVer > 0 && incVer < curVer) return false;
  const curTs = typeof current.updatedAt === 'string' ? Date.parse(current.updatedAt) : NaN;
  const incTs = typeof incoming.updatedAt === 'string' ? Date.parse(incoming.updatedAt) : NaN;
  if (Number.isFinite(curTs) && Number.isFinite(incTs)) {
    return incTs >= curTs;
  }
  return true;
}

export function pickFresherOverlayConfig(
  current: Partial<BroadcastOverlayConfig> | null | undefined,
  incoming: Partial<BroadcastOverlayConfig> | null | undefined
): BroadcastOverlayConfig {
  if (!current) return normalizeOverlayConfig(incoming);
  if (!incoming) return normalizeOverlayConfig(current);
  return isIncomingOverlayConfigNewer(current, incoming)
    ? normalizeOverlayConfig(incoming)
    : normalizeOverlayConfig(current);
}

export interface OverlayConfigPatchInput extends Partial<Omit<BroadcastOverlayConfig, 'portraitConfig' | 'landscapeConfig' | 'customScoreboardDesign' | 'sponsorAdDesign' | 'timeoutAdDesign' | 'fullScoreboardDesign' | 'obsBox' | 'viewerLandscapeBox' | 'viewerPortraitBox' | 'lowerThirdSystem'>> {
  customScoreboardDesign?: Partial<CustomScoreboardDesign>;
  sponsorAdDesign?: Partial<SponsorAdDesignConfig>;
  timeoutAdDesign?: Partial<TimeoutAdDesignConfig>;
  fullScoreboardDesign?: Partial<FullScoreboardDesignConfig>;
  obsBox?: Partial<ScoreboardGeometryBox>;
  viewerLandscapeBox?: Partial<ScoreboardGeometryBox>;
  viewerPortraitBox?: Partial<ScoreboardGeometryBox>;
  portraitConfig?: Partial<OrientationLayoutOverrides> | null;
  landscapeConfig?: Partial<OrientationLayoutOverrides> | null;
  lowerThirdSystem?: Partial<LowerThirdSystemConfig>;
}

/**
 * Safely deep-merges partial overlay updates into an existing config without wiping
 * sibling nested fields (e.g., portraitConfig, landscapeConfig, customScoreboardDesign, geometry boxes).
 * Passing `portraitConfig: null` or `landscapeConfig: null` clears that orientation's overrides.
 */
export function mergeOverlayConfigPatch(
  current: Partial<BroadcastOverlayConfig> | null | undefined,
  patch: OverlayConfigPatchInput | Record<string, unknown> | null | undefined,
  options?: {
    bumpVersion?: boolean;
    updatedAt?: string;
  }
): BroadcastOverlayConfig {
  const base = normalizeOverlayConfig(current);
  const src = (patch && typeof patch === 'object' ? patch : {}) as Record<string, unknown>;

  const mergeBox = (
    curBox: ScoreboardGeometryBox,
    patchBox: unknown,
    defBox: ScoreboardGeometryBox
  ): ScoreboardGeometryBox => {
    if (!patchBox || typeof patchBox !== 'object') return curBox;
    return clampScoreboardGeometryBox({ ...curBox, ...(patchBox as Record<string, unknown>) }, defBox);
  };

  const mergeOrientation = (
    curOri: OrientationLayoutOverrides | undefined,
    patchOri: unknown,
    defBox: ScoreboardGeometryBox
  ): OrientationLayoutOverrides => {
    if (patchOri === null) return {};
    if (!patchOri || typeof patchOri !== 'object' || Array.isArray(patchOri)) {
      return curOri || {};
    }
    const pOri = patchOri as Record<string, unknown>;
    const mergedRaw: Record<string, unknown> = {
      ...(curOri || {}),
      ...pOri,
    };
    if (pOri.box && typeof pOri.box === 'object') {
      mergedRaw.box = {
        ...(curOri?.box || defBox),
        ...(pOri.box as Record<string, unknown>),
      };
    }
    if (pOri.customScoreboardDesign && typeof pOri.customScoreboardDesign === 'object') {
      mergedRaw.customScoreboardDesign = {
        ...(curOri?.customScoreboardDesign || {}),
        ...(pOri.customScoreboardDesign as Record<string, unknown>),
      };
    }
    return normalizeOrientationLayoutOverrides(mergedRaw, defBox);
  };

  const mergedCandidate: Record<string, unknown> = {
    ...base,
    ...src,
    customScoreboardDesign:
      src.customScoreboardDesign && typeof src.customScoreboardDesign === 'object'
        ? {
            ...base.customScoreboardDesign,
            ...(src.customScoreboardDesign as Record<string, unknown>),
            canvasLayout:
              (src.customScoreboardDesign as Record<string, unknown>).canvasLayout &&
              typeof (src.customScoreboardDesign as Record<string, unknown>).canvasLayout === 'object'
                ? {
                    ...(base.customScoreboardDesign.canvasLayout || DEFAULT_CUSTOM_CANVAS_CONFIG),
                    ...((src.customScoreboardDesign as Record<string, unknown>).canvasLayout as Record<string, unknown>),
                  }
                : base.customScoreboardDesign.canvasLayout,
          }
        : base.customScoreboardDesign,
    sponsorAdDesign:
      src.sponsorAdDesign && typeof src.sponsorAdDesign === 'object'
        ? { ...base.sponsorAdDesign, ...(src.sponsorAdDesign as Record<string, unknown>) }
        : base.sponsorAdDesign,
    timeoutAdDesign:
      src.timeoutAdDesign && typeof src.timeoutAdDesign === 'object'
        ? { ...base.timeoutAdDesign, ...(src.timeoutAdDesign as Record<string, unknown>) }
        : base.timeoutAdDesign,
    fullScoreboardDesign:
      src.fullScoreboardDesign && typeof src.fullScoreboardDesign === 'object'
        ? {
            ...base.fullScoreboardDesign,
            ...(src.fullScoreboardDesign as Record<string, unknown>),
          }
        : base.fullScoreboardDesign,
    obsBox: mergeBox(base.obsBox, src.obsBox, DEFAULT_OBS_BOX),
    viewerLandscapeBox: mergeBox(
      base.viewerLandscapeBox,
      src.viewerLandscapeBox,
      DEFAULT_VIEWER_LANDSCAPE_BOX
    ),
    viewerPortraitBox: mergeBox(
      base.viewerPortraitBox,
      src.viewerPortraitBox,
      DEFAULT_VIEWER_PORTRAIT_BOX
    ),
    portraitConfig: mergeOrientation(
      base.portraitConfig,
      Object.prototype.hasOwnProperty.call(src, 'portraitConfig') ? src.portraitConfig : undefined,
      DEFAULT_VIEWER_PORTRAIT_BOX
    ),
    landscapeConfig: mergeOrientation(
      base.landscapeConfig,
      Object.prototype.hasOwnProperty.call(src, 'landscapeConfig') ? src.landscapeConfig : undefined,
      DEFAULT_VIEWER_LANDSCAPE_BOX
    ),
    lowerThirdSystem:
      src.lowerThirdSystem && typeof src.lowerThirdSystem === 'object'
        ? {
            ...(base.lowerThirdSystem || DEFAULT_LOWER_THIRD_SYSTEM),
            ...(src.lowerThirdSystem as Record<string, unknown>),
          }
        : base.lowerThirdSystem || DEFAULT_LOWER_THIRD_SYSTEM,
  };

  const normalized = normalizeOverlayConfig(mergedCandidate);
  if (options?.bumpVersion) {
    const incomingVer =
      typeof src.version === 'number' && Number.isFinite(src.version) ? Math.floor(src.version) : 0;
    normalized.version = Math.max(base.version + 1, incomingVer, 1);
    normalized.updatedAt = options.updatedAt || new Date().toISOString();
  } else if (options?.updatedAt) {
    normalized.updatedAt = options.updatedAt;
  }

  return normalized;
}

export function applyOverlayQueryParams(
  base: BroadcastOverlayConfig,
  search: string
): BroadcastOverlayConfig {
  if (!search) return base;
  const params = new URLSearchParams(search);
  const next: BroadcastOverlayConfig = {
    ...base,
    sponsorAdDesign: { ...base.sponsorAdDesign },
    timeoutAdDesign: { ...base.timeoutAdDesign },
    fullScoreboardDesign: { ...base.fullScoreboardDesign },
    customScoreboardDesign: { ...base.customScoreboardDesign },
    eventAnimations: normalizeEventAnimationsConfig(base.eventAnimations),
    obsBox: { ...base.obsBox },
    viewerLandscapeBox: { ...base.viewerLandscapeBox },
    viewerPortraitBox: { ...base.viewerPortraitBox },
  };

  const mode = params.get('mode');
  if (mode && OVERLAY_MODES.includes(mode as OverlayMode)) {
    next.mode = mode as OverlayMode;
    if (mode === 'hidden') next.visible = false;
  }

  const position = params.get('position');
  if (position && OVERLAY_POSITIONS.includes(position as OverlayPosition)) {
    next.position = position as OverlayPosition;
  }

  const brandLogoPosition = params.get('brandLogoPosition');
  if (brandLogoPosition && OVERLAY_POSITIONS.includes(brandLogoPosition as OverlayPosition)) {
    next.brandLogoPosition = brandLogoPosition as OverlayPosition;
  }

  const scale = params.get('scale');
  if (scale && OVERLAY_SCALES.includes(scale as OverlayScale)) {
    next.scale = scale as OverlayScale;
  }

  const theme = params.get('theme');
  if (theme && OVERLAY_THEMES.includes(theme as OverlayTheme)) {
    next.theme = theme as OverlayTheme;
  }

  const style = params.get('style');
  if (style && VALID_SCOREBOARD_STYLES.includes(style as ScoreboardStyleId)) {
    next.style = style as ScoreboardStyleId;
  }

  const teamAColor = params.get('teamAColor');
  if (teamAColor && HEX_COLOR_RE.test(teamAColor)) {
    next.teamAColor = teamAColor.toUpperCase();
  }
  const teamBColor = params.get('teamBColor');
  if (teamBColor && HEX_COLOR_RE.test(teamBColor)) {
    next.teamBColor = teamBColor.toUpperCase();
  }

  const sponsorAdPosition = params.get('sponsorAdPosition');
  if (sponsorAdPosition && OVERLAY_POSITIONS.includes(sponsorAdPosition as OverlayPosition)) {
    next.sponsorAdPosition = sponsorAdPosition as OverlayPosition;
  }

  const sponsorAdAnimation = params.get('sponsorAdAnimation');
  if (sponsorAdAnimation && SPONSOR_AD_ANIMATIONS.includes(sponsorAdAnimation as SponsorAdAnimation)) {
    next.sponsorAdAnimation = sponsorAdAnimation as SponsorAdAnimation;
  }

  const sponsorAdTransition = params.get('sponsorAdTransition');
  if (
    sponsorAdTransition &&
    SPONSOR_AD_TRANSITIONS.includes(sponsorAdTransition as SponsorAdTransition)
  ) {
    next.sponsorAdTransition = sponsorAdTransition as SponsorAdTransition;
  }

  const timeoutDisplayMode = params.get('timeoutDisplayMode');
  if (timeoutDisplayMode && TIMEOUT_DISPLAY_MODES.includes(timeoutDisplayMode as TimeoutDisplayMode)) {
    next.timeoutDisplayMode = timeoutDisplayMode as TimeoutDisplayMode;
  }

  const timeoutAdPosition = params.get('timeoutAdPosition');
  if (timeoutAdPosition && TIMEOUT_AD_POSITIONS.includes(timeoutAdPosition as TimeoutAdPosition)) {
    next.timeoutAdPosition = timeoutAdPosition as TimeoutAdPosition;
  }

  const timeoutAdLayout = params.get('timeoutAdLayout');
  if (timeoutAdLayout && TIMEOUT_AD_LAYOUTS.includes(timeoutAdLayout as TimeoutAdLayout)) {
    next.timeoutAdLayout = timeoutAdLayout as TimeoutAdLayout;
  }

  const timeoutAdAnimation = params.get('timeoutAdAnimation');
  if (
    timeoutAdAnimation &&
    SPONSOR_AD_ANIMATIONS.includes(timeoutAdAnimation as SponsorAdAnimation)
  ) {
    next.timeoutAdAnimation = timeoutAdAnimation as SponsorAdAnimation;
  }

  const timeoutAdTransition = params.get('timeoutAdTransition');
  if (
    timeoutAdTransition &&
    SPONSOR_AD_TRANSITIONS.includes(timeoutAdTransition as SponsorAdTransition)
  ) {
    next.timeoutAdTransition = timeoutAdTransition as SponsorAdTransition;
  }

  const fullScoreboardStyle = params.get('fullScoreboardStyle');
  if (
    fullScoreboardStyle &&
    VALID_FULL_SCOREBOARD_STYLES.includes(fullScoreboardStyle as FullScoreboardStyleId)
  ) {
    next.fullScoreboardStyle = fullScoreboardStyle as FullScoreboardStyleId;
  }

  const sponsorAdLayout = params.get('sponsorAdLayout');
  if (sponsorAdLayout && SPONSOR_AD_LAYOUTS.includes(sponsorAdLayout as SponsorAdLayout)) {
    next.sponsorAdLayout = sponsorAdLayout as SponsorAdLayout;
  }

  const fullScoreboardPosition = params.get('fullScoreboardPosition');
  if (
    fullScoreboardPosition &&
    TIMEOUT_AD_POSITIONS.includes(fullScoreboardPosition as TimeoutAdPosition)
  ) {
    next.fullScoreboardPosition = fullScoreboardPosition as TimeoutAdPosition;
  }

  const fullScoreboardAnimation = params.get('fullScoreboardAnimation');
  if (
    fullScoreboardAnimation &&
    SPONSOR_AD_ANIMATIONS.includes(fullScoreboardAnimation as SponsorAdAnimation)
  ) {
    next.fullScoreboardAnimation = fullScoreboardAnimation as SponsorAdAnimation;
  }

  const fullScoreboardTransition = params.get('fullScoreboardTransition');
  if (
    fullScoreboardTransition &&
    SPONSOR_AD_TRANSITIONS.includes(fullScoreboardTransition as SponsorAdTransition)
  ) {
    next.fullScoreboardTransition = fullScoreboardTransition as SponsorAdTransition;
  }

  const eventAnimationDisplayMode = params.get('eventAnimationDisplayMode');
  if (
    eventAnimationDisplayMode &&
    EVENT_ANIMATION_DISPLAY_MODES.includes(eventAnimationDisplayMode as EventAnimationDisplayMode)
  ) {
    next.eventAnimationDisplayMode = eventAnimationDisplayMode as EventAnimationDisplayMode;
  }

  const boolKeys = [
    'visible',
    'showTournamentName',
    'showTeamLogos',
    'showRunRate',
    'showRequiredRunRate',
    'showTarget',
    'showRunsRequired',
    'showBallsRemaining',
    'showBatters',
    'showBowler',
    'showRecentOver',
    'showLiveIndicator',
    'showMatchStatus',
    'showScoreboardInPortraitPlayer',
    'showBrandLogo',
    'sponsorAdVisible',
    'sponsorAdRepeatContinuously',
    'timeoutFullscreenSponsorAdActive',
    'fullScoreboardVisible',
  ] as const;

  for (const key of boolKeys) {
    const val = params.get(key);
    if (val === 'true' || val === '1') next[key] = true;
    else if (val === 'false' || val === '0') next[key] = false;
  }

  const scaleKeys = [
    'customScale',
    'textScale',
    'scoreScale',
    'logoScale',
    'teamNameScale',
    'metaScale',
  ] as const;

  for (const key of scaleKeys) {
    const raw = params.get(key);
    if (raw !== null) {
      const bounds = OVERLAY_SLIDER_BOUNDS[key];
      next[key] = clampScaleNumber(raw, bounds.min, bounds.max, next[key]);
    }
  }

  const logoNumKeys = [
    'brandLogoSize',
    'brandLogoOpacity',
    'brandLogoOffsetX',
    'brandLogoOffsetY',
  ] as const;

  for (const key of logoNumKeys) {
    const raw = params.get(key);
    if (raw !== null) {
      const bounds = BRAND_LOGO_BOUNDS[key];
      next[key] = clampScaleNumber(raw, bounds.min, bounds.max, next[key]);
    }
  }

  const sponsorTimingKeys = [
    'sponsorAdDurationSeconds',
    'sponsorAdTransitionMs',
    'sponsorAdRepeatIntervalSeconds',
    'sponsorAdOffsetX',
    'sponsorAdOffsetY',
    'timeoutAdDurationSeconds',
    'timeoutAdTransitionMs',
    'timeoutAdOffsetX',
    'timeoutAdOffsetY',
  ] as const;

  for (const key of sponsorTimingKeys) {
    const raw = params.get(key);
    if (raw !== null) {
      const bounds = SPONSOR_AD_TIMING_BOUNDS[key];
      next[key] = Math.round(clampScaleNumber(raw, bounds.min, bounds.max, next[key]));
    }
  }

  const sponsorOptionalIntKeys = [
    'sponsorAdWidthPx',
    'sponsorAdHeightPx',
    'timeoutAdWidthPct',
    'timeoutAdHeightPct',
  ] as const;

  for (const key of sponsorOptionalIntKeys) {
    const raw = params.get(key);
    if (raw !== null) {
      const bounds = SPONSOR_AD_TIMING_BOUNDS[key];
      next[key] = clampOptionalPositiveInt(raw, bounds.min, bounds.max);
    }
  }

  const sponsorFloatKeys = ['sponsorAdScale', 'timeoutAdScale'] as const;
  for (const key of sponsorFloatKeys) {
    const raw = params.get(key);
    if (raw !== null) {
      const bounds = SPONSOR_AD_TIMING_BOUNDS[key];
      next[key] = clampScaleNumber(raw, bounds.min, bounds.max, next[key]);
    }
  }

  const fullIntKeys = [
    'fullScoreboardWidthPct',
    'fullScoreboardHeightPct',
    'fullScoreboardOffsetX',
    'fullScoreboardOffsetY',
    'fullScoreboardTransitionMs',
  ] as const;
  for (const key of fullIntKeys) {
    const raw = params.get(key);
    if (raw !== null) {
      const bounds = FULL_SCOREBOARD_BOUNDS[key];
      next[key] = Math.round(clampScaleNumber(raw, bounds.min, bounds.max, next[key]));
    }
  }

  const rawFullHeightPx = params.get('fullScoreboardHeightPx');
  if (rawFullHeightPx !== null) {
    next.fullScoreboardHeightPx = clampOptionalPositiveInt(
      rawFullHeightPx,
      FULL_SCOREBOARD_BOUNDS.fullScoreboardHeightPx.min,
      FULL_SCOREBOARD_BOUNDS.fullScoreboardHeightPx.max
    );
  }

  const rawFullScale = params.get('fullScoreboardScale');
  if (rawFullScale !== null) {
    next.fullScoreboardScale = clampScaleNumber(
      rawFullScale,
      FULL_SCOREBOARD_BOUNDS.fullScoreboardScale.min,
      FULL_SCOREBOARD_BOUNDS.fullScoreboardScale.max,
      next.fullScoreboardScale
    );
  }

  return next;
}

export interface OverlayRenderMetrics {
  overallScale: number;
  barWidthPct: number;
  scoreFontPx: number;
  teamNameFontPx: number;
  subTeamFontPx: number;
  metaFontPx: number;
  metaLabelPx: number;
  logoMdPx: number;
  logoSmPx: number;
  brandIconPx: number;
  brandFontPx: number;
  brandPadX: number;
  brandPadY: number;
  pillFontPx: number;
  pillPadX: number;
  pillPadY: number;
  stripPadX: number;
  stripPadY: number;
  subStripPadX: number;
  subStripPadY: number;
  sectionGapPx: number;
  scorePillPadX: number;
  scorePillPadY: number;
  ballChipPx: number;
  ballChipFontPx: number;
}

function clampPx(val: number, min: number, max: number): number {
  return Math.round(Math.min(max, Math.max(min, val)));
}

/**
 * Computes responsive bar width percentage and pixel typography/spacing/logo sizing
 * from the scale preset plus granular sliders so the overlay scales unmistakably on
 * 1920x1080 landscape and 1080x1920 portrait OBS canvases without horizontal overflow.
 */
export function computeOverlayMetrics(
  config: BroadcastOverlayConfig,
  isPortrait = false
): OverlayRenderMetrics {
  const preset = PRESET_SCALE_MULTIPLIERS[config.scale] || PRESET_SCALE_MULTIPLIERS.medium;
  const custom = clampScaleNumber(
    config.customScale,
    OVERLAY_SLIDER_BOUNDS.customScale.min,
    OVERLAY_SLIDER_BOUNDS.customScale.max,
    1
  );
  const text = clampScaleNumber(
    config.textScale,
    OVERLAY_SLIDER_BOUNDS.textScale.min,
    OVERLAY_SLIDER_BOUNDS.textScale.max,
    1
  );
  const score = clampScaleNumber(
    config.scoreScale,
    OVERLAY_SLIDER_BOUNDS.scoreScale.min,
    OVERLAY_SLIDER_BOUNDS.scoreScale.max,
    1
  );
  const logo = clampScaleNumber(
    config.logoScale,
    OVERLAY_SLIDER_BOUNDS.logoScale.min,
    OVERLAY_SLIDER_BOUNDS.logoScale.max,
    1
  );
  const teamName = clampScaleNumber(
    config.teamNameScale,
    OVERLAY_SLIDER_BOUNDS.teamNameScale.min,
    OVERLAY_SLIDER_BOUNDS.teamNameScale.max,
    1
  );
  const meta = clampScaleNumber(
    config.metaScale,
    OVERLAY_SLIDER_BOUNDS.metaScale.min,
    OVERLAY_SLIDER_BOUNDS.metaScale.max,
    1
  );

  // Portrait canvas is 1080px wide vs 1920px landscape, so apply a gentle 0.88 multiplier
  const portraitDamp = isPortrait ? 0.88 : 1;
  const overallScale = Math.round(Math.min(2.4, Math.max(0.5, preset * custom * portraitDamp)) * 100) / 100;

  const barWidthPct = isPortrait
    ? 100
    : Math.round(Math.min(98, Math.max(46, 32 + overallScale * 38)));

  const extraPadX =
    typeof config.paddingX === 'number' && Number.isFinite(config.paddingX) ? config.paddingX : 0;
  const extraPadY =
    typeof config.paddingY === 'number' && Number.isFinite(config.paddingY) ? config.paddingY : 0;

  return {
    overallScale,
    barWidthPct,
    scoreFontPx: clampPx(22 * overallScale * score, 12, 84),
    teamNameFontPx: clampPx(16 * overallScale * text * teamName, 10, 60),
    subTeamFontPx: clampPx(12 * overallScale * text * teamName, 8.5, 40),
    metaFontPx: clampPx(12.5 * overallScale * text * meta, 9, 40),
    metaLabelPx: clampPx(10 * overallScale * text * meta, 7.5, 30),
    logoMdPx: clampPx(34 * overallScale * logo, 18, 112),
    logoSmPx: clampPx(26 * overallScale * logo, 15, 88),
    brandIconPx: clampPx(17 * overallScale * logo, 10, 56),
    brandFontPx: clampPx(12 * overallScale * text, 8, 36),
    brandPadX: clampPx(13 * overallScale + extraPadX * 0.5, 6, 56),
    brandPadY: clampPx(8 * overallScale + extraPadY * 0.5, 4, 38),
    pillFontPx: clampPx(10.5 * overallScale * text * meta, 7.5, 32),
    pillPadX: clampPx(10 * overallScale, 5, 30),
    pillPadY: clampPx(4.5 * overallScale, 2.5, 18),
    stripPadX: clampPx(15 * overallScale + extraPadX, 7, 72),
    stripPadY: clampPx(9 * overallScale + extraPadY, 4, 52),
    subStripPadX: clampPx(15 * overallScale + extraPadX, 7, 72),
    subStripPadY: clampPx(6.5 * overallScale + extraPadY * 0.5, 3, 36),
    sectionGapPx: clampPx(13 * overallScale, 5, 42),
    scorePillPadX: clampPx(13 * overallScale, 6, 42),
    scorePillPadY: clampPx(6.5 * overallScale, 3, 26),
    ballChipPx: clampPx(21 * overallScale * meta, 13, 56),
    ballChipFontPx: clampPx(10.5 * overallScale * text * meta, 7.5, 30),
  };
}
