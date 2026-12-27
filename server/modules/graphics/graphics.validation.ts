import { sanitizeText } from '../../utils/sanitize.ts';
import type {
  GraphicsAnimationConfig,
  GraphicsAnimationPreset,
  GraphicsDataFieldDef,
  GraphicsPositionPreset,
  GraphicsSportCategory,
  GraphicsTemplateCategory,
  GraphicsTemplateSettings,
  GraphicsTemplateStatus,
  GraphicsTemplateType,
  VisualCanvasElement,
  VisualElementKind,
} from '../../../src/types/graphicsStudio.ts';
import {
  DEFAULT_ANIMATION_CONFIG,
  DEFAULT_TEMPLATE_SETTINGS,
} from '../../../src/types/graphicsStudio.ts';

const VALID_SPORTS = new Set<GraphicsSportCategory>([
  'cricket',
  'football',
  'kabaddi',
  'volleyball',
  'common',
]);

const VALID_CATEGORIES = new Set<GraphicsTemplateCategory>([
  'scoreboard',
  'lower_third',
  'player_intro',
  'lineup',
  'starting_soon',
  'match_events',
  'goal_wicket',
  'player_stats',
  'team_stats',
  'comparison',
  'half_time',
  'full_time',
  'sponsor',
  'ad_banner',
  'tournament_branding',
  'replay',
]);

const VALID_STATUSES = new Set<GraphicsTemplateStatus>([
  'draft',
  'pending_approval',
  'published',
  'archived',
]);

const VALID_TYPES = new Set<GraphicsTemplateType>(['code', 'visual']);

const VALID_ANIM_PRESETS = new Set<GraphicsAnimationPreset>([
  'none',
  'fade',
  'slide_left',
  'slide_right',
  'slide_up',
  'slide_down',
  'scale',
  'wipe',
  'lower_third',
  'scoreboard_entry',
  'goal_celebration',
  'wicket_celebration',
  'player_intro',
  'fullscreen_transition',
]);

const VALID_POSITIONS = new Set<GraphicsPositionPreset>([
  'top-left',
  'top-center',
  'top-right',
  'middle-left',
  'center',
  'middle-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
]);

const VALID_ELEMENT_KINDS = new Set<VisualElementKind>([
  'text',
  'image',
  'logo',
  'shape',
  'rectangle',
  'circle',
  'line',
  'icon',
  'timer',
  'score',
  'player',
  'table',
]);

export function sanitizeSafeUrl(raw: unknown): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (s.startsWith('/') && !s.startsWith('//')) return s;
  if (s.startsWith('data:image/')) return s;
  try {
    const parsed = new URL(s);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return s;
    }
  } catch {
    return '';
  }
  return '';
}

export function sanitizeTemplateSlug(raw: unknown, fallbackName = 'template'): string {
  const base = String(raw || fallbackName)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 96);
  return base || `gfx_${Date.now()}`;
}

export function validateSport(raw: unknown): GraphicsSportCategory {
  const v = String(raw || '').trim().toLowerCase() as GraphicsSportCategory;
  return VALID_SPORTS.has(v) ? v : 'common';
}

export function validateCategory(raw: unknown): GraphicsTemplateCategory {
  const v = String(raw || '').trim().toLowerCase() as GraphicsTemplateCategory;
  return VALID_CATEGORIES.has(v) ? v : 'scoreboard';
}

export function validateStatus(raw: unknown): GraphicsTemplateStatus {
  const v = String(raw || '').trim().toLowerCase() as GraphicsTemplateStatus;
  return VALID_STATUSES.has(v) ? v : 'draft';
}

export function validateTemplateType(raw: unknown): GraphicsTemplateType {
  const v = String(raw || '').trim().toLowerCase() as GraphicsTemplateType;
  return VALID_TYPES.has(v) ? v : 'code';
}

