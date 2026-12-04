import { useEffect, useState } from 'react';
import { PLACEHOLDER_ASSETS } from '../../constants/branding.ts';
import { useEnvAssets } from '../../hooks/useEnvAssets.ts';
import { optimizeThumbnailImageUrl } from '../../utils/imageOptimize.ts';

interface TeamAvatarProps {
  name: string;
  logoUrl?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'team' | 'player';
  fallbackMode?: 'initials' | 'placeholder';
}

export function TeamAvatar({
  name,
  logoUrl,
  size = 'md',
  variant = 'team',
  fallbackMode = 'initials',
}: TeamAvatarProps) {
  const { placeholderAssets } = useEnvAssets();
  const [imgError, setImgError] = useState(false);
  const [envFallbackFailed, setEnvFallbackFailed] = useState(false);

  const envPlaceholder = variant === 'player' ? placeholderAssets.player : placeholderAssets.team;
  const bundledPlaceholder = variant === 'player' ? PLACEHOLDER_ASSETS.player : PLACEHOLDER_ASSETS.team;

  useEffect(() => {
    setImgError(false);
  }, [logoUrl]);

  useEffect(() => {
    setEnvFallbackFailed(false);
  }, [envPlaceholder]);

  const dims =
    size === 'sm'
      ? 'w-8 h-8 text-xs'
      : size === 'lg'
        ? 'w-12 h-12 text-base'
        : 'w-10 h-10 text-sm';

  const initials = (name || 'T')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  const targetWidth = size === 'sm' ? 96 : size === 'lg' ? 192 : 128;
  const optimizedLogoUrl = optimizeThumbnailImageUrl(logoUrl, targetWidth);

  if (optimizedLogoUrl && !imgError) {
    return (
      <img
        src={optimizedLogoUrl}
        alt={`${name} ${variant === 'player' ? 'avatar' : 'logo'}`}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${dims} rounded-lg object-cover border border-slate-200 bg-white shrink-0`}
      />
    );
  }

  if (fallbackMode === 'placeholder') {
    const fallbackSrc = !envFallbackFailed ? envPlaceholder : bundledPlaceholder;
    return (
      <img
        src={fallbackSrc}
        alt={`${name} placeholder`}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => {
          if (fallbackSrc !== bundledPlaceholder) setEnvFallbackFailed(true);
        }}
        className={`${dims} rounded-lg object-cover border border-slate-200 bg-[#111827] shrink-0`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${dims} rounded-lg bg-[#111827] text-white font-display font-bold flex items-center justify-center shrink-0 tracking-tight border border-slate-800`}
    >
      {initials || (variant === 'player' ? 'PL' : 'TM')}
    </div>
  );
}
