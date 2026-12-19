import {
  DEFAULT_CUSTOM_CANVAS_CONFIG,
  DEFAULT_LOWER_THIRD_LANDSCAPE,
  DEFAULT_LOWER_THIRD_PORTRAIT,
  DEFAULT_LOWER_THIRD_SYSTEM,
  LOWER_THIRD_CATEGORY_META,
  LOWER_THIRD_PRIORITY,
  LOWER_THIRD_TRANSITIONS,
  type ActiveLowerThirdState,
  type CustomScoreboardCanvasConfig,
  type CustomScoreboardElement,
  type CustomScoreboardGroupMeta,
  type LowerThirdAutoRule,
  type LowerThirdCategory,
  type LowerThirdGeometryVariant,
  type LowerThirdMatchEventTrigger,
  type LowerThirdOverlayTemplate,
  type LowerThirdPositionPreset,
  type LowerThirdSystemConfig,
  type LowerThirdTransitionType,
  type LowerThirdTriggerSource,
  type ScoreboardBindingKey,
  type ScoreboardElementKind,
  type ScoreboardShapeKind,
} from '../types/scoreboardDesigner.ts';

const VALID_ELEMENT_KINDS = new Set<ScoreboardElementKind>([
  'data_field',
  'text',
  'image',
  'sponsor_logo',
  'brand_logo',
  'shape',
  'icon',
  'qr',
]);

const VALID_SHAPE_KINDS = new Set<ScoreboardShapeKind>([
  'rectangle',
  'rounded_rect',
  'circle',
  'line',
  'divider',
]);

const VALID_LOWER_THIRD_CATEGORIES = new Set<LowerThirdCategory>(
  LOWER_THIRD_CATEGORY_META.map((c) => c.id)
);

const VALID_TRANSITIONS = new Set<LowerThirdTransitionType>(LOWER_THIRD_TRANSITIONS);

const VALID_POSITION_PRESETS = new Set<LowerThirdPositionPreset>([
  'scoreboard_area',
  'bottom-center',
  'bottom-left',
  'bottom-right',
  'top-center',
  'top-left',
  'top-right',
  'center',
  'custom',
]);

const VALID_TRIGGER_SOURCES = new Set<LowerThirdTriggerSource>([
  'emergency',
  'manual_announcement',
  'manual_ad',
  'scheduled_time',
  'scheduled_event',
]);

const VALID_EVENT_TRIGGERS = new Set<LowerThirdMatchEventTrigger>([
  'OVER_END',
  'INNINGS_BREAK',
  'TIMEOUT',
  'HALF_TIME',
  'SET_BREAK',
  'MATCH_STARTING',
  'MATCH_COMPLETED',
]);

export function clampDesignerNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' ? val : typeof val === 'string' && val.trim() !== '' ? Number(val) : NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function sanitizeCssColor(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim().slice(0, 64);
  if (!trimmed) return fallback;
  if (trimmed === 'transparent') return 'transparent';
  if (/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  if (/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(\s*,\s*(0|1|0?\.\d+))?\s*\)$/i.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

export function sanitizeSafeMediaOrLinkUrl(val: unknown): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim().slice(0, 1000);
  if (!trimmed) return '';
  if (/^(javascript|vbscript):/i.test(trimmed)) return '';
  if (/^data:/i.test(trimmed)) {
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) {
      return trimmed;
    }
    return '';
  }
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/')) {
    return trimmed;
  }
  return '';
}

function cleanStr(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  const stripped = val.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  return stripped ? stripped.slice(0, maxLen) : fallback;
}

