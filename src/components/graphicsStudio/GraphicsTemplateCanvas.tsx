import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  GraphicsAnimationConfig,
  GraphicsAnimationPreset,
  GraphicsPositionPreset,
  GraphicsTemplateSettings,
  GraphicsTemplateSnapshot,
  VisualCanvasElement,
} from '../../types/graphicsStudio.ts';

interface GraphicsTemplateCanvasProps {
  template: Pick<
    GraphicsTemplateSnapshot,
    | 'type'
    | 'html'
    | 'css'
    | 'js'
    | 'elements'
    | 'width'
    | 'height'
    | 'transparentBackground'
    | 'settings'
    | 'animation'
  >;
  data: Record<string, unknown>;
  activationId?: string;
  transparent?: boolean;
  className?: string;
  onRendered?: (activationId: string) => void;
}

function escapeHtmlValue(val: unknown): string {
  const s = String(val ?? '');
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeSrcValue(val: unknown): string {
  const s = String(val ?? '').trim();
  if (!s) return '';
  if (s.startsWith('/') && !s.startsWith('//')) return escapeHtmlValue(s);
  if (s.startsWith('data:image/')) return escapeHtmlValue(s);
  try {
    const parsed = new URL(s);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return escapeHtmlValue(s);
    }
  } catch {
    return '';
  }
  return '';
}

export function interpolateBindings(
  input: string,
  data: Record<string, unknown>,
  escapeForHtml = false
): string {
  if (!input) return '';
  return input.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, key: string) => {
    const raw = data[key];
    if (raw === undefined || raw === null) return '';
    if (escapeForHtml) {
      if (key.toLowerCase().includes('logo') || key.toLowerCase().includes('image')) {
        return safeSrcValue(raw);
      }
      return escapeHtmlValue(raw);
    }
    return String(raw);
  });
}

function positionToFlex(pos: GraphicsPositionPreset | undefined): {
  justifyContent: string;
  alignItems: string;
} {
  switch (pos) {
    case 'top-left':
      return { justifyContent: 'flex-start', alignItems: 'flex-start' };
    case 'top-center':
      return { justifyContent: 'center', alignItems: 'flex-start' };
    case 'top-right':
      return { justifyContent: 'flex-end', alignItems: 'flex-start' };
    case 'middle-left':
      return { justifyContent: 'flex-start', alignItems: 'center' };
    case 'center':
      return { justifyContent: 'center', alignItems: 'center' };
    case 'middle-right':
      return { justifyContent: 'flex-end', alignItems: 'center' };
    case 'bottom-left':
      return { justifyContent: 'flex-start', alignItems: 'flex-end' };
    case 'bottom-right':
      return { justifyContent: 'flex-end', alignItems: 'flex-end' };
    case 'bottom-center':
    default:
      return { justifyContent: 'center', alignItems: 'flex-end' };
  }
}

export function getAnimationKeyframesCss(preset?: GraphicsAnimationPreset): string {
  switch (preset) {
    case 'fade':
      return 'from { opacity: 0; } to { opacity: 1; }';
    case 'slide_left':
      return 'from { opacity: 0; transform: translateX(-80px); } to { opacity: 1; transform: translateX(0); }';
    case 'slide_right':
      return 'from { opacity: 0; transform: translateX(80px); } to { opacity: 1; transform: translateX(0); }';
    case 'slide_up':
    case 'scoreboard_entry':
    case 'lower_third':
      return 'from { opacity: 0; transform: translateY(60px); } to { opacity: 1; transform: translateY(0); }';
    case 'slide_down':
      return 'from { opacity: 0; transform: translateY(-60px); } to { opacity: 1; transform: translateY(0); }';
    case 'scale':
    case 'goal_celebration':
    case 'wicket_celebration':
      return '0% { opacity: 0; transform: scale(0.75); } 70% { opacity: 1; transform: scale(1.04); } 100% { opacity: 1; transform: scale(1); }';
    case 'wipe':
      return 'from { clip-path: inset(0 100% 0 0); opacity: 0.4; } to { clip-path: inset(0 0 0 0); opacity: 1; }';
    case 'player_intro':
      return 'from { opacity: 0; transform: translateX(-50px) scale(0.96); } to { opacity: 1; transform: translateX(0) scale(1); }';
    case 'fullscreen_transition':
      return 'from { opacity: 0; transform: scale(1.06); } to { opacity: 1; transform: scale(1); }';
    default:
      return '';
  }
}

