import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { resolveApiMediaUrl } from '../api/httpClient.ts';
import { MaidanNative } from './maidanNativePlugin.ts';

function sanitizeFileName(rawName: string, fallback = 'maidanlive-file'): string {
  const cleaned = String(rawName || '')
    .replace(/[\\/:*?"<>|]/g, '_')
    .trim();
  return cleaned || fallback;
}

function inferMimeFromDataUrl(dataUrl: string, fallback = 'application/octet-stream'): string {
  const match = dataUrl.match(/^data:([^;]+);/i);
  return match?.[1] || fallback;
}

function stripDataUrlPrefix(dataUrlOrBase64: string): string {
  const idx = dataUrlOrBase64.indexOf(',');
  if (dataUrlOrBase64.startsWith('data:') && idx > 0) {
    return dataUrlOrBase64.slice(idx + 1);
  }
  return dataUrlOrBase64;
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      resolve(stripDataUrlPrefix(result));
    };
    reader.onerror = () => reject(new Error('Failed to read file bytes.'));
    reader.readAsDataURL(blob);
  });
}

function triggerWebAnchorDownload(href: string, fileName: string): void {
  if (typeof document === 'undefined') return;
  const a = document.createElement('a');
  a.href = href;
  a.download = fileName;
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export async function saveBase64OrDataUrl(options: {
  dataUrlOrBase64: string;
  fileName: string;
  mimeType?: string;
}): Promise<{ saved: boolean; locationLabel: string }> {
  const safeName = sanitizeFileName(options.fileName);
  const mimeType =
    options.mimeType || inferMimeFromDataUrl(options.dataUrlOrBase64, 'application/octet-stream');
  const cleanBase64 = stripDataUrlPrefix(options.dataUrlOrBase64);

  if (Capacitor.isNativePlatform()) {
    try {
      const res = await MaidanNative.saveFileToDownloads({
        base64Data: cleanBase64,
        fileName: safeName,
        mimeType,
      });
      if (res?.saved) {
        return { saved: true, locationLabel: `Downloads/MaidanLive/${res.fileName || safeName}` };
      }
    } catch {
      // Fallback to Capacitor Filesystem Documents folder
    }

    const fsRes = await Filesystem.writeFile({
      path: `MaidanLive/${safeName}`,
      data: cleanBase64,
      directory: Directory.Documents,
      recursive: true,
    });
    return {
      saved: Boolean(fsRes?.uri),
      locationLabel: `Documents/MaidanLive/${safeName}`,
    };
  }

  const href = options.dataUrlOrBase64.startsWith('data:')
    ? options.dataUrlOrBase64
    : `data:${mimeType};base64,${cleanBase64}`;
  triggerWebAnchorDownload(href, safeName);
  return { saved: true, locationLabel: safeName };
}

export async function saveBlobDownload(
  blob: Blob,
  fileName: string
): Promise<{ saved: boolean; locationLabel: string }> {
  const safeName = sanitizeFileName(fileName);
  if (Capacitor.isNativePlatform()) {
    const base64 = await blobToBase64(blob);
    return saveBase64OrDataUrl({
      dataUrlOrBase64: base64,
      fileName: safeName,
      mimeType: blob.type || 'application/octet-stream',
    });
  }

  const blobUrl = URL.createObjectURL(blob);
  triggerWebAnchorDownload(blobUrl, safeName);
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
  return { saved: true, locationLabel: safeName };
}

export async function saveTextDownload(
  textContent: string,
  fileName: string,
  mimeType = 'text/plain;charset=utf-8'
): Promise<{ saved: boolean; locationLabel: string }> {
  const blob = new Blob([textContent], { type: mimeType });
  return saveBlobDownload(blob, fileName);
}

export async function downloadUrlToDevice(options: {
  url: string;
  fileName: string;
  headers?: Record<string, string>;
}): Promise<{ saved: boolean; locationLabel: string }> {
  const resolved = resolveApiMediaUrl(options.url) || options.url;
  if (resolved.startsWith('data:')) {
    return saveBase64OrDataUrl({
      dataUrlOrBase64: resolved,
      fileName: options.fileName,
    });
  }

  const resp = await fetch(resolved, {
    headers: options.headers,
  });
  if (!resp.ok) {
    throw new Error(`Download failed (${resp.status})`);
  }
  const blob = await resp.blob();
  return saveBlobDownload(blob, options.fileName);
}

function isShareCancelError(err: unknown): boolean {
  const name = String((err as any)?.name || '');
  const msg = String((err as any)?.message || err || '').toLowerCase();
  return name === 'AbortError' || msg.includes('cancel') || msg.includes('dismissed');
}

export async function shareNativeOrWeb(options: {
  title?: string;
  text?: string;
  url?: string;
  files?: File[];
}): Promise<'shared' | 'copied' | 'cancelled'> {
  const title = options.title || 'MaidanLive';
  const text = options.text || '';
  const url = options.url || '';

  if (Capacitor.isNativePlatform()) {
    try {
      const fileUris: string[] = [];
      if (options.files?.length) {
        for (let i = 0; i < options.files.length; i += 1) {
          const f = options.files[i];
          const b64 = await blobToBase64(f);
          const safeName = sanitizeFileName(f.name || `share-${Date.now()}-${i}.png`);
          const writeRes = await Filesystem.writeFile({
            path: `share-temp/${Date.now()}-${safeName}`,
            data: b64,
            directory: Directory.Cache,
            recursive: true,
          });
          if (writeRes?.uri) {
            fileUris.push(writeRes.uri);
          }
        }
      }

      if (fileUris.length > 0) {
        try {
          await Share.share({
            title,
            text,
            url: url || undefined,
            files: fileUris,
            dialogTitle: title,
          });
          return 'shared';
        } catch (fileErr) {
          if (isShareCancelError(fileErr)) return 'cancelled';
          // Fallback to text/url share if target app rejects file URI
        }
      }

      await Share.share({
        title,
        text,
        url: url || undefined,
        dialogTitle: title,
      });
      return 'shared';
    } catch (err) {
      if (isShareCancelError(err)) return 'cancelled';
      // Fallback to clipboard below
    }
  }

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      if (options.files?.length && navigator.canShare?.({ files: options.files })) {
        await navigator.share({
          title,
          text,
          files: options.files,
          url: url || undefined,
        });
        return 'shared';
      }
      await navigator.share({
        title,
        text,
        url: url || undefined,
      });
      return 'shared';
    } catch (err) {
      if (isShareCancelError(err)) return 'cancelled';
    }
  }

  const copyPayload = url || text;
  if (copyPayload && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(copyPayload);
      return 'copied';
    } catch {
      // Ignore clipboard failure
    }
  }
  return 'cancelled';
}

export async function openExternalUrl(rawUrl: string): Promise<boolean> {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:')
  ) {
    return false;
  }

  if (Capacitor.isNativePlatform()) {
    if (lower.startsWith('https://') || lower.startsWith('http://')) {
      try {
        await Browser.open({ url: trimmed });
        return true;
      } catch {
        // Fallback below
      }
    }
    if (lower.startsWith('mailto:') || lower.startsWith('tel:') || lower.startsWith('geo:')) {
      window.location.href = trimmed;
      return true;
    }
  }

  const a = document.createElement('a');
  a.href = trimmed;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  return true;
}