export function normalizeScoreboardCanvasElement(
  raw: unknown,
  idx = 0
): CustomScoreboardElement | null {
  if (!raw || typeof raw !== 'object') return null;
  const src = raw as Record<string, unknown>;
  const id = cleanStr(src.id, 80) || `el_${idx}_${Date.now()}`;
  const kind: ScoreboardElementKind = VALID_ELEMENT_KINDS.has(src.kind as ScoreboardElementKind)
    ? (src.kind as ScoreboardElementKind)
    : 'text';
  const textAlign =
    src.textAlign === 'left' || src.textAlign === 'right' ? src.textAlign : 'center';
  const verticalAlign =
    src.verticalAlign === 'top' || src.verticalAlign === 'bottom' ? src.verticalAlign : 'middle';
  const borderStyle =
    src.borderStyle === 'dashed' || src.borderStyle === 'dotted' ? src.borderStyle : 'solid';
  const textTransform =
    src.textTransform === 'uppercase' || src.textTransform === 'lowercase'
      ? src.textTransform
      : 'none';
  const objectFit =
    src.objectFit === 'cover' || src.objectFit === 'fill' ? src.objectFit : 'contain';

  return {
    id,
    kind,
    layerName: cleanStr(src.layerName, 80, `Layer ${idx + 1}`),
    ...(typeof src.bindingKey === 'string' && src.bindingKey.trim()
      ? { bindingKey: src.bindingKey.trim().slice(0, 64) as ScoreboardBindingKey }
      : {}),
    ...(typeof src.groupId === 'string' && src.groupId.trim()
      ? { groupId: src.groupId.trim().slice(0, 64) }
      : {}),
    x: Math.round(clampDesignerNum(src.x, -400, 3840, 20)),
    y: Math.round(clampDesignerNum(src.y, -400, 2160, 20)),
    width: Math.round(clampDesignerNum(src.width, 4, 3840, 140)),
    height: Math.round(clampDesignerNum(src.height, 2, 2160, 36)),
    rotation: Math.round(clampDesignerNum(src.rotation, -360, 360, 0)),
    zIndex: Math.round(clampDesignerNum(src.zIndex, 0, 500, idx + 1)),
    locked: Boolean(src.locked),
    visible: src.visible !== false,
    marginTop: Math.round(clampDesignerNum(src.marginTop, 0, 120, 0)),
    marginRight: Math.round(clampDesignerNum(src.marginRight, 0, 120, 0)),
    marginBottom: Math.round(clampDesignerNum(src.marginBottom, 0, 120, 0)),
    marginLeft: Math.round(clampDesignerNum(src.marginLeft, 0, 120, 0)),
    paddingX: Math.round(clampDesignerNum(src.paddingX, 0, 80, 6)),
    paddingY: Math.round(clampDesignerNum(src.paddingY, 0, 80, 2)),
    ...(typeof src.text === 'string' ? { text: src.text.slice(0, 240) } : {}),
    ...(typeof src.imageUrl === 'string'
      ? { imageUrl: sanitizeSafeMediaOrLinkUrl(src.imageUrl) }
      : {}),
    objectFit,
    ...(VALID_SHAPE_KINDS.has(src.shapeKind as ScoreboardShapeKind)
      ? { shapeKind: src.shapeKind as ScoreboardShapeKind }
      : {}),
    ...(typeof src.iconName === 'string' ? { iconName: cleanStr(src.iconName, 40) } : {}),
    ...(typeof src.qrUrl === 'string' ? { qrUrl: sanitizeSafeMediaOrLinkUrl(src.qrUrl) } : {}),
    fontFamily: cleanStr(src.fontFamily, 80, '"Plus Jakarta Sans", Inter, sans-serif'),
    fontSize: Math.round(clampDesignerNum(src.fontSize, 8, 140, 18)),
    fontWeight: cleanStr(src.fontWeight, 16, '800'),
    fontColor: sanitizeCssColor(src.fontColor, '#FFFFFF'),
    textAlign,
    verticalAlign,
    letterSpacing: Math.round(clampDesignerNum(src.letterSpacing, -4, 24, 0) * 10) / 10,
    lineHeight: Math.round(clampDesignerNum(src.lineHeight, 0.8, 3, 1.15) * 100) / 100,
    ...(typeof src.textShadow === 'string' ? { textShadow: cleanStr(src.textShadow, 120) } : {}),
    textOutlineWidth: Math.round(clampDesignerNum(src.textOutlineWidth, 0, 8, 0) * 10) / 10,
    textOutlineColor: sanitizeCssColor(src.textOutlineColor, '#000000'),
    textTransform,
    backgroundColor: sanitizeCssColor(src.backgroundColor, 'transparent'),
    backgroundOpacity: Math.round(clampDesignerNum(src.backgroundOpacity, 0, 1, 1) * 100) / 100,
    gradientEnabled: Boolean(src.gradientEnabled),
    gradientFrom: sanitizeCssColor(src.gradientFrom, '#1E293B'),
    gradientTo: sanitizeCssColor(src.gradientTo, '#0F172A'),
    gradientAngle: Math.round(clampDesignerNum(src.gradientAngle, 0, 360, 90)),
    opacity: Math.round(clampDesignerNum(src.opacity, 0.05, 1, 1) * 100) / 100,
    borderWidth: Math.round(clampDesignerNum(src.borderWidth, 0, 16, 0)),
    borderColor: sanitizeCssColor(src.borderColor, '#334155'),
    borderStyle,
    borderRadius: Math.round(clampDesignerNum(src.borderRadius, 0, 999, 6)),
    ...(typeof src.boxShadow === 'string' ? { boxShadow: cleanStr(src.boxShadow, 140) } : {}),
    glowColor: sanitizeCssColor(src.glowColor, '#EA580C'),
    glowIntensity: Math.round(clampDesignerNum(src.glowIntensity, 0, 48, 0)),
  };
}

