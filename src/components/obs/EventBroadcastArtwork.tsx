import type { CSSProperties } from 'react';
import { BroadcastEventKey } from '../../utils/eventAnimations.ts';

function parseHexRgb(hex: string): [number, number, number] {
  const clean = (hex || '#0f172a').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.slice(0, 6).padEnd(6, '0');
  const num = parseInt(full, 16);
  if (!Number.isFinite(num)) return [15, 23, 42];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function hexAlpha(hex: string, alpha: number): string {
  const [r, g, b] = parseHexRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

export function isDarkColorHex(hex: string): boolean {
  const [r, g, b] = parseHexRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.45;
}

export function getMetallicHeadlineStyle(
  textColorHex: string,
  accentHex: string,
  primaryHex: string,
  fontPx: number
): CSSProperties {
  const clean = (textColorHex || '#FFFFFF').trim().toUpperCase();
  const isDefaultWhite = clean === '#FFFFFF' || clean === '#FFF' || clean === '#F8FAFC';

  if (isDefaultWhite) {
    return {
      fontSize: `${fontPx}px`,
      lineHeight: 0.96,
      backgroundImage: 'linear-gradient(180deg, #FFFFFF 18%, #F1F5F9 54%, #94A3B8 100%)',
      WebkitBackgroundClip: 'text',
      backgroundClip: 'text',
      color: 'transparent',
      WebkitTextStroke: '0.6px rgba(255,255,255,0.35)',
      filter: `drop-shadow(0 3px 0 rgba(4, 7, 18, 0.95)) drop-shadow(0 0 14px ${hexAlpha(primaryHex, 0.72)}) drop-shadow(0 0 24px ${hexAlpha(accentHex, 0.45)})`,
    };
  }

  return {
    fontSize: `${fontPx}px`,
    lineHeight: 0.96,
    color: textColorHex,
    filter: `drop-shadow(0 3px 0 rgba(4, 7, 18, 0.95)) drop-shadow(0 0 16px ${hexAlpha(accentHex, 0.55)})`,
  };
}

/**
 * Floodlit stadium atmosphere backdrop with twin upper-corner light towers,
 * subtle crowd tier depth, and an illuminated turf/arena floor strip along the bottom edge.
 */
export function StadiumAtmosphereBackdrop({
  primaryHex,
  secondaryHex,
  accentHex,
  compact = false,
}: {
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  compact?: boolean;
}) {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {/* Deep Stadium Bowl Gradient */}
      <div
        style={{
          background: `radial-gradient(ellipse 90% 80% at 50% 42%, ${hexAlpha(primaryHex, 0.34)} 0%, ${hexAlpha(secondaryHex, 0.65)} 56%, rgba(4,7,16,0.92) 100%)`,
        }}
        className="absolute inset-0"
      />

      {/* Left & Right Stadium Floodlight Beams */}
      <div
        style={{
          background: `conic-gradient(from 122deg at 4% 4%, rgba(255,255,255,0.34) 0deg, ${hexAlpha(accentHex, 0.22)} 18deg, transparent 42deg)`,
        }}
        className="absolute inset-0"
      />
      <div
        style={{
          background: `conic-gradient(from 202deg at 96% 4%, rgba(255,255,255,0.34) 0deg, ${hexAlpha(accentHex, 0.22)} 18deg, transparent 42deg)`,
        }}
        className="absolute inset-0"
      />

      {/* Corner Floodlight Matrix Glows */}
      <div
        style={{
          width: compact ? 52 : 84,
          height: compact ? 28 : 44,
          background: `radial-gradient(ellipse at 25% 25%, #FFFFFF 0%, ${hexAlpha(accentHex, 0.72)} 34%, transparent 72%)`,
        }}
        className="absolute -top-2 -left-2"
      />
      <div
        style={{
          width: compact ? 52 : 84,
          height: compact ? 28 : 44,
          background: `radial-gradient(ellipse at 75% 25%, #FFFFFF 0%, ${hexAlpha(accentHex, 0.72)} 34%, transparent 72%)`,
        }}
        className="absolute -top-2 -right-2"
      />

      {/* Subtle Crowd Tier Dots along Mid Horizon */}
      <div
        style={{
          bottom: compact ? '22%' : '18%',
          height: compact ? '26%' : '32%',
          backgroundImage: `radial-gradient(circle, rgba(255,255,255,0.16) 1px, transparent 1.2px)`,
          backgroundSize: '8px 6px',
          maskImage: 'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.65) 50%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.65) 50%, transparent 100%)',
        }}
        className="absolute inset-x-0 opacity-55"
      />

      {/* Bottom Turf / Arena Floor Horizon + Center Spotlight */}
      <div
        style={{
          height: compact ? '26%' : '22%',
          background: `linear-gradient(180deg, rgba(6, 48, 28, 0.08) 0%, rgba(16, 78, 42, 0.56) 45%, rgba(8, 36, 20, 0.88) 100%)`,
          borderTop: `1px solid ${hexAlpha(accentHex, 0.25)}`,
        }}
        className="absolute inset-x-0 bottom-0"
      >
        <div
          style={{
            background: `radial-gradient(ellipse 64% 95% at 50% 40%, ${hexAlpha(accentHex, 0.34)} 0%, ${hexAlpha(primaryHex, 0.18)} 48%, transparent 78%)`,
          }}
          className="absolute inset-0"
        />
      </div>
    </div>
  );
}

/**
 * Dramatic angular broadcast shape behind typography (starburst for SIX, speed-wings for FOUR,
 * crimson lightning shards for WICKET, double-gold tilted frame for NO BALL, etc.).
 */
export function EventBackdropBurstArt({
  eventKey,
  primaryHex,
  accentHex,
  idPrefix = 'stage',
}: {
  eventKey: BroadcastEventKey;
  primaryHex: string;
  accentHex: string;
  idPrefix?: string;
}) {
  const gradA = `${idPrefix}_burstA_${eventKey}`;
  const gradB = `${idPrefix}_burstB_${eventKey}`;

  switch (eventKey) {
    case 'SIX':
      return (
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 600 180"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id={gradA} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={primaryHex} stopOpacity="0.58" />
              <stop offset="55%" stopColor={accentHex} stopOpacity="0.45" />
              <stop offset="100%" stopColor={primaryHex} stopOpacity="0.15" />
            </linearGradient>
            <linearGradient id={gradB} x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor={accentHex} stopOpacity="0.05" />
              <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.65" />
              <stop offset="100%" stopColor={primaryHex} stopOpacity="0.9" />
            </linearGradient>
          </defs>
          {/* Faceted Starburst Shape */}
          <polygon
            points="250,12 296,62 420,44 334,98 378,158 272,126 168,166 208,104 118,62 218,62"
            fill={`url(#${gradA})`}
            stroke={accentHex}
            strokeOpacity="0.6"
            strokeWidth="1.5"
          />
          {/* Orbital Violet-Cyan Energy Swoosh */}
          <path
            d="M78,128 C145,170 430,148 485,80 C515,44 480,18 428,22"
            fill="none"
            stroke={`url(#${gradB})`}
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.78"
          />
          <path
            d="M110,64 C190,26 420,16 530,36"
            fill="none"
            stroke={accentHex}
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.55"
          />
        </svg>
      );

    case 'FOUR':
      return (
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 600 180"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id={gradA} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={accentHex} stopOpacity="0.6" />
              <stop offset="100%" stopColor={primaryHex} stopOpacity="0.22" />
            </linearGradient>
          </defs>
          {/* Razor Geometric Boundary Speed Wings */}
          <polygon
            points="115,38 255,14 218,86 355,64 162,152 198,86 72,96"
            fill={`url(#${gradA})`}
            stroke={accentHex}
            strokeOpacity="0.5"
            strokeWidth="1.5"
          />
          <polygon
            points="440,26 525,18 465,84 548,88 375,152 430,96"
            fill={primaryHex}
            fillOpacity="0.38"
          />
          <path
            d="M70,136 C210,138 395,112 522,38"
            fill="none"
            stroke={accentHex}
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity="0.72"
          />
        </svg>
      );

    case 'WICKET':
      return (
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 600 180"
          preserveAspectRatio="none"
        >
          {/* Crimson Lightning & Impact Shards */}
          <polygon
            points="64,66 188,82 140,36 254,78 212,138 118,108"
            fill={primaryHex}
            fillOpacity="0.52"
            stroke={accentHex}
            strokeOpacity="0.65"
            strokeWidth="1.2"
          />
          <polygon
            points="536,64 410,82 456,34 348,80 392,136 485,108"
            fill={primaryHex}
            fillOpacity="0.52"
            stroke={accentHex}
            strokeOpacity="0.65"
            strokeWidth="1.2"
          />
          <path
            d="M36,118 L156,92 M446,92 L564,118"
            stroke="#FFFFFF"
            strokeOpacity="0.45"
            strokeWidth="2"
          />
        </svg>
      );

    case 'NO_BALL':
      return (
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 600 180"
          preserveAspectRatio="none"
        >
          {/* Illuminated Angled Golden Broadcast Plaque */}
          <polygon
            points="72,38 526,38 494,142 40,142"
            fill="rgba(8, 12, 24, 0.72)"
            stroke={accentHex}
            strokeWidth="3"
          />
          <polygon
            points="82,46 512,46 484,134 54,134"
            fill="none"
            stroke={primaryHex}
            strokeOpacity="0.8"
            strokeWidth="1.5"
          />
        </svg>
      );

    case 'SUPER_RAID':
    case 'ALL_OUT':
      return (
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 600 180"
          preserveAspectRatio="none"
        >
          <polygon
            points="58,90 220,26 196,74 378,22 332,90 542,90 364,154 388,108 190,156 232,102"
            fill={primaryHex}
            fillOpacity="0.34"
            stroke={accentHex}
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
        </svg>
      );

    case 'GOAL':
    case 'SET_WIN':
      return (
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 600 180"
          preserveAspectRatio="none"
        >
          <circle
            cx="300"
            cy="90"
            r="72"
            fill="none"
            stroke={accentHex}
            strokeOpacity="0.35"
            strokeWidth="2"
            strokeDasharray="10 6"
          />
          <polygon points="30,155 155,20 205,20 80,155" fill={primaryHex} fillOpacity="0.22" />
          <polygon points="415,155 540,20 578,20 455,155" fill={accentHex} fillOpacity="0.18" />
        </svg>
      );

    default:
      return (
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 600 180"
          preserveAspectRatio="none"
        >
          <polygon
            points="90,34 510,34 478,146 58,146"
            fill={primaryHex}
            fillOpacity="0.24"
            stroke={accentHex}
            strokeOpacity="0.48"
            strokeWidth="2"
          />
        </svg>
      );
  }
}

/**
 * Rich, bespoke vector sport action illustration tailored for all 11 events across
 * Cricket, Kabaddi, Football, and Volleyball. Scales smoothly from 28px mobile scoreboards to 140px+ cards.
 */
export function EventSportHeroArtwork({
  eventKey,
  primaryHex,
  secondaryHex,
  accentHex,
  sizePx = 76,
  idPrefix = 'hero',
}: {
  eventKey: BroadcastEventKey;
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  sizePx?: number;
  idPrefix?: string;
}) {
  const uid = `${idPrefix}_${eventKey}`;
  const wrapStyle: CSSProperties = {
    width: sizePx,
    height: sizePx,
    filter: `drop-shadow(0 6px 14px rgba(0,0,0,0.7)) drop-shadow(0 0 14px ${hexAlpha(accentHex, 0.55)})`,
  };

  switch (eventKey) {
    case 'SIX':
      return (
        <svg viewBox="0 0 100 100" style={wrapStyle} className="overflow-visible shrink-0">
          <defs>
            <linearGradient id={`${uid}_comet`} x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor={primaryHex} stopOpacity="0" />
              <stop offset="45%" stopColor={primaryHex} stopOpacity="0.9" />
              <stop offset="100%" stopColor={accentHex} />
            </linearGradient>
            <radialGradient id={`${uid}_ball`} cx="35%" cy="32%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="45%" stopColor="#E2E8F0" />
              <stop offset="100%" stopColor="#64748B" />
            </radialGradient>
          </defs>
          {/* Comet Energy Streak */}
          <path d="M8,88 Q42,68 72,32 L80,40 Q48,80 12,92 Z" fill={`url(#${uid}_comet)`} />
          <path d="M22,92 Q54,74 78,44" fill="none" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="2.2" strokeLinecap="round" />
          {/* Glow Halo */}
          <circle cx="72" cy="30" r="24" fill={accentHex} fillOpacity="0.28" />
          {/* White / Leather Stitched Cricket Ball */}
          <circle cx="72" cy="30" r="18" fill={`url(#${uid}_ball)`} stroke="#FFFFFF" strokeWidth="1.5" />
          <path
            d="M59,20 C67,26 73,34 83,42 M62,17 C70,23 76,31 86,39"
            fill="none"
            stroke="#991B1B"
            strokeWidth="2.2"
            strokeDasharray="2.5 2"
            strokeLinecap="round"
          />
          {/* Spark Stars */}
          <polygon points="36,24 38,30 44,32 38,34 36,40 34,34 28,32 34,30" fill="#FFFFFF" />
          <circle cx="24" cy="64" r="2.2" fill={accentHex} />
          <circle cx="52" cy="72" r="2" fill="#FFFFFF" />
        </svg>
      );

    case 'FOUR':
      return (
        <svg viewBox="0 0 100 100" style={wrapStyle} className="overflow-visible shrink-0">
          <defs>
            <linearGradient id={`${uid}_streak`} x1="0" y1="0.8" x2="1" y2="0.2">
              <stop offset="0%" stopColor={primaryHex} stopOpacity="0" />
              <stop offset="55%" stopColor={accentHex} stopOpacity="0.9" />
              <stop offset="100%" stopColor="#FFFFFF" />
            </linearGradient>
            <radialGradient id={`${uid}_fball`} cx="35%" cy="32%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#475569" />
            </radialGradient>
          </defs>
          {/* Twin Boundary Speed Streaks */}
          <path d="M4,74 L70,34 L76,44 L10,82 Z" fill={`url(#${uid}_streak)`} />
          <path d="M12,56 L66,24" stroke={accentHex} strokeWidth="3" strokeLinecap="round" />
          <path d="M22,86 L74,56" stroke="#FACC15" strokeOpacity="0.85" strokeWidth="2.2" strokeLinecap="round" />
          {/* Cricket Ball */}
          <circle cx="72" cy="36" r="19" fill={accentHex} fillOpacity="0.24" />
          <circle cx="72" cy="36" r="16.5" fill={`url(#${uid}_fball)`} stroke="#FFFFFF" strokeWidth="1.4" />
          <path
            d="M61,27 C69,32 74,38 82,46"
            fill="none"
            stroke="#1E3A8A"
            strokeWidth="2.5"
            strokeDasharray="2.5 2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'WICKET':
      return (
        <svg viewBox="0 0 100 100" style={wrapStyle} className="overflow-visible shrink-0">
          <defs>
            <linearGradient id={`${uid}_stump`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
            <radialGradient id={`${uid}_wball`} cx="35%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#F1F5F9" />
              <stop offset="100%" stopColor="#991B1B" />
            </radialGradient>
          </defs>
          {/* Impact Shock Flash */}
          <circle cx="50" cy="54" r="28" fill={primaryHex} fillOpacity="0.45" />
          {/* Three Knocked Wooden Stumps */}
          <rect x="26" y="32" width="7" height="54" rx="2.5" fill={`url(#${uid}_stump)`} stroke="#451A03" strokeWidth="1" transform="rotate(-14 29 70)" />
          <rect x="46" y="34" width="7" height="52" rx="2.5" fill={`url(#${uid}_stump)`} stroke="#451A03" strokeWidth="1" transform="rotate(6 49 70)" />
          <rect x="66" y="30" width="7" height="56" rx="2.5" fill={`url(#${uid}_stump)`} stroke="#451A03" strokeWidth="1" transform="rotate(18 69 70)" />
          {/* Flying Spinning Bails */}
          <g transform="translate(26, 14) rotate(-26)">
            <rect x="-12" y="-3" width="24" height="6" rx="3" fill="#FDE047" stroke="#92400E" strokeWidth="1" />
          </g>
          <g transform="translate(74, 15) rotate(28)">
            <rect x="-12" y="-3" width="24" height="6" rx="3" fill="#FDE047" stroke="#92400E" strokeWidth="1" />
          </g>
          {/* Red/White Stitched Cricket Ball Smashing Middle Stump */}
          <circle cx="50" cy="58" r="14.5" fill={`url(#${uid}_wball)`} stroke="#FFFFFF" strokeWidth="1.5" />
          <path d="M40,51 C46,56 52,61 59,66" fill="none" stroke="#B91C1C" strokeWidth="2.4" strokeDasharray="2 1.8" />
          {/* Flying Splinter Sparks */}
          <line x1="16" y1="36" x2="24" y2="42" stroke={accentHex} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="84" y1="36" x2="76" y2="42" stroke="#FDE047" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'NO_BALL':
      return (
        <svg viewBox="0 0 100 100" style={wrapStyle} className="overflow-visible shrink-0">
          {/* Crisp Broadcast Umpire Extending Right Arm Out (No Ball Signal) */}
          <circle cx="54" cy="48" r="36" fill={accentHex} fillOpacity="0.16" />
          {/* Umpire Hat */}
          <ellipse cx="58" cy="24" rx="17" ry="4.5" fill="#F8FAFC" stroke={accentHex} strokeWidth="1.5" />
          <path d="M48,22 C49,13 67,13 68,22 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.2" />
          {/* Head */}
          <circle cx="58" cy="31" r="7.5" fill="#0F172A" stroke="#FFFFFF" strokeWidth="1.8" />
          {/* Extended Horizontal Signal Arm (Left/Viewer-Side Arm Extended Out Straight) */}
          <path
            d="M44,41 L8,41 L8,49 L44,50"
            fill="#FFFFFF"
            stroke={accentHex}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Umpire Torso Coat */}
          <path
            d="M43,40 L74,40 L79,69 L71,71 L68,53 L68,78 L46,78 L46,53 L43,40 Z"
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Pocket + Tie + Trousers */}
          <line x1="58" y1="41" x2="58" y2="54" stroke={primaryHex} strokeWidth="2.6" strokeLinecap="round" />
          <rect x="46" y="77" width="22" height="16" rx="2" fill="#0F172A" stroke="#FFFFFF" strokeWidth="1.2" />
          <line x1="57" y1="78" x2="57" y2="93" stroke={accentHex} strokeWidth="1.2" />
        </svg>
      );

    case 'SUPER_RAID':
      return (
        <svg viewBox="0 0 100 100" style={wrapStyle} className="overflow-visible shrink-0">
          <defs>
            <linearGradient id={`${uid}_bolt`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="50%" stopColor={accentHex} />
              <stop offset="100%" stopColor={primaryHex} />
            </linearGradient>
          </defs>
          {/* Fiery Kabaddi Mat Burst Ring */}
          <polygon
            points="50,6 63,28 88,24 76,48 94,68 68,72 60,94 42,76 16,84 24,58 6,42 32,32"
            fill={secondaryHex}
            stroke={accentHex}
            strokeWidth="2.5"
          />
          {/* Electric Lightning + Raider Reach */}
          <path
            d="M57,18 L31,52 H48 L41,82 L71,44 H53 Z"
            fill={`url(#${uid}_bolt)`}
            stroke="#FFFFFF"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="24" r="4" fill="#FFFFFF" />
          <circle cx="80" cy="80" r="3.5" fill={accentHex} />
        </svg>
      );

    case 'DO_OR_DIE_RAID':
      return (
        <svg viewBox="0 0 100 100" style={wrapStyle} className="overflow-visible shrink-0">
          <polygon
            points="50,10 92,84 8,84"
            fill={secondaryHex}
            stroke={accentHex}
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <polygon
            points="50,22 80,76 20,76"
            fill="none"
            stroke={primaryHex}
            strokeWidth="2"
          />
          <rect x="45.5" y="34" width="9" height="24" rx="4.5" fill={accentHex} />
          <circle cx="50" cy="68" r="5" fill="#FFFFFF" />
        </svg>
      );

    case 'SUPER_TACKLE':
      return (
        <svg viewBox="0 0 100 100" style={wrapStyle} className="overflow-visible shrink-0">
          <path
            d="M50,8 L86,22 V48 C86,70 70,85 50,92 C30,85 14,70 14,48 V22 Z"
            fill={secondaryHex}
            stroke={accentHex}
            strokeWidth="3.5"
          />
          <path
            d="M50,16 L77,27 V48 C77,65 65,77 50,83 C35,77 23,65 23,48 V27 Z"
            fill={primaryHex}
            fillOpacity="0.4"
          />
          {/* Interlocking Defender Chain */}
          <path d="M32,48 L45,61 L69,36" fill="none" stroke="#FFFFFF" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
          <text x="50" y="77" textAnchor="middle" fill={accentHex} fontSize="14" fontWeight="900">
            +2
          </text>
        </svg>
      );

    case 'ALL_OUT':
      return (
        <svg viewBox="0 0 100 100" style={wrapStyle} className="overflow-visible shrink-0">
          <circle cx="50" cy="50" r="40" fill={secondaryHex} stroke={accentHex} strokeWidth="3.5" />
          <circle cx="50" cy="50" r="30" fill="none" stroke={primaryHex} strokeWidth="2.5" strokeDasharray="6 4" />
          <path
            d="M50,20 C60,33 68,40 68,54 C68,66 60,76 50,76 C40,76 32,66 32,54 C32,44 38,37 42,32 C42,40 46,44 48,44 C46,35 48,26 50,20 Z"
            fill={accentHex}
          />
          <line x1="24" y1="76" x2="76" y2="24" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
        </svg>
      );

    case 'GOAL':
      return (
        <svg viewBox="0 0 100 100" style={wrapStyle} className="overflow-visible shrink-0">
          {/* Goal Net Corner */}
          <path d="M12,18 H82 V76" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinejoin="round" />
          <path
            d="M16,24 H76 M16,38 H76 M16,52 H76 M28,20 V74 M44,20 V74 M60,20 V74"
            stroke="#FFFFFF"
            strokeOpacity="0.28"
            strokeWidth="1.2"
          />
          {/* Blazing Comet Ball */}
          <path d="M10,82 L58,48 L64,58 L14,88 Z" fill={accentHex} fillOpacity="0.65" />
          <circle cx="62" cy="50" r="20" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.2" />
          <polygon points="62,38 72,45 68,57 56,57 52,45" fill="#0F172A" />
          <path
            d="M62,30 V38 M81,42 L72,45 M74,65 L68,57 M50,65 L56,57 M43,42 L52,45"
            stroke="#0F172A"
            strokeWidth="2.2"
          />
        </svg>
      );

    case 'FOUL':
      return (
        <svg viewBox="0 0 100 100" style={wrapStyle} className="overflow-visible shrink-0">
          {/* Yellow Caution Card */}
          <rect
            x="22"
            y="18"
            width="34"
            height="52"
            rx="5"
            fill="#FACC15"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            transform="rotate(-12 39 44)"
          />
          {/* Red Disciplinary Card */}
          <rect
            x="44"
            y="24"
            width="34"
            height="52"
            rx="5"
            fill="#EF4444"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            transform="rotate(10 61 50)"
          />
          {/* Warning Bolt */}
          <rect x="57" y="34" width="7" height="19" rx="3.5" fill="#FFFFFF" transform="rotate(10 61 50)" />
          <circle cx="61" cy="62" r="3.8" fill="#FFFFFF" transform="rotate(10 61 50)" />
        </svg>
      );

    case 'SET_WIN':
    default:
      return (
        <svg viewBox="0 0 100 100" style={wrapStyle} className="overflow-visible shrink-0">
          {/* Volleyball + Golden Championship Trophy Crest */}
          <circle cx="50" cy="50" r="38" fill={secondaryHex} stroke={accentHex} strokeWidth="3" />
          <path
            d="M32,26 H68 V42 C68,54 60,62 50,64 C40,62 32,54 32,42 Z"
            fill={accentHex}
            stroke="#FFFFFF"
            strokeWidth="1.6"
          />
          <path d="M32,32 H20 C20,44 26,48 32,48 M68,32 H80 C80,44 74,48 68,48" fill="none" stroke="#FFFFFF" strokeWidth="3" />
          <rect x="45" y="64" width="10" height="12" fill="#FFFFFF" />
          <rect x="34" y="74" width="32" height="7" rx="3.5" fill={accentHex} />
        </svg>
      );
  }
}

/**
 * Skewed trapezoidal broadcast bottom ribbon (`// LABEL //`) matching reference stadium cards.
 */
export function SlantedBroadcastRibbonBadge({
  label,
  primaryHex,
  secondaryHex,
  accentHex,
  textColorHex,
  fontPx,
  compact = false,
}: {
  label: string;
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  textColorHex: string;
  fontPx: number;
  compact?: boolean;
}) {
  if (!label) return null;
  const darkText = isDarkColorHex(textColorHex);

  const ribbonBg = darkText
    ? `linear-gradient(90deg, ${accentHex} 0%, #FFFFFF 50%, ${accentHex} 100%)`
    : `linear-gradient(90deg, ${hexAlpha(secondaryHex, 0.96)} 0%, ${hexAlpha(primaryHex, 0.95)} 50%, ${hexAlpha(secondaryHex, 0.96)} 100%)`;

  return (
    <div className="inline-flex items-center gap-1 sm:gap-1.5 shrink-0 max-w-full">
      {/* Left Twin Speed Chevrons */}
      <span
        style={{ background: accentHex, boxShadow: `0 0 8px ${hexAlpha(accentHex, 0.75)}` }}
        className={`-skew-x-12 inline-block shrink-0 ${compact ? 'w-1 h-3' : 'w-1.5 h-4'}`}
      />
      <span
        style={{ background: primaryHex }}
        className={`-skew-x-12 inline-block shrink-0 opacity-85 ${compact ? 'w-1 h-3' : 'w-1.5 h-4'}`}
      />

      {/* Center Trapezoidal Ribbon Plaque */}
      <div
        style={{
          background: ribbonBg,
          border: `1.5px solid ${hexAlpha(accentHex, 0.85)}`,
          boxShadow: `0 4px 14px rgba(0,0,0,0.65), 0 0 12px ${hexAlpha(primaryHex, 0.45)}`,
          color: textColorHex,
          fontSize: `${fontPx}px`,
          lineHeight: 1.15,
        }}
        className={`-skew-x-12 rounded-sm font-extrabold uppercase tracking-[0.14em] truncate ${
          compact ? 'px-2.5 py-0.5' : 'px-4 py-1'
        }`}
      >
        <span className="inline-block skew-x-12 truncate">{label}</span>
      </div>

      {/* Right Twin Speed Chevrons */}
      <span
        style={{ background: primaryHex }}
        className={`-skew-x-12 inline-block shrink-0 opacity-85 ${compact ? 'w-1 h-3' : 'w-1.5 h-4'}`}
      />
      <span
        style={{ background: accentHex, boxShadow: `0 0 8px ${hexAlpha(accentHex, 0.75)}` }}
        className={`-skew-x-12 inline-block shrink-0 ${compact ? 'w-1 h-3' : 'w-1.5 h-4'}`}
      />
    </div>
  );
}
