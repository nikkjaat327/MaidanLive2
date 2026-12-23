import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, QrCode, Share2, ShieldCheck } from 'lucide-react';
import { PublicPlayerProfileData } from '../../types/index.ts';
import { resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { buildVerifiedPlayerUrl } from '../../utils/shareUrl.ts';
import { Modal } from '../common/Modal.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import {
  openExternalUrl,
  saveBase64OrDataUrl,
  shareNativeOrWeb,
} from '../../services/native/fileAndShareService.ts';

interface SharePlayerProfileModalProps {
  open: boolean;
  onClose: () => void;
  player: PublicPlayerProfileData | null;
  /** Passed by the owner's MyPlayerIdPage so their own card displays their saved DOB. */
  ownerDateOfBirth?: string | null;
}

const CARD_W = 1200;
const CARD_H = 1090;

const NAVY = '#0F223D';
const NAVY_DARK = '#0B162B';
const NAVY_BADGE = '#3D4F69';
const ORANGE = '#FF6B00';
const ORANGE_SOFT = '#FFEEDE';
const ORANGE_PILL = '#FFD9B3';
const SLATE = '#5C6C80';
const BORDER = '#E3E9F0';
const GREEN = '#16A34A';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load error'));
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  focalY = 0.25
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.max(dw / iw, dh / ih);
  const sw = dw / scale;
  const sh = dh / scale;
  const sx = (iw - sw) / 2;
  const sy = Math.max(0, Math.min(ih - sh, (ih - sh) * focalY));
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function formatDateShort(raw?: string | null): string {
  if (!raw) return '';
  const str = String(raw).trim();
  if (!str) return '';
  const d = /^\d{4}-\d{2}-\d{2}$/.test(str) ? new Date(`${str}T00:00:00`) : new Date(str);
  if (Number.isNaN(d.getTime())) return str;
  const day = String(d.getDate()).padStart(2, '0');
  const month = d.toLocaleString('en-US', { month: 'short' });
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
}

function fitFontText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  weight: string,
  startSize: number,
  minSize: number,
  family = 'Inter, system-ui, -apple-system, sans-serif'
): { size: number; text: string } {
  let size = startSize;
  while (size >= minSize) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) {
      return { size, text };
    }
    size -= 2;
  }
  ctx.font = `${weight} ${minSize}px ${family}`;
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return { size: minSize, text: trimmed === text ? text : `${trimmed}…` };
}

function drawOrangeCircleIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  bgColor = ORANGE_SOFT
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.restore();
}

function drawIdBadgeIcon(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, x, y, s, s, 6);
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(x + s / 2, y + s * 0.38, s * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + s / 2, y + s * 0.86, s * 0.28, Math.PI * 1.15, Math.PI * 1.85);
  ctx.fill();
  ctx.restore();
}

function drawVerifiedOrangeBadge(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  const lobes = 10;
  ctx.beginPath();
  for (let i = 0; i <= lobes * 2; i++) {
    const angle = (i * Math.PI) / lobes - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.84;
    const px = cx + Math.cos(angle) * rad;
    const py = cy + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = ORANGE;
  ctx.fill();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = r * 0.22;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.36, cy + r * 0.02);
  ctx.lineTo(cx - r * 0.1, cy + r * 0.28);
  ctx.lineTo(cx + r * 0.38, cy - r * 0.24);
  ctx.stroke();
  ctx.restore();
}

function drawUserIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy - s * 0.22, s * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.42, cy + s * 0.46);
  ctx.quadraticCurveTo(cx - s * 0.42, cy + s * 0.08, cx, cy + s * 0.08);
  ctx.quadraticCurveTo(cx + s * 0.42, cy + s * 0.08, cx + s * 0.42, cy + s * 0.46);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCalendarIcon(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  drawRoundedRect(ctx, x, y + s * 0.15, s, s * 0.85, 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + s * 0.28, y);
  ctx.lineTo(x + s * 0.28, y + s * 0.24);
  ctx.moveTo(x + s * 0.72, y);
  ctx.lineTo(x + s * 0.72, y + s * 0.24);
  ctx.moveTo(x, y + s * 0.44);
  ctx.lineTo(x + s, y + s * 0.44);
  ctx.stroke();
  ctx.restore();
}

function drawGenderIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  s: number,
  color: string,
  gender = ''
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const r = s * 0.28;
  const g = gender.trim().toLowerCase();
  const isFemale = g === 'female' || g === 'woman' || g === 'girl' || g === 'f';
  const isMale = g === 'male' || g === 'man' || g === 'boy' || g === 'm';

  if (isFemale) {
    const ccx = cx;
    const ccy = cy - s * 0.12;
    ctx.beginPath();
    ctx.arc(ccx, ccy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ccx, ccy + r);
    ctx.lineTo(ccx, ccy + r * 2.15);
    ctx.moveTo(ccx - r * 0.55, ccy + r * 1.62);
    ctx.lineTo(ccx + r * 0.55, ccy + r * 1.62);
    ctx.stroke();
  } else if (isMale) {
    const ccx = cx - s * 0.08;
    const ccy = cy + s * 0.08;
    ctx.beginPath();
    ctx.arc(ccx, ccy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ccx + r * 0.7, ccy - r * 0.7);
    ctx.lineTo(ccx + r * 1.65, ccy - r * 1.65);
    ctx.moveTo(ccx + r * 1.1, ccy - r * 1.65);
    ctx.lineTo(ccx + r * 1.65, ccy - r * 1.65);
    ctx.lineTo(ccx + r * 1.65, ccy - r * 1.1);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.7, cy - r * 0.7);
    ctx.lineTo(cx + r * 1.55, cy - r * 1.55);
    ctx.moveTo(cx + r * 1.05, cy - r * 1.55);
    ctx.lineTo(cx + r * 1.55, cy - r * 1.55);
    ctx.lineTo(cx + r * 1.55, cy - r * 1.05);
    ctx.moveTo(cx, cy + r);
    ctx.lineTo(cx, cy + r * 1.9);
    ctx.moveTo(cx - r * 0.45, cy + r * 1.5);
    ctx.lineTo(cx + r * 0.45, cy + r * 1.5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPinIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy - s * 0.14, s * 0.34, Math.PI, 0, false);
  ctx.quadraticCurveTo(cx + s * 0.34, cy + s * 0.2, cx, cy + s * 0.48);
  ctx.quadraticCurveTo(cx - s * 0.34, cy + s * 0.2, cx - s * 0.34, cy - s * 0.14);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy - s * 0.14, s * 0.12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawSportBallIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  sportName: string
) {
  ctx.save();
  ctx.strokeStyle = ORANGE;
  ctx.fillStyle = ORANGE;
  ctx.lineWidth = 3;
  const s = sportName.toLowerCase();

  if (s.includes('kabaddi')) {
    // Dynamic raider emblem inside circle
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + r * 0.14, cy - r * 0.36, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.45, cy + r * 0.04);
    ctx.lineTo(cx + r * 0.08, cy - r * 0.06);
    ctx.lineTo(cx + r * 0.52, cy + r * 0.16);
    ctx.moveTo(cx + r * 0.05, cy - r * 0.04);
    ctx.lineTo(cx - r * 0.24, cy + r * 0.48);
    ctx.moveTo(cx + r * 0.05, cy + r * 0.06);
    ctx.lineTo(cx + r * 0.36, cy + r * 0.52);
    ctx.stroke();
  } else if (s.includes('badminton')) {
    // Shuttlecock
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.52, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.2, cy + r * 0.36);
    ctx.lineTo(cx - r * 0.62, cy - r * 0.56);
    ctx.lineTo(cx, cy - r * 0.32);
    ctx.lineTo(cx + r * 0.62, cy - r * 0.56);
    ctx.lineTo(cx + r * 0.2, cy + r * 0.36);
    ctx.closePath();
    ctx.stroke();
  } else if (s.includes('cricket')) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - r * 0.4, cy, r * 0.9, -0.75, 0.75);
    ctx.stroke();
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(cx + r * 0.35, cy, r * 0.9, Math.PI - 0.75, Math.PI + 0.75);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (s.includes('volley')) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r, cy);
    ctx.quadraticCurveTo(cx, cy - r * 0.5, cx + r, cy);
    ctx.moveTo(cx, cy - r);
    ctx.quadraticCurveTo(cx + r * 0.4, cy, cx - r * 0.3, cy + r * 0.95);
    ctx.stroke();
  } else if (s.includes('basket')) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r, cy);
    ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r);
    ctx.stroke();
  } else if (s.includes('hockey')) {
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.4, cy - r * 0.8);
    ctx.lineTo(cx - r * 0.28, cy + r * 0.55);
    ctx.quadraticCurveTo(cx - r * 0.5, cy + r * 0.85, cx - r * 0.8, cy + r * 0.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + r * 0.48, cy + r * 0.55, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Classic football pentagon + lines
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    const pr = r * 0.42;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      const px = cx + Math.cos(a) * pr;
      const py = cy + Math.sin(a) * pr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * pr, cy + Math.sin(a) * pr);
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawJerseyIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  ctx.save();
  ctx.strokeStyle = ORANGE;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const w = s * 0.52;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.35, cy - s * 0.42);
  ctx.quadraticCurveTo(cx, cy - s * 0.2, cx + w * 0.35, cy - s * 0.42);
  ctx.lineTo(cx + w * 0.95, cy - s * 0.2);
  ctx.lineTo(cx + w * 0.72, cy + s * 0.08);
  ctx.lineTo(cx + w * 0.5, cy - s * 0.04);
  ctx.lineTo(cx + w * 0.5, cy + s * 0.44);
  ctx.lineTo(cx - w * 0.5, cy + s * 0.44);
  ctx.lineTo(cx - w * 0.5, cy - s * 0.04);
  ctx.lineTo(cx - w * 0.72, cy + s * 0.08);
  ctx.lineTo(cx - w * 0.95, cy - s * 0.2);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawCleatIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.42);
  ctx.strokeStyle = ORANGE;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-s * 0.46, s * 0.16);
  ctx.lineTo(s * 0.48, s * 0.16);
  ctx.quadraticCurveTo(s * 0.54, s * 0.02, s * 0.34, -s * 0.06);
  ctx.lineTo(s * 0.04, -s * 0.18);
  ctx.lineTo(-s * 0.12, -s * 0.34);
  ctx.lineTo(-s * 0.36, -s * 0.24);
  ctx.lineTo(-s * 0.46, s * 0.16);
  ctx.closePath();
  ctx.stroke();
  // Studs
  ctx.beginPath();
  ctx.moveTo(-s * 0.34, s * 0.16);
  ctx.lineTo(-s * 0.34, s * 0.28);
  ctx.moveTo(-s * 0.08, s * 0.16);
  ctx.lineTo(-s * 0.08, s * 0.28);
  ctx.moveTo(s * 0.24, s * 0.16);
  ctx.lineTo(s * 0.24, s * 0.28);
  ctx.stroke();
  ctx.restore();
}

function drawVerticalArrowIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  ctx.save();
  ctx.strokeStyle = ORANGE;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const h = s * 0.44;
  ctx.beginPath();
  ctx.moveTo(cx, cy - h);
  ctx.lineTo(cx, cy + h);
  ctx.moveTo(cx - s * 0.22, cy - h + s * 0.2);
  ctx.lineTo(cx, cy - h);
  ctx.lineTo(cx + s * 0.22, cy - h + s * 0.2);
  ctx.moveTo(cx - s * 0.22, cy + h - s * 0.2);
  ctx.lineTo(cx, cy + h);
  ctx.lineTo(cx + s * 0.22, cy + h - s * 0.2);
  ctx.stroke();
  ctx.restore();
}

