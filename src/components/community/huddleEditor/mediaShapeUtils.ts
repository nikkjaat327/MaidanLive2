import type { CSSProperties } from 'react';
import type { StoryMediaShape } from './types.ts';

/**
 * Returns CSS style properties to render an added image/video layer
 * in the selected Instagram-style shape mask.
 */
export function getMediaShapeCss(shape: StoryMediaShape = 'rounded'): CSSProperties {
  switch (shape) {
    case 'square':
      return { borderRadius: '0px' };
    case 'circle':
      return { borderRadius: '9999px' };
    case 'pill':
      return { borderRadius: '9999px' };
    case 'heart':
      return {
        borderRadius: '0px',
        clipPath: 'polygon(50% 93%, 15% 58%, 4% 38%, 6% 20%, 20% 9%, 36% 11%, 50% 25%, 64% 11%, 80% 9%, 94% 20%, 96% 38%, 85% 58%)',
      };
    case 'star':
      return {
        borderRadius: '0px',
        clipPath: 'polygon(50% 2%, 63% 34%, 98% 36%, 71% 58%, 80% 93%, 50% 74%, 20% 93%, 29% 58%, 2% 36%, 37% 34%)',
      };
    case 'rounded':
    default:
      return { borderRadius: '20px' };
  }
}

/**
 * Draws the matching shape clipping path onto a Canvas 2D context,
 * centered at (0, 0) with box dimensions (w, h).
 */
export function traceMediaShapePath(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  shape: StoryMediaShape = 'rounded'
) {
  ctx.beginPath();
  if (shape === 'square') {
    ctx.rect(-w / 2, -h / 2, w, h);
    return;
  }
  if (shape === 'circle') {
    const r = Math.min(w, h) / 2;
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    return;
  }
  if (shape === 'pill') {
    const r = Math.min(w, h) / 2;
    ctx.roundRect(-w / 2, -h / 2, w, h, r);
    return;
  }
  if (shape === 'heart') {
    const pts: Array<[number, number]> = [
      [50, 93], [15, 58], [4, 38], [6, 20], [20, 9], [36, 11],
      [50, 25], [64, 11], [80, 9], [94, 20], [96, 38], [85, 58],
    ];
    pts.forEach(([px, py], i) => {
      const x = (px / 100 - 0.5) * w;
      const y = (py / 100 - 0.5) * h;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    return;
  }
  if (shape === 'star') {
    const pts: Array<[number, number]> = [
      [50, 2], [63, 34], [98, 36], [71, 58], [80, 93],
      [50, 74], [20, 93], [29, 58], [2, 36], [37, 34],
    ];
    pts.forEach(([px, py], i) => {
      const x = (px / 100 - 0.5) * w;
      const y = (py / 100 - 0.5) * h;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    return;
  }
  // rounded default
  ctx.roundRect(-w / 2, -h / 2, w, h, Math.min(w, h) * 0.11);
}
