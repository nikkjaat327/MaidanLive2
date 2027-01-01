import { useEffect, useRef, useState } from 'react';
import { Award, Check, Copy, Download, Send, Share2 } from 'lucide-react';
import { TournamentPrizesConfig } from '../../types/index.ts';
import { entityService } from '../../services/entities/entityService.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useCustomerTheme } from '../../context/CustomerThemeContext.tsx';
import {
  saveBase64OrDataUrl,
  shareNativeOrWeb,
} from '../../services/native/fileAndShareService.ts';
import { Modal } from './Modal.tsx';

export type ShareCardPayload =
  | {
      type: 'LIVE_SCORE';
      title: string;
      sport: string;
      tournamentName?: string;
      statusLabel: string;
      teamAName: string;
      teamBName: string;
      teamAScore: string;
      teamBScore: string;
      teamASecondary?: string;
      teamBSecondary?: string;
      teamALogo?: string;
      teamBLogo?: string;
      venueName?: string;
      shareUrl?: string;
    }
  | {
      type: 'UPCOMING_MATCH';
      title: string;
      sport: string;
      tournamentName?: string;
      scheduledText?: string;
      venueName?: string;
      teamAName: string;
      teamBName: string;
      teamALogo?: string;
      teamBLogo?: string;
      shareUrl?: string;
    }
  | {
      type: 'MATCH_RESULT';
      title: string;
      sport: string;
      tournamentName?: string;
      resultText: string;
      winnerName?: string;
      mvpName?: string;
      mvpStatLine?: string;
      teamAName: string;
      teamBName: string;
      teamAScore: string;
      teamBScore: string;
      teamASecondary?: string;
      teamBSecondary?: string;
      teamALogo?: string;
      teamBLogo?: string;
      shareUrl?: string;
    }
  | {
      type: 'REPLAY';
      title: string;
      sport: string;
      tournamentName?: string;
      resultText?: string;
      winnerName?: string;
      teamAName: string;
      teamBName: string;
      teamAScore: string;
      teamBScore: string;
      teamASecondary?: string;
      teamBSecondary?: string;
      teamALogo?: string;
      teamBLogo?: string;
      shareUrl?: string;
    }
  | {
      type: 'TOURNAMENT';
      title: string;
      sport: string;
      format?: string;
      status: string;
      season?: string;
      location?: string;
      datesText?: string;
      prizeMoney?: string;
      prizes?: TournamentPrizesConfig;
      teamCount?: number;
      logoUrl?: string;
      shareUrl?: string;
    }
  | {
      type: 'TEAM';
      teamId?: string;
      teamName: string;
      shortName?: string;
      sport: string;
      city?: string;
      captainName?: string;
      tournamentName?: string;
      teamLogoUrl?: string;
      record?: { played: number; won: number; lost: number; drawn: number };
      players?: Array<{
        name: string;
        role?: string;
        jerseyNumber?: number | null;
        avatarUrl?: string;
      }>;
      shareUrl?: string;
    }
  | {
      type: 'PLAYER_AWARD';
      playerName: string;
      sport: string;
      teamName?: string;
      role?: string;
      jerseyNumber?: number | null;
      avatarUrl?: string;
      mvpAwards?: number;
      stats: Array<{ label: string; value: string | number }>;
      shareUrl?: string;
    };

type CardFormat = 'standard' | 'status_9_16';
type CardThemeId = 'dark_arena' | 'stadium_fire' | 'emerald_turf';

interface CardThemePalette {
  id: CardThemeId;
  labelEn: string;
  labelHi: string;
  swatch: string;
  bg0: string;
  bg1: string;
  bg2: string;
  topGlow: string;
  bottomGlow: string;
  accent: string;
  accentSoft: string;
  frameStroke: string;
}

const CARD_THEMES: Record<CardThemeId, CardThemePalette> = {
  dark_arena: {
    id: 'dark_arena',
    labelEn: 'Dark Arena',
    labelHi: 'डार्क एरीना',
    swatch: '#FF6B00',
    bg0: '#090D16',
    bg1: '#0F172A',
    bg2: '#1E1B2E',
    topGlow: 'rgba(234, 88, 12, 0.32)',
    bottomGlow: 'rgba(16, 185, 129, 0.16)',
    accent: '#EA580C',
    accentSoft: '#F97316',
    frameStroke: 'rgba(255, 255, 255, 0.14)',
  },
  stadium_fire: {
    id: 'stadium_fire',
    labelEn: 'Stadium Fire',
    labelHi: 'स्टेडियम फायर',
    swatch: '#F59E0B',
    bg0: '#160906',
    bg1: '#2A120A',
    bg2: '#111827',
    topGlow: 'rgba(249, 115, 22, 0.38)',
    bottomGlow: 'rgba(245, 158, 11, 0.22)',
    accent: '#F59E0B',
    accentSoft: '#FBBF24',
    frameStroke: 'rgba(251, 191, 36, 0.22)',
  },
  emerald_turf: {
    id: 'emerald_turf',
    labelEn: 'Emerald Turf',
    labelHi: 'एमरल्ड टर्फ़',
    swatch: '#10B981',
    bg0: '#04120D',
    bg1: '#0B241A',
    bg2: '#0F172A',
    topGlow: 'rgba(16, 185, 129, 0.32)',
    bottomGlow: 'rgba(234, 88, 12, 0.18)',
    accent: '#10B981',
    accentSoft: '#34D399',
    frameStroke: 'rgba(52, 211, 153, 0.22)',
  },
};

