import { memo, useMemo } from 'react';
import playerCardKabaddi from '../../assets/images/player_card_kabaddi_1797860701866.jpg';
import playerCardCricket from '../../assets/images/player_card_cricket_1797860700148.jpg';
import playerCardVolleyball from '../../assets/images/player_card_volleyball_clean_1797860811151.jpg';
import playerCardFootball from '../../assets/images/player_card_football_clean_1797860812873.jpg';
import type { PlayerSportEntry } from '../../types/index.ts';

type ArtworkSportKey = 'kabaddi' | 'cricket' | 'football' | 'volleyball';

const ARTWORK_MAP: Record<ArtworkSportKey, string> = {
  kabaddi: playerCardKabaddi,
  cricket: playerCardCricket,
  football: playerCardFootball,
  volleyball: playerCardVolleyball,
};

function resolveArtworkKey(sportName: string): ArtworkSportKey | null {
  const s = sportName.toLowerCase();
  if (s.includes('kabaddi')) return 'kabaddi';
  if (s.includes('volley')) return 'volleyball';
  if (s.includes('football') || s.includes('soccer')) return 'football';
  if (s.includes('cricket')) return 'cricket';
  return null;
}

export function getSportCardBackground(sports: PlayerSportEntry[], fallbackSport?: string): string {
  const candidates = [
    ...sports.map((s) => s.sportName),
    fallbackSport,
  ].filter(Boolean) as string[];

  for (const name of candidates) {
    const key = resolveArtworkKey(name);
    if (key) return ARTWORK_MAP[key];
  }
  return playerCardCricket;
}

function ExtraSportGlyph({ sportName, className = '' }: { sportName: string; className?: string }) {
  const s = sportName.toLowerCase();
  if (s.includes('badminton')) {
    return (
      <svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true" className={className}>
        <circle cx="32" cy="50" r="6" />
        <path d="M26 44L14 14l10 6 8-10 8 10 10-6-12 30H26z" />
      </svg>
    );
  }
  if (s.includes('basket')) {
    return (
      <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="4" aria-hidden="true" className={className}>
        <circle cx="32" cy="32" r="22" />
        <path d="M10 32h44M32 10v44M16 16c8 8 8 24 0 32M48 16c-8 8-8 24 0 32" />
      </svg>
    );
  }
  if (s.includes('hockey')) {
    return (
      <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" aria-hidden="true" className={className}>
        <path d="M44 10L24 48c-2 4-8 6-12 2" />
        <circle cx="48" cy="48" r="6" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true" className={className}>
      <circle cx="32" cy="16" r="8" />
      <path d="M20 56l6-18-6-8 12-8 12 8-6 8 6 18h-7l-5-14-5 14h-7z" />
    </svg>
  );
}

interface SportCardBackdropProps {
  sports: PlayerSportEntry[];
  fallbackSport?: string;
}

export const SportCardBackdrop = memo(function SportCardBackdrop({
  sports,
  fallbackSport,
}: SportCardBackdropProps) {
  const { artworkKeys, extraSports } = useMemo(() => {
    const names = sports.map((s) => String(s.sportName || '').trim()).filter(Boolean);
    if (names.length === 0 && fallbackSport) {
      names.push(fallbackSport.trim());
    }
    const keys: ArtworkSportKey[] = [];
    const extras: string[] = [];
    const seenExtras = new Set<string>();
    for (const n of names) {
      const k = resolveArtworkKey(n);
      if (k) {
        if (!keys.includes(k)) keys.push(k);
      } else {
        const lk = n.toLowerCase();
        if (!seenExtras.has(lk)) {
          seenExtras.add(lk);
          extras.push(n);
        }
      }
    }
    return { artworkKeys: keys, extraSports: extras };
  }, [sports, fallbackSport]);

  const primaryKey = artworkKeys[0] || null;
  const secondaryKeys = artworkKeys.slice(1);
  const isMulti = secondaryKeys.length > 0 || extraSports.length > 0;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Base emerald sport artwork (primary sport silhouette on right + glowing green waves) */}
      {primaryKey ? (
        <img
          src={ARTWORK_MAP[primaryKey]}
          alt=""
          className={`absolute inset-0 w-full h-full object-cover ${
            isMulti ? 'object-[108%_center]' : 'object-right'
          }`}
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 82% 45%, #10b981 0%, #059669 32%, #064e3b 72%, #022c22 100%)',
          }}
        >
          <svg
            viewBox="0 0 600 260"
            preserveAspectRatio="none"
            className="absolute inset-x-0 bottom-0 h-28 w-full opacity-35"
          >
            <path
              d="M0,180 C150,120 300,230 600,150 L600,260 L0,260 Z"
              fill="rgba(52,211,153,0.45)"
            />
            <path
              d="M0,210 C200,150 400,250 600,185 L600,260 L0,260 Z"
              fill="rgba(110,231,183,0.28)"
            />
          </svg>
        </div>
      )}

      {/* Additional selected sport silhouettes blended seamlessly into the emerald glow */}
      {secondaryKeys.map((key, idx) => {
        const rightOffsets = ['right-[22%]', 'right-[40%]', 'right-[56%]'];
        const widths = ['w-[58%]', 'w-[50%]', 'w-[44%]'];
        const rightClass = rightOffsets[idx] || 'right-[30%]';
        const widthClass = widths[idx] || 'w-[48%]';
        return (
          <img
            key={key}
            src={ARTWORK_MAP[key]}
            alt=""
            style={{
              WebkitMaskImage:
                'linear-gradient(to left, transparent 0%, black 22%, black 72%, transparent 100%)',
              maskImage:
                'linear-gradient(to left, transparent 0%, black 22%, black 72%, transparent 100%)',
            }}
            className={`absolute inset-y-0 ${rightClass} ${widthClass} h-full object-cover object-right mix-blend-multiply opacity-75`}
          />
        );
      })}

      {/* Extra non-artwork sports rendered as crisp translucent dark-emerald vector silhouettes */}
      {extraSports.slice(0, primaryKey ? 2 : 3).map((sportName, idx) => {
        const positionClass = primaryKey
          ? idx === 0
            ? 'right-[28%] bottom-5 w-20 h-20 sm:w-24 sm:h-24'
            : 'right-[48%] bottom-5 w-16 h-16 sm:w-20 sm:h-20'
          : idx === 0
            ? 'right-5 top-1/2 -translate-y-1/2 w-28 h-28 sm:w-36 sm:h-36'
            : idx === 1
              ? 'right-[30%] bottom-5 w-20 h-20 sm:w-24 sm:h-24'
              : 'right-[50%] bottom-6 w-16 h-16 sm:w-20 sm:h-20';
        return (
          <ExtraSportGlyph
            key={sportName}
            sportName={sportName}
            className={`absolute text-[#022417]/60 ${positionClass}`}
          />
        );
      })}

      {/* Soft left gradient scrim so player name, ID and metadata stay crisp on any sport combo */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#022417]/88 via-[#033221]/45 to-transparent" />
    </div>
  );
});
