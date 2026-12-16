import { useEffect, useMemo, useState } from 'react';
import { resolveApiMediaUrl } from '../../services/api/httpClient.ts';
import { resolveVideoPosterUrl } from '../../utils/mediaProcessing.ts';
import { AppImage } from './AppImage.tsx';

export interface VideoThumbnailProps {
  videoUrl?: string | null;
  thumbnailUrl?: string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
  fallbackClassName?: string;
  maxWidth?: number;
  loading?: 'lazy' | 'eager';
  draggable?: boolean;
  allowTransientBlob?: boolean;
}

const MAX_FRAME_CACHE_ENTRIES = 160;
const capturedFrameCache = new Map<string, string>();
const captureFailedUrls = new Set<string>();
const inFlightCaptures = new Map<string, Promise<string | null>>();

function rememberCapturedFrame(videoSrc: string, dataUrl: string) {
  if (capturedFrameCache.size >= MAX_FRAME_CACHE_ENTRIES) {
    const oldestKey = capturedFrameCache.keys().next().value;
    if (oldestKey) capturedFrameCache.delete(oldestKey);
  }
  capturedFrameCache.set(videoSrc, dataUrl);
}

function isFrameVisiblyNonEmpty(ctx: CanvasRenderingContext2D, w: number, h: number): boolean {
  try {
    const sw = Math.min(24, w);
    const sh = Math.min(24, h);
    const data = ctx.getImageData(0, 0, sw, sh).data;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] > 8 && (data[i] > 10 || data[i + 1] > 10 || data[i + 2] > 10)) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

function captureFirstVideoFrameDataUrl(videoSrc: string): Promise<string | null> {
  const existing = capturedFrameCache.get(videoSrc);
  if (existing) return Promise.resolve(existing);
  if (captureFailedUrls.has(videoSrc) || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  const pending = inFlightCaptures.get(videoSrc);
  if (pending) return pending;

  const task = new Promise<string | null>((resolve) => {
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.preload = 'auto';
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');

    let done = false;
    let fallbackTimer = 0;

    const cleanup = () => {
      window.clearTimeout(timeout);
      window.clearTimeout(fallbackTimer);
      video.onloadedmetadata = null;
      video.onloadeddata = null;
      video.oncanplay = null;
      video.onseeked = null;
      video.onerror = null;
      try {
        video.pause();
        video.removeAttribute('src');
        video.load();
      } catch {
        // ignore
      }
    };

    const finish = (result: string | null) => {
      if (done) return;
      done = true;
      cleanup();
      inFlightCaptures.delete(videoSrc);
      if (result) {
        rememberCapturedFrame(videoSrc, result);
      } else {
        captureFailedUrls.add(videoSrc);
      }
      resolve(result);
    };

    const tryDraw = (allowDark = false): boolean => {
      if (done) return true;
      try {
        if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
          const canvas = document.createElement('canvas');
          const scale = Math.min(1, 560 / video.videoWidth);
          canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
          canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) return false;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          if (!allowDark && !isFrameVisiblyNonEmpty(ctx, canvas.width, canvas.height)) {
            return false;
          }
          const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
          if (dataUrl && dataUrl.startsWith('data:image/')) {
            finish(dataUrl);
            return true;
          }
        }
      } catch {
        // SecurityError on cross-origin canvas taint or encoding error -> fail immediately so inline <video> fallback can render
        finish(null);
        return true;
      }
      return false;
    };

    const timeout = window.setTimeout(() => {
      if (!tryDraw(true)) {
        finish(null);
      }
    }, 6500);

    const scheduleCheck = () => {
      if (fallbackTimer || done) return;
      fallbackTimer = window.setTimeout(() => {
        if (!done && !tryDraw(true)) {
          finish(null);
        }
      }, 1400);
    };

    video.onloadedmetadata = () => {
      const target = Number.isFinite(video.duration) && video.duration > 0.7 ? 0.4 : 0;
      try {
        video.currentTime = target;
      } catch {
        // wait for loadeddata/canplay
      }
      void video.play().catch(() => {});
      scheduleCheck();
    };

    video.onloadeddata = () => {
      if (!tryDraw(false)) scheduleCheck();
    };

    video.oncanplay = () => {
      if (!tryDraw(false)) scheduleCheck();
    };

    video.onseeked = () => {
      if (!tryDraw(false)) scheduleCheck();
    };

    video.onerror = () => finish(null);
    video.src = videoSrc;
  });

  inFlightCaptures.set(videoSrc, task);
  return task;
}