export function normalizeCustomScoreboardCanvasConfig(raw: unknown): CustomScoreboardCanvasConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_CUSTOM_CANVAS_CONFIG, elements: [], groups: [] };
  }
  const src = raw as Record<string, unknown>;
  const rawEls = Array.isArray(src.elements) ? src.elements : [];
  const elements = rawEls
    .slice(0, 120)
    .map((el, i) => normalizeScoreboardCanvasElement(el, i))
    .filter((el): el is CustomScoreboardElement => Boolean(el));

  const rawGroups = Array.isArray(src.groups) ? src.groups : [];
  const groups: CustomScoreboardGroupMeta[] = rawGroups
    .slice(0, 40)
    .filter((g) => g && typeof g === 'object')
    .map((g: any, idx) => ({
      groupId: cleanStr(g.groupId, 64) || `grp_${idx}`,
      name: cleanStr(g.name, 80, `Group ${idx + 1}`),
      locked: Boolean(g.locked),
      visible: g.visible !== false,
    }));

  return {
    useCanvasLayout: Boolean(src.useCanvasLayout),
    canvasWidth: Math.round(
      clampDesignerNum(src.canvasWidth, 240, 1920, DEFAULT_CUSTOM_CANVAS_CONFIG.canvasWidth)
    ),
    canvasHeight: Math.round(
      clampDesignerNum(src.canvasHeight, 48, 1080, DEFAULT_CUSTOM_CANVAS_CONFIG.canvasHeight)
    ),
    gridSize: Math.round(clampDesignerNum(src.gridSize, 4, 50, 10)),
    snapToGrid: src.snapToGrid !== false,
    showGrid: src.showGrid !== false,
    backgroundColor: sanitizeCssColor(src.backgroundColor, 'transparent'),
    backgroundOpacity: Math.round(clampDesignerNum(src.backgroundOpacity, 0, 1, 1) * 100) / 100,
    borderRadius: Math.round(clampDesignerNum(src.borderRadius, 0, 64, 12)),
    elements,
    groups,
  };
}

function normalizeLowerThirdGeometry(
  raw: unknown,
  defaults: LowerThirdGeometryVariant
): LowerThirdGeometryVariant {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const widthMode =
    src.widthMode === 'percent' || src.widthMode === 'px' ? src.widthMode : 'match_scoreboard';
  const positionPreset = VALID_POSITION_PRESETS.has(src.positionPreset as LowerThirdPositionPreset)
    ? (src.positionPreset as LowerThirdPositionPreset)
    : defaults.positionPreset;

  return {
    positionPreset,
    widthMode,
    widthValue: Math.round(clampDesignerNum(src.widthValue, 20, 1920, defaults.widthValue)),
    minWidthPx: Math.round(clampDesignerNum(src.minWidthPx, 160, 1400, defaults.minWidthPx)),
    maxWidthPx: Math.round(clampDesignerNum(src.maxWidthPx, 240, 1920, defaults.maxWidthPx)),
    heightPx: Math.round(clampDesignerNum(src.heightPx, 52, 420, defaults.heightPx)),
    xPct: Math.round(clampDesignerNum(src.xPct, 0, 90, defaults.xPct) * 10) / 10,
    yPct: Math.round(clampDesignerNum(src.yPct, 0, 95, defaults.yPct) * 10) / 10,
    paddingX: Math.round(clampDesignerNum(src.paddingX, 4, 60, defaults.paddingX)),
    paddingY: Math.round(clampDesignerNum(src.paddingY, 2, 40, defaults.paddingY)),
    fontSizePx: Math.round(clampDesignerNum(src.fontSizePx, 10, 48, defaults.fontSizePx)),
  };
}

