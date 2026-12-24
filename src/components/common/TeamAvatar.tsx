import { AppImage } from './AppImage.tsx';

interface TeamAvatarProps {
  name: string;
  logoUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  variant?: 'team' | 'player';
  fallbackMode?: 'initials' | 'placeholder';
  className?: string;
  fallbackClassName?: string;
}

export function TeamAvatar({
  name,
  logoUrl,
  size = 'md',
  variant = 'team',
  fallbackMode = 'initials',
  className,
  fallbackClassName,
}: TeamAvatarProps) {
  const dims =
    size === 'xs'
      ? 'w-6 h-6 text-[10px]'
      : size === 'sm'
        ? 'w-8 h-8 text-xs'
        : size === 'lg'
          ? 'w-12 h-12 text-base'
          : 'w-10 h-10 text-sm';

  const targetWidth = size === 'xs' ? 64 : size === 'sm' ? 96 : size === 'lg' ? 192 : 128;

  return (
    <AppImage
      src={logoUrl}
      name={name || (variant === 'player' ? 'P' : 'TM')}
      alt={`${name} ${variant === 'player' ? 'avatar' : 'logo'}`}
      variant={variant}
      fallbackMode={fallbackMode}
      maxWidth={targetWidth}
      showSkeleton={false}
      className={className || `${dims} rounded-lg border shrink-0`}
      imgClassName="w-full h-full object-cover bg-white"
      fallbackClassName={fallbackClassName || 'border-slate-700/80 bg-[#111827] text-white font-display'}
    />
  );
}
