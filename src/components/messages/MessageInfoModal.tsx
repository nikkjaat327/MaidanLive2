import { Check, CheckCheck, Clock, Loader2, X } from 'lucide-react';
import type {
  DirectMessageInfoResponse,
  DirectMessageItem,
} from '../../services/community/communityService.ts';
import { AppImage } from '../common/AppImage.tsx';

interface MessageInfoModalProps {
  isOpen: boolean;
  isDarkArena: boolean;
  isHi: boolean;
  message: DirectMessageItem | null;
  info: DirectMessageInfoResponse | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
}

function formatReceiptTime(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (sameDay) return `Today, ${timeStr}`;
  return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${timeStr}`;
}

export function MessageInfoModal({
  isOpen,
  isDarkArena,
  isHi,
  message,
  info,
  loading,
  error,
  onClose,
}: MessageInfoModalProps) {
  if (!isOpen || !message) return null;

  const dividerClass = isDarkArena ? 'border-white/10' : 'border-slate-100';
  const rowTextClass = isDarkArena ? 'text-white' : 'text-slate-900';
  const mutedTextClass = isDarkArena ? 'text-slate-400' : 'text-slate-500';
  const sectionBgClass = isDarkArena ? 'bg-[#0E1422]' : 'bg-slate-50/80';

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[82vh] safe-pb ${
          isDarkArena
            ? 'bg-[#121927] border-white/10 text-white'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Header */}
        <div className={`px-4 py-3.5 flex items-center justify-between border-b ${dividerClass}`}>
          <div>
            <h3 className="font-display font-bold text-base">
              {isHi ? 'मैसेज जानकारी' : 'Message Info'}
            </h3>
            <p className={`text-[11px] ${mutedTextClass}`}>
              {formatReceiptTime(message.createdAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close message info"
            className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer ${
              isDarkArena ? 'hover:bg-white/10 text-slate-300' : 'hover:bg-slate-100 text-slate-500'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Preview Bubble */}
        <div className={`px-4 py-3 border-b ${dividerClass} ${sectionBgClass}`}>
          <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-[#1A2234] text-white px-3.5 py-2 shadow-sm">
            {message.messageType === 'image' && message.mediaUrl && (
              <div className="mb-1.5 rounded-xl overflow-hidden max-h-36">
                <AppImage
                  src={message.mediaUrl}
                  alt="Message photo"
                  variant="post"
                  maxWidth={480}
                  loading="eager"
                  className="w-full"
                  imgClassName="w-full max-h-36 object-cover"
                />
              </div>
            )}
            {message.text ? (
              <p className="text-xs leading-relaxed line-clamp-3">{message.text}</p>
            ) : (
              <p className="text-xs font-semibold capitalize text-slate-200">
                {message.messageType === 'image'
                  ? 'Photo'
                  : message.messageType === 'video'
                    ? 'Video'
                    : message.messageType === 'audio'
                      ? 'Voice note'
                      : 'Shared item'}
              </p>
            )}
          </div>
        </div>

        {/* Receipt Lists */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
          {loading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-[#FF6B00]" />
              <span>{isHi ? 'जानकारी लोड हो रही है...' : 'Loading receipts...'}</span>
            </div>
          ) : error ? (
            <div className="py-8 text-center text-xs text-red-500 font-semibold">{error}</div>
          ) : info ? (
            <>
              {/* Seen / Read Section */}
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-500">
                    <CheckCheck className="w-4 h-4" />
                    <span>{isHi ? 'देखा गया (Seen)' : 'Seen by'}</span>
                  </div>
                  <span className={`text-[11px] font-bold tabular-nums ${mutedTextClass}`}>
                    {info.seenBy.length}
                  </span>
                </div>
                {info.seenBy.length === 0 ? (
                  <p className={`text-xs pl-5 ${mutedTextClass}`}>
                    {isHi ? 'अभी किसी ने नहीं देखा।' : 'Not seen by anyone yet.'}
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {info.seenBy.map((entry) => (
                      <div
                        key={`seen-${entry.id}`}
                        className={`flex items-center gap-3 px-2.5 py-2 rounded-xl border ${dividerClass} ${
                          isDarkArena ? 'bg-white/[0.03]' : 'bg-white'
                        }`}
                      >
                        <AppImage
                          src={entry.avatarUrl}
                          name={entry.name}
                          alt={entry.name}
                          variant="avatar"
                          maxWidth={96}
                          showSkeleton={false}
                          className="w-9 h-9 rounded-full shrink-0 text-xs font-bold"
                        />
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-bold truncate ${rowTextClass}`}>{entry.name}</p>
                          <p className={`text-[11px] truncate ${mutedTextClass}`}>
                            {formatReceiptTime(entry.at)}
                          </p>
                        </div>
                        <CheckCheck className="w-4 h-4 text-sky-500 shrink-0" />
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Delivered / Received Section */}
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <div
                    className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                      isDarkArena ? 'text-slate-200' : 'text-slate-700'
                    }`}
                  >
                    <CheckCheck className="w-4 h-4 text-slate-400" />
                    <span>{isHi ? 'मिला (Delivered)' : 'Delivered to'}</span>
                  </div>
                  <span className={`text-[11px] font-bold tabular-nums ${mutedTextClass}`}>
                    {info.deliveredBy.length}
                  </span>
                </div>
                {info.deliveredBy.length === 0 ? (
                  <p className={`text-xs pl-5 ${mutedTextClass}`}>
                    {info.seenBy.length > 0 && info.pending.length === 0
                      ? isHi
                        ? 'सभी सदस्यों ने देख लिया है।'
                        : 'Everyone has seen this message.'
                      : isHi
                        ? 'कोई अतिरिक्त डिलीवरी नहीं।'
                        : 'No one waiting to read.'}
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {info.deliveredBy.map((entry) => (
                      <div
                        key={`deliv-${entry.id}`}
                        className={`flex items-center gap-3 px-2.5 py-2 rounded-xl border ${dividerClass} ${
                          isDarkArena ? 'bg-white/[0.03]' : 'bg-white'
                        }`}
                      >
                        <AppImage
                          src={entry.avatarUrl}
                          name={entry.name}
                          alt={entry.name}
                          variant="avatar"
                          maxWidth={96}
                          showSkeleton={false}
                          className="w-9 h-9 rounded-full shrink-0 text-xs font-bold"
                        />
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-bold truncate ${rowTextClass}`}>{entry.name}</p>
                          <p className={`text-[11px] truncate ${mutedTextClass}`}>
                            {formatReceiptTime(entry.at)}
                          </p>
                        </div>
                        <CheckCheck className="w-4 h-4 text-slate-400 shrink-0" />
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Pending Section */}
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-500">
                    <Clock className="w-4 h-4" />
                    <span>{isHi ? 'पेंडिंग (Pending)' : 'Pending'}</span>
                  </div>
                  <span className={`text-[11px] font-bold tabular-nums ${mutedTextClass}`}>
                    {info.pending.length}
                  </span>
                </div>
                {info.pending.length === 0 ? (
                  <p className={`text-xs pl-5 ${mutedTextClass}`}>
                    {isHi ? 'कोई पेंडिंग सदस्य नहीं।' : 'No pending recipients.'}
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {info.pending.map((entry) => (
                      <div
                        key={`pend-${entry.id}`}
                        className={`flex items-center gap-3 px-2.5 py-2 rounded-xl border ${dividerClass} ${
                          isDarkArena ? 'bg-white/[0.03]' : 'bg-white'
                        }`}
                      >
                        <AppImage
                          src={entry.avatarUrl}
                          name={entry.name}
                          alt={entry.name}
                          variant="avatar"
                          maxWidth={96}
                          showSkeleton={false}
                          className="w-9 h-9 rounded-full shrink-0 text-xs font-bold"
                        />
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-bold truncate ${rowTextClass}`}>{entry.name}</p>
                          {entry.username && (
                            <p className={`text-[11px] truncate ${mutedTextClass}`}>
                              @{entry.username}
                            </p>
                          )}
                        </div>
                        <Check className="w-4 h-4 text-slate-400 shrink-0" />
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