export function normalizeLowerThirdOverlayTemplate(
  raw: unknown,
  idx = 0
): LowerThirdOverlayTemplate {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const category: LowerThirdCategory = VALID_LOWER_THIRD_CATEGORIES.has(
    src.category as LowerThirdCategory
  )
    ? (src.category as LowerThirdCategory)
    : 'advertisement';

  const catMeta =
    LOWER_THIRD_CATEGORY_META.find((c) => c.id === category) || LOWER_THIRD_CATEGORY_META[0];
  const rawAnim = (src.animation && typeof src.animation === 'object'
    ? src.animation
    : {}) as Record<string, unknown>;
  const rawTargets = (src.outputTargets && typeof src.outputTargets === 'object'
    ? src.outputTargets
    : {}) as Record<string, unknown>;

  const entryTransition: LowerThirdTransitionType = VALID_TRANSITIONS.has(
    rawAnim.entryTransition as LowerThirdTransitionType
  )
    ? (rawAnim.entryTransition as LowerThirdTransitionType)
    : 'slide-up';
  const exitTransition: LowerThirdTransitionType = VALID_TRANSITIONS.has(
    rawAnim.exitTransition as LowerThirdTransitionType
  )
    ? (rawAnim.exitTransition as LowerThirdTransitionType)
    : 'slide-down';

  const fontFamily =
    src.fontFamily === 'sans' || src.fontFamily === 'mono' ? src.fontFamily : 'display';
  const fontWeight =
    src.fontWeight === 'bold' || src.fontWeight === 'black' ? src.fontWeight : 'extrabold';
  const imageFit =
    src.imageFit === 'cover' || src.imageFit === 'fill' ? src.imageFit : 'contain';

  return {
    id: cleanStr(src.id, 80) || `lt_${idx}_${Date.now()}`,
    name: cleanStr(src.name, 100, `${catMeta.shortLabel} Overlay`),
    category,
    badgeText: cleanStr(src.badgeText, 40, catMeta.shortLabel.toUpperCase()),
    headline: cleanStr(src.headline, 180, 'Official Broadcast Message'),
    subtitle: cleanStr(src.subtitle, 240, ''),
    ctaText: cleanStr(src.ctaText, 48, ''),
    ctaUrl: sanitizeSafeMediaOrLinkUrl(src.ctaUrl),
    imageUrl: sanitizeSafeMediaOrLinkUrl(src.imageUrl),
    imageFit,
    qrUrl: sanitizeSafeMediaOrLinkUrl(src.qrUrl),
    discountText: cleanStr(src.discountText, 60, ''),
    couponCode: cleanStr(src.couponCode, 40, ''),
    countdownEndIso: cleanStr(src.countdownEndIso, 64, ''),
    validUntilText: cleanStr(src.validUntilText, 80, ''),
    tickerMode: Boolean(src.tickerMode),
    tickerSpeedPxPerSec: Math.round(clampDesignerNum(src.tickerSpeedPxPerSec, 30, 260, 95)),
    backgroundColor: sanitizeCssColor(src.backgroundColor, '#090D1A'),
    backgroundOpacity: Math.round(clampDesignerNum(src.backgroundOpacity, 0.25, 1, 0.96) * 100) / 100,
    gradientEnabled: src.gradientEnabled !== false,
    gradientFrom: sanitizeCssColor(src.gradientFrom, '#0B132B'),
    gradientTo: sanitizeCssColor(src.gradientTo, '#162447'),
    gradientAngle: Math.round(clampDesignerNum(src.gradientAngle, 0, 360, 90)),
    accentColor: sanitizeCssColor(src.accentColor, catMeta.accentHex),
    textColor: sanitizeCssColor(src.textColor, '#FFFFFF'),
    borderColor: sanitizeCssColor(src.borderColor, catMeta.accentHex),
    borderWidth: Math.round(clampDesignerNum(src.borderWidth, 0, 8, 1)),
    borderRadius: Math.round(clampDesignerNum(src.borderRadius, 0, 36, 12)),
    shadowEnabled: src.shadowEnabled !== false,
    glowColor: sanitizeCssColor(src.glowColor, catMeta.accentHex),
    glowIntensity: Math.round(clampDesignerNum(src.glowIntensity, 0, 48, 16)),
    backdropBlurPx: Math.round(clampDesignerNum(src.backdropBlurPx, 0, 24, 10)),
    fontFamily,
    fontWeight,
    durationSeconds: Math.round(clampDesignerNum(src.durationSeconds, 0, 3600, 15)),
    replaceScoreboardArea: src.replaceScoreboardArea !== false,
    outputTargets: {
      obs: rawTargets.obs !== false,
      viewer: rawTargets.viewer !== false,
      portrait: rawTargets.portrait !== false,
      landscape: rawTargets.landscape !== false,
    },
    animation: {
      entryTransition,
      exitTransition,
      durationMs: Math.round(clampDesignerNum(rawAnim.durationMs, 100, 2500, 380)),
      delayMs: Math.round(clampDesignerNum(rawAnim.delayMs, 0, 3000, 0)),
    },
    landscape: normalizeLowerThirdGeometry(src.landscape, DEFAULT_LOWER_THIRD_LANDSCAPE),
    portrait: normalizeLowerThirdGeometry(src.portrait, DEFAULT_LOWER_THIRD_PORTRAIT),
  };
}

