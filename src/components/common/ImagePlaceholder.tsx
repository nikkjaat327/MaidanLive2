import { useEffect, useState } from 'react';
import { PLACEHOLDER_ASSETS, type PlaceholderVariant } from '../../constants/branding.ts';

interface ImagePlaceholderProps {
  src?: string | null;
  alt: string;
  variant: PlaceholderVariant;
  className?: string;
  imgClassName?: string;
  placeholderClassName?: string;
  loading?: 'lazy' | 'eager';
}

export function ImagePlaceholder({
  src,
  alt,
  variant,
  className = '',
  imgClassName = 'w-full h-full object-cover',
  placeholderClassName = 'w-full h-full object-contain',
  loading = 'lazy',
}: ImagePlaceholderProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const cleanSrc = typeof src === 'string' ? src.trim() : '';
  const showFallback = !cleanSrc || failed;
  const fallbackSrc = PLACEHOLDER_ASSETS[variant];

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
          className={`${placeholderClassName} select-none`}
        />
      ) : (
        <img
          src={cleanSrc}
          alt={alt}
          loading={loading}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={imgClassName}
        />
      )}
    </div>
  );
}