function buildSandboxedSrcDoc(
  html: string,
  css: string,
  js: string,
  data: Record<string, unknown>,
  settings: GraphicsTemplateSettings | undefined,
  animation: GraphicsAnimationConfig | undefined,
  activationId: string
): string {
  const mergedData: Record<string, unknown> = {
    ...data,
    ...(settings?.homeLogoUrl && !data.homeLogo ? { homeLogo: settings.homeLogoUrl } : {}),
    ...(settings?.awayLogoUrl && !data.awayLogo ? { awayLogo: settings.awayLogoUrl } : {}),
  };
  const renderedHtml = interpolateBindings(html || '', mergedData, true);
  const flex = positionToFlex(settings?.position);
  const animKf = getAnimationKeyframesCss(animation?.inPreset);
  const animDur = Math.max(0, Number(animation?.durationMs ?? 420));
  const animEase = animation?.easing || 'cubic-bezier(0.22, 1, 0.36, 1)';
  const safeSettingsJson = JSON.stringify(settings || {}).replace(/</g, '\\u003c');
  const safeDataJson = JSON.stringify(mergedData).replace(/</g, '\\u003c');
  const safeActId = JSON.stringify(activationId || '').replace(/</g, '\\u003c');

  const safeCssColor = (val: string | undefined, fallback: string) => {
    const s = String(val || '').trim();
    return /^#[0-9a-fA-F]{3,8}$/.test(s) ? s : fallback;
  };
  const safeEasing = String(animEase || '').replace(/[^a-zA-Z0-9\s(),.-]/g, '') || 'cubic-bezier(0.22, 1, 0.36, 1)';
  const safeCss = String(css || '').replace(/<\/(style)/gi, '<\\/$1');
  const safeJs = String(js || '').replace(/<\/(script)/gi, '<\\/$1');

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<style>
  :root {
    --ml-primary: ${safeCssColor(settings?.primaryColor, '#1E40AF')};
    --ml-secondary: ${safeCssColor(settings?.secondaryColor, '#DC2626')};
    --ml-accent: ${safeCssColor(settings?.accentColor, '#FACC15')};
    --ml-text-light: ${safeCssColor(settings?.textLightColor, '#FFFFFF')};
    --ml-text-dark: ${safeCssColor(settings?.textDarkColor, '#0B1220')};
    --ml-font: '${(settings?.fontFamily || 'Montserrat').replace(/[^a-zA-Z0-9\s-]/g, '')}', system-ui, sans-serif;
  }
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    background: transparent !important;
    overflow: hidden;
  }
  #ml-stage {
    width: 100%;
    height: 100%;
    display: flex;
    justify-content: ${flex.justifyContent};
    align-items: ${flex.alignItems};
    ${animKf && animDur > 0 ? `animation: mlEnter ${animDur}ms ${safeEasing} both;` : ''}
  }
  ${animKf ? `@keyframes mlEnter { ${animKf} }` : ''}
  ${safeCss}
</style>
</head>
<body>
  <div id="ml-stage">${renderedHtml}</div>
  <script>
    (function () {
      var initialData = ${safeDataJson};
      var initialSettings = ${safeSettingsJson};
      var activationId = ${safeActId};
      function applyVisibility(s) {
        if (!s) return;
        document.querySelectorAll('.ml-timer,.timer').forEach(function (el) { el.style.display = s.showTimer === false ? 'none' : ''; });
        document.querySelectorAll('.ml-half,.half').forEach(function (el) { el.style.display = s.showHalf === false ? 'none' : ''; });
        document.querySelectorAll('.ml-score-center,.score').forEach(function (el) { el.style.display = s.showScore === false ? 'none' : ''; });
      }
      try {
        ${safeJs}
      } catch (e) {}
      try {
        applyVisibility(initialSettings);
        if (typeof window.onMaidanDataUpdate === 'function') {
          window.onMaidanDataUpdate(initialData, initialSettings);
        }
      } catch (e) {}
      window.addEventListener('message', function (ev) {
        if (!ev || !ev.data || ev.data.type !== 'MAIDANLIVE_GFX_DATA') return;
        try {
          applyVisibility(ev.data.settings || initialSettings);
          if (typeof window.onMaidanDataUpdate === 'function') {
            window.onMaidanDataUpdate(ev.data.data || {}, ev.data.settings || initialSettings);
          }
        } catch (e) {}
      });
      if (activationId) {
        try {
          parent.postMessage({ type: 'MAIDANLIVE_GFX_RENDERED', activationId: activationId }, '*');
        } catch (e) {}
      }
    })();
  </script>
