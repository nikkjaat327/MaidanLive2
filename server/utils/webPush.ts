import crypto from 'crypto';
import * as webpush from 'web-push';
import { PushSubscription } from '../models/PushSubscription.ts';
import { SecurityPolicy } from '../models/SecurityPolicy.ts';
import { User } from '../models/User.ts';

let initializedKeys: { publicKey: string; privateKey: string; subject: string } | null = null;
let loadingVapidPromise: Promise<{ publicKey: string; privateKey: string; subject: string }> | null = null;
let ephemeralWarned = false;

function applyVapidDetails(keys: { publicKey: string; privateKey: string; subject: string }) {
  try {
    webpush.setVapidDetails(keys.subject, keys.publicKey, keys.privateKey);
  } catch (err) {
    console.warn('[WebPush] Failed to apply VAPID details:', err);
  }
}

export async function ensureVapidKeysAsync(): Promise<{
  publicKey: string;
  privateKey: string;
  subject: string;
}> {
  if (initializedKeys) return initializedKeys;
  if (loadingVapidPromise) return loadingVapidPromise;

  loadingVapidPromise = (async () => {
    const envPub = String(process.env.VAPID_PUBLIC_KEY || '').trim();
    const envPriv = String(process.env.VAPID_PRIVATE_KEY || '').trim();
    const subject = String(process.env.VAPID_SUBJECT || '').trim() || 'mailto:support@maidanlive.app';

    if (envPub && envPriv) {
      initializedKeys = { publicKey: envPub, privateKey: envPriv, subject };
      applyVapidDetails(initializedKeys);
      return initializedKeys;
    }

    try {
      const existing: any = await SecurityPolicy.findOne({ key: 'default' })
        .select('vapidPublicKey vapidPrivateKey')
        .lean();
      if (existing?.vapidPublicKey && existing?.vapidPrivateKey) {
        initializedKeys = {
          publicKey: String(existing.vapidPublicKey).trim(),
          privateKey: String(existing.vapidPrivateKey).trim(),
          subject,
        };
        applyVapidDetails(initializedKeys);
        return initializedKeys;
      }

      const generated = webpush.generateVAPIDKeys();
      initializedKeys = {
        publicKey: generated.publicKey,
        privateKey: generated.privateKey,
        subject,
      };
      applyVapidDetails(initializedKeys);

      await SecurityPolicy.findOneAndUpdate(
        { key: 'default' },
        {
          $setOnInsert: { key: 'default' },
          $set: {
            vapidPublicKey: generated.publicKey,
            vapidPrivateKey: generated.privateKey,
          },
        },
        { upsert: true, new: true }
      ).catch(async () => {
        const cur = await SecurityPolicy.findOne({ key: 'default' });
        if (cur) {
          cur.vapidPublicKey = generated.publicKey;
          cur.vapidPrivateKey = generated.privateKey;
          await cur.save();
        } else {
          await SecurityPolicy.create({
            key: 'default',
            vapidPublicKey: generated.publicKey,
            vapidPrivateKey: generated.privateKey,
          });
        }
      });
      return initializedKeys;
    } catch {
      return ensureVapidKeys();
    } finally {
      loadingVapidPromise = null;
    }
  })();

  return loadingVapidPromise;
}

function ensureVapidKeys(): { publicKey: string; privateKey: string; subject: string } {
  if (initializedKeys) return initializedKeys;

  const envPub = String(process.env.VAPID_PUBLIC_KEY || '').trim();
  const envPriv = String(process.env.VAPID_PRIVATE_KEY || '').trim();
  const subject = String(process.env.VAPID_SUBJECT || '').trim() || 'mailto:support@maidanlive.app';

  if (envPub && envPriv) {
    initializedKeys = { publicKey: envPub, privateKey: envPriv, subject };
  } else {
    const generated = webpush.generateVAPIDKeys();
    initializedKeys = {
      publicKey: generated.publicKey,
      privateKey: generated.privateKey,
      subject,
    };
    if (!ephemeralWarned && process.env.NODE_ENV !== 'test') {
      ephemeralWarned = true;
      console.info(
        '[WebPush] VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY not set — generated ephemeral in-memory VAPID keys for this session.'
      );
    }
  }

  applyVapidDetails(initializedKeys);
  return initializedKeys;
}

