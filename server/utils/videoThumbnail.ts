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
  if (lower.includes('3g2') || lower.includes('3gpp2')) return '.3g2';
  if (lower.includes('3gp')) return '.3gp';
  if (lower.includes('matroska') || lower.endsWith('.mkv')) return '.mkv';
  if (lower.includes('webm')) return '.webm';
  if (lower.includes('quicktime') || lower.endsWith('.mov')) return '.mov';
  if (lower.includes('avi') || lower.endsWith('.avi')) return '.avi';
  if (lower.includes('mp2t') || lower.endsWith('.ts') || lower.endsWith('.mts') || lower.endsWith('.m2ts')) {
    return '.ts';
  }
  if (lower.includes('flv') || lower.endsWith('.flv')) return '.flv';
  if (lower.endsWith('.m4v')) return '.m4v';
  return '.mp4';
}

export async function extractVideoThumbnailBuffer(
  videoBuffer: Buffer,
  fileNameOrMime = 'clip.mp4',
  seekSeconds = 0.5
): Promise<Buffer | null> {
  if (!videoBuffer || videoBuffer.length === 0) return null;

  const id = crypto.randomBytes(8).toString('hex');
  const tmpDir = os.tmpdir();
  const inPath = path.join(tmpDir, `ml-thumb-in-${id}${safeExtForVideo(fileNameOrMime)}`);
  const outPath = path.join(tmpDir, `ml-thumb-out-${id}.jpg`);

  const safeSeek =
    Number.isFinite(seekSeconds) && seekSeconds >= 0 && seekSeconds <= 180
      ? String(Number(seekSeconds.toFixed(2)))
      : '0.5';

  try {
    fs.writeFileSync(inPath, videoBuffer);

    const runExtract = async (seekSec: string, outputSeek = false) => {
      try {
        if (fs.existsSync(outPath)) fs.unlinkSync(outPath);
      } catch {
        // ignore
      }
      const args = outputSeek
        ? [
            '-y',
            '-i',
            inPath,
            '-ss',
            seekSec,
            '-vframes',
            '1',
            '-vf',
            'scale=640:-2:force_original_aspect_ratio=decrease,format=yuvj420p',
            '-pix_fmt',
            'yuvj420p',
            '-q:v',
            '4',
            outPath,
          ]
        : [
            '-y',
            '-ss',
            seekSec,
            '-i',
            inPath,
            '-vframes',
            '1',
            '-vf',
            'scale=640:-2:force_original_aspect_ratio=decrease,format=yuvj420p',
            '-pix_fmt',
            'yuvj420p',
            '-q:v',
            '4',
            outPath,
          ];
      await execFileAsync('ffmpeg', args, { timeout: 15_000, maxBuffer: 2 * 1024 * 1024 });
    };

    const attempts = [
      { sec: safeSeek, outputSeek: false },
      { sec: '0', outputSeek: false },
      { sec: '0', outputSeek: true },
    ];

    for (const attempt of attempts) {
      try {
        await runExtract(attempt.sec, attempt.outputSeek);
        if (fs.existsSync(outPath)) {
          const thumbBuf = fs.readFileSync(outPath);
          if (thumbBuf.length > 0) return thumbBuf;
        }
      } catch {
        // try next seek strategy
      }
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

export async function probeVideoWithFfmpeg(params: {
  inputPath?: string;
  buffer?: Buffer;
  fileNameOrMime?: string;
}): Promise<{
  durationSeconds: number | null;
  width: number | null;
  height: number | null;
  videoCodec: string;
  audioCodec: string;
  hasAudio: boolean;
} | null> {
  let tempPath: string | null = null;
  const targetPath = params.inputPath || (() => {
    if (!params.buffer || params.buffer.length === 0) return null;
    const id = crypto.randomBytes(8).toString('hex');
    tempPath = path.join(os.tmpdir(), `ml-probe-${id}${safeExtForVideo(params.fileNameOrMime)}`);
    fs.writeFileSync(tempPath, params.buffer);
    return tempPath;
  })();

  if (!targetPath) return null;

  try {
    const { stdout } = await execFileAsync(
      'ffprobe',
      [
        '-v',
        'quiet',
        '-print_format',
        'json',
        '-show_format',
        '-show_streams',
        targetPath,
      ],
      { timeout: 12_000, maxBuffer: 2 * 1024 * 1024 }
    );
    const parsed = JSON.parse(String(stdout || '{}'));
    const streams = Array.isArray(parsed.streams) ? parsed.streams : [];
    const videoStream = streams.find((s: any) => s?.codec_type === 'video');
    const audioStream = streams.find((s: any) => s?.codec_type === 'audio');
    if (!videoStream) return null;

    const rawDur = Number(parsed?.format?.duration ?? videoStream?.duration);
    const durationSeconds =
      Number.isFinite(rawDur) && rawDur >= 0 ? Number(rawDur.toFixed(2)) : null;
    const width = Number(videoStream?.width);
    const height = Number(videoStream?.height);

    return {
      durationSeconds,
      width: Number.isFinite(width) && width > 0 ? width : null,
      height: Number.isFinite(height) && height > 0 ? height : null,
      videoCodec: String(videoStream?.codec_name || '').toLowerCase(),
      audioCodec: String(audioStream?.codec_name || '').toLowerCase(),
      hasAudio: Boolean(audioStream),
    };
  } catch {
    return null;
  } finally {
    if (tempPath) {
      try {
        if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
      } catch {
        // ignore
      }
    }
  }
}

export async function transcodeOrTrimVideoWithFfmpeg(params: {
  inputPath?: string;
  inputBuffer?: Buffer;
  fileNameOrMime?: string;
  startSec?: number;
  durationSec?: number;
  maxDimension?: number;
}): Promise<{
  buffer: Buffer;
  durationSeconds: number | null;
  width: number | null;
  height: number | null;
} | null> {
  const id = crypto.randomBytes(8).toString('hex');
  const tmpDir = os.tmpdir();
  let ownedInputPath: string | null = null;
  const inPath =
    params.inputPath ||
    (() => {
      if (!params.inputBuffer || params.inputBuffer.length === 0) return null;
      ownedInputPath = path.join(
        tmpDir,
        `ml-tc-in-${id}${safeExtForVideo(params.fileNameOrMime)}`
      );
      fs.writeFileSync(ownedInputPath, params.inputBuffer);
      return ownedInputPath;
    })();

  if (!inPath) return null;

  const outPath = path.join(tmpDir, `ml-tc-out-${id}.mp4`);
  const maxDim = Math.max(480, Math.min(1920, Math.round(params.maxDimension || 1280)));

  try {
    const args: string[] = ['-y'];
    if (typeof params.startSec === 'number' && Number.isFinite(params.startSec) && params.startSec > 0) {
      args.push('-ss', String(Number(params.startSec.toFixed(3))));
    }
    args.push('-i', inPath);
    if (
      typeof params.durationSec === 'number' &&
      Number.isFinite(params.durationSec) &&
      params.durationSec > 0
    ) {
      args.push('-t', String(Number(params.durationSec.toFixed(3))));
    }

    args.push(
      '-vf',
      `scale=min(${maxDim}\\,iw):min(${maxDim}\\,ih):force_original_aspect_ratio=decrease,scale=trunc(iw/2)*2:trunc(ih/2)*2`,
      '-map',
      '0:v:0',
      '-map',
      '0:a:0?',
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

    await execFileAsync('ffmpeg', args, { timeout: 90_000, maxBuffer: 4 * 1024 * 1024 });

    if (!fs.existsSync(outPath) || fs.statSync(outPath).size === 0) {
      return null;
    }

    const outBuffer = fs.readFileSync(outPath);
    const meta = await probeVideoWithFfmpeg({ inputPath: outPath }).catch(() => null);
    return {
      buffer: outBuffer,
      durationSeconds: meta?.durationSeconds ?? null,
      width: meta?.width ?? null,
      height: meta?.height ?? null,
    };
  } catch (err) {
    console.warn('[VideoTranscode] ffmpeg transcode/trim failed:', err);
    return null;
  } finally {
    if (ownedInputPath) {
      try {
        if (fs.existsSync(ownedInputPath)) fs.unlinkSync(ownedInputPath);
      } catch {
        // ignore
      }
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
