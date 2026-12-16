/**
 * Pure Node binary container inspection for MP4 / QuickTime MOV (`mvhd` box)
 * and WebM / Matroska (`Info` -> `TimestampScale` + `Duration` elements).
 * Ensures server-side enforcement of <= 15s short video uploads without
 * relying on external CLI binaries.
 */

export const MAX_SHORT_VIDEO_SECONDS = 15;
export const MAX_SHORT_VIDEO_TOLERANCE_SECONDS = 15.2;

export const ALLOWED_VIDEO_MIMES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/3gpp',
  'video/3gpp2',
  'video/x-matroska',
  'video/x-m4v',
  'video/mp4v-es',
  'video/hevc',
  'video/h264',
  'video/x-msvideo',
  'video/avi',
  'video/mp2t',
  'video/x-flv',
]);

export const WEB_PLAYABLE_VIDEO_MIMES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
]);

export function sniffVideoMimeFromBuffer(buf?: Buffer | null): string {
  if (!buf || buf.length < 12) return '';

  // ISO BMFF (`ftyp` at offset 4): mp4, mov, 3gp, 3g2, m4v
  if (buf.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buf.subarray(8, 12).toString('ascii').toLowerCase();
    if (brand.startsWith('3g2')) return 'video/3gpp2';
    if (brand.startsWith('3gp') || brand.startsWith('3gr')) return 'video/3gpp';
    if (brand.startsWith('qt')) return 'video/quicktime';
    return 'video/mp4';
  }

  // EBML (`0x1A 0x45 0xDF 0xA3`): WebM or Matroska (MKV)
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) {
    const headerSample = buf.subarray(0, Math.min(buf.length, 128)).toString('ascii').toLowerCase();
    if (headerSample.includes('matroska')) return 'video/x-matroska';
    return 'video/webm';
  }

  // RIFF AVI
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'AVI '
  ) {
    return 'video/x-msvideo';
  }

  // Flash Video
  if (buf.subarray(0, 3).toString('ascii') === 'FLV') {
    return 'video/x-flv';
  }

  // MPEG-TS sync byte 0x47 every 188 bytes
  if (buf.length >= 377 && buf[0] === 0x47 && buf[188] === 0x47 && buf[376] === 0x47) {
    return 'video/mp2t';
  }

  return '';
}

export function normalizeMobileVideoMime(
  rawMime = '',
  fileName = '',
  buffer?: Buffer | null
): string {
  const clean = String(rawMime || '').split(';')[0].trim().toLowerCase();

  if (clean === 'video/3gp' || clean === 'video/3gpp') return 'video/3gpp';
  if (clean === 'video/3g2' || clean === 'video/3gpp2') return 'video/3gpp2';
  if (clean === 'video/mkv' || clean === 'video/matroska' || clean === 'video/x-matroska') {
    return 'video/x-matroska';
  }
  if (clean === 'video/x-m4v') return 'video/mp4';
  if (clean === 'video/mov' || clean === 'video/quicktime') return 'video/quicktime';
  if (clean === 'video/avi' || clean === 'video/msvideo' || clean === 'video/x-msvideo') {
    return 'video/x-msvideo';
  }
  if (clean === 'video/hevc' || clean === 'video/h264' || clean === 'video/mp4v-es') {
    return clean;
  }
  if (ALLOWED_VIDEO_MIMES.has(clean)) return clean;

  const lowerName = String(fileName || '').toLowerCase();
  if (lowerName.endsWith('.mp4') || lowerName.endsWith('.m4v')) return 'video/mp4';
  if (lowerName.endsWith('.webm')) return 'video/webm';
  if (lowerName.endsWith('.mov')) return 'video/quicktime';
  if (lowerName.endsWith('.3gp')) return 'video/3gpp';
  if (lowerName.endsWith('.3g2')) return 'video/3gpp2';
  if (lowerName.endsWith('.mkv')) return 'video/x-matroska';
  if (lowerName.endsWith('.avi')) return 'video/x-msvideo';
  if (lowerName.endsWith('.ts') || lowerName.endsWith('.mts') || lowerName.endsWith('.m2ts')) {
    return 'video/mp2t';
  }
  if (lowerName.endsWith('.flv')) return 'video/x-flv';

  const sniffed = sniffVideoMimeFromBuffer(buffer);
  if (sniffed) return sniffed;

  return clean;
}

