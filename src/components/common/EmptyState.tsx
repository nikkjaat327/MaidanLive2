import React, { useEffect, useState } from 'react';
import { EMPTY_STATE_ASSETS, type EmptyStateIllustration } from '../../constants/branding.ts';
import { useEnvAssets } from '../../hooks/useEnvAssets.ts';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  variant?: EmptyStateIllustration;
  hideIllustration?: boolean;
  className?: string;
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  variant = 'matches',
  hideIllustration = false,
  className = '',
}: EmptyStateProps) {
  const { emptyStateAssets } = useEnvAssets();
  const [envFailed, setEnvFailed] = useState(false);

  const envSrc = emptyStateAssets[variant] || emptyStateAssets.matches;
  const bundledSrc = EMPTY_STATE_ASSETS[variant] || EMPTY_STATE_ASSETS.matches;

  useEffect(() => {
    setEnvFailed(false);
  }, [envSrc]);

  const illustrationSrc = !envFailed ? envSrc : bundledSrc;

  return (
    <div
      className={`flex flex-col items-center justify-center text-center py-10 px-6 bg-white border border-slate-200 rounded-xl ${className}`}
    >
      {hideIllustration ? (
        icon ? (
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mb-4">
            {icon}
          </div>
        ) : null
      ) : (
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
      )}
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="text-sm text-slate-500 mt-1.5 max-w-md leading-relaxed">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
