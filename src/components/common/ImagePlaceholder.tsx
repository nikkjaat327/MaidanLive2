import { type PlaceholderVariant } from '../../constants/branding.ts';
import { AppImage } from './AppImage.tsx';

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
  loading = 'lazy',
  maxWidth = 720,
}: ImagePlaceholderProps) {
  return (
    <AppImage
      src={src}
      alt={alt}
      variant={variant}
      fallbackMode="placeholder"
      className={className}
      imgClassName={imgClassName}
      loading={loading}
      maxWidth={maxWidth}
      showSkeleton={false}
    />
  );
}
