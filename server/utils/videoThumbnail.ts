import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

const CANDIDATE_FONT_PATHS = [
  '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
  '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
  '/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf',
  '/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf',
];

function findWatermarkFontPath(): string | null {
  for (const fp of CANDIDATE_FONT_PATHS) {
    try {
      if (fs.existsSync(fp)) return fp;
    } catch {
      // ignore
    }
  }
  return null;
}

function findWatermarkLogoPath(): string | null {
  const candidates = [
    path.resolve(process.cwd(), 'assets', 'branding', 'logo-white.png'),
    path.resolve(process.cwd(), 'assets', 'branding', 'logo.png'),
  ];
  for (const lp of candidates) {
    try {
      if (fs.existsSync(lp)) return lp;
    } catch {
      // ignore
    }
  }
  return null;
}

function escapeDrawtextText(raw: string): string {
  // Sanitize to safe display ASCII/UTF-8 and escape ffmpeg drawtext special characters
  const cleaned = String(raw || '')
    .replace(/[\r\n\t\0]/g, ' ')
    .replace(/[^a-zA-Z0-9_@.\s-]/g, '')
    .trim()
    .slice(0, 36);
  return cleaned
    .replace(/\\/g, '\\\\')
    .replace(/:/g, '\\:')
    .replace(/'/g, "\\'")
    .replace(/%/g, '\\%');
}

function safeExtForVideo(fileNameOrMime = ''): string {
  const lower = String(fileNameOrMime || '').toLowerCase();
  if (lower.includes('webm')) return '.webm';
  if (lower.includes('quicktime') || lower.endsWith('.mov')) return '.mov';
  return '.mp4';
}

export async function extractVideoThumbnailBuffer(
  videoBuffer: Buffer,
  fileNameOrMime = 'clip.mp4'
): Promise<Buffer | null> {
  if (!videoBuffer || videoBuffer.length === 0) return null;

  const id = crypto.randomBytes(8).toString('hex');
  const tmpDir = os.tmpdir();
  const inPath = path.join(tmpDir, `ml-thumb-in-${id}${safeExtForVideo(fileNameOrMime)}`);
  const outPath = path.join(tmpDir, `ml-thumb-out-${id}.jpg`);

  try {
    fs.writeFileSync(inPath, videoBuffer);

    const runExtract = async (seekSec: string) => {
      await execFileAsync(
        'ffmpeg',
        [
          '-y',
          '-ss',
          seekSec,
          '-i',
          inPath,
          '-vframes',
          '1',
          '-vf',
          'scale=640:-2:force_original_aspect_ratio=decrease',
          '-q:v',
          '4',
          outPath,
        ],
        { timeout: 12_000, maxBuffer: 2 * 1024 * 1024 }
      );
    };

    try {
      await runExtract('0.5');
    } catch {
      // Short clip < 0.5s fallback to first frame
      await runExtract('0');
    }

    if (fs.existsSync(outPath)) {
      const thumbBuf = fs.readFileSync(outPath);
      if (thumbBuf.length > 0) return thumbBuf;
    }

    // Retry at 0s if 0.5s produced empty output (very short clip)
    await runExtract('0');
    if (fs.existsSync(outPath)) {
      const thumbBuf = fs.readFileSync(outPath);
      if (thumbBuf.length > 0) return thumbBuf;
    }
    return null;
  } catch {
    return null;
  } finally {
    try {
      if (fs.existsSync(inPath)) fs.unlinkSync(inPath);
    } catch {
      // ignore
    }
    try {
      if (fs.existsSync(outPath)) fs.unlinkSync(outPath);
    } catch {
      // ignore
    }
  }
}

export async function createWatermarkedVideoFile(params: {
  inputBuffer: Buffer;
  fileNameOrMime?: string;
  usernameLabel: string;
}): Promise<{ outPath: string; cleanup: () => void } | null> {
  if (!params.inputBuffer || params.inputBuffer.length === 0) return null;

  const id = crypto.randomBytes(8).toString('hex');
  const tmpDir = os.tmpdir();
  const inPath = path.join(tmpDir, `ml-wm-in-${id}${safeExtForVideo(params.fileNameOrMime)}`);
  const outPath = path.join(tmpDir, `ml-wm-out-${id}.mp4`);

  const cleanup = () => {
    try {
      if (fs.existsSync(inPath)) fs.unlinkSync(inPath);
    } catch {
      // ignore
    }
    try {
      if (fs.existsSync(outPath)) fs.unlinkSync(outPath);
    } catch {
      // ignore
    }
  };

  try {
    fs.writeFileSync(inPath, params.inputBuffer);

    const logoPath = findWatermarkLogoPath();
    const fontPath = findWatermarkFontPath();
    const handleText = escapeDrawtextText(params.usernameLabel || 'MaidanLive');
    const brandText = escapeDrawtextText('MaidanLive');

    const args: string[] = ['-y', '-i', inPath];

    if (logoPath) {
      args.push('-i', logoPath);
      const drawTextParts: string[] = [];
      if (fontPath && handleText) {
        drawTextParts.push(
          `drawtext=fontfile='${fontPath}':text='${handleText}':fontsize=h*0.026:fontcolor=white@0.92:borderw=2:bordercolor=black@0.65:box=1:boxcolor=black@0.42:boxborderw=5:x=w-tw-14:y=h-th-14`
        );
      } else if (handleText) {
        drawTextParts.push(
          `drawtext=text='${handleText}':fontsize=16:fontcolor=white@0.92:box=1:boxcolor=black@0.42:boxborderw=5:x=w-tw-14:y=h-th-14`
        );
      }

      // Keep small MaidanLive logo anchored neatly just above/beside the @username badge in bottom-right
      const filterGraph = [
        `[1:v][0:v]scale2ref=w=trunc(iw*0/2)*0+max(22\\,min(34\\,trunc(main_h*0.045/2)*2)):h=-2[wm_scaled][base]`,
        `[wm_scaled]format=rgba,colorchannelmixer=aa=0.90[wm]`,
        `[base][wm]overlay=W-w-14:H-h-42${drawTextParts.length ? `,${drawTextParts.join(',')}` : ''}[vout]`,
      ].join(';');

      args.push(
        '-filter_complex',
        filterGraph,
        '-map',
        '[vout]',
        '-map',
        '0:a?'
      );
    } else {
      const label = handleText ? `${brandText}  ${handleText}` : brandText;
      const fontArg = fontPath ? `fontfile='${fontPath}':` : '';
      args.push(
        '-vf',
        `drawtext=${fontArg}text='${label}':fontsize=h*0.026:fontcolor=white@0.92:borderw=2:bordercolor=black@0.65:box=1:boxcolor=black@0.42:boxborderw=5:x=w-tw-14:y=h-th-14`
      );
    }

    args.push(
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '24',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-movflags',
      '+faststart',
      outPath
    );

    await execFileAsync('ffmpeg', args, { timeout: 60_000, maxBuffer: 4 * 1024 * 1024 });

    if (!fs.existsSync(outPath) || fs.statSync(outPath).size === 0) {
      cleanup();
      return null;
    }

    // Remove input immediately; caller streams outPath and then calls cleanup()
    try {
      if (fs.existsSync(inPath)) fs.unlinkSync(inPath);
    } catch {
      // ignore
    }

    return { outPath, cleanup };
  } catch (err) {
    console.warn('[VideoWatermark] ffmpeg watermark export failed:', err);
    cleanup();
    return null;
  }
}
