import * as webpush from 'web-push';
import { PushSubscription } from '../models/PushSubscription.ts';
import { User } from '../models/User.ts';

let initializedKeys: { publicKey: string; privateKey: string; subject: string } | null = null;
let ephemeralWarned = false;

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

  try {
    webpush.setVapidDetails(
      initializedKeys.subject,
      initializedKeys.publicKey,
      initializedKeys.privateKey
    );
  } catch (err) {
    console.warn('[WebPush] Failed to apply VAPID details:', err);
  }
  return initializedKeys;
}

export function getPublicVapidKey(): string {
  return ensureVapidKeys().publicKey;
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
    const subs: any[] = await PushSubscription.find({ userId, platform: 'web' }).lean();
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

    ensureVapidKeys();
    const messageJson = JSON.stringify({
      title: String(payload.title || 'MaidanLive').slice(0, 120),
      body: String(payload.body || '').slice(0, 240),
      icon: payload.icon || '/pwa-192x192.png',
      badge: payload.badge || '/favicon-64.png',
      tag: payload.tag || 'maidanlive-notification',
      data: {
        url: payload.url || '/notifications',
        ...(payload.data || {}),
      },
    });

    let sent = 0;
    let removed = 0;
    await Promise.all(
      subs.map(async (sub) => {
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

    return { sent, removed };
  } catch (err) {
    console.warn('[WebPush] Delivery skipped:', err);
    return { sent: 0, removed: 0 };
  }
}
