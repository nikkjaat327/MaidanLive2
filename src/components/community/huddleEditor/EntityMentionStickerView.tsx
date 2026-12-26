import React, { useState } from 'react';
import { Shield, GraduationCap, Trophy, BadgeCheck } from 'lucide-react';
import type { EntityMentionStyleVariant } from './types';
import { resolveApiMediaUrl } from '../../../services/api/httpClient';

interface EntityMentionStickerViewProps {
  entityType: 'team' | 'academy' | 'tournament';
  name: string;
  logoUrl?: string;
  isVerified?: boolean;
  styleVariant?: EntityMentionStyleVariant | string;
  onPress?: () => void;
  className?: string;
}

export function getEntityMentionStyleClasses(variant?: string): {
  container: string;
  text: string;
  prefix: string;
} {
  switch (variant) {
    case 'orange-accent':
      return {
        container: 'bg-[#FF6B00] border border-orange-300/70 shadow-lg shadow-orange-600/40',
        text: 'text-white',
        prefix: 'text-white/90',
      };
    case 'white-pill':
      return {
        container: 'bg-white border border-white/80 shadow-xl',
        text: 'text-[#0B0F19]',
        prefix: 'text-[#FF6B00]',
      };
    case 'outline-neon':
      return {
        container: 'bg-black/45 border-2 border-[#FF6B00] backdrop-blur-md shadow-[0_0_20px_rgba(255,107,0,0.45)]',
        text: 'text-white',
        prefix: 'text-[#FF6B00]',
      };
    case 'glass-dark':
    default:
      return {
        container: 'bg-[#0F1420]/82 border border-white/25 backdrop-blur-md shadow-2xl',
        text: 'text-white',
        prefix: 'text-[#FF6B00]',
      };
  }
}

export const EntityMentionStickerView: React.FC<EntityMentionStickerViewProps> = ({
  entityType,
  name,
  logoUrl,
  isVerified,
  styleVariant = 'glass-dark',
  onPress,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);
  const styles = getEntityMentionStyleClasses(styleVariant);
  const Wrapper: React.ElementType = onPress ? 'button' : 'div';
  const Icon =
    entityType === 'team' ? Shield : entityType === 'academy' ? GraduationCap : Trophy;
  const resolvedLogo = logoUrl && !imgError ? resolveApiMediaUrl(logoUrl) : '';

  return (
    <Wrapper
      {...(onPress ? { type: 'button', onClick: onPress } : {})}
      className={`inline-flex max-w-[260px] items-center gap-2 rounded-full pl-2 pr-3.5 py-1.5 transition-transform active:scale-95 ${styles.container} ${className}`}
    >
      <div className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/15">
        {resolvedLogo ? (
          <img
            src={resolvedLogo}
            alt={name}
            onError={() => setImgError(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <Icon className={`h-3.5 w-3.5 ${styles.prefix}`} />
        )}
      </div>
      <span className={`truncate text-sm font-extrabold tracking-tight ${styles.text}`}>
        <span className={`mr-0.5 ${styles.prefix}`}>@</span>
        {name}
      </span>
      {isVerified && (
        <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#0095F6]" />
      )}
    </Wrapper>
  );
};
