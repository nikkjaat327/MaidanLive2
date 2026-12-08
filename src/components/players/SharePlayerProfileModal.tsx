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
}

function getSportTheme(sport: string) {
  const s = sport.toLowerCase();
  if (s.includes('cricket')) {
    return {
      bgTop: '#064E3B',
      bgBottom: '#022C22',
      accent: '#10B981',
      accentSoft: '#6EE7B7',
      badgeBg: 'rgba(16, 185, 129, 0.18)',
      label: 'CRICKET EDITION',
    };
  }
  if (s.includes('kabaddi')) {
    return {
      bgTop: '#7C2D12',
      bgBottom: '#431407',
      accent: '#F97316',
      accentSoft: '#FDBA74',
      badgeBg: 'rgba(249, 115, 22, 0.18)',
      label: 'KABADDI EDITION',
    };
  }
  if (s.includes('football')) {
    return {
      bgTop: '#1E3A8A',
      bgBottom: '#0F172A',
      accent: '#38BDF8',
      accentSoft: '#BAE6FD',
      badgeBg: 'rgba(56, 189, 248, 0.18)',
      label: 'FOOTBALL EDITION',
    };
  }
  if (s.includes('volleyball')) {
    return {
      bgTop: '#4C1D95',
      bgBottom: '#1E1B4B',
      accent: '#A78BFA',
      accentSoft: '#DDD6FE',
      badgeBg: 'rgba(167, 139, 250, 0.18)',
      label: 'VOLLEYBALL EDITION',
    };
  }
  return {
    bgTop: '#0F172A',
    bgBottom: '#1E293B',
    accent: '#EA580C',
    accentSoft: '#FED7AA',
    badgeBg: 'rgba(234, 88, 12, 0.18)',
    label: 'VERIFIED ATHLETE ID',
  };
}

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

