import { useEffect, useState } from 'react';
import { BRAND_ASSETS } from '../../constants/branding.ts';
import { useEnvAssets } from '../../hooks/useEnvAssets.ts';

export type BrandLogoVariant = 'mark' | 'white' | 'horizontal' | 'auto';
export type BrandLogoSize = 'xs' | 'sm' | 'md' | 'lg';

interface BrandLogoProps {
  variant?: BrandLogoVariant;
  themeTone?: 'light' | 'dark';
  size?: BrandLogoSize;
  showWordmark?: boolean;
  wordmarkClassName?: string;
  className?: string;
  imgClassName?: string;
  alt?: string;
  useEnvOverride?: boolean;
}

const MARK_SIZE_CLASSES: Record<BrandLogoSize, string> = {
  xs: 'h-7',
  sm: 'h-8',
  md: 'h-9',
  lg: 'h-12',
};

const HORIZONTAL_SIZE_CLASSES: Record<BrandLogoSize, string> = {
  xs: 'h-7',
  sm: 'h-8',
  md: 'h-9',
  lg: 'h-12',
};

const WORDMARK_SIZE_CLASSES: Record<BrandLogoSize, string> = {
  xs: 'text-[15px]',
  sm: 'text-[17px]',
  md: 'text-xl',
  lg: 'text-2xl',
};

export function BrandLogo({
  variant = 'auto',
  themeTone = 'light',
  size = 'md',
  showWordmark = true,
  wordmarkClassName,
  className = '',
  imgClassName = '',
  alt = 'MaidanLive',
  useEnvOverride = true,
}: BrandLogoProps) {
  const { brandAssets } = useEnvAssets();
  const [envFailed, setEnvFailed] = useState(false);

  const resolvedVariant: Exclude<BrandLogoVariant, 'auto'> =
    variant === 'auto'
      ? themeTone === 'dark'
        ? 'white'
        : showWordmark
          ? 'horizontal'
          : 'mark'
      : variant;

  const bundledSrc =
    resolvedVariant === 'white'
      ? BRAND_ASSETS.logoWhite
      : resolvedVariant === 'horizontal'
        ? BRAND_ASSETS.logoHorizontal
        : BRAND_ASSETS.logo;

  const envResolvedSrc =
    resolvedVariant === 'white'
      ? brandAssets.logoWhite
      : resolvedVariant === 'horizontal'
        ? brandAssets.logoHorizontal
        : brandAssets.logo;

  useEffect(() => {
    setEnvFailed(false);
  }, [envResolvedSrc]);

  const activeSrc = useEnvOverride && !envFailed ? envResolvedSrc : bundledSrc;
  const isHorizontal = resolvedVariant === 'horizontal';
  const heightClass = isHorizontal ? HORIZONTAL_SIZE_CLASSES[size] : MARK_SIZE_CLASSES[size];
  const shouldRenderTextWordmark = showWordmark && !isHorizontal;
  const resolvedWordmarkColor =
    wordmarkClassName ||
    (themeTone === 'dark' || resolvedVariant === 'white' ? 'text-white' : 'text-slate-900');

  return (
    <span className={`inline-flex items-center gap-2 shrink-0 select-none ${className}`}>
      <img
        src={activeSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => {
          if (activeSrc !== bundledSrc) setEnvFailed(true);
        }}
        className={`${heightClass} w-auto max-w-full object-contain shrink-0 ${imgClassName}`}
      />
      {shouldRenderTextWordmark && (
        <span
          className={`font-display font-extrabold tracking-wide uppercase leading-none ${WORDMARK_SIZE_CLASSES[size]} ${resolvedWordmarkColor}`}
        >
          MAIDAN<span className="text-[#F47719]">LIVE</span>
        </span>
      )}
    </span>
  );
}