function buildVideoFramePreviewSrc(videoSrc: string): string {
  if (!videoSrc) return '';
  return videoSrc.includes('#') ? videoSrc : `${videoSrc}#t=0.1`;
}

export function VideoThumbnail({
  videoUrl,
  thumbnailUrl,
  alt,
  className = '',
  imgClassName = 'w-full h-full object-cover',
  fallbackClassName = '',
  maxWidth = 480,
  loading = 'lazy',
  draggable = false,
  allowTransientBlob = false,
}: VideoThumbnailProps) {
  const posterSrc = useMemo(
    () => resolveVideoPosterUrl(videoUrl, thumbnailUrl, { allowTransientBlob }),
    [videoUrl, thumbnailUrl, allowTransientBlob]
  );

  const resolvedVideoSrc = useMemo(
    () => resolveApiMediaUrl(videoUrl, { allowTransientBlob: true }),
    [videoUrl]
  );

  const [posterFailed, setPosterFailed] = useState(false);
  const [capturedUrl, setCapturedUrl] = useState<string>(() =>
    resolvedVideoSrc ? capturedFrameCache.get(resolvedVideoSrc) || '' : ''
  );
  const [captureAttempted, setCaptureAttempted] = useState(false);
  const [nativeVideoFailed, setNativeVideoFailed] = useState(false);

  useEffect(() => {
    setPosterFailed(false);
    setCaptureAttempted(false);
    setNativeVideoFailed(false);
    setCapturedUrl(resolvedVideoSrc ? capturedFrameCache.get(resolvedVideoSrc) || '' : '');
  }, [posterSrc, resolvedVideoSrc]);

  const needsClientRecovery = Boolean(resolvedVideoSrc) && (!posterSrc || posterFailed);

  useEffect(() => {
    if (!needsClientRecovery || capturedUrl || captureAttempted || !resolvedVideoSrc) {
      return;
    }
    let cancelled = false;
    void captureFirstVideoFrameDataUrl(resolvedVideoSrc).then((dataUrl) => {
      if (cancelled) return;
      if (dataUrl) {
        setCapturedUrl(dataUrl);
      }
      setCaptureAttempted(true);
    });
    return () => {
      cancelled = true;
    };
  }, [needsClientRecovery, capturedUrl, captureAttempted, resolvedVideoSrc]);

  if (posterSrc && !posterFailed) {
    return (
      <AppImage
        src={posterSrc}
        alt={alt}
        variant="video"
        maxWidth={maxWidth}
        loading={loading}
        draggable={draggable}
        allowTransientBlob={allowTransientBlob}
        className={className}
        imgClassName={imgClassName}
        fallbackClassName={fallbackClassName}
        onLoadError={() => setPosterFailed(true)}
      />
    );
  }

  if (capturedUrl) {
    return (
      <AppImage
        src={capturedUrl}
        alt={alt}
        variant="video"
        maxWidth={maxWidth}
        loading={loading}
        draggable={draggable}
        allowTransientBlob
        className={className}
        imgClassName={imgClassName}
        fallbackClassName={fallbackClassName}
        onLoadError={() => setCapturedUrl('')}
      />
    );
  }

  if (resolvedVideoSrc && !nativeVideoFailed) {
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <video
          src={buildVideoFramePreviewSrc(resolvedVideoSrc)}
          muted
          playsInline
          preload="metadata"
          disablePictureInPicture
          aria-label={alt}
          onError={() => setNativeVideoFailed(true)}
          className={`pointer-events-none ${imgClassName}`}
        />
      </div>
    );
  }

  return (
    <AppImage
      src={undefined}
      alt={alt}
      variant="video"
      maxWidth={maxWidth}
      loading={loading}
      draggable={draggable}
      className={className}
      imgClassName={imgClassName}
      fallbackClassName={fallbackClassName}
    />
  );
}