export function sanitizeSettings(raw: unknown): GraphicsTemplateSettings {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const colorRe = /^#[0-9a-fA-F]{3,8}$/;
  const pickColor = (val: unknown, fallback: string) => {
    const s = String(val || '').trim();
    return colorRe.test(s) ? s : fallback;
  };
  const pos = String(obj.position || DEFAULT_TEMPLATE_SETTINGS.position) as GraphicsPositionPreset;
  return {
    showTimer: obj.showTimer !== undefined ? Boolean(obj.showTimer) : DEFAULT_TEMPLATE_SETTINGS.showTimer,
    showHalf: obj.showHalf !== undefined ? Boolean(obj.showHalf) : DEFAULT_TEMPLATE_SETTINGS.showHalf,
    showScore: obj.showScore !== undefined ? Boolean(obj.showScore) : DEFAULT_TEMPLATE_SETTINGS.showScore,
    primaryColor: pickColor(obj.primaryColor, DEFAULT_TEMPLATE_SETTINGS.primaryColor),
    secondaryColor: pickColor(obj.secondaryColor, DEFAULT_TEMPLATE_SETTINGS.secondaryColor),
    accentColor: pickColor(obj.accentColor, DEFAULT_TEMPLATE_SETTINGS.accentColor),
    textLightColor: pickColor(obj.textLightColor, DEFAULT_TEMPLATE_SETTINGS.textLightColor),
    textDarkColor: pickColor(obj.textDarkColor, DEFAULT_TEMPLATE_SETTINGS.textDarkColor),
    fontFamily: sanitizeText(String(obj.fontFamily || DEFAULT_TEMPLATE_SETTINGS.fontFamily)).slice(0, 60),
    position: VALID_POSITIONS.has(pos) ? pos : DEFAULT_TEMPLATE_SETTINGS.position,
    homeLogoUrl: sanitizeSafeUrl(obj.homeLogoUrl),
    awayLogoUrl: sanitizeSafeUrl(obj.awayLogoUrl),
    customBackground: sanitizeText(String(obj.customBackground || '')).slice(0, 120),
  };
}

export function sanitizeAnimation(raw: unknown): GraphicsAnimationConfig {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const inPreset = String(obj.inPreset || DEFAULT_ANIMATION_CONFIG.inPreset) as GraphicsAnimationPreset;
  const outPreset = String(obj.outPreset || DEFAULT_ANIMATION_CONFIG.outPreset) as GraphicsAnimationPreset;
  const durationMs = Math.min(4000, Math.max(0, Number(obj.durationMs ?? DEFAULT_ANIMATION_CONFIG.durationMs) || 420));
  const delayMs = Math.min(3000, Math.max(0, Number(obj.delayMs ?? 0) || 0));
  const dir = String(obj.direction || 'normal');
  return {
    inPreset: VALID_ANIM_PRESETS.has(inPreset) ? inPreset : DEFAULT_ANIMATION_CONFIG.inPreset,
    outPreset: VALID_ANIM_PRESETS.has(outPreset) ? outPreset : DEFAULT_ANIMATION_CONFIG.outPreset,
    durationMs,
    delayMs,
    direction: dir === 'reverse' || dir === 'alternate' ? dir : 'normal',
    easing: sanitizeText(String(obj.easing || DEFAULT_ANIMATION_CONFIG.easing)).slice(0, 80),
  };
}

export function sanitizeDataFields(raw: unknown): GraphicsDataFieldDef[] {
  if (!Array.isArray(raw)) return [];
  const validTypes = new Set(['text', 'number', 'image', 'color', 'boolean', 'time']);
  return raw.slice(0, 48).map((item: any, idx) => ({
    key: sanitizeTemplateSlug(item?.key, `field_${idx + 1}`).slice(0, 60),
    label: sanitizeText(String(item?.label || item?.key || `Field ${idx + 1}`)).slice(0, 80),
    type: validTypes.has(String(item?.type)) ? item.type : 'text',
    defaultValue:
      typeof item?.defaultValue === 'number' || typeof item?.defaultValue === 'boolean'
        ? item.defaultValue
        : sanitizeText(String(item?.defaultValue ?? '')).slice(0, 300),
    required: Boolean(item?.required),
    bindingPath: sanitizeText(String(item?.bindingPath || '')).slice(0, 80),
  }));
}

