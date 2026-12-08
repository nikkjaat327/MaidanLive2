import React, { useState } from 'react';
import { Award, Check, Copy, Send, Share2 } from 'lucide-react';
import { ShareCardModal, ShareCardPayload } from './ShareCardModal.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { openExternalUrl, shareNativeOrWeb } from '../../services/native/fileAndShareService.ts';

interface ShareButtonProps {
  title: string;
  text?: string;
  url?: string;
  compact?: boolean;
  variant?: 'default' | 'card-icon';
  cardOnly?: boolean;
  shareCardOnlyWithIconCopy?: boolean;
  iconLabel?: string;
  shareCard?: ShareCardPayload;
  onSendInChat?: () => void;
}

export function ShareButton({
  title,
  text,
  url,
  compact = false,
  variant = 'default',
  cardOnly = false,
  shareCardOnlyWithIconCopy = false,
  iconLabel,
  shareCard,
  onSendInChat,
}: ShareButtonProps) {
  const { language } = useLanguage();
  const isHi = language === 'hi';
  const [copied, setCopied] = useState(false);
  const [cardModalOpen, setCardModalOpen] = useState(false);

  const shareUrl =
    url || (typeof window !== 'undefined' ? window.location.href : 'https://maidanlive.app');
  const shareText = text ? `${title} — ${text}` : title;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`;

  async function handleNativeShare(e?: React.MouseEvent) {
    e?.preventDefault();
    e?.stopPropagation();
    const textWithLink = `${shareText}\n${shareUrl}`;
    const outcome = await shareNativeOrWeb({
      title,
      text: textWithLink,
      url: shareUrl,
    });
    if (outcome === 'copied') {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  }

  async function handleCopy(e?: React.MouseEvent) {
    e?.preventDefault();
    e?.stopPropagation();
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  function handleOpenCard(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (shareCard) {
      setCardModalOpen(true);
    } else {
      void handleNativeShare(e);
    }
  }

  return (
    <>
      {variant === 'card-icon' ? (
        <button
          type="button"
          onClick={handleOpenCard}
          aria-label={`${iconLabel || (isHi ? 'शेयर' : 'Share')} ${title}`}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/90 hover:bg-slate-800 text-white text-[11px] font-semibold transition-colors shadow-sm whitespace-nowrap"
        >
          {shareCard ? (
            <Award className="w-3 h-3 text-orange-400" />
          ) : (
            <Share2 className="w-3 h-3 text-orange-400" />
          )}
          <span>{iconLabel || (isHi ? 'शेयर' : 'Share')}</span>
        </button>
      ) : shareCardOnlyWithIconCopy && shareCard ? (
        <div
          className="inline-flex items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={handleOpenCard}
            className={`${
              compact ? 'min-h-[34px] px-3 py-1.5 text-xs' : 'min-h-[36px] px-3.5 py-1.5 text-xs'
            } inline-flex items-center gap-1.5 font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap`}
          >
            <Award className="w-3.5 h-3.5 text-orange-400" />
            <span>{isHi ? 'शेयर कार्ड' : 'Share Card'}</span>
          </button>
          <button
            type="button"
            onClick={(e) => void handleCopy(e)}
            aria-label={copied ? 'Copied link' : 'Copy link'}
            title={copied ? 'Copied' : 'Copy link'}
            className={`${
              compact ? 'min-h-[34px] w-[34px]' : 'min-h-[36px] w-[36px]'
            } inline-flex items-center justify-center text-slate-600 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors shrink-0`}
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>
      ) : cardOnly && shareCard ? (
        <button
          type="button"
          onClick={handleOpenCard}
          className={`${
            compact ? 'min-h-[34px] px-3 py-1.5 text-xs' : 'min-h-[36px] px-3.5 py-1.5 text-xs'
          } inline-flex items-center gap-1.5 font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap`}
        >
          <Award className="w-3.5 h-3.5 text-orange-400" />
          <span>{isHi ? 'शेयर कार्ड' : 'Share Card'}</span>
        </button>
      ) : (
        <div
          className="inline-flex flex-wrap items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          {shareCard && (
            <button
              type="button"
              onClick={handleOpenCard}
              className={`${
                compact ? 'min-h-[34px] px-2.5 py-1 text-xs' : 'min-h-[36px] px-3 py-1.5 text-xs'
              } inline-flex items-center gap-1.5 font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap`}
            >
              <Award className="w-3.5 h-3.5 text-orange-400" />
              <span>{isHi ? 'शेयर कार्ड' : 'Share Card'}</span>
            </button>
          )}

          {onSendInChat && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onSendInChat();
              }}
              className={`${
                compact ? 'min-h-[34px] px-2.5 py-1 text-xs' : 'min-h-[36px] px-3 py-1.5 text-xs'
              } inline-flex items-center gap-1.5 font-semibold text-[#EA580C] bg-orange-50 border border-orange-200 rounded-lg hover:bg-orange-100 transition-colors whitespace-nowrap`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isHi ? 'चैट में भेजें' : 'Send in Chat'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={(e) => void handleNativeShare(e)}
            className={`${
              compact ? 'min-h-[34px] px-2.5 py-1 text-xs' : 'min-h-[36px] px-3 py-1.5 text-xs'
            } inline-flex items-center gap-1.5 font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap`}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{isHi ? 'शेयर' : 'Share'}</span>
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              e.stopPropagation();
              if (typeof window !== 'undefined' && (window as any).Capacitor?.isNativePlatform?.()) {
                e.preventDefault();
                void openExternalUrl(whatsappUrl);
              }
            }}
            className={`${
              compact ? 'min-h-[34px] px-2.5 py-1 text-xs' : 'min-h-[36px] px-3 py-1.5 text-xs'
            } inline-flex items-center gap-1.5 font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors whitespace-nowrap`}
          >
            <span>WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={(e) => void handleCopy(e)}
            aria-label={isHi ? 'लिंक कॉपी करें' : 'Copy link'}
            className={`${
              compact ? 'min-h-[34px] px-2 py-1 text-xs' : 'min-h-[36px] px-2.5 py-1.5 text-xs'
            } inline-flex items-center gap-1 font-medium text-slate-600 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap`}
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? (isHi ? 'कॉपी हो गया' : 'Copied') : isHi ? 'कॉपी' : 'Copy'}</span>
          </button>
        </div>
      )}

      {shareCard && (
        <ShareCardModal
          open={cardModalOpen}
          onClose={() => setCardModalOpen(false)}
          card={{ ...shareCard, shareUrl }}
          onSendInChat={onSendInChat}
        />
      )}
    </>
  );
}
