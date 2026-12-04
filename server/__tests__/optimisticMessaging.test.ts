import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import express from 'express';
import { io as ioClient, type Socket } from 'socket.io-client';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maidanlive-optimistic-dm-'));
const tmpSqlitePath = path.join(tmpDir, 'test.db');

process.env.SQLITE_DB_PATH = tmpSqlitePath;
delete process.env.MONGODB_URI;
process.env.JWT_SECRET = 'test_jwt_secret_for_optimistic_dm_12345';
process.env.OBS_SECRET_KEY = 'test_obs_secret_key_for_optimistic_dm_12345';

const { connectDatabase, disconnectDatabase } = await import('../config/db.ts');
const { initSocketServer } = await import('../socket/index.ts');
const { User } = await import('../models/User.ts');
const { signAuthToken } = await import('../middleware/auth.ts');

const directChatRoutes = (await import('../routes/directChatRoutes.ts')).default;

let server: http.Server;
let baseUrl = '';
let userAToken = '';
let userBToken = '';
let userBId = '';

before(async () => {
  await connectDatabase();
  const app = express();
  app.use(express.json({ limit: '5mb' }));
  app.use('/api', directChatRoutes);

  server = http.createServer(app);
  initSocketServer(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  if (!addr || typeof addr === 'string') {
    throw new Error('Failed to bind HTTP test server.');
  }
  baseUrl = `http://127.0.0.1:${addr.port}`;

  const pwHash = await bcrypt.hash('Password123!', 10);
  const userA: any = await User.create({
    name: 'Sender User',
    username: 'sender_opt_test',
    email: 'sender-opt@maidanlive.test',
    passwordHash: pwHash,
    role: 'SPECTATOR',
    isActive: true,
    emailVerified: true,
    accountStatus: 'ACTIVE',
  });
  const userB: any = await User.create({
    name: 'Receiver User',
    username: 'receiver_opt_test',
    email: 'receiver-opt@maidanlive.test',
    passwordHash: pwHash,
    role: 'SPECTATOR',
    isActive: true,
    emailVerified: true,
    accountStatus: 'ACTIVE',
  });

  userBId = String(userB._id);
  userAToken = signAuthToken(userA, 'customer');
  userBToken = signAuthToken(userB, 'customer');
});

after(async () => {
  await disconnectDatabase().catch(() => {});
  if (server) {
    server.closeAllConnections?.();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe('Optimistic Direct Messaging & clientTempId Echo', () => {
  it('echoes valid clientTempId in HTTP response and dm:message Socket.IO event without persisting unsafe strings', async () => {
    const convRes = await fetch(`${baseUrl}/api/messages/conversations/direct`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAToken}`,
      },
      body: JSON.stringify({ targetUserId: userBId }),
    });
    assert.ok(convRes.status === 200 || convRes.status === 201);
    const convData: any = await convRes.json();
    const conversationId = convData.conversation.id;
    assert.ok(conversationId);

    const socket: Socket = ioClient(baseUrl, {
      transports: ['websocket'],
      forceNew: true,
    });

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Socket connect timeout')), 4000);
      socket.on('connect', () => {
        clearTimeout(timeout);
        socket.emit('user:join', { token: userBToken });
        socket.emit('dm:join', { token: userBToken, conversationId });
        setTimeout(resolve, 120);
      });
    });

    const socketEventPromise = new Promise<any>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Timed out waiting for dm:message')), 4000);
      socket.on('dm:message', (payload: any) => {
        if (payload?.message?.text === 'Hello instantly!') {
          clearTimeout(timeout);
          resolve(payload);
        }
      });
    });

    const clientTempId = 'tmp_1700000000_ab12cd';
    const sendRes = await fetch(
      `${baseUrl}/api/messages/conversations/${encodeURIComponent(conversationId)}/messages`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userAToken}`,
        },
        body: JSON.stringify({
          messageType: 'text',
          text: 'Hello instantly!',
          clientTempId,
        }),
      }
    );
    assert.equal(sendRes.status, 201);
    const sendJson: any = await sendRes.json();
    assert.equal(sendJson.message.text, 'Hello instantly!');
    assert.equal(sendJson.message.clientTempId, clientTempId);

    const socketPayload = await socketEventPromise;
    assert.equal(socketPayload.message.id, sendJson.message.id);
    assert.equal(socketPayload.message.clientTempId, clientTempId);

    // Unsafe clientTempId should be stripped cleanly
    const unsafeRes = await fetch(
      `${baseUrl}/api/messages/conversations/${encodeURIComponent(conversationId)}/messages`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userAToken}`,
        },
        body: JSON.stringify({
          messageType: 'text',
          text: 'Second instant message',
          clientTempId: '<script>alert(1)</script>',
        }),
      }
    );
    assert.equal(unsafeRes.status, 201);
    const unsafeJson: any = await unsafeRes.json();
    assert.equal(unsafeJson.message.clientTempId, undefined);

    socket.disconnect();
  });
});