function normalizeLowerThirdRule(raw: unknown, idx = 0): LowerThirdAutoRule | null {
  if (!raw || typeof raw !== 'object') return null;
  const src = raw as Record<string, unknown>;
  const triggerKind =
    src.triggerKind === 'time_window' || src.triggerKind === 'match_event'
      ? src.triggerKind
      : 'time_interval';
  const matchEvent = VALID_EVENT_TRIGGERS.has(src.matchEvent as LowerThirdMatchEventTrigger)
    ? (src.matchEvent as LowerThirdMatchEventTrigger)
    : undefined;

  return {
    id: cleanStr(src.id, 80) || `rule_${idx}_${Date.now()}`,
    name: cleanStr(src.name, 100, `Auto Rule ${idx + 1}`),
    enabled: src.enabled !== false,
    triggerKind,
    intervalMinutes: Math.round(clampDesignerNum(src.intervalMinutes, 1, 240, 10)),
    startTimeIso: cleanStr(src.startTimeIso, 64, ''),
    endTimeIso: cleanStr(src.endTimeIso, 64, ''),
    ...(matchEvent ? { matchEvent } : {}),
    durationSeconds: Math.round(clampDesignerNum(src.durationSeconds, 3, 600, 15)),
    skipDuringCriticalPlay: src.skipDuringCriticalPlay !== false,
    overlayId: cleanStr(src.overlayId, 80),
    lastTriggeredAtIso:
      typeof src.lastTriggeredAtIso === 'string' && src.lastTriggeredAtIso.trim()
        ? src.lastTriggeredAtIso.trim().slice(0, 64)
        : null,
  };
}

function normalizeActiveLowerThirdState(raw: unknown): ActiveLowerThirdState | null {
  if (!raw || typeof raw !== 'object') return null;
  const src = raw as Record<string, unknown>;
  if (!src.overlay || typeof src.overlay !== 'object') return null;

  const triggerSource: LowerThirdTriggerSource = VALID_TRIGGER_SOURCES.has(
    src.triggerSource as LowerThirdTriggerSource
  )
    ? (src.triggerSource as LowerThirdTriggerSource)
    : 'manual_ad';

  const triggerEventKey = VALID_EVENT_TRIGGERS.has(
    src.triggerEventKey as LowerThirdMatchEventTrigger
  )
    ? (src.triggerEventKey as LowerThirdMatchEventTrigger)
    : undefined;

  return {
    instanceId: cleanStr(src.instanceId, 80) || `lt_inst_${Date.now()}`,
    overlayId: cleanStr(src.overlayId, 80),
    priority: Math.round(
      clampDesignerNum(src.priority, 10, 100, LOWER_THIRD_PRIORITY.MANUAL_AD)
    ),
    triggerSource,
    ...(triggerEventKey ? { triggerEventKey } : {}),
    startedAtIso: cleanStr(src.startedAtIso, 64, new Date().toISOString()),
    expiresAtIso:
      typeof src.expiresAtIso === 'string' && src.expiresAtIso.trim()
        ? src.expiresAtIso.trim().slice(0, 64)
        : null,
    durationSeconds: Math.round(clampDesignerNum(src.durationSeconds, 0, 3600, 15)),
    overlay: normalizeLowerThirdOverlayTemplate(src.overlay, 0),
  };
}

export function normalizeLowerThirdSystemConfig(raw: unknown): LowerThirdSystemConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_LOWER_THIRD_SYSTEM, savedOverlays: [], autoRules: [], activeOverlay: null };
  }
  const src = raw as Record<string, unknown>;
  const savedOverlays = (Array.isArray(src.savedOverlays) ? src.savedOverlays : [])
    .slice(0, 60)
    .map((o, i) => normalizeLowerThirdOverlayTemplate(o, i));
  const autoRules = (Array.isArray(src.autoRules) ? src.autoRules : [])
    .slice(0, 40)
    .map((r, i) => normalizeLowerThirdRule(r, i))
    .filter((r): r is LowerThirdAutoRule => Boolean(r));

  return {
    scoreboardVisible: src.scoreboardVisible !== false,
    autoOverlaysPaused: Boolean(src.autoOverlaysPaused),
    activeTemplateId: cleanStr(src.activeTemplateId, 80, ''),
    activeTemplateName: cleanStr(src.activeTemplateName, 120, ''),
    activeTemplateVersion: Math.round(clampDesignerNum(src.activeTemplateVersion, 1, 9999, 1)),
    activeOverlay: normalizeActiveLowerThirdState(src.activeOverlay),
    savedOverlays,
    autoRules,
  };
}
