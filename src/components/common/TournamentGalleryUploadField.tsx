import React, { useId, useRef, useState } from 'react';
import { Camera, ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { extractApiError } from '../../services/api/httpClient.ts';
import { playerProfileService } from '../../services/players/playerProfileService.ts';
import { normalizeImageFileForUpload } from '../../utils/mediaProcessing.ts';
import { pickNativeImageAsFile } from '../../services/native/cameraMediaService.ts';
import { AppImage } from './AppImage.tsx';
import { InAppGalleryPickerModal } from '../mediaPicker/InAppGalleryPickerModal.tsx';

interface TournamentGalleryUploadFieldProps {
  images: string[];
  onChange: (next: string[]) => void;
  portal?: 'customer' | 'admin';
  maxCount?: number;
}

export function TournamentGalleryUploadField({
  images,
  onChange,
  portal = 'customer',
  maxCount = 3,
}: TournamentGalleryUploadFieldProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [galleryOpen, setGalleryOpen] = useState(false);

  const safeImages = Array.isArray(images) ? images.slice(0, maxCount) : [];
  const remaining = Math.max(0, maxCount - safeImages.length);

  async function uploadRawFiles(fileList: File[]) {
    if (fileList.length === 0) return;

    if (remaining <= 0) {
      setUploadError(`You can upload up to ${maxCount} tournament photos.`);
      return;
    }

    const toUpload = fileList.slice(0, remaining);
    setUploadError(null);
    setUploading(true);

    try {
      const uploadedUrls: string[] = [];
      for (const rawFile of toUpload) {
        if (!rawFile.type.startsWith('image/') && !/\.(heic|heif|jpg|jpeg|png|webp|avif)$/i.test(rawFile.name)) {
          throw new Error('Please choose JPG, PNG, WebP, or HEIC image files only.');
        }
        const prepared = await normalizeImageFileForUpload(rawFile, 1400, 0.86);
        const res = await playerProfileService.uploadPublicImage(prepared, 'TOURNAMENT_IMAGE', portal);
        if (res.url) {
          uploadedUrls.push(res.url);
        }
      }
      const merged = Array.from(new Set([...safeImages, ...uploadedUrls])).slice(0, maxCount);
      onChange(merged);
      if (fileList.length > toUpload.length) {
        setUploadError(`Added ${toUpload.length} photo(s). Maximum ${maxCount} tournament photos allowed.`);
      }
    } catch (err) {
      setUploadError(extractApiError(err, 'Unable to upload selected tournament image.'));
    } finally {
      setUploading(false);
    }
  }

  async function handleFilesSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const fileList = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    await uploadRawFiles(fileList);
  }

  async function handleNativePick(mode: 'CAMERA' | 'PHOTOS') {
    if (remaining <= 0 || uploading) return;
    setUploadError(null);
    try {
      if (mode === 'CAMERA') {
        const file = await pickNativeImageAsFile({
          source: 'CAMERA',
          quality: 86,
          fileNamePrefix: 'tournament',
        });
        if (file) await uploadRawFiles([file]);
      } else {
        setGalleryOpen(true);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to access camera or gallery.');
    }
  }

  function handleRemove(idx: number) {
    setUploadError(null);
    onChange(safeImages.filter((_, i) => i !== idx));
  }

  return (
    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label htmlFor={inputId} className="block text-xs font-bold text-slate-800">
            Tournament Photos (Optional · Max {maxCount})
          </label>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Upload ground, trophy, or poster photos. Displays with auto-scroll &amp; full-size preview.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono font-semibold text-slate-600 tabular-nums">
            {safeImages.length} / {maxCount}
          </span>
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
            onChange={handleFilesSelected}
            disabled={uploading || remaining <= 0}
            className="hidden"
          />
          {Capacitor.isNativePlatform() && remaining > 0 && (
            <button
              type="button"
              disabled={uploading || remaining <= 0}
              onClick={() => void handleNativePick('CAMERA')}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold disabled:opacity-50"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Camera</span>
            </button>
          )}
          <button
            type="button"
            disabled={uploading || remaining <= 0}
            onClick={() =>
              Capacitor.isNativePlatform()
                ? void handleNativePick('PHOTOS')
                : inputRef.current?.click()
            }
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ImagePlus className="w-3.5 h-3.5" />
            )}
            <span>{uploading ? 'Uploading...' : remaining <= 0 ? 'Max 3 Uploaded' : 'Upload Photos'}</span>
          </button>
        </div>
      </div>

      {uploadError && (
        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
          {uploadError}
        </p>
      )}

      {safeImages.length > 0 && (
        <div className="grid grid-cols-3 gap-2.5">
          {safeImages.map((url, idx) => (
            <div
              key={`${url}_${idx}`}
              className="relative aspect-video rounded-lg overflow-hidden border border-slate-200 bg-slate-900 group"
            >
              <AppImage
                src={url}
                alt={`Tournament photo ${idx + 1}`}
                variant="tournament"
                fallbackMode="icon"
                maxWidth={480}
                className="w-full h-full"
                imgClassName="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                aria-label={`Remove tournament photo ${idx + 1}`}
                className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-red-600/90 hover:bg-red-700 text-white inline-flex items-center justify-center shadow-sm"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
      <InAppGalleryPickerModal
        open={galleryOpen}
        mode="image"
        multiple={remaining > 1}
        maxSelection={Math.max(1, remaining)}
        title="Select Tournament Photos"
        onClose={() => setGalleryOpen(false)}
        onConfirm={(files) => {
          if (files.length > 0) void uploadRawFiles(files);
        }}
      />
    </div>
  );
}
