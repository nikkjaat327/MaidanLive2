import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import express from 'express';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-mobile-video-'));
const tmpSqlitePath = path.join(tmpDir, 'test.db');
const tmpMediaDir = path.join(tmpDir, 'community-media');
process.env.SQLITE_DB_PATH = tmpSqlitePath;
process.env.COMMUNITY_MEDIA_DIR = tmpMediaDir;
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_mobile_video_12345';
process.env.OBS_SECRET_KEY = 'test_obs_secret_for_mobile_video_12345';
delete process.env.CLOUDINARY_CLOUD_NAME;
delete process.env.CLOUDINARY_API_KEY;
delete process.env.CLOUDINARY_API_SECRET;
delete process.env.CLOUDINARY_URL;
process.env.REELS_ALLOW_LOCAL_FALLBACK = 'true';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { initSocketServer } = await import('../socket/index.ts');
const { User } = await import('../models/User.ts');
const { Reel } = await import('../models/Reel.ts');
const { StoredFile } = await import('../models/StoredFile.ts');
const { signAuthToken } = await import('../middleware/auth.ts');
const {
  normalizeMobileVideoMime,
  sniffVideoMimeFromBuffer,
  needsMobileVideoTranscode,
} = await import('../utils/videoDuration.ts');

const reelRoutes = (await import('../routes/reelRoutes.ts')).default;
const communityMediaRoutes = (await import('../routes/communityMediaRoutes.ts')).default;

function generateFfmpegClip(filePath: string, durationSec: number, extraArgs: string[] = []): Buffer {
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-f',
      'lavfi',
      '-i',
      `testsrc=size=320x240:rate=15:duration=${durationSec}`,
      ...extraArgs,
      filePath,
    ],
    { stdio: 'pipe' }
  );
  return fs.readFileSync(filePath);
}

