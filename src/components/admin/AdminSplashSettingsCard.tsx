import React, { useEffect, useState } from 'react';
import { Clock, Eye, Image as ImageIcon, Loader2, RotateCcw, Save, X } from 'lucide-react';
import { platformOpsService } from '../../services/platformOps/platformOpsService.ts';
import { extractApiError } from '../../services/api/httpClient.ts';
import { SplashConfigData } from '../../types/index.ts';
import { persistSplashConfig } from '../common/AppBootSplash.tsx';

const DEFAULT_SPLASH_IMAGE = '/splash-players.webp';
const DEFAULT_SPLASH_SECONDS = 4;
const DURATION_PRESETS = [2, 4, 6, 8, 10];

interface AdminSplashSettingsCardProps {
  canEdit: boolean;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

export function AdminSplashSettingsCard({
  canEdit,
  onSuccess,
  onError,
}: AdminSplashSettingsCardProps) {
  const [config, setConfig] = useState<SplashConfigData | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [durationSeconds, setDurationSeconds] = useState(String(DEFAULT_SPLASH_SECONDS));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewImgError, setPreviewImgError] = useState(false);
  const [fullscreenPreviewOpen, setFullscreenPreviewOpen] = useState(false);

  const previewUrl = imageUrl.trim() || config?.defaultImageUrl || DEFAULT_SPLASH_IMAGE;
  const parsedSec = Number(durationSeconds);
  const validSeconds =
    Number.isFinite(parsedSec) && parsedSec > 0
      ? Math.min(15, Math.max(0.5, parsedSec))
      : DEFAULT_SPLASH_SECONDS;