export function needsMobileVideoTranscode(mimeType = '', fileName = ''): boolean {
  const clean = String(mimeType || '').split(';')[0].trim().toLowerCase();
  const lower = String(fileName || '').toLowerCase();
  if (
    clean.includes('3gp') ||
    clean.includes('matroska') ||
    clean.includes('avi') ||
    clean.includes('mp2t') ||
    clean.includes('flv') ||
    clean.includes('hevc') ||
    clean.includes('h265') ||
    clean.includes('mp4v-es')
  ) {
    return true;
  }
  if (
    lower.endsWith('.3gp') ||
    lower.endsWith('.3g2') ||
    lower.endsWith('.mkv') ||
    lower.endsWith('.avi') ||
    lower.endsWith('.flv') ||
    lower.endsWith('.ts') ||
    lower.endsWith('.mts') ||
    lower.endsWith('.m2ts')
  ) {
    return true;
  }
  return clean ? !WEB_PLAYABLE_VIDEO_MIMES.has(clean) : false;
}

function readUint64BigEndian(buf: Buffer, offset: number): number {
  const high = buf.readUInt32BE(offset);
  const low = buf.readUInt32BE(offset + 4);
  return high * 4294967296 + low;
}

function findIsoBmffBox(
  buf: Buffer,
  targetTypes: Set<string>,
  start: number,
  end: number,
  depth = 0
): number | null {
  if (depth > 8) return null;
  let offset = start;
  while (offset + 8 <= end) {
    const size32 = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    let boxSize = size32;
    let headerSize = 8;

    if (size32 === 1) {
      if (offset + 16 > end) break;
      boxSize = readUint64BigEndian(buf, offset + 8);
      headerSize = 16;
    } else if (size32 === 0) {
      boxSize = end - offset;
    }

    if (boxSize < headerSize || offset + boxSize > end) {
      break;
    }

    if (type === 'mvhd') {
      const mvhdStart = offset + headerSize;
      if (mvhdStart + 20 <= offset + boxSize) {
        const version = buf.readUInt8(mvhdStart);
        if (version === 0 && mvhdStart + 20 <= offset + boxSize) {
          const timescale = buf.readUInt32BE(mvhdStart + 12);
          const duration = buf.readUInt32BE(mvhdStart + 16);
          if (timescale > 0) {
            return duration / timescale;
          }
        } else if (version === 1 && mvhdStart + 32 <= offset + boxSize) {
          const timescale = buf.readUInt32BE(mvhdStart + 20);
          const duration = readUint64BigEndian(buf, mvhdStart + 24);
          if (timescale > 0) {
            return duration / timescale;
          }
        }
      }
    }

    if (targetTypes.has(type)) {
      const nested = findIsoBmffBox(
        buf,
        targetTypes,
        offset + headerSize,
        offset + boxSize,
        depth + 1
      );
      if (nested !== null) return nested;
    }

    offset += boxSize;
  }
  return null;
}

function readEbmlVint(
  buf: Buffer,
  offset: number,
  maxEnd: number,
  stripMarker: boolean
): { value: number; length: number } | null {
  if (offset >= maxEnd) return null;
  const first = buf[offset];
  if (first === 0) return null;
  let mask = 0x80;
  let length = 1;
  while (length <= 8 && (first & mask) === 0) {
    mask >>= 1;
    length += 1;
  }
  if (length > 8 || offset + length > maxEnd) return null;

  let val = stripMarker ? first & ~mask : first;
  for (let i = 1; i < length; i++) {
    val = val * 256 + buf[offset + i];
  }
  return { value: val, length };
}

function extractWebmDuration(buf: Buffer): number | null {
  // Scan inside WebM for TimestampScale (0x2AD7B1) & Duration (0x4489) inside Info (0x1549A966)
  // Using robust EBML traversal on Segment/Info elements
  let pos = 0;
  const end = buf.length;
  let timecodeScale = 1_000_000;
  let rawDuration: number | null = null;

  function walk(start: number, limit: number, depth: number) {
    if (depth > 4) return;
    let p = start;
    while (p < limit && rawDuration === null) {
      const id = readEbmlVint(buf, p, limit, false);
      if (!id) break;
      p += id.length;
      const size = readEbmlVint(buf, p, limit, true);
      if (!size) break;
      p += size.length;

      const dataEnd = Math.min(limit, p + size.value);
      if (id.value === 0x18538067 || id.value === 0x1549a966) {
        // Segment or Info master element
        walk(p, dataEnd, depth + 1);
      } else if (id.value === 0x2ad7b1 && size.value >= 1 && size.value <= 8 && p + size.value <= limit) {
        let scale = 0;
        for (let i = 0; i < size.value; i++) scale = scale * 256 + buf[p + i];
        if (scale > 0) timecodeScale = scale;
      } else if (id.value === 0x4489 && (size.value === 4 || size.value === 8) && p + size.value <= limit) {
        rawDuration = size.value === 4 ? buf.readFloatBE(p) : buf.readDoubleBE(p);
      }

      if (size.value <= 0) break;
      p = dataEnd;
    }
  }

  // Verify EBML header magic 0x1A45DFA3
  if (end < 16 || buf[0] !== 0x1a || buf[1] !== 0x45 || buf[2] !== 0xdf || buf[3] !== 0xa3) {
    return null;
  }
  walk(pos, end, 0);
  if (rawDuration === null || !Number.isFinite(rawDuration)) return null;
  return (rawDuration * timecodeScale) / 1_000_000_000;
}

