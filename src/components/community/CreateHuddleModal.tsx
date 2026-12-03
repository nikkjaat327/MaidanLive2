import React, { useEffect, useState } from 'react';
import { Film, ImagePlus, Loader2, Lock, Type, X } from 'lucide-react';
import {
  communityService,
  readClientVideoDuration,
  type HuddleItem,
} from '../../services/community/communityService.ts';
import { SPORT_OPTIONS } from '../../constants/sports.ts';
import { extractApiError, customerApi } from '../../services/api/httpClient.ts';
import { useAuth } from '../../hooks/useAuth.ts';

interface CreateHuddleModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (huddle: HuddleItem) => void;
}

const TEXT_BG_STYLES = [
  { id: 'ember', label: 'Maidan Ember', className: 'bg-gradient-to-br from-[#EA580C] via-orange-600 to-amber-500' },
  { id: 'navy', label: 'Floodlight Navy', className: 'bg-gradient-to-br from-slate-950 via-slate-900 to-sky-900' },
  { id: 'turf', label: 'Turf Emerald', className: 'bg-gradient-to-br from-emerald-700 via-emerald-600 to-teal-500' },
  { id: 'plum', label: 'Arena Dusk', className: 'bg-gradient-to-br from-rose-700 via-fuchsia-800 to-slate-900' },
];