interface ShareCardModalProps {
  open: boolean;
  onClose: () => void;
  card: ShareCardPayload;
  onSendInChat?: () => void;
  initialFormat?: CardFormat;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 3
): number {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  let line = '';
  let currentY = y;
  let lineCount = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      lineCount += 1;
      if (lineCount >= maxLines) {
        ctx.fillText(`${line}...`, x, currentY);
        return currentY + lineHeight;
      }
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number
) {
  let out = String(text || '');
  if (ctx.measureText(out).width <= maxWidth) {
    ctx.fillText(out, x, y);
    return;
  }
  while (out.length > 1 && ctx.measureText(`${out}...`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  ctx.fillText(`${out}...`, x, y);
}

function wrapChars(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 2
): number {
  const str = String(text || '');
  let line = '';
  let currentY = y;
  let lineCount = 0;

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    const testLine = line + ch;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      lineCount += 1;
      if (lineCount >= maxLines) {
        let trimmed = line;
        while (trimmed.length > 1 && ctx.measureText(`${trimmed}...`).width > maxWidth) {
          trimmed = trimmed.slice(0, -1);
        }
        ctx.fillText(`${trimmed}...`, x, currentY);
        return currentY + lineHeight;
      }
      ctx.fillText(line, x, currentY);
      line = ch;
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

function getInitials(name: string, singleLetter = false): string {
  const clean = String(name || '').trim();
  if (!clean) return singleLetter ? 'P' : 'ML';
  if (singleLetter) {
    return clean.charAt(0).toUpperCase();
  }
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

async function loadImageForCanvas(url?: string): Promise<HTMLImageElement | null> {
  const clean = url?.trim();
  if (!clean) return null;

  return new Promise((resolve) => {
    let settled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';

    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, 3500);

    img.onload = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(img.naturalWidth > 0 ? img : null);
      }
    };

    img.onerror = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(null);
      }
    };

    img.src = clean;
  });
}

