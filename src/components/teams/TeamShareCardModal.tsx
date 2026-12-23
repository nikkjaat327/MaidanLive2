import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Loader2, Share2, Shield, Users } from 'lucide-react';
import { Modal } from '../common/Modal.tsx';
import { saveBase64OrDataUrl, shareNativeOrWeb } from '../../services/native/fileAndShareService.ts';
import { buildTeamUrl } from '../../utils/shareUrl.ts';

export type ShareCardMode = 'squad' | 'lineup';

export interface ShareCardPlayer {
  id: string;
  name: string;
  position?: string;
  jerseyNumber?: number | null;
  avatarUrl?: string;
  isCaptain?: boolean;
  isKeeper?: boolean;
}

interface TeamShareCardModalProps {
  open: boolean;
  onClose: () => void;
  initialMode: ShareCardMode;
  teamId: string;
  teamName: string;
  shortName?: string;
  sportType: string;
  city?: string;
  captainName?: string;
  teamLogoUrl?: string;
  formationLabel?: string;
  squadPlayers: ShareCardPlayer[];
  lineupPlayers: ShareCardPlayer[];
}

const AVATAR_PALETTE = [
  '#EA580C',
  '#0284C7',
  '#059669',
  '#7C3AED',
  '#DC2626',
  '#0D9488',
  '#D97706',
  '#4F46E5',
];

function getInitialColor(name: string): string {
  const s = (name || 'P').trim();
  let hash = 0;
  for (let i = 0; i < s.length; i += 1) {
    hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}

function getInitialLetter(name: string): string {
  const ch = (name || '').trim().charAt(0);
  return ch ? ch.toUpperCase() : 'P';
}

function roundRect(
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
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function loadSafeImage(url?: string): Promise<HTMLImageElement | null> {
  if (!url || !url.trim()) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    let settled = false;
    const done = (result: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    const timer = window.setTimeout(() => done(null), 4500);
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      window.clearTimeout(timer);
      done(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      done(null);
    };
    try {
      img.src = url;
    } catch {
      window.clearTimeout(timer);
      done(null);
    }
  });
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  const clean = (text || '').trim();
  if (!clean) return '';
  if (ctx.measureText(clean).width <= maxWidth) return clean;
  let out = clean;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

function drawCircleAvatar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  name: string,
  img: HTMLImageElement | null,
  ringColor: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2);
  ctx.fillStyle = ringColor;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - side) / 2;
    const sy = (img.naturalHeight - side) / 2;
    ctx.drawImage(img, sx, sy, side, side, cx - radius, cy - radius, radius * 2, radius * 2);
  } else {
    ctx.fillStyle = getInitialColor(name);
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${Math.round(radius * 0.92)}px Inter, system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(getInitialLetter(name), cx, cy + 1);
  }
  ctx.restore();
}

