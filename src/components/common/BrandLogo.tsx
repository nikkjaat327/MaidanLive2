import { useEffect, useState } from 'react';
import { BRAND_ASSETS } from '../../constants/branding.ts';
import { useEnvBrandLogo } from '../../hooks/useEnvBrandLogo.ts';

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
  xs: 'h-6',
  sm: 'h-7',
  md: 'h-8',
  lg: 'h-11',
};

const HORIZONTAL_SIZE_CLASSES: Record<BrandLogoSize, string> = {
  xs: 'h-7',
  sm: 'h-8',
  md: 'h-9',
  lg: 'h-12',
};

const WORDMARK_SIZE_CLASSES: Record<BrandLogoSize, string> = {
  xs: 'text-sm',
  sm: 'text-base',
  md: 'text-lg',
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
  const envLogo = useEnvBrandLogo();
  const [envFailed, setEnvFailed] = useState(false);

  useEffect(() => {
    setEnvFailed(false);
  }, [envLogo]);

  const effectiveEnvLogo = useEnvOverride && envLogo && !envFailed ? envLogo : '';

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

  const isHorizontal = !effectiveEnvLogo && resolvedVariant === 'horizontal';
  const heightClass = isHorizontal ? HORIZONTAL_SIZE_CLASSES[size] : MARK_SIZE_CLASSES[size];
  const shouldRenderTextWordmark = showWordmark && !isHorizontal;
  const resolvedWordmarkColor =
    wordmarkClassName || (themeTone === 'dark' || resolvedVariant === 'white' ? 'text-white' : 'text-slate-900');

  return (
    <span className={`inline-flex items-center gap-2 shrink-0 select-none ${className}`}>
      <img
        src={effectiveEnvLogo || bundledSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => {
          if (effectiveEnvLogo) setEnvFailed(true);
        }}
        className={`${heightClass} w-auto max-w-full object-contain shrink-0 ${imgClassName}`}
      />
      {shouldRenderTextWordmark && (
        <span
          className={`font-display font-bold tracking-tight leading-none ${WORDMARK_SIZE_CLASSES[size]} ${resolvedWordmarkColor}`}
        >
          Maidan<span className="text-[#F47719]">Live</span>
        </span>
      )}
    </span>
  );
}