function drawCircularAvatar(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  fallbackName: string,
  cx: number,
  cy: number,
  radius: number,
  bgColor = '#1E293B',
  borderColor = 'rgba(255,255,255,0.2)',
  singleLetter = false
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.clip();

  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const scale = Math.max((radius * 2) / img.naturalWidth, (radius * 2) / img.naturalHeight);
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    ctx.drawImage(img, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
  } else {
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `800 ${Math.round(radius * 0.72)}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(getInitials(fallbackName, singleLetter), cx, cy + 1);
  }
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function getCardTitle(card: ShareCardPayload): string {
  switch (card.type) {
    case 'PLAYER_AWARD':
      return card.playerName;
    case 'TEAM':
      return card.teamName;
    default:
      return card.title;
  }
}

function getShareSummaryText(card: ShareCardPayload): string {
  switch (card.type) {
    case 'PLAYER_AWARD':
      return `${card.playerName} (${card.sport}) on MaidanLive`;
    case 'TEAM':
      return `${card.teamName} Squad (${card.sport}) on MaidanLive`;
    case 'TOURNAMENT':
      return `${card.title} (${card.sport}) on MaidanLive`;
    case 'REPLAY':
      return `Watch Replay: ${card.title} — ${card.teamAName} vs ${card.teamBName} on MaidanLive`;
    case 'UPCOMING_MATCH':
      return `Upcoming Match: ${card.teamAName} vs ${card.teamBName} on MaidanLive`;
    default:
      return `${card.title} — ${card.teamAName} vs ${card.teamBName} on MaidanLive`;
  }
}

export function ShareCardModal({
  open,
  onClose,
  card,
  onSendInChat,
  initialFormat = 'standard',
}: ShareCardModalProps) {
  const { language } = useLanguage();
  const { isDarkArena } = useCustomerTheme();
  const isHi = language === 'hi';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cardFormat, setCardFormat] = useState<CardFormat>(initialFormat);
  const [cardTheme, setCardTheme] = useState<CardThemeId>('dark_arena');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [rendering, setRendering] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setCardFormat(initialFormat);
    }
  }, [open, initialFormat]);

  const shareUrl =
    card.shareUrl ||
    (typeof window !== 'undefined' ? window.location.href : 'https://maidanlive.app');

  useEffect(() => {
    if (!open) return;
    let active = true;

    async function renderCard() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      setRendering(true);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Hydrate team squad players + record on-demand if card was opened from Teams listing
      let resolvedTeamPlayers = card.type === 'TEAM' ? card.players || [] : [];
      let resolvedTeamRecord = card.type === 'TEAM' ? card.record : undefined;
      if (card.type === 'TEAM' && card.teamId && resolvedTeamPlayers.length === 0) {
        try {
          const profile = await entityService.getTeamProfile(card.teamId);
          if (!active) return;
          if (Array.isArray(profile.players)) {
            resolvedTeamPlayers = profile.players.map((p) => ({
              name: p.name,
              role: p.role || p.position,
              jerseyNumber: p.jerseyNumber,
              avatarUrl: p.avatarUrl,
            }));
          }
          if (!resolvedTeamRecord && profile.record) {
            resolvedTeamRecord = profile.record;
          }
        } catch {
          // Non-blocking fallback
        }
      }

      // Preload optional remote assets safely (CORS-safe fallback to initials)
      let teamAImg: HTMLImageElement | null = null;
      let teamBImg: HTMLImageElement | null = null;
      let logoImg: HTMLImageElement | null = null;
      let playerImg: HTMLImageElement | null = null;
      let rosterImgs: Array<HTMLImageElement | null> = [];

      if (
        card.type === 'LIVE_SCORE' ||
        card.type === 'UPCOMING_MATCH' ||
        card.type === 'MATCH_RESULT' ||
        card.type === 'REPLAY'
      ) {
        [teamAImg, teamBImg] = await Promise.all([
          loadImageForCanvas(card.teamALogo),
          loadImageForCanvas(card.teamBLogo),
        ]);
      } else if (card.type === 'TOURNAMENT') {
        logoImg = await loadImageForCanvas(card.logoUrl);
      } else if (card.type === 'TEAM') {
        const visiblePlayers = resolvedTeamPlayers.slice(0, 24);
        [logoImg, ...rosterImgs] = await Promise.all([
          loadImageForCanvas(card.teamLogoUrl),
          ...visiblePlayers.map((p) => loadImageForCanvas(p.avatarUrl)),
        ]);
      } else if (card.type === 'PLAYER_AWARD') {
        playerImg = await loadImageForCanvas(card.avatarUrl);
      }

      if (!active) return;

      const isVerticalStatus = cardFormat === 'status_9_16';
      const theme = CARD_THEMES[cardTheme];
      const W = 1080;
      const H = isVerticalStatus ? 1920 : 1350;
      const topShift = isVerticalStatus ? 92 : 0;
      canvas.width = W;
      canvas.height = H;

      // Background gradient driven by selected Status Card theme
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, theme.bg0);
      bgGrad.addColorStop(0.55, theme.bg1);
      bgGrad.addColorStop(1, theme.bg2);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Subtle stadium accent glow
      const glow = ctx.createRadialGradient(W * 0.85, 160 + topShift, 20, W * 0.85, 160 + topShift, 520);
      glow.addColorStop(0, theme.topGlow);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      if (isVerticalStatus) {
        const bottomGlow = ctx.createRadialGradient(W * 0.2, H - 360, 20, W * 0.2, H - 360, 500);
        bottomGlow.addColorStop(0, theme.bottomGlow);
        bottomGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = bottomGlow;
        ctx.fillRect(0, 0, W, H);

        // Top stadium accent bar for 9:16 WhatsApp Status framing
        ctx.fillStyle = theme.accent;
        ctx.fillRect(0, 0, W, 14);
      }

      // Outer border card frame
      ctx.strokeStyle = theme.frameStroke;
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, 48, 48, W - 96, H - 96, 36);
      ctx.stroke();

      // Top Brand Header
      ctx.fillStyle = theme.accent;
      ctx.beginPath();
      ctx.arc(108, 124 + topShift * 0.45, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 40px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('MaidanLive', 138, 138 + topShift * 0.45);

      if (isVerticalStatus) {
        ctx.fillStyle = '#CBD5E1';
        ctx.font = '700 20px system-ui, -apple-system, sans-serif';
        ctx.fillText('WHATSAPP STATUS · LIVE MATCH POSTER', 138, 174 + topShift * 0.45);
      }

      // Card Type Badge
      const badgeLabel =
        card.type === 'LIVE_SCORE'
          ? card.statusLabel.toUpperCase()
          : card.type === 'UPCOMING_MATCH'
            ? 'UPCOMING MATCH'
            : card.type === 'MATCH_RESULT'
              ? 'FINAL RESULT'
              : card.type === 'REPLAY'
                ? 'FULL REPLAY'
                : card.type === 'TOURNAMENT'
                  ? card.status.toUpperCase()
                  : card.type === 'TEAM'
                    ? 'TEAM SQUAD'
                    : 'PLAYER SPOTLIGHT';

      const badgeBg =
        card.type === 'LIVE_SCORE'
          ? '#DC2626'
          : card.type === 'UPCOMING_MATCH'
            ? '#D97706'
            : card.type === 'MATCH_RESULT'
              ? '#059669'
              : card.type === 'REPLAY'
                ? '#2563EB'
                : card.type === 'TOURNAMENT'
                  ? card.status === 'ONGOING'
                    ? '#059669'
                    : '#D97706'
                  : card.type === 'TEAM'
                    ? '#0D9488'
                    : '#EA580C';

      ctx.font = '700 24px system-ui, -apple-system, sans-serif';
      const badgeWidth = Math.max(210, ctx.measureText(badgeLabel).width + 56);
      ctx.fillStyle = badgeBg;
      drawRoundedRect(ctx, W - 96 - badgeWidth, 94, badgeWidth, 58, 14);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.fillText(badgeLabel, W - 96 - badgeWidth / 2, 132);
      ctx.textAlign = 'left';

      // Body by card type
      if (card.type === 'TOURNAMENT') {
        const hasLogo = Boolean(logoImg);
        if (hasLogo && logoImg) {
          drawCircularAvatar(ctx, logoImg, card.title, 152, 268 + topShift, 56, '#1E293B', 'rgba(249,115,22,0.5)');
        }
        const headerX = hasLogo ? 236 : 96;
        const headerW = W - headerX - 96;

        ctx.fillStyle = '#F97316';
        ctx.font = '700 26px system-ui, -apple-system, sans-serif';
        const subMeta = [
          card.sport.toUpperCase(),
          card.format ? card.format.replace(/_/g, ' ') : '',
          card.season || '',
        ]
          .filter(Boolean)
          .join(' · ');
        ctx.fillText(subMeta, headerX, 240 + topShift);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = isVerticalStatus
          ? '800 56px system-ui, -apple-system, sans-serif'
          : '800 50px system-ui, -apple-system, sans-serif';
        const afterTitleY = wrapText(ctx, card.title, headerX, 312 + topShift, headerW, 66, 2);

        // Meta strip (Location / Dates / Teams)
        const metaRowY = Math.max(415 + topShift, afterTitleY + (isVerticalStatus ? 36 : 18));
        const metaItems = [
          card.location ? `Ground: ${card.location}` : '',
          card.datesText ? `Dates: ${card.datesText}` : '',
          typeof card.teamCount === 'number' && card.teamCount > 0 ? `${card.teamCount} Teams` : '',
        ].filter(Boolean);

        if (metaItems.length > 0) {
          ctx.fillStyle = '#CBD5E1';
          ctx.font = '600 26px system-ui, -apple-system, sans-serif';
          wrapText(ctx, metaItems.join('   ·   '), 96, metaRowY, W - 192, 38, 2);
        }

        // Prize Tiers Section
        const prizeStartY = metaItems.length > 0 ? metaRowY + 95 : metaRowY + 25;
        const tiers: Array<{
          rank: string;
          amount: string;
          label: string;
          bg: string;
          border: string;
          accent: string;
        }> = [];
        if (card.prizes?.first && (card.prizes.first.amount?.trim() || card.prizes.first.label?.trim())) {
          tiers.push({
            rank: '1ST PRIZE',
            amount: card.prizes.first.amount?.trim() || '',
            label: card.prizes.first.label?.trim() || 'Champions',
            bg: 'rgba(245, 158, 11, 0.16)',
            border: 'rgba(251, 191, 36, 0.55)',
            accent: '#FCD34D',
          });
        }
        if (card.prizes?.second && (card.prizes.second.amount?.trim() || card.prizes.second.label?.trim())) {
          tiers.push({
            rank: '2ND PRIZE',
            amount: card.prizes.second.amount?.trim() || '',
            label: card.prizes.second.label?.trim() || 'Runners-Up',
            bg: 'rgba(148, 163, 184, 0.16)',
            border: 'rgba(203, 213, 225, 0.4)',
            accent: '#E2E8F0',
          });
        }
        if (card.prizes?.third && (card.prizes.third.amount?.trim() || card.prizes.third.label?.trim())) {
          tiers.push({
            rank: '3RD PRIZE',
            amount: card.prizes.third.amount?.trim() || '',
            label: card.prizes.third.label?.trim() || 'Third Place',
            bg: 'rgba(234, 88, 12, 0.14)',
            border: 'rgba(251, 146, 60, 0.45)',
            accent: '#FDBA74',
          });
        }

        if (tiers.length > 0) {
          ctx.fillStyle = '#94A3B8';
          ctx.font = '700 22px system-ui, -apple-system, sans-serif';
          ctx.fillText('OFFICIAL PRIZES & HONOURS', 96, prizeStartY - 18);

          const tierH = 118;
          tiers.forEach((tier, idx) => {
            const y = prizeStartY + idx * (tierH + 18);
            ctx.fillStyle = tier.bg;
            ctx.strokeStyle = tier.border;
            ctx.lineWidth = 2;
            drawRoundedRect(ctx, 96, y, W - 192, tierH, 22);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = tier.accent;
            ctx.font = '800 24px system-ui, -apple-system, sans-serif';
            ctx.fillText(tier.rank, 132, y + 44);

            ctx.fillStyle = '#F8FAFC';
            ctx.font = '600 28px system-ui, -apple-system, sans-serif';
            ctx.fillText(tier.label.slice(0, 32), 132, y + 86);

            if (tier.amount) {
              ctx.fillStyle = '#FFFFFF';
              ctx.font = '800 40px ui-monospace, SFMono-Regular, monospace';
              ctx.textAlign = 'right';
              ctx.fillText(tier.amount.slice(0, 18), W - 132, y + 72);
              ctx.textAlign = 'left';
            }
          });
        } else if (card.prizeMoney?.trim()) {
          ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
          ctx.lineWidth = 2;
          drawRoundedRect(ctx, 96, prizeStartY, W - 192, 160, 24);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#FCD34D';
          ctx.font = '700 24px system-ui, -apple-system, sans-serif';
          ctx.fillText('TOTAL PRIZE POOL', 136, prizeStartY + 56);

          ctx.fillStyle = '#FFFFFF';
          ctx.font = '800 46px system-ui, -apple-system, sans-serif';
          ctx.fillText(card.prizeMoney.trim().slice(0, 28), 136, prizeStartY + 118);
        }
      } else if (card.type === 'TEAM') {
        drawCircularAvatar(
          ctx,
          logoImg,
          card.teamName,
          154,
          268,
          58,
          '#0F172A',
          'rgba(20, 184, 166, 0.55)'
        );

        ctx.fillStyle = '#2DD4BF';
        ctx.font = '700 26px system-ui, -apple-system, sans-serif';
        const teamMeta = [card.sport.toUpperCase(), card.shortName, card.city].filter(Boolean).join(' · ');
        ctx.fillText(teamMeta, 240, 236);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 50px system-ui, -apple-system, sans-serif';
        const afterTeamY = wrapText(ctx, card.teamName, 240, 304, W - 336, 58, 2);

        const subLine = [
          card.captainName ? `Captain: ${card.captainName}` : '',
          card.tournamentName || '',
        ]
          .filter(Boolean)
          .join('  ·  ');
        if (subLine) {
          ctx.fillStyle = '#94A3B8';
          ctx.font = '600 24px system-ui, -apple-system, sans-serif';
          ctx.fillText(subLine.slice(0, 52), 240, afterTeamY + 6);
        }

        // Optional Record Strip
        let listStartY = Math.max(418, afterTeamY + 54);
        if (resolvedTeamRecord && resolvedTeamRecord.played > 0) {
          const recItems = [
            { label: 'PLAYED', val: resolvedTeamRecord.played },
            { label: 'WON', val: resolvedTeamRecord.won },
            { label: 'LOST', val: resolvedTeamRecord.lost },
            { label: 'DRAW/TIE', val: resolvedTeamRecord.drawn },
          ];
          const pillW = (W - 192 - 36) / 4;
          recItems.forEach((it, idx) => {
            const x = 96 + idx * (pillW + 12);
            ctx.fillStyle = 'rgba(255,255,255,0.06)';
            ctx.strokeStyle = 'rgba(255,255,255,0.12)';
            ctx.lineWidth = 1.5;
            drawRoundedRect(ctx, x, listStartY, pillW, 74, 16);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#94A3B8';
            ctx.font = '700 18px system-ui, -apple-system, sans-serif';
            ctx.fillText(it.label, x + 18, listStartY + 28);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '800 30px ui-monospace, SFMono-Regular, monospace';
            ctx.fillText(String(it.val), x + 18, listStartY + 60);
          });
          listStartY += 106;
        }

        // Squad Roster Grid (adaptive 2 or 3 columns, ZERO PII)
        const roster = resolvedTeamPlayers;
        ctx.fillStyle = '#CBD5E1';
        ctx.font = '700 22px system-ui, -apple-system, sans-serif';
        ctx.fillText(`OFFICIAL SQUAD PLAYERS (${roster.length})`, 96, listStartY);

        const gridTop = listStartY + 22;
        if (roster.length === 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.05)';
          drawRoundedRect(ctx, 96, gridTop, W - 192, 120, 20);
          ctx.fill();
          ctx.fillStyle = '#94A3B8';
          ctx.font = '600 26px system-ui, -apple-system, sans-serif';
          ctx.fillText('Squad players will appear here once published.', 132, gridTop + 68);
        } else {
          const cols = roster.length > 12 ? 3 : 2;
          const colGap = cols === 3 ? 14 : 18;
          const colW = (W - 192 - colGap * (cols - 1)) / cols;
          const rowH = cols === 3 ? 62 : 68;
          const rowGap = 10;
          const maxBottomY = H - 280;
          const maxRows = Math.max(1, Math.floor((maxBottomY - gridTop) / (rowH + rowGap)));
          const visibleRoster = roster.slice(0, maxRows * cols);

          visibleRoster.forEach((pl, idx) => {
            const col = idx % cols;
            const row = Math.floor(idx / cols);
            const x = 96 + col * (colW + colGap);
            const y = gridTop + row * (rowH + rowGap);

            ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
            ctx.lineWidth = 1.5;
            drawRoundedRect(ctx, x, y, colW, rowH, 14);
            ctx.fill();
            ctx.stroke();

            const avatarR = cols === 3 ? 18 : 21;
            const avatarCx = x + avatarR + 12;
            drawCircularAvatar(
              ctx,
              rosterImgs[idx] || null,
              pl.name,
              avatarCx,
              y + rowH / 2,
              avatarR,
              '#1E293B',
              'rgba(255,255,255,0.2)',
              true
            );

            const textX = avatarCx + avatarR + 12;
            const textMaxW = colW - (textX - x) - 10;
            const jerseyTag =
              pl.jerseyNumber !== null && pl.jerseyNumber !== undefined ? `#${pl.jerseyNumber} ` : '';
            ctx.fillStyle = '#FFFFFF';
            ctx.font = `700 ${cols === 3 ? 19 : 22}px system-ui, -apple-system, sans-serif`;
            drawFittedText(ctx, `${jerseyTag}${pl.name}`, textX, y + (pl.role ? 28 : rowH / 2 + 7), textMaxW);

            if (pl.role) {
              ctx.fillStyle = '#94A3B8';
              ctx.font = `500 ${cols === 3 ? 15 : 17}px system-ui, -apple-system, sans-serif`;
              drawFittedText(ctx, pl.role, textX, y + 50, textMaxW);
            }
          });

          if (roster.length > visibleRoster.length) {
            ctx.fillStyle = '#FDBA74';
            ctx.font = '700 20px system-ui, -apple-system, sans-serif';
            ctx.fillText(`+${roster.length - visibleRoster.length} more squad players`, 96, H - 266);
          }
        }
      } else if (
        card.type === 'LIVE_SCORE' ||
        card.type === 'UPCOMING_MATCH' ||
        card.type === 'MATCH_RESULT' ||
        card.type === 'REPLAY'
      ) {
        ctx.fillStyle = '#F97316';
        ctx.font = '700 28px system-ui, -apple-system, sans-serif';
        const subHeader = [card.sport.toUpperCase(), card.tournamentName].filter(Boolean).join(' · ');
        ctx.fillText(subHeader, 96, 240 + topShift);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = isVerticalStatus
          ? '800 58px system-ui, -apple-system, sans-serif'
          : '800 50px system-ui, -apple-system, sans-serif';
        const afterTitleY = wrapText(ctx, card.title, 96, 315 + topShift, W - 192, 68, 2);

        const boxY = Math.max(430 + (isVerticalStatus ? 160 : 0), afterTitleY + (isVerticalStatus ? 80 : 25));
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 2;
        drawRoundedRect(ctx, 96, boxY, W - 192, 420, 28);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.beginPath();
        ctx.moveTo(140, boxY + 210);
        ctx.lineTo(W - 140, boxY + 210);
        ctx.stroke();

        // Team A row
        drawCircularAvatar(ctx, teamAImg, card.teamAName, 174, boxY + 105, 36, '#1E293B');
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 38px system-ui, -apple-system, sans-serif';
        ctx.fillText(card.teamAName.slice(0, 20), 230, boxY + 102);

        if (card.type === 'UPCOMING_MATCH') {
          ctx.fillStyle = '#FDBA74';
          ctx.font = '700 28px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'right';
          ctx.fillText('TEAM A', W - 140, boxY + 114);
          ctx.textAlign = 'left';
        } else {
          if (card.teamASecondary) {
            ctx.fillStyle = '#94A3B8';
            ctx.font = '600 24px system-ui, -apple-system, sans-serif';
            ctx.fillText(card.teamASecondary, 230, boxY + 148);
          }
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '800 66px ui-monospace, SFMono-Regular, monospace';
          ctx.textAlign = 'right';
          ctx.fillText(card.teamAScore || '0', W - 140, boxY + 125);
          ctx.textAlign = 'left';
        }

        // Team B row
        drawCircularAvatar(ctx, teamBImg, card.teamBName, 174, boxY + 315, 36, '#1E293B');
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 38px system-ui, -apple-system, sans-serif';
        ctx.fillText(card.teamBName.slice(0, 20), 230, boxY + 312);

        if (card.type === 'UPCOMING_MATCH') {
          ctx.fillStyle = '#94A3B8';
          ctx.font = '700 28px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'right';
          ctx.fillText('TEAM B', W - 140, boxY + 324);
          ctx.textAlign = 'left';
        } else {
          if (card.teamBSecondary) {
            ctx.fillStyle = '#94A3B8';
            ctx.font = '600 24px system-ui, -apple-system, sans-serif';
            ctx.fillText(card.teamBSecondary, 230, boxY + 358);
          }
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '800 66px ui-monospace, SFMono-Regular, monospace';
          ctx.textAlign = 'right';
          ctx.fillText(card.teamBScore || '0', W - 140, boxY + 335);
          ctx.textAlign = 'left';
        }

        const infoY = boxY + 465;
        if (card.type === 'MATCH_RESULT' || (card.type === 'REPLAY' && card.resultText)) {
          const cardH = card.winnerName || (card.type === 'MATCH_RESULT' && card.mvpName) ? 148 : 124;
          ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
          ctx.strokeStyle = 'rgba(16, 185, 129, 0.5)';
          drawRoundedRect(ctx, 96, infoY, W - 192, cardH, 22);
          ctx.fill();
          ctx.stroke();

          if (card.winnerName) {
            ctx.fillStyle = '#34D399';
            ctx.font = '800 20px system-ui, -apple-system, sans-serif';
            ctx.fillText(`OFFICIAL WINNER · ${card.winnerName.toUpperCase().slice(0, 32)}`, 132, infoY + 40);
          }

          ctx.fillStyle = '#FFFFFF';
          ctx.font = '800 30px system-ui, -apple-system, sans-serif';
          wrapText(
            ctx,
            card.resultText || 'Match Completed',
            132,
            card.winnerName ? infoY + 80 : infoY + 52,
            W - 264,
            38,
            2
          );

          if (card.type === 'MATCH_RESULT' && card.mvpName) {
            ctx.fillStyle = '#FDE68A';
            ctx.font = '700 23px system-ui, -apple-system, sans-serif';
            const mvpLine = card.mvpStatLine
              ? `Player of the Match: ${card.mvpName} · ${card.mvpStatLine}`
              : `Player of the Match: ${card.mvpName}`;
            ctx.fillText(mvpLine.slice(0, 56), 132, infoY + cardH - 22);
          }
        } else if (card.type === 'UPCOMING_MATCH') {
          const scheduleInfo = [card.scheduledText, card.venueName ? `Venue: ${card.venueName}` : '']
            .filter(Boolean)
            .join('  ·  ');
          if (scheduleInfo) {
            ctx.fillStyle = '#CBD5E1';
            ctx.font = '600 26px system-ui, -apple-system, sans-serif';
            wrapText(ctx, scheduleInfo, 96, infoY + 38, W - 192, 38, 2);
          }
        } else if (card.type === 'LIVE_SCORE' && card.venueName) {
          ctx.fillStyle = '#CBD5E1';
          ctx.font = '600 28px system-ui, -apple-system, sans-serif';
          ctx.fillText(`Venue: ${card.venueName}`, 96, infoY + 45);
        }
      } else {
        // PLAYER_AWARD Card (with optional compressed portrait)
        drawCircularAvatar(
          ctx,
          playerImg,
          card.playerName,
          170,
          292,
          74,
          '#1E293B',
          'rgba(249,115,22,0.6)',
          true
        );

        ctx.fillStyle = '#F97316';
        ctx.font = '700 26px system-ui, -apple-system, sans-serif';
        const headerMeta = [
          card.sport.toUpperCase(),
          card.role,
          card.jerseyNumber !== null && card.jerseyNumber !== undefined ? `#${card.jerseyNumber}` : '',
        ]
          .filter(Boolean)
          .join(' · ');
        ctx.fillText(headerMeta, 276, 250);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 56px system-ui, -apple-system, sans-serif';
        const afterNameY = wrapText(ctx, card.playerName, 276, 322, W - 372, 66, 2);

        if (card.teamName) {
          ctx.fillStyle = '#6EE7B7';
          ctx.font = '700 30px system-ui, -apple-system, sans-serif';
          ctx.fillText(card.teamName, 276, afterNameY + 8);
        }

        // Stats Grid
        const gridY = Math.max(460, afterNameY + 70);
        const items = card.stats.slice(0, 4);
        const cardW = (W - 192 - 24) / 2;
        const cardH = 185;
        items.forEach((item, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const x = 96 + col * (cardW + 24);
          const y = gridY + row * (cardH + 24);

          ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
          ctx.lineWidth = 2;
          drawRoundedRect(ctx, x, y, cardW, cardH, 24);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#94A3B8';
          ctx.font = '600 26px system-ui, -apple-system, sans-serif';
          ctx.fillText(item.label.toUpperCase(), x + 32, y + 60);

          ctx.fillStyle = '#FFFFFF';
          ctx.font = '800 64px ui-monospace, SFMono-Regular, monospace';
          ctx.fillText(String(item.value), x + 32, y + 142);
        });

        if (card.mvpAwards && card.mvpAwards > 0) {
          ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
          drawRoundedRect(ctx, 96, gridY + 418, W - 192, 84, 20);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#FCD34D';
          ctx.font = '700 30px system-ui, -apple-system, sans-serif';
          ctx.fillText(
            `${card.mvpAwards}x Official Player of the Match Award${card.mvpAwards === 1 ? '' : 's'}`,
            128,
            gridY + 470
          );
        }
      }

      // Bottom Branded CTA Footer Section (Always prints full web app / entity link)
      const footerY = isVerticalStatus ? H - 300 : H - 252;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, 96, footerY, W - 192, 168, 26);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = theme.accent;
      drawRoundedRect(ctx, 130, footerY + 28, 14, 112, 7);
      ctx.fill();

      const footerTitle =
        card.type === 'TEAM'
          ? `Team Squad & Matches on MaidanLive`
          : 'Watch Live Scores & Video on MaidanLive';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 30px system-ui, -apple-system, sans-serif';
      ctx.fillText(footerTitle, 168, footerY + 54);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 20px system-ui, -apple-system, sans-serif';
      ctx.fillText('Ball-by-ball updates, official scorecards & grassroots broadcasts', 168, footerY + 86);

      ctx.fillStyle = theme.accentSoft;
      ctx.font = '600 18px ui-monospace, SFMono-Regular, monospace';
      wrapChars(ctx, shareUrl, 168, footerY + 120, W - 192 - 92, 24, 2);

      if (active) {
        try {
          setPreviewUrl(canvas.toDataURL('image/png'));
        } catch {
          setPreviewUrl('');
        }
        setRendering(false);
      }
    }

    renderCard().catch(() => {
      if (active) setRendering(false);
    });

    return () => {
      active = false;
    };
  }, [open, card, shareUrl, cardFormat, cardTheme]);

  async function handleDownloadPng() {
    if (!previewUrl) return;
    const fileName = `maidanlive-${card.type.toLowerCase()}${
      cardFormat === 'status_9_16' ? '-status-9x16' : ''
    }.png`;
    try {
      await saveBase64OrDataUrl({
        dataUrlOrBase64: previewUrl,
        fileName,
        mimeType: 'image/png',
      });
    } catch {
      // Non-blocking fallback
    }
  }

  async function handleShareCard() {
    const title = getCardTitle(card);
    const summary = getShareSummaryText(card);
    const textWithLink = `${summary}\n${shareUrl}`;

    let files: File[] | undefined;
    if (previewUrl) {
      try {
        const res = await fetch(previewUrl);
        const blob = await res.blob();
        files = [
          new File([blob], `maidanlive-${card.type.toLowerCase()}.png`, {
            type: 'image/png',
          }),
        ];
      } catch {
        files = undefined;
      }
    }

    const outcome = await shareNativeOrWeb({
      title,
      text: textWithLink,
      url: shareUrl,
      files,
    });
    if (outcome === 'copied') {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  const shareText = getShareSummaryText(card);
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isHi ? 'शेयर करने योग्य स्पोर्ट्स कार्ड' : 'Shareable Sports Card'}
      subtitle={
        isHi
          ? 'व्हाट्सएप स्टेटस, स्टोरी या चैट के लिए HD कार्ड डाउनलोड या शेयर करें।'
          : 'Download or share this MaidanLive card on WhatsApp Status, Stories, or chats.'
      }
      maxWidthClass="max-w-lg"
      zIndexClass="z-[100]"
    >
      <div className="space-y-4">
        <canvas ref={canvasRef} className="hidden" />

        {/* Format Switcher: Standard vs 9:16 WhatsApp Status Poster */}
        <div
          className={`grid grid-cols-2 gap-1.5 p-1 rounded-xl border ${
            isDarkArena
              ? 'bg-[#0B1220] border-white/10'
              : 'bg-slate-100 border-slate-200'
          }`}
        >
          <button
            type="button"
            onClick={() => setCardFormat('standard')}
            aria-pressed={cardFormat === 'standard'}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              cardFormat === 'standard'
                ? isDarkArena
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'bg-slate-900 text-white shadow-xs'
                : isDarkArena
                  ? 'text-slate-300 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {isHi ? 'फीड पोस्ट (4:5)' : 'Feed Post (4:5)'}
          </button>
          <button
            type="button"
            onClick={() => setCardFormat('status_9_16')}
            aria-pressed={cardFormat === 'status_9_16'}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              cardFormat === 'status_9_16'
                ? 'bg-[#FF6B00] text-white shadow-xs'
                : isDarkArena
                  ? 'text-slate-300 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {isHi ? 'व्हाट्सएप स्टेटस (9:16)' : 'WhatsApp Status (9:16)'}
          </button>
        </div>

        {/* Theme Picker: Dark Arena / Stadium Fire / Emerald Turf */}
        <div className="grid grid-cols-3 gap-2">
          {(Object.values(CARD_THEMES) as CardThemePalette[]).map((th) => {
            const active = cardTheme === th.id;
            return (
              <button
                key={th.id}
                type="button"
                onClick={() => setCardTheme(th.id)}
                aria-pressed={active}
                className={`min-h-[38px] px-2.5 py-1.5 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? isDarkArena
                      ? 'bg-[#FF6B00]/15 border-[#FF6B00] text-white'
                      : 'bg-slate-900 border-slate-900 text-white'
                    : isDarkArena
                      ? 'bg-[#121927] border-white/10 text-slate-300 hover:border-white/25'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: th.swatch }}
                />
                <span>{isHi ? th.labelHi : th.labelEn}</span>
              </button>
            );
          })}
        </div>

        <div className="bg-slate-950 rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center min-h-[280px] p-2">
          {rendering || !previewUrl ? (
            <div className="py-16 text-xs text-slate-400 inline-flex items-center gap-2">
              <Award className="w-4 h-4 text-orange-400" />
              <span>{isHi ? 'HD स्पोर्ट्स कार्ड बन रहा है...' : 'Generating HD sports card...'}</span>
            </div>
          ) : (
            <img
              src={previewUrl}
              alt="MaidanLive Share Card"
              className={`object-contain mx-auto transition-opacity duration-200 ${
                cardFormat === 'status_9_16'
                  ? 'aspect-[9/16] max-h-[52vh] w-auto rounded-lg'
                  : 'w-full max-h-[440px] rounded-md'
              }`}
            />
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={!previewUrl}
            onClick={handleDownloadPng}
            className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-50 cursor-pointer transition-colors ${
              isDarkArena
                ? 'bg-white text-slate-950 hover:bg-slate-100'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>{isHi ? 'PNG डाउनलोड' : 'Download PNG'}</span>
          </button>

          <button
            type="button"
            onClick={handleShareCard}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold hover:bg-[#EA580C] cursor-pointer transition-colors"
          >
            <Share2 className="w-4 h-4" />
            <span>
              {cardFormat === 'status_9_16'
                ? isHi
                  ? 'स्टेटस शेयर करें'
                  : 'Share Status'
                : isHi
                  ? 'इमेज शेयर करें'
                  : 'Share Image'}
            </span>
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition-colors"
          >
            <span>{isHi ? 'व्हाट्सएप लिंक' : 'WhatsApp Link'}</span>
          </a>

          <button
            type="button"
            onClick={handleCopy}
            className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
              isDarkArena
                ? 'bg-[#121927] border-white/15 text-slate-200 hover:bg-white/10'
                : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
            <span>
              {copied
                ? isHi
                  ? 'लिंक कॉपी हुआ'
                  : 'Link Copied'
                : isHi
                  ? 'लिंक कॉपी करें'
                  : 'Copy Link'}
            </span>
          </button>

          {onSendInChat && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onSendInChat();
              }}
              className={`col-span-2 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                isDarkArena
                  ? 'bg-[#FF6B00]/15 border-[#FF6B00]/35 text-[#FDBA74] hover:bg-[#FF6B00]/25'
                  : 'bg-orange-50 border-orange-200 text-[#EA580C] hover:bg-orange-100'
              }`}
            >
              <Send className="w-4 h-4" />
              <span>{isHi ? 'सीधे चैट / ग्रुप में भेजें' : 'Forward Directly in Chat'}</span>
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
