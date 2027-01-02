import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { execFile } from 'child_process';
import { promisify } from 'util';
import type { DefaultReminderToneId } from '../models/NoteReminder.ts';

const execFileAsync = promisify(execFile);

export const MAX_CUSTOM_TONE_SECONDS = 10;

export const DEFAULT_REMINDER_TONES: Array<{
  id: DefaultReminderToneId;
  name: string;
  nameHi: string;
  durationSeconds: number;
}> = [
  { id: 'classic_whistle', name: 'Classic Whistle', nameHi: 'क्लासिक सीटी', durationSeconds: 3 },
  { id: 'stadium_chime', name: 'Stadium Chime', nameHi: 'स्टेडियम चाइम', durationSeconds: 3.2 },
  { id: 'soft_bell', name: 'Soft Bell', nameHi: 'सॉफ्ट बेल', durationSeconds: 3.2 },
  { id: 'sports_horn', name: 'Sports Horn', nameHi: 'स्पोर्ट्स हॉर्न', durationSeconds: 2.8 },
];

function safeAudioExt(fileNameOrMime = ''): string {
  const lower = String(fileNameOrMime || '').toLowerCase();
  if (lower.includes('m4a') || lower.includes('mp4')) return '.m4a';
  if (lower.includes('wav')) return '.wav';
  if (lower.includes('ogg')) return '.ogg';
  if (lower.includes('aac')) return '.aac';
  if (lower.includes('webm') || lower.includes('weba')) return '.webm';
  return '.mp3';
}

export async function probeAudioDurationWithFfmpeg(inputPath: string): Promise<number | null> {
  try {
    const { stdout } = await execFileAsync(
      'ffprobe',
      [
        '-v',
        'error',
        '-show_entries',
        'format=duration',
        '-of',
        'default=noprint_wrappers=1:nokey=1',
        inputPath,
      ],
      { timeout: 15_000 }
    );
    const dur = Number(String(stdout || '').trim());
    return Number.isFinite(dur) && dur > 0 ? Number(dur.toFixed(2)) : null;
  } catch {
    return null;
  }
}

/**
 * Trims any uploaded audio/song file to the selected startSec and durationSec (strictly capped at 10s).
 * Returns MP3 buffer if libmp3lame is available, otherwise AAC M4A.
 */
export async function trimAudioToMax10sWithFfmpeg(params: {
  inputPath: string;
  fileNameOrMime?: string;
  startSec?: number;
  durationSec?: number;
}): Promise<{
  buffer: Buffer;
  mimeType: string;
  ext: string;
  durationSeconds: number;
  startSec: number;
} | null> {
  const id = crypto.randomBytes(8).toString('hex');
  const tmpDir = os.tmpdir();
  const safeStart =
    typeof params.startSec === 'number' && Number.isFinite(params.startSec) && params.startSec >= 0
      ? Number(params.startSec.toFixed(2))
      : 0;
  const rawDur =
    typeof params.durationSec === 'number' && Number.isFinite(params.durationSec)
      ? params.durationSec
      : MAX_CUSTOM_TONE_SECONDS;
  const safeDur = Math.max(1, Math.min(MAX_CUSTOM_TONE_SECONDS, Number(rawDur.toFixed(2))));

  const sourceDur = await probeAudioDurationWithFfmpeg(params.inputPath);
  const clampedStart =
    sourceDur && sourceDur > 1 ? Math.max(0, Math.min(safeStart, Math.max(0, sourceDur - 1))) : safeStart;
  const effectiveDur =
    sourceDur && sourceDur > clampedStart
      ? Math.max(1, Math.min(safeDur, Number((sourceDur - clampedStart).toFixed(2))))
      : safeDur;

  const mp3Path = path.join(tmpDir, `ml-tone-${id}.mp3`);
  const m4aPath = path.join(tmpDir, `ml-tone-${id}.m4a`);

  const runTrim = async (outPath: string, codecArgs: string[], mimeType: string, ext: string) => {
    const args: string[] = ['-y'];
    if (clampedStart > 0) args.push('-ss', String(clampedStart));
    args.push('-i', params.inputPath, '-t', String(effectiveDur), '-vn', ...codecArgs, outPath);
    await execFileAsync('ffmpeg', args, { timeout: 45_000, maxBuffer: 4 * 1024 * 1024 });
    if (!fs.existsSync(outPath) || fs.statSync(outPath).size === 0) return null;
    const buffer = fs.readFileSync(outPath);
    const outDur = (await probeAudioDurationWithFfmpeg(outPath)) ?? effectiveDur;
    return {
      buffer,
      mimeType,
      ext,
      durationSeconds: Math.min(MAX_CUSTOM_TONE_SECONDS, Number(outDur.toFixed(2))),
      startSec: clampedStart,
    };
  };

  try {
    try {
      const mp3Res = await runTrim(
        mp3Path,
        ['-acodec', 'libmp3lame', '-b:a', '128k', '-ar', '44100'],
        'audio/mpeg',
        '.mp3'
      );
      if (mp3Res) return mp3Res;
    } catch {
      // Fallback to AAC m4a if libmp3lame encoder is unavailable
    }

    const m4aRes = await runTrim(
      m4aPath,
      ['-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-movflags', '+faststart'],
      'audio/mp4',
      '.m4a'
    );
    if (m4aRes) return m4aRes;

    // Fallback if ffmpeg unavailable: accept source only if <= 10s
    const srcExt = safeAudioExt(params.fileNameOrMime);
    if (sourceDur && sourceDur <= MAX_CUSTOM_TONE_SECONDS + 0.4) {
      return {
        buffer: fs.readFileSync(params.inputPath),
        mimeType: srcExt === '.m4a' ? 'audio/mp4' : srcExt === '.wav' ? 'audio/wav' : 'audio/mpeg',
        ext: srcExt,
        durationSeconds: Number(Math.min(MAX_CUSTOM_TONE_SECONDS, sourceDur).toFixed(2)),
        startSec: 0,
      };
    }
    return null;
  } catch (err) {
    console.warn('[AudioTrim] Failed to trim audio:', err);
    return null;
  } finally {
    for (const p of [mp3Path, m4aPath]) {
      try {
        if (fs.existsSync(p)) fs.unlinkSync(p);
      } catch {
        // ignore
      }
    }
  }
}