function drawScaleWeightIcon(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.strokeStyle = ORANGE;
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, x, y, s, s, 8);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + s / 2, y + s * 0.36, s * 0.22, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + s / 2, y + s * 0.36);
  ctx.lineTo(x + s * 0.62, y + s * 0.24);
  ctx.stroke();
  ctx.restore();
}

function drawGreenShieldIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  s: number,
  color: string,
  showCheck = true
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy - s * 0.5);
  ctx.lineTo(cx + s * 0.44, cy - s * 0.32);
  ctx.lineTo(cx + s * 0.42, cy + s * 0.08);
  ctx.quadraticCurveTo(cx + s * 0.32, cy + s * 0.4, cx, cy + s * 0.54);
  ctx.quadraticCurveTo(cx - s * 0.32, cy + s * 0.4, cx - s * 0.42, cy + s * 0.08);
  ctx.lineTo(cx - s * 0.44, cy - s * 0.32);
  ctx.closePath();
  ctx.stroke();

  if (showCheck) {
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.18, cy + s * 0.02);
    ctx.lineTo(cx - s * 0.03, cy + s * 0.17);
    ctx.lineTo(cx + s * 0.22, cy - s * 0.12);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.16, cy - s * 0.02);
    ctx.lineTo(cx + s * 0.16, cy - s * 0.02);
    ctx.moveTo(cx - s * 0.11, cy + s * 0.12);
    ctx.lineTo(cx + s * 0.11, cy + s * 0.12);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSingleSportWatermark(
  ctx: CanvasRenderingContext2D,
  sportName: string,
  cx: number,
  cy: number,
  scale = 1,
  alpha = 0.14
) {
  const s = sportName.toLowerCase();
  const color = `rgba(100, 116, 139, ${alpha})`;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (s.includes('cricket')) {
    // Batter with raised cricket bat + ball
    ctx.beginPath();
    ctx.arc(0, -68, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(-2, -50);
    ctx.lineTo(-8, 0);
    ctx.stroke();
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-4, -40);
    ctx.lineTo(-34, -22);
    ctx.lineTo(-18, -2);
    ctx.moveTo(2, -40);
    ctx.lineTo(28, -24);
    ctx.lineTo(14, -6);
    ctx.stroke();
    // Bat
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(16, -6);
    ctx.lineTo(52, -54);
    ctx.stroke();
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(-10, 2);
    ctx.lineTo(-28, 38);
    ctx.lineTo(-26, 68);
    ctx.moveTo(-4, 2);
    ctx.lineTo(14, 34);
    ctx.lineTo(22, 68);
    ctx.stroke();
    // Ball
    ctx.beginPath();
    ctx.arc(-48, -42, 9, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.includes('kabaddi')) {
    // Low lunging kabaddi raider silhouette
    ctx.beginPath();
    ctx.arc(20, -48, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(12, -32);
    ctx.lineTo(-18, 6);
    ctx.stroke();
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(8, -26);
    ctx.lineTo(48, -16);
    ctx.lineTo(66, -4);
    ctx.moveTo(2, -24);
    ctx.lineTo(-36, -26);
    ctx.lineTo(-56, -12);
    ctx.stroke();
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(-18, 8);
    ctx.lineTo(-48, 34);
    ctx.lineTo(-64, 62);
    ctx.moveTo(-12, 8);
    ctx.lineTo(24, 32);
    ctx.lineTo(38, 64);
    ctx.stroke();
  } else if (s.includes('volley')) {
    // Jumping volleyball spiker + ball above
    ctx.beginPath();
    ctx.arc(-2, -62, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(-4, -44);
    ctx.lineTo(-2, 8);
    ctx.stroke();
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-6, -34);
    ctx.lineTo(-34, -56);
    ctx.moveTo(0, -34);
    ctx.lineTo(26, -68);
    ctx.lineTo(32, -88);
    ctx.stroke();
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(-4, 10);
    ctx.lineTo(-26, 42);
    ctx.lineTo(-18, 66);
    ctx.moveTo(2, 10);
    ctx.lineTo(18, 38);
    ctx.lineTo(28, 64);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(44, -84, 14, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.includes('badminton')) {
    // Player holding racket reaching up + shuttle
    ctx.beginPath();
    ctx.arc(-6, -62, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(-6, -44);
    ctx.lineTo(-4, 6);
    ctx.stroke();
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-8, -34);
    ctx.lineTo(-34, -18);
    ctx.moveTo(-2, -34);
    ctx.lineTo(24, -58);
    ctx.stroke();
    // Racket shaft + oval head
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(24, -58);
    ctx.lineTo(42, -76);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(52, -86, 12, 16, -0.7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(-6, 8);
    ctx.lineTo(-28, 42);
    ctx.lineTo(-34, 66);
    ctx.moveTo(-2, 8);
    ctx.lineTo(22, 36);
    ctx.lineTo(30, 66);
    ctx.stroke();
  } else if (s.includes('football') || s.includes('soccer')) {
    // Footballer kicking motion silhouette
    ctx.beginPath();
    ctx.arc(8, -76, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(2, -56);
    ctx.lineTo(-14, -4);
    ctx.stroke();
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(-2, -46);
    ctx.lineTo(-42, -32);
    ctx.lineTo(-64, -14);
    ctx.moveTo(4, -46);
    ctx.lineTo(38, -26);
    ctx.lineTo(58, -32);
    ctx.stroke();
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(-14, -2);
    ctx.lineTo(-48, 28);
    ctx.lineTo(-66, 56);
    ctx.moveTo(-10, -2);
    ctx.lineTo(14, 34);
    ctx.lineTo(4, 68);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(46, 54, 15, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Generic runner silhouette
    ctx.beginPath();
    ctx.arc(10, -68, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(6, -50);
    ctx.lineTo(-10, -2);
    ctx.stroke();
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(2, -42);
    ctx.lineTo(-32, -26);
    ctx.lineTo(-46, -8);
    ctx.moveTo(4, -42);
    ctx.lineTo(32, -24);
    ctx.lineTo(48, -38);
    ctx.stroke();
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(-42, 32);
    ctx.lineTo(-56, 62);
    ctx.moveTo(-8, 0);
    ctx.lineTo(22, 30);
    ctx.lineTo(32, 64);
    ctx.stroke();
  }

  ctx.restore();
}

function drawAthleteWatermark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  sportNames: string[]
) {
  const uniqueSports = Array.from(
    new Set(sportNames.map((s) => s.trim()).filter(Boolean))
  ).slice(0, 3);

  if (uniqueSports.length <= 1) {
    drawSingleSportWatermark(ctx, uniqueSports[0] || 'Athlete', cx, cy, 1, 0.14);
    return;
  }

  if (uniqueSports.length === 2) {
    drawSingleSportWatermark(ctx, uniqueSports[0], cx + 36, cy + 6, 0.84, 0.15);
    drawSingleSportWatermark(ctx, uniqueSports[1], cx - 56, cy + 8, 0.72, 0.1);
    return;
  }

  drawSingleSportWatermark(ctx, uniqueSports[0], cx + 48, cy + 8, 0.76, 0.15);
  drawSingleSportWatermark(ctx, uniqueSports[1], cx - 22, cy + 12, 0.66, 0.11);
  drawSingleSportWatermark(ctx, uniqueSports[2], cx - 84, cy + 14, 0.58, 0.08);
}

export function SharePlayerProfileModal({
  open,
  onClose,
  player,
  ownerDateOfBirth,
}: SharePlayerProfileModalProps) {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const [selectedSport, setSelectedSport] = useState<string>('OVERALL');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [rendering, setRendering] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const shareUrl = useMemo(() => {
    if (!player) return '';
    return buildVerifiedPlayerUrl(player.uniquePlayerId || player.id);
  }, [player]);

  const sportTabs = useMemo(() => {
    if (!player) return ['OVERALL'];
    const names = Array.from(new Set(player.sports.map((s) => s.sportName).filter(Boolean)));
    return ['OVERALL', ...names];
  }, [player]);

  useEffect(() => {
    if (open) {
      setSelectedSport('OVERALL');
      setCopied(false);
    }
  }, [open, player?.id]);

  useEffect(() => {
    if (!open || !shareUrl) return;
    QRCode.toDataURL(shareUrl, {
      width: 320,
      margin: 1,
      errorCorrectionLevel: 'H',
      color: { dark: NAVY_DARK, light: '#FFFFFF' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [open, shareUrl]);

  useEffect(() => {
    if (!open || !player || !canvasRef.current) return;
    let cancelled = false;

    const renderCard = async () => {
      setRendering(true);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = CARD_W;
      canvas.height = CARD_H;

      const activeSportObj =
        selectedSport === 'OVERALL'
          ? player.sports[0]
          : player.sports.find((s) => s.sportName === selectedSport) || player.sports[0];

      const primarySportName = activeSportObj?.sportName || 'Athlete';
      const jerseyNo = activeSportObj?.jerseyNumber ? String(activeSportObj.jerseyNumber).trim() : '';
      const positionText =
        activeSportObj?.playingPosition || activeSportObj?.playingRole || '';

      const extraDetails = (activeSportObj?.additionalDetails || {}) as Record<string, unknown>;
      const rawHeight = extraDetails.height || extraDetails.heightCm;
      const rawWeight = extraDetails.weight || extraDetails.weightKg;
      const rawPlayingSince = extraDetails.playingSince || extraDetails.sinceYear;

      const issuedSource = player.approvedAt || player.joinedAt || null;
      const issuedFormatted = formatDateShort(issuedSource);
      const issuedYear = issuedSource && !Number.isNaN(new Date(issuedSource).getTime())
        ? String(new Date(issuedSource).getFullYear())
        : '';

      // 3rd info row (strictly saved data — zero mock values)
      const attr1 = rawHeight
        ? { label: 'Height', value: /cm|ft|in/i.test(String(rawHeight)) ? String(rawHeight) : `${rawHeight} cm`, icon: 'height' as const }
        : activeSportObj?.battingStyle
          ? { label: 'Batting', value: activeSportObj.battingStyle, icon: 'height' as const }
          : activeSportObj?.preferredFoot
            ? { label: 'Foot', value: activeSportObj.preferredFoot, icon: 'height' as const }
            : activeSportObj?.experienceLevel
              ? { label: 'Level', value: activeSportObj.experienceLevel, icon: 'height' as const }
              : {
                  label: 'Age Group',
                  value: player.isMinor ? 'Minor' : player.ageYears ? `${player.ageYears} yrs` : 'Senior',
                  icon: 'height' as const,
                };

      const attr2 = rawWeight
        ? { label: 'Weight', value: /kg|lb/i.test(String(rawWeight)) ? String(rawWeight) : `${rawWeight} kg`, icon: 'weight' as const }
        : activeSportObj?.bowlingStyle
          ? { label: 'Bowling', value: activeSportObj.bowlingStyle, icon: 'weight' as const }
          : player.verifiedAchievements.length > 0
            ? { label: 'Achievements', value: `${player.verifiedAchievements.length} Verified`, icon: 'weight' as const }
            : { label: 'Sports', value: `${Math.max(1, player.sports.length)} Active`, icon: 'weight' as const };

      const isVerifiedBadge = Boolean(player.hasVerificationBadge);
      const attr3 = rawPlayingSince
        ? { label: 'Playing Since', value: String(rawPlayingSince), icon: 'calendar' as const }
        : issuedYear
          ? { label: 'Member Since', value: issuedYear, icon: 'calendar' as const }
          : { label: 'Status', value: isVerifiedBadge ? 'Verified' : 'Active ID', icon: 'calendar' as const };

      // Clear and clip whole card inside rounded corners
      ctx.clearRect(0, 0, CARD_W, CARD_H);
      ctx.save();
      drawRoundedRect(ctx, 3, 3, CARD_W - 6, CARD_H - 6, 42);
      ctx.clip();

      // Base clean white surface
      const bgGrad = ctx.createLinearGradient(0, 0, 0, CARD_H);
      bgGrad.addColorStop(0, '#FFFFFF');
      bgGrad.addColorStop(0.75, '#FCFDFF');
      bgGrad.addColorStop(1, '#F4F7FA');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, CARD_W, CARD_H);

      // Subtle light stadium diagonal sweep near bottom
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.moveTo(0, CARD_H - 80);
      ctx.quadraticCurveTo(CARD_W * 0.52, CARD_H - 170, CARD_W, CARD_H - 110);
      ctx.stroke();
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(0, CARD_H - 42);
      ctx.quadraticCurveTo(CARD_W * 0.55, CARD_H - 130, CARD_W, CARD_H - 72);
      ctx.stroke();
      ctx.restore();

      // TOP ORANGE ACCENT SWOOSH (underneath/beside navy wave)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(765, 0);
      ctx.bezierCurveTo(645, 72, 540, 154, 345, 134);
      ctx.bezierCurveTo(180, 118, 86, 158, 0, 265);
      ctx.closePath();
      ctx.fillStyle = ORANGE;
      ctx.fill();
      ctx.restore();

      // TOP DEEP NAVY WAVE
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(705, 0);
      ctx.bezierCurveTo(585, 86, 480, 145, 315, 128);
      ctx.bezierCurveTo(155, 112, 70, 132, 0, 210);
      ctx.closePath();
      const topGrad = ctx.createLinearGradient(0, 0, 680, 160);
      topGrad.addColorStop(0, '#0C1B33');
      topGrad.addColorStop(1, '#1B3152');
      ctx.fillStyle = topGrad;
      ctx.fill();
      ctx.restore();

      // Preload white logo, photo, favicon in parallel
      const [logoImg, photoImg, emblemImg, qrImg] = await Promise.all([
        loadImage('/brand-logo-white.png').catch(() => null),
        player.profilePhotoUrl
          ? loadImage(resolveApiMediaUrl(player.profilePhotoUrl)).catch(() => null)
          : Promise.resolve(null),
        loadImage('/favicon.png').catch(() => null),
        qrDataUrl ? loadImage(qrDataUrl).catch(() => null) : Promise.resolve(null),
      ]);

      if (cancelled) return;

      // Header Branding (Logo + MAIDANLIVE wordmark)
      let wordmarkX = 60;
      if (logoImg) {
        const lh = 86;
        const lw = Math.round(((logoImg.naturalWidth || 1) / (logoImg.naturalHeight || 1)) * lh);
        ctx.drawImage(logoImg, 54, 18, Math.min(lw, 118), lh);
        wordmarkX = 54 + Math.min(lw, 118) + 14;
      }
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.font = '900 44px Inter, system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('MAIDAN', wordmarkX, 68);
      const maidanW = ctx.measureText('MAIDAN').width;
      ctx.fillStyle = ORANGE;
      ctx.fillText('LIVE', wordmarkX + maidanW + 2, 68);

      // Top-Right "PLAYER ID CARD" Pill
      const pillW = 398;
      const pillH = 74;
      const pillX = CARD_W - 44 - pillW;
      const pillY = 48;
      drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 37);
      ctx.fillStyle = NAVY_BADGE;
      ctx.fill();
      drawIdBadgeIcon(ctx, pillX + 38, pillY + 20, 34);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 28px Inter, system-ui, -apple-system, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText('PLAYER ID CARD', pillX + 92, pillY + pillH / 2 + 1);

      // Profile Photo Card (Left)
      const photoX = 44;
      const photoY = 178;
      const photoW = 276;
      const photoH = 340;
      ctx.save();
      ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 8;
      drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 30);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.restore();

      ctx.save();
      drawRoundedRect(ctx, photoX + 6, photoY + 6, photoW - 12, photoH - 12, 24);
      ctx.clip();
      if (photoImg) {
        drawCoverImage(ctx, photoImg, photoX + 6, photoY + 6, photoW - 12, photoH - 12, 0.22);
      } else {
        const pGrad = ctx.createLinearGradient(photoX, photoY, photoX + photoW, photoY + photoH);
        pGrad.addColorStop(0, NAVY);
        pGrad.addColorStop(1, '#1E3A5F');
        ctx.fillStyle = pGrad;
        ctx.fillRect(photoX + 6, photoY + 6, photoW - 12, photoH - 12);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 96px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          (player.fullName || 'P').trim().charAt(0).toUpperCase(),
          photoX + photoW / 2,
          photoY + photoH / 2
        );
      }
      ctx.restore();

      drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 30);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 6;
      ctx.stroke();

      // QR Code Card (Right)
      const qrBoxSize = 188;
      const qrBoxX = CARD_W - 44 - qrBoxSize;
      const qrBoxY = 178;
      ctx.save();
      ctx.shadowColor = 'rgba(15, 23, 42, 0.08)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 4;
      drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 26);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.restore();
      drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 26);
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.stroke();

      if (qrImg) {
        ctx.drawImage(qrImg, qrBoxX + 14, qrBoxY + 14, qrBoxSize - 28, qrBoxSize - 28);
        // Tiny centered brand emblem inside QR (safe due to errorCorrectionLevel: 'H')
        if (emblemImg) {
          const eSize = 38;
          const ex = qrBoxX + (qrBoxSize - eSize) / 2;
          const ey = qrBoxY + (qrBoxSize - eSize) / 2;
          drawRoundedRect(ctx, ex - 3, ey - 3, eSize + 6, eSize + 6, 8);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.drawImage(emblemImg, ex, ey, eSize, eSize);
        }
      }

      ctx.fillStyle = '#334155';
      ctx.font = '700 22px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('Scan & Verify', qrBoxX + qrBoxSize / 2, qrBoxY + qrBoxSize + 14);

      // Player Name + Verified Badge (Center)
      const infoX = photoX + photoW + 36;
      const nameMaxW = qrBoxX - infoX - (isVerifiedBadge ? 64 : 20);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      const nameFit = fitFontText(ctx, player.fullName || 'Player', Math.max(220, nameMaxW), '800', 50, 32);
      ctx.fillStyle = NAVY_DARK;
      ctx.fillText(nameFit.text, infoX, 258);
      if (isVerifiedBadge) {
        const nw = ctx.measureText(nameFit.text).width;
        drawVerifiedOrangeBadge(ctx, infoX + nw + 32, 241, 22);
      }

      // Player ID Peach Pill
      const idLabel = `Player ID: ${player.uniquePlayerId || 'PENDING'}`;
      ctx.font = '700 26px Inter, system-ui, sans-serif';
      const idTextW = ctx.measureText(idLabel).width;
      const idPillW = Math.min(idTextW + 84, qrBoxX - infoX - 18);
      const idPillH = 54;
      const idPillY = 286;
      drawRoundedRect(ctx, infoX, idPillY, idPillW, idPillH, 27);
      ctx.fillStyle = ORANGE_SOFT;
      ctx.fill();
      drawUserIcon(ctx, infoX + 34, idPillY + idPillH / 2, 26, ORANGE);
      ctx.fillStyle = NAVY_DARK;
      ctx.textBaseline = 'middle';
      ctx.font = '700 25px Inter, system-ui, sans-serif';
      ctx.fillText(idLabel, infoX + 60, idPillY + idPillH / 2 + 1);

      // 3-Column Meta Row (DOB / Gender / Location)
      const dobLabel = ownerDateOfBirth ? 'DOB' : 'Age';
      const dobValue = ownerDateOfBirth
        ? formatDateShort(ownerDateOfBirth)
        : player.ageYears
          ? `${player.ageYears} yrs`
          : player.isMinor
            ? 'Minor'
            : 'Senior';
      const genderValue = player.gender || '—';
      const locationValue =
        player.privacySettings.showCity && (player.city || player.country)
          ? [player.city, player.country || 'India'].filter(Boolean).join(', ')
          : player.country || 'India';

      const metaY = 446;
      const metaRight = CARD_W - 44;
      const metaTotalW = metaRight - infoX;
      const col1X = infoX;
      const col2X = infoX + metaTotalW * 0.34;
      const col3X = infoX + metaTotalW * 0.62;

      // Dividers
      ctx.strokeStyle = BORDER;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(col2X - 24, metaY - 26);
      ctx.lineTo(col2X - 24, metaY + 34);
      ctx.moveTo(col3X - 24, metaY - 26);
      ctx.lineTo(col3X - 24, metaY + 34);
      ctx.stroke();

      // Col 1: DOB / Age
      drawCalendarIcon(ctx, col1X + 4, metaY - 18, 34, ORANGE);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = SLATE;
      ctx.font = '600 21px Inter, system-ui, sans-serif';
      ctx.fillText(dobLabel, col1X + 52, metaY - 4);
      const dobFit = fitFontText(ctx, dobValue, col2X - col1X - 88, '800', 25, 19);
      ctx.fillStyle = NAVY_DARK;
      ctx.fillText(dobFit.text, col1X + 52, metaY + 28);

      // Col 2: Gender
      drawGenderIcon(ctx, col2X + 16, metaY + 2, 36, ORANGE, genderValue);
      ctx.fillStyle = SLATE;
      ctx.font = '600 21px Inter, system-ui, sans-serif';
      ctx.fillText('Gender', col2X + 48, metaY - 4);
      const gFit = fitFontText(ctx, genderValue, col3X - col2X - 84, '800', 25, 19);
      ctx.fillStyle = NAVY_DARK;
      ctx.fillText(gFit.text, col2X + 48, metaY + 28);

      // Col 3: Location
      drawPinIcon(ctx, col3X + 16, metaY + 2, 36, ORANGE);
      ctx.fillStyle = SLATE;
      ctx.font = '600 21px Inter, system-ui, sans-serif';
      ctx.fillText('Location', col3X + 48, metaY - 4);
      const locFit = fitFontText(ctx, locationValue, metaRight - (col3X + 48) - 4, '800', 25, 19);
      ctx.fillStyle = NAVY_DARK;
      ctx.fillText(locFit.text, col3X + 48, metaY + 28);

      // MIDDLE CARD #1: Primary Sport | Jersey No. | Position
      const card1X = 36;
      const card1Y = 562;
      const card1W = CARD_W - 72;
      const card1H = 148;
      ctx.save();
      ctx.shadowColor = 'rgba(15, 23, 42, 0.045)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 4;
      drawRoundedRect(ctx, card1X, card1Y, card1W, card1H, 26);
      ctx.fillStyle = 'rgba(255,255,255,0.96)';
      ctx.fill();
      ctx.restore();
      drawRoundedRect(ctx, card1X, card1Y, card1W, card1H, 26);
      ctx.strokeStyle = BORDER;
      ctx.lineWidth = 2;
      ctx.stroke();

      const c1Div1 = card1X + card1W * 0.37;
      const c1Div2 = card1X + card1W * 0.67;
      ctx.strokeStyle = BORDER;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(c1Div1, card1Y + 28);
      ctx.lineTo(c1Div1, card1Y + card1H - 28);
      ctx.moveTo(c1Div2, card1Y + 28);
      ctx.lineTo(c1Div2, card1Y + card1H - 28);
      ctx.stroke();

      // Primary Sport
      const spCircleX = card1X + 86;
      const midY1 = card1Y + card1H / 2;
      drawOrangeCircleIcon(ctx, spCircleX, midY1, 44);
      drawSportBallIcon(ctx, spCircleX, midY1, 22, primarySportName);
      ctx.fillStyle = SLATE;
      ctx.font = '600 22px Inter, system-ui, sans-serif';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('Primary Sport', spCircleX + 64, midY1 - 16);

      const spFit = fitFontText(ctx, primarySportName, c1Div1 - (spCircleX + 94), '800', 29, 20);
      const spPillW = ctx.measureText(spFit.text).width + 52;
      drawRoundedRect(ctx, spCircleX + 58, midY1 - 2, Math.min(spPillW, c1Div1 - (spCircleX + 76)), 48, 24);
      ctx.fillStyle = ORANGE_PILL;
      ctx.fill();
      ctx.fillStyle = NAVY_DARK;
      ctx.textBaseline = 'middle';
      ctx.fillText(spFit.text, spCircleX + 84, midY1 + 22);

      // Jersey No.
      const jrCircleX = c1Div1 + 80;
      drawOrangeCircleIcon(ctx, jrCircleX, midY1, 44);
      drawJerseyIcon(ctx, jrCircleX, midY1, 40);
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = SLATE;
      ctx.font = '600 22px Inter, system-ui, sans-serif';
      ctx.fillText('Jersey No.', jrCircleX + 64, midY1 - 10);
      ctx.fillStyle = NAVY_DARK;
      ctx.font = '800 32px Inter, system-ui, sans-serif';
      ctx.fillText(jerseyNo || '—', jrCircleX + 64, midY1 + 30);

      // Position / Role
      const posCircleX = c1Div2 + 78;
      drawOrangeCircleIcon(ctx, posCircleX, midY1, 44);
      drawCleatIcon(ctx, posCircleX, midY1, 42);
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = SLATE;
      ctx.font = '600 22px Inter, system-ui, sans-serif';
      const posLabel =
        activeSportObj?.playingPosition ? 'Position' : activeSportObj?.playingRole ? 'Role' : 'Position';
      ctx.fillText(posLabel, posCircleX + 64, midY1 - 10);
      const posFit = fitFontText(
        ctx,
        positionText || '—',
        card1X + card1W - (posCircleX + 76),
        '800',
        30,
        20
      );
      ctx.fillStyle = NAVY_DARK;
      ctx.fillText(posFit.text, posCircleX + 64, midY1 + 30);

      // Athlete Watermark (bottom right above footer) — matches selected sport(s)
      const watermarkSports =
        selectedSport === 'OVERALL'
          ? player.sports.map((s) => s.sportName).filter(Boolean)
          : [primarySportName];
      drawAthleteWatermark(ctx, CARD_W - 165, 816, watermarkSports);

      // MIDDLE CARD #2: Height/Batting | Weight/Achievements | Playing Since/Member Since
      const card2X = 36;
      const card2Y = 746;
      const card2W = 876;
      const card2H = 122;
      ctx.save();
      ctx.shadowColor = 'rgba(15, 23, 42, 0.045)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 4;
      drawRoundedRect(ctx, card2X, card2Y, card2W, card2H, 24);
      ctx.fillStyle = 'rgba(255,255,255,0.96)';
      ctx.fill();
      ctx.restore();
      drawRoundedRect(ctx, card2X, card2Y, card2W, card2H, 24);
      ctx.strokeStyle = BORDER;
      ctx.lineWidth = 2;
      ctx.stroke();

      const attrs = [attr1, attr2, attr3];
      const cellW = card2W / 3;
      ctx.strokeStyle = BORDER;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(card2X + cellW, card2Y + 24);
      ctx.lineTo(card2X + cellW, card2Y + card2H - 24);
      ctx.moveTo(card2X + cellW * 2, card2Y + 24);
      ctx.lineTo(card2X + cellW * 2, card2Y + card2H - 24);
      ctx.stroke();

      attrs.forEach((attr, idx) => {
        const cx = card2X + cellW * idx;
        const midY = card2Y + card2H / 2;
        if (attr.icon === 'height') {
          drawVerticalArrowIcon(ctx, cx + 56, midY, 42);
        } else if (attr.icon === 'weight') {
          drawScaleWeightIcon(ctx, cx + 36, midY - 21, 42);
        } else {
          drawCalendarIcon(ctx, cx + 36, midY - 21, 42, ORANGE);
        }
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = SLATE;
        ctx.font = '600 21px Inter, system-ui, sans-serif';
        ctx.fillText(attr.label, cx + 96, midY - 8);
        const valFit = fitFontText(ctx, attr.value, cellW - 110, '800', 28, 19);
        ctx.fillStyle = NAVY_DARK;
        ctx.fillText(valFit.text, cx + 96, midY + 28);
      });

      // FOOTER: Verified Player Shield + Issued On Date
      drawGreenShieldIcon(ctx, 74, 948, 56, isVerifiedBadge ? GREEN : '#64748B', isVerifiedBadge);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = NAVY_DARK;
      ctx.font = '800 30px Inter, system-ui, sans-serif';
      ctx.fillText(isVerifiedBadge ? 'Verified Player' : 'Active Player ID', 124, 944);
      ctx.fillStyle = SLATE;
      ctx.font = '600 22px Inter, system-ui, sans-serif';
      ctx.fillText(
        isVerifiedBadge
          ? 'This player is registered and verified on MaidanLive.'
          : 'This player is registered on MaidanLive.',
        124,
        980
      );

      if (issuedFormatted) {
        ctx.textAlign = 'right';
        ctx.fillStyle = '#334155';
        ctx.font = '700 23px Inter, system-ui, sans-serif';
        ctx.fillText(`Issued On: ${issuedFormatted}`, CARD_W - 44, 976);
      }

      // BOTTOM WAVES (Orange sweeping wave + Navy bottom-right corner accent)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, CARD_H - 96);
      ctx.bezierCurveTo(190, CARD_H - 18, 420, CARD_H + 10, 620, CARD_H - 22);
      ctx.bezierCurveTo(860, CARD_H - 60, 1060, CARD_H - 86, CARD_W, CARD_H - 122);
      ctx.lineTo(CARD_W, CARD_H);
      ctx.lineTo(0, CARD_H);
      ctx.closePath();
      ctx.fillStyle = ORANGE;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(580, CARD_H);
      ctx.bezierCurveTo(790, CARD_H - 18, 1010, CARD_H - 40, CARD_W, CARD_H - 72);
      ctx.lineTo(CARD_W, CARD_H);
      ctx.closePath();
      ctx.fillStyle = NAVY;
      ctx.fill();
      ctx.restore();

      ctx.restore(); // End card rounded clip

      // Subtle outer card border stroke (warm orange at bottom/top corners)
      const borderGrad = ctx.createLinearGradient(0, 0, 0, CARD_H);
      borderGrad.addColorStop(0, 'rgba(255, 107, 0, 0.45)');
      borderGrad.addColorStop(0.5, 'rgba(203, 213, 225, 0.85)');
      borderGrad.addColorStop(1, 'rgba(255, 107, 0, 0.65)');
      drawRoundedRect(ctx, 3, 3, CARD_W - 6, CARD_H - 6, 42);
      ctx.strokeStyle = borderGrad;
      ctx.lineWidth = 4;
      ctx.stroke();

      if (!cancelled) setRendering(false);
    };

    void renderCard();
    return () => {
      cancelled = true;
    };
  }, [open, player, selectedSport, qrDataUrl, shareUrl, ownerDateOfBirth]);

  if (!player) return null;

  const handleDownload = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    await saveBase64OrDataUrl({
      dataUrlOrBase64: canvas.toDataURL('image/png'),
      fileName: `MaidanLive-${player.uniquePlayerId || player.id}-${selectedSport}.png`,
      mimeType: 'image/png',
    }).catch(() => {});
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleWhatsAppShare = () => {
    const text = `Check out ${player.fullName}'s Official Verified MaidanLive Player ID (${
      player.uniquePlayerId || ''
    }): ${shareUrl}`;
    void openExternalUrl(`https://wa.me/?text=${encodeURIComponent(text)}`);
  };

  const handleNativeShare = async () => {
    const canvas = canvasRef.current;
    let files: File[] | undefined;
    if (canvas) {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (blob) {
        files = [
          new File(
            [blob],
            `MaidanLive-${player.uniquePlayerId || 'PlayerCard'}.png`,
            { type: 'image/png' }
          ),
        ];
      }
    }
    const outcome = await shareNativeOrWeb({
      title: `${player.fullName} — MaidanLive Player ID`,
      text: player.hasVerificationBadge
        ? `Verified Player Profile (${player.uniquePlayerId || ''})`
        : `MaidanLive Player ID (${player.uniquePlayerId || ''})`,
      url: shareUrl,
      files,
    });
    if (outcome === 'copied') {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isHi ? 'आधिकारिक प्लेयर ID कार्ड शेयर करें' : 'Share Official Player ID Card'}
      subtitle={
        isHi
          ? 'स्कैन करने योग्य QR सत्यापन और सुरक्षित गोपनीयता के साथ खेल-आधारित कार्ड'
          : 'Official MaidanLive Player ID card with scannable QR verification'
      }
      maxWidthClass="max-w-4xl"
    >
      <div className="space-y-5">
        {/* Sport Edition Selector */}
        {sportTabs.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            {sportTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                aria-pressed={selectedSport === tab}
                onClick={() => setSelectedSport(tab)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                  selectedSport === tab
                    ? 'bg-[#EA580C] text-white border-[#EA580C]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {tab === 'OVERALL'
                  ? isHi
                    ? 'समग्र मल्टी-स्पोर्ट ID'
                    : 'Primary ID Card'
                  : isHi
                    ? `${tab} कार्ड`
                    : `${tab} Card`}
              </button>
            ))}
          </div>
        )}

        {/* Canvas Preview + Share Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_250px] gap-5 items-start">
          <div className="bg-slate-100 rounded-2xl p-3 sm:p-4 flex items-center justify-center border border-slate-200">
            <canvas
              ref={canvasRef}
              className="w-full max-w-[540px] h-auto rounded-2xl shadow-lg"
            />
          </div>

          <div className="space-y-4">
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-xs text-emerald-900 space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                {isHi ? 'गोपनीयता सुरक्षित' : 'Privacy Protected'}
              </div>
              <p className="text-emerald-800/90 leading-relaxed">
                {isHi
                  ? 'कार्ड पर केवल आपकी सेव की गई जानकारी और सत्यापित स्टेटस दिखता है। आधार और निजी दस्तावेज़ कभी साझा नहीं होते।'
                  : 'Cards render strictly from saved profile details. Aadhaar and private documents are never exposed.'}
              </p>
            </div>

            {qrDataUrl && (
              <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col items-center text-center gap-2">
                <img
                  src={qrDataUrl}
                  alt={isHi ? 'खिलाड़ी सत्यापन QR कोड' : 'Player verification QR code'}
                  className="w-28 h-28 rounded-lg border border-slate-100"
                />
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                  <QrCode className="w-3.5 h-3.5" />
                  {isHi ? 'सीधा सत्यापन QR' : 'Direct Verification QR'}
                </span>
              </div>
            )}

            <div className="space-y-2">
              <button
                type="button"
                onClick={handleDownload}
                disabled={rendering}
                className="w-full min-h-[42px] px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>{isHi ? 'PNG कार्ड डाउनलोड करें' : 'Download PNG Card'}</span>
              </button>

              <button
                type="button"
                onClick={handleNativeShare}
                className="w-full min-h-[42px] px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Share2 className="w-4 h-4" />
                <span>{isHi ? 'कार्ड शेयर करें' : 'Share Card'}</span>
              </button>

              <button
                type="button"
                onClick={handleWhatsAppShare}
                className="w-full min-h-[40px] px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <span>{isHi ? 'WhatsApp पर शेयर करें' : 'Share on WhatsApp'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className="w-full min-h-[40px] px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                <span>
                  {copied
                    ? isHi
                      ? 'पब्लिक लिंक कॉपी हुआ!'
                      : 'Copied Public Link!'
                    : isHi
                      ? 'पब्लिक प्रोफ़ाइल लिंक कॉपी करें'
                      : 'Copy Public Profile Link'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
