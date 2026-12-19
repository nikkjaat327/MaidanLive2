import { useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Film,
  ImagePlus,
  Loader2,
  Radio,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useStreamsListQuery } from '../../hooks/queries/useMatchesQueries.ts';
import type { TournamentData } from '../../types/index.ts';

interface ChatAttachmentTrayProps {
  open: boolean;
  isDarkArena: boolean;
  isGroup: boolean;
  canShareGroupInvite: boolean;
  tournaments: TournamentData[];
  uploadingMedia: boolean;
  onClose: () => void;
  onPickPhoto: () => void;
  onPickCamera: () => void;
  onPickVideo: () => void;
  onSendMatch: (matchId: string) => Promise<void>;
  onSendTournament: (tournamentId: string) => Promise<void>;
  onSendGroupInvite?: () => Promise<void>;
  onOpenCreateHuddle: () => void;
}

export function ChatAttachmentTray({
  open,
  isDarkArena,
  isGroup,
  canShareGroupInvite,
  tournaments,
  uploadingMedia,
  onClose,
  onPickPhoto,
  onPickCamera,
  onPickVideo,
  onSendMatch,
  onSendTournament,
  onSendGroupInvite,
  onOpenCreateHuddle,
}: ChatAttachmentTrayProps) {
  const [subPicker, setSubPicker] = useState<'none' | 'match' | 'tournament'>('none');
  const [sendingId, setSendingId] = useState<string | null>(null);

  const streamsQuery = useStreamsListQuery(
    { limit: 12 },
    open && subPicker === 'match'
  );
  const streams = Array.isArray(streamsQuery.data) ? streamsQuery.data : [];

  if (!open) return null;

  async function handlePickMatch(matchId: string) {
    if (sendingId) return;
    setSendingId(matchId);
    try {
      await onSendMatch(matchId);
      setSubPicker('none');
      onClose();
    } finally {
      setSendingId(null);
    }
  }

  async function handlePickTournament(tournamentId: string) {
    if (sendingId) return;
    setSendingId(tournamentId);
    try {
      await onSendTournament(tournamentId);
      setSubPicker('none');
      onClose();
    } finally {
      setSendingId(null);
    }
  }

  return (
    <div
      className={`border-b px-3.5 py-3 transition-all ${
        isDarkArena
          ? 'bg-[#0C111B] border-white/[0.08] text-slate-100'
          : 'bg-slate-50/95 border-slate-200 text-slate-900'
      }`}
    >
      {subPicker === 'none' ? (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span
              className={`text-[11px] font-bold uppercase tracking-wider ${
                isDarkArena ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              Share to Chat
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close attachment tray"
              className={`p-1 rounded-lg cursor-pointer ${
                isDarkArena ? 'text-slate-400 hover:bg-white/10' : 'text-slate-500 hover:bg-slate-200/70'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <button
              type="button"
              disabled={uploadingMedia}
              onClick={() => {
                onClose();
                onPickPhoto();
              }}
              className={`flex flex-col items-center gap-1.5 p-2.5 rounded-2xl border transition active:scale-95 cursor-pointer disabled:opacity-50 ${
                isDarkArena
                  ? 'border-white/[0.07] bg-[#141923] hover:bg-white/[0.07]'
                  : 'border-slate-200/80 bg-white hover:bg-slate-100/70'
              }`}
            >
              <span className="w-11 h-11 rounded-full bg-indigo-500/15 text-indigo-500 flex items-center justify-center">
                <ImagePlus className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-semibold">Photos</span>
            </button>

            <button
              type="button"
              disabled={uploadingMedia}
              onClick={() => {
                onClose();
                onPickCamera();
              }}
              className={`flex flex-col items-center gap-1.5 p-2.5 rounded-2xl border transition active:scale-95 cursor-pointer disabled:opacity-50 ${
                isDarkArena
                  ? 'border-white/[0.07] bg-[#141923] hover:bg-white/[0.07]'
                  : 'border-slate-200/80 bg-white hover:bg-slate-100/70'
              }`}
            >
              <span className="w-11 h-11 rounded-full bg-rose-500/15 text-rose-500 flex items-center justify-center">
                <Camera className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-semibold">Camera</span>
            </button>

            <button
              type="button"
              disabled={uploadingMedia}
              onClick={() => {
                onClose();
                onPickVideo();
              }}
              className={`flex flex-col items-center gap-1.5 p-2.5 rounded-2xl border transition active:scale-95 cursor-pointer disabled:opacity-50 ${
                isDarkArena
                  ? 'border-white/[0.07] bg-[#141923] hover:bg-white/[0.07]'
                  : 'border-slate-200/80 bg-white hover:bg-slate-100/70'
              }`}
            >
              <span className="w-11 h-11 rounded-full bg-[#EA580C]/15 text-[#EA580C] flex items-center justify-center">
                <Film className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-semibold">Short Video</span>
            </button>

            <button
              type="button"
              onClick={() => setSubPicker('match')}
              className={`flex flex-col items-center gap-1.5 p-2.5 rounded-2xl border transition active:scale-95 cursor-pointer ${
                isDarkArena
                  ? 'border-white/[0.07] bg-[#141923] hover:bg-white/[0.07]'
                  : 'border-slate-200/80 bg-white hover:bg-slate-100/70'
              }`}
            >
              <span className="w-11 h-11 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                <Radio className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-semibold">Live Match</span>
            </button>

            <button
              type="button"
              onClick={() => setSubPicker('tournament')}
              className={`flex flex-col items-center gap-1.5 p-2.5 rounded-2xl border transition active:scale-95 cursor-pointer ${
                isDarkArena
                  ? 'border-white/[0.07] bg-[#141923] hover:bg-white/[0.07]'
                  : 'border-slate-200/80 bg-white hover:bg-slate-100/70'
              }`}
            >
              <span className="w-11 h-11 rounded-full bg-amber-500/15 text-amber-500 flex items-center justify-center">
                <Trophy className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-semibold">Tournament</span>
            </button>

            {isGroup && canShareGroupInvite && onSendGroupInvite ? (
              <button
                type="button"
                onClick={async () => {
                  await onSendGroupInvite();
                  onClose();
                }}
                className={`flex flex-col items-center gap-1.5 p-2.5 rounded-2xl border transition active:scale-95 cursor-pointer ${
                  isDarkArena
                    ? 'border-white/[0.07] bg-[#141923] hover:bg-white/[0.07]'
                    : 'border-slate-200/80 bg-white hover:bg-slate-100/70'
                }`}
              >
                <span className="w-11 h-11 rounded-full bg-sky-500/15 text-sky-500 flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-semibold">Group Invite</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCreateHuddle();
                }}
                className={`flex flex-col items-center gap-1.5 p-2.5 rounded-2xl border transition active:scale-95 cursor-pointer ${
                  isDarkArena
                    ? 'border-white/[0.07] bg-[#141923] hover:bg-white/[0.07]'
                    : 'border-slate-200/80 bg-white hover:bg-slate-100/70'
                }`}
              >
                <span className="w-11 h-11 rounded-full bg-sky-500/15 text-sky-500 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-semibold">Your Story</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-2 max-h-56 flex flex-col">
          <div className="flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSubPicker('none')}
              className={`inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer ${
                isDarkArena ? 'text-slate-200 hover:text-white' : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{subPicker === 'match' ? 'Select Match to Share' : 'Select Tournament'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSubPicker('none');
                onClose();
              }}
              aria-label="Close picker"
              className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
            {subPicker === 'match' ? (
              streamsQuery.isLoading ? (
                <div className="py-5 flex justify-center">
                  <Loader2 className="w-5 h-5 animate-spin text-[#EA580C]" />
                </div>
              ) : streams.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4">
                  No matches available right now.
                </p>
              ) : (
                streams.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    disabled={Boolean(sendingId)}
                    onClick={() => void handlePickMatch(st.id)}
                    className={`w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition ${
                      isDarkArena
                        ? 'border-white/[0.08] bg-[#141923] hover:bg-white/[0.08]'
                        : 'border-slate-200 bg-white hover:bg-slate-100/70'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">
                        {st.matchTitle || `${st.teamAName} vs ${st.teamBName}`}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {st.gameName} · {st.status}
                      </p>
                    </div>
                    {sendingId === st.id ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#EA580C] shrink-0" />
                    ) : (
                      <span className="text-[11px] font-bold text-[#EA580C] shrink-0">Send</span>
                    )}
                  </button>
                ))
              )
            ) : tournaments.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">
                No published tournaments available.
              </p>
            ) : (
              tournaments.slice(0, 10).map((trn) => (
                <button
                  key={trn.id}
                  type="button"
                  disabled={Boolean(sendingId)}
                  onClick={() => void handlePickTournament(trn.id)}
                  className={`w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition ${
                    isDarkArena
                      ? 'border-white/[0.08] bg-[#141923] hover:bg-white/[0.08]'
                      : 'border-slate-200 bg-white hover:bg-slate-100/70'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{trn.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {trn.sportType} {trn.location ? `· ${trn.location}` : ''}
                    </p>
                  </div>
                  {sendingId === trn.id ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#EA580C] shrink-0" />
                  ) : (
                    <span className="text-[11px] font-bold text-[#EA580C] shrink-0">Send</span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