</body>
</html>`;
}

function VisualElementsRenderer({
  elements,
  width,
  height,
  data,
  settings,
  animation,
}: {
  elements: VisualCanvasElement[];
  width: number;
  height: number;
  data: Record<string, unknown>;
  settings?: GraphicsTemplateSettings;
  animation?: GraphicsAnimationConfig;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.5);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setScale(Math.min(rect.width / width, rect.height / height));
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width, height]);

  const sorted = useMemo(
    () =>
      [...elements]
        .filter((e) => e.visible !== false)
        .sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0)),
    [elements]
  );

  const animKf = getAnimationKeyframesCss(animation?.inPreset);

  return (
    <div
      ref={containerRef}
      className="w-full h-full flex items-center justify-center overflow-hidden pointer-events-none"
    >
      <style>{animKf ? `@keyframes mlVisualIn { ${animKf} }` : ''}</style>
      <div
        style={{
          width,
          height,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
          position: 'relative',
          flexShrink: 0,
          animation:
            animKf && (animation?.durationMs || 420) > 0
              ? `mlVisualIn ${animation?.durationMs || 420}ms ${animation?.easing || 'cubic-bezier(0.22,1,0.36,1)'} both`
              : undefined,
        }}
      >
        {sorted.map((el) => {
          const textVal =
            el.bindingKey && data[el.bindingKey] !== undefined
              ? String(data[el.bindingKey] ?? '')
              : interpolateBindings(el.text || '', data, false);
          const rawImg =
            el.bindingKey && (el.kind === 'image' || el.kind === 'logo')
              ? String(data[el.bindingKey] || el.imageUrl || '')
              : el.imageUrl || '';
          const resolvedImg = safeSrcValue(rawImg).replace(/&amp;/g, '&');

          if (el.kind === 'timer' && settings?.showTimer === false) return null;
          if (el.kind === 'score' && settings?.showScore === false) return null;

          return (
            <div
              key={el.id}
              style={{
                position: 'absolute',
                left: el.x,
                top: el.y,
                width: el.width,
                height: el.height,
                transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                opacity: el.opacity ?? 1,
                zIndex: el.zIndex ?? 1,
                background: el.backgroundGradient || el.backgroundColor || 'transparent',
                color: el.color || '#FFFFFF',
                border: el.borderWidth
                  ? `${el.borderWidth}px solid ${el.borderColor || '#FFFFFF'}`
                  : undefined,
                borderRadius: el.kind === 'circle' ? '9999px' : el.borderRadius ?? 0,
                boxShadow: el.shadow ? '0 16px 36px rgba(0,0,0,0.45)' : undefined,
                fontFamily: el.fontFamily || settings?.fontFamily || 'Montserrat, system-ui, sans-serif',
                fontSize: el.fontSize || 24,
                fontWeight: el.fontWeight || 700,
                textAlign: el.textAlign || 'center',
                letterSpacing: el.letterSpacing ? `${el.letterSpacing}px` : undefined,
                display: 'flex',
                alignItems: 'center',
                justifyContent:
                  el.textAlign === 'left'
                    ? 'flex-start'
                    : el.textAlign === 'right'
                      ? 'flex-end'
                      : 'center',
                padding: el.kind === 'line' || el.kind === 'circle' ? 0 : '0 14px',
                overflow: 'hidden',
              }}
            >
              {(el.kind === 'image' || el.kind === 'logo') && resolvedImg ? (
                <img
                  src={resolvedImg}
                  alt={el.name}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: el.objectFit || 'contain',
                  }}
                />
              ) : el.kind === 'table' && Array.isArray(el.tableRows) ? (
                <table className="w-full h-full border-collapse text-left">
                  <tbody>
                    {el.tableRows.map((row, ri) => (
                      <tr key={ri} className="border-b border-white/15">
                        {row.map((cell, ci) => (
                          <td key={ci} className="px-2 py-1">
                            {interpolateBindings(cell, data, false)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <span className="truncate max-w-full">{textVal}</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function GraphicsTemplateCanvas({
  template,
  data,
  activationId = '',
  transparent = true,
  className = '',
  onRendered,
}: GraphicsTemplateCanvasProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    if (!onRendered || !activationId) return;
    if (template.type === 'visual') {
      onRendered(activationId);
      return;
    }
    const handleMsg = (ev: MessageEvent) => {
      if (
        ev.source === iframeRef.current?.contentWindow &&
        ev.data?.type === 'MAIDANLIVE_GFX_RENDERED' &&
        ev.data?.activationId === activationId
      ) {
        onRendered(activationId);
      }
    };
    window.addEventListener('message', handleMsg);
    return () => window.removeEventListener('message', handleMsg);
  }, [activationId, onRendered, template.type]);

  const srcDoc = useMemo(() => {
    if (template.type !== 'code') return '';
    return buildSandboxedSrcDoc(
      template.html,
      template.css,
      template.js,
      data,
      template.settings,
      template.animation,
      activationId
    );
  }, [
    template.type,
    template.html,
    template.css,
    template.js,
    template.settings,
    template.animation,
    data,
    activationId,
  ]);

  if (template.type === 'visual') {
    return (
      <div
        className={`relative w-full h-full overflow-hidden ${
          transparent ? 'bg-transparent' : 'bg-[#090D16]'
        } ${className}`}
      >
        <VisualElementsRenderer
          elements={template.elements || []}
          width={template.width || 1920}
          height={template.height || 1080}
          data={data}
          settings={template.settings}
          animation={template.animation}
        />
      </div>
    );
  }

  return (
    <iframe
      ref={iframeRef}
      title="MaidanLive Graphics Render"
      sandbox="allow-scripts"
      srcDoc={srcDoc}
      style={{ background: transparent ? 'transparent' : '#090D16' }}
      className={`w-full h-full border-0 block pointer-events-none ${className}`}
    />
  );
}