export function CreateHuddleModal({ open, onClose, onCreated }: CreateHuddleModalProps) {
  const { customerUser } = useAuth();
  const [mode, setMode] = useState<'image' | 'video' | 'text'>('image');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaPublicId, setMediaPublicId] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [durationSeconds, setDurationSeconds] = useState<number | null>(null);
  const [caption, setCaption] = useState('');
  const [cardText, setCardText] = useState('');
  const [bgStyle, setBgStyle] = useState('ember');
  const [sportType, setSportType] = useState('');
  const [privacy, setPrivacy] = useState<'public' | 'followers' | 'team_only'>('public');
  const [teamId, setTeamId] = useState('');
  const [myTeams, setMyTeams] = useState<Array<{ id: string; name: string }>>([]);

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setMode('image');
    setMediaUrl('');
    setMediaPublicId('');
    setThumbnailUrl('');
    setDurationSeconds(null);
    setCaption('');
    setCardText('');
    setBgStyle('ember');
    setSportType(customerUser?.favoriteSport || '');
    setPrivacy('public');
    setTeamId('');
    setError(null);

    customerApi
      .get('/teams/my')
      .then(({ data }) => {
        if (Array.isArray(data?.teams)) {
          setMyTeams(data.teams.map((t: any) => ({ id: String(t.id || t._id), name: t.name })));
        }
      })
      .catch(() => {});
  }, [open]);

  if (!open) return null;

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>, expected: 'image' | 'video') {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError(null);
    setUploading(true);
    try {
      let dur: number | undefined;
      if (expected === 'video') {
        dur = await readClientVideoDuration(file);
        if (dur > 15.2) {
          throw new Error(`Huddle videos must be 15 seconds or less (selected video is ${dur.toFixed(1)}s).`);
        }
      }
      const uploaded = await communityService.uploadMedia(file, 'huddle', dur);
      setMode(expected);
      setMediaUrl(uploaded.url);
      setMediaPublicId(uploaded.publicId || '');
      setThumbnailUrl(uploaded.thumbnailUrl || '');
      setDurationSeconds(uploaded.durationSeconds ?? dur ?? null);
    } catch (err) {
      setError(extractApiError(err, 'Failed to upload Huddle media.'));
    } finally {
      setUploading(false);
    }
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    if (mode === 'text' && !cardText.trim()) {
      setError('Enter text for your Huddle card.');
      return;
    }
    if (mode !== 'text' && !mediaUrl) {
      setError('Upload a photo or short video (≤ 15s) first.');
      return;
    }
    if (privacy === 'team_only' && !teamId) {
      setError('Select which team can view this Team-only Huddle.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      const created = await communityService.createHuddle({
        mediaType: mode,
        mediaUrl: mode !== 'text' ? mediaUrl : undefined,
        mediaPublicId: mode !== 'text' ? mediaPublicId : undefined,
        thumbnailUrl: mode !== 'text' ? thumbnailUrl : undefined,
        durationSeconds: mode === 'video' ? durationSeconds : null,
        caption: caption.trim(),
        textCard: mode === 'text' ? { text: cardText.trim(), bgStyle } : undefined,
        sportType,
        privacy,
        teamId: privacy === 'team_only' ? teamId : null,
      });
      onCreated(created);
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Failed to publish Huddle.'));
    } finally {
      setSubmitting(false);
    }
  }

  const activeBg = TEXT_BG_STYLES.find((s) => s.id === bgStyle) || TEXT_BG_STYLES[0];

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
    >
      <form
        onSubmit={handlePublish}
        className="w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[92vh]"
      >
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900">Share a 24h Huddle</h2>
            <p className="text-[11px] text-slate-500">Automatically expires after 24 hours</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[38px] min-w-[38px] rounded-xl inline-flex items-center justify-center text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          {/* Mode Selector */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setMode('image')}
              className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                mode === 'image'
                  ? 'border-[#EA580C] bg-orange-50 text-[#EA580C]'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <ImagePlus className="w-4 h-4" />
              <span>Photo</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('video')}
              className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                mode === 'video'
                  ? 'border-[#EA580C] bg-orange-50 text-[#EA580C]'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Film className="w-4 h-4" />
              <span>Clip ≤ 15s</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('text')}
              className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                mode === 'text'
                  ? 'border-[#EA580C] bg-orange-50 text-[#EA580C]'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Type className="w-4 h-4" />
              <span>Text Card</span>
            </button>
          </div>

          {mode === 'text' ? (
            <div className="space-y-3">
              <div className={`rounded-2xl p-6 min-h-[220px] flex items-center justify-center text-center text-white shadow-inner ${activeBg.className}`}>
                <textarea
                  rows={4}
                  maxLength={260}
                  value={cardText}
                  onChange={(e) => setCardText(e.target.value)}
                  placeholder="Write a quick match callout, score update, or ground announcement..."
                  className="w-full bg-transparent text-white placeholder-white/75 text-center font-display text-xl font-bold resize-none focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2">
                {TEXT_BG_STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    aria-label={st.label}
                    onClick={() => setBgStyle(st.id)}
                    className={`w-8 h-8 rounded-full ${st.className} ${
                      bgStyle === st.id ? 'ring-2 ring-offset-2 ring-slate-900' : ''
                    }`}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <label className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center justify-center gap-2 cursor-pointer">
                {uploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#EA580C]" />
                    <span>Uploading Huddle media...</span>
                  </>
                ) : (
                  <>
                    {mode === 'video' ? <Film className="w-4 h-4 text-[#EA580C]" /> : <ImagePlus className="w-4 h-4 text-[#EA580C]" />}
                    <span>{mediaUrl ? 'Replace Selected Media' : mode === 'video' ? 'Choose Short Video (≤ 15s)' : 'Choose Photo'}</span>
                  </>
                )}
                <input
                  type="file"
                  accept={mode === 'video' ? 'video/mp4,video/webm,video/quicktime' : 'image/jpeg,image/png,image/webp'}
                  disabled={uploading}
                  onChange={(e) => handleFileSelect(e, mode)}
                  className="hidden"
                />
              </label>

              {mediaUrl && (
                <div className="rounded-xl overflow-hidden bg-slate-950 border border-slate-200 max-h-[260px] flex items-center justify-center">
                  {mode === 'video' ? (
                    <video src={mediaUrl} controls muted className="max-h-[260px] w-full object-contain" />
                  ) : (
                    <img src={mediaUrl} alt="Huddle preview" className="max-h-[260px] w-full object-contain" />
                  )}
                </div>
              )}

              <input
                type="text"
                maxLength={400}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Add a caption (optional)"
                className="w-full min-h-[42px] px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>
          )}

          {/* Sport & Privacy */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Sport</label>
              <select
                value={sportType}
                onChange={(e) => setSportType(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
              >
                <option value="">General Sports</option>
                {SPORT_OPTIONS.map((sp) => (
                  <option key={sp} value={sp}>{sp}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 inline-flex items-center gap-1">
                <Lock className="w-3.5 h-3.5 text-slate-500" />
                <span>Who Can View</span>
              </label>
              <select
                value={privacy}
                onChange={(e) => setPrivacy(e.target.value as 'public' | 'followers' | 'team_only')}
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
              >
                <option value="public">Public (All MaidanLive Users)</option>
                <option value="followers">Followers Only</option>
                <option value="team_only">My Team Squad Only</option>
              </select>
            </div>
          </div>

          {privacy === 'team_only' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Select Team</label>
              <select
                value={teamId}
                onChange={(e) => setTeamId(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
              >
                <option value="">Choose one of your teams...</option>
                {myTeams.map((tm) => (
                  <option key={tm.id} value={tm.id}>{tm.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 rounded-b-2xl flex items-center justify-end gap-2 safe-pb">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || uploading}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-[#EA580C] text-white text-sm font-bold hover:bg-orange-700 disabled:opacity-50 inline-flex items-center gap-2"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Publish Huddle</span>
          </button>
        </div>
      </form>
    </div>
  );
}