describe('Mobile Video Upload, Trimming, and Thumbnail Extraction', () => {
  let server: http.Server;
  let baseUrl = '';
  let userId = '';
  let userToken = '';

  before(async () => {
    await connectDatabase();

    const app = express();
    app.use(express.json({ limit: '4mb' }));
    app.use('/api', communityMediaRoutes);
    app.use('/api', reelRoutes);

    server = http.createServer(app);
    initSocketServer(server);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as any;
    baseUrl = `http://127.0.0.1:${addr.port}/api`;

    const pwHash = await bcrypt.hash('Password@123', 10);
    const user: any = await User.create({
      name: 'Mobile Cricketer',
      username: 'mobile_cricketer',
      usernameNormalized: 'mobile_cricketer',
      email: 'mobile_video_test@example.com',
      passwordHash: pwHash,
      role: 'SPECTATOR',
      isActive: true,
    });
    userId = String(user._id);
    userToken = signAuthToken(user, 'customer');
  });

  after(async () => {
    await new Promise<void>((resolve) => {
      server?.close(() => resolve());
    });
    await disconnectDatabase();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('normalizes mobile MIME types and sniffs container bytes while rejecting non-video PNG bytes', () => {
    const ftyp3gp = Buffer.from([
      0x00, 0x00, 0x00, 0x18,
      0x66, 0x74, 0x79, 0x70, // 'ftyp'
      0x33, 0x67, 0x70, 0x35, // '3gp5'
      0x00, 0x00, 0x02, 0x00,
    ]);
    assert.equal(sniffVideoMimeFromBuffer(ftyp3gp), 'video/3gpp');
    assert.equal(
      normalizeMobileVideoMime('application/octet-stream', 'camera_clip', ftyp3gp),
      'video/3gpp'
    );
    assert.equal(normalizeMobileVideoMime('video/3gp', 'clip.3gp', null), 'video/3gpp');
    assert.equal(normalizeMobileVideoMime('video/mkv', 'clip.mkv', null), 'video/x-matroska');
    assert.equal(normalizeMobileVideoMime('video/hevc', 'clip.mp4', null), 'video/hevc');

    assert.equal(needsMobileVideoTranscode('video/3gpp', 'clip.3gp'), true);
    assert.equal(needsMobileVideoTranscode('video/x-matroska', 'clip.mkv'), true);
    assert.equal(needsMobileVideoTranscode('video/hevc', 'clip.mp4'), true);

    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    assert.equal(sniffVideoMimeFromBuffer(pngHeader), '');
    assert.equal(
      normalizeMobileVideoMime('application/octet-stream', 'photo.bin', pngHeader),
      'application/octet-stream'
    );
  });

  it('trims a 3s MP4 via /api/community/media/trim to 1.5s MP4 with X-Trimmed-Duration', async () => {
    const mp4Path = path.join(tmpDir, 'trim-source.mp4');
    const mp4Buf = generateFfmpegClip(mp4Path, 3, ['-c:v', 'libx264', '-pix_fmt', 'yuv420p']);

    const form = new FormData();
    form.append('file', new Blob([mp4Buf], { type: 'video/mp4' }), 'trim-source.mp4');
    form.append('startSec', '0.5');
    form.append('durationSec', '1.5');
    form.append('maxDurationSeconds', '15');

    const res = await fetch(`${baseUrl}/community/media/trim`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: form,
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type')?.includes('video/mp4'), true);
    const trimmedDur = Number(res.headers.get('x-trimmed-duration') || 0);
    assert.equal(trimmedDur >= 1.0 && trimmedDur <= 2.2, true);

    const outBuf = Buffer.from(await res.arrayBuffer());
    assert.equal(outBuf.length > 1000, true);
    assert.equal(sniffVideoMimeFromBuffer(outBuf), 'video/mp4');
  });

  it('transcodes synthetic .3gp on /api/community/media/upload to .mp4 and recovers thumbnail on demand', async () => {
    const threeGpPath = path.join(tmpDir, 'sample.3gp');
    const threeGpBuf = generateFfmpegClip(threeGpPath, 2, [
      '-c:v',
      'h263',
      '-s',
      '352x288',
      '-r',
      '15',
    ]);

    const form = new FormData();
    form.append('file', new Blob([threeGpBuf], { type: 'video/3gp' }), 'android_clip.3gp');
    form.append('folder', 'post');

    const res = await fetch(`${baseUrl}/community/media/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: form,
    });
    const body = (await res.json()) as any;
    assert.equal(res.status, 201, JSON.stringify(body));
    const payload = body.media;
    assert.equal(payload.type, 'video');
    assert.equal(String(payload.url || '').endsWith('.mp4'), true);
    assert.equal(
      String(payload.thumbnailUrl || '').includes('/api/community/media/'),
      true
    );

    const fileName = path.basename(String(payload.url).split('?')[0]);
    const thumbFileName = `${fileName}.thumb.jpg`;

    // On-demand thumbnail endpoint serves valid JPEG from video
    const thumbRes1 = await fetch(`${baseUrl}/community/media/thumbnail/${fileName}`);
    assert.equal(thumbRes1.status, 200);
    assert.equal(thumbRes1.headers.get('content-type')?.includes('image/jpeg'), true);
    const jpgBuf1 = Buffer.from(await thumbRes1.arrayBuffer());
    assert.equal(jpgBuf1[0] === 0xff && jpgBuf1[1] === 0xd8, true);

    // Delete cached thumbnail from both disk & StoredFile to test on-demand re-extraction
    const cachedThumbPath = path.join(tmpMediaDir, thumbFileName);
    if (fs.existsSync(cachedThumbPath)) fs.unlinkSync(cachedThumbPath);
    await StoredFile.deleteMany({ fileName: thumbFileName });

    const thumbRes2 = await fetch(`${baseUrl}/community/media/thumbnail/${fileName}`);
    assert.equal(thumbRes2.status, 200);
    assert.equal(thumbRes2.headers.get('content-type')?.includes('image/jpeg'), true);
    const jpgBuf2 = Buffer.from(await thumbRes2.arrayBuffer());
    assert.equal(jpgBuf2[0] === 0xff && jpgBuf2[1] === 0xd8, true);
  });

  it('transcodes .mkv on /api/reels/upload-local to .mp4 and hydrates legacy reels without thumbnailUrl', async () => {
    const mkvPath = path.join(tmpDir, 'sample.mkv');
    const mkvBuf = generateFfmpegClip(mkvPath, 2, ['-c:v', 'libx264', '-pix_fmt', 'yuv420p']);

    const form = new FormData();
    form.append('file', new Blob([mkvBuf], { type: 'application/octet-stream' }), 'android_skill.mkv');
    form.append('coverTimestampSeconds', '0.4');

    const uploadRes = await fetch(`${baseUrl}/reels/upload-local`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: form,
    });
    const uploaded = (await uploadRes.json()) as any;
    assert.equal(uploadRes.status, 201, JSON.stringify(uploaded));
    assert.equal(String(uploaded.rawUrl || '').endsWith('.mp4'), true);
    assert.equal(String(uploaded.thumbnailUrl || '').includes('/api/community/media/'), true);

    // Verify GET /api/reels/:id hydrates a legacy record whose thumbnailUrl is empty
    const legacy: any = await Reel.create({
      authorUserId: userId,
      rawUrl: uploaded.rawUrl,
      playbackUrl: uploaded.rawUrl,
      dataSaverUrl: uploaded.rawUrl,
      thumbnailUrl: '',
      storageProvider: 'local',
      durationSeconds: 2,
      caption: 'Legacy skill clip without stored thumbnail',
      sportType: 'Cricket',
      moderationStatus: 'APPROVED',
      visibility: 'public',
    });

    const getRes = await fetch(`${baseUrl}/reels/${legacy._id}`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    const getBody = (await getRes.json()) as any;
    assert.equal(getRes.status, 200);
    assert.equal(
      String(getBody.reel?.thumbnailUrl || '').includes('/api/community/media/thumbnail/'),
      true
    );
  });
});
