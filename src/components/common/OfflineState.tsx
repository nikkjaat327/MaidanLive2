import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { EMPTY_STATE_ASSETS } from '../../constants/branding.ts';
import { useEnvAssets } from '../../hooks/useEnvAssets.ts';

interface OfflineStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  action?: React.ReactNode;
  className?: string;
}

export function OfflineState({
  title = 'You are offline',
  description = 'Check your mobile data or Wi-Fi connection to load live matches, streams, and updated scoreboards.',
  onRetry,
  retryLabel = 'Try Again',
  action,
  className = '',
}: OfflineStateProps) {
  const { emptyStateAssets } = useEnvAssets();
  const [envFailed, setEnvFailed] = useState(false);

  const envSrc = emptyStateAssets.internet;
  const bundledSrc = EMPTY_STATE_ASSETS.internet;

  useEffect(() => {
    setEnvFailed(false);
  }, [envSrc]);

  const illustrationSrc = !envFailed ? envSrc : bundledSrc;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center text-center py-10 px-6 bg-white border border-slate-200 rounded-xl ${className}`}
    >
      <img
        src={illustrationSrc}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        onError={() => {
          if (illustrationSrc !== bundledSrc) setEnvFailed(true);
        }}
        className="h-24 sm:h-28 w-auto object-contain mb-4 select-none opacity-95"
      />
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="text-sm text-slate-500 mt-1.5 max-w-md leading-relaxed">{description}</p>
      {(onRetry || action) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-[#F47719] text-white hover:bg-[#EA580C] transition-colors shadow-sm"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{retryLabel}</span>
            </button>
          )}
          {action}
        </div>
      )}
    </div>
  );
}