export function SharePlayerProfileModal({
  open,
  onClose,
  player,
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
      width: 280,
      margin: 1,
      color: { dark: '#0F172A', light: '#FFFFFF' },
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

      const W = 1080;
      const H = 1350;
      canvas.width = W;
      canvas.height = H;

      const activeSport =
        selectedSport === 'OVERALL'
          ? player.sports[0]?.sportName || 'Athlete'
          : selectedSport;
      const theme = getSportTheme(selectedSport === 'OVERALL' ? 'OVERALL' : activeSport);

      // Background Gradient
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, theme.bgTop);
      grad.addColorStop(1, theme.bgBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Subtle geometric diagonal lines
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 2;
      for (let i = -H; i < W + H; i += 48) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i - 360, H);
        ctx.stroke();
      }
      ctx.restore();

      // Top Header Brand & Verified Tag
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 40px Inter, system-ui, sans-serif';
      ctx.fillText('MaidanLive', 64, 88);

      ctx.fillStyle = theme.accentSoft;
      ctx.font = '700 20px Inter, system-ui, sans-serif';
      ctx.fillText(theme.label, 64, 122);

      // Verified / Active Pill Top-Right
      drawRoundedRect(ctx, W - 360, 52, 296, 56, 28);
      ctx.fillStyle = player.isIdentityVerified ? theme.badgeBg : 'rgba(255,255,255,0.12)';
      ctx.fill();
      ctx.strokeStyle = player.isIdentityVerified ? theme.accent : 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 22px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        player.isIdentityVerified ? '✓ VERIFIED PLAYER' : 'OFFICIAL PLAYER ID',
        W - 212,
        88
      );
      ctx.textAlign = 'left';

      // Main Identity Card Surface
      drawRoundedRect(ctx, 56, 168, W - 112, H - 230, 32);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Avatar Circle
      const avatarCx = 196;
      const avatarCy = 304;
      const avatarR = 92;
      ctx.save();
      ctx.beginPath();
      ctx.arc(avatarCx, avatarCy, avatarR, 0, Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = '#1E293B';
      ctx.fill();
      ctx.clip();

      let loadedAvatar = false;
      const photoUrl = resolveApiMediaUrl(player.profilePhotoUrl);
      if (photoUrl) {
        try {
          const img = await loadImage(photoUrl);
          if (!cancelled) {
            ctx.drawImage(
              img,
              avatarCx - avatarR,
              avatarCy - avatarR,
              avatarR * 2,
              avatarR * 2
            );
            loadedAvatar = true;
          }
        } catch {
          loadedAvatar = false;
        }
      }
      if (!loadedAvatar) {
        ctx.fillStyle = theme.accent;
        ctx.fillRect(avatarCx - avatarR, avatarCy - avatarR, avatarR * 2, avatarR * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 64px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const initials = player.fullName
          .split(' ')
          .slice(0, 2)
          .map((n) => n[0] || '')
          .join('')
          .toUpperCase();
        ctx.fillText(initials || 'ML', avatarCx, avatarCy);
      }
      ctx.restore();

      // Avatar ring
      ctx.beginPath();
      ctx.arc(avatarCx, avatarCy, avatarR + 3, 0, Math.PI * 2);
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 5;
      ctx.stroke();

      // Player Name & Permanent ID
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 46px Inter, system-ui, sans-serif';
      const displayName =
        player.fullName.length > 22 ? `${player.fullName.slice(0, 21)}…` : player.fullName;
      ctx.fillText(displayName, 326, 274);

      if (player.uniquePlayerId) {
        drawRoundedRect(ctx, 326, 296, 300, 46, 12);
        ctx.fillStyle = 'rgba(16, 185, 129, 0.2)';
        ctx.fill();
        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#A7F3D0';
        ctx.font = '700 24px monospace';
        ctx.fillText(player.uniquePlayerId, 344, 327);
      }

      const publicLocation =
        player.privacySettings.showCity && (player.city || player.state)
          ? [player.city, player.state].filter(Boolean).join(', ')
          : player.country || 'India';
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '600 24px Inter, system-ui, sans-serif';
      ctx.fillText(`${publicLocation}  ·  ${player.gender}`, 326, 382);

      // Sport Profile Block
      const sportsToShow =
        selectedSport === 'OVERALL'
          ? player.sports.slice(0, 3)
          : player.sports.filter((s) => s.sportName === selectedSport);

      let cursorY = 448;
      ctx.fillStyle = theme.accentSoft;
      ctx.font = '700 20px Inter, system-ui, sans-serif';
      ctx.fillText(
        selectedSport === 'OVERALL'
          ? 'REGISTERED SPORTS & PLAYING ATTRIBUTES'
          : `${selectedSport.toUpperCase()} PROFILE`,
        96,
        cursorY
      );
      cursorY += 22;

      for (const sp of sportsToShow) {
        drawRoundedRect(ctx, 96, cursorY, W - 192, 92, 16);
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.10)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 28px Inter, system-ui, sans-serif';
        ctx.fillText(sp.sportName, 124, cursorY + 38);

        const details = [
          sp.playingRole,
          sp.playingPosition,
          sp.battingStyle ? `Bat: ${sp.battingStyle}` : '',
          sp.bowlingStyle ? `Bowl: ${sp.bowlingStyle}` : '',
          sp.preferredFoot ? `Foot: ${sp.preferredFoot}` : '',
          sp.jerseyNumber ? `#${sp.jerseyNumber}` : '',
          sp.experienceLevel,
        ]
          .filter(Boolean)
          .join('  ·  ');

        ctx.fillStyle = '#CBD5E1';
        ctx.font = '500 21px Inter, system-ui, sans-serif';
        ctx.fillText(
          (details || 'Registered Athlete').slice(0, 62),
          124,
          cursorY + 72
        );
        cursorY += 108;
      }

      // Verified Achievements ONLY (filtered strictly)
      const matchingAchievements = player.verifiedAchievements
        .filter((a) =>
          selectedSport === 'OVERALL'
            ? true
            : a.sportName.toLowerCase() === selectedSport.toLowerCase()
        )
        .slice(0, 3);

      cursorY = Math.max(cursorY + 22, 810);
      ctx.fillStyle = '#FCD34D';
      ctx.font = '700 20px Inter, system-ui, sans-serif';
      ctx.fillText(
        `VERIFIED ACHIEVEMENTS (${matchingAchievements.length})`,
        96,
        cursorY
      );
      cursorY += 20;

      if (matchingAchievements.length === 0) {
        drawRoundedRect(ctx, 96, cursorY, W - 192, 74, 14);
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        ctx.fill();
        ctx.fillStyle = '#94A3B8';
        ctx.font = '500 22px Inter, system-ui, sans-serif';
        ctx.fillText('Official Verified MaidanLive Athlete Profile', 124, cursorY + 45);
      } else {
        for (const ach of matchingAchievements) {
          drawRoundedRect(ctx, 96, cursorY, W - 192, 76, 14);
          ctx.fillStyle = 'rgba(245, 158, 11, 0.12)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.fillStyle = '#FEF3C7';
          ctx.font = '700 23px Inter, system-ui, sans-serif';
          ctx.fillText(`★ ${ach.title.slice(0, 48)}`, 122, cursorY + 34);

          ctx.fillStyle = '#FDE68A';
          ctx.font = '500 18px Inter, system-ui, sans-serif';
          ctx.fillText(
            `${ach.level} · ${ach.sportName} · ${ach.year}`,
            122,
            cursorY + 60
          );
          cursorY += 88;
        }
      }

      // Bottom QR Code Verification Bar
      const footerY = H - 244;
      drawRoundedRect(ctx, 96, footerY, W - 192, 150, 20);
      ctx.fillStyle = 'rgba(255,255,255,0.96)';
      ctx.fill();

      if (qrDataUrl) {
        try {
          const qrImg = await loadImage(qrDataUrl);
          if (!cancelled) {
            ctx.drawImage(qrImg, 118, footerY + 15, 120, 120);
          }
        } catch {
          // ignore QR image draw failure
        }
      }

      ctx.fillStyle = '#0F172A';
      ctx.font = '800 26px Inter, system-ui, sans-serif';
      ctx.fillText('Scan QR to Verify Official Player ID', 262, footerY + 56);
      ctx.fillStyle = '#475569';
      ctx.font = '500 20px Inter, system-ui, sans-serif';
      ctx.fillText(shareUrl.slice(0, 56), 262, footerY + 94);
      ctx.fillStyle = '#059669';
      ctx.font = '700 18px Inter, system-ui, sans-serif';
      ctx.fillText(
        player.isIdentityVerified
          ? 'Identity Verified by MaidanLive · Protected Privacy'
          : 'Official MaidanLive Player ID · Protected Privacy',
        262,
        footerY + 126
      );

      if (!cancelled) setRendering(false);
    };

    renderCard();
    return () => {
      cancelled = true;
    };
  }, [open, player, selectedSport, qrDataUrl, shareUrl]);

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
      text: `Verified Player Profile (${player.uniquePlayerId || ''})`,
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
          : 'Sport-adaptive card with scannable QR verification and protected privacy'
      }
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-5">
        {/* Sport Edition Selector */}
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
                  : 'Overall Multi-Sport ID'
                : isHi
                  ? `${tab} कार्ड`
                  : `${tab} Card`}
            </button>
          ))}
        </div>

        {/* Canvas Preview + QR Link Box */}
        <div className="grid grid-cols-1 md:grid-cols-[1fr_240px] gap-5 items-start">
          <div className="bg-slate-100 rounded-xl p-3 flex items-center justify-center border border-slate-200">
            <canvas
              ref={canvasRef}
              className="w-full max-w-[360px] h-auto rounded-lg shadow-lg"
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
                  ? 'शेयर कार्ड पर केवल सार्वजनिक विवरण और सत्यापित उपलब्धियाँ ही दिखती हैं। आधार और निजी जानकारी कभी साझा नहीं होती।'
                  : 'Only public attributes and verified achievements appear on share cards. Aadhaar and private details are never exposed.'}
              </p>
            </div>

            {qrDataUrl && (
              <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col items-center text-center gap-2">
                <img
                  src={qrDataUrl}
                  alt={isHi ? 'खिलाड़ी सत्यापन QR कोड' : 'Player verification QR code'}
                  className="w-32 h-32 rounded-lg border border-slate-100"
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