/**
 * Generates clean 16-bit mono PCM WAV buffers for the 4 built-in reminder tones.
 * Zero external files needed.
 */
export function generateDefaultToneWav(toneId: DefaultReminderToneId): Buffer {
  const sampleRate = 22050;
  let durationSec = 3.0;
  if (toneId === 'stadium_chime') durationSec = 3.2;
  else if (toneId === 'soft_bell') durationSec = 3.2;
  else if (toneId === 'sports_horn') durationSec = 2.8;

  const numSamples = Math.floor(sampleRate * durationSec);
  const pcm = Buffer.alloc(numSamples * 2);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let sample = 0;

    if (toneId === 'classic_whistle') {
      // Three crisp referee whistle trills
      const pulse =
        (t >= 0 && t < 0.55) || (t >= 0.85 && t < 1.4) || (t >= 1.7 && t < 2.65);
      if (pulse) {
        const localT = t < 0.85 ? t : t < 1.7 ? t - 0.85 : t - 1.7;
        const env = Math.min(1, localT / 0.025) * Math.exp(-localT * 0.45);
        const freq = 2680 + Math.sin(2 * Math.PI * 28 * t) * 95;
        sample = Math.sin(2 * Math.PI * freq * t) * 0.55 * env;
      }
    } else if (toneId === 'stadium_chime') {
      // Warm ascending sports arena chime (C5-E5-G5-C6 repeated gently)
      const notes = [
        { start: 0.0, freq: 523.25 },
        { start: 0.25, freq: 659.25 },
        { start: 0.5, freq: 783.99 },
        { start: 0.78, freq: 1046.5 },
        { start: 1.55, freq: 523.25 },
        { start: 1.8, freq: 659.25 },
        { start: 2.05, freq: 783.99 },
        { start: 2.33, freq: 1046.5 },
      ];
      for (const n of notes) {
        const dt = t - n.start;
        if (dt >= 0 && dt < 0.9) {
          const env = Math.min(1, dt / 0.015) * Math.exp(-dt * 4.2);
          sample += (Math.sin(2 * Math.PI * n.freq * dt) + 0.35 * Math.sin(2 * Math.PI * n.freq * 2 * dt)) * 0.24 * env;
        }
      }
    } else if (toneId === 'soft_bell') {
      // Gentle double alarm bell
      const strikes = [0.0, 0.35, 1.45, 1.8];
      for (const s of strikes) {
        const dt = t - s;
        if (dt >= 0 && dt < 1.1) {
          const env = Math.min(1, dt / 0.01) * Math.exp(-dt * 4.5);
          sample +=
            (Math.sin(2 * Math.PI * 880 * dt) * 0.55 +
              Math.sin(2 * Math.PI * 1760 * dt) * 0.28 +
              Math.sin(2 * Math.PI * 2637 * dt) * 0.14) *
            0.35 *
            env;
        }
      }
    } else if (toneId === 'sports_horn') {
      // Energetic twin horn blast
      const active = (t >= 0 && t < 0.65) || (t >= 0.9 && t < 1.45) || (t >= 1.7 && t < 2.55);
      if (active) {
        const localT = t < 0.9 ? t : t < 1.7 ? t - 0.9 : t - 1.7;
        const env = Math.min(1, localT / 0.02);
        const f1 = 440;
        const f2 = 554.37;
        const raw =
          Math.sin(2 * Math.PI * f1 * t) * 0.4 +
          Math.sin(2 * Math.PI * f1 * 2 * t) * 0.18 +
          Math.sin(2 * Math.PI * f2 * t) * 0.35 +
          Math.sin(2 * Math.PI * f2 * 2 * t) * 0.14;
        sample = Math.tanh(raw * 1.4) * 0.52 * env;
      }
    }

    const clamped = Math.max(-1, Math.min(1, sample));
    pcm.writeInt16LE(Math.round(clamped * 32767), i * 2);
  }

  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);

  return Buffer.concat([header, pcm]);
}
