import { Router } from 'express';
import type { Request, Response } from 'express';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.ts';
import { PushSubscription } from '../models/PushSubscription.ts';
import { User } from '../models/User.ts';
import { getPublicVapidKeyAsync, sendWebPushToUser } from '../utils/webPush.ts';
import { sanitizeText } from '../utils/sanitize.ts';
import { invalidateAuthUserCache } from '../middleware/auth.ts';

const router = Router();

async function handleSubscribe(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const rawToken = sanitizeText(
      req.body?.fcmToken || req.body?.deviceToken || req.body?.token || '',
      500
    );
    const platform: 'web' | 'android' =
      req.body?.platform === 'android' || (rawToken && !req.body?.subscription?.endpoint && !req.body?.endpoint)
        ? 'android'
        : 'web';
    const subObj = req.body?.subscription || req.body || {};
    const endpoint = String(
      subObj.endpoint || (rawToken ? `fcmToken:${rawToken}` : '')
    ).trim();
    const p256dh = String(subObj.keys?.p256dh || '').trim();
    const auth = String(subObj.keys?.auth || '').trim();
    const deviceToken =
      rawToken ||
      (endpoint.startsWith('fcmToken:') ? endpoint.slice('fcmToken:'.length) : '');
    const syncOnly = Boolean(req.body?.syncOnly);

    if (!endpoint || endpoint.length > 1500) {
      res.status(400).json({ message: 'Valid push subscription endpoint or device token is required.' });
      return;
    }
    if (platform === 'web' && (!p256dh || !auth)) {
      res.status(400).json({ message: 'Web Push encryption keys (p256dh and auth) are required.' });
      return;
    }
    if (platform === 'android' && !deviceToken) {
      res.status(400).json({ message: 'Valid Android FCM device token is required.' });
      return;
    }

    const userAgent = sanitizeText(req.headers['user-agent'] || '', 280);
    await PushSubscription.findOneAndUpdate(
      { endpoint },
      {
        $set: {
          userId: req.user!._id,
          endpoint,
          keys: { p256dh, auth },
          platform,
          deviceToken,
          userAgent,
        },
      },
      { upsert: true, new: true }
    );

    const user: any = await User.findById(req.user!._id);
    if (user && (!syncOnly || user.notificationPreferences?.browserPushEnabled !== false)) {
      user.notificationPreferences = {
        ...(user.notificationPreferences || {}),
        browserPushEnabled: true,
      };
      user.markModified?.('notificationPreferences');
      await user.save();
      invalidateAuthUserCache(user._id.toString());
    }

    res.status(201).json({ ok: true, subscribed: true, platform });
  } catch (err) {
    console.error('[Push] Subscribe error:', err);
    res.status(500).json({ message: 'Failed to register push subscription.' });
  }
}

async function handleUnsubscribe(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const endpoint = String(req.body?.endpoint || req.query?.endpoint || '').trim();
    const fcmToken = sanitizeText(
      req.body?.fcmToken || req.body?.deviceToken || req.query?.fcmToken || req.query?.deviceToken || '',
      500
    );
    const platform = String(req.body?.platform || req.query?.platform || '').trim();

    if (endpoint) {
      await PushSubscription.deleteMany({ userId: req.user!._id, endpoint });
    } else if (fcmToken) {
      await PushSubscription.deleteMany({ userId: req.user!._id, deviceToken: fcmToken });
      await PushSubscription.deleteMany({
        userId: req.user!._id,
        endpoint: `fcmToken:${fcmToken}`,
      });
    } else if (platform === 'android' || platform === 'web') {
      await PushSubscription.deleteMany({ userId: req.user!._id, platform });
    } else {
      await PushSubscription.deleteMany({ userId: req.user!._id });
    }

    const remaining = await PushSubscription.countDocuments({ userId: req.user!._id });
    if (remaining === 0 && !req.body?.keepPreference) {
      const user: any = await User.findById(req.user!._id);
      if (user) {
        user.notificationPreferences = {
          ...(user.notificationPreferences || {}),
          browserPushEnabled: false,
        };
        user.markModified?.('notificationPreferences');
        await user.save();
        invalidateAuthUserCache(user._id.toString());
      }
    }

    res.json({ ok: true, remaining });
  } catch (err) {
    console.error('[Push] Unsubscribe error:', err);
    res.status(500).json({ message: 'Failed to remove push subscription.' });
  }
}

router.get('/push/vapid-public-key', async (_req: Request, res: Response) => {
  try {
    const publicKey = await getPublicVapidKeyAsync();
    res.json({ publicKey });
  } catch (err) {
    console.error('[Push] VAPID public key error:', err);
    res.status(500).json({ message: 'Failed to retrieve push key.' });
  }
});

router.post('/push/subscribe', authenticate, handleSubscribe);
router.delete('/push/unsubscribe', authenticate, handleUnsubscribe);

// Mobile / Capacitor friendly aliases
router.post('/v1/notifications/device-token', authenticate, handleSubscribe);
router.delete('/v1/notifications/device-token', authenticate, handleUnsubscribe);

router.post('/push/test', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await sendWebPushToUser(req.user!._id.toString(), {
      title: 'MaidanLive Alerts Enabled',
      body: 'You will now receive live score, match start, and chat alerts in the background.',
      url: '/notifications',
      tag: 'maidanlive-push-test',
    });
    res.json({ ok: true, ...result });
  } catch (err) {
    console.error('[Push] Test notification error:', err);
    res.status(500).json({ message: 'Failed to send test push notification.' });
  }
});

export default router;