export function TeamShareCardModal({
  open,
  onClose,
  initialMode,
  teamId,
  teamName,
  shortName,
  sportType,
  city,
  captainName,
  teamLogoUrl,
  formationLabel,
  squadPlayers,
  lineupPlayers,
}: TeamShareCardModalProps) {
  const [mode, setMode] = useState<ShareCardMode>(initialMode);
  const [rendering, setRendering] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setFeedback(null);
      setCopiedLink(false);
    }
  }, [open, initialMode]);

  const activePlayers = useMemo(
    () => (mode === 'lineup' ? lineupPlayers : squadPlayers),
    [mode, lineupPlayers, squadPlayers]
  );

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    async function renderCard() {
      setRendering(true);
      try {
        const W = 1080;
        const padX = 56;
        const cols = 2;
        const gapX = 24;
        const gapY = 18;
        const cardH = 112;
        const cardW = (W - padX * 2 - gapX) / cols;
        const headerH = 290;
        const sectionTop = headerH + 34;
        const rows = Math.max(1, Math.ceil(activePlayers.length / cols));
        const gridH = activePlayers.length > 0 ? rows * cardH + (rows - 1) * gapY : 180;
        const footerH = 104;
        const H = sectionTop + 62 + gridH + footerH;

        const canvas = canvasRef.current || document.createElement('canvas');
        canvasRef.current = canvas;
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Preload team logo + player avatars in parallel safely
        const [logoImg, playerImgs] = await Promise.all([
          loadSafeImage(teamLogoUrl),
          Promise.all(activePlayers.map((p) => loadSafeImage(p.avatarUrl))),
        ]);
        if (cancelled) return;

        // Background gradient (premium dark sports broadcast card)
        const bgGrad = ctx.createLinearGradient(0, 0, W, H);
        bgGrad.addColorStop(0, '#070B14');
        bgGrad.addColorStop(0.5, '#0F172A');
        bgGrad.addColorStop(1, '#090E1A');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);

        // Ambient orange & emerald glow spots
        const glow1 = ctx.createRadialGradient(W * 0.9, 60, 20, W * 0.9, 60, 420);
        glow1.addColorStop(0, 'rgba(255, 107, 0, 0.28)');
        glow1.addColorStop(1, 'rgba(255, 107, 0, 0)');
        ctx.fillStyle = glow1;
        ctx.fillRect(0, 0, W, 500);

        const glow2 = ctx.createRadialGradient(100, H - 80, 20, 100, H - 80, 420);
        glow2.addColorStop(
          0,
          mode === 'lineup' ? 'rgba(16, 185, 129, 0.20)' : 'rgba(56, 189, 248, 0.16)'
        );
        glow2.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = glow2;
        ctx.fillRect(0, H - 520, W, 520);

        // Outer frame border
        roundRect(ctx, 24, 24, W - 48, H - 48, 30);
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Top accent stripe
        const stripeGrad = ctx.createLinearGradient(24, 24, W - 24, 24);
        stripeGrad.addColorStop(0, '#FF6B00');
        stripeGrad.addColorStop(0.6, '#F59E0B');
        stripeGrad.addColorStop(1, mode === 'lineup' ? '#10B981' : '#38BDF8');
        ctx.save();
        roundRect(ctx, 24, 24, W - 48, 10, 5);
        ctx.fillStyle = stripeGrad;
        ctx.fill();
        ctx.restore();

        // Brand mark top-right
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FF6B00';
        ctx.font = '800 22px Inter, system-ui, -apple-system, sans-serif';
        ctx.fillText('MAIDANLIVE', W - padX, 78);
        ctx.fillStyle = 'rgba(255,255,255,0.48)';
        ctx.font = '600 15px Inter, system-ui, -apple-system, sans-serif';
        ctx.fillText(mode === 'lineup' ? 'MATCHDAY LINEUP CARD' : 'OFFICIAL SQUAD CARD', W - padX, 104);

        // Team badge/logo
        drawCircleAvatar(
          ctx,
          padX + 64,
          172,
          60,
          teamName,
          logoImg,
          'rgba(255,107,0,0.65)'
        );

        // Team sport chip
        ctx.textAlign = 'left';
        const chipText = `${sportType.toUpperCase()}${shortName ? ` · ${shortName.toUpperCase()}` : ''}`;
        ctx.font = '800 16px Inter, system-ui, -apple-system, sans-serif';
        const chipW = Math.min(460, ctx.measureText(chipText).width + 32);
        roundRect(ctx, padX + 150, 104, chipW, 34, 17);
        ctx.fillStyle = 'rgba(255,107,0,0.18)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,107,0,0.45)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#FDBA74';
        ctx.textBaseline = 'middle';
        ctx.fillText(truncateText(ctx, chipText, chipW - 24), padX + 166, 121);

        // Team name
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 48px Inter, system-ui, -apple-system, sans-serif';
        ctx.fillText(truncateText(ctx, teamName, W - padX * 2 - 160), padX + 150, 178);

        // Team meta details line
        const metaParts = [
          city ? city : '',
          captainName ? `Capt: ${captainName}` : '',
          mode === 'lineup'
            ? `${formationLabel || 'Starting Lineup'} · ${activePlayers.length} Players`
            : `Full Squad · ${activePlayers.length} Players`,
        ].filter(Boolean);
        ctx.fillStyle = 'rgba(226,232,240,0.82)';
        ctx.font = '600 20px Inter, system-ui, -apple-system, sans-serif';
        ctx.fillText(truncateText(ctx, metaParts.join('  •  '), W - padX * 2 - 160), padX + 150, 224);

        // Divider
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(padX, headerH);
        ctx.lineTo(W - padX, headerH);
        ctx.stroke();

        // Section heading bar
        ctx.textAlign = 'left';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 26px Inter, system-ui, -apple-system, sans-serif';
        ctx.fillText(
          mode === 'lineup'
            ? `${formationLabel || 'Starting Lineup'} (${activePlayers.length})`
            : `Full Squad Roster (${activePlayers.length})`,
          padX,
          sectionTop + 20
        );

        ctx.textAlign = 'right';
        ctx.fillStyle = mode === 'lineup' ? '#6EE7B7' : '#7DD3FC';
        ctx.font = '700 18px Inter, system-ui, -apple-system, sans-serif';
        ctx.fillText(
          mode === 'lineup' ? 'PLAYING XI / STARTING LINEUP' : 'ALL SQUAD MEMBERS',
          W - padX,
          sectionTop + 20
        );

        const gridTop = sectionTop + 62;
        if (activePlayers.length === 0) {
          roundRect(ctx, padX, gridTop, W - padX * 2, 160, 22);
          ctx.fillStyle = 'rgba(255,255,255,0.04)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.12)';
          ctx.stroke();
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(226,232,240,0.68)';
          ctx.font = '600 22px Inter, system-ui, -apple-system, sans-serif';
          ctx.fillText(
            mode === 'lineup'
              ? 'No lineup players assigned yet.'
              : 'No squad players added yet.',
            W / 2,
            gridTop + 82
          );
        } else {
          activePlayers.forEach((p, idx) => {
            const col = idx % cols;
            const row = Math.floor(idx / cols);
            const x = padX + col * (cardW + gapX);
            const y = gridTop + row * (cardH + gapY);

            // Card container
            roundRect(ctx, x, y, cardW, cardH, 20);
            ctx.fillStyle = p.isCaptain ? 'rgba(245, 158, 11, 0.12)' : 'rgba(255, 255, 255, 0.055)';
            ctx.fill();
            ctx.strokeStyle = p.isCaptain
              ? 'rgba(251, 191, 36, 0.45)'
              : 'rgba(255, 255, 255, 0.10)';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            // Avatar (or crisp first-letter circle)
            drawCircleAvatar(
              ctx,
              x + 52,
              y + cardH / 2,
              34,
              p.name,
              playerImgs[idx],
              p.isCaptain
                ? 'rgba(251,191,36,0.85)'
                : p.isKeeper
                  ? 'rgba(56,189,248,0.8)'
                  : 'rgba(255,255,255,0.22)'
            );

            // Jersey pill top-right
            const hasJersey = p.jerseyNumber !== null && p.jerseyNumber !== undefined;
            if (hasJersey) {
              const jText = `#${p.jerseyNumber}`;
              ctx.font = '800 18px ui-monospace, SFMono-Regular, Menlo, monospace';
              const jw = Math.max(54, ctx.measureText(jText).width + 20);
              const jx = x + cardW - jw - 16;
              const jy = y + 18;
              roundRect(ctx, jx, jy, jw, 30, 10);
              ctx.fillStyle = 'rgba(255,107,0,0.20)';
              ctx.fill();
              ctx.strokeStyle = 'rgba(255,107,0,0.45)';
              ctx.lineWidth = 1;
              ctx.stroke();
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillStyle = '#FED7AA';
              ctx.fillText(jText, jx + jw / 2, jy + 15);
            }

            // Player name & badges
            const textStartX = x + 102;
            const rightReserve = hasJersey ? 94 : 20;
            const maxNameW = cardW - 102 - rightReserve;

            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '800 24px Inter, system-ui, -apple-system, sans-serif';
            const displayName = truncateText(ctx, p.name, maxNameW);
            ctx.fillText(displayName, textStartX, y + 40);

            // Position & role badge row
            const posLabel = (p.position || '').trim() || sportType;
            ctx.fillStyle = 'rgba(203,213,225,0.82)';
            ctx.font = '600 18px Inter, system-ui, -apple-system, sans-serif';
            ctx.fillText(
              truncateText(ctx, posLabel, cardW - 102 - 86),
              textStartX,
              y + 74
            );

            if (p.isCaptain || p.isKeeper) {
              const badgeTxt = p.isCaptain ? 'C' : 'WK/GK';
              ctx.font = '800 13px Inter, system-ui, -apple-system, sans-serif';
              const bw = p.isCaptain ? 28 : 54;
              const bx = x + cardW - bw - 16;
              const by = y + cardH - 38;
              roundRect(ctx, bx, by, bw, 22, 6);
              ctx.fillStyle = p.isCaptain ? '#F59E0B' : '#0284C7';
              ctx.fill();
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillStyle = '#FFFFFF';
              ctx.fillText(badgeTxt, bx + bw / 2, by + 11);
            }
          });
        }

        // Footer bar
        const footY = H - footerH;
        ctx.strokeStyle = 'rgba(255,255,255,0.10)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(padX, footY + 14);
        ctx.lineTo(W - padX, footY + 14);
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(226,232,240,0.68)';
        ctx.font = '600 17px Inter, system-ui, -apple-system, sans-serif';
        ctx.fillText(`Shared via MaidanLive · ${teamName}`, padX, footY + 52);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#FF6B00';
        ctx.font = '700 16px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText(buildTeamUrl(teamId).replace(/^https?:\/\//, ''), W - padX, footY + 52);

        const dataUrl = canvas.toDataURL('image/png');
        if (!cancelled) {
          setPreviewUrl(dataUrl);
        }
      } catch (err) {
        console.warn('[TeamShareCardModal] Canvas render failed:', err);
      } finally {
        if (!cancelled) setRendering(false);
      }
    }

    void renderCard();
    return () => {
      cancelled = true;
    };
  }, [
    open,
    mode,
    teamId,
    teamName,
    shortName,
    sportType,
    city,
    captainName,
    teamLogoUrl,
    formationLabel,
    activePlayers,
  ]);

  const fileSlug = `${teamName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'team'}-${mode === 'lineup' ? 'lineup' : 'squad'}.png`;

  async function handleDownloadPng() {
    if (!previewUrl) return;
    try {
      await saveBase64OrDataUrl({
        dataUrlOrBase64: previewUrl,
        fileName: fileSlug,
        mimeType: 'image/png',
      });
      setFeedback('Card image saved!');
      setTimeout(() => setFeedback(null), 2200);
    } catch {
      const a = document.createElement('a');
      a.href = previewUrl;
      a.download = fileSlug;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setFeedback('Card downloaded!');
      setTimeout(() => setFeedback(null), 2200);
    }
  }

  async function handleShareCard() {
    const shareUrl = buildTeamUrl(teamId);
    const title = `${teamName} — ${mode === 'lineup' ? formationLabel || 'Starting Lineup' : 'Full Squad'}`;
    let fileToShare: File | undefined;
    if (previewUrl) {
      try {
        const resp = await fetch(previewUrl);
        const blob = await resp.blob();
        fileToShare = new File([blob], fileSlug, { type: 'image/png' });
      } catch {
        fileToShare = undefined;
      }
    }

    const lines = activePlayers.map((p, i) => {
      const jersey = p.jerseyNumber != null ? ` #${p.jerseyNumber}` : '';
      const pos = p.position ? ` — ${p.position}` : '';
      const badge = p.isCaptain ? ' (C)' : p.isKeeper ? ' (WK/GK)' : '';
      return `${i + 1}. ${p.name}${jersey}${badge}${pos}`;
    });
    const outcome = await shareNativeOrWeb({
      title,
      text: [title, lines.join('\n'), '', shareUrl].join('\n'),
      url: shareUrl,
      ...(fileToShare ? { files: [fileToShare] } : {}),
    });
    if (outcome !== 'cancelled') {
      setFeedback(outcome === 'copied' ? 'Link copied to clipboard!' : 'Share sheet opened!');
      setTimeout(() => setFeedback(null), 2200);
    }
  }

  async function handleCopyLink() {
    const url = buildTeamUrl(teamId);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setFeedback('Unable to copy link');
      setTimeout(() => setFeedback(null), 2000);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'lineup' ? 'Share Starting Lineup Card' : 'Share Full Squad Card'}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200">
          <button
            type="button"
            onClick={() => setMode('squad')}
            className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition ${
              mode === 'squad'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Full Squad ({squadPlayers.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('lineup')}
            className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition ${
              mode === 'lineup'
                ? 'bg-[#EA580C] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Lineup Only ({lineupPlayers.length})</span>
          </button>
        </div>

        {/* Live Rendered Preview */}
        <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 min-h-[240px] flex items-center justify-center">
          {rendering && !previewUrl && (
            <div className="flex flex-col items-center gap-2 text-slate-300 py-14">
              <Loader2 className="w-6 h-6 animate-spin text-[#FF6B00]" />
              <span className="text-xs font-semibold">Generating share card…</span>
            </div>
          )}
          {previewUrl && (
            <img
              src={previewUrl}
              alt={`${teamName} ${mode} share card`}
              className={`w-full h-auto max-h-[58vh] object-contain transition-opacity ${
                rendering ? 'opacity-60' : 'opacity-100'
              }`}
            />
          )}
        </div>

        {feedback && (
          <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 text-center">
            {feedback}
          </p>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'Link Copied' : 'Copy Link'}</span>
          </button>
          <button
            type="button"
            disabled={!previewUrl || rendering}
            onClick={handleDownloadPng}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download PNG</span>
          </button>
          <button
            type="button"
            disabled={!previewUrl || rendering}
            onClick={handleShareCard}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-[#EA580C] hover:bg-orange-700 disabled:opacity-50 text-white text-xs font-bold"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share Card</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