  useEffect(() => {
    let active = true;
    platformOpsService
      .getSplashConfig()
      .then((res) => {
        if (!active) return;
        setConfig(res);
        setImageUrl(res.imageUrl || '');
        const sec = (res.durationMs || DEFAULT_SPLASH_SECONDS * 1000) / 1000;
        setDurationSeconds(String(Number(sec.toFixed(1))));
      })
      .catch(() => {
        if (!active) return;
        setDurationSeconds(String(DEFAULT_SPLASH_SECONDS));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setPreviewImgError(false);
  }, [previewUrl]);

  useEffect(() => {
    if (!fullscreenPreviewOpen) return;
    const timer = window.setTimeout(() => {
      setFullscreenPreviewOpen(false);
    }, Math.round(validSeconds * 1000));
    return () => window.clearTimeout(timer);
  }, [fullscreenPreviewOpen, validSeconds]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) return;
    const trimmedUrl = imageUrl.trim();
    if (
      trimmedUrl &&
      !trimmedUrl.startsWith('/') &&
      !/^https?:\/\//i.test(trimmedUrl)
    ) {
      onError('Please enter a valid http(s) image URL or a path starting with /.');
      return;
    }
    const sec = Number(durationSeconds);
    if (!Number.isFinite(sec) || sec < 0.5 || sec > 15) {
      onError('Splash duration must be between 0.5 and 15 seconds.');
      return;
    }

    try {
      setSaving(true);
      const updated = await platformOpsService.updateSplashConfig({
        imageUrl: trimmedUrl,
        durationMs: Math.round(sec * 1000),
      });
      setConfig(updated);
      setImageUrl(updated.imageUrl || '');
      const updatedSec = (updated.durationMs || DEFAULT_SPLASH_SECONDS * 1000) / 1000;
      setDurationSeconds(String(Number(updatedSec.toFixed(1))));
      persistSplashConfig({
        imageUrl: updated.imageUrl,
        effectiveImageUrl: updated.effectiveImageUrl,
        durationMs: updated.durationMs,
      });
      onSuccess(
        `Splash screen updated (${updatedSec.toFixed(1)}s${updated.imageUrl ? ', custom image' : ', default image'}). Reload the app to see it on startup.`
      );
    } catch (err) {
      onError(extractApiError(err, 'Failed to save splash screen settings.'));
    } finally {
      setSaving(false);
    }
  }

  function handleResetDefaults() {
    setImageUrl('');
    setDurationSeconds(String(DEFAULT_SPLASH_SECONDS));
  }

  return (
    <>
      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <span className="w-9 h-9 rounded-lg bg-orange-50 border border-orange-200 flex items-center justify-center shrink-0 mt-0.5">
              <ImageIcon className="w-4 h-4 text-[#EA580C]" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Splash Screen Image &amp; Timing
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Controls the startup splash screen shown to viewers when opening the app (default: 4 seconds).
              </p>
            </div>
          </div>
          {config?.updatedAt && (
            <span className="text-[11px] text-slate-500 shrink-0">
              Updated {new Date(config.updatedAt).toLocaleDateString()}
              {config.updatedByName ? ` by ${config.updatedByName}` : ''}
            </span>
          )}
        </div>

        {loading ? (
          <p className="text-xs text-slate-500">Loading splash screen settings...</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-[1fr_180px] gap-5 items-start">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Splash Image URL
                </label>
                <input
                  type="text"
                  disabled={!canEdit}
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://example.com/splash.webp (leave blank for default)"
                  className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30 focus:border-[#EA580C] disabled:bg-slate-50 disabled:text-slate-500"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Paste any direct HTTPS image URL (portrait 9:16 recommended) or leave empty to use the default MaidanLive artwork.
                </p>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-500" />
                  <span>Display Duration (seconds)</span>
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min={0.5}
                    max={15}
                    step={0.5}
                    disabled={!canEdit}
                    value={durationSeconds}
                    onChange={(e) => setDurationSeconds(e.target.value)}
                    className="w-28 min-h-[42px] px-3 py-2 text-sm font-mono tabular-nums font-bold border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30 focus:border-[#EA580C] disabled:bg-slate-50 disabled:text-slate-500"
                  />
                  <div className="flex flex-wrap items-center gap-1.5">
                    {DURATION_PRESETS.map((sec) => {
                      const active = Math.abs(validSeconds - sec) < 0.05;
                      return (
                        <button
                          key={sec}
                          type="button"
                          disabled={!canEdit}
                          onClick={() => setDurationSeconds(String(sec))}
                          className={`min-h-[36px] px-3 rounded-lg border text-xs font-semibold tabular-nums transition-colors disabled:opacity-50 ${
                            active
                              ? 'bg-[#EA580C] border-[#EA580C] text-white'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {sec}s{sec === 4 ? ' (Default)' : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Allowed range: 0.5s to 15s. The image will stay visible for this exact timing on app launch.
                </p>
              </div>

              {previewImgError && (
                <p className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                  This image URL could not be loaded in preview. Double-check the URL before saving (viewers will fall back to default artwork if loading fails).
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {canEdit && (
                    <button
                      type="submit"
                      disabled={saving}
                      className="min-h-[42px] inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-50"
                    >
                      {saving ? (
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      ) : (
                        <Save className="w-4 h-4 shrink-0" />
                      )}
                      <span>{saving ? 'Saving...' : 'Save Splash Settings'}</span>
                    </button>
                )}
                <button
                  type="button"
                  onClick={() => setFullscreenPreviewOpen(true)}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200"
                >
                  <Eye className="w-4 h-4" />
                  <span>Preview ({validSeconds.toFixed(1)}s)</span>
                </button>
                {canEdit && (
                  <button
                    type="button"
                    onClick={handleResetDefaults}
                    className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset to Default</span>
                  </button>
                )}
              </div>
              {!canEdit && (
                <p className="text-[11px] text-amber-700 font-medium">
                  Only Administrators can update splash screen image and timing.
                </p>
              )}
            </div>

            {/* 9:16 Live Preview */}
            <div className="mx-auto md:mx-0 w-[160px] space-y-1.5">
              <div className="relative aspect-[9/16] w-full rounded-2xl overflow-hidden bg-[#070d1a] border border-slate-300 shadow-sm">
                <img
                  src={previewImgError ? '/splash-players-opt.jpg' : previewUrl}
                  alt="Splash preview"
                  className="w-full h-full object-cover object-top"
                  onError={() => setPreviewImgError(true)}
                />
                <div className="absolute inset-0 bg-gradient-to-b from-[#070d1a]/50 via-transparent to-[#070d1a]/85" />
                <div className="absolute top-3 left-0 right-0 flex flex-col items-center pointer-events-none">
                  <span className="font-display font-extrabold text-[11px] tracking-wider text-white drop-shadow">
                    MAIDAN<span className="text-orange-400">LIVE</span>
                  </span>
                </div>
                <div className="absolute bottom-2.5 left-0 right-0 flex justify-center pointer-events-none">
                  <span className="px-2 py-0.5 rounded bg-black/65 text-white text-[10px] font-mono tabular-nums font-bold">
                    {validSeconds.toFixed(1)}s
                  </span>
                </div>
              </div>
              <p className="text-[10px] text-center text-slate-500">
                {imageUrl.trim() ? 'Custom Image Preview' : 'Default Artwork'}
              </p>
            </div>
          </div>
        )}
      </form>

      {/* Fullscreen Timed Preview Overlay */}
      {fullscreenPreviewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Splash Screen Preview"
          onClick={() => setFullscreenPreviewOpen(false)}
          className="fixed inset-0 z-[100000] bg-[#070d1a] flex items-center justify-center overflow-hidden cursor-pointer"
        >
          <img
            src={previewImgError ? '/splash-players-opt.jpg' : previewUrl}
            alt="Fullscreen splash preview"
            className="w-full h-full max-w-[620px] object-cover object-top"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#070d1a]/45 via-transparent to-[#070d1a]/85 pointer-events-none" />
          <div className="absolute top-[10%] left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 pointer-events-none">
            <img
              src="/brand-logo-white-sm.webp"
              alt="MaidanLive"
              className="w-12 h-12 object-contain"
            />
            <span className="font-display font-extrabold text-2xl tracking-wider text-white drop-shadow">
              MAIDAN<span className="text-orange-500">LIVE</span>
            </span>
          </div>
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/80 text-xs font-semibold tracking-widest uppercase pointer-events-none">
            Preview • {validSeconds.toFixed(1)}s • Tap to close
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setFullscreenPreviewOpen(false);
            }}
            aria-label="Close preview"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/60 text-white border border-white/20 flex items-center justify-center hover:bg-black/80"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}
    </>
  );
}