export function sanitizeElements(raw: unknown): VisualCanvasElement[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 120).map((el: any, idx) => {
    const kind = String(el?.kind || 'text') as VisualElementKind;
    const anim = String(el?.animation || 'none') as GraphicsAnimationPreset;
    return {
      id: sanitizeText(String(el?.id || `el_${idx + 1}`)).slice(0, 60),
      name: sanitizeText(String(el?.name || `Layer ${idx + 1}`)).slice(0, 80),
      kind: VALID_ELEMENT_KINDS.has(kind) ? kind : 'text',
      x: Math.min(3840, Math.max(-1920, Number(el?.x ?? 0) || 0)),
      y: Math.min(2160, Math.max(-1080, Number(el?.y ?? 0) || 0)),
      width: Math.min(3840, Math.max(8, Number(el?.width ?? 200) || 200)),
      height: Math.min(2160, Math.max(4, Number(el?.height ?? 60) || 60)),
      rotation: Math.min(360, Math.max(-360, Number(el?.rotation ?? 0) || 0)),
      opacity: Math.min(1, Math.max(0, Number(el?.opacity ?? 1))),
      zIndex: Number(el?.zIndex ?? idx + 1) || idx + 1,
      visible: el?.visible !== false,
      locked: Boolean(el?.locked),
      text: el?.text !== undefined ? String(el.text).slice(0, 1000) : undefined,
      bindingKey: el?.bindingKey ? sanitizeText(String(el.bindingKey)).slice(0, 60) : undefined,
      imageUrl: el?.imageUrl ? sanitizeSafeUrl(el.imageUrl) : undefined,
      backgroundColor: el?.backgroundColor ? String(el.backgroundColor).slice(0, 60) : undefined,
      backgroundGradient: el?.backgroundGradient ? String(el.backgroundGradient).slice(0, 240) : undefined,
      color: el?.color ? String(el.color).slice(0, 40) : undefined,
      borderColor: el?.borderColor ? String(el.borderColor).slice(0, 40) : undefined,
      borderWidth: el?.borderWidth !== undefined ? Math.min(40, Math.max(0, Number(el.borderWidth) || 0)) : undefined,
      borderRadius: el?.borderRadius !== undefined ? Math.min(500, Math.max(0, Number(el.borderRadius) || 0)) : undefined,
      shadow: Boolean(el?.shadow),
      fontFamily: el?.fontFamily ? sanitizeText(String(el.fontFamily)).slice(0, 60) : undefined,
      fontSize: el?.fontSize !== undefined ? Math.min(240, Math.max(8, Number(el.fontSize) || 24)) : undefined,
      fontWeight: el?.fontWeight !== undefined ? el.fontWeight : undefined,
      textAlign:
        el?.textAlign === 'left' || el?.textAlign === 'right' || el?.textAlign === 'center'
          ? el.textAlign
          : 'center',
      letterSpacing: el?.letterSpacing !== undefined ? Number(el.letterSpacing) || 0 : undefined,
      objectFit: el?.objectFit === 'cover' ? 'cover' : 'contain',
      groupId: el?.groupId ? sanitizeText(String(el.groupId)).slice(0, 60) : null,
      animation: VALID_ANIM_PRESETS.has(anim) ? anim : 'none',
      tableRows: Array.isArray(el?.tableRows)
        ? el.tableRows.slice(0, 20).map((row: any) =>
            Array.isArray(row) ? row.slice(0, 12).map((c: any) => String(c ?? '').slice(0, 80)) : []
          )
        : undefined,
    };
  });
}

export function sanitizeDynamicDataPayload(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const src = raw as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(src).slice(0, 80)) {
    const cleanKey = k.trim();
    if (!cleanKey || cleanKey.startsWith('$') || cleanKey.includes('.')) continue;
    if (typeof v === 'string') {
      out[cleanKey] = v.slice(0, 1000);
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      out[cleanKey] = v;
    } else if (typeof v === 'boolean' || v === null) {
      out[cleanKey] = v;
    } else if (Array.isArray(v)) {
      out[cleanKey] = v.slice(0, 24).map((item) =>
        typeof item === 'string' ? item.slice(0, 200) : typeof item === 'number' ? item : String(item ?? '').slice(0, 200)
      );
    }
  }
  return out;
}
