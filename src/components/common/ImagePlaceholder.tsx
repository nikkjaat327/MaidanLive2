import { useEffect, useState } from 'react';
import { PLACEHOLDER_ASSETS, type PlaceholderVariant } from '../../constants/branding.ts';
import { useEnvAssets } from '../../hooks/useEnvAssets.ts';
import { optimizeThumbnailImageUrl } from '../../utils/imageOptimize.ts';

interface ImagePlaceholderProps {
  src?: string | null;
  alt: string;
  variant: PlaceholderVariant;
  className?: string;
  imgClassName?: string;
  placeholderClassName?: string;
  loading?: 'lazy' | 'eager';
  maxWidth?: number;
}

export function ImagePlaceholder({
  src,
  alt,
  variant,
  className = '',
  imgClassName = 'w-full h-full object-cover',
  placeholderClassName = 'w-full h-full object-contain',
  loading = 'lazy',
  maxWidth = 720,
}: ImagePlaceholderProps) {
  const { placeholderAssets } = useEnvAssets();
  const [failed, setFailed] = useState(false);
  const [envFallbackFailed, setEnvFallbackFailed] = useState(false);

  const envFallbackSrc = placeholderAssets[variant];
  const bundledFallbackSrc = PLACEHOLDER_ASSETS[variant];

  useEffect(() => {
    setFailed(false);
  }, [src]);

  useEffect(() => {
    setEnvFallbackFailed(false);
  }, [envFallbackSrc]);

  const cleanSrc = typeof src === 'string' ? src.trim() : '';
  const optimizedSrc = optimizeThumbnailImageUrl(cleanSrc, maxWidth);
  const showFallback = !cleanSrc || failed;
  const fallbackSrc = !envFallbackFailed ? envFallbackSrc : bundledFallbackSrc;

  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center ${
        showFallback ? 'bg-[#111827]' : ''
      } ${className}`}
    >
      {showFallback ? (
        <img
          src={fallbackSrc}
          alt={alt}
          loading={loading}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => {
            if (fallbackSrc !== bundledFallbackSrc) {
              setEnvFallbackFailed(true);
            }
          }}
          className={`${placeholderClassName} select-none`}
        />
      ) : (
        <img
          src={optimizedSrc || cleanSrc}
          alt={alt}
          loading={loading}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={imgClassName}
        />
      )}
    </div>
  );
}
