import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ImageOff, RefreshCw, Shield, Trophy, User } from 'lucide-react';
import { PLACEHOLDER_ASSETS, type PlaceholderVariant } from '../../constants/branding.ts';
import { useEnvAssets } from '../../hooks/useEnvAssets.ts';
import { resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import {
  buildCloudinaryBlurPlaceholderUrl,
  buildImageSrcSet,
  optimizeThumbnailImageUrl,
} from '../../utils/imageOptimize.ts';
import {
  getCachedImageEntry,
  isImageKnownFailed,
  markImageFailed,
  markImageLoaded,
  withImageRetryParam,
} from '../../utils/imageCache.ts';
import { useLowDataMode } from '../../utils/viewerPreferences.ts';
import { getNextYouTubeThumbnailFallback } from '../../utils/youtube.ts';

export type AppImageVariant =
  | 'avatar'
  | 'player'
  | 'team'
  | 'academy'
  | 'tournament'
  | 'post'
  | 'video'
  | 'generic';

export interface AppImageProps {
  src?: string | null;
  alt: string;
  name?: string;
  variant?: AppImageVariant;
  fallbackMode?: 'auto' | 'initials' | 'placeholder' | 'icon';
  singleInitial?: boolean;
  className?: string;
  imgClassName?: string;
  fallbackClassName?: string;
  loading?: 'lazy' | 'eager';
  maxWidth?: number;
  srcSetWidths?: number[];
  allowTransientBlob?: boolean;
  maxRetries?: number;
  showRetryButton?: boolean;
  showSkeleton?: boolean;
  draggable?: boolean;
  fetchPriority?: 'high' | 'low' | 'auto';
  onClick?: React.MouseEventHandler<HTMLElement>;
  onDoubleClick?: React.MouseEventHandler<HTMLElement>;
  onLoadSuccess?: (dims: { width: number; height: number }) => void;
  onLoadError?: () => void;
}

function getDefaultMaxWidth(variant: AppImageVariant): number {
  switch (variant) {
    case 'avatar':
      return 160;
    case 'player':
    case 'team':
      return 240;
    case 'academy':
    case 'tournament':
      return 720;
    case 'post':
    case 'video':
    case 'generic':
    default:
      return 960;
  }
}

function mapPlaceholderVariant(variant: AppImageVariant): PlaceholderVariant | null {
  switch (variant) {
    case 'player':
      return 'player';
    case 'team':
      return 'team';
    case 'tournament':
      return 'tournament';
    case 'video':
      return 'video';
    case 'academy':
      return 'tournament';
    default:
      return null;
  }
}

function computeInitials(raw?: string, singleLetter = false): string {
  const clean = String(raw || '').trim();
  if (!clean) return '';
  if (singleLetter) {
    const cleaned = clean.replace(/^[^\p{L}\p{N}]+/gu, '');
    const chars = Array.from(cleaned || clean);
    return (chars[0] || '').toUpperCase();
  }
  const letterParts = clean
    .split(/\s+/)
    .map((part) => part.replace(/^[^\p{L}\p{N}]+/gu, ''))
    .filter(Boolean);
  if (letterParts.length > 0) {
    return letterParts
      .slice(0, 2)
      .map((part) => (Array.from(part)[0] || '').toUpperCase())
      .join('');
  }
  return Array.from(clean)
    .filter((ch) => ch.trim().length > 0)
    .slice(0, 1)
    .join('')
    .toUpperCase();
}

export function AppImage({
  src,
  alt,
  name,
  variant = 'generic',
  fallbackMode = 'auto',
  singleInitial = false,
  className = '',
  imgClassName = 'w-full h-full object-cover',
  fallbackClassName = '',
  loading = 'lazy',
  maxWidth,
  srcSetWidths,
  allowTransientBlob = false,
  maxRetries = 2,
  showRetryButton = false,
  showSkeleton = variant !== 'avatar',
  draggable = false,
  fetchPriority,
  onClick,
  onDoubleClick,
  onLoadSuccess,
  onLoadError,
}: AppImageProps) {
  const { placeholderAssets } = useEnvAssets();
  const { lowDataMode } = useLowDataMode();
  const rawWidth = maxWidth ?? getDefaultMaxWidth(variant);
  const effectiveWidth = lowDataMode ? Math.min(rawWidth, 480) : rawWidth;
  const qualityOpt = lowDataMode ? ('auto:eco' as const) : undefined;

  const resolvedBaseUrl = useMemo(
    () => resolveApiMediaUrl(src, { allowTransientBlob }),
    [src, allowTransientBlob]
  );

  const optimizedUrl = useMemo(
    () => optimizeThumbnailImageUrl(resolvedBaseUrl, effectiveWidth, { quality: qualityOpt }),
    [resolvedBaseUrl, effectiveWidth, qualityOpt]
  );

  const lqipUrl = useMemo(
    () => buildCloudinaryBlurPlaceholderUrl(resolvedBaseUrl),
    [resolvedBaseUrl]
  );

  const srcSet = useMemo(() => {
    if (!srcSetWidths || srcSetWidths.length <= 1) return undefined;
    const cappedWidths = lowDataMode ? srcSetWidths.filter((w) => w <= 480) : srcSetWidths;
    return cappedWidths.length > 1
      ? buildImageSrcSet(resolvedBaseUrl, cappedWidths, { quality: qualityOpt })
      : undefined;
  }, [resolvedBaseUrl, srcSetWidths, lowDataMode, qualityOpt]);

  const cachedAlreadyLoaded = useMemo(() => {
    if (!optimizedUrl) return false;
    return getCachedImageEntry(optimizedUrl)?.status === 'loaded';
  }, [optimizedUrl]);

  const cachedAlreadyFailed = useMemo(() => {
    if (!optimizedUrl) return false;
    return isImageKnownFailed(optimizedUrl);
  }, [optimizedUrl]);

  const isLocalBackendMedia = Boolean(
    optimizedUrl &&
      (optimizedUrl.includes('/api/community/media/files/') ||
        optimizedUrl.includes('/api/community/media/thumbnail/'))
  );
  const effectiveMaxRetries = isLocalBackendMedia ? 0 : maxRetries;

  const [retryCount, setRetryCount] = useState(0);
  const [ytFallbackUrl, setYtFallbackUrl] = useState('');
  const [loaded, setLoaded] = useState(cachedAlreadyLoaded);
  const [exhausted, setExhausted] = useState(cachedAlreadyFailed);
  const [manualNonce, setManualNonce] = useState(0);
  const [envFallbackFailed, setEnvFallbackFailed] = useState(false);
  const retryTimerRef = useRef<number | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const reportedLoadSrcRef = useRef<string>('');

  useEffect(() => {
    if (retryTimerRef.current) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    reportedLoadSrcRef.current = '';
    setRetryCount(0);
    setYtFallbackUrl('');
    setExhausted(Boolean(optimizedUrl && isImageKnownFailed(optimizedUrl)));
    setLoaded(Boolean(optimizedUrl && getCachedImageEntry(optimizedUrl)?.status === 'loaded'));
  }, [optimizedUrl]);

  useEffect(() => {
    return () => {
      if (retryTimerRef.current) {
        window.clearTimeout(retryTimerRef.current);
      }
    };
  }, []);

  const attemptNumber = retryCount + manualNonce * (maxRetries + 1);
  const baseActiveUrl = ytFallbackUrl || optimizedUrl;
  const activeSrc = useMemo(() => {
    if (!baseActiveUrl) return '';
    return attemptNumber > 0 ? withImageRetryParam(baseActiveUrl, attemptNumber) : baseActiveUrl;
  }, [baseActiveUrl, attemptNumber]);

  const placeholderKey = mapPlaceholderVariant(variant);
  const envPlaceholder = placeholderKey ? placeholderAssets[placeholderKey] : '';
  const bundledPlaceholder = placeholderKey ? PLACEHOLDER_ASSETS[placeholderKey] : '';

  const effectiveFallbackMode = useMemo(() => {
    if (fallbackMode !== 'auto') return fallbackMode;
    if (variant === 'avatar' || variant === 'team' || variant === 'player') return 'initials';
    if (placeholderKey) return 'placeholder';
    return 'icon';
  }, [fallbackMode, variant, placeholderKey]);

  const initials = computeInitials(
    name || alt,
    singleInitial || variant === 'player' || variant === 'avatar'
  );

  function handleImgLoad(e: React.SyntheticEvent<HTMLImageElement>) {
    const img = e.currentTarget;
    if (optimizedUrl) {
      markImageLoaded(optimizedUrl, { width: img.naturalWidth, height: img.naturalHeight });
    }
    reportedLoadSrcRef.current = activeSrc;
    setLoaded(true);
    setExhausted(false);
    onLoadSuccess?.({ width: img.naturalWidth, height: img.naturalHeight });
  }

  useEffect(() => {
    const img = imgRef.current;
    if (!activeSrc || !img || reportedLoadSrcRef.current === activeSrc) return;
    if (img.complete && img.naturalWidth > 0) {
      if (optimizedUrl) {
        markImageLoaded(optimizedUrl, { width: img.naturalWidth, height: img.naturalHeight });
      }
      reportedLoadSrcRef.current = activeSrc;
      setLoaded(true);
      setExhausted(false);
      onLoadSuccess?.({ width: img.naturalWidth, height: img.naturalHeight });
    }
  }, [activeSrc, optimizedUrl]);

  function handleImgError() {
    const nextYt = getNextYouTubeThumbnailFallback(baseActiveUrl);
    if (nextYt) {
      setRetryCount(0);
      setYtFallbackUrl(nextYt);
      return;
    }
    if (
      retryCount < effectiveMaxRetries &&
      optimizedUrl &&
      !optimizedUrl.startsWith('data:') &&
      !optimizedUrl.startsWith('blob:')
    ) {
      const delayMs = retryCount === 0 ? 350 : 950;
      if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = window.setTimeout(() => {
        setRetryCount((prev) => prev + 1);
      }, delayMs);
      return;
    }
    if (optimizedUrl) {
      markImageFailed(optimizedUrl);
    }
    setExhausted(true);
    onLoadError?.();
  }

  function handleManualRetry(e: React.MouseEvent) {
    e.stopPropagation();
    setExhausted(false);
    setLoaded(false);
    setRetryCount(0);
    setManualNonce((n) => n + 1);
  }

  const showFallback = !activeSrc || exhausted;

  if (showFallback) {
    if (effectiveFallbackMode === 'placeholder' && placeholderKey) {
      const placeholderSrc = !envFallbackFailed && envPlaceholder ? envPlaceholder : bundledPlaceholder;
      return (
        <div
          onClick={onClick}
          onDoubleClick={onDoubleClick}
          className={`relative overflow-hidden flex items-center justify-center bg-[#111827] ${className} ${fallbackClassName}`}
        >
          <img
            src={placeholderSrc}
            alt={alt}
            loading={loading}
            decoding="async"
            referrerPolicy="no-referrer"
            draggable={draggable}
            onError={() => {
              if (placeholderSrc !== bundledPlaceholder) setEnvFallbackFailed(true);
            }}
            className="w-full h-full object-contain select-none opacity-85"
          />
          {showRetryButton && activeSrc && (
            <button
              type="button"
              onClick={handleManualRetry}
              className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/75 text-white text-[11px] font-semibold hover:bg-black"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          )}
        </div>
      );
    }

    if (effectiveFallbackMode === 'initials') {
      const isAvatarStyle = variant === 'avatar';
      const defaultTone = fallbackClassName
        ? ''
        : isAvatarStyle
          ? 'bg-gradient-to-br from-[#FF8A1F] to-[#EA580C] text-white'
          : 'bg-[#111827] text-white';
      return (
        <div
          aria-label={alt}
          onClick={onClick}
          onDoubleClick={onDoubleClick}
          className={`relative overflow-hidden flex items-center justify-center font-bold select-none shrink-0 ${defaultTone} ${className} ${fallbackClassName}`}
        >
          {initials ? (
            <span className="leading-none tracking-tight">{initials}</span>
          ) : variant === 'team' ? (
            <Shield className="w-1/2 h-1/2 opacity-80" />
          ) : variant === 'tournament' ? (
            <Trophy className="w-1/2 h-1/2 opacity-80" />
          ) : (
            <User className="w-1/2 h-1/2 opacity-85" />
          )}
        </div>
      );
    }

    return (
      <div
        aria-label={alt}
        onClick={onClick}
        onDoubleClick={onDoubleClick}
        className={`relative overflow-hidden flex flex-col items-center justify-center gap-1.5 bg-slate-900 text-slate-400 select-none ${className} ${fallbackClassName}`}
      >
        <ImageOff className="w-6 h-6 opacity-70" />
        {showRetryButton && activeSrc && (
          <button
            type="button"
            onClick={handleManualRetry}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Tap to retry</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      className={`relative overflow-hidden ${className}`}
    >
      {!loaded && lqipUrl && (
        <img
          src={lqipUrl}
          alt=""
          aria-hidden="true"
          decoding="async"
          referrerPolicy="no-referrer"
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover scale-105 blur-md opacity-70 pointer-events-none"
        />
      )}
      {!loaded && showSkeleton && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-slate-200/80 dark:bg-slate-800/70 animate-pulse pointer-events-none"
        />
      )}
      <img
        ref={imgRef}
        src={activeSrc}
        srcSet={attemptNumber === 0 ? srcSet : undefined}
        alt={alt}
        loading={loading}
        decoding="async"
        referrerPolicy="no-referrer"
        draggable={draggable}
        {...(fetchPriority ? { fetchPriority } : {})}
        onLoad={handleImgLoad}
        onError={handleImgError}
        className={`${imgClassName} transition-opacity duration-200 ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
}