export function extractVideoDurationSeconds(
  buffer: Buffer,
  mimeType = '',
  fileName = ''
): number | null {
  if (!buffer || buffer.length < 16) return null;
  const lowerMime = mimeType.toLowerCase();
  const lowerName = fileName.toLowerCase();

  // Check ISO BMFF (MP4 / QuickTime MOV / 3GP)
  if (
    lowerMime.includes('mp4') ||
    lowerMime.includes('quicktime') ||
    lowerMime.includes('3gp') ||
    lowerName.endsWith('.mp4') ||
    lowerName.endsWith('.mov') ||
    lowerName.endsWith('.m4v') ||
    lowerName.endsWith('.3gp') ||
    lowerName.endsWith('.3g2') ||
    (buffer.length >= 12 && buffer.subarray(4, 8).toString('ascii') === 'ftyp')
  ) {
    const mp4Duration = findIsoBmffBox(buffer, new Set(['moov']), 0, buffer.length);
    if (mp4Duration !== null && Number.isFinite(mp4Duration) && mp4Duration >= 0) {
      return Number(mp4Duration.toFixed(2));
    }
  }

  // Check WebM / MKV
  if (
    lowerMime.includes('webm') ||
    lowerMime.includes('matroska') ||
    lowerName.endsWith('.webm') ||
    lowerName.endsWith('.mkv') ||
    (buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3)
  ) {
    const webmDuration = extractWebmDuration(buffer);
    if (webmDuration !== null && Number.isFinite(webmDuration) && webmDuration >= 0) {
      return Number(webmDuration.toFixed(2));
    }
  }

  return null;
}

export function validateShortVideoDuration(params: {
  buffer: Buffer;
  mimeType?: string;
  fileName?: string;
  clientDurationSeconds?: number;
}): { ok: boolean; durationSeconds: number | null; reason?: string } {
  const parsed = extractVideoDurationSeconds(
    params.buffer,
    params.mimeType || '',
    params.fileName || ''
  );

  if (parsed !== null) {
    if (parsed > MAX_SHORT_VIDEO_TOLERANCE_SECONDS) {
      return {
        ok: false,
        durationSeconds: parsed,
        reason: `Short videos cannot exceed ${MAX_SHORT_VIDEO_SECONDS} seconds (detected ${parsed.toFixed(1)}s).`,
      };
    }
    return { ok: true, durationSeconds: parsed };
  }

  if (
    typeof params.clientDurationSeconds === 'number' &&
    Number.isFinite(params.clientDurationSeconds) &&
    params.clientDurationSeconds > MAX_SHORT_VIDEO_TOLERANCE_SECONDS
  ) {
    return {
      ok: false,
      durationSeconds: params.clientDurationSeconds,
      reason: `Short videos cannot exceed ${MAX_SHORT_VIDEO_SECONDS} seconds.`,
    };
  }

  return {
    ok: true,
    durationSeconds:
      typeof params.clientDurationSeconds === 'number' && Number.isFinite(params.clientDurationSeconds)
        ? Math.min(MAX_SHORT_VIDEO_SECONDS, Math.max(0, params.clientDurationSeconds))
        : null,
  };
}

export function validateVideoDurationLimit(params: {
  buffer?: Buffer;
  mimeType?: string;
  fileName?: string;
  clientDurationSeconds?: number;
  minSeconds?: number;
  maxSeconds?: number;
}): { ok: boolean; durationSeconds: number | null; reason?: string } {
  const minSec = Math.max(0.5, Number(params.minSeconds) || 1);
  const maxSec = Math.max(minSec, Number(params.maxSeconds) || 60);
  const toleranceMax = maxSec + 0.5;

  const parsed = params.buffer
    ? extractVideoDurationSeconds(params.buffer, params.mimeType || '', params.fileName || '')
    : null;

  const effective =
    parsed !== null
      ? parsed
      : typeof params.clientDurationSeconds === 'number' &&
          Number.isFinite(params.clientDurationSeconds)
        ? params.clientDurationSeconds
        : null;

  if (effective !== null) {
    if (effective < minSec - 0.25) {
      return {
        ok: false,
        durationSeconds: effective,
        reason: `Reel must be at least ${minSec} second${minSec === 1 ? '' : 's'} long.`,
      };
    }
    if (effective > toleranceMax) {
      return {
        ok: false,
        durationSeconds: effective,
        reason: `Reel cannot exceed ${maxSec} seconds (detected ${effective.toFixed(1)}s).`,
      };
    }
    return { ok: true, durationSeconds: Number(effective.toFixed(2)) };
  }

  return { ok: true, durationSeconds: null };
}