export function getPublicVapidKey(): string {
  return ensureVapidKeys().publicKey;
}

export async function getPublicVapidKeyAsync(): Promise<string> {
  const keys = await ensureVapidKeysAsync();
  return keys.publicKey;
}

interface FcmServiceAccount {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

let cachedFcmToken: { token: string; expiresAtMs: number; projectId: string } | null = null;

function readFcmServiceAccount(): FcmServiceAccount | null {
  const jsonRaw = String(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  if (jsonRaw) {
    try {
      const parsed = JSON.parse(jsonRaw);
      const projectId = String(parsed.project_id || parsed.projectId || '').trim();
      const clientEmail = String(parsed.client_email || parsed.clientEmail || '').trim();
      const privateKey = String(parsed.private_key || parsed.privateKey || '').replace(/\\n/g, '\n').trim();
      if (projectId && clientEmail && privateKey) {
        return { projectId, clientEmail, privateKey };
      }
    } catch (err) {
      console.warn('[FCM] Invalid FIREBASE_SERVICE_ACCOUNT_JSON:', err);
    }
  }

  const projectId = String(process.env.FIREBASE_PROJECT_ID || '').trim();
  const clientEmail = String(process.env.FIREBASE_CLIENT_EMAIL || '').trim();
  const privateKey = String(process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n').trim();
  if (projectId && clientEmail && privateKey) {
    return { projectId, clientEmail, privateKey };
  }
  return null;
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

async function getFcmAccessToken(creds: FcmServiceAccount): Promise<string | null> {
  if (
    cachedFcmToken &&
    cachedFcmToken.projectId === creds.projectId &&
    cachedFcmToken.expiresAtMs > Date.now() + 60_000
  ) {
    return cachedFcmToken.token;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: creds.clientEmail,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: 'https://oauth2.googleapis.com/token',
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );
  const signingInput = `${header}.${claim}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = base64UrlEncode(signer.sign(creds.privateKey));
  const jwt = `${signingInput}.${signature}`;

  const body = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion: jwt,
  });

  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  if (!resp.ok) {
    return null;
  }
  const data = (await resp.json()) as { access_token?: string; expires_in?: number };
  if (!data?.access_token) return null;

  cachedFcmToken = {
    token: data.access_token,
    projectId: creds.projectId,
    expiresAtMs: Date.now() + Math.max(300, Number(data.expires_in || 3600)) * 1000,
  };
  return data.access_token;
}

function resolveAndroidChannelId(notifType?: unknown): string {
  const t = String(notifType || '').toUpperCase();
  if (
    t === 'SCORE_UPDATE' ||
    t === 'WICKET' ||
    t === 'MATCH_LIVE' ||
    t === 'INNINGS_BREAK' ||
    t === 'SECOND_INNINGS_STARTED' ||
    t === 'MATCH_RESULT' ||
    t === 'MATCH_COMPLETED'
  ) {
    return 'live_match_alerts';
  }
  if (t === 'MATCH_STARTING') {
    return 'upcoming_match_reminders';
  }
  if (t === 'DIRECT_MESSAGE' || t === 'ACADEMY_ENQUIRY_NEW') {
    return 'chat_messages';
  }
  if (
    t.startsWith('TOURNAMENT_') ||
    t.startsWith('FIXTURE_') ||
    t.startsWith('PAYMENT_') ||
    t.startsWith('REGISTRATION_') ||
    t.startsWith('PLAYER_') ||
    t.startsWith('ACADEMY_')
  ) {
    return 'tournament_updates';
  }
  return 'general_notifications';
}

export interface WebPushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  icon?: string;
  badge?: string;
  data?: Record<string, unknown>;
}

export async function sendWebPushToUser(
  userId: string,
  payload: WebPushPayload
): Promise<{ sent: number; removed: number }> {
  try {
    if (!userId) return { sent: 0, removed: 0 };
    const subs: any[] = await PushSubscription.find({ userId }).lean();
    if (!subs.length) return { sent: 0, removed: 0 };

    const targetUser: any = await User.findById(userId)
      .select('isActive notificationPreferences')
      .lean();
    if (
      !targetUser ||
      !targetUser.isActive ||
      targetUser.notificationPreferences?.browserPushEnabled === false
    ) {
      return { sent: 0, removed: 0 };
    }

    const webSubs = subs.filter((s) => s?.platform !== 'android');
    const androidSubs = subs.filter((s) => s?.platform === 'android');

    const title = String(payload.title || 'MaidanLive').slice(0, 120);
    const body = String(payload.body || '').slice(0, 240);
    const targetUrl = String(payload.url || '/notifications');

    let sent = 0;
    let removed = 0;

    if (webSubs.length > 0) {
      ensureVapidKeys();
      const messageJson = JSON.stringify({
        title,
        body,
        icon: payload.icon || '/pwa-192x192.png',
        badge: payload.badge || '/favicon-64.png',
        tag: payload.tag || 'maidanlive-notification',
        data: {
          url: targetUrl,
          ...(payload.data || {}),
        },
      });

      await Promise.all(
        webSubs.map(async (sub) => {
          if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth) return;
          try {
            await webpush.sendNotification(
              {
                endpoint: sub.endpoint,
                keys: {
                  p256dh: sub.keys.p256dh,
                  auth: sub.keys.auth,
                },
              },
              messageJson,
              { TTL: 60 * 60 }
            );
            sent += 1;
            await PushSubscription.updateOne(
              { _id: sub._id },
              { $set: { lastSuccessAt: new Date() } }
            ).catch(() => {});
          } catch (err: any) {
            const status = Number(err?.statusCode || 0);
            if (status === 404 || status === 410) {
              await PushSubscription.deleteOne({ _id: sub._id }).catch(() => {});
              removed += 1;
            }
          }
        })
      );
    }

    if (androidSubs.length > 0) {
      const creds = readFcmServiceAccount();
      const accessToken = creds ? await getFcmAccessToken(creds).catch(() => null) : null;
      if (creds && accessToken) {
        const channelId = resolveAndroidChannelId(payload.data?.type);
        const serializedData: Record<string, string> = {
          url: targetUrl,
          title,
          body,
        };
        if (payload.data) {
          for (const [k, v] of Object.entries(payload.data)) {
            if (v !== undefined && v !== null) {
              serializedData[k] = String(v);
            }
          }
        }

        await Promise.all(
          androidSubs.map(async (sub) => {
            const token =
              String(sub?.deviceToken || '').trim() ||
              (String(sub?.endpoint || '').startsWith('fcmToken:')
                ? String(sub.endpoint).slice('fcmToken:'.length)
                : '');
            if (!token) return;

            try {
              const resp = await fetch(
                `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(creds.projectId)}/messages:send`,
                {
                  method: 'POST',
                  headers: {
                    Authorization: `Bearer ${accessToken}`,
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify({
                    message: {
                      token,
                      notification: { title, body },
                      data: serializedData,
                      android: {
                        priority: 'HIGH',
                        notification: {
                          channel_id: channelId,
                          tag: payload.tag || 'maidanlive-notification',
                        },
                      },
                    },
                  }),
                }
              );

              if (resp.ok) {
                sent += 1;
                await PushSubscription.updateOne(
                  { _id: sub._id },
                  { $set: { lastSuccessAt: new Date() } }
                ).catch(() => {});
              } else {
                const errText = await resp.text().catch(() => '');
                if (
                  resp.status === 404 ||
                  errText.includes('UNREGISTERED') ||
                  errText.includes('Requested entity was not found')
                ) {
                  await PushSubscription.deleteOne({ _id: sub._id }).catch(() => {});
                  removed += 1;
                }
              }
            } catch {
              // Network/transient failure — keep token for later deliveries
            }
          })
        );
      }
    }

    return { sent, removed };
  } catch (err) {
    console.warn('[WebPush] Delivery skipped:', err);
    return { sent: 0, removed: 0 };
  }
}
